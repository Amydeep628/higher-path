import { createServer } from 'node:http';
import { randomBytes, randomInt, createHash, timingSafeEqual } from 'node:crypto';
import { readFile, mkdir } from 'node:fs/promises';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';
import QRCode from 'qrcode';
import { createPlanner } from './planner-server.js';
import { createReminders } from './reminders-server.js';
import { classes, guidanceGoals, countries, courses, timelines, budgets, funding, passports } from './public/options.js';

const root = dirname(fileURLToPath(import.meta.url));
const database = process.env.STUDY_DB || join(root, 'data', 'study.sqlite');
if (database !== ':memory:') await mkdir(dirname(database), { recursive: true, mode: 0o700 });
const db = new DatabaseSync(database);
db.exec(`
  PRAGMA journal_mode = WAL;
  PRAGMA busy_timeout = 5000;
  PRAGMA foreign_keys = ON;
  CREATE TABLE IF NOT EXISTS leads (
    id TEXT PRIMARY KEY, school TEXT NOT NULL, mobile TEXT NOT NULL,
    grade INTEGER NOT NULL, intent TEXT NOT NULL, profile TEXT NOT NULL,
    created TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, UNIQUE (school, mobile)
  );
  CREATE TABLE IF NOT EXISTS handoffs (
    lead_id TEXT PRIMARY KEY REFERENCES leads(id), kind TEXT NOT NULL,
    slot TEXT UNIQUE, created TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
`);

const school = {
  slug: process.env.SCHOOL_SLUG || 'greenwood',
  name: process.env.SCHOOL_NAME || 'Greenwood International School'
};
const settings = {
  demo: process.env.NODE_ENV !== 'production',
  origin: process.env.PUBLIC_URL ? new URL(process.env.PUBLIC_URL).origin : '',
  password: process.env.SCHOOL_PASSWORD,
  whatsapp: process.env.COUNSELLOR_WHATSAPP?.replace(/\D/g, '')
};
const schoolPassword = settings.password || 'greenwood-demo';
if (!settings.demo) throw new Error('This MVP runs locally. Configure live verification and deployment before enabling production mode.');
const content = process.env.STUDY_CONTENT ? JSON.parse(await readFile(process.env.STUDY_CONTENT, 'utf8')) : {};
const planner = createPlanner(db, content);
const reminders = createReminders(db, school);

const sessions = new Map();
const now = () => Date.now();
const token = () => randomBytes(24).toString('hex');
const hash = value => createHash('sha256').update(value).digest();
const matches = (a, b) => timingSafeEqual(hash(String(a)), hash(String(b)));
const mobilePattern = /^[6-9]\d{9}$/;
const sessionTimer = setInterval(() => {
  for (const [key, session] of sessions) if (session.expires < now()) sessions.delete(key);
}, 600_000);
sessionTimer.unref();

function fail(status, message) {
  throw Object.assign(new Error(message), { status });
}

async function bytes(req, limit, message) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > limit) fail(413, message);
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}

async function jsonBody(req) {
  if (req.headers['content-type']?.split(';')[0] !== 'application/json') {
    fail(415, 'Send a JSON request.');
  }
  const payload = await bytes(req, 16_384, 'This submission is too large.');
  try {
    const body = JSON.parse(payload);
    if (!body || typeof body !== 'object' || Array.isArray(body)) throw new Error();
    return body;
  } catch {
    fail(400, 'Check the submission and try again.');
  }
}

function getSession(req, res) {
  const key = req.headers.cookie?.match(/(?:^|; )higher=([a-f0-9]{48})(?:;|$)/)?.[1];
  const existing = sessions.get(key);
  if (existing?.expires > now()) return existing;
  const id = token();
  const session = { expires: now() + 8 * 60 * 60_000 };
  sessions.set(id, session);
  res.setHeader('Set-Cookie', `higher=${id}; Path=/; HttpOnly; SameSite=Strict; Max-Age=28800`);
  return session;
}

function send(res, body, type = 'application/json; charset=utf-8') {
  res.setHeader('Content-Type', type);
  res.end(type.startsWith('application/json') ? JSON.stringify(body) : body);
}

function normalizeLead(body, session) {
  if (!session.verified || session.verified.expires < now()) {
    fail(403, 'Verify your mobile number again to submit.');
  }
  const clean = field => typeof body[field] === 'string' ? body[field].trim() : '';
  const profile = {
    name: clean('name'), city: clean('city'), email: clean('email'), guidanceGoal: clean('guidanceGoal'),
    grade: Number(body.grade), course: clean('course'), timeline: clean('timeline'),
    budget: clean('budget'), funding: clean('funding'), passport: clean('passport'),
    destinations: Array.isArray(body.destinations) ? [...new Set(body.destinations)] : [],
    source: body.referral === true ? 'friend' : 'school',
    consent: 'data-and-counselling-v1'
  };
  if (!profile.name || profile.name.length > 100 || !profile.city || profile.city.length > 100 ||
      (profile.email && (profile.email.length > 150 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(profile.email))) ||
      !classes.includes(profile.grade) || body.consent !== true) {
    fail(400, 'Check your basic details and confirm consent.');
  }
  const optionalChoices = { course: courses, timeline: timelines, budget: budgets, funding, passport: passports };
  if ((body.destinations != null && !Array.isArray(body.destinations)) ||
      !profile.destinations.every(item => countries.includes(item)) ||
      (profile.guidanceGoal && !guidanceGoals.includes(profile.guidanceGoal)) ||
      Object.entries(optionalChoices).some(([key, options]) =>
        body[key] != null && body[key] !== '' && !options.includes(body[key]))) {
    fail(400, 'Choose a listed option or leave that study goal blank.');
  }
  return profile;
}

function intentFor(profile) {
  let score = profile.grade >= 11 ? 2 : 0;
  if (profile.timeline === 'This year') score += 3;
  if (profile.timeline === 'Next year') score += 2;
  if (profile.budget && profile.budget !== 'Need guidance') score += 2;
  if (profile.passport === 'Ready') score += 2;
  if (profile.passport === 'In progress') score += 1;
  return score >= 7 ? 'High' : score >= 4 ? 'Medium' : 'Low';
}

function availableSlots() {
  const taken = new Set(db.prepare('SELECT slot FROM handoffs WHERE slot IS NOT NULL').all().map(row => row.slot));
  const indiaToday = new Date(now() + 330 * 60_000).toISOString().slice(0, 10);
  const mondayToFriday = [];
  for (let offset = 1; offset <= 7; offset++) {
    const date = new Date(Date.parse(indiaToday) + offset * 86_400_000);
    if ([0, 6].includes(date.getUTCDay())) continue;
    for (const time of ['16:00', '16:30']) {
      const slot = `${date.toISOString().slice(0, 10)}T${time}:00+05:30`;
      if (!taken.has(slot)) mondayToFriday.push(slot);
    }
  }
  return mondayToFriday;
}

function aggregate() {
  const rows = db.prepare('SELECT grade, intent, profile FROM leads WHERE school = ?').all(school.slug);
  const grades = classes.map(grade => ({ label: `Class ${grade}`, count: 0 }));
  const destinations = countries.map(label => ({ label, count: 0 }));
  let highIntent = 0;
  for (const row of rows) {
    grades.find(grade => grade.label === `Class ${row.grade}`).count++;
    for (const country of JSON.parse(row.profile).destinations) {
      destinations.find(destination => destination.label === country).count++;
    }
    if (row.intent === 'High') highIntent++;
  }
  return { total: rows.length, highIntent, grades, destinations: destinations.sort((a, b) => b.count - a.count) };
}

const publicFiles = {
  '/app.js': ['public/app.js', 'text/javascript'], '/options.js': ['public/options.js', 'text/javascript'],
  '/guidance.js': ['public/guidance.js', 'text/javascript'],
  '/orbit-tools.webp': ['public/orbit-tools.webp', 'image/webp'],
  '/compass-art.svg': ['public/compass-art.svg', 'image/svg+xml'],
  '/evaluation.js': ['public/evaluation.js', 'text/javascript'],
  '/planner.js': ['public/planner.js', 'text/javascript'],
  '/language.js': ['public/language.js', 'text/javascript'],
  '/resume.js': ['public/resume.js', 'text/javascript'],
  '/sw.js': ['public/sw.js', 'text/javascript'],
  '/style.css': ['public/style.css', 'text/css'],
  '/reckonitedu-logo.jpeg': ['public/reckonitedu-logo.jpeg', 'image/jpeg'], '/manifest.webmanifest': ['public/manifest.webmanifest', 'application/manifest+json'],
  '/guide.html': ['public/guide.html', 'text/html'],
  '/dm-sans.woff2': ['node_modules/@fontsource-variable/dm-sans/files/dm-sans-latin-wght-normal.woff2', 'font/woff2']
};

async function handle(req, res) {
  const url = new URL(req.url, 'http://local');
  const { pathname: path } = url;
  if (!['GET', 'POST'].includes(req.method)) fail(405, 'Method unavailable.');
  if (req.method === 'POST' && req.headers.origin && req.headers.origin !== (settings.origin || `http://${req.headers.host}`)) {
    fail(403, 'Open the app directly before submitting.');
  }
  const session = path.startsWith('/api/') || path === '/guide.html' ? getSession(req, res) : null;
  if (path === '/api/planner' || path === '/api/planner/marksheet') {
    return planner(req, res, path, session, { fail, send, jsonBody, bytes });
  }
  if (req.method === 'GET') {
    if (path === '/api/school') {
      if (url.searchParams.has('school') && url.searchParams.get('school') !== school.slug) fail(404, 'This school link could not be found.');
      return send(res, { school, demo: settings.demo, demoSchoolAccess: !settings.password,
        loggedIn: !!session.school, pushKey: reminders.publicKey });
    }
    if (path === '/api/dashboard' || path === '/api/qr') {
      if (session.school !== school.slug) fail(401, 'Sign in to see your school dashboard.');
      const studentLink = `${settings.origin || `http://${req.headers.host}`}/s/${school.slug}`;
      if (path === '/api/qr') return send(res, await QRCode.toBuffer(studentLink, { width: 384, margin: 4 }), 'image/png');
      return send(res, { ...aggregate(), studentLink });
    }
    if (path === '/api/slots') {
      if (!session.lead) fail(403, 'Complete your profile first.');
      const handoff = db.prepare('SELECT kind, slot FROM handoffs WHERE lead_id = ?').get(session.lead);
      return send(res, { slots: availableSlots(), handoff });
    }
    if (path === '/guide.html' && !session.lead) fail(403, 'Complete your profile to unlock the starter kit.');
    if (Object.hasOwn(publicFiles, path)) {
      const [file, type] = publicFiles[path];
      return send(res, await readFile(join(root, file)), type);
    }
    if (path === '/' || path === '/dashboard' || path === '/planner' || /^\/s\/[^/]+$/.test(path)) {
      return send(res, await readFile(join(root, 'public/index.html')), 'text/html; charset=utf-8');
    }
  }
  if (req.method === 'POST') {
    const body = await jsonBody(req);
    if (path === '/api/reminder') {
      if (!reminders.publicKey) fail(503, 'Browser notifications are unavailable on this server.');
      if (body.action === 'schedule' && session.reminderAt > now() - 60_000) {
        fail(429, 'Wait a minute before setting another browser reminder.');
      }
      const result = reminders.handle(body, fail);
      session.reminderAt = result.scheduled ? now() : 0;
      return send(res, result);
    }
    if (path === '/api/otp') {
      if (typeof body.mobile !== 'string' || !mobilePattern.test(body.mobile) || body.school !== school.slug) {
        fail(400, 'Enter a valid 10-digit Indian mobile number.');
      }
      if (session.otp?.mobile === body.mobile && now() - session.otp.sent < 30_000) {
        fail(429, 'Wait 30 seconds before requesting another code.');
      }
      const code = String(randomInt(100_000, 1_000_000));
      if (session.leadMobile !== body.mobile) {
        session.lead = null;
        session.leadMobile = null;
      }
      session.verified = null;
      session.otp = { code: hash(code), mobile: body.mobile, sent: now(), attempts: 0 };
      return send(res, { demoCode: code });
    }
    if (path === '/api/verify') {
      const challenge = session.otp;
      if (!challenge || now() - challenge.sent > 300_000 || challenge.attempts >= 5) {
        fail(400, 'Request a new code to continue.');
      }
      challenge.attempts++;
      if (!timingSafeEqual(challenge.code, hash(String(body.code)))) fail(400, 'That code doesn’t match. Try again.');
      session.verified = { mobile: challenge.mobile, expires: now() + 30 * 60_000 };
      session.otp = null;
      return send(res, { verified: true });
    }
    if (path === '/api/leads') {
      if (body.school !== school.slug) fail(404, 'This school link could not be found.');
      const profile = normalizeLead(body, session);
      const mobile = session.verified.mobile;
      const entry = db.prepare(`
        INSERT INTO leads (id, school, mobile, grade, intent, profile) VALUES (?, ?, ?, ?, ?, ?)
        ON CONFLICT (school, mobile) DO UPDATE SET grade = excluded.grade,
          intent = excluded.intent, profile = excluded.profile RETURNING id
      `).get(token(), school.slug, mobile, profile.grade, intentFor(profile), JSON.stringify(profile));
      session.lead = entry.id;
      session.leadMobile = mobile;
      return send(res, { whatsapp: settings.whatsapp ? `https://wa.me/${settings.whatsapp}` : null });
    }
    if (path === '/api/handoff') {
      if (!session.lead) fail(403, 'Complete your profile first.');
      if (!['callback', 'booking'].includes(body.kind)) fail(400, 'Choose a counselling option.');
      const existing = db.prepare('SELECT kind, slot FROM handoffs WHERE lead_id = ?').get(session.lead);
      const slot = body.kind === 'booking' ? body.slot : null;
      if (slot !== null && slot !== existing?.slot && !availableSlots().includes(slot)) {
        fail(409, 'That slot is no longer available. Choose another time.');
      }
      try {
        db.prepare(`INSERT INTO handoffs (lead_id, kind, slot) VALUES (?, ?, ?)
          ON CONFLICT (lead_id) DO UPDATE SET kind = excluded.kind, slot = excluded.slot`).run(session.lead, body.kind, slot);
      } catch (error) {
        if (error.errcode === 2067) fail(409, 'That slot is no longer available. Choose another time.');
        throw error;
      }
      return send(res, { kind: body.kind, slot });
    }
    if (path === '/api/login') {
      if (session.lockedUntil > now()) fail(429, 'Too many attempts. Try again in five minutes.');
      if (body.school !== school.slug || !matches(body.password, schoolPassword)) {
        session.loginAttempts = (session.loginAttempts || 0) + 1;
        if (session.loginAttempts >= 5) {
          session.lockedUntil = now() + 300_000;
          session.loginAttempts = 0;
        }
        fail(401, 'Check your school access code and try again.');
      }
      session.school = school.slug;
      session.loginAttempts = 0;
      return send(res, { loggedIn: true });
    }
    if (path === '/api/logout') {
      session.school = null;
      return send(res, { loggedIn: false });
    }
  }
  fail(404, 'We couldn’t find that page.');
}

const server = createServer(async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'same-origin');
  res.setHeader('Content-Security-Policy', "default-src 'self'; style-src 'self'; script-src 'self'; img-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'");
  try {
    await handle(req, res);
  } catch (error) {
    if (!error.status) console.error(error);
    res.statusCode = error.status || 500;
    send(res, { error: error.status ? error.message : 'Something went wrong. Try again in a moment.' });
  }
});
server.listen(Number(process.env.PORT || 4173), '127.0.0.1', () => {
  console.log(`Higher Path by ReckonIT Edu is running at http://localhost:${server.address().port}`);
});
