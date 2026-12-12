import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { PGlite } from '@electric-sql/pglite';
import { createApi } from '../server/api.js';
import { hashAccessCode } from '../server/session.js';
import { seedDemo } from '../server/discover.js';
import { report, bestOf, cleanSubjects, germanGrade, cgpaToPercent, meetsRequirement, pcm } from '../src/discover/marks.js';
import { futureCard, streamFit, questsFor, swipes, milestoneFor, currentSeason } from '../src/discover/content.js';

let db;
before(async () => {
  const pg = new PGlite();
  const schema = await readFile(new URL('../supabase/schema.sql', import.meta.url), 'utf8');
  await pg.exec(schema);
  await pg.exec(schema);
  await pg.query('insert into schools (slug, name, access_hash) values ($1, $2, $3)', ['greenwood', 'Greenwood International School', await hashAccessCode('greenwood-demo')]);
  db = { query: async (text, params) => (await pg.query(text, params)).rows };
  await seedDemo(db);
  await seedDemo(db);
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
async function verified(call, mobile) {
  const sent = await call('/api/otp', { school: 'greenwood', mobile });
  assert.equal(sent.status, 200);
  assert.equal((await call('/api/verify', { code: sent.body.demoCode })).status, 200);
}

test('marks: percentage, best five with a core subject, PCM, and conversions', () => {
  const rows = [
    { name: 'English', marks: 62, max: 100, core: true }, { name: 'Physics', marks: 88, max: 100 }, { name: 'Chemistry', marks: 79, max: 100 },
    { name: 'Mathematics', marks: 95, max: 100 }, { name: 'Computer Science', marks: 91, max: 100 }, { name: 'Physical Education', marks: 70, max: 100 }
  ];
  const subjects = cleanSubjects(rows);
  const best = bestOf(subjects, 5);
  assert.ok(best.subjects.some(s => s.name === 'English'));
  assert.ok(!best.subjects.some(s => s.name === 'Physical Education'));
  assert.equal(best.percent, 83);
  assert.equal(pcm(subjects), 87.33);
  const r = report('cbse', rows);
  assert.equal(r.percent, 80.83);
  assert.equal(r.subjects.find(s => s.name === 'Mathematics').grade, 'A1');
  assert.equal(r.weakest, 'English');
  assert.equal(cgpaToPercent(9.2), 87.4);
  assert.equal(germanGrade(100, 33), 1);
  assert.equal(germanGrade(33, 33), 4);
  assert.equal(germanGrade(20, 33), null);
  assert.equal(meetsRequirement(subjects, 80, 4).meets, true);
  // A better second CBSE attempt replaces the first; a worse one does not.
  assert.equal(cleanSubjects([{ name: 'Maths', marks: 60, second: 75, max: 100 }])[0].marks, 75);
  assert.equal(cleanSubjects([{ name: 'Maths', marks: 60, second: 50, max: 100 }])[0].marks, 60);
  assert.equal(cleanSubjects([{ name: 'Maths', marks: 120, max: 100 }]).length, 0);
});

test('Orbi reading and stream fit use the answers', () => {
  const card = futureCard([['coding', 'puzzles'], 'I', 'R', 'I', 'I']);
  assert.equal(card.code, 'IR');
  assert.equal(card.title, 'The Explorer-Builder');
  assert.equal(card.careers.length, 3);
  assert.deepEqual(card.hobbies, ['coding', 'puzzles']);
  assert.equal(swipes.length, 5);
  // One hobby and "none of these" answers don't force a type.
  const open = futureCard([['art'], null, null, null, 'A']);
  assert.equal(open.title, 'The Open Explorer');
  // Unknown hobbies are ignored.
  assert.deepEqual(futureCard([['art', 'hacking'], 'A', 'A', 'S', 'S']).hobbies, ['art']);
  const fit = streamFit({ I: 3, S: 2 }, { science: 85, maths: 45 });
  assert.equal(fit[0].key, 'pcb');
  assert.ok(fit.find(f => f.key === 'pcm').reasons.some(r => r.includes('Maths needs work')));
  assert.ok(questsFor(10).some(q => q.key === 'stream-plan'));
  assert.equal(milestoneFor(10), 'stream-plan');
  assert.equal(currentSeason(new Date('2026-12-12')), 'try');
});

test('student joins with a class code, plays a quest, and a parent signs the stream plan', async () => {
  const api = createApi({ db, env });
  const kid = client(api);
  await verified(kid, '9811111111');
  const join = await kid('/api/discover/login', { school: 'greenwood', role: 'student', name: 'Riya Test', joinCode: 'grn10a', consent: true, parentMobile: '9822222222',
    card: futureCard([['helping', 'reading'], 'I', 'S', 'I', 'S']) });
  assert.equal(join.status, 200, JSON.stringify(join.body));
  let me = (await kid('/api/discover/me')).body;
  assert.equal(me.student.grade, 10);
  assert.equal(me.student.section, '10A');
  assert.equal(me.student.card.code, 'IS');
  assert.deepEqual(me.student.card.hobbies, ['helping', 'reading']);

  // Wrong length answers are refused; a full quest saves careers and the stream choice.
  assert.equal((await kid('/api/discover/quest', { key: 'stream-know', answers: ['x'] })).status, 400);
  assert.equal((await kid('/api/discover/quest', { key: 'next-plan', answers: ['a', 'b', []] })).status, 400);
  assert.equal((await kid('/api/discover/quest', { key: 'stream-know', answers: ['Commerce', ['doctor', 'psych', 'nope']] })).status, 200);
  assert.equal((await kid('/api/discover/quest', { key: 'stream-plan', answers: ['pcb', 'Humanities / Arts', 'I like biology'] })).status, 200);
  const marks = await kid('/api/discover/marks', { exam: 'Half-yearly', board: 'cbse', subjects: [{ name: 'Science', marks: 85, max: 100 }, { name: 'Maths', marks: 70, max: 100 }] });
  assert.equal(marks.body.report.percent, 77.5);
  me = (await kid('/api/discover/me')).body;
  assert.deepEqual(me.student.saved.sort(), ['doctor', 'psych']);
  assert.equal(me.student.milestones[0].choice, 'pcb');

  // A teacher sees progress but not flags or answers.
  const teacher = client(api);
  assert.equal((await teacher('/api/staff/login', { school: 'greenwood', login: 'teacher-demo', password: 'wrong-code' })).status, 401);
  assert.equal((await teacher('/api/staff/login', { school: 'greenwood', login: 'teacher-demo', password: 'teacher-demo-code' })).status, 200);
  const view = (await teacher('/api/staff/overview')).body;
  assert.equal(view.role, 'teacher');
  const row = view.students.find(s => s.name === 'Riya Test');
  assert.equal(row.done, 2);
  assert.equal(row.flags, undefined);
  assert.equal((await teacher(`/api/staff/student?id=${row.id}`)).status, 403);

  // A parent with an unknown number is told to ask their child; the linked parent signs after the counsellor.
  const stranger = client(api);
  await verified(stranger, '9833333333');
  assert.equal((await stranger('/api/discover/login', { school: 'greenwood', role: 'parent', name: 'Someone' })).status, 404);
  const parent = client(api);
  await verified(parent, '9822222222');
  assert.equal((await parent('/api/discover/login', { school: 'greenwood', role: 'parent', name: 'Meena Test' })).status, 200);
  const family = (await parent('/api/discover/me')).body;
  assert.equal(family.children[0].name, 'Riya Test');
  assert.equal(family.children[0].quests[0].answers, undefined);
  assert.equal((await parent('/api/discover/parent-sign', { studentId: row.id, milestone: 'stream-plan' })).status, 200);

  const counsellor = client(api);
  assert.equal((await counsellor('/api/staff/login', { school: 'greenwood', login: 'counsellor-demo', password: 'counsellor-demo-code' })).status, 200);
  const flagged = (await counsellor('/api/staff/overview')).body.students.find(s => s.id === row.id);
  assert.ok(flagged.flags.includes('Milestone waiting for your sign-off'));
  const detail = (await counsellor(`/api/staff/student?id=${row.id}`)).body;
  assert.equal(detail.parentMobile, undefined);
  assert.equal((await counsellor('/api/staff/note', { studentId: row.id, note: 'Talked about PCB.' })).status, 200);
  assert.equal((await counsellor('/api/staff/signoff', { studentId: row.id, milestone: 'stream-plan' })).status, 200);
  const signed = (await kid('/api/discover/me')).body.student.milestones[0];
  assert.ok(signed.counsellorAt && signed.parentAt);
});

test('principal adds a section and staff; returning student signs straight in', async () => {
  const api = createApi({ db, env });
  const principal = client(api);
  assert.equal((await principal('/api/staff/login', { school: 'greenwood', login: 'principal', password: 'greenwood-demo' })).status, 200);
  const section = await principal('/api/staff/section', { grade: 9, name: 'b' });
  assert.match(section.body.joinCode, /^[A-Z0-9]{6}$/);
  assert.equal((await principal('/api/staff/section', { grade: 9, name: 'B' })).status, 409);
  assert.equal((await principal('/api/staff/section', { grade: 9, name: 'C', stream: 'pcm' })).status, 400);
  assert.equal((await principal('/api/staff/member', { name: 'Ms New', role: 'teacher', login: 'ms-new', accessCode: 'long-enough-code' })).status, 200);
  assert.equal((await principal('/api/staff/member', { name: 'Ms New', role: 'teacher', login: 'ms-new', accessCode: 'long-enough-code' })).status, 409);
  const overview = (await principal('/api/staff/overview')).body;
  assert.ok(overview.staff.some(s => s.login === 'ms-new'));
  assert.ok(overview.sections.some(s => s.grade === 9 && s.name === 'B'));
  const csv = await principal('/api/staff/report.csv');
  assert.match(csv.body, /Section,Students/);

  const kid = client(api);
  await verified(kid, '9811111111');
  const again = await kid('/api/discover/login', { school: 'greenwood', role: 'student' });
  assert.equal(again.body.returning, true);
  const newKid = client(api);
  await verified(newKid, '9844444444');
  assert.equal((await newKid('/api/discover/login', { school: 'greenwood', role: 'student', name: 'No Consent', grade: 8 })).status, 400);
  assert.equal((await newKid('/api/discover/login', { school: 'greenwood', role: 'student', name: 'Bad Code', joinCode: 'ZZZZZZ', consent: true })).status, 404);
  assert.equal((await newKid('/api/discover/quest', { key: 'spark-swipe', answers: [] })).status, 401);
});

test('a parent can start for their child, book a counsellor, and the admin sees a hot lead', async () => {
  const api = createApi({ db, env });
  const mum = client(api);
  await verified(mum, '9855555555');
  assert.equal((await mum('/api/discover/login', { school: 'direct', role: 'parent', name: 'Sunita Test' })).status, 404);
  assert.equal((await mum('/api/discover/login', { school: 'direct', role: 'parent', name: 'Sunita Test', consent: true, child: { name: 'Aarav Test', grade: 11, city: 'Delhi' } })).status, 200);
  const family = (await mum('/api/discover/me')).body;
  assert.equal(family.children[0].name, 'Aarav Test');
  const id = family.children[0].id;
  assert.equal((await mum('/api/discover/card', { studentId: id, card: futureCard([['selling'], 'E', 'E', 'C', 'C']) })).status, 200);
  assert.equal((await mum('/api/discover/counsel', { studentId: id, topic: 'Not a topic' })).status, 400);
  assert.equal((await mum('/api/discover/counsel', { studentId: id, topic: 'Study abroad', preferred: 'Evenings' })).status, 200);

  const admin = client(api);
  assert.equal((await admin('/api/admin/discover')).status, 401);
  await admin('/api/admin/login', { password: 'admin-password-123' });
  const { leads } = (await admin('/api/admin/discover')).body;
  const lead = leads.find(l => l.name === 'Aarav Test');
  assert.equal(lead.warmth, 'Hot');
  assert.equal(lead.requests[0].topic, 'Study abroad');
  assert.equal(lead.parent_name, 'Sunita Test');
  assert.equal((await admin('/api/admin/request-status', { id: lead.requests[0].id, status: 'booked' })).status, 200);
  const csv = await admin('/api/admin/discover.csv');
  assert.match(csv.body, /Aarav Test/);
  // Direct students land on the Higher Path school; its access code can never be used to sign in.
  assert.equal((await admin('/api/school')).body.school.slug, 'direct');
  assert.equal((await client(api)('/api/staff/login', { school: 'direct', login: 'principal', password: 'disabled' })).status, 401);
});
