// Internal page for the Higher Path team: add schools, work the lead queue, export CSV.
const statuses = ['new', 'contacted', 'counselling', 'applied', 'closed'];
const requestStatuses = ['new', 'contacted', 'booked', 'paid', 'closed'];
const dateLabel = value => new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Kolkata' }).format(new Date(value));

export async function adminPage(ui) {
  const { show, post, listenForm, button, messages } = ui;
  try {
    await renderAdmin(ui);
  } catch {
    // Not signed in yet.
    show(`<section class="container login"><div class="form-panel"><h1>Higher Path admin</h1>
      <p class="subtext">For the Higher Path counselling team.</p>
      <form><label class="field"><span>Admin password</span><input type="password" name="password" required autocomplete="current-password"></label>
      ${messages}<div class="form-actions">${button('Sign in')}</div></form></div></section>`);
    listenForm(async data => {
      await post('/api/admin/login', { password: data.get('password') });
      await renderAdmin(ui);
    });
  }
}

async function renderAdmin(ui) {
  const { main, show, api, post, status, listenForm, escape, button, messages } = ui;
  const filters = new URLSearchParams(location.search);
  const query = new URLSearchParams({ school: filters.get('school') || '', intent: filters.get('intent') || '' });
  const [{ leads }, { schools }, discover] = await Promise.all([api(`/api/admin/leads?${query}`), api('/api/admin/schools'), api('/api/admin/discover')]);
  const option = (value, label, selected) => `<option value="${escape(value)}"${value === selected ? ' selected' : ''}>${escape(label)}</option>`;
  show(`<section class="container report admin">
    <div class="report-heading"><div><h1>Career discovery leads</h1><p class="subtext">Students and parents from the app, hottest first. Call the counselling requests first.</p></div>
      <a class="button secondary" href="/api/admin/discover.csv" download>Export CSV</a></div>
    <div class="table-wrap"><table class="lead-table">
      <thead><tr><th>Joined</th><th>Warmth</th><th>Student</th><th>Mobile</th><th>Parent</th><th>Progress</th><th>Counselling requests</th></tr></thead>
      <tbody>${discover.leads.map(lead => `<tr>
        <td>${dateLabel(lead.created_at)}</td>
        <td><span class="intent intent-${lead.warmth === 'Hot' ? 'high' : lead.warmth === 'Warm' ? 'medium' : 'low'}">${escape(lead.warmth)}</span></td>
        <td>${escape(lead.name)}<small>Class ${escape(lead.grade)}${lead.city ? ` · ${escape(lead.city)}` : ''} · ${escape(lead.school)}</small></td>
        <td><a href="tel:+91${escape(lead.mobile)}">${escape(lead.mobile)}</a><small><a href="https://wa.me/91${escape(lead.mobile)}" target="_blank" rel="noopener">WhatsApp</a></small></td>
        <td>${lead.parent_mobile ? `${escape(lead.parent_name || 'Parent')}<small><a href="tel:+91${escape(lead.parent_mobile)}">${escape(lead.parent_mobile)}</a></small>` : '–'}</td>
        <td>${escape(lead.card || 'No card yet')}<small>${lead.quests} quests · ${lead.marks} marks entries</small></td>
        <td>${lead.requests.map(r => `<div class="request">${escape(r.topic)} <small>by ${escape(r.by)}${r.preferred ? ` · ${escape(r.preferred)}` : ''}</small>
          <select data-request="${r.id}" aria-label="Status for ${escape(r.topic)}">${requestStatuses.map(value => option(value, value, r.status)).join('')}</select></div>`).join('') || '–'}</td>
      </tr>`).join('') || '<tr><td colspan="7">No students yet. Share your link.</td></tr>'}</tbody>
    </table></div>
    <div class="report-heading"><div><h2>Study abroad lead queue</h2><p class="subtext">High-intent students first. Showing up to 300.</p></div>
      <a class="button secondary" href="/api/admin/leads.csv?${query}" download>Export CSV</a></div>
    <form class="admin-filters" data-filters>
      <label class="field"><span>School</span><select name="school">${option('', 'All schools', query.get('school'))}${schools.map(row => option(row.slug, row.name, query.get('school'))).join('')}</select></label>
      <label class="field"><span>Intent</span><select name="intent">${['', 'High', 'Medium', 'Low'].map(value => option(value, value || 'All', query.get('intent'))).join('')}</select></label>
    </form>
    <div class="table-wrap"><table class="lead-table">
      <thead><tr><th>Received</th><th>Intent</th><th>Student</th><th>Mobile</th><th>School</th><th>Goals</th><th>Next step</th><th>Status</th></tr></thead>
      <tbody>${leads.map(lead => `<tr>
        <td>${dateLabel(lead.created_at)}</td>
        <td><span class="intent intent-${escape(lead.intent.toLowerCase())}">${escape(lead.intent)}</span></td>
        <td>${escape(lead.name)}<small>Class ${escape(lead.grade)} · ${escape(lead.city)}</small></td>
        <td><a href="tel:+91${escape(lead.mobile)}">${escape(lead.mobile)}</a><small><a href="https://wa.me/91${escape(lead.mobile)}" target="_blank" rel="noopener">WhatsApp</a></small></td>
        <td>${escape(lead.school)}</td>
        <td>${escape(lead.destinations.join(', ') || '–')}<small>${escape([lead.course, lead.timeline, lead.budget].filter(Boolean).join(' · '))}</small>
          ${lead.signals?.length ? `<details class="lead-signals"><summary>Tool results (${lead.signals.length})</summary><ul>${lead.signals.map(signal =>
            `<li><strong>${escape(signal.tool)}</strong> ${escape(signal.note)}</li>`).join('')}</ul></details>` : ''}</td>
        <td>${lead.handoff === 'booking' && lead.slot ? `Session ${dateLabel(lead.slot)}` : lead.handoff === 'callback' ? 'Callback requested' : '–'}</td>
        <td><select data-status-for="${escape(lead.id)}" aria-label="Status for ${escape(lead.name)}">${statuses.map(value => option(value, value, lead.status)).join('')}</select></td>
      </tr>`).join('') || '<tr><td colspan="8">No leads yet.</td></tr>'}</tbody>
    </table></div>
    ${messages}
    <h2>Schools</h2>
    <div class="table-wrap"><table class="lead-table"><thead><tr><th>School</th><th>Leads</th><th>High intent</th><th>Student link</th></tr></thead>
      <tbody>${schools.map(row => `<tr><td>${escape(row.name)}<small>Code: ${escape(row.slug)}</small></td><td>${row.leads}</td><td>${row.high}</td>
        <td><a href="${escape(row.link)}">${escape(row.link)}</a></td></tr>`).join('') || '<tr><td colspan="4">Add your first school below.</td></tr>'}</tbody></table></div>
    <div class="form-panel admin-add"><h2>Add a school</h2>
      <p class="subtext">The school code becomes its link (/s/code) and its dashboard sign-in. Share the access code with the school privately.</p>
      <form data-add-school>
        <div class="field-pair"><label class="field"><span>School name</span><input name="name" required maxlength="150"></label>
        <label class="field"><span>School code</span><input name="slug" required pattern="[a-z0-9-]{2,40}" placeholder="e.g. dps-pune" autocapitalize="none"></label></div>
        <div class="field-pair"><label class="field"><span>Dashboard access code</span><input name="accessCode" required minlength="8" autocomplete="new-password"></label>
        <label class="field"><span>Logo address (optional)</span><input name="logo" type="url" placeholder="https://…"></label></div>
        <p class="status" data-add-status role="status"></p>
        <div class="form-actions">${button('Add school')}</div>
      </form></div>
    <p><button class="text-button" type="button" data-logout>Sign out</button></p>
  </section>`);

  main.querySelector('[data-filters]').addEventListener('change', event => {
    const data = new FormData(event.currentTarget);
    const next = new URLSearchParams([...data].filter(([, value]) => value));
    history.replaceState(null, '', `/admin${next.size ? `?${next}` : ''}`);
    renderAdmin(ui).catch(error => status(error.message, true));
  });
  for (const select of main.querySelectorAll('[data-status-for]')) {
    select.addEventListener('change', async () => {
      try {
        await post('/api/admin/lead-status', { id: select.dataset.statusFor, status: select.value });
        status('Status saved.');
      } catch (error) {
        status(error.message, true);
      }
    });
  }
  for (const select of main.querySelectorAll('[data-request]')) {
    select.addEventListener('change', async () => {
      try {
        await post('/api/admin/request-status', { id: select.dataset.request, status: select.value });
        status('Status saved.');
      } catch (error) {
        status(error.message, true);
      }
    });
  }
  const add = main.querySelector('[data-add-school]');
  listenForm(async data => {
    try {
      const result = await post('/api/admin/schools', Object.fromEntries(data));
      await renderAdmin(ui);
      status(`School added. Student link: ${result.link}`, false, main.querySelector('[data-add-status]'));
    } catch (error) {
      status(error.message, true, add.querySelector('[data-add-status]'));
    }
  }, add);
  main.querySelector('[data-logout]').onclick = async () => {
    await post('/api/logout', {});
    location.reload();
  };
}
