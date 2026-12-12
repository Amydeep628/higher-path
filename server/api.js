import QRCode from 'qrcode';
import { classes, guidanceGoals, countries, courses, timelines, budgets, funding, passports } from '../src/options.js';
import { readSession, sessionCookie, checkAccessCode, hashAccessCode, equal } from './session.js';
import { otpMode, firebaseClientConfig, sendMsg91, verifyMsg91, createDemoCode, checkDemoCode, verifyFirebaseToken } from './otp.js';
import { createPlanner } from './planner.js';
import { validSubscription } from './reminders.js';
import { starterKit } from './guide.js';
import { resourcePage, resourceKeys } from './resources.js';
import { createDiscover } from './discover.js';

const mobilePattern = /^[6-9]\d{9}$/;
const slugPattern = /^[a-z0-9-]{2,40}$/;
const leadStatuses = ['new', 'contacted', 'counselling', 'applied', 'closed'];
const consentVersion = 'data-and-counselling-v1';

export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}
const fail = (status, message) => { throw new HttpError(status, message); };

const signalTools = ['career', 'cost', 'eligibility', 'explorer', 'quiz', 'field', 'grades', 'loan', 'counsellor', 'resource'];

// Tool results arrive from the browser, so keep them small and plain: short strings, numbers, or short string lists.
export function cleanSignals(input) {
  if (input == null) return [];
  if (!Array.isArray(input) || input.length > 20) fail(400, 'Check the tool results and try again.');
  return input.map(signal => {
    if (!signal || !signalTools.includes(signal.tool) || !signal.summary || typeof signal.summary !== 'object' || Array.isArray(signal.summary)) {
      fail(400, 'Check the tool results and try again.');
    }
    const entries = Object.entries(signal.summary).slice(0, 12).filter(([key]) => /^[a-zA-Z]{1,30}$/.test(key)).map(([key, value]) => {
      if (typeof value === 'string') return [key, value.slice(0, 300)];
      if (typeof value === 'number' && Number.isFinite(value)) return [key, value];
      if (Array.isArray(value)) return [key, value.filter(item => typeof item === 'string').slice(0, 12).map(item => item.slice(0, 60))];
      return null;
    }).filter(Boolean);
    return { tool: signal.tool, summary: Object.fromEntries(entries) };
  });
}

export function intentFor(profile, signals = []) {
  let score = profile.grade >= 11 ? 2 : 0;
  if (profile.timeline === 'This year') score += 3;
  if (profile.timeline === 'Next year') score += 2;
  if (profile.budget && profile.budget !== 'Need guidance') score += 2;
  if (profile.funding && profile.funding !== 'Undecided') score += 1;
  if (profile.passport === 'Ready') score += 2;
  if (profile.passport === 'In progress') score += 1;
  if (profile.destinations.length && !profile.destinations.includes('Other')) score += 1;
  // Engagement with the free tools: using several, a strong eligibility or loan result, or asking for a counsellor.
  const used = new Set(signals.map(signal => signal.tool).filter(tool => !['counsellor', 'resource'].includes(tool)));
  if (used.size >= 2) score += 1;
  if (signals.some(signal => signal.tool === 'counsellor')) score += 2;
  if (signals.some(signal => signal.tool === 'eligibility' && signal.summary?.band === 'strong')) score += 1;
  if (signals.some(signal => signal.tool === 'loan' && ['strong', 'none'].includes(signal.summary?.verdict))) score += 1;
  return { score, intent: score >= 8 ? 'High' : score >= 4 ? 'Medium' : 'Low' };
}

function normalizeLead(body) {
  const clean = field => typeof body[field] === 'string' ? body[field].trim() : '';
  const profile = {
    name: clean('name'), city: clean('city'), email: clean('email'), guidanceGoal: clean('guidanceGoal'),
    grade: Number(body.grade), course: clean('course'), timeline: clean('timeline'),
    budget: clean('budget'), funding: clean('funding'), passport: clean('passport'),
    destinations: Array.isArray(body.destinations) ? [...new Set(body.destinations)] : []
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

// One line per tool, newest first.
const latestSignals = signals => {
  const seen = new Set();
  return (typeof signals === 'string' ? JSON.parse(signals) : signals || []).filter(signal => !seen.has(signal.tool) && seen.add(signal.tool));
};

const csvCell = value => {
  const text = value == null ? '' : value instanceof Date ? value.toISOString() : String(value);
  const safe = /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;
  return /[",\n\r]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
};
const toCsv = (header, rows) => [header, ...rows].map(row => row.map(csvCell).join(',')).join('\r\n') + '\r\n';

/**
 * Creates the request handler shared by the Netlify function and the local dev server.
 * db.query(text, params) must resolve to an array of row objects.
 */
export function createApi({ db, env, content = {}, fetchImpl = fetch, firebaseKeys }) {
  const secret = env.SESSION_SECRET;
  if (!secret || secret.length < 32) throw new Error('Set SESSION_SECRET to a random value of at least 32 characters.');
  const mode = otpMode(env);
  const whatsappNumber = env.COUNSELLOR_WHATSAPP?.replace(/\D/g, '') || '';
  const dailyOtpLimit = Number(env.OTP_DAILY_LIMIT || 300);
  const planner = createPlanner(db, content, fail);
  const one = async (text, params) => (await db.query(text, params))[0];

  async function schoolBySlug(slug) {
    if (!slug || !slugPattern.test(slug)) return null;
    return one('select slug, name, logo_url from schools where slug = $1 and active', [slug]);
  }

  const leadAtSchool = async (id, slug) => !!slug && !!await one('select 1 from leads where id = $1 and school_slug = $2', [id, slug]);
  async function storeSignals(leadId, signals) {
    for (const signal of signals) {
      await db.query('insert into lead_signals (lead_id, tool, summary) values ($1, $2, $3::jsonb)', [leadId, signal.tool, JSON.stringify(signal.summary)]);
    }
  }
  async function rescore(leadId) {
    const lead = await one('select profile, grade, destinations from leads where id = $1', [leadId]);
    if (!lead) return;
    const signals = await db.query('select tool, summary from lead_signals where lead_id = $1', [leadId]);
    const { score, intent } = intentFor({ ...lead.profile, grade: lead.grade, destinations: lead.destinations }, signals);
    await db.query('update leads set score = $2, intent = $3, updated_at = now() where id = $1', [leadId, score, intent]);
  }

  async function rateLimited(scope, limit, minutes) {
    const row = await one(`select count(*)::int as count from rate_events where scope = $1 and created_at > now() - make_interval(mins => $2)`, [scope, minutes]);
    return row.count >= limit;
  }
  const recordEvent = scope => db.query('insert into rate_events (scope) values ($1)', [scope]);
  const discover = createDiscover({ db, fail, rateLimited, recordEvent });

  function availableSlots(taken) {
    const takenTimes = new Set(taken.map(value => new Date(value).getTime()));
    const indiaToday = new Date(Date.now() + 330 * 60_000).toISOString().slice(0, 10);
    const slots = [];
    for (let offset = 1; offset <= 7; offset++) {
      const date = new Date(Date.parse(indiaToday) + offset * 86_400_000);
      if ([0, 6].includes(date.getUTCDay())) continue;
      for (const time of ['16:00', '16:30', '17:00', '17:30']) {
        const slot = `${date.toISOString().slice(0, 10)}T${time}:00+05:30`;
        if (!takenTimes.has(Date.parse(slot))) slots.push(slot);
      }
    }
    return slots;
  }
  const takenSlots = async () => (await db.query('select slot from handoffs where slot is not null and slot > now()')).map(row => row.slot);

  async function aggregate(slug) {
    const grades = await db.query('select grade, count(*)::int as count from leads where school_slug = $1 group by grade', [slug]);
    const intents = await db.query('select intent, count(*)::int as count from leads where school_slug = $1 group by intent', [slug]);
    const places = await db.query(`select d as label, count(*)::int as count from leads, unnest(destinations) as d
      where school_slug = $1 group by d order by count desc, d`, [slug]);
    const count = (rows, key, value) => rows.find(row => String(row[key]) === String(value))?.count || 0;
    return {
      total: intents.reduce((sum, row) => sum + row.count, 0),
      highIntent: count(intents, 'intent', 'High'),
      grades: classes.map(grade => ({ label: `Class ${grade}`, count: count(grades, 'grade', grade) })),
      destinations: places
    };
  }

  const origin = request => env.PUBLIC_URL ? new URL(env.PUBLIC_URL).origin : new URL(request.url).origin;
  const studentLink = (request, slug) => `${origin(request)}/s/${slug}`;

  async function jsonBody(request) {
    if (request.headers.get('content-type')?.split(';')[0] !== 'application/json') fail(415, 'Send a JSON request.');
    const text = await request.text();
    if (text.length > 16_384) fail(413, 'This submission is too large.');
    try {
      const body = JSON.parse(text);
      if (!body || typeof body !== 'object' || Array.isArray(body)) throw new Error();
      return body;
    } catch {
      return fail(400, 'Check the submission and try again.');
    }
  }

  async function route(request, session, path, url) {
    const method = request.method;
    const json = data => ({ body: data });
    const clientIp = request.headers.get('x-nf-client-connection-ip') || request.headers.get('x-forwarded-for')?.split(',')[0].trim() || 'local';

    if (path === '/guide.html' && method === 'GET') {
      if (!session.l) fail(403, 'Complete your profile to unlock the starter kit.');
      const row = await one('select s.name from leads l join schools s on s.slug = l.school_slug where l.id = $1', [session.l]);
      return { raw: starterKit(row?.name), type: 'text/html; charset=utf-8' };
    }

    const resourceMatch = /^\/resources\/([a-z]+)\.html$/.exec(path);
    if (resourceMatch && method === 'GET') {
      if (!resourceKeys.includes(resourceMatch[1])) fail(404, 'We couldn’t find that guide.');
      if (!session.l) {
        return { status: 403, raw: resourcePage('locked'), type: 'text/html; charset=utf-8' };
      }
      const row = await one('select l.name, l.grade, l.destinations, l.profile, s.name as school from leads l join schools s on s.slug = l.school_slug where l.id = $1', [session.l]);
      const signals = resourceMatch[1] === 'report' ? await db.query('select tool, summary, created_at from lead_signals where lead_id = $1 order by created_at desc limit 60', [session.l]) : [];
      await db.query('insert into lead_signals (lead_id, tool, summary) values ($1, $2, $3::jsonb)', [session.l, 'resource', JSON.stringify({ note: `Opened ${resourceMatch[1]}`, resource: resourceMatch[1] })]);
      return { raw: resourcePage(resourceMatch[1], { lead: row, signals }), type: 'text/html; charset=utf-8' };
    }

    if (path.startsWith('/api/discover/') || path.startsWith('/api/staff/') || path === '/api/admin/discover' || path === '/api/admin/discover.csv' || path === '/api/admin/request-status') {
      const result = await discover(request, session, path, url, jsonBody, clientIp);
      if (result) return result;
      fail(404, 'We couldn’t find that page.');
    }

    if (path.startsWith('/api/planner')) {
      if (!session.l) fail(403, 'Submit your student profile to open the study planner.');
      return planner(request, path, session.l, jsonBody);
    }

    if (method === 'GET') {
      if (path === '/api/school') {
        const requested = url.searchParams.get('school');
        let school = null;
        if (requested) {
          school = await schoolBySlug(requested.toLowerCase());
          if (!school) fail(404, 'This school link could not be found.');
        } else if (session.s) school = await schoolBySlug(session.s);
        else if (session.l) school = await one('select s.slug, s.name, s.logo_url from leads l join schools s on s.slug = l.school_slug where l.id = $1', [session.l]);
        else school = await schoolBySlug(env.DEFAULT_SCHOOL || 'direct');
        return json({
          school: school && { slug: school.slug, name: school.name, logo: school.logo_url },
          otp: mode, demo: mode === 'demo', firebase: mode === 'firebase' ? firebaseClientConfig(env) : null,
          loggedIn: !!session.s && session.s === school?.slug, admin: !!session.a,
          lead: !!session.l && (!requested || await leadAtSchool(session.l, school?.slug)),
          pushKey: env.VAPID_PUBLIC_KEY && env.VAPID_PRIVATE_KEY ? env.VAPID_PUBLIC_KEY : '',
          booking: env.BOOKING_URL || '', community: env.WHATSAPP_COMMUNITY_URL || '',
          analytics: env.POSTHOG_KEY ? { key: env.POSTHOG_KEY, host: env.POSTHOG_HOST || 'https://us.i.posthog.com' } : null
        });
      }
      if (['/api/dashboard', '/api/qr', '/api/report.csv'].includes(path)) {
        if (!session.s) fail(401, 'Sign in to see your school dashboard.');
        const link = studentLink(request, session.s);
        if (path === '/api/qr') {
          return { raw: await QRCode.toBuffer(link, { width: 768, margin: 4 }), type: 'image/png',
            headers: { 'Content-Disposition': `attachment; filename="${session.s}-qr.png"` } };
        }
        const report = await aggregate(session.s);
        if (path === '/api/report.csv') {
          const rows = [['Total registrations', report.total], ['High-intent students', report.highIntent],
            ...report.grades.map(row => [row.label, row.count]), ...report.destinations.map(row => [`Destination: ${row.label}`, row.count])];
          return { raw: toCsv(['Measure', 'Students'], rows), type: 'text/csv; charset=utf-8',
            headers: { 'Content-Disposition': `attachment; filename="${session.s}-report.csv"` } };
        }
        return json({ ...report, studentLink: link });
      }
      if (path === '/api/slots') {
        if (!session.l) fail(403, 'Complete your profile first.');
        const handoff = await one('select kind, slot from handoffs where lead_id = $1', [session.l]);
        return json({ slots: availableSlots(await takenSlots()), handoff: handoff && { kind: handoff.kind, slot: handoff.slot && new Date(handoff.slot).toISOString() } });
      }
      if (path === '/api/admin/leads' || path === '/api/admin/leads.csv') {
        if (!session.a) fail(401, 'Sign in as an administrator.');
        const csv = path.endsWith('.csv');
        const rows = await db.query(`select l.id, l.created_at, l.intent, l.score, l.status, l.school_slug, s.name as school,
            l.name, l.mobile, l.email, l.grade, l.city, l.destinations, l.profile, h.kind as handoff, h.slot,
            (select coalesce(json_agg(json_build_object('tool', g.tool, 'note', g.summary->>'note') order by g.created_at desc), '[]'::json)
              from lead_signals g where g.lead_id = l.id and g.tool <> 'resource') as signals
          from leads l join schools s on s.slug = l.school_slug left join handoffs h on h.lead_id = l.id
          where ($1::text = '' or l.school_slug = $1) and ($2::text = '' or l.intent = $2)
          order by case l.intent when 'High' then 0 when 'Medium' then 1 else 2 end, l.created_at desc
          limit ${csv ? 10000 : 300}`, [url.searchParams.get('school') || '', url.searchParams.get('intent') || '']);
        if (csv) {
          const header = ['Created', 'Intent', 'Score', 'Status', 'School', 'Name', 'Mobile', 'Email', 'Class', 'City', 'Destinations',
            'Course', 'Timeline', 'Budget', 'Funding', 'Passport', 'Guidance goal', 'Handoff', 'Slot', 'Tool results'];
          return { raw: toCsv(header, rows.map(row => [row.created_at, row.intent, row.score, row.status, row.school, row.name, row.mobile,
            row.email, row.grade, row.city, row.destinations.join('; '), row.profile.course, row.profile.timeline, row.profile.budget,
            row.profile.funding, row.profile.passport, row.profile.guidanceGoal, row.handoff, row.slot,
            latestSignals(row.signals).map(signal => `${signal.tool}: ${signal.note}`).join(' | ')])),
          type: 'text/csv; charset=utf-8', headers: { 'Content-Disposition': 'attachment; filename="higher-path-leads.csv"' } };
        }
        return json({ leads: rows.map(row => ({ ...row, signals: latestSignals(row.signals), profile: undefined, course: row.profile.course, timeline: row.profile.timeline,
          budget: row.profile.budget, created_at: new Date(row.created_at).toISOString(), slot: row.slot && new Date(row.slot).toISOString() })) });
      }
      if (path === '/api/admin/schools') {
        if (!session.a) fail(401, 'Sign in as an administrator.');
        const schools = await db.query(`select s.slug, s.name, s.logo_url, s.active, count(l.id)::int as leads,
            count(l.id) filter (where l.intent = 'High')::int as high
          from schools s left join leads l on l.school_slug = s.slug group by s.slug order by s.created_at desc`);
        return json({ schools: schools.map(row => ({ ...row, link: studentLink(request, row.slug) })) });
      }
    }

    if (method === 'POST') {
      const body = await jsonBody(request);

      if (path === '/api/otp') {
        if (typeof body.mobile !== 'string' || !mobilePattern.test(body.mobile)) fail(400, 'Enter a valid 10-digit Indian mobile number.');
        if (!await schoolBySlug(body.school)) fail(404, 'This school link could not be found.');
        if (mode === 'firebase') fail(400, 'Refresh the page and try again.');
        if (mode === 'unconfigured') fail(503, 'Mobile verification isn’t set up yet. Please try again later.');
        if (session.o?.m === body.mobile && Date.now() - session.o.t < 30_000) fail(429, 'Wait 30 seconds before requesting another code.');
        // Limits protect the SMS budget from abuse: per number, per network address, and per day overall.
        if (await rateLimited(`otp:mobile:${body.mobile}`, 4, 60) || await rateLimited(`otp:ip:${clientIp}`, 12, 60)) {
          fail(429, 'Too many codes requested. Try again in an hour.');
        }
        if (await rateLimited('otp:all', dailyOtpLimit, 1440)) fail(503, 'We’ve reached today’s limit for new codes. Please try again tomorrow.');
        const next = { ...session, v: null, o: { m: body.mobile, t: Date.now(), n: 0 } };
        if (session.lm !== body.mobile) Object.assign(next, { l: null, lm: null });
        let demoCode;
        if (mode === 'msg91') await sendMsg91(env, body.mobile, fetchImpl);
        else {
          const created = createDemoCode(body.mobile, secret);
          demoCode = created.code;
          next.o.h = created.hash;
        }
        await Promise.all([recordEvent(`otp:mobile:${body.mobile}`), recordEvent(`otp:ip:${clientIp}`), recordEvent('otp:all')]);
        return { body: { sent: true, demoCode }, session: next };
      }

      if (path === '/api/verify') {
        let mobile;
        if (mode === 'firebase') {
          try {
            mobile = await verifyFirebaseToken(env, body.idToken, firebaseKeys);
          } catch {
            fail(400, 'Request a new code to continue.');
          }
        } else {
          const challenge = session.o;
          if (!challenge || Date.now() - challenge.t > 300_000 || challenge.n >= 5) fail(400, 'Request a new code to continue.');
          const code = String(body.code ?? '');
          const attempt = { ...session, o: { ...challenge, n: challenge.n + 1 } };
          const valid = /^\d{4,8}$/.test(code) && (mode === 'msg91' ? await verifyMsg91(env, challenge.m, code, fetchImpl) : checkDemoCode(code, challenge.m, challenge.h, secret));
          if (!valid) return { status: 400, body: { error: 'That code doesn’t match. Try again.' }, session: attempt };
          mobile = challenge.m;
        }
        const next = { ...session, o: null, v: { m: mobile, e: Date.now() + 30 * 60_000 } };
        if (session.lm !== mobile) Object.assign(next, { l: null, lm: null });
        return { body: { verified: true, mobile }, session: next };
      }

      if (path === '/api/leads') {
        const school = await schoolBySlug(body.school);
        if (!school) fail(404, 'This school link could not be found.');
        if (!session.v || session.v.e < Date.now()) fail(403, 'Verify your mobile number again to submit.');
        const profile = normalizeLead(body);
        const signals = cleanSignals(body.signals);
        const { score, intent } = intentFor(profile, signals);
        const mobile = session.v.m;
        const row = await one(`insert into leads (school_slug, mobile, name, grade, city, email, intent, score, destinations, profile, consent, source)
          values ($1, $2, $3, $4, $5, nullif($6, ''), $7, $8, array(select jsonb_array_elements_text($9::jsonb)), $10::jsonb, $11, $12)
          on conflict (school_slug, mobile) do update set name = excluded.name, grade = excluded.grade, city = excluded.city,
            email = excluded.email, intent = excluded.intent, score = excluded.score, destinations = excluded.destinations,
            profile = excluded.profile, consent = excluded.consent, consented_at = now(), updated_at = now()
          returning id`, [school.slug, mobile, profile.name, profile.grade, profile.city, profile.email, intent, score,
          JSON.stringify(profile.destinations), JSON.stringify(profile), consentVersion, body.referral === true ? 'friend' : 'school']);
        await storeSignals(row.id, signals);
        if (signals.length) await rescore(row.id);
        const message = `Hi, I’m ${profile.name} (Class ${profile.grade}, ${school.name}). I just completed my Higher Path profile and would like to talk to a counsellor.`;
        return {
          body: { intent: (await one('select intent from leads where id = $1', [row.id])).intent, whatsapp: whatsappNumber ? `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(message)}` : null },
          session: { ...session, l: row.id, lm: mobile }
        };
      }

      if (path === '/api/signals') {
        if (!session.l) fail(403, 'Complete your profile first.');
        if (await rateLimited(`signals:${session.l}`, 60, 60)) fail(429, 'Please wait a little before saving more results.');
        const signals = cleanSignals(body.signals);
        if (!signals.length) fail(400, 'Check the tool results and try again.');
        await recordEvent(`signals:${session.l}`);
        await storeSignals(session.l, signals);
        let callback;
        if (body.callback === true) {
          const inserted = await db.query(`insert into handoffs (lead_id, kind) values ($1, 'callback') on conflict (lead_id) do nothing returning lead_id`, [session.l]);
          callback = inserted.length ? 'requested' : 'existing';
        }
        await rescore(session.l);
        return json({ saved: signals.length, callback });
      }

      if (path === '/api/handoff') {
        if (!session.l) fail(403, 'Complete your profile first.');
        if (!['callback', 'booking'].includes(body.kind)) fail(400, 'Choose a counselling option.');
        const existing = await one('select slot from handoffs where lead_id = $1', [session.l]);
        const slot = body.kind === 'booking' ? String(body.slot || '') : null;
        const unchanged = slot && existing?.slot && new Date(existing.slot).getTime() === Date.parse(slot);
        if (slot !== null && !unchanged && !availableSlots(await takenSlots()).includes(slot)) {
          fail(409, 'That slot is no longer available. Choose another time.');
        }
        try {
          await db.query(`insert into handoffs (lead_id, kind, slot) values ($1, $2, $3::timestamptz)
            on conflict (lead_id) do update set kind = excluded.kind, slot = excluded.slot, created_at = now()`, [session.l, body.kind, slot]);
        } catch (error) {
          if (error.code === '23505') fail(409, 'That slot is no longer available. Choose another time.');
          throw error;
        }
        return json({ kind: body.kind, slot });
      }

      if (path === '/api/reminder') {
        if (!env.VAPID_PUBLIC_KEY || !env.VAPID_PRIVATE_KEY) fail(503, 'Browser notifications are unavailable right now.');
        const { subscription, action } = body;
        if (!validSubscription(subscription)) fail(400, 'This browser’s notification subscription could not be used.');
        if (action === 'cancel') {
          await db.query('delete from reminders where endpoint = $1 and auth = $2', [subscription.endpoint, subscription.keys.auth]);
          return json({ scheduled: false });
        }
        if (action !== 'schedule' || !await schoolBySlug(body.school)) fail(400, 'Choose a reminder action.');
        if (await rateLimited(`push:${clientIp}`, 5, 60)) fail(429, 'Wait a while before setting another browser reminder.');
        await recordEvent(`push:${clientIp}`);
        await db.query(`insert into reminders (endpoint, auth, subscription, school_slug, locale, due, expires)
          values ($1, $2, $3::jsonb, $4, $5, now() + interval '1 day', now() + interval '8 days')
          on conflict (endpoint) do update set subscription = excluded.subscription, school_slug = excluded.school_slug,
            locale = excluded.locale, due = excluded.due, expires = excluded.expires where reminders.auth = excluded.auth`,
        [subscription.endpoint, subscription.keys.auth, JSON.stringify(subscription), body.school, body.locale === 'hi' ? 'hi' : 'en']);
        return json({ scheduled: true });
      }

      if (path === '/api/login') {
        const slug = String(body.school || '').trim().toLowerCase();
        if (await rateLimited(`login:${slug}`, 8, 15) || await rateLimited(`login-ip:${clientIp}`, 20, 15)) {
          fail(429, 'Too many attempts. Try again in 15 minutes.');
        }
        const row = slugPattern.test(slug) ? await one('select slug, access_hash from schools where slug = $1 and active', [slug]) : null;
        if (!row || !await checkAccessCode(body.password, row.access_hash)) {
          await Promise.all([recordEvent(`login:${slug}`), recordEvent(`login-ip:${clientIp}`)]);
          fail(401, 'Check your school code and access code and try again.');
        }
        return { body: { loggedIn: true, school: row.slug }, session: { ...session, s: row.slug } };
      }
      if (path === '/api/logout') return { body: { loggedIn: false }, session: { ...session, s: null, a: null } };

      if (path === '/api/admin/login') {
        if (!env.ADMIN_PASSWORD || env.ADMIN_PASSWORD.length < 12) fail(503, 'Set ADMIN_PASSWORD (12 or more characters) to use the admin page.');
        if (await rateLimited(`admin:${clientIp}`, 6, 15)) fail(429, 'Too many attempts. Try again in 15 minutes.');
        if (!equal(body.password, env.ADMIN_PASSWORD)) {
          await recordEvent(`admin:${clientIp}`);
          fail(401, 'That password isn’t right.');
        }
        return { body: { admin: true }, session: { ...session, a: true } };
      }
      if (path === '/api/admin/schools') {
        if (!session.a) fail(401, 'Sign in as an administrator.');
        const slug = String(body.slug || '').trim().toLowerCase();
        const name = String(body.name || '').trim();
        const logo = String(body.logo || '').trim();
        const code = String(body.accessCode || '');
        if (!slugPattern.test(slug)) fail(400, 'Use 2–40 lowercase letters, digits, or hyphens for the school code.');
        if (name.length < 2 || name.length > 150) fail(400, 'Enter the school’s name.');
        if (logo && !/^https:\/\/\S+$/.test(logo)) fail(400, 'The logo address must start with https://');
        if (code.length < 8) fail(400, 'Use an access code with at least 8 characters.');
        const hash = await hashAccessCode(code);
        try {
          await db.query('insert into schools (slug, name, logo_url, access_hash) values ($1, $2, nullif($3, \'\'), $4)', [slug, name, logo, hash]);
        } catch (error) {
          if (error.code === '23505') fail(409, 'That school code is already in use.');
          throw error;
        }
        return json({ created: true, link: studentLink(request, slug) });
      }
      if (path === '/api/admin/lead-status') {
        if (!session.a) fail(401, 'Sign in as an administrator.');
        if (!leadStatuses.includes(body.status)) fail(400, 'Choose a status.');
        await db.query('update leads set status = $2, updated_at = now() where id = $1::uuid', [String(body.id), body.status]);
        return json({ saved: true });
      }
    }
    return fail(404, 'We couldn’t find that page.');
  }

  return async function handle(request) {
    const url = new URL(request.url);
    const path = url.pathname;
    const secure = url.protocol === 'https:';
    const headers = new Headers({ 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
    try {
      if (!['GET', 'POST'].includes(request.method)) fail(405, 'Method unavailable.');
      const requestOrigin = request.headers.get('origin');
      if (request.method === 'POST' && requestOrigin && requestOrigin !== origin(request) && requestOrigin !== url.origin) {
        fail(403, 'Open the app directly before submitting.');
      }
      const session = readSession(request, secret);
      const result = await route(request, session, path, url);
      if (result.session) headers.append('Set-Cookie', sessionCookie(result.session, secret, secure));
      for (const [key, value] of Object.entries(result.headers || {})) headers.set(key, value);
      if (result.raw !== undefined) {
        headers.set('Content-Type', result.type);
        return new Response(result.raw, { status: result.status || 200, headers });
      }
      headers.set('Content-Type', 'application/json; charset=utf-8');
      return new Response(JSON.stringify(result.body), { status: result.status || 200, headers });
    } catch (error) {
      if (!(error instanceof HttpError)) console.error(error);
      headers.set('Content-Type', 'application/json; charset=utf-8');
      const message = error instanceof HttpError ? error.message : 'Something went wrong. Try again in a moment.';
      return new Response(JSON.stringify({ error: message }), { status: error.status || 500, headers });
    }
  };
}
