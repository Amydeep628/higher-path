// Higher Path Discover: the student and parent app. Intro with Orbi, OTP login, then the tools.
import { orbi, createMusic } from './orbi.js';
import { animateOrbis, cheer } from './motion.js';
import { swipes, futureCard, letters, careers, futureSkills, questsFor, seasons, currentSeason, milestones, milestoneFor, streamFit, streams, traitItems, traitProfile, counsellorNote, hobbies, hobbyName } from './content.js';
import { boards, report } from './marks.js';
import { applyLanguage, currentLanguage, setLanguage, text } from '../language.js';
import './hindi.js';

const topics = ['Choosing a stream', 'Career clarity', 'College and course shortlist', 'Study abroad', 'Exam stress and motivation', 'Psychometric report review'];
const store = {
  get(key) { try { return JSON.parse(localStorage.getItem(`hp-discover-${key}`)); } catch { return null; } },
  set(key, value) { try { localStorage.setItem(`hp-discover-${key}`, JSON.stringify(value)); } catch {} }
};
const careerById = Object.fromEntries(careers.map(c => [c.id, c]));

export async function startDiscover(ui) {
  const { main, header, school, demo, api, post, escape } = ui;
  const music = createMusic();
  let me = await api('/api/discover/me');
  let tab = 'home';
  let role = null;

  document.body.classList.add('dz');
  const status = (message, error = false) => {
    const target = main.querySelector('[data-status]');
    if (!target) return;
    target.textContent = text(message);
    target.classList.toggle('error', error);
  };
  function show(html, focus = true) {
    main.innerHTML = html;
    applyLanguage(main);
    animateOrbis(main);
    if (focus) { window.scrollTo(0, 0); (main.querySelector('h1') || main).focus?.({ preventScroll: true }); }
  }
  const safe = fn => async event => {
    event?.preventDefault?.();
    const buttons = main.querySelectorAll('button');
    try { await fn(event); } catch (error) { status(error.message, true); } finally { buttons.forEach(b => { b.disabled = false; }); }
  };

  // The site's usual header, plus a sound switch for Orbi's music.
  function renderHeader() {
    header.innerHTML = `<div class="container header-inner dz-header">
      <a class="wordmark" href="${location.pathname}"><img src="/reckonitedu-logo.jpeg" alt="" width="44" height="44"><span>Higher Path<small>by ReckonIT Edu</small></span></a>
      <nav aria-label="Main navigation"><button type="button" class="sound-switch" data-sound aria-pressed="${music.playing}" aria-label="Music">♪ <span>${music.playing ? 'On' : 'Off'}</span></button>
      <button type="button" class="language-switch" data-language></button><a href="/dashboard" aria-label="School dashboard">School dashboard <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M7 17 17 7M7 7h10v10"/></svg></a></nav></div>`;
    const toggle = header.querySelector('[data-language]');
    const paint = () => { toggle.lang = currentLanguage() === 'hi' ? 'en' : 'hi'; toggle.textContent = currentLanguage() === 'hi' ? 'English' : 'हिन्दी'; applyLanguage(header); applyLanguage(document.querySelector('footer')); };
    paint();
    toggle.onclick = () => { setLanguage(currentLanguage() === 'hi' ? 'en' : 'hi'); paint(); applyLanguage(main); };
    header.querySelector('[data-sound]').onclick = event => {
      if (music.playing) music.stop(); else music.start();
      event.currentTarget.setAttribute('aria-pressed', music.playing);
      event.currentTarget.querySelector('span').textContent = text(music.playing ? 'On' : 'Off');
    };
  }

  // Everything from the original site stays one tap away.
  const base = `/s/${encodeURIComponent(school.slug)}`;
  const siteLinks = () => `<div class="dz-links">
    <a class="dz-button ghost" href="${base}/abroad">Free study abroad evaluation</a>
    <a class="dz-button ghost" href="${base}/tools">Free study abroad tools</a></div>
    ${school.slug === 'direct' ? '' : `<p class="partner"><span>In association with</span> <span>${escape(school.name)}</span></p>`}`;

  // ---------- Intro ----------
  // A short cinematic story: a teaser question, a reveal, typed lines on a spotlit stage, giant scrolling careers,
  // a handwritten note, then the hero with one call to action. Every step can be skipped.
  const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  let run = 0;
  const wait = (ms, token) => new Promise((resolve, reject) => setTimeout(() => token === run ? resolve() : reject(new Error('skipped')), ms));
  async function type(el, value, token, speed = 42) {
    const words = text(value);
    if (reduced()) { el.textContent = words; return; }
    el.textContent = '';
    for (const char of words) { el.textContent += char; await wait(speed, token); }
  }
  async function erase(el, token) {
    if (reduced()) { el.textContent = ''; return; }
    while (el.textContent) { el.textContent = el.textContent.slice(0, -1); await wait(18, token); }
  }
  const finishIntro = () => { run += 1; store.set('intro', true); hero(); };

  function intro() {
    run += 1;
    show(`<section class="teaser" aria-labelledby="teaser-title">
      <h1 id="teaser-title" class="teaser-title" tabindex="-1">Can a wizard really read your future?</h1>
      <p class="tiny" data-ios-note hidden>On iPhone, turn off silent mode to hear the music.</p>
      <button class="reveal-button" type="button" data-reveal>Reveal it</button>
      <label class="music-choice"><input type="checkbox" data-music checked><span>With music</span></label>
      <button class="text-link" data-skip type="button">Skip intro</button>
    </section>`);
    if (/iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)) main.querySelector('[data-ios-note]').hidden = false;
    main.querySelector('[data-skip]').onclick = finishIntro;
    main.querySelector('[data-reveal]').onclick = event => {
      // The tap that reveals is also the tap that lets phones start audio.
      if (main.querySelector('[data-music]').checked) { music.start(); renderHeader(); }
      const { clientX: x, clientY: y } = event;
      const wipe = document.createElement('div');
      wipe.className = 'wipe';
      wipe.style.setProperty('--x', `${x || innerWidth / 2}px`);
      wipe.style.setProperty('--y', `${y || innerHeight / 2}px`);
      document.body.append(wipe);
      setTimeout(() => { wipe.remove(); }, 1100);
      setTimeout(() => (producedVideo ? playVideo() : play()), reduced() ? 0 : 550);
    };
  }

  // An optional produced intro (for example made with an AI video tool) at /orbi-intro.mp4 replaces the animated story.
  let producedVideo = false;
  fetch('/orbi-intro.mp4', { method: 'HEAD' }).then(response => {
    producedVideo = response.ok && (response.headers.get('content-type') || '').startsWith('video/');
  }).catch(() => {});
  function playVideo() {
    show(`<section class="stage"><video class="intro-video" src="/orbi-intro.mp4" autoplay playsinline controls></video>
      <button class="text-link" data-skip type="button">Skip intro</button></section>`);
    main.querySelector('video').onended = finishIntro;
    main.querySelector('[data-skip]').onclick = finishIntro;
  }

  async function play() {
    const token = ++run;
    show(`<section class="stage" aria-live="polite">
      <div class="spotlight" aria-hidden="true"></div><div class="sparkles" aria-hidden="true"></div>
      <div class="stage-orbi" data-orbi></div>
      <h1 class="type-line" tabindex="-1"><span data-line></span><span class="caret" aria-hidden="true"></span></h1>
      <p class="stage-sub" data-sub></p>
      <div class="marquee" data-marquee hidden aria-hidden="true"><div class="marquee-track">
        ${['Doctor', 'AI builder', 'Designer', 'Founder', 'Pilot', 'Creator', 'Scientist', 'Lawyer'].map(w => `<span>${escape(w)}</span>`).join('<b>✦</b>')}
      </div></div>
      <figure class="handnote" data-note hidden><figcaption>${escape(counsellorNote.title)}</figcaption>
        <blockquote>${escape(counsellorNote.body)}</blockquote><p>– ${escape(counsellorNote.signature)}</p><div class="stamp">${orbi('wink', 70)}</div></figure>
      <button class="text-link stage-skip" data-skip type="button">Skip intro</button>
    </section>`);
    main.querySelector('[data-skip]').onclick = finishIntro;
    const line = main.querySelector('[data-line]');
    const sub = main.querySelector('[data-sub]');
    const stage = main.querySelector('[data-orbi]');
    const say = async (value, subline = '', hold = 1400, keep = false) => {
      await type(line, value, token);
      sub.textContent = subline ? text(subline) : '';
      sub.classList.toggle('show', !!subline);
      await wait(hold, token);
      if (!keep) { sub.classList.remove('show'); await erase(line, token); }
    };
    try {
      await wait(250, token);
      await say('Psst. Yes, you.', '', 900);
      stage.innerHTML = orbi('happy', 150);
      animateOrbis(stage);
      stage.classList.add('in');
      await say('I’m Orbi. I read futures.', 'Well… sort of.', 1500);
      stage.innerHTML = orbi('thinking', 150);
      animateOrbis(stage);
      await say('Not with magic. With you.', 'Your interests. Your strengths. Your marks.', 1700);
      stage.classList.remove('in');
      const marquee = main.querySelector('[data-marquee]');
      marquee.hidden = false;
      await say('Every big career started with one small “what if”.', '', reduced() ? 2500 : 3800);
      marquee.hidden = true;
      stage.innerHTML = orbi('wink', 150);
      animateOrbis(stage);
      stage.classList.add('in');
      await say('Parents, this one’s for you too.', 'See what your child could become, and how to help.', 1800);
      stage.classList.remove('in');
      main.querySelector('.type-line').hidden = true;
      main.querySelector('[data-note]').hidden = false;
      await wait(reduced() ? 4000 : 5200, token);
      finishIntro();
    } catch {
      // Skipped: finishIntro already moved on.
    }
  }

  function hero() {
    show(`<section class="stage hero" aria-labelledby="hero-title">
      <div class="spotlight" aria-hidden="true"></div><div class="sparkles" aria-hidden="true"></div>
      <h1 id="hero-title" class="hero-title" tabindex="-1"><span>Your future,</span> <span class="accent">decoded.</span></h1>
      <p class="stage-sub show">Free for Classes 8 to 12 and their parents. Built with career counsellors.</p>
      <button class="dz-button hero-cta" type="button" data-start>Start my reading</button>
      <div class="hero-orbi">${orbi('happy', 170)}</div>
      <button class="text-link stage-skip" type="button" data-replay>Watch the intro again</button>
    </section>`);
    main.querySelector('[data-start]').onclick = chooseRole;
    main.querySelector('[data-replay]').onclick = intro;
  }

  // ---------- Login ----------
  function chooseRole() {
    show(`<section class="dz-panel" aria-labelledby="role-title">
      ${orbi('happy', 110)}
      <h1 id="role-title" tabindex="-1">Who’s here?</h1>
      <p class="dz-sub">Sign in with your mobile number. It takes a minute.</p>
      <div class="role-grid">
        <button class="role-card" data-role="student" type="button"><strong>I’m a student</strong><span>Classes 8 to 12. Get your Future Card and quests.</span></button>
        <button class="role-card" data-role="parent" type="button"><strong>I’m a parent</strong><span>See your child’s strengths, marks and options.</span></button>
      </div>
      <button class="text-link" data-replay type="button">Watch the intro again</button>
      <figure class="counsellor-note"><figcaption class="dz-kicker">${escape(counsellorNote.title)}</figcaption>
        <blockquote>${escape(counsellorNote.body)}</blockquote><p class="tiny">${escape(counsellorNote.signature)}</p></figure>
      ${siteLinks()}
    </section>`);
    for (const button of main.querySelectorAll('[data-role]')) button.onclick = () => { role = button.dataset.role; mobileStep(); };
    main.querySelector('[data-replay]').onclick = () => intro();
  }

  function mobileStep() {
    show(`<section class="dz-panel" aria-labelledby="mobile-title">
      <h1 id="mobile-title" tabindex="-1">${role === 'parent' ? 'Parent sign-in' : 'Student sign-in'}</h1>
      <p class="dz-sub">We’ll send a one-time code to your mobile.</p>
      ${demo ? '<p class="dz-note">Demo mode. No SMS is sent; the code appears on screen. Use a sample number.</p>' : ''}
      <form class="dz-form">
        <label class="dz-field"><span>Mobile number</span><input name="mobile" inputmode="numeric" pattern="[6-9][0-9]{9}" maxlength="10" required autocomplete="tel-national" placeholder="10-digit Indian mobile number"></label>
        <p class="status" data-status role="status"></p>
        <button class="dz-button" type="submit">Send code</button>
        <button class="text-link" type="button" data-back>Back</button>
      </form></section>`);
    main.querySelector('[data-back]').onclick = chooseRole;
    main.querySelector('form').onsubmit = safe(async event => {
      const mobile = new FormData(event.target).get('mobile');
      const result = await post('/api/otp', { school: school.slug, mobile });
      codeStep(mobile, result.demoCode);
    });
  }

  function codeStep(mobile, demoCode) {
    show(`<section class="dz-panel" aria-labelledby="code-title">
      <h1 id="code-title" tabindex="-1">Enter your code</h1>
      <p class="dz-sub">Sent to ${escape(mobile)}.</p>
      ${demoCode ? `<p class="dz-note"><span>Demo code</span> <strong>${escape(demoCode)}</strong></p>` : ''}
      <form class="dz-form">
        <label class="dz-field"><span>Verification code</span><input name="code" inputmode="numeric" maxlength="6" required autocomplete="one-time-code"></label>
        <p class="status" data-status role="status"></p>
        <button class="dz-button" type="submit">Verify</button>
        <button class="text-link" type="button" data-back>Use a different number</button>
      </form></section>`);
    main.querySelector('[data-back]').onclick = mobileStep;
    main.querySelector('form').onsubmit = safe(async event => {
      await post('/api/verify', { code: new FormData(event.target).get('code') });
      if (role === 'student') {
        // Returning students go straight in.
        try {
          const result = await post('/api/discover/login', { school: school.slug, role: 'student', card: store.get('card') || undefined });
          if (result.returning) return enter();
        } catch {}
        studentDetails();
      } else {
        try {
          await post('/api/discover/login', { school: school.slug, role: 'parent', name: store.get('parent-name') || '' });
          return parentDetails(true);
        } catch {}
        parentDetails(false);
      }
    });
  }

  const classOptions = [8, 9, 10, 11, 12].map(g => `<option value="${g}">Class ${g}</option>`).join('');
  const boardOptions = Object.entries(boards).map(([key, b]) => `<option value="${key}">${escape(b.name)}</option>`).join('');
  const consent = `<label class="dz-check"><input type="checkbox" name="consent" required><span>I agree that Higher Path saves these details to guide me and that a Higher Path career counsellor may call or WhatsApp us. A parent or guardian knows I’m using this.</span></label>`;

  function studentDetails() {
    show(`<section class="dz-panel" aria-labelledby="details-title">
      <h1 id="details-title" tabindex="-1">Tell Orbi about you</h1>
      <form class="dz-form">
        <label class="dz-field"><span>Your name</span><input name="name" required maxlength="100" autocomplete="name"></label>
        <div class="dz-pair"><label class="dz-field"><span>Class</span><select name="grade" required><option value="">Choose</option>${classOptions}</select></label>
        <label class="dz-field"><span>City</span><input name="city" maxlength="100" autocomplete="address-level2"></label></div>
        <label class="dz-field"><span>Board</span><select name="board">${boardOptions}</select></label>
        <label class="dz-field"><span>Class code from school (optional)</span><input name="joinCode" maxlength="6" autocapitalize="characters" placeholder="e.g. GRN10A"></label>
        <label class="dz-field"><span>Parent’s mobile (optional)</span><input name="parentMobile" inputmode="numeric" maxlength="10" pattern="[6-9][0-9]{9}"></label>
        ${consent}
        <p class="status" data-status role="status"></p>
        <button class="dz-button" type="submit">Let’s go</button>
      </form></section>`);
    main.querySelector('form').onsubmit = safe(async event => {
      const data = Object.fromEntries(new FormData(event.target));
      await post('/api/discover/login', { school: school.slug, role: 'student', ...data, grade: Number(data.grade), consent: !!data.consent, card: store.get('card') || undefined });
      enter();
    });
  }

  function parentDetails(linked) {
    if (linked) return enter();
    show(`<section class="dz-panel" aria-labelledby="parent-title">
      <h1 id="parent-title" tabindex="-1">About you and your child</h1>
      <p class="dz-sub">If your child already uses Higher Path, ask them to add your number under Me. Otherwise, start here.</p>
      <form class="dz-form">
        <label class="dz-field"><span>Your name</span><input name="name" required maxlength="100" autocomplete="name"></label>
        <label class="dz-field"><span>Child’s name</span><input name="childName" required maxlength="100"></label>
        <div class="dz-pair"><label class="dz-field"><span>Child’s class</span><select name="grade" required><option value="">Choose</option>${classOptions}</select></label>
        <label class="dz-field"><span>City</span><input name="city" maxlength="100"></label></div>
        <label class="dz-field"><span>Board</span><select name="board">${boardOptions}</select></label>
        ${consent.replace('I’m using this', 'my child is using this')}
        <p class="status" data-status role="status"></p>
        <button class="dz-button" type="submit">Continue</button>
      </form></section>`);
    main.querySelector('form').onsubmit = safe(async event => {
      const data = Object.fromEntries(new FormData(event.target));
      store.set('parent-name', data.name);
      await post('/api/discover/login', { school: school.slug, role: 'parent', name: data.name, consent: !!data.consent,
        child: { name: data.childName, grade: Number(data.grade), city: data.city, board: data.board } });
      enter();
    });
  }

  async function enter() {
    me = await api('/api/discover/me');
    if (me.role === 'student' && !me.student.card) return reading();
    tab = 'home';
    app();
  }

  // ---------- Orbi's reading ----------
  function reading(index = 0, answers = [], forChild = null) {
    if (index >= swipes.length) {
      const card = futureCard(answers);
      if (!forChild) store.set('card', card);
      const save = me.role === 'student' || forChild ? post('/api/discover/card', { card, studentId: forChild || undefined }) : Promise.resolve();
      return save.then(async () => {
        if (me.role) me = await api('/api/discover/me');
        reveal(card);
      }).catch(error => status(error.message, true));
    }
    const item = swipes[index];
    const next = value => reading(index + 1, [...answers, value], forChild);
    const body = item.type === 'multi'
      ? `<fieldset class="multi hobby-pick">${hobbies.map(([id, name]) => `<label><input type="checkbox" value="${id}"><span>${escape(name)}</span></label>`).join('')}</fieldset>
        <button class="dz-button" type="button" data-hobbies>Next</button>`
      : `<div class="swipe-options">${item.options.map(([label, letter]) => `<button class="swipe-card" type="button" data-letter="${letter}">${escape(label)}</button>`).join('')}
        <button class="swipe-card quiet" type="button" data-none>None of these, really</button></div>`;
    show(`<section class="dz-panel reading" aria-labelledby="swipe-title">
      ${orbi('thinking', 100)}
      <p class="dz-kicker">Question ${index + 1} of ${swipes.length}</p>
      <h1 id="swipe-title" tabindex="-1">${escape(item.q)}</h1>
      ${index === 0 ? '<p class="dz-sub">No right answers. Orbi just wants to know what you enjoy.</p>' : ''}
      ${body}
      <p class="status" data-status role="status"></p>
    </section>`);
    for (const button of main.querySelectorAll('[data-letter]')) button.onclick = () => next(button.dataset.letter);
    const none = main.querySelector('[data-none]');
    if (none) none.onclick = () => next(null);
    const done = main.querySelector('[data-hobbies]');
    if (done) done.onclick = () => {
      const picked = [...main.querySelectorAll('.hobby-pick input:checked')].map(i => i.value);
      if (picked.length > item.max) return status(`Pick up to ${item.max}.`, true);
      next(picked);
    };
  }

  function cardHtml(card) {
    const [a, b] = card.code;
    const open = card.title === 'The Open Explorer';
    return `<div class="future-card" data-future-card>
      <p class="dz-kicker">Orbi’s Future Card · your vibe right now</p>
      <h2>${escape(card.title)}</h2>
      ${open ? '<p>You enjoy lots of different things, which is a real strength. Try a few quests and Orbi will learn more.</p>'
        : `<p>Right now you seem drawn to this: ${escape(letters[a].blurb)}</p><p class="muted">And a bit of this: ${escape(letters[b].blurb)}</p>`}
      ${card.hobbies?.length ? `<p class="dz-kicker">Your hobbies</p><ul class="chips">${card.hobbies.map(id => `<li>${escape(hobbyName[id] || id)}</li>`).join('')}</ul>` : ''}
      <p class="dz-kicker">Careers to peek at</p>
      <ul class="chips">${card.careers.map(id => `<li>${escape(careerById[id]?.name || id)}</li>`).join('')}</ul>
      <p class="tiny">A starting point, not a label. One hobby or one museum trip doesn’t decide your stream. Interests grow and change, so test them with quests and talk them through.</p>
    </div>`;
  }

  function reveal(card) {
    show(`<section class="dz-panel" aria-labelledby="reveal-title">
      <div class="reveal-burst">${orbi('wink', 120)}</div>
      <h1 id="reveal-title" tabindex="-1">The orbit has spoken.</h1>
      ${cardHtml(card)}
      <div class="dz-actions"><button class="dz-button" data-go type="button">Open my quests</button>
      <button class="dz-button ghost" data-share type="button">Save as image</button></div>
    </section>`);
    setTimeout(() => cheer(main.querySelector('.reveal-burst')), 600);
    const go = main.querySelector('[data-go]');
    if (me.role === 'parent') go.textContent = text('Back to my family');
    go.onclick = () => { tab = 'home'; app(); };
    main.querySelector('[data-share]').onclick = () => shareImage(card);
  }

  // A story-sized image of the Future Card, drawn on the device. No marks or contact details.
  function shareImage(card) {
    const canvas = document.createElement('canvas');
    canvas.width = 1080; canvas.height = 1920;
    const g = canvas.getContext('2d');
    const bg = g.createLinearGradient(0, 0, 0, 1920);
    bg.addColorStop(0, '#62d8c8'); bg.addColorStop(0.5, '#209e92'); bg.addColorStop(1, '#0b726b');
    g.fillStyle = bg; g.fillRect(0, 0, 1080, 1920);
    for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(255,255,255,${(i % 7) / 10 + 0.1})`; g.fillRect((i * 389) % 1080, (i * 577) % 1920, 3, 3); }
    g.fillStyle = '#e4fff8'; g.font = '700 54px sans-serif'; g.textAlign = 'center';
    g.fillText(text('Orbi’s Future Card'), 540, 520);
    g.fillStyle = '#ffffff'; g.font = '800 96px sans-serif';
    g.fillText(card.title, 540, 700);
    g.font = '500 52px sans-serif'; g.fillStyle = '#e4fff8';
    card.careers.forEach((id, i) => g.fillText(careerById[id]?.name || id, 540, 900 + i * 90));
    g.fillStyle = '#ffffff'; g.font = '700 44px sans-serif';
    g.fillText(school.slug === 'direct' ? 'Higher Path' : `Higher Path · ${school.name}`, 540, 1600);
    // Phones (iOS and Android) open the share sheet, so it can go straight to Instagram or WhatsApp. Desktops download it.
    canvas.toBlob(async blob => {
      const file = new File([blob], 'my-future-card.png', { type: 'image/png' });
      if (navigator.canShare?.({ files: [file] })) {
        try { await navigator.share({ files: [file], title: card.title }); return; } catch (error) { if (error.name === 'AbortError') return; }
      }
      const link = document.createElement('a');
      link.download = 'my-future-card.png';
      link.href = URL.createObjectURL(blob);
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 5000);
    }, 'image/png');
  }

  // ---------- The app ----------
  function app() {
    if (me.role === 'parent') return parentApp();
    if (me.role !== 'student') return chooseRole();
    const s = me.student;
    const tabs = [['home', 'Home'], ['quests', 'Quests'], ['careers', 'Careers'], ['marks', 'Marks'], ['me', 'Me']];
    const body = { home, quests: questList, careers: careerList, marks: marksTool, me: profile }[tab]();
    show(`<section class="dz-app">${body}</section>
      <nav class="tabbar" aria-label="App sections">${tabs.map(([key, label]) => `<button type="button" data-tab="${key}" aria-current="${tab === key ? 'page' : 'false'}">${label}</button>`).join('')}</nav>
      <div data-sheet></div>`);
    for (const button of main.querySelectorAll('[data-tab]')) button.onclick = () => { tab = button.dataset.tab; app(); };
    wire[tab]?.(s);
    main.querySelectorAll('[data-counsel]').forEach(b => { b.onclick = () => counselSheet(); });
  }

  const xp = s => s.quests.reduce((sum, q) => sum + q.xp, 0);
  function weekStreak(s) {
    const weeks = new Set(s.quests.map(q => Math.floor(Date.parse(q.completedAt) / 6048e5)));
    let streak = 0;
    for (let w = Math.floor(Date.now() / 6048e5); weeks.has(w); w--) streak++;
    return streak;
  }

  function counselCta() {
    return `<div class="dz-card cta"><div><strong>Talk to a career counsellor</strong>
      <p>One-to-one with a Higher Path counsellor. Bring your Future Card, marks and questions.</p></div>
      <button class="dz-button" type="button" data-counsel>Book a free call</button></div>`;
  }

  function home() {
    const s = me.student;
    const list = questsFor(s.grade);
    const done = new Set(s.quests.map(q => q.key));
    const season = currentSeason();
    const next = list.find(q => q.season === season && !done.has(q.key)) || list.find(q => !done.has(q.key));
    const seasonInfo = seasons.find(x => x.key === season);
    const inSeason = list.filter(q => q.season === season);
    const seasonDone = inSeason.filter(q => done.has(q.key)).length;
    return `<div class="greeting">${orbi('happy', 84)}<div><p class="dz-kicker">Hey ${escape(s.name.split(' ')[0])}</p>
      <h1 tabindex="-1">${next ? 'Your next quest is ready.' : 'You finished every quest. Legend.'}</h1></div></div>
      <div class="stat-row"><div><strong>${xp(s)}</strong><span>XP</span></div><div><strong>${weekStreak(s)}</strong><span>week streak</span></div><div><strong>${done.size}/${list.length}</strong><span>quests</span></div></div>
      ${s.card ? cardHtml(s.card) : ''}
      <div class="dz-card"><p class="dz-kicker">Season: ${escape(seasonInfo.name)}</p><p>${escape(seasonInfo.blurb)}</p>
        <div class="bar" role="img" aria-label="${seasonDone} of ${inSeason.length} quests done"><span style="width:${inSeason.length ? seasonDone / inSeason.length * 100 : 0}%"></span></div>
        ${next ? `<button class="dz-button" type="button" data-quest="${next.key}">${escape(next.title)} · ${next.minutes} min</button>` : ''}</div>
      ${counselCta()}
      <div class="dz-card"><strong>Thinking of studying abroad?</strong><p>Costs, eligibility and countries, and a free profile evaluation.</p>${siteLinks()}</div>
      <button class="text-link" type="button" data-redo>Get a new reading from Orbi</button>`;
  }

  function questList() {
    const s = me.student;
    const done = new Set(s.quests.map(q => q.key));
    const list = questsFor(s.grade);
    const now = currentSeason();
    return `<h1 tabindex="-1">Class ${s.grade} quests</h1>
      ${seasons.map(season => `<div class="season ${season.key === now ? 'now' : ''}"><h2>${escape(season.name)} <small>${escape(season.months)}</small></h2>
        <ul class="quest-list">${list.filter(q => q.season === season.key).map(q => `<li><button type="button" data-quest="${q.key}" class="${done.has(q.key) ? 'done' : ''}">
          <span class="quest-type">${escape(q.type)}</span><strong>${escape(q.title)}</strong><span>${q.minutes} min${done.has(q.key) ? ' · Done' : ''}</span></button></li>`).join('')}</ul></div>`).join('')}`;
  }

  function careerList() {
    const s = me.student;
    const filter = store.get('career-filter') || 'all';
    const top = s.card?.code || '';
    const list = careers.filter(c => filter === 'saved' ? s.saved.includes(c.id) : filter === 'future' ? c.future : filter === 'me' ? top && c.letters.includes(top[0]) : true);
    return `<h1 tabindex="-1">Career cards</h1>
      <div class="filters" role="group" aria-label="Filter careers">${[['all', 'All'], ['me', 'Fits me'], ['future', 'Future-ready'], ['saved', 'Saved']].map(([k, l]) =>
        `<button type="button" data-filter="${k}" aria-pressed="${filter === k}">${l}</button>`).join('')}</div>
      <ul class="career-grid">${list.map(c => careerCard(c, s.saved.includes(c.id))).join('') || '<li class="muted">Nothing here yet.</li>'}</ul>`;
  }
  const careerCard = (c, saved) => `<li class="career"><details><summary><span class="dz-kicker">${escape(c.cluster)}${c.future ? ' · <span>Future-ready</span>' : ''}</span><strong>${escape(c.name)}</strong></summary>
    <p>${escape(c.does)}</p><dl><div><dt>Subjects</dt><dd>${escape(c.subjects)}</dd></div><div><dt>Route</dt><dd>${escape(c.route)}</dd></div>
    <div><dt>Future skills</dt><dd>${futureSkills.slice(0, 3).map(escape).join(', ')}</dd></div></dl></details>
    <button type="button" class="save" data-save="${c.id}" aria-pressed="${saved}">${saved ? 'Saved' : 'Save'}</button></li>`;

  function subjectRow(row = {}, cbse10) {
    return `<div class="subject-row"><input name="name" placeholder="Subject" aria-label="Subject" value="${escape(row.name || '')}" maxlength="40">
      <input name="marks" type="number" min="0" step="any" aria-label="Marks" placeholder="Marks" value="${row.marks ?? ''}">
      <input name="max" type="number" min="1" step="any" aria-label="Out of" placeholder="Out of" value="${row.max ?? 100}">
      ${cbse10 ? `<input name="second" type="number" min="0" step="any" aria-label="Second exam marks (optional)" placeholder="2nd try" value="${row.second ?? ''}">` : ''}
      <label class="core"><input type="checkbox" name="core" ${row.core ? 'checked' : ''}><span>Must count</span></label></div>`;
  }

  function marksTool(student = me.student) {
    const board = store.get('board') || student?.board || 'cbse';
    const grade = student?.grade || 10;
    const cbse10 = board === 'cbse' && grade === 10;
    const defaults = grade >= 11 ? ['English', 'Physics', 'Chemistry', 'Mathematics', 'Computer Science'] : ['English', 'Hindi', 'Mathematics', 'Science', 'Social Science'];
    return `<h1 tabindex="-1">Report Card Calculator</h1>
      <p class="dz-sub">Enter marks once. See your percentage, best five, and how universities abroad might read it.</p>
      <form class="dz-form marks-form">
        <div class="dz-pair"><label class="dz-field"><span>Board</span><select name="board">${Object.entries(boards).map(([k, b]) => `<option value="${k}" ${k === board ? 'selected' : ''}>${escape(b.name)}</option>`).join('')}</select></label>
        <label class="dz-field"><span>Exam</span><input name="exam" value="Half-yearly" maxlength="60"></label></div>
        <div data-rows>${defaults.map((name, i) => subjectRow({ name, core: i === 0 }, cbse10)).join('')}</div>
        <button class="text-link" type="button" data-add-row>Add a subject</button>
        ${cbse10 ? '<p class="tiny">CBSE Class 10 from 2026: if you took the optional May exam, add those marks as “2nd try”. The better score counts.</p>' : ''}
        <p class="status" data-status role="status"></p>
        <button class="dz-button" type="submit">Calculate</button>
      </form><div data-result></div>
      ${student?.marks?.length ? `<h2>History</h2><ul class="history">${student.marks.map(m => `<li><span>${escape(m.exam)}</span><strong>${m.percent}%</strong></li>`).join('')}</ul>` : ''}`;
  }

  function marksResult(r) {
    const fmt = v => v == null ? '–' : `${v}%`;
    return `<div class="dz-card result"><div class="stat-row">
        <div><strong>${fmt(r.percent)}</strong><span>Overall</span></div><div><strong>${fmt(r.best5)}</strong><span>Best five</span></div>
        <div><strong>${r.us ? `${r.us.low}–${r.us.high}` : '–'}</strong><span>US GPA (4.0)</span></div></div>
      <table class="dz-table"><thead><tr><th>Subject</th><th>%</th>${r.subjects.some(s => s.grade) ? '<th>CBSE grade</th>' : ''}<th>US letter</th></tr></thead>
      <tbody>${r.subjects.map(s => `<tr><td>${escape(s.name)}${s.improved ? ' <small>2nd try</small>' : ''}</td><td>${s.percent}</td>${s.grade ? `<td>${s.grade}</td>` : ''}<td>${s.us}</td></tr>`).join('')}</tbody></table>
      <dl class="readings">
        ${r.pcm != null ? `<div><dt>PCM average</dt><dd>${r.pcm}%</dd></div>` : ''}${r.pcb != null ? `<div><dt>PCB average</dt><dd>${r.pcb}%</dd></div>` : ''}
        <div><dt>Germany (1.0 best, 4.0 pass)</dt><dd>${r.germany ?? 'Below pass mark'}</dd></div>
        <div><dt>Passed every subject</dt><dd>${r.passedAll ? 'Yes' : 'Not yet'} <small>(pass mark ${r.pass}%)</small></dd></div>
      </dl>
      <p>Strongest: <strong>${escape(r.strongest)}</strong>. Give 20 extra minutes a week to <strong>${escape(r.weakest)}</strong>.</p>
      <form class="dz-form req" data-req><p class="dz-kicker">Check a university requirement</p>
        <div class="dz-pair"><label class="dz-field"><span>Required %</span><input name="required" type="number" min="1" max="100" value="80"></label>
        <label class="dz-field"><span>Best how many subjects</span><input name="count" type="number" min="1" max="8" value="4"></label></div>
        <button class="dz-button ghost" type="submit">Check</button><p data-req-out></p></form>
      <p class="tiny">Estimates only. ${r.board === 'CBSE' ? 'CBSE does not declare an overall percentage; colleges decide which five subjects count. ' : ''}WES and each university convert grades their own way.</p></div>`;
  }

  function profile() {
    const s = me.student;
    const traitsQuest = s.quests.find(q => q.key === 'spark-personality');
    const due = milestoneFor(s.grade);
    const stone = s.milestones.find(m => m.key === due);
    return `<h1 tabindex="-1">${escape(s.name)}</h1>
      <p class="dz-sub">Class ${s.grade}${s.section ? ` · ${escape(s.section)}` : ''} · ${escape(s.school)}</p>
      ${traitsQuest ? `<div class="dz-card"><p class="dz-kicker">Personality snapshot</p>${traitBars(traitProfile(traitsQuest.answers?.[0]))}
        <p class="tiny">A self-reflection, not a diagnosis. Talk it through with a counsellor.</p></div>` : ''}
      ${due ? `<div class="dz-card"><p class="dz-kicker">Milestone</p><strong>${escape(milestones[due].title)}</strong>
        <p>${stone?.counsellorAt ? 'Signed off by your counsellor.' : stone?.choice ? 'Waiting for your counsellor’s sign-off.' : 'Finish the milestone quests to unlock it.'}
        ${milestones[due].parent ? (stone?.parentAt ? ' Your parent signed it.' : ' Your parent signs it too.') : ''}</p>
        ${stone?.counsellorAt ? '<button class="dz-button ghost" type="button" data-certificate>Print certificate</button>' : ''}</div>` : ''}
      <form class="dz-form dz-card" data-family><p class="dz-kicker">Family</p>
        <label class="dz-field"><span>Parent’s mobile</span><input name="parentMobile" inputmode="numeric" maxlength="10" pattern="[6-9][0-9]{9}" value="${escape(s.parentMobile || '')}"></label>
        <p class="tiny">Your parent signs in with this number to see your Future Card, careers, marks and milestones. They don’t see your written answers.</p>
        <p class="status" data-status role="status"></p><button class="dz-button ghost" type="submit">Save</button></form>
      ${counselCta()}
      <button class="text-link" type="button" data-logout>Sign out</button>`;
  }

  const traitBars = list => `<ul class="traits">${list.map(t => `<li><span>${escape(t.name)}</span><span class="bar"><span style="width:${t.score}%"></span></span><small>${escape(t.text)}</small></li>`).join('')}</ul>`;

  const wire = {
    home() {
      main.querySelectorAll('[data-quest]').forEach(b => { b.onclick = () => runQuest(b.dataset.quest); });
      main.querySelector('[data-redo]').onclick = () => reading();
    },
    quests() { main.querySelectorAll('[data-quest]').forEach(b => { b.onclick = () => runQuest(b.dataset.quest); }); },
    careers() {
      main.querySelectorAll('[data-filter]').forEach(b => { b.onclick = () => { store.set('career-filter', b.dataset.filter); app(); }; });
      main.querySelectorAll('[data-save]').forEach(b => {
        b.onclick = safe(async () => {
          const saved = b.getAttribute('aria-pressed') !== 'true';
          await post('/api/discover/career', { id: b.dataset.save, saved });
          me = await api('/api/discover/me');
          app();
        });
      });
    },
    marks(student = me.student, saveRemote = true) {
      const form = main.querySelector('.marks-form');
      const rows = form.querySelector('[data-rows]');
      const cbse10 = () => form.elements.board.value === 'cbse' && (student?.grade || 10) === 10;
      form.querySelector('[data-add-row]').onclick = () => { rows.insertAdjacentHTML('beforeend', subjectRow({}, cbse10())); applyLanguage(rows); };
      form.elements.board.onchange = () => { store.set('board', form.elements.board.value); if (me.role === 'student') app(); else parentApp('marks'); };
      form.onsubmit = safe(async () => {
        const subjects = [...rows.querySelectorAll('.subject-row')].map(row => ({
          name: row.querySelector('[name=name]').value, marks: row.querySelector('[name=marks]').value, max: row.querySelector('[name=max]').value,
          second: row.querySelector('[name=second]')?.value ?? '', core: row.querySelector('[name=core]').checked
        })).filter(row => row.name && row.marks !== '');
        const r = report(form.elements.board.value, subjects);
        if (!r) return status('Add at least one subject with marks.', true);
        status('');
        const out = main.querySelector('[data-result]');
        out.innerHTML = marksResult(r);
        applyLanguage(out);
        out.querySelector('[data-req]').onsubmit = event => {
          event.preventDefault();
          const required = Number(event.target.elements.required.value);
          const count = Number(event.target.elements.count.value);
          const best = [...r.subjects].sort((a, b) => b.percent - a.percent);
          const core = best.filter(x => x.core);
          const chosen = [...core, ...best.filter(x => !x.core)].slice(0, Math.max(count, core.length));
          const pct = Math.round(chosen.reduce((a, x) => a + x.marks, 0) / chosen.reduce((a, x) => a + x.max, 0) * 1000) / 10;
          const line = event.target.querySelector('[data-req-out]');
          line.textContent = pct >= required ? `${text('You meet it')}: ${pct}%` : `${text('Short by')} ${Math.round((required - pct) * 10) / 10}% (${pct}%)`;
        };
        if (saveRemote && me.role === 'student') {
          await post('/api/discover/marks', { exam: form.elements.exam.value, board: form.elements.board.value, subjects });
          me = await api('/api/discover/me');
        }
      });
    },
    me(s) {
      const family = main.querySelector('[data-family]');
      family.onsubmit = safe(async () => {
        await post('/api/discover/profile', { parentMobile: family.elements.parentMobile.value || null });
        status('Saved. Your parent can now sign in with this number.');
      });
      main.querySelector('[data-logout]').onclick = safe(async () => { await post('/api/discover/logout', {}); me = { role: null }; chooseRole(); });
      const cert = main.querySelector('[data-certificate]');
      if (cert) cert.onclick = () => certificate(s);
    }
  };

  function certificate(s) {
    const due = milestoneFor(s.grade);
    const win = window.open('', '_blank');
    if (!win) return;
    win.document.write(`<!doctype html><title>Certificate</title><body style="font-family:sans-serif;text-align:center;padding:60px;border:12px double #5b21b6">
      <h1 style="color:#5b21b6">Certificate of Achievement</h1><p>Higher Path Career Discovery Programme</p>
      <h2>${escape(s.name)}</h2><p>Class ${s.grade} · ${escape(s.school)}</p><h3>${escape(milestones[due].title)}</h3>
      <p>${new Date().toLocaleDateString('en-IN', { dateStyle: 'long' })}</p><script>print()<\/script></body>`);
    win.document.close();
  }

  // ---------- Quests ----------
  function runQuest(key, stepIndex = 0, answers = []) {
    const s = me.student;
    const quest = questsFor(s.grade).find(q => q.key === key);
    if (!quest) return app();
    if (stepIndex >= quest.steps.length) {
      return post('/api/discover/quest', { key, answers }).then(async result => {
        me = await api('/api/discover/me');
        show(`<section class="dz-panel"><div class="reveal-burst">${orbi('wink', 110)}</div><h1 tabindex="-1">Quest complete</h1>
          <p class="dz-sub">+${result.xp} XP. Orbi is impressed.</p>
          ${key === 'spark-personality' ? `<div class="dz-card">${traitBars(traitProfile(answers[0]))}</div>` : ''}
          <button class="dz-button" type="button" data-back>Back to quests</button></section>`);
        setTimeout(() => cheer(main.querySelector('.reveal-burst')), 600);
        main.querySelector('[data-back]').onclick = () => { tab = 'quests'; app(); };
      }).catch(error => status(error.message, true));
    }
    const step = quest.steps[stepIndex];
    let input = '';
    if (step.type === 'choice') input = `<div class="swipe-options">${step.options.map((o, i) => `<button class="swipe-card" type="button" data-pick="${i}">${escape(o)}</button>`).join('')}</div>`;
    if (step.type === 'multi') input = `<fieldset class="multi">${step.options.map(o => `<label><input type="checkbox" value="${escape(o)}"><span>${escape(o)}</span></label>`).join('')}</fieldset><button class="dz-button" data-next type="button">Next</button>`;
    if (step.type === 'text') input = `<label class="dz-field"><span>Your answer</span><textarea rows="4" maxlength="600" data-text></textarea></label><button class="dz-button" data-next type="button">Next</button>`;
    if (step.type === 'rate') input = `<div class="rate"><span>${escape(step.low)}</span>${[1, 2, 3, 4, 5].map(n => `<button type="button" data-rate="${n}">${n}</button>`).join('')}<span>${escape(step.high)}</span></div>`;
    if (step.type === 'traits') input = `<ol class="trait-items">${traitItems.map(([line], i) => `<li><p>${escape(line)}</p><div class="rate" role="radiogroup">${[1, 2, 3, 4, 5].map(n =>
      `<label><input type="radio" name="t${i}" value="${n}"><span>${n}</span></label>`).join('')}</div></li>`).join('')}</ol><button class="dz-button" data-next type="button">See my snapshot</button>`;
    if (step.type === 'careers') {
      const top = s.card?.code || '';
      const list = [...careers].sort((a, b) => (b.letters.includes(top[0]) ? 1 : 0) - (a.letters.includes(top[0]) ? 1 : 0));
      input = `<fieldset class="multi careers-pick">${list.map(c => `<label><input type="checkbox" value="${c.id}" ${s.saved.includes(c.id) ? 'checked' : ''}><span><strong>${escape(c.name)}</strong> <small>${escape(c.does)}</small></span></label>`).join('')}</fieldset>
        <button class="dz-button" data-next type="button">Save careers</button>`;
    }
    if (step.type === 'stream') {
      const scores = s.card?.scores || {};
      const latest = s.marks[0]?.subjects || [];
      const pick = re => { const m = latest.find(x => re.test(x.name)); return m ? Math.round(m.marks / m.max * 100) : null; };
      const fit = streamFit(scores, { maths: pick(/math/i), science: pick(/sci/i), social: pick(/social/i), english: pick(/english/i) });
      input = `<ol class="stream-fit">${fit.map(f => `<li><button type="button" class="swipe-card" data-stream="${f.key}"><strong>${escape(f.name)}</strong>
        <small>${f.reasons.length ? f.reasons.map(escape).join(', ') : 'Fits some of your interests so far'}</small></button></li>`).join('')}</ol>
        <p class="tiny">Every stream is still open to you. This list mixes your marks and what you enjoy; talk it through with your parents and a counsellor before deciding.</p>
        ${latest.length ? '' : '<p class="tiny">Add your marks in the Marks tab to make this sharper.</p>'}`;
    }
    if (step.type === 'marks') input = `<p>Open the Marks tab, calculate, then come back.</p><button class="dz-button" data-marks type="button">I’ve added my marks</button>`;
    show(`<section class="dz-panel quest" aria-labelledby="step-title">
      <p class="dz-kicker">${escape(quest.title)} · Step ${stepIndex + 1} of ${quest.steps.length}</p>
      <h1 id="step-title" tabindex="-1">${escape(step.prompt)}</h1>${input}
      <p class="status" data-status role="status"></p>
      <button class="text-link" type="button" data-exit>Save for later</button></section>`);
    const next = value => runQuest(key, stepIndex + 1, [...answers, value]);
    main.querySelector('[data-exit]').onclick = () => app();
    main.querySelectorAll('[data-pick]').forEach(b => { b.onclick = () => next(step.options[Number(b.dataset.pick)]); });
    main.querySelectorAll('[data-rate]').forEach(b => { b.onclick = () => next(Number(b.dataset.rate)); });
    main.querySelectorAll('[data-stream]').forEach(b => { b.onclick = () => next(b.dataset.stream); });
    const marksDone = main.querySelector('[data-marks]');
    if (marksDone) marksDone.onclick = () => next(me.student.marks[0] ? `${me.student.marks[0].percent}%` : 'Not added');
    const go = main.querySelector('[data-next]');
    if (go) go.onclick = () => {
      if (step.type === 'text') {
        const value = main.querySelector('[data-text]').value.trim();
        return value ? next(value) : status('Write a line or two first.', true);
      }
      if (step.type === 'traits') {
        const values = traitItems.map((_, i) => Number(main.querySelector(`[name=t${i}]:checked`)?.value || 0));
        return values.every(Boolean) ? next(values) : status('Rate every line first.', true);
      }
      const values = [...main.querySelectorAll('.multi input:checked')].map(i => i.value);
      if (!values.length) return status('Pick at least one.', true);
      if (step.max && values.length > step.max) return status(`Pick up to ${step.max}.`, true);
      next(values);
    };
  }

  // ---------- Booking a counsellor (the lead) ----------
  function counselSheet(studentId) {
    const sheet = main.querySelector('[data-sheet]') || main;
    sheet.innerHTML = `<div class="sheet" role="dialog" aria-modal="true" aria-labelledby="sheet-title"><form class="dz-form">
      <h2 id="sheet-title">Book a free call with a counsellor</h2>
      <p class="dz-sub">A Higher Path career counsellor will call or WhatsApp you to fix a time.</p>
      <label class="dz-field"><span>What would you like to talk about?</span><select name="topic" required>${topics.map(t => `<option>${escape(t)}</option>`).join('')}</select></label>
      <label class="dz-field"><span>Best time to call (optional)</span><input name="preferred" maxlength="100" placeholder="e.g. weekdays after 6 pm"></label>
      <p class="status" data-status role="status"></p>
      <div class="dz-actions"><button class="dz-button" type="submit">Request my call</button><button class="dz-button ghost" type="button" data-close>Not now</button></div>
    </form></div>`;
    applyLanguage(sheet);
    sheet.querySelector('select').focus();
    sheet.querySelector('[data-close]').onclick = () => { sheet.innerHTML = ''; };
    sheet.querySelector('form').onsubmit = safe(async event => {
      const data = Object.fromEntries(new FormData(event.target));
      await post('/api/discover/counsel', { ...data, studentId });
      sheet.innerHTML = `<div class="sheet" role="dialog" aria-modal="true"><div class="dz-form">${orbi('wink', 90)}<h2>Request sent</h2>
        <p>A counsellor will reach you soon. Keep your Future Card handy.</p><button class="dz-button" type="button" data-close>Done</button></div></div>`;
      applyLanguage(sheet);
      animateOrbis(sheet);
      cheer(sheet);
      sheet.querySelector('[data-close]').onclick = () => { sheet.innerHTML = ''; };
    });
  }

  // ---------- Parent view ----------
  function parentApp(view = 'family') {
    const kids = me.children || [];
    const body = view === 'marks' ? marksTool(kids[0]) : `<div class="greeting">${orbi('happy', 84)}<div><p class="dz-kicker">Welcome${me.parentName ? `, ${escape(me.parentName)}` : ''}</p>
      <h1 tabindex="-1">Your child’s future, in one place.</h1></div></div>
      ${kids.map(k => {
        const done = k.quests.length;
        const total = questsFor(k.grade).length;
        const due = milestoneFor(k.grade);
        const stone = k.milestones.find(m => m.key === due);
        return `<article class="dz-card child"><h2>${escape(k.name)} <small>Class ${k.grade}</small></h2>
          ${k.card ? cardHtml(k.card) : `<p>No Future Card yet. Take Orbi’s 1-minute reading together, or ask them to sign in with their own number.</p>
            <button class="dz-button ghost" type="button" data-read-for="${k.id}">Take the reading together</button>`}
          <p><strong>${done}/${total}</strong> quests done · <strong>${k.saved.length}</strong> careers saved</p>
          ${k.saved.length ? `<ul class="chips">${k.saved.map(id => `<li>${escape(careerById[id]?.name || id)}</li>`).join('')}</ul>` : ''}
          ${k.marks[0] ? `<p>Latest marks: <strong>${escape(k.marks[0].exam)} ${k.marks[0].percent}%</strong></p>` : ''}
          ${due && milestones[due].parent && stone?.choice ? `<div class="dz-card inner"><strong>${escape(milestones[due].title)}</strong>
            ${stone.choice && streams[stone.choice] ? `<p>Chosen: ${escape(streams[stone.choice])}</p>` : ''}
            ${stone.parentAt ? '<p>You signed this plan.</p>' : `<button class="dz-button ghost" type="button" data-sign="${k.id}" data-milestone="${due}">I’ve discussed this and I support it</button>`}</div>` : ''}
          <button class="dz-button" type="button" data-counsel-for="${k.id}">Book a free counsellor call</button>
        </article>`;
      }).join('')}
      <p class="tiny">You see your child’s results and plans, not their written answers.</p>
      <button class="text-link" type="button" data-logout>Sign out</button>`;
    show(`<section class="dz-app">${body}</section>
      <nav class="tabbar" aria-label="App sections"><button type="button" data-view="family" aria-current="${view === 'family' ? 'page' : 'false'}">Family</button>
      <button type="button" data-view="marks" aria-current="${view === 'marks' ? 'page' : 'false'}">Marks</button></nav><div data-sheet></div>`);
    main.querySelectorAll('[data-view]').forEach(b => { b.onclick = () => parentApp(b.dataset.view); });
    if (view === 'marks') return wire.marks(kids[0], false);
    main.querySelectorAll('[data-counsel-for]').forEach(b => { b.onclick = () => counselSheet(b.dataset.counselFor); });
    main.querySelectorAll('[data-read-for]').forEach(b => { b.onclick = () => reading(0, [], b.dataset.readFor); });
    main.querySelectorAll('[data-sign]').forEach(b => {
      b.onclick = safe(async () => {
        await post('/api/discover/parent-sign', { studentId: b.dataset.sign, milestone: b.dataset.milestone });
        me = await api('/api/discover/me');
        parentApp();
      });
    });
    main.querySelector('[data-logout]').onclick = safe(async () => { await post('/api/discover/logout', {}); me = { role: null }; chooseRole(); });
  }

  renderHeader();
  if (me.role) {
    if (me.role === 'student' && !me.student.card) reading(); else app();
  } else if (store.get('intro')) hero();
  else intro();
}
