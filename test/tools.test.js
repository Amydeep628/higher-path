import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { PGlite } from '@electric-sql/pglite';
import { createApi, intentFor, cleanSignals } from '../server/api.js';
import { hashAccessCode } from '../server/session.js';
import { estimateCost, lakhRange, destinationNames } from '../src/tools/data.js';
import { assessEligibility } from '../src/tools/eligibility.js';
import { assessLoan } from '../src/tools/loan.js';
import { cgpaToPercent, percentToGpa } from '../src/tools/grades.js';
import { stageFor, stages } from '../src/tools/career.js';
import { classes } from '../src/options.js';

let db;
before(async () => {
  const pg = new PGlite();
  await pg.exec(await readFile(new URL('../supabase/schema.sql', import.meta.url), 'utf8'));
  await pg.query('insert into schools (slug, name, access_hash) values ($1, $2, $3)', ['greenwood', 'Greenwood International School', await hashAccessCode('greenwood-demo')]);
  db = { query: async (text, params) => (await pg.query(text, params)).rows };
});

const env = { SESSION_SECRET: 'x'.repeat(40), ADMIN_PASSWORD: 'admin-password-123' };

function client(api) {
  let cookie = '';
  return async (path, body) => {
    const init = { method: body === undefined ? 'GET' : 'POST', headers: { cookie } };
    if (body !== undefined) { init.body = JSON.stringify(body); init.headers['content-type'] = 'application/json'; }
    const response = await api(new Request('http://localhost:4173' + path, init));
    const set = response.headers.get('set-cookie');
    if (set) cookie = set.split(';')[0];
    const type = response.headers.get('content-type') || '';
    return { status: response.status, body: type.includes('json') ? await response.json() : await response.text() };
  };
}

const student = { school: 'greenwood', name: 'Ravi Test', grade: 11, city: 'Jaipur', destinations: ['United Kingdom'],
  course: 'Business & Economics', timeline: 'Just exploring', budget: 'Need guidance', consent: true };

test('cost estimate gives a sensible yearly range and breakdown for every destination', () => {
  for (const country of destinationNames) {
    const estimate = estimateCost({ country });
    assert.ok(estimate.annual[0] > 0 && estimate.annual[0] <= estimate.annual[1], country);
    assert.ok(estimate.annual[1] < 150 * 100000, `${country} stays under ₹1.5 crore a year`);
    assert.equal(estimate.breakdown.length, 6);
  }
  const usPrivate = estimateCost({ country: 'United States', type: 'Private', scholarship: 'A partial scholarship' });
  const usPublic = estimateCost({ country: 'United States' });
  assert.ok(usPrivate.annual[0] > usPublic.annual[0]);
  assert.ok(usPrivate.afterAward[0] < usPrivate.annual[0]);
  assert.equal(lakhRange([2400000, 3000000]), '₹24–30 lakh');
});

test('eligibility bands follow marks and subject prerequisites', () => {
  const base = { level: 'Undergraduate', stream: 'PCM (Physics, Chemistry, Maths)', country: 'United Kingdom', field: 'Engineering & Technology', english: '7.0 or above', activities: 'Some' };
  assert.equal(assessEligibility({ ...base, marks: 97 }).band, 'strong');
  assert.equal(assessEligibility({ ...base, marks: 60 }).band, 'building');
  const noMaths = assessEligibility({ ...base, marks: 97, stream: 'Humanities / Arts' });
  assert.ok(noMaths.results[0] > assessEligibility({ ...base, marks: 97 }).results[0], 'missing maths lowers the match');
  assert.ok(noMaths.notes.some(note => note.includes('Maths and Physics')));
});

test('loan check and grade conversions', () => {
  assert.equal(assessLoan({ need: 40, savings: 50, income: 100000, emis: 0, collateral: 'None', university: 'Top-ranked', years: 4 }).verdict, 'none');
  assert.equal(assessLoan({ need: 30, savings: 0, income: 200000, emis: 0, collateral: 'None', university: 'Top-ranked', years: 3 }).verdict, 'strong');
  assert.equal(assessLoan({ need: 120, savings: 0, income: 50000, emis: 10000, collateral: 'None', university: 'Other or not sure', years: 4 }).verdict, 'work');
  assert.equal(cgpaToPercent(9), 85.5);
  assert.equal(percentToGpa(82), 3.7);
});

test('tool signals raise intent and are cleaned', () => {
  const profile = { grade: 11, timeline: 'Just exploring', budget: 'Need guidance', destinations: ['United Kingdom'] };
  const plain = intentFor(profile);
  const engaged = intentFor(profile, [{ tool: 'cost', summary: {} }, { tool: 'eligibility', summary: { band: 'strong' } }, { tool: 'counsellor', summary: {} }]);
  assert.equal(engaged.score, plain.score + 4);
  assert.throws(() => cleanSignals([{ tool: 'hack', summary: {} }]));
  const [clean] = cleanSignals([{ tool: 'cost', summary: { note: 'x'.repeat(500), 'bad key': 1, list: ['a', 2], nested: { a: 1 } } }]);
  assert.equal(clean.summary.note.length, 300);
  assert.deepEqual(clean.summary.list, ['a']);
  assert.ok(!('bad key' in clean.summary) && !('nested' in clean.summary));
});

test('tool results reach the lead, the admin queue, and unlock resources', async () => {
  const api = createApi({ db, env });
  const call = client(api);
  assert.equal((await call('/api/school?school=greenwood')).body.lead, false);
  assert.equal((await call('/resources/comparison.html')).status, 403, 'guides are locked before a profile');
  assert.equal((await call('/api/signals', { signals: [{ tool: 'cost', summary: { note: 'x' } }] })).status, 403);

  const sent = await call('/api/otp', { school: 'greenwood', mobile: '9876500201' });
  await call('/api/verify', { code: sent.body.demoCode });
  const lead = await call('/api/leads', { ...student, signals: [
    { tool: 'cost', summary: { note: 'United Kingdom · Undergraduate → ₹30–40 lakh/yr' } },
    { tool: 'eligibility', summary: { note: 'strong', band: 'strong' } }
  ] });
  assert.equal(lead.status, 200);
  assert.equal(lead.body.intent, 'Medium', 'tool use lifts an exploring student from Low');
  assert.equal((await call('/api/school?school=greenwood')).body.lead, true);

  const asked = await call('/api/signals', { signals: [{ tool: 'counsellor', summary: { note: 'Asked from cost', from: 'cost' } }], callback: true });
  assert.equal(asked.body.callback, 'requested');
  assert.equal((await call('/api/signals', { signals: [{ tool: 'loan', summary: { note: 'strong', verdict: 'strong' } }], callback: true })).body.callback, 'existing');
  const [row] = await db.query(`select intent from leads where mobile = '9876500201'`);
  assert.equal(row.intent, 'High');

  const comparison = await call('/resources/comparison.html');
  assert.equal(comparison.status, 200);
  assert.match(comparison.body, /Country comparison guide/);
  const report = await call('/resources/report.html');
  assert.match(report.body, /Ravi Test/);
  assert.match(report.body, /₹30–40 lakh/);
  assert.equal((await call('/resources/missing.html')).status, 404);

  const admin = client(api);
  await admin('/api/admin/login', { password: env.ADMIN_PASSWORD });
  const { leads } = (await admin('/api/admin/leads')).body;
  const mine = leads.find(item => item.name === 'Ravi Test');
  assert.deepEqual(mine.signals.map(signal => signal.tool).sort(), ['cost', 'counsellor', 'eligibility', 'loan']);
  assert.equal(mine.handoff, 'callback');
  const csv = await admin('/api/admin/leads.csv');
  assert.match(csv.body, /Tool results/);
  assert.match(csv.body, /eligibility: strong/);
});

test('career explorer stages and Class 8', () => {
  assert.deepEqual(Object.values(stages).map(stage => stage.label), ['Classes 8–10', 'Classes 11–12', 'Undergraduate']);
  assert.equal(stageFor(8), 'discover');
  assert.equal(stageFor(10), 'discover');
  assert.equal(stageFor(12), 'decide');
  assert.equal(classes[0], 8);
  assert.equal(cleanSignals([{ tool: 'career', summary: { stage: 'decide', note: 'x' } }])[0].tool, 'career');
});

test('a Class 8 student can register', async () => {
  const call = client(createApi({ db, env }));
  const sent = await call('/api/otp', { school: 'greenwood', mobile: '9876500301' });
  await call('/api/verify', { code: sent.body.demoCode });
  assert.equal((await call('/api/leads', { ...student, grade: 8 })).status, 200);
  const login = client(createApi({ db, env }));
  await login('/api/login', { school: 'greenwood', password: 'greenwood-demo' });
  const report = (await login('/api/dashboard')).body;
  assert.equal(report.grades[0].label, 'Class 8');
  assert.equal(report.grades[0].count, 1);
});
