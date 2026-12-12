import { classes, guidanceGoals, countries, courses, timelines, budgets, funding, passports } from './options.js';
import { guidanceOrbit, connectGuidance } from './guidance.js';
import { plannerContent, connectPlanner } from './planner.js';
import { readDraft, saveDraft, clearDraft, downloadReminder, canNotify, schedulePush, cancelPush } from './resume.js';
import { applyLanguage, currentLanguage, setLanguage } from './language.js';

const header = document.querySelector('#header');
const main = document.querySelector('#main');
const slug = location.pathname.startsWith('/s/') ? location.pathname.slice(3) : '';
const dashboard = location.pathname === '/dashboard';
const plannerPage = location.pathname === '/planner';
const model = { destinations: [], consent: false, referral: new URLSearchParams(location.search).get('via') === 'friend' };
let school;
let demo;
let demoSchoolAccess;
let pushKey;
let demoCode;
let codeMobile;
let resendAt = 0;
let verifiedMobile;
let verifiedUntil = 0;
let whatsapp;
let screen = 0;

const icons = {
  arrow: '<path d="M4 12h15m-6-6 6 6-6 6"/>',
  external: '<path d="M7 17 17 7M7 7h10v10"/>',
  school: '<path d="m3 10 9-6 9 6M5 10v9m14-9v9M3 20h18m-10-1v-5h2v5M8 11h.01m8 0h.01"/>',
  person: '<circle cx="12" cy="8" r="3.5"/><path d="M5 20v-2a5 5 0 0 1 5-5h4a5 5 0 0 1 5 5v2"/>',
  phone: '<rect x="6.5" y="2.5" width="11" height="19" rx="2.5"/><path d="m9.5 12 1.8 1.8 3.7-4M11 18h2"/>',
  compass: '<circle cx="12" cy="12" r="9"/><path d="m16 8-2 6-6 2 2-6 6-2Z"/>',
  review: '<path d="M8 5H5v16h14V5h-3M9 3h6v4H9zm0 9h6m-6 4h6"/>',
  check: '<path d="m5 12 4 4 10-10"/>',
  link: '<path d="m10 13 4-4m-5 6-2 2a3.5 3.5 0 0 1-5-5l4-4a3.5 3.5 0 0 1 5 0m2 1 2-2a3.5 3.5 0 0 1 5 5l-4 4a3.5 3.5 0 0 1-5 0"/>'
};
const icon = name => `<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name]}</svg>`;
const escape = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
const schoolLink = () => `/s/${encodeURIComponent(school.slug)}`;
const post = (path, body) => api(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });

async function api(path, options) {
  const response = await fetch(path, options);
  const result = await response.json();
  if (!response.ok) throw new Error(result.error);
  return result;
}

function show(content, moveFocus = true) {
  main.innerHTML = content;
  document.body.classList.toggle('orbit-view', !!main.querySelector('.tool-orbit'));
  if (!dashboard) applyLanguage(main);
  main.setAttribute('aria-busy', 'false');
  if (moveFocus) {
    window.scrollTo(0, 0);
    (main.querySelector('.journey-body h1') || main).focus({ preventScroll: true });
  }
}

function status(message, error = false, target = main.querySelector('[data-status]')) {
  if (!target) return;
  target.textContent = message;
  if (!dashboard) applyLanguage(target);
  target.classList.toggle('error', error);
}

function listenForm(action, form = main.querySelector('form')) {
  form.addEventListener('submit', async event => {
    event.preventDefault();
    const button = event.submitter;
    button.disabled = true;
    form.setAttribute('aria-busy', 'true');
    status('');
    try {
      await action(new FormData(form));
    } catch (error) {
      status(error.message, true);
    } finally {
      button.disabled = false;
      form.removeAttribute('aria-busy');
    }
  });
}

const button = (label, type = 'submit') => `<button class="button primary" type="${type}">${label}${icon('arrow')}</button>`;
const field = (label, name, attributes = '') => `<label class="field"><span>${label}</span><input name="${name}" value="${escape(model[name])}" ${attributes}></label>`;
const select = (label, name, options, required = true) => `<label class="field"><span>${label}</span><select name="${name}" ${required ? 'required' : ''}>
  <option value="">${required ? 'Choose an option' : 'Not sure yet'}</option>
  ${options.map(item => `<option value="${escape(item)}"${String(model[name]) === String(item) ? ' selected' : ''}>${name === 'grade' ? 'Class ' : ''}${escape(item)}</option>`).join('')}
  </select></label>`;
const messages = '<p class="status" data-status role="status"></p>';
const partner = () => `<p class="partner">${icon('school')} In association with ${escape(school.name)}</p>`;

function welcome(moveFocus = false) {
  screen = 0;
  const draft = readDraft(school.slug);
  show(`<section class="welcome" aria-labelledby="welcome-title">
    <div class="welcome-art" aria-hidden="true">
      <img src="/compass-art.svg" width="320" height="165" alt="">
    </div>
    <div class="welcome-body">
      <h1 id="welcome-title">What would you like help with?</h1>
      <p class="subtext">Choose one goal to start your free study abroad evaluation.</p>
      <form class="goal-form">
        <fieldset class="goal-list">
          <legend class="visually-hidden">Your first study abroad goal</legend>
          ${guidanceGoals.map(goal => `<label class="goal-option">
            <input type="radio" name="guidanceGoal" value="${escape(goal)}" required ${model.guidanceGoal === goal ? 'checked' : ''}>
            <span class="goal-label">${escape(goal)}<span class="goal-indicator">${icon('check')}</span></span>
          </label>`).join('')}
        </fieldset>
        ${messages}
        <button type="submit" class="button primary goal-continue">Continue ${icon('arrow')}</button>
      </form>
      ${draft?.guidanceGoal ? '<button class="text-button draft-link" type="button" data-resume>Continue saved draft</button>' : ''}
      ${partner()}
    </div>
  </section>`, moveFocus);
  listenForm(data => {
    model.guidanceGoal = data.get('guidanceGoal');
    go(1);
  });
  const resume = main.querySelector('[data-resume]');
  if (resume) resume.onclick = () => {
    Object.assign(model, draft);
    go(1);
  };
}

const steps = ['Your goal', 'Your details', 'Verification', 'Study goals', 'Review'];
const stepArt = ['compass', 'person', 'phone', 'compass', 'review'];

function journeyArt(symbol) {
  return `<div class="welcome-art journey-art" aria-hidden="true">
    <svg viewBox="0 0 300 130" width="300" height="130" fill="none">
      <ellipse cx="150" cy="65" rx="110" ry="35" transform="rotate(-11 150 65)" stroke="#c8fff3" stroke-opacity=".6" stroke-dasharray="4 6"/>
      <circle cx="150" cy="65" r="47" fill="#c1f3e7"/>
      <circle cx="150" cy="65" r="39" stroke="#589b91"/>
      <g transform="translate(124 39) scale(2.17)" stroke="#0d5c56" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">${icons[symbol]}</g>
      <circle cx="74" cy="96" r="4" fill="#d1fff3"/>
      <path d="M242 31v16m-8-8h16M67 28v8m-4-4h8" stroke="#e4fff8" stroke-width="2" stroke-linecap="round"/>
    </svg>
  </div>`;
}

function journey(title, description, content, symbol, progress = '') {
  show(`<section class="welcome journey" aria-labelledby="journey-title">
    ${journeyArt(symbol)}
    <div class="welcome-body journey-body">
      <h1 id="journey-title" tabindex="-1">${title}</h1><p class="subtext">${description}</p>
      ${progress}
      ${content}
      ${progress ? `<div class="draft-controls">
        <button class="text-button" type="button" data-draft>Save and finish later</button>
        <p class="status" role="status" data-draft-status></p>
        <button class="text-button" type="button" data-reminder hidden>Download calendar reminder</button>
        ${pushKey && canNotify() ? '<button class="text-button" type="button" data-push hidden>Remind me tomorrow</button>' : ''}
      </div>` : ''}
      ${partner()}
    </div>
  </section>`);
  if (progress) {
    const draft = main.querySelector('[data-draft]');
    const reminder = main.querySelector('[data-reminder]');
    const push = main.querySelector('[data-push]');
    draft.onclick = () => {
      const saved = saveDraft(school.slug, model);
      status(saved ? 'Your study choices are saved on this device. You’ll enter your contact details again when you return.' :
        'This browser couldn’t save the draft. You can still download a calendar reminder.', !saved, main.querySelector('[data-draft-status]'));
      reminder.hidden = false;
      if (push) push.hidden = !saved;
    };
    reminder.onclick = () => downloadReminder(new URL(schoolLink(), location.origin).href);
    if (push) push.onclick = async () => {
      const output = main.querySelector('[data-draft-status]');
      push.disabled = true;
      try {
        await schedulePush(post, pushKey, currentLanguage());
        status('Browser reminder scheduled for tomorrow.', false, output);
      } catch (error) {
        status(error.message, true, output);
      } finally {
        push.disabled = false;
      }
    };
  }
}

function stepProgress() {
  return `<p class="step-progress">Step ${screen + 1} of ${steps.length} <span aria-hidden="true">·</span> ${steps[screen]}</p>`;
}

function frame(title, description, body, action) {
  journey(title, description, `<form id="step-form">${body}${messages}
    <div class="form-actions">${button(action)}<button class="button secondary" type="button" data-back>Back</button></div>
  </form>`, stepArt[screen], stepProgress());
  main.querySelector('[data-back]').onclick = () => {
    if (screen === 1) welcome(true);
    else go(screen - 1);
  };
}

function goalFields() {
  return `<fieldset><legend>Preferred destinations</legend><div class="chips">
    ${countries.map(country => `<label><input type="checkbox" name="destinations" value="${country}" ${model.destinations.includes(country) ? 'checked' : ''}><span>${country}</span></label>`).join('')}
    </div></fieldset>
    ${select('Field of study', 'course', courses, false)}
    <div class="field-pair">${select('When do you plan to go?', 'timeline', timelines, false)}${select('Approximate annual budget', 'budget', budgets, false)}</div>
    <div class="field-pair">${select('Funding source', 'funding', funding, false)}${select('Passport status', 'passport', passports, false)}</div>`;
}

function saveGoals(answers) {
  const data = new FormData(answers);
  Object.assign(model, Object.fromEntries(data), { destinations: data.getAll('destinations') });
}

function enterGoals() {
  screen = 3;
  frame('What are your study goals?', 'You can leave any answer blank.', goalFields(), 'Review my profile');
  const answers = main.querySelector('#step-form');
  answers.addEventListener('change', () => saveGoals(answers));
  main.querySelector('[data-back]').onclick = () => go(3);
  listenForm(() => {
    saveGoals(answers);
    go(4);
  }, answers);
}

async function sendCode() {
  const data = await post('/api/otp', { school: school.slug, mobile: model.mobile });
  demoCode = data.demoCode;
  codeMobile = model.mobile;
  verifiedMobile = null;
  resendAt = Date.now() + 30_000;
}

function go(step) {
  screen = step;
  if (step === 1) {
    frame('Tell us about yourself', 'Start with a few details for your profile.', `
      ${demo ? '<p class="notice">Local demo. Use sample details and a fictional mobile number.</p>' : ''}
      ${field('Full name', 'name', 'required maxlength="100" autocomplete="name"')}
      ${field('Mobile number', 'mobile', 'required inputmode="numeric" maxlength="10" pattern="[6-9][0-9]{9}" autocomplete="tel-national" placeholder="10-digit Indian mobile number"')}
      <div class="field-pair">${select('Current class', 'grade', classes)}${field('City', 'city', 'required maxlength="100" autocomplete="address-level2"')}</div>
      ${field('Email (optional)', 'email', 'type="email" maxlength="150" autocomplete="email"')}`, 'Continue to verification');
    listenForm(async data => {
      Object.assign(model, Object.fromEntries(data));
      if (model.mobile === verifiedMobile && Date.now() < verifiedUntil) {
        go(3);
        return;
      }
      if (!demoCode || codeMobile !== model.mobile || Date.now() >= resendAt + 270_000) await sendCode();
      go(2);
    });
  }

  if (step === 2) {
    frame('Verify your mobile', `Enter the six-digit code for +91 ${escape(model.mobile)}.`,
      `${demoCode ? `<p class="notice" data-code>Demo code <strong>${escape(demoCode)}</strong></p>` : ''}
       ${field('Verification code', 'code', 'required inputmode="numeric" maxlength="6" pattern="[0-9]{6}" autocomplete="one-time-code"')}
       <button type="button" class="text-button" data-resend>Send a new code</button>`, 'Verify and continue');
    listenForm(async data => {
      await post('/api/verify', { code: data.get('code') });
      demoCode = null;
      verifiedMobile = model.mobile;
      verifiedUntil = Date.now() + 29 * 60_000;
      go(3);
    });
    const resend = main.querySelector('[data-resend]');
    resend.onclick = async () => {
      resend.disabled = true;
      try {
        await sendCode();
        main.querySelector('[data-code]').innerHTML = `Demo code <strong>${escape(demoCode)}</strong>`;
        status('A new code is ready.');
      } catch (error) {
        status(error.message, true);
      } finally {
        resend.disabled = false;
      }
    };
  }

  if (step === 3) {
    show(guidanceOrbit(stepProgress()));
    const answers = document.createElement('form');
    answers.innerHTML = goalFields();
    answers.addEventListener('change', () => saveGoals(answers));
    connectGuidance(main, answers, { back: () => go(1), goals: enterGoals, review: () => go(4) });
  }

  if (step === 4) {
    frame('Review and submit', 'Submit your profile to unlock the starter kit and counselling options.', `
      <dl class="review"><div><dt>Student</dt><dd>${escape(model.name)} · Class ${escape(model.grade)}</dd></div>
      <div><dt>Guidance goal</dt><dd>${escape(model.guidanceGoal)}</dd></div>
      <div><dt>Destinations</dt><dd>${escape(model.destinations.join(', ') || 'Still exploring')}</dd></div>
      <div><dt>Field of study</dt><dd>${escape(model.course || 'Still exploring')}</dd></div></dl>
      <label class="consent"><input type="checkbox" name="consent" required ${model.consent ? 'checked' : ''}><span>I agree to share my details with Higher Path for this profile evaluation and counselling follow-up. My school can see aggregate registration statistics.</span></label>`, 'Submit my profile');
    main.querySelector('[data-back]').onclick = enterGoals;
    listenForm(async data => {
      model.consent = data.has('consent');
      const result = await post('/api/leads', { ...model, school: school.slug });
      whatsapp = result.whatsapp;
      clearDraft(school.slug);
      if (pushKey) void cancelPush(post).catch(() => {});
      await confirmation();
    });
  }
}

const dateLabel = slot => new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Kolkata' }).format(new Date(slot)) + ' IST';

async function confirmation() {
  journey('Your profile is in.', 'Your details have been saved for counselling follow-up.', `
    <div class="finish-actions"><a class="button primary" href="/guide.html" target="_blank" rel="noopener">Open the starter kit ${icon('external')}</a>
    <a class="button secondary" href="/planner">Open my study planner ${icon('arrow')}</a>
    ${whatsapp ? `<a class="button secondary" href="${escape(whatsapp)}" target="_blank" rel="noopener">Message on WhatsApp ${icon('external')}</a>` : ''}</div>
    <div class="handoff"><h2>Talk to a counsellor</h2>
    ${demo ? '<p class="handoff-note">Demo requests are saved locally.</p>' : ''}
    <form><label class="field"><span>Free 15-minute session</span><select name="slot" required><option value="">Loading times…</option></select></label>
      ${messages}<div class="form-actions">${button('Book a slot')}<button class="button secondary" type="button" data-callback>Request a callback</button></div></form>
    </div>`, 'check');
  const slotSelect = main.querySelector('select');
  const callback = main.querySelector('[data-callback]');
  const renderHandoff = data => status(data.kind === 'booking' ? `Session saved for ${dateLabel(data.slot)}.` : 'Your callback request was saved.');
  async function refreshSlots() {
    const { slots, handoff } = await api('/api/slots');
    slotSelect.replaceChildren(new Option(slots.length ? 'Choose a time' : 'No times available', ''),
      ...slots.map(slot => new Option(dateLabel(slot), slot)));
    applyLanguage(slotSelect);
    if (handoff) renderHandoff(handoff);
  }
  callback.onclick = async () => {
    callback.disabled = true;
    try {
      const result = await post('/api/handoff', { kind: 'callback' });
      await refreshSlots();
      renderHandoff(result);
    } catch (error) {
      status(error.message, true);
    } finally {
      callback.disabled = false;
    }
  };
  listenForm(async data => {
    try {
      const result = await post('/api/handoff', { kind: 'booking', slot: data.get('slot') });
      await refreshSlots();
      renderHandoff(result);
    } catch (error) {
      await refreshSlots();
      throw error;
    }
  });
  try {
    await refreshSlots();
  } catch (error) {
    status(error.message, true);
  }
}

async function openPlanner() {
  let data;
  try {
    data = await api('/api/planner');
  } catch (error) {
    show(`<section class="container finish"><h1>My study planner</h1><p>${escape(error.message)}</p>
      <a href="${schoolLink()}">Go to the student page</a></section>`);
    return;
  }
  journey('My study planner', 'Take the next steps at your own pace.', plannerContent(data), 'compass');
  connectPlanner(main, data, { api, post, studentLink: new URL(schoolLink(), location.origin).href, schoolName: school.name });
}

function login() {
  show(`<section class="container login"><div class="form-panel">
    <h1>School dashboard</h1>
    <p class="subtext">Sign in to view registrations and share your school’s link.</p>
    ${demoSchoolAccess ? '<p class="notice">Demo school access code <strong>greenwood-demo</strong></p>' : ''}
    <form><label class="field"><span>School access code</span><input type="password" name="password" required autocomplete="current-password"></label>
      ${messages}<div class="form-actions">${button('Sign in')}</div></form>
  </div></section>`);
  listenForm(async data => {
    await post('/api/login', { school: school.slug, password: data.get('password') });
    await renderDashboard();
  });
}

function distribution(rows, max) {
  return `<ul class="distribution">${rows.map(({ label, count }) => `<li>
    <div><span>${escape(label)}</span><strong>${count}</strong></div>
    <meter aria-label="${escape(label)}" min="0" max="${Math.max(max, 1)}" value="${count}">${count}</meter>
    </li>`).join('')}</ul>`;
}

async function renderDashboard() {
  const report = await api('/api/dashboard');
  const top = report.destinations.filter(row => row.count);
  show(`<section class="container report">
    <div class="report-heading"><div><h1>School dashboard</h1><p class="subtext">${escape(school.name)}</p></div>
      <button class="button secondary" data-logout>Sign out</button></div>
    <div class="report-grid">
      <section class="metric"><h2>Registrations</h2><strong>${report.total}</strong><p>${report.highIntent} high-intent ${report.highIntent === 1 ? 'student' : 'students'}</p></section>
      <section class="share"><div><h2>Share with students</h2><p class="subtext">Each registration from this link is attributed to your school.</p>
        <div class="share-actions"><button class="button secondary" data-copy>${icon('link')} Copy school link</button><a href="/api/qr" download="school-qr.png">Download QR</a></div>${messages}
        <a class="school-url" href="${escape(report.studentLink)}">${escape(report.studentLink)}</a></div>
        <img src="/api/qr" width="112" height="112" alt="QR code for the school’s student registration page"></section>
      <section class="chart"><h2>Registrations by class</h2>${distribution(report.grades, report.total)}</section>
      <section class="chart"><h2>Top destinations</h2>${top.length ? distribution(top, report.total) : '<p class="subtext">Destinations will appear here after the first student registers.</p>'}</section>
    </div>
  </section>`);
  main.querySelector('[data-copy]').onclick = async () => {
    try {
      await navigator.clipboard.writeText(report.studentLink);
      status('School link copied.');
    } catch {
      status('Select and copy the school link below.');
    }
  };
  main.querySelector('[data-logout]').onclick = async () => {
    try {
      await post('/api/logout', {});
      login();
    } catch (error) {
      status(error.message, true);
    }
  };
}

async function init() {
  const info = await api(slug ? `/api/school?school=${encodeURIComponent(slug)}` : '/api/school');
  ({ school, demo, demoSchoolAccess, pushKey } = info);
  header.innerHTML = `<div class="container header-inner">
    <a class="wordmark" href="${schoolLink()}"><img src="/reckonitedu-logo.jpeg" alt="" width="44" height="44"><span>Higher Path<small>by ReckonIT Edu</small></span></a>
    <nav aria-label="Main navigation">${dashboard ? `<a href="${schoolLink()}">Student page ${icon('external')}</a>` : `<button type="button" class="language-switch" data-language></button><a href="/dashboard">School dashboard ${icon('external')}</a>`}</nav>
  </div>`;
  if (!dashboard) {
    const toggle = header.querySelector('[data-language]');
    function refreshLanguage() {
      applyLanguage(header);
      applyLanguage(main);
      applyLanguage(document.querySelector('footer'));
      const hindiSelected = currentLanguage() === 'hi';
      toggle.lang = hindiSelected ? 'en' : 'hi';
      toggle.textContent = hindiSelected ? 'English' : 'हिन्दी';
    }
    setLanguage(currentLanguage());
    refreshLanguage();
    toggle.onclick = () => {
      setLanguage(currentLanguage() === 'hi' ? 'en' : 'hi');
      refreshLanguage();
    };
  }
  if (plannerPage) await openPlanner();
  else if (dashboard && info.loggedIn) await renderDashboard();
  else if (dashboard) login();
  else welcome();
}

init().catch(error => show(`<section class="container finish"><h1>Page unavailable</h1><p>${escape(error.message)}</p><a href="/">Go to the welcome page</a></section>`));
