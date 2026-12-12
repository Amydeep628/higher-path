import { randomInt } from 'node:crypto';
import { allQuestKeys, questsFor, milestones, milestoneFor, careers, streams, hobbyIds } from '../src/discover/content.js';
import { boards, report } from '../src/discover/marks.js';
import { checkAccessCode, hashAccessCode } from './session.js';

const mobilePattern = /^[6-9]\d{9}$/;
const loginPattern = /^[a-z0-9-]{3,40}$/;
const careerIds = new Set(careers.map(c => c.id));
const consentVersion = 'discover-v1';
const roles = ['teacher', 'counsellor'];
export const counselTopics = ['Choosing a stream', 'Career clarity', 'College and course shortlist', 'Study abroad', 'Exam stress and motivation', 'Psychometric report review'];
const requestStatuses = ['new', 'contacted', 'booked', 'paid', 'closed'];

// How warm a direct lead is, for the Higher Path counselling team. Hot leads get a call first.
export function warmth(lead) {
  let score = 0;
  if (lead.grade >= 10) score += 2;
  if (lead.grade >= 11) score += 1;
  if (lead.card) score += 1;
  score += Math.min(4, lead.quests || 0);
  if (lead.marks) score += 1;
  if (lead.parentLinked) score += 2;
  if (lead.requests) score += 5;
  return { score, label: score >= 9 ? 'Hot' : score >= 5 ? 'Warm' : 'Cold' };
}

const codeLetters = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const joinCode = () => Array.from({ length: 6 }, () => codeLetters[randomInt(codeLetters.length)]).join('');

// Answers arrive from the browser: keep them short and plain.
function cleanAnswers(input) {
  if (!Array.isArray(input) || input.length > 10) return null;
  const out = [];
  for (const value of input) {
    if (typeof value === 'string') out.push(value.slice(0, 600));
    else if (typeof value === 'number' && Number.isFinite(value)) out.push(value);
    else if (Array.isArray(value) && value.length <= 30 && value.every(item => typeof item === 'string')) out.push(value.map(item => item.slice(0, 80)));
    else if (Array.isArray(value) && value.length <= 30 && value.every(item => Number.isInteger(item) && item >= 1 && item <= 5)) out.push(value);
    else if (value == null) out.push(null);
    else return null;
  }
  return out;
}

/** Demo data for local preview and tests: three sections, a teacher and a counsellor. */
export async function seedDemo(db, slug = 'greenwood') {
  const teacher = await db.query(`insert into staff (school_slug, name, role, login, access_hash) values ($1, 'Ms Rao', 'teacher', 'teacher-demo', $2)
    on conflict (school_slug, login) do update set name = excluded.name returning id`, [slug, await hashAccessCode('teacher-demo-code')]);
  await db.query(`insert into staff (school_slug, name, role, login, access_hash) values ($1, 'Mr Khan', 'counsellor', 'counsellor-demo', $2)
    on conflict (school_slug, login) do nothing`, [slug, await hashAccessCode('counsellor-demo-code')]);
  for (const [grade, name, code] of [[8, 'A', 'GRN08A'], [10, 'A', 'GRN10A'], [12, 'A', 'GRN12A']]) {
    await db.query(`insert into sections (school_slug, grade, name, join_code, teacher_id) values ($1, $2, $3, $4, $5)
      on conflict (school_slug, grade, name) do nothing`, [slug, grade, name, code, teacher[0].id]);
  }
}

export function createDiscover({ db, fail, rateLimited, recordEvent }) {
  const one = async (text, params) => (await db.query(text, params))[0];

  async function studentView(id, { forParent = false } = {}) {
    const student = await one(`select st.id, st.name, st.grade, st.board, st.parent_mobile, st.parent_name, st.school_slug,
        s.name as school, sec.name as section, sec.grade as section_grade
      from students st join schools s on s.slug = st.school_slug left join sections sec on sec.id = st.section_id where st.id = $1`, [id]);
    if (!student) return null;
    const card = await one('select code, title, careers, scores, hobbies, created_at from future_cards where student_id = $1 order by created_at desc limit 1', [id]);
    const quests = await db.query('select quest_key, answers, xp, completed_at from quest_progress where student_id = $1', [id]);
    const saved = (await db.query('select career from saved_careers where student_id = $1 order by created_at', [id])).map(row => row.career);
    const marks = await db.query('select id, exam, board, subjects, percent, created_at from marks where student_id = $1 order by created_at desc limit 6', [id]);
    const stones = await db.query('select milestone, choice, counsellor_at, parent_at from milestones where student_id = $1', [id]);
    return {
      id: student.id, name: student.name, grade: student.grade, board: student.board, school: student.school,
      section: student.section ? `${student.section_grade}${student.section}` : null,
      parentMobile: forParent ? undefined : student.parent_mobile, parentName: student.parent_name,
      card: card && { ...card, created_at: new Date(card.created_at).toISOString() },
      // A parent sees which quests are done, not the student's written answers.
      quests: quests.map(row => ({ key: row.quest_key, xp: row.xp, completedAt: new Date(row.completed_at).toISOString(), answers: forParent ? undefined : row.answers })),
      saved,
      marks: marks.map(row => ({ ...row, percent: Number(row.percent), created_at: new Date(row.created_at).toISOString() })),
      milestones: stones.map(row => ({ key: row.milestone, choice: row.choice, counsellorAt: row.counsellor_at && new Date(row.counsellor_at).toISOString(), parentAt: row.parent_at && new Date(row.parent_at).toISOString() }))
    };
  }

  const touch = id => db.query('update students set last_active = now() where id = $1', [id]);

  async function saveCard(studentId, card) {
    if (!card || typeof card !== 'object' || !/^[RIASEC]{2}$/.test(card.code) || typeof card.title !== 'string' || card.title.length > 60 ||
        !Array.isArray(card.careers) || card.careers.length > 5 || !card.careers.every(id => careerIds.has(id))) fail(400, 'Orbi couldn’t read that card. Try the reading again.');
    const scores = Object.fromEntries(Object.entries(card.scores || {}).filter(([k, v]) => /^[RIASEC]$/.test(k) && Number.isInteger(v) && v >= 0 && v < 100));
    const picked = Array.isArray(card.hobbies) ? card.hobbies.filter(id => hobbyIds.has(id)).slice(0, 5) : [];
    await db.query('insert into future_cards (student_id, code, title, careers, scores, hobbies) values ($1, $2, $3, $4, $5::jsonb, $6)',
      [studentId, card.code, card.title, card.careers, JSON.stringify(scores), picked]);
  }

  // ----- Staff -----
  async function visibleSections(staff) {
    if (staff.role === 'teacher') return db.query('select * from sections where school_slug = $1 and teacher_id = $2 order by grade, name', [staff.school, staff.id]);
    return db.query('select * from sections where school_slug = $1 order by grade, name', [staff.school]);
  }

  async function overview(staff) {
    const sections = await visibleSections(staff);
    const ids = sections.map(s => s.id);
    const students = ids.length ? await db.query(`select st.id, st.name, st.grade, st.section_id, st.last_active,
        (select count(*)::int from quest_progress q where q.student_id = st.id) as done,
        (select code from future_cards f where f.student_id = st.id order by f.created_at desc limit 1) as code,
        (select json_agg(json_build_object('key', m.milestone, 'choice', m.choice, 'counsellor', m.counsellor_at is not null, 'parent', m.parent_at is not null)) from milestones m where m.student_id = st.id) as stones
      from students st where st.section_id = any($1::uuid[]) order by st.name`, [ids]) : [];
    const now = Date.now();
    const rows = students.map(st => {
      const total = questsFor(st.grade).length;
      const stones = (typeof st.stones === 'string' ? JSON.parse(st.stones) : st.stones) || [];
      const due = milestoneFor(st.grade);
      const stone = stones.find(m => m.key === due);
      const inactiveDays = Math.floor((now - new Date(st.last_active).getTime()) / 86_400_000);
      const flags = [];
      if (inactiveDays >= 21) flags.push(`No activity in ${inactiveDays} days`);
      if (st.grade === 10 && !stone?.choice) flags.push('Stream plan not started');
      if (stone?.choice && !stone.counsellor) flags.push('Milestone waiting for your sign-off');
      return { id: st.id, name: st.name, grade: st.grade, section: st.section_id, done: st.done, total,
        status: st.done === 0 ? 'Not started' : st.done >= total ? 'Done' : 'In progress',
        interest: st.code ? st.code[0] : null, milestone: due && { key: due, choice: stone?.choice || null, counsellor: !!stone?.counsellor, parent: !!stone?.parent },
        inactiveDays, flags };
    });
    const interests = Object.fromEntries([...'RIASEC'].map(l => [l, rows.filter(r => r.interest === l).length]));
    const tenth = rows.filter(r => r.grade === 10);
    const staffList = staff.role === 'principal' ? await db.query('select id, name, role, login from staff where school_slug = $1 and active order by role, name', [staff.school]) : undefined;
    return {
      role: staff.role, name: staff.name,
      sections: sections.map(s => {
        const mine = rows.filter(r => r.section === s.id);
        return { id: s.id, grade: s.grade, name: s.name, stream: s.stream, joinCode: s.join_code, teacherId: s.teacher_id,
          students: mine.length, completion: mine.length ? Math.round(mine.reduce((sum, r) => sum + r.done / r.total, 0) / mine.length * 100) : 0 };
      }),
      // Teachers see progress and top interest only; names with flags go to counsellors and the principal.
      students: rows.map(r => staff.role === 'teacher' ? { ...r, flags: undefined } : r),
      interests,
      streamReadiness: { total: tenth.length, chosen: tenth.filter(r => r.milestone?.choice).length, signed: tenth.filter(r => r.milestone?.counsellor).length },
      staff: staffList
    };
  }

  async function staffStudent(staff, id) {
    if (staff.role === 'teacher') fail(403, 'Only counsellors and the principal can open a student’s answers.');
    const row = await one('select id from students where id = $1::uuid and school_slug = $2', [id, staff.school]).catch(() => null);
    if (!row) fail(404, 'We couldn’t find that student.');
    const view = await studentView(id);
    const notes = staff.role === 'counsellor' ? await db.query(`select n.note, n.created_at, s.name as author from counsellor_notes n left join staff s on s.id = n.staff_id
      where n.student_id = $1 order by n.created_at desc`, [id]) : [];
    return { ...view, parentMobile: undefined, notes: notes.map(n => ({ ...n, created_at: new Date(n.created_at).toISOString() })) };
  }

  return async function route(request, session, path, url, jsonBody, clientIp) {
    const method = request.method;
    const student = session.ds;
    const parent = session.dp;
    const staff = session.st;

    if (method === 'GET') {
      if (path === '/api/discover/me') {
        if (student) {
          await touch(student);
          const view = await studentView(student);
          if (!view) return { body: { role: null }, session: { ...session, ds: null } };
          return { body: { role: 'student', student: view } };
        }
        if (parent) {
          const kids = await db.query('select id from students where school_slug = $1 and parent_mobile = $2 order by name', [parent.s, parent.m]);
          const children = await Promise.all(kids.map(k => studentView(k.id, { forParent: true })));
          return { body: { role: 'parent', parentName: parent.n || children[0]?.parentName || '', children } };
        }
        return { body: { role: null } };
      }
      if (path === '/api/admin/discover' || path === '/api/admin/discover.csv') {
        if (!session.a) fail(401, 'Sign in as an administrator.');
        const rows = await db.query(`select st.id, st.created_at, st.name, st.mobile, st.grade, st.city, st.board, st.parent_mobile, st.parent_name,
            s.name as school, st.school_slug, st.last_active,
            (select title from future_cards f where f.student_id = st.id order by f.created_at desc limit 1) as card,
            (select count(*)::int from quest_progress q where q.student_id = st.id) as quests,
            (select count(*)::int from marks m where m.student_id = st.id) as marks,
            (select coalesce(json_agg(json_build_object('id', r.id, 'topic', r.topic, 'by', r.requested_by, 'preferred', r.preferred, 'status', r.status, 'at', r.created_at) order by r.created_at desc), '[]'::json)
              from counselling_requests r where r.student_id = st.id) as requests
          from students st join schools s on s.slug = st.school_slug order by st.created_at desc limit 2000`);
        const leads = rows.map(row => {
          const requests = typeof row.requests === 'string' ? JSON.parse(row.requests) : row.requests;
          const w = warmth({ grade: row.grade, card: row.card, quests: row.quests, marks: row.marks, parentLinked: !!row.parent_name, requests: requests.length });
          return { ...row, requests, warmth: w.label, score: w.score, created_at: new Date(row.created_at).toISOString(), last_active: new Date(row.last_active).toISOString() };
        }).sort((a, b) => b.score - a.score || b.created_at.localeCompare(a.created_at));
        if (path.endsWith('.csv')) {
          const cell = value => { const t = String(value ?? ''); const safe = /^[=+\-@\t\r]/.test(t) ? `'${t}` : t; return /[",\n\r]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe; };
          const lines = [['Joined', 'Warmth', 'Score', 'Student', 'Mobile', 'Class', 'City', 'School', 'Parent', 'Parent mobile', 'Future Card', 'Quests', 'Counselling requests'],
            ...leads.map(l => [l.created_at, l.warmth, l.score, l.name, l.mobile, l.grade, l.city, l.school, l.parent_name, l.parent_mobile, l.card, l.quests,
              l.requests.map(r => `${r.topic} (${r.by}, ${r.status})`).join('; ')])];
          return { raw: lines.map(line => line.map(cell).join(',')).join('\r\n') + '\r\n', type: 'text/csv; charset=utf-8',
            headers: { 'Content-Disposition': 'attachment; filename="higher-path-discover-leads.csv"' } };
        }
        return { body: { leads: leads.slice(0, 300) } };
      }
      if (path === '/api/staff/overview') {
        if (!staff) fail(401, 'Sign in with your staff code.');
        return { body: await overview(staff) };
      }
      if (path === '/api/staff/student') {
        if (!staff) fail(401, 'Sign in with your staff code.');
        return { body: await staffStudent(staff, String(url.searchParams.get('id') || '')) };
      }
      if (path === '/api/staff/report.csv') {
        if (!staff || staff.role === 'teacher') fail(401, 'Sign in as the principal or counsellor.');
        const data = await overview(staff);
        const lines = [['Section', 'Students', 'Programme completion %', 'Join code'],
          ...data.sections.map(s => [`${s.grade}${s.name}`, s.students, s.completion, s.joinCode]),
          [], ['Interest', 'Students'], ...Object.entries(data.interests).map(([k, v]) => [k, v]),
          [], ['Class 10 stream plans', `${data.streamReadiness.chosen} of ${data.streamReadiness.total} chosen, ${data.streamReadiness.signed} signed off`]];
        return { raw: lines.map(line => line.join(',')).join('\r\n') + '\r\n', type: 'text/csv; charset=utf-8',
          headers: { 'Content-Disposition': `attachment; filename="${staff.school}-programme-report.csv"` } };
      }
      return null;
    }

    if (method !== 'POST') return null;
    const body = await jsonBody(request);

    if (path === '/api/discover/login') {
      if (!session.v || session.v.e < Date.now()) fail(403, 'Verify your mobile number again to continue.');
      const mobile = session.v.m;
      const school = String(body.school || '');
      if (!await one('select 1 from schools where slug = $1 and active', [school])) fail(404, 'This school link could not be found.');
      const base = { ...session, ds: null, dp: null };
      if (body.role === 'parent') {
        const name = String(body.name || '').trim().slice(0, 100);
        const kids = await db.query('select id from students where school_slug = $1 and parent_mobile = $2', [school, mobile]);
        if (!kids.length && !body.child) fail(404, 'No student has added this number yet. Add your child’s details below, or ask your child to add your number under Me.');
        if (!kids.length) {
          // A parent can start for their child. The family shares the parent's number until the child signs in with their own.
          if (name.length < 2) fail(400, 'Enter your name.');
          const child = body.child;
          const childName = String(child.name || '').trim();
          const grade = Number(child.grade);
          if (childName.length < 2 || childName.length > 100 || !(grade >= 8 && grade <= 12)) fail(400, 'Enter your child’s name and class.');
          if (body.consent !== true) fail(400, 'Tick the box to agree to how we use these details.');
          const board = Object.hasOwn(boards, child.board) ? child.board : 'cbse';
          await db.query(`insert into students (school_slug, mobile, name, grade, board, parent_mobile, parent_name, city, consent)
            values ($1, $2, $3, $4, $5, $2, $6, $7, $8) on conflict (school_slug, mobile) do update set parent_mobile = excluded.parent_mobile, parent_name = excluded.parent_name`,
          [school, mobile, childName, grade, board, name, String(child.city || '').trim().slice(0, 100) || null, consentVersion]);
        }
        if (name.length >= 2) await db.query('update students set parent_name = $3 where school_slug = $1 and parent_mobile = $2', [school, mobile, name]);
        return { body: { role: 'parent' }, session: { ...base, dp: { m: mobile, s: school, n: name } } };
      }
      const existing = await one('select id from students where school_slug = $1 and mobile = $2', [school, mobile]);
      if (existing) {
        if (body.card) await saveCard(existing.id, body.card);
        await touch(existing.id);
        return { body: { role: 'student', returning: true }, session: { ...base, ds: existing.id } };
      }
      const name = String(body.name || '').trim();
      if (name.length < 2 || name.length > 100) fail(400, 'Enter your name.');
      if (body.consent !== true) fail(400, 'Tick the box to confirm a parent or guardian knows you are using Higher Path.');
      let grade = Number(body.grade);
      let sectionId = null;
      const code = String(body.joinCode || '').trim().toUpperCase();
      if (code) {
        if (await rateLimited(`join:${clientIp}`, 20, 15)) fail(429, 'Too many tries. Wait 15 minutes.');
        const section = await one('select id, grade from sections where join_code = $1 and school_slug = $2', [code, school]);
        if (!section) { await recordEvent(`join:${clientIp}`); fail(404, 'That class code doesn’t match your school. Check it with your class teacher.'); }
        sectionId = section.id;
        grade = section.grade;
      }
      if (!(grade >= 8 && grade <= 12)) fail(400, 'Choose your class.');
      const board = Object.hasOwn(boards, body.board) ? body.board : 'cbse';
      const city = String(body.city || '').trim().slice(0, 100) || null;
      const parentMobile = body.parentMobile ? String(body.parentMobile) : null;
      if (parentMobile && (!mobilePattern.test(parentMobile) || parentMobile === mobile)) fail(400, 'Enter your parent’s 10-digit mobile number, different from yours.');
      const row = await one(`insert into students (school_slug, section_id, mobile, name, grade, board, parent_mobile, city, consent)
        values ($1, $2, $3, $4, $5, $6, $7, $8, $9) returning id`, [school, sectionId, mobile, name, grade, board, parentMobile, city, consentVersion]);
      if (body.card) await saveCard(row.id, body.card);
      return { body: { role: 'student', returning: false }, session: { ...base, ds: row.id } };
    }

    if (path === '/api/discover/logout') return { body: { done: true }, session: { ...session, ds: null, dp: null, v: null } };

    if (path === '/api/staff/login') {
      const school = String(body.school || '').trim().toLowerCase();
      const login = String(body.login || '').trim().toLowerCase();
      if (await rateLimited(`staff:${school}:${login}`, 8, 15) || await rateLimited(`staff-ip:${clientIp}`, 20, 15)) fail(429, 'Too many attempts. Try again in 15 minutes.');
      const failed = async () => {
        await Promise.all([recordEvent(`staff:${school}:${login}`), recordEvent(`staff-ip:${clientIp}`)]);
        fail(401, 'Check your school code, staff login and access code.');
      };
      if (login === 'principal') {
        const row = await one('select slug, access_hash from schools where slug = $1 and active', [school]);
        if (!row || !await checkAccessCode(body.password, row.access_hash)) return failed();
        return { body: { role: 'principal' }, session: { ...session, st: { id: null, role: 'principal', school, name: 'Principal' }, s: school } };
      }
      const row = loginPattern.test(login) ? await one('select id, name, role, access_hash from staff where school_slug = $1 and login = $2 and active', [school, login]) : null;
      if (!row || !await checkAccessCode(body.password, row.access_hash)) return failed();
      return { body: { role: row.role }, session: { ...session, st: { id: row.id, role: row.role, school, name: row.name } } };
    }
    if (path === '/api/staff/logout') return { body: { done: true }, session: { ...session, st: null } };

    if (path.startsWith('/api/staff/')) {
      if (!staff) fail(401, 'Sign in with your staff code.');
      if (path === '/api/staff/section') {
        if (staff.role !== 'principal') fail(403, 'Only the principal can add sections.');
        const grade = Number(body.grade);
        const name = String(body.name || '').trim().toUpperCase();
        const stream = body.stream && Object.hasOwn(streams, body.stream) ? body.stream : null;
        if (!(grade >= 8 && grade <= 12) || !/^[A-Z0-9 -]{1,12}$/.test(name)) fail(400, 'Choose a class and a section name such as A.');
        if (stream && grade < 11) fail(400, 'Streams apply to Classes 11 and 12 only.');
        const teacher = body.teacherId ? await one(`select id from staff where id = $1::uuid and school_slug = $2 and role = 'teacher'`, [String(body.teacherId), staff.school]).catch(() => null) : null;
        for (let attempt = 0; attempt < 5; attempt++) {
          try {
            const row = await one(`insert into sections (school_slug, grade, name, stream, join_code, teacher_id) values ($1, $2, $3, $4, $5, $6) returning join_code`,
              [staff.school, grade, name, stream, joinCode(), teacher?.id || null]);
            return { body: { joinCode: row.join_code } };
          } catch (error) {
            if (error.code !== '23505') throw error;
            if (await one('select 1 from sections where school_slug = $1 and grade = $2 and name = $3', [staff.school, grade, name])) fail(409, 'That section already exists.');
          }
        }
        fail(500, 'Try again.');
      }
      if (path === '/api/staff/assign') {
        if (staff.role !== 'principal') fail(403, 'Only the principal can assign class teachers.');
        const teacher = body.teacherId ? await one(`select id from staff where id = $1::uuid and school_slug = $2 and role = 'teacher'`, [String(body.teacherId), staff.school]).catch(() => null) : null;
        await db.query('update sections set teacher_id = $3 where id = $1::uuid and school_slug = $2', [String(body.sectionId), staff.school, teacher?.id || null]);
        return { body: { saved: true } };
      }
      if (path === '/api/staff/member') {
        if (staff.role !== 'principal') fail(403, 'Only the principal can add staff.');
        const name = String(body.name || '').trim();
        const login = String(body.login || '').trim().toLowerCase();
        const code = String(body.accessCode || '');
        if (name.length < 2 || name.length > 100) fail(400, 'Enter the staff member’s name.');
        if (!roles.includes(body.role)) fail(400, 'Choose teacher or counsellor.');
        if (!loginPattern.test(login) || login === 'principal') fail(400, 'Use 3–40 lowercase letters, digits or hyphens for the login.');
        if (code.length < 8) fail(400, 'Use an access code with at least 8 characters.');
        try {
          await db.query('insert into staff (school_slug, name, role, login, access_hash) values ($1, $2, $3, $4, $5)', [staff.school, name, body.role, login, await hashAccessCode(code)]);
        } catch (error) {
          if (error.code === '23505') fail(409, 'That login is already in use at your school.');
          throw error;
        }
        return { body: { created: true } };
      }
      if (path === '/api/staff/note') {
        if (staff.role !== 'counsellor') fail(403, 'Only counsellors can write notes.');
        const note = String(body.note || '').trim();
        if (!note || note.length > 2000) fail(400, 'Write a note of up to 2,000 characters.');
        const row = await one('select id from students where id = $1::uuid and school_slug = $2', [String(body.studentId), staff.school]).catch(() => null);
        if (!row) fail(404, 'We couldn’t find that student.');
        await db.query('insert into counsellor_notes (student_id, staff_id, note) values ($1, $2, $3)', [row.id, staff.id, note]);
        return { body: { saved: true } };
      }
      if (path === '/api/staff/signoff') {
        if (staff.role !== 'counsellor') fail(403, 'Only counsellors can sign off milestones.');
        const row = await one('select id, grade from students where id = $1::uuid and school_slug = $2', [String(body.studentId), staff.school]).catch(() => null);
        if (!row) fail(404, 'We couldn’t find that student.');
        const key = milestoneFor(row.grade);
        if (!key || body.milestone !== key) fail(400, 'This milestone isn’t due for this student.');
        const done = (await db.query('select quest_key from quest_progress where student_id = $1', [row.id])).map(r => r.quest_key);
        if (!milestones[key].needs.every(k => done.includes(k))) fail(409, 'The student hasn’t finished the quests for this milestone yet.');
        await db.query(`insert into milestones (student_id, milestone, counsellor_id, counsellor_at) values ($1, $2, $3, now())
          on conflict (student_id, milestone) do update set counsellor_id = excluded.counsellor_id, counsellor_at = now()`, [row.id, key, staff.id]);
        return { body: { signed: true } };
      }
      return null;
    }

    if (path === '/api/discover/parent-sign') {
      if (!parent) fail(401, 'Sign in as a parent.');
      const kid = await one('select id, grade from students where id = $1::uuid and school_slug = $2 and parent_mobile = $3', [String(body.studentId), parent.s, parent.m]).catch(() => null);
      if (!kid) fail(404, 'We couldn’t find that student.');
      const key = milestoneFor(kid.grade);
      if (!key || !milestones[key].parent || body.milestone !== key) fail(400, 'There is nothing to sign right now.');
      const updated = await db.query('update milestones set parent_at = now() where student_id = $1 and milestone = $2 and choice is not null returning 1', [kid.id, key]);
      if (!updated.length) fail(409, 'Your child hasn’t finished this plan yet.');
      return { body: { signed: true } };
    }

    if (path === '/api/discover/counsel') {
      if (!counselTopics.includes(body.topic)) fail(400, 'Choose what you would like to talk about.');
      const preferred = String(body.preferred || '').trim().slice(0, 100) || null;
      let id = student;
      if (!student && parent) {
        const kid = await one('select id from students where id = $1::uuid and school_slug = $2 and parent_mobile = $3', [String(body.studentId), parent.s, parent.m]).catch(() => null);
        if (!kid) fail(404, 'We couldn’t find that student.');
        id = kid.id;
      }
      if (!id) fail(401, 'Sign in to book a session.');
      if (await rateLimited(`counsel:${id}`, 5, 1440)) fail(429, 'We already have your requests. A counsellor will call you soon.');
      await recordEvent(`counsel:${id}`);
      await db.query('insert into counselling_requests (student_id, requested_by, topic, preferred) values ($1, $2, $3, $4)', [id, student ? 'student' : 'parent', body.topic, preferred]);
      return { body: { requested: true } };
    }

    if (path === '/api/discover/card' && !student && parent) {
      const kid = await one('select id from students where id = $1::uuid and school_slug = $2 and parent_mobile = $3', [String(body.studentId), parent.s, parent.m]).catch(() => null);
      if (!kid) fail(404, 'We couldn’t find that student.');
      await saveCard(kid.id, body.card);
      return { body: { saved: true } };
    }

    if (path === '/api/admin/request-status') {
      if (!session.a) fail(401, 'Sign in as an administrator.');
      if (!requestStatuses.includes(body.status)) fail(400, 'Choose a status.');
      await db.query('update counselling_requests set status = $2 where id = $1', [Number(body.id), body.status]);
      return { body: { saved: true } };
    }

    if (!path.startsWith('/api/discover/')) return null;
    if (!student) fail(401, 'Sign in to save your progress.');
    if (await rateLimited(`discover:${student}`, 120, 60)) fail(429, 'Slow down a little and try again soon.');
    await recordEvent(`discover:${student}`);
    await touch(student);

    if (path === '/api/discover/card') {
      await saveCard(student, body.card);
      return { body: { saved: true } };
    }
    if (path === '/api/discover/quest') {
      const me = await one('select grade from students where id = $1', [student]);
      const quest = questsFor(me.grade).find(item => item.key === body.key);
      if (!quest || !allQuestKeys.includes(body.key)) fail(400, 'That quest isn’t part of your class programme.');
      const answers = cleanAnswers(body.answers);
      if (!answers || answers.length !== quest.steps.length) fail(400, 'Finish every step of the quest first.');
      const xp = 10 * quest.steps.length + (quest.type === 'Milestone' ? 30 : 0);
      await db.query(`insert into quest_progress (student_id, quest_key, answers, xp) values ($1, $2, $3::jsonb, $4)
        on conflict (student_id, quest_key) do update set answers = excluded.answers, completed_at = now()`, [student, quest.key, JSON.stringify(answers), xp]);
      for (const [index, step] of quest.steps.entries()) {
        if (step.type === 'careers' && Array.isArray(answers[index])) {
          for (const id of answers[index].filter(id => careerIds.has(id))) {
            await db.query('insert into saved_careers (student_id, career) values ($1, $2) on conflict do nothing', [student, id]);
          }
        }
        if (step.type === 'stream' && typeof answers[index] === 'string' && Object.hasOwn(streams, answers[index])) {
          const key = milestoneFor(me.grade);
          if (key) await db.query(`insert into milestones (student_id, milestone, choice) values ($1, $2, $3)
            on conflict (student_id, milestone) do update set choice = excluded.choice, counsellor_at = null, parent_at = null, counsellor_id = null`, [student, key, answers[index]]);
        }
      }
      // The Class 11–12 plan has no stream step: finishing its quests records the plan for sign-off.
      const key = milestoneFor(me.grade);
      if (key && key !== 'stream-plan' && milestones[key].needs.includes(quest.key)) {
        const done = (await db.query('select quest_key from quest_progress where student_id = $1', [student])).map(r => r.quest_key);
        if (milestones[key].needs.every(k => done.includes(k))) {
          await db.query(`insert into milestones (student_id, milestone, choice) values ($1, $2, 'ready') on conflict (student_id, milestone) do nothing`, [student, key]);
        }
      }
      return { body: { saved: true, xp } };
    }
    if (path === '/api/discover/career') {
      if (!careerIds.has(body.id)) fail(400, 'Choose a career from the list.');
      if (body.saved === false) await db.query('delete from saved_careers where student_id = $1 and career = $2', [student, body.id]);
      else await db.query('insert into saved_careers (student_id, career) values ($1, $2) on conflict do nothing', [student, body.id]);
      return { body: { saved: body.saved !== false } };
    }
    if (path === '/api/discover/marks') {
      const exam = String(body.exam || '').trim().slice(0, 60) || 'Exam';
      const board = Object.hasOwn(boards, body.board) ? body.board : 'cbse';
      const city = String(body.city || '').trim().slice(0, 100) || null;
      if (!Array.isArray(body.subjects) || body.subjects.length > 12) fail(400, 'Add up to 12 subjects.');
      const result = report(board, body.subjects);
      if (!result) fail(400, 'Add at least one subject with marks.');
      const subjects = result.subjects.map(s => ({ name: s.name, marks: s.marks, max: s.max, core: s.core, improved: s.improved }));
      await db.query('insert into marks (student_id, exam, board, subjects, percent) values ($1, $2, $3, $4::jsonb, $5)', [student, exam, board, JSON.stringify(subjects), result.percent]);
      await db.query('update students set board = $2 where id = $1', [student, board]);
      return { body: { saved: true, report: result } };
    }
    if (path === '/api/discover/profile') {
      const me = await one('select mobile from students where id = $1', [student]);
      const parentMobile = body.parentMobile ? String(body.parentMobile) : null;
      if (parentMobile && (!mobilePattern.test(parentMobile) || parentMobile === me.mobile)) fail(400, 'Enter your parent’s 10-digit mobile number, different from yours.');
      await db.query('update students set parent_mobile = $2 where id = $1', [student, parentMobile]);
      return { body: { saved: true } };
    }
    return fail(404, 'We couldn’t find that page.');
  };
}
