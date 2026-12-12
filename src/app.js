import { classes, guidanceGoals, countries, courses, timelines, budgets, funding, passports } from './options.js';
import { guidanceOrbit, connectGuidance } from './guidance.js';
import { plannerContent, connectPlanner } from './planner.js';
import { readDraft, saveDraft, clearDraft, downloadReminder, canNotify, schedulePush, cancelPush } from './resume.js';
import { applyLanguage, currentLanguage, setLanguage } from './language.js';
import { startAnalytics, track } from './analytics.js';
import { adminPage } from './admin.js';
import { tools, toolContext, mountTool, hubContent, connectHub } from './tools/index.js';
import { readInterest, pendingSignals } from './tools/interest.js';
import { startDiscover } from './discover/app.js';
import { staffPortal } from './discover/staff.js';
import './style.css';
import './discover/discover.css';

const header = document.querySelector('#header');
const main = document.querySelector('#main');
const pathParts = location.pathname.split('/').filter(Boolean).map(part => { try { return decodeURIComponent(part); } catch { return part; } });
const slug = pathParts[0] === 's' && pathParts[1] ? pathParts[1].toLowerCase() : '';
const toolsRoute = () => {
  const parts = location.pathname.split('/').filter(Boolean);
  return parts[0] === 's' && parts[2] === 'tools' ? (parts[3] || 'hub') : null;
};
const dashboard = location.pathname === '/dashboard';
const staffView = location.pathname === '/school';
// The study abroad sign-up now lives at /s/<school>/abroad; /s/<school> opens the career discovery app.
const abroadView = pathParts[0] === 's' && pathParts[2] === 'abroad';
const abroadLink = () => `${schoolLink()}/abroad`;
const plannerPage = location.pathname === '/planner';
const adminView = location.pathname === '/admin';
const privacyPage = location.pathname === '/privacy';
const model = { destinations: [], consent: false, referral: new URLSearchParams(location.search).get('via') === 'friend' };
let school;
let demo;
let otpMode;
let firebase;
let booking;
let community;
let pushKey;
let demoCode;
let codeMobile;
let resendAt = 0;
let verifiedMobile;
let verifiedUntil = 0;
let whatsapp;
let screen = 0;
let lead = false;
const shared = {};
const startGoals = { cost: 'Understand costs and scholarships', loan: 'Understand costs and scholarships', explorer: 'Explore where to study',
  quiz: 'Find courses that fit me', field: 'Find courses that fit me', eligibility: 'Plan my applications', grades: 'Plan my applications', resources: 'Figure out where to start' };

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
const schoolLink = () => school ? `/s/${encodeURIComponent(school.slug)}` : '/';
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
const partner = () => `<p class="partner">${school.logo ? `<img src="${escape(school.logo)}" alt="" width="28" height="28">` : icon('school')} <span>In association with</span> <span>${escape(school.name)}</span></p>`;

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
      <a class="tools-link" href="${toolLink('hub')}" data-app-link>Not ready yet? Try our free tools first ${icon('arrow')}</a>
      ${partner()}
    </div>
  </section>`, moveFocus);
  listenForm(data => {
    model.guidanceGoal = data.get('guidanceGoal');
    go(1);
  });
  connectAppLinks();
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
        await schedulePush(post, pushKey, currentLanguage(), school.slug);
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
  if (otpMode === 'firebase') {
    const { sendFirebaseCode } = await import('./otp.js');
    await sendFirebaseCode(firebase, model.mobile);
  } else {
    const data = await post('/api/otp', { school: school.slug, mobile: model.mobile });
    demoCode = data.demoCode;
  }
  track('otp_sent');
  codeMobile = model.mobile;
  verifiedMobile = null;
  resendAt = Date.now() + 30_000;
}

function go(step) {
  screen = step;
  track('step_viewed', { step: steps[step] });
  if (step === 1) {
    frame('Tell us about yourself', 'Start with a few details for your profile.', `
      ${demo ? '<p class="notice">Demo mode. Use sample details and a fictional mobile number. No SMS is sent.</p>' : ''}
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
      if (otpMode === 'firebase') {
        const { confirmFirebaseCode } = await import('./otp.js');
        await post('/api/verify', { idToken: await confirmFirebaseCode(data.get('code')) });
      } else {
        await post('/api/verify', { code: data.get('code') });
      }
      track('otp_verified');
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
        const shown = main.querySelector('[data-code]');
        if (shown) shown.innerHTML = `Demo code <strong>${escape(demoCode)}</strong>`;
        status(demoCode ? 'A new code is ready.' : 'A new code has been sent.');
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
    connectGuidance(main, answers, { back: () => go(1), goals: enterGoals, review: () => go(4) }, toolsUi());
  }

  if (step === 4) {
    frame('Review and submit', 'Submit your profile to unlock the starter kit and counselling options.', `
      <dl class="review"><div><dt>Student</dt><dd>${escape(model.name)} · Class ${escape(model.grade)}</dd></div>
      <div><dt>Guidance goal</dt><dd>${escape(model.guidanceGoal)}</dd></div>
      <div><dt>Destinations</dt><dd>${escape(model.destinations.join(', ') || 'Still exploring')}</dd></div>
      <div><dt>Field of study</dt><dd>${escape(model.course || 'Still exploring')}</dd></div></dl>
      <label class="consent"><input type="checkbox" name="consent" required ${model.consent ? 'checked' : ''}><span>I agree to share my details with Higher Path by ReckonIT Edu for this profile evaluation and counselling follow-up by call, SMS, or WhatsApp. My school sees only total numbers, not my details. I can withdraw consent at any time. <a href="/privacy" target="_blank" rel="noopener">Privacy notice</a></span></label>`, 'Submit my profile');
    main.querySelector('[data-back]').onclick = enterGoals;
    listenForm(async data => {
      model.consent = data.has('consent');
      const result = await post('/api/leads', { ...model, school: school.slug, signals: pendingSignals(school.slug) });
      whatsapp = result.whatsapp;
      lead = true;
      track('lead_submitted', { intent: result.intent });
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
    <a class="button secondary" href="${toolLink('hub')}" data-app-link>Free tools and resources ${icon('arrow')}</a>
    ${whatsapp ? `<a class="button secondary" href="${escape(whatsapp)}" target="_blank" rel="noopener" data-track="whatsapp">Message a counsellor on WhatsApp ${icon('external')}</a>` : ''}
    ${community ? `<a class="button secondary" href="${escape(community)}" target="_blank" rel="noopener" data-track="community">Join our WhatsApp community ${icon('external')}</a>` : ''}</div>
    <div class="handoff"><h2>Talk to a counsellor</h2>
    ${demo ? '<p class="handoff-note">Demo mode: requests are saved but no one is notified.</p>' : ''}
    ${booking ? `<p class="handoff-note">Pick a free 15-minute session in the counsellor’s calendar, or ask us to call you.</p>
      <form>${messages}<div class="form-actions"><a class="button primary" href="${escape(booking)}" target="_blank" rel="noopener" data-track="calendar">Book a free session ${icon('external')}</a>
      <button class="button secondary" type="button" data-callback>Request a callback</button></div></form>` :
    `<form><label class="field"><span>Free 15-minute session</span><select name="slot" required><option value="">Loading times…</option></select></label>
      ${messages}<div class="form-actions">${button('Book a slot')}<button class="button secondary" type="button" data-callback>Request a callback</button></div></form>`}
    </div>`, 'check');
  connectAppLinks();
  for (const link of main.querySelectorAll('[data-track]')) link.addEventListener('click', () => track('handoff', { kind: link.dataset.track }));
  const slotSelect = main.querySelector('select');
  const callback = main.querySelector('[data-callback]');
  const renderHandoff = data => status(data.kind === 'booking' ? `Session saved for ${dateLabel(data.slot)}.` : 'Your callback request was saved.');
  async function refreshSlots() {
    const { slots, handoff } = await api('/api/slots');
    if (!slotSelect) {
      if (handoff?.kind === 'callback') renderHandoff(handoff);
      return;
    }
    slotSelect.replaceChildren(new Option(slots.length ? 'Choose a time' : 'No times available', ''),
      ...slots.map(slot => new Option(dateLabel(slot), slot)));
    applyLanguage(slotSelect);
    if (handoff) renderHandoff(handoff);
  }
  callback.onclick = async () => {
    callback.disabled = true;
    try {
      const result = await post('/api/handoff', { kind: 'callback' });
      track('handoff', { kind: 'callback' });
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
      track('handoff', { kind: 'booking' });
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

function toolLink(key) {
  return `${schoolLink()}/tools${key === 'hub' ? '' : `/${key}`}`;
}

function connectAppLinks(root = main) {
  for (const link of root.querySelectorAll('[data-app-link]')) {
    link.addEventListener('click', event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey) return;
      event.preventDefault();
      history.pushState(null, '', link.getAttribute('href'));
      renderTools();
    });
  }
}

// Answers saved by the tools fill blanks in the student form.
function prefillFromTools() {
  const { prefill } = readInterest(school.slug);
  for (const destination of prefill.destinations || []) {
    if (!model.destinations.includes(destination)) model.destinations.push(destination);
  }
  if (prefill.course && !model.course) model.course = prefill.course;
  if (prefill.funding && !model.funding) model.funding = prefill.funding;
}

function toolsUi() {
  return {
    school, model, shared, track, post,
    lead: () => lead,
    toolLink,
    openTool(key) {
      history.pushState(null, '', toolLink(key));
      renderTools();
    },
    openHandoff: () => confirmation()
  };
}

function renderTools(moveFocus = true) {
  const route = toolsRoute();
  if (!route) {
    welcome(moveFocus);
    return;
  }
  const key = Object.hasOwn(tools, route) ? route : 'hub';
  const ui = toolsUi();
  const [title, description] = key === 'hub' ? ['Free study abroad tools', 'Plan costs, check your eligibility, and explore destinations. Your results help your counsellor guide you.'] : tools[key];
  track('tool_viewed', { tool: key });
  show(`<section class="tools-page" aria-labelledby="tools-title">
    <nav class="tools-crumbs" aria-label="Breadcrumb"><a href="${schoolLink()}">Home</a> <span aria-hidden="true">/</span>
      ${key === 'hub' ? '<span aria-current="page">Free tools</span>' : `<a href="${toolLink('hub')}" data-app-link>Free tools</a>`}</nav>
    <h1 id="tools-title" tabindex="-1">${title}</h1>
    <p class="subtext">${description}</p>
    <div class="tool-host">${key === 'hub' ? hubContent(ui) : ''}</div>
    ${lead ? '' : `<aside class="tools-banner"><div><strong>Get a free profile evaluation</strong>
      <span>A counsellor reviews your results and calls you. It takes 2 minutes.</span></div>
      <a class="button primary" href="${abroadLink()}?from=${key === 'hub' ? 'resources' : key}">Start now ${icon('arrow')}</a></aside>`}
    ${partner()}
  </section>`, moveFocus);
  if (moveFocus) main.querySelector('#tools-title').focus({ preventScroll: true });
  connectAppLinks();
  const host = main.querySelector('.tool-host');
  if (key === 'hub') {
    connectHub(host, ui);
    for (const link of host.querySelectorAll('[data-tool-link]')) {
      link.addEventListener('click', event => {
        if (event.metaKey || event.ctrlKey || event.shiftKey) return;
        event.preventDefault();
        ui.openTool(link.dataset.toolLink);
      });
    }
  } else {
    mountTool(key, host, toolContext(ui));
  }
}

function login() {
  const preset = new URLSearchParams(location.search).get('school') || school?.slug || '';
  show(`<section class="container login"><div class="form-panel">
    <h1>School dashboard</h1>
    <p class="subtext">Sign in to view registrations and share your school’s link.</p>
    ${demo ? '<p class="notice">Demo school code <strong>greenwood</strong>, access code <strong>greenwood-demo</strong></p>' : ''}
    <form><label class="field"><span>School code</span><input name="school" required maxlength="40" autocapitalize="none" autocomplete="username" value="${escape(preset)}"></label>
      <label class="field"><span>Access code</span><input type="password" name="password" required autocomplete="current-password"></label>
      ${messages}<div class="form-actions">${button('Sign in')}</div></form>
  </div></section>`);
  listenForm(async data => {
    await post('/api/login', { school: data.get('school').trim().toLowerCase(), password: data.get('password') });
    ({ school } = await api('/api/school'));
    renderHeader();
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
        <div class="share-actions"><button class="button secondary" data-copy>${icon('link')} Copy school link</button><a href="/api/qr" download="school-qr.png">Download QR</a><a href="/api/report.csv" download>Download report</a></div>${messages}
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

function renderHeader() {
  const studentNav = `<button type="button" class="language-switch" data-language></button><a href="/dashboard">School dashboard ${icon('external')}</a>`;
  header.innerHTML = `<div class="container header-inner">
    <a class="wordmark" href="${schoolLink()}"><img src="/reckonitedu-logo.jpeg" alt="" width="44" height="44"><span>Higher Path<small>by ReckonIT Edu</small></span></a>
    <nav aria-label="Main navigation">${dashboard || adminView || staffView ? (school && dashboard ? `<a href="${schoolLink()}">Student page ${icon('external')}</a>` : '') : studentNav}</nav>
  </div>`;
}

function setupLanguage() {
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

function noSchool() {
  show(`<section class="container finish"><h1>Find your school’s link</h1>
    <p class="subtext">Higher Path is shared by schools. Scan the QR code on your school’s notice board or open the link your school sent you to start your free study abroad evaluation.</p>
    <p><a href="/dashboard">School staff: open the school dashboard</a></p></section>`);
}

function privacy() {
  show(`<section class="container finish privacy"><h1>Privacy notice</h1>
    <p>Higher Path by ReckonIT Edu collects the details you enter (name, mobile number, email, class, city, and study preferences) to evaluate your study abroad profile and to contact you about counselling by call, SMS, or WhatsApp.</p>
    <p>We verify your mobile number by SMS. Your school sees only total numbers, such as how many students registered and popular destinations. It does not see your name or contact details.</p>
    <p>We do not sell your details. We keep them only as long as needed for counselling, and you can ask us to correct or delete them, or withdraw your consent, at any time by messaging your counsellor.</p>
    <p>If you are under 18, please complete this with a parent or guardian’s knowledge.</p>
    <p><a href="${schoolLink()}">Back to Higher Path</a></p></section>`);
}

async function init() {
  if (adminView) {
    renderHeader();
    await adminPage({ main, show, api, post, status, listenForm, escape, button, messages });
    return;
  }
  if (staffView) {
    const info = await api('/api/school');
    school = info.school;
    renderHeader();
    await staffPortal({ main, show, api, post, escape, school });
    return;
  }
  const info = await api(slug ? `/api/school?school=${encodeURIComponent(slug)}` : '/api/school');
  ({ school, demo, firebase, booking, community, pushKey, lead } = info);
  otpMode = info.otp;
  startAnalytics(info.analytics, school?.slug);
  renderHeader();
  if (!dashboard) setupLanguage();
  if (privacyPage) privacy();
  else if (plannerPage) await openPlanner();
  else if (dashboard && info.loggedIn) await renderDashboard();
  else if (dashboard) login();
  else if (!school) noSchool();
  else {
    if (otpMode === 'unconfigured') demo = false;
    prefillFromTools();
    if (!abroadView && !toolsRoute()) {
      await startDiscover({ main, header, school, demo: otpMode === 'demo', api, post, escape });
      return;
    }
    if (toolsRoute()) {
      renderTools(false);
      addEventListener('popstate', () => renderTools());
      return;
    }
    track('landing_viewed');
    const from = new URLSearchParams(location.search).get('from');
    if (from && startGoals[from]) {
      model.guidanceGoal ||= startGoals[from];
      history.replaceState(null, '', abroadLink());
      track('tool_to_form', { tool: from });
      go(1);
    } else welcome();
  }
}

init().catch(error => show(`<section class="container finish"><h1>Page unavailable</h1><p>${escape(error.message)}</p><a href="/">Go to the welcome page</a></section>`));
