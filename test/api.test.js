import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { PGlite } from '@electric-sql/pglite';
import { createApi, intentFor } from '../server/api.js';
import { hashAccessCode } from '../server/session.js';
import { sendDueReminders } from '../server/reminders.js';

const base = 'http://localhost:4173';
let pg;
let db;

before(async () => {
  pg = new PGlite();
  await pg.exec(await readFile(new URL('../supabase/schema.sql', import.meta.url), 'utf8'));
  // Running the schema twice must be safe.
  await pg.exec(await readFile(new URL('../supabase/schema.sql', import.meta.url), 'utf8'));
  await pg.query('insert into schools (slug, name, access_hash) values ($1, $2, $3)', ['greenwood', 'Greenwood International School', await hashAccessCode('greenwood-demo')]);
  db = { query: async (text, params) => (await pg.query(text, params)).rows };
});

const env = extra => ({ SESSION_SECRET: 'x'.repeat(40), DEMO_MODE: 'true', ADMIN_PASSWORD: 'admin-password-123', COUNSELLOR_WHATSAPP: '+91 98765 43210', ...extra });

function client(api) {
  let cookie = '';
  return async function call(path, body, { method, headers = {}, raw } = {}) {
    const init = { method: method || (body === undefined && !raw ? 'GET' : 'POST'), headers: { ...headers, cookie } };
    if (body !== undefined) { init.body = JSON.stringify(body); init.headers['content-type'] = 'application/json'; }
    if (raw) init.body = raw;
    const response = await api(new Request(base + path, init));
    const set = response.headers.get('set-cookie');
    if (set) cookie = set.split(';')[0];
    const type = response.headers.get('content-type') || '';
    return { status: response.status, body: type.includes('json') ? await response.json() : Buffer.from(await response.arrayBuffer()), headers: response.headers };
  };
}

const student = { school: 'greenwood', name: 'Asha Test', grade: 12, city: 'Pune', email: '', destinations: ['Canada', 'Germany'],
  course: 'Engineering & Technology', timeline: 'This year', budget: '₹15–30 lakh', funding: 'Education loan', passport: 'Ready', consent: true };

test('scores intent from class, timeline, budget, funding, passport and destinations', () => {
  assert.equal(intentFor({ ...student, destinations: student.destinations }).intent, 'High');
  assert.equal(intentFor({ grade: 9, timeline: 'Just exploring', budget: 'Need guidance', destinations: [] }).intent, 'Low');
});

test('student flow: OTP, submit, handoff, planner, starter kit', async () => {
  const call = client(createApi({ db, env: env() }));
  const info = await call('/api/school?school=greenwood');
  assert.equal(info.body.school.name, 'Greenwood International School');
  assert.equal(info.body.otp, 'demo');
  assert.equal((await call('/api/school?school=missing')).status, 404);

  assert.equal((await call('/api/leads', student)).status, 403, 'unverified submit is refused');
  const sent = await call('/api/otp', { school: 'greenwood', mobile: '9876500001' });
  assert.equal(sent.status, 200);
  assert.match(sent.body.demoCode, /^\d{6}$/);
  assert.equal((await call('/api/verify', { code: '000000' === sent.body.demoCode ? '111111' : '000000' })).status, 400);
  assert.equal((await call('/api/verify', { code: sent.body.demoCode })).status, 200);

  assert.equal((await call('/api/leads', { ...student, consent: false })).status, 400, 'consent is required');
  const lead = await call('/api/leads', student);
  assert.equal(lead.status, 200);
  assert.equal(lead.body.intent, 'High');
  assert.match(lead.body.whatsapp, /^https:\/\/wa\.me\/919876543210\?text=/);
  const again = await call('/api/leads', { ...student, city: 'Mumbai' });
  assert.equal(again.status, 200);
  const rows = await db.query('select city, destinations from leads where mobile = $1', ['9876500001']);
  assert.equal(rows.length, 1, 'one lead per school and mobile');
  assert.deepEqual(rows[0].destinations, ['Canada', 'Germany']);

  const slots = await call('/api/slots');
  assert.ok(slots.body.slots.length > 0);
  const booked = await call('/api/handoff', { kind: 'booking', slot: slots.body.slots[0] });
  assert.equal(booked.status, 200);
  const after = await call('/api/slots');
  assert.equal(after.body.handoff.kind, 'booking');
  assert.ok(!after.body.slots.includes(slots.body.slots[0]));
  assert.equal((await call('/api/handoff', { kind: 'callback' })).status, 200);

  const guide = await call('/guide.html');
  assert.equal(guide.status, 200);
  assert.match(guide.body.toString(), /In association with Greenwood/);

  assert.equal((await call('/api/planner', { section: 'parent', contact: '9876500002', allowed: true })).status, 200);
  const planner = await call('/api/planner');
  assert.equal(planner.body.plan.parent, '9876500002');
  assert.equal(planner.body.student, 'Asha Test');
  const pdf = Buffer.from('%PDF-1.4 sample');
  const upload = await call('/api/planner/marksheet', undefined, { raw: pdf, headers: { 'content-type': 'application/pdf', 'x-file-name': 'marks.pdf' } });
  assert.equal(upload.status, 200);
  const download = await call('/api/planner/marksheet');
  assert.deepEqual(download.body, pdf);
});

test('booked slots cannot be double-booked by another student', async () => {
  const api = createApi({ db, env: env() });
  const first = client(api);
  const second = client(api);
  for (const [call, mobile] of [[first, '9876500011'], [second, '9876500012']]) {
    const sent = await call('/api/otp', { school: 'greenwood', mobile });
    await call('/api/verify', { code: sent.body.demoCode });
    await call('/api/leads', student);
  }
  const { body } = await first('/api/slots');
  const slot = body.slots[1];
  assert.equal((await first('/api/handoff', { kind: 'booking', slot })).status, 200);
  assert.equal((await second('/api/handoff', { kind: 'booking', slot })).status, 409);
});

test('OTP requests are rate limited per number', async () => {
  const call = client(createApi({ db, env: env() }));
  let last;
  for (let i = 0; i < 5; i++) {
    const fresh = client(createApi({ db, env: env() }));
    last = await fresh('/api/otp', { school: 'greenwood', mobile: '9876500099' });
  }
  assert.equal(last.status, 429);
  assert.equal((await call('/api/otp', { school: 'greenwood', mobile: '12345' })).status, 400);
});

test('mock OTP is the default when no SMS provider is set', async () => {
  const mock = client(createApi({ db, env: { SESSION_SECRET: 'x'.repeat(40) } }));
  assert.equal((await mock('/api/school?school=greenwood')).body.otp, 'demo');
  const sent = await mock('/api/otp', { school: 'greenwood', mobile: '9876500101' });
  assert.match(sent.body.demoCode, /^\d{6}$/);
});

test('a chosen SMS provider without its keys refuses to send codes', async () => {
  const call = client(createApi({ db, env: { SESSION_SECRET: 'x'.repeat(40), OTP_PROVIDER: 'msg91' } }));
  assert.equal((await call('/api/school?school=greenwood')).body.otp, 'unconfigured');
  assert.equal((await call('/api/otp', { school: 'greenwood', mobile: '9876500100' })).status, 503);
});

test('MSG91 provider sends and verifies through the MSG91 API', async () => {
  const calls = [];
  const fetchImpl = async (url, init) => {
    calls.push([url, init.headers.authkey]);
    const ok = !url.includes('/verify') || url.includes('otp=123456');
    return new Response(JSON.stringify({ type: ok ? 'success' : 'error' }), { status: 200 });
  };
  const call = client(createApi({ db, env: env({ OTP_PROVIDER: 'msg91', MSG91_AUTH_KEY: 'key', MSG91_TEMPLATE_ID: 'tpl' }), fetchImpl }));
  const sent = await call('/api/otp', { school: 'greenwood', mobile: '9876500200' });
  assert.equal(sent.status, 200);
  assert.equal(sent.body.demoCode, undefined);
  assert.match(calls[0][0], /template_id=tpl&mobile=919876500200/);
  assert.equal(calls[0][1], 'key');
  assert.equal((await call('/api/verify', { code: '654321' })).status, 400);
  assert.equal((await call('/api/verify', { code: '123456' })).status, 200);
});

test('Firebase provider accepts a valid token for an Indian number', async () => {
  const { generateKeyPair, SignJWT, exportJWK, createLocalJWKSet } = await import('jose');
  const { publicKey, privateKey } = await generateKeyPair('RS256');
  const jwk = { ...(await exportJWK(publicKey)), kid: 'k1', alg: 'RS256' };
  const keys = createLocalJWKSet({ keys: [jwk] });
  const token = phone => new SignJWT({ phone_number: phone, auth_time: Math.floor(Date.now() / 1000) })
    .setProtectedHeader({ alg: 'RS256', kid: 'k1' }).setIssuer('https://securetoken.google.com/demo-proj').setAudience('demo-proj')
    .setSubject('uid1').setIssuedAt().setExpirationTime('1h').sign(privateKey);
  const call = client(createApi({ db, env: env({ OTP_PROVIDER: 'firebase', FIREBASE_PROJECT_ID: 'demo-proj', FIREBASE_API_KEY: 'k' }), firebaseKeys: keys }));
  const info = await call('/api/school?school=greenwood');
  assert.equal(info.body.firebase.projectId, 'demo-proj');
  assert.equal((await call('/api/verify', { idToken: await token('+15551234567') })).status, 400);
  const ok = await call('/api/verify', { idToken: await token('+919876500300') });
  assert.equal(ok.status, 200);
  assert.equal(ok.body.mobile, '9876500300');
});

test('school dashboard shows aggregates only, QR and report', async () => {
  const call = client(createApi({ db, env: env() }));
  assert.equal((await call('/api/dashboard')).status, 401);
  assert.equal((await call('/api/login', { school: 'greenwood', password: 'wrong' })).status, 401);
  assert.equal((await call('/api/login', { school: 'greenwood', password: 'greenwood-demo' })).status, 200);
  const report = await call('/api/dashboard');
  assert.ok(report.body.total >= 3);
  assert.equal(report.body.studentLink, `${base}/s/greenwood`);
  assert.ok(!JSON.stringify(report.body).includes('9876500001'), 'no student contact details');
  const qr = await call('/api/qr');
  assert.equal(qr.headers.get('content-type'), 'image/png');
  const csv = await call('/api/report.csv');
  assert.match(csv.body.toString(), /Total registrations/);
});

test('admin can add schools, list leads, export CSV, and update status', async () => {
  const call = client(createApi({ db, env: env() }));
  assert.equal((await call('/api/admin/leads')).status, 401);
  assert.equal((await call('/api/admin/login', { password: 'nope' })).status, 401);
  assert.equal((await call('/api/admin/login', { password: 'admin-password-123' })).status, 200);
  const created = await call('/api/admin/schools', { slug: 'dps-pune', name: 'DPS Pune', accessCode: 'pune-secret-1', logo: '' });
  assert.equal(created.status, 200);
  assert.equal((await call('/api/admin/schools', { slug: 'dps-pune', name: 'DPS Pune', accessCode: 'pune-secret-1' })).status, 409);
  const schools = await call('/api/admin/schools');
  assert.ok(schools.body.schools.some(row => row.slug === 'dps-pune'));
  const leads = await call('/api/admin/leads');
  assert.ok(leads.body.leads.length >= 3);
  assert.equal(leads.body.leads[0].intent, 'High');
  assert.equal((await call('/api/admin/lead-status', { id: leads.body.leads[0].id, status: 'contacted' })).status, 200);
  const csv = (await call('/api/admin/leads.csv')).body.toString();
  assert.match(csv, /^Created,Intent,Score/);
  assert.match(csv, /contacted/);
  const school = client(createApi({ db, env: env() }));
  assert.equal((await school('/api/login', { school: 'dps-pune', password: 'pune-secret-1' })).status, 200);
});

test('cross-site POSTs and forged cookies are refused', async () => {
  const api = createApi({ db, env: env() });
  const response = await api(new Request(base + '/api/login', { method: 'POST', headers: { origin: 'https://evil.example', 'content-type': 'application/json' }, body: '{}' }));
  assert.equal(response.status, 403);
  const forged = Buffer.from(JSON.stringify({ s: 'greenwood', exp: Date.now() + 1e6 })).toString('base64url');
  const dash = await api(new Request(base + '/api/dashboard', { headers: { cookie: `higher=${forged}.abc` } }));
  assert.equal(dash.status, 401);
});

test('scheduled reminders send due notifications and remove them', async () => {
  const sub = { endpoint: 'https://fcm.googleapis.com/fcm/send/abc', keys: { auth: 'a'.repeat(22), p256dh: 'b'.repeat(87) } };
  await db.query(`insert into reminders (endpoint, auth, subscription, school_slug, due, expires) values ($1, $2, $3::jsonb, 'greenwood', now() - interval '1 minute', now() + interval '1 day')`,
    [sub.endpoint, sub.keys.auth, JSON.stringify(sub)]);
  const sent = [];
  const keys = (await import('web-push')).generateVAPIDKeys();
  const count = await sendDueReminders(db, { VAPID_PUBLIC_KEY: keys.publicKey, VAPID_PRIVATE_KEY: keys.privateKey, VAPID_SUBJECT: 'mailto:test@example.com' }, async (s, payload) => sent.push(JSON.parse(payload)));
  assert.equal(count, 1);
  assert.equal(sent[0].path, '/s/greenwood');
  assert.equal((await db.query('select count(*)::int as c from reminders'))[0].c, 0);
});
