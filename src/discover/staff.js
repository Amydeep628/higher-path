// Staff portal for schools: principal, class teacher and counsellor views of the Career Discovery Programme.
import { letters, milestones, streams, traitProfile, careers, questsFor, hobbyName } from './content.js';

const careerName = Object.fromEntries(careers.map(c => [c.id, c.name]));
const date = value => new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', timeZone: 'Asia/Kolkata' }).format(new Date(value));

export async function staffPortal(ui) {
  const { main, show, api, post, escape, school } = ui;
  const status = (message, error = false) => {
    const target = main.querySelector('[data-status]');
    if (target) { target.textContent = message; target.classList.toggle('error', error); }
  };
  const guard = fn => async event => {
    event?.preventDefault?.();
    try { await fn(event); } catch (error) { status(error.message, true); }
  };

  async function load() {
    try { render(await api('/api/staff/overview')); } catch { login(); }
  }

  function login() {
    show(`<section class="container login"><div class="form-panel"><h1>School staff sign-in</h1>
      <p class="subtext">Principals sign in with the login <strong>principal</strong> and the school access code. Teachers and counsellors use the login the principal created for them.</p>
      <form><label class="field"><span>School code</span><input name="school" required value="${escape(school?.slug && school.slug !== 'direct' ? school.slug : '')}" autocapitalize="none"></label>
      <label class="field"><span>Staff login</span><input name="login" required autocapitalize="none" placeholder="principal"></label>
      <label class="field"><span>Access code</span><input name="password" type="password" required autocomplete="current-password"></label>
      <p class="status" data-status role="status"></p><div class="form-actions"><button class="button primary" type="submit">Sign in</button></div></form>
      <p class="subtext">Demo: school <strong>greenwood</strong>, logins <strong>principal</strong> / greenwood-demo, <strong>teacher-demo</strong> / teacher-demo-code, <strong>counsellor-demo</strong> / counsellor-demo-code.</p></div></section>`);
    main.querySelector('form').onsubmit = guard(async event => {
      await post('/api/staff/login', Object.fromEntries(new FormData(event.target)));
      await load();
    });
  }

  const bar = (value, max) => `<span class="mini-bar"><span style="width:${max ? Math.round(value / max * 100) : 0}%"></span></span>`;

  function render(data) {
    const sectionName = id => { const s = data.sections.find(x => x.id === id); return s ? `${s.grade}${s.name}` : '–'; };
    const flagged = data.students.filter(s => s.flags?.length);
    const interestMax = Math.max(1, ...Object.values(data.interests));
    show(`<section class="container report staff">
      <div class="report-heading"><div><h1>${data.role === 'principal' ? 'Principal dashboard' : data.role === 'counsellor' ? 'Counsellor dashboard' : 'Class teacher dashboard'}</h1>
        <p class="subtext">${escape(data.name)} · Career Discovery Programme</p></div>
        <div class="share-actions">${data.role !== 'teacher' ? '<a class="button secondary" href="/api/staff/report.csv" download>Download report (CSV)</a>' : ''}
        <button class="button secondary" type="button" data-print>Print for PTM</button></div></div>
      <p class="status" data-status role="status"></p>
      <div class="stats"><div><strong>${data.students.length}</strong><span>Students joined</span></div>
        <div><strong>${data.sections.length ? Math.round(data.sections.reduce((a, s) => a + s.completion, 0) / data.sections.length) : 0}%</strong><span>Average completion</span></div>
        <div><strong>${data.streamReadiness.chosen}/${data.streamReadiness.total}</strong><span>Class 10 stream plans</span></div>
        ${data.role !== 'teacher' ? `<div><strong>${flagged.length}</strong><span>Need attention</span></div>` : ''}</div>

      <h2>Sections</h2>
      <div class="table-wrap"><table class="lead-table"><thead><tr><th>Section</th><th>Students</th><th>Completion</th><th>Class code</th>${data.role === 'principal' ? '<th>Class teacher</th>' : ''}</tr></thead>
      <tbody>${data.sections.map(s => `<tr><td>${s.grade}${escape(s.name)}${s.stream ? ` <small>${escape(streams[s.stream])}</small>` : ''}</td><td>${s.students}</td>
        <td>${bar(s.completion, 100)} ${s.completion}%</td><td><code>${escape(s.joinCode)}</code></td>
        ${data.role === 'principal' ? `<td><select data-assign="${s.id}" aria-label="Class teacher for ${s.grade}${escape(s.name)}"><option value="">None</option>${(data.staff || []).filter(m => m.role === 'teacher').map(m =>
          `<option value="${m.id}" ${m.id === s.teacherId ? 'selected' : ''}>${escape(m.name)}</option>`).join('')}</select></td>` : ''}</tr>`).join('') || '<tr><td colspan="5">No sections yet.</td></tr>'}</tbody></table></div>

      <h2>Interest spread</h2>
      <ul class="interest-bars">${Object.entries(data.interests).map(([key, count]) => `<li><span>${escape(letters[key].name)}</span>${bar(count, interestMax)}<strong>${count}</strong></li>`).join('')}</ul>

      ${data.role !== 'teacher' && flagged.length ? `<h2>Need attention</h2><ul class="flags">${flagged.map(s => `<li><button class="text-button" type="button" data-open="${s.id}">${escape(s.name)}</button>
        <small>Class ${s.grade} · ${escape(sectionName(s.section))}</small> <span>${s.flags.map(escape).join(' · ')}</span></li>`).join('')}</ul>` : ''}

      <h2>Students</h2>
      <div class="table-wrap"><table class="lead-table"><thead><tr><th>Student</th><th>Section</th><th>Status</th><th>Quests</th><th>Top interest</th><th>Milestone</th></tr></thead>
      <tbody>${data.students.map(s => `<tr><td>${data.role === 'teacher' ? escape(s.name) : `<button class="text-button" type="button" data-open="${s.id}">${escape(s.name)}</button>`}</td>
        <td>${escape(sectionName(s.section))}</td><td>${escape(s.status)}</td><td>${s.done}/${s.total}</td><td>${s.interest ? escape(letters[s.interest].name) : '–'}</td>
        <td>${s.milestone ? (s.milestone.counsellor ? 'Signed off' : s.milestone.choice ? 'Waiting for sign-off' : 'Not started') : '–'}</td></tr>`).join('') || '<tr><td colspan="6">Share class codes so students can join.</td></tr>'}</tbody></table></div>
      ${data.role === 'teacher' ? `<h2>Remind your class</h2><p class="subtext">Copy this into your class WhatsApp group.</p>
        <textarea class="reminder" readonly rows="3">Orbi has new quests for you on Higher Path. Open the app and finish this season’s quests by Friday. 10 minutes each!</textarea>` : ''}
      ${data.role === 'principal' ? adminForms(data) : ''}
      <div data-detail></div>
      <p><button class="text-button" type="button" data-logout>Sign out</button></p></section>`);
    main.querySelector('[data-print]').onclick = () => print();
    main.querySelector('[data-logout]').onclick = guard(async () => { await post('/api/staff/logout', {}); login(); });
    main.querySelectorAll('[data-open]').forEach(b => { b.onclick = guard(() => openStudent(b.dataset.open, data.role)); });
    main.querySelectorAll('[data-assign]').forEach(select => {
      select.onchange = guard(async () => { await post('/api/staff/assign', { sectionId: select.dataset.assign, teacherId: select.value || null }); status('Class teacher saved.'); });
    });
    const sectionForm = main.querySelector('[data-add-section]');
    if (sectionForm) sectionForm.onsubmit = guard(async event => {
      const result = await post('/api/staff/section', Object.fromEntries(new FormData(event.target)));
      await load();
      status(`Section added. Class code: ${result.joinCode}`);
    });
    const staffForm = main.querySelector('[data-add-staff]');
    if (staffForm) staffForm.onsubmit = guard(async event => {
      await post('/api/staff/member', Object.fromEntries(new FormData(event.target)));
      await load();
      status('Staff member added. Share their login and access code privately.');
    });
  }

  const adminForms = data => `<div class="admin-grid">
    <form class="form-panel" data-add-section><h2>Add a section</h2>
      <div class="field-pair"><label class="field"><span>Class</span><select name="grade" required>${[8, 9, 10, 11, 12].map(g => `<option>${g}</option>`).join('')}</select></label>
      <label class="field"><span>Section</span><input name="name" required maxlength="12" placeholder="A"></label></div>
      <label class="field"><span>Stream (Classes 11–12)</span><select name="stream"><option value="">None</option>${Object.entries(streams).map(([k, v]) => `<option value="${k}">${escape(v)}</option>`).join('')}</select></label>
      <button class="button primary" type="submit">Add section</button></form>
    <form class="form-panel" data-add-staff><h2>Add a teacher or counsellor</h2>
      <label class="field"><span>Name</span><input name="name" required maxlength="100"></label>
      <div class="field-pair"><label class="field"><span>Role</span><select name="role"><option value="teacher">Class teacher</option><option value="counsellor">Counsellor</option></select></label>
      <label class="field"><span>Login</span><input name="login" required pattern="[a-z0-9-]{3,40}" autocapitalize="none" placeholder="ms-rao"></label></div>
      <label class="field"><span>Access code</span><input name="accessCode" required minlength="8" autocomplete="new-password"></label>
      <button class="button primary" type="submit">Add staff</button></form>
    <div class="form-panel"><h2>Staff</h2><ul>${(data.staff || []).map(m => `<li>${escape(m.name)} <small>${escape(m.role)} · ${escape(m.login)}</small></li>`).join('') || '<li>No staff yet.</li>'}</ul></div></div>`;

  async function openStudent(id, role) {
    const s = await api(`/api/staff/student?id=${encodeURIComponent(id)}`);
    const quests = questsFor(s.grade);
    const traits = s.quests.find(q => q.key === 'spark-personality');
    const due = Object.entries(milestones).find(([, m]) => m.grades.includes(s.grade))?.[0];
    const stone = s.milestones.find(m => m.key === due);
    const target = main.querySelector('[data-detail]');
    target.innerHTML = `<article class="form-panel student-detail" tabindex="-1"><h2>${escape(s.name)} <small>Class ${s.grade}${s.section ? ` · ${escape(s.section)}` : ''}</small></h2>
      ${s.card ? `<p><strong>${escape(s.card.title)}</strong>: ${s.card.careers.map(c => escape(careerName[c] || c)).join(', ')}</p>
        ${s.card.hobbies?.length ? `<p>Hobbies: ${s.card.hobbies.map(h => escape(hobbyName[h] || h)).join(', ')}</p>` : ''}` : '<p>No Future Card yet.</p>'}
      ${traits ? `<h3>Personality snapshot</h3><ul>${traitProfile(traits.answers[0]).map(t => `<li>${escape(t.name)}: ${t.score}/100 <small>${escape(t.text)}</small></li>`).join('')}</ul>` : ''}
      <h3>Saved careers</h3><p>${s.saved.map(c => escape(careerName[c] || c)).join(', ') || '–'}</p>
      <h3>Marks</h3><p>${s.marks.map(m => `${escape(m.exam)} ${m.percent}%`).join(' · ') || '–'}</p>
      <h3>Quest answers</h3><dl class="answers">${s.quests.map(q => {
        const quest = quests.find(x => x.key === q.key);
        return `<div><dt>${escape(quest?.title || q.key)} <small>${date(q.completedAt)}</small></dt><dd>${(q.answers || []).map(a => escape(Array.isArray(a) ? a.join(', ') : a)).join(' · ')}</dd></div>`;
      }).join('') || '<p>No quests yet.</p>'}</dl>
      ${due ? `<h3>${escape(milestones[due].title)}</h3><p>${stone?.choice ? `Choice: ${escape(streams[stone.choice] || stone.choice)}.` : 'Not chosen yet.'}
        ${stone?.counsellorAt ? ' Signed off.' : ''} ${milestones[due].parent ? (stone?.parentAt ? 'Parent signed.' : 'Parent not signed yet.') : ''}</p>
        ${role === 'counsellor' && stone?.choice && !stone.counsellorAt ? `<button class="button primary" type="button" data-signoff="${s.id}" data-milestone="${due}">Sign off milestone</button>` : ''}` : ''}
      ${role === 'counsellor' ? `<h3>Notes</h3><ul>${s.notes.map(n => `<li>${escape(n.note)} <small>${escape(n.author || '')} · ${date(n.created_at)}</small></li>`).join('')}</ul>
        <form data-note><label class="field"><span>Add a private note</span><textarea name="note" rows="3" maxlength="2000" required></textarea></label>
        <button class="button secondary" type="submit">Save note</button></form>` : ''}</article>`;
    target.querySelector('article').focus();
    const sign = target.querySelector('[data-signoff]');
    if (sign) sign.onclick = guard(async () => { await post('/api/staff/signoff', { studentId: s.id, milestone: sign.dataset.milestone }); await openStudent(id, role); status('Milestone signed off.'); });
    const note = target.querySelector('[data-note]');
    if (note) note.onsubmit = guard(async event => { await post('/api/staff/note', { studentId: s.id, note: new FormData(event.target).get('note') }); await openStudent(id, role); });
  }

  await load();
}
