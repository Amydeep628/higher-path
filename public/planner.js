import { countries } from './options.js';
import { downloadText, downloadReminder } from './resume.js';
import { text as translate, applyLanguage } from './language.js';

const escape = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
const shortInput = (name, label, value) => `<label class="field"><span>${label}</span><input name="${name}" maxlength="160" value="${escape(value)}"></label>`;
const submit = label => `<button class="button secondary" type="submit">${label}</button>`;
const notice = '<p class="status" role="status"></p>';
const sbiLoan = 'https://sbi.co.in/documents/16012/49183003/MITC-Global%2BEd-Vantage-%2BNov%272024.pdf/5df57fed-7229-40ca-b367-ccfd7d267264?t=1734939448211#page=1';
const prompts = {
  'United States': 'Compare whether your universities ask for essays, references, or admissions tests.',
  'United Kingdom': 'Check subject prerequisites and the application route for your chosen course.',
  Canada: 'Check your programme’s course prerequisites and whether the institution has a separate application deadline.',
  Australia: 'Check the intake dates and course requirements on your chosen provider’s website.',
  Germany: 'Check school-leaving qualification recognition and the programme’s teaching language.',
  Ireland: 'Check whether your university accepts applications directly and which school subjects it expects.'
};

function section(title, hint, body, open = false) {
  return `<details class="planner-section" ${open ? 'open' : ''}>
    <summary><strong>${title}</strong><small>${hint}</small></summary><div class="planner-section-body">${body}</div>
  </details>`;
}

function profileForm(profile, destinations) {
  const destination = profile.destination || destinations[0] || '';
  const options = countries.map(country => `<option value="${escape(country)}" ${country === destination ? 'selected' : ''}>${escape(country)}</option>`).join('');
  return `<form data-profile-form>
    <label class="field"><span>Target destination</span><select name="destination"><option value="">Still exploring</option>${options}</select></label>
    <p class="tool-note" data-profile-prompt></p>
    ${shortInput('university', 'Target university', profile.university)}
    ${shortInput('programme', 'Degree or programme', profile.programme)}
    ${shortInput('intake', 'Preferred intake', profile.intake)}
    ${shortInput('grades', 'Grade or predicted result', profile.grades)}
    ${shortInput('english', 'English test status', profile.english)}
    ${shortInput('admission', 'Application or offer status', profile.admission)}
    ${submit('Save study profile')}${notice}
  </form>`;
}

const gradeRow = () => `<div class="field-pair grade-row">
  <label class="field"><span>Grade points</span><input type="number" name="points" min="0" step="any" inputmode="decimal"></label>
  <label class="field"><span>Credits</span><input type="number" name="credits" min="1" max="1000" placeholder="1" step="1" inputmode="numeric"></label>
</div>`;

function marksheetState(target, filename) {
  target.replaceChildren();
  if (!filename) return;
  const link = document.createElement('a');
  link.href = '/api/planner/marksheet';
  link.textContent = filename;
  const remove = Object.assign(document.createElement('button'), {
    type: 'button', className: 'text-button', textContent: 'Remove sample'
  });
  remove.dataset.removeSample = '';
  target.append(link, ' ', remove);
  applyLanguage(target);
}

function eventOptions(webinars, selection) {
  const registered = new Set(selection);
  const options = webinars.filter(event => Date.parse(event.starts) > Date.now()).map(event => {
    const date = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Kolkata' }).format(new Date(event.starts));
    return `<option value="${escape(event.id)}" ${registered.has(event.id) ? 'disabled' : ''}>${escape(event.title)} · ${escape(date)} IST${registered.has(event.id) ? ' (registered)' : ''}</option>`;
  });
  return `<option value="interest" ${registered.has('interest') ? 'disabled' : ''}>Notify me about future sessions${registered.has('interest') ? ' (requested)' : ''}</option>` + options.join('');
}

export function plannerContent(data) {
  const plan = data.plan;
  const profile = plan.profile || {};
  return `<div class="planner">
    ${section('Build my profile', 'Add a target university, grades, and application details when you have them.',
      profileForm(profile, data.destinations), true)}
    ${section('GPA / CGPA calculator', 'Calculate a credit-weighted average on your school’s grading scale.', `
      <form data-grade-form><label class="field"><span>Grading scale</span><select name="scale">
        <option value="10">10-point scale</option><option value="4">4-point scale</option><option value="5">5-point scale</option>
      </select></label><div data-grade-rows>${gradeRow().repeat(3)}</div>
      <button class="button secondary" data-add-grade type="button">Add a subject</button>
      ${submit('Calculate average')}${notice}
      <p class="tool-note">Enter grade points for each subject. Leave credits blank to weight that subject equally with other unweighted subjects. Use your institution’s conversion rules if a university asks for a different scale.</p>
      </form>`)}
    ${section('Involve a parent', 'Share the school link or save a parent’s contact with permission.', `
      <button class="button secondary" data-share="parent" type="button">Share with a parent</button><p class="status" role="status" data-share-status="parent"></p>
      <form data-parent-form>
        <label class="field"><span>Parent’s mobile number (optional)</span><input name="contact" maxlength="10" inputmode="numeric" value="${escape(plan.parent)}"></label>
        <label class="consent"><input name="allowed" type="checkbox" ${plan.parent ? 'checked' : ''}><span>My parent has agreed to be contacted about study abroad planning.</span></label>
        ${submit('Save parent contact')}${notice}</form>`)}
    ${section('Upload a marksheet', 'Add a sample document for a later profile review.', `
      <p class="tool-note">Use a fictional sample. This local demo accepts one PDF, JPEG, or PNG up to 5 MB.</p>
      <p class="saved-document"></p>
      <form data-marksheet-form><label class="field"><span>Sample marksheet</span>
        <input type="file" name="sample" accept=".pdf,.jpeg,.jpg,.png,application/pdf,image/png,image/jpeg" required></label>
      ${submit('Save sample')}${notice}</form>`)}
    ${section('School letter request', 'Prepare a draft asking your school for a provisional letter.', `
      <form data-letter-form>
        ${shortInput('university', 'University for the letter', profile.university)}
        ${shortInput('programme', 'Programme for the letter', profile.programme)}
        <p class="tool-note">If a template is available for that university, the draft uses it. You can edit the downloaded letter and send it to your school.</p>
        ${submit('Download request draft')}${notice}
      </form>`)}
    ${section('Education loan research', 'Know what to ask a lender and where to check its criteria.', `
      <ul class="planner-list"><li>Collect the course fee schedule and any admission offer.</li>
        <li>Work out how much you still need after confirmed support.</li>
        <li>Ask the lender what it needs from a parent or co-applicant and when repayments begin.</li></ul>
      <a href="${sbiLoan}" target="_blank" rel="noopener noreferrer">Read SBI’s published study-abroad loan criteria</a>`)}
    ${section('Live sessions', 'Register for a listed session or request a future one.', `
      <form data-webinar-form>
        <label class="field"><span>Session</span><select name="event" required><option value="">Choose a session</option>
          ${eventOptions(data.webinars, plan.events || [])}</select></label>
        ${submit('Register interest')}${notice}
      </form>`)}
    ${section('Alumni stories', 'Read how students made their study abroad decisions.', data.stories.length ?
      data.stories.map(story => `<article class="alumni-story"><h3>${escape(story.title)}</h3><p><strong>${escape(story.name)}</strong></p><p>${escape(story.story)}</p></article>`).join('') :
      '<p>No alumni stories have been published yet.</p>')}
    <div class="planner-links">
      <button class="button secondary" data-share="friend" type="button">Invite a friend</button>
      <button class="button secondary" data-planner-reminder type="button">Add calendar reminder</button>
      <p class="status" role="status" data-share-status="friend"></p>
    </div>
  </div>`;
}

export function connectPlanner(root, data, { api, post, studentLink, schoolName }) {
  const forms = root.querySelectorAll('.planner form');
  const [profile, grade, parent, marksheet, letter, webinar] = forms;

  function message(form, info, error = false) {
    const output = form.querySelector('[role="status"]');
    output.textContent = translate(info);
    output.classList.toggle('error', error);
  }

  function submitForm(form, action) {
    form.addEventListener('submit', async event => {
      event.preventDefault();
      const button = event.submitter;
      button.disabled = true;
      message(form, '');
      try {
        await action(new FormData(form));
      } catch (error) {
        message(form, error.message, true);
      } finally {
        button.disabled = false;
      }
    });
  }

  function renderProfilePrompt() {
    profile.querySelector('[data-profile-prompt]').textContent = translate(prompts[profile.elements.destination.value] ||
      'Start with the course page and note its entry requirements and deadlines.');
  }
  renderProfilePrompt();
  profile.elements.destination.addEventListener('change', renderProfilePrompt);
  submitForm(profile, async formData => {
    await post('/api/planner', { section: 'profile', ...Object.fromEntries(formData) });
    message(profile, 'Study profile saved.');
  });
  submitForm(parent, async formData => {
    await post('/api/planner', { section: 'parent', contact: formData.get('contact'), allowed: formData.has('allowed') });
    message(parent, 'Parent contact preferences saved.');
  });

  grade.querySelector('[data-add-grade]').onclick = () => {
    const rows = grade.querySelector('[data-grade-rows]');
    rows.insertAdjacentHTML('beforeend', gradeRow());
    applyLanguage(rows);
    rows.lastElementChild.querySelector('input').focus();
  };
  submitForm(grade, () => {
    const scale = Number(grade.elements.scale.value);
    let total = 0;
    let weight = 0;
    for (const row of grade.querySelectorAll('.grade-row')) {
      const points = row.querySelector('[name=points]').valueAsNumber;
      const credits = row.querySelector('[name=credits]').valueAsNumber;
      if (Number.isNaN(points)) continue;
      if (points > scale) throw new Error('Grade points must fit the selected scale.');
      const count = credits || 1;
      total += points * count;
      weight += count;
    }
    if (!weight) throw new Error('Enter at least one grade.');
    message(grade, `${translate('Weighted average')} ${(total / weight).toFixed(2)} / ${scale}`);
  });

  const savedDocument = root.querySelector('.saved-document');
  marksheetState(savedDocument, data.filename);
  savedDocument.addEventListener('click', async event => {
    const remove = event.target.closest('[data-remove-sample]');
    if (!remove) return;
    remove.disabled = true;
    try {
      await post('/api/planner/marksheet', { action: 'remove' });
      marksheetState(savedDocument);
      message(marksheet, 'Sample removed.');
    } catch (error) {
      message(marksheet, error.message, true);
      remove.disabled = false;
    }
  });
  submitForm(marksheet, async formData => {
    const file = formData.get('sample');
    if (file.size > 5 * 1024 * 1024) throw new Error('Choose a sample smaller than 5 MB.');
    const uploaded = await api('/api/planner/marksheet', {
      method: 'POST', body: file,
      headers: { 'Content-Type': file.type, 'X-File-Name': encodeURIComponent(file.name) }
    });
    marksheetState(savedDocument, uploaded.filename);
    marksheet.reset();
    message(marksheet, 'Sample saved.');
  });

  submitForm(letter, formData => {
    const university = formData.get('university').trim();
    const programme = formData.get('programme').trim();
    if (!university) throw new Error('Enter a university to name in the request.');
    const values = { student: data.student, school: schoolName, university, programme: programme || 'the programme' };
    const template = data.letterTemplates.find(item => item.university.toLowerCase() === university.toLowerCase());
    const draft = template?.body || 'Dear School Office,\n\nI am applying to {{programme}} at {{university}}. Could you let me know whether {{school}} can issue a provisional letter confirming my current enrolment and expected completion date? Please tell me which details or documents you need.\n\nThank you,\n{{student}}\n';
    downloadText('school-letter-request.txt', draft.replace(/\{\{(student|school|university|programme)\}\}/g, (_, key) => values[key]));
    message(letter, 'Your draft is ready to download.');
  });

  submitForm(webinar, async formData => {
    const event = formData.get('event');
    await post('/api/planner', { section: 'webinar', event });
    const option = webinar.elements.event.selectedOptions[0];
    option.disabled = true;
    option.textContent += event === 'interest' ? ' (requested)' : ' (registered)';
    webinar.elements.event.value = '';
    message(webinar, 'Your request was saved.');
  });

  for (const button of root.querySelectorAll('[data-share]')) {
    button.onclick = async () => {
      const kind = button.dataset.share;
      const output = root.querySelector(`[data-share-status="${kind}"]`);
      const url = new URL(studentLink);
      if (kind === 'friend') url.searchParams.set('via', 'friend');
      if (navigator.share) {
        try {
          await navigator.share({ title: 'Higher Path by ReckonIT Edu', url: url.href });
          return;
        } catch (error) {
          if (error.name === 'AbortError') return;
        }
      }
      try {
        await navigator.clipboard.writeText(url.href);
        output.textContent = translate('School link copied.');
      } catch {
        output.textContent = url.href;
      }
    };
  }
  root.querySelector('[data-planner-reminder]').onclick = () => downloadReminder(location.href);
}
