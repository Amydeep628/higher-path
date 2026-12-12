import { countries, courses } from './options.js';
import { evaluationTitles, evaluationTools, connectEvaluations, destinationGuides } from './evaluation.js';
import { applyLanguage } from './language.js';

const studyGuides = {
  ...Object.fromEntries(Object.entries(destinationGuides).map(([country, [source, url]]) => [country, [source, url]])),
  'United States': ['EducationUSA', 'https://educationusa.state.gov/node/2622'],
  'United Kingdom': ['British Council Study UK', 'https://study-uk.britishcouncil.org/moving-uk/cost-studying', 'https://study-uk.britishcouncil.org/scholarships-funding'],
  Canada: ['EduCanada', 'https://www.educanada.ca/programs-programmes/index.aspx?lang=eng', 'https://www.educanada.ca/scholarships-bourses/searchAll-rechercheTous.aspx?lang=eng'],
  Australia: ['Study Australia', 'https://www.studyaustralia.gov.au/en/life-in-australia/living-and-education-costs.html', 'https://www.education.gov.au/international-education/financial-assistance-international-students'],
  Germany: ['DAAD', 'https://www.daad.de/en/studying-in-germany/living-in-germany/finances/'],
  Ireland: ['Study in Europe', 'https://education.ec.europa.eu/study-in-europe/country-profiles/ireland']
};

const fields = [
  ['Engineering & Technology', 'Build or improve how things work', 'Compare computer science, mechanical engineering, and electronics. Check what maths and physics each course expects.'],
  ['Business & Economics', 'Work with numbers or understand organisations', 'Explore economics, finance, and management. Compare the maths content and opportunities for work placements.'],
  ['Health & Medicine', 'Learn how to improve people’s health', 'Explore medicine, biomedical science, and public health. Ask about course entry requirements and check local professional recognition where it matters.'],
  ['Art & Design', 'Make and communicate visual ideas', 'Explore graphic design, product design, and architecture. Look for portfolio requirements and examples of student work.'],
  ['Sciences', 'Investigate how the world works', 'Explore biology, chemistry, physics, and environmental science. Compare lab work and opportunities for research.'],
  ['Humanities', 'Discuss stories, cultures, or social issues', 'Explore literature, history, psychology, and politics. Compare the modules and how courses balance reading, writing, and research.']
];

function choices(label, name, options) {
  return `<label class="field"><span>${label}</span><select name="${name}">
    <option value="">Choose an option</option>
    ${options.map(([value, text]) => `<option value="${value.replaceAll('&', '&amp;')}">${text.replaceAll('&', '&amp;')}</option>`).join('')}
  </select></label>`;
}

const toolInfo = {
  explore: ['Explore', 'Country & course explorer', 'Countries and courses'],
  cost: ['Costs', 'Cost & scholarship planner', 'Budget and scholarships'],
  check: ['Profile', 'Profile readiness check', 'Check your readiness'],
  interest: ['Interests', 'Career interest check', 'Find fields you’ll enjoy']
};

function tool(key, description, controls) {
  const [, title] = toolInfo[key];
  return `<section class="tool" id="tool-${key}" aria-labelledby="tool-title-${key}" hidden>
    <h3 id="tool-title-${key}">${title}</h3>
    <p class="tool-intro">${description}</p>
    <form class="tool-body" data-tool="${key}">${controls}</form>
  </section>`;
}

const result = '<p class="tool-result" role="status"></p>';
const countryOptions = countries.filter(country => country !== 'Other').map(country => [country, country]);
const courseOptions = courses.map(course => [course, course]);
let motionPreference;

const nativeOptions = [
  ['stream', 'Stream Quiz', 'Compare school streams'],
  ['career', 'Career Explorer', 'Find matching careers'],
  ['destination', 'Destination Matcher', 'Find a budget fit']
];

export function guidanceOrbit(progress) {
  const orbitOptions = [
    ...nativeOptions.map(([key, label, hint]) => [`evaluation-${key}`, label, evaluationTitles[key], hint]),
    ...Object.entries(toolInfo).map(([key, info]) => [`tool-${key}`, ...info])
  ];
  return `<section class="tool-orbit" aria-label="Study planning tools">
    <div class="orbit-track">
      ${orbitOptions.map(([id, label, title, description]) => `<button type="button" class="orbit-option"
        aria-haspopup="dialog" aria-controls="guidance-dialog" aria-labelledby="label-${id}" aria-describedby="description-${id}"
        data-tool-panel="${id}">
        <span class="orbit-photo" aria-hidden="true"></span>
        <strong id="label-${id}">${title === label ? title : `<span class="visually-hidden">${title}</span><span aria-hidden="true">${label}</span>`}</strong>
        <small id="description-${id}">${description}</small>
      </button>`).join('')}
      <svg class="orbit-center" viewBox="94 16 132 132" width="132" height="132" fill="none" aria-hidden="true">
        <use href="/compass-art.svg#compass-mark"/>
      </svg>
    </div>
  </section>
  <footer class="orbit-footer" aria-label="Journey controls">
    <div class="container orbit-footer-inner">
      <div class="orbit-progress">${progress}</div>
      <div class="orbit-journey-actions">
        <button class="button secondary" type="button" data-orbit-back>Back</button>
        <button class="text-button orbit-motion" type="button" data-orbit-motion>Pause orbit</button>
        <button class="button primary" type="button" data-goals>Enter goals</button>
      </div>
    </div>
  </footer>
  <dialog id="guidance-dialog" class="guidance-dialog" aria-label="Study planning tool">
    <div class="guidance-dialog-header">
      <form method="dialog"><button class="text-button" aria-label="Close tool">
        <svg width="22" height="22" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg>
      </button></form>
    </div>
    <div class="guidance-dialog-content">
    ${evaluationTools()}
    ${tool('explore', 'Compare destinations and see what different subjects cover.', `
      ${choices('Browse a destination', 'country', countryOptions)}
      <p data-source class="tool-source"></p>
      <button type="button" class="button secondary" data-country hidden>Add this destination</button>
      ${choices('Browse a field of study', 'course', courseOptions.filter(([course]) => course !== 'Undecided'))}
      <p data-course-info class="tool-source"></p>
      <button type="button" class="button secondary" data-course hidden>Use this field</button>
      ${result}`)}
    ${tool('cost', 'Estimate a year of study and find funding information.', `
      ${choices('Destination for cost research', 'country', countryOptions)}
      <p data-source class="tool-source"></p>
      <p class="tool-note">Enter university estimates in rupees using the same exchange rate for every amount.</p>
      <label class="field"><span>Annual tuition (₹)</span><input type="number" min="0" max="1000000000" step="1" name="tuition" required inputmode="numeric"></label>
      <label class="field"><span>Monthly living costs (₹)</span><input type="number" min="0" max="1000000000" step="1" name="living" required inputmode="numeric"></label>
      <label class="field"><span>Confirmed annual scholarship (₹, optional)</span><input type="number" min="0" max="1000000000" step="1" name="scholarship" inputmode="numeric"></label>
      <button class="button secondary" type="submit">Estimate annual cost</button>
      ${result}`)}
    ${tool('check', 'See what to research with or without Class 12 marks.', `
      <label class="field"><span>Class 12 marks (%, optional)</span><input type="number" min="0" max="100" step="any" name="marks" inputmode="decimal" placeholder="Leave blank if pending"></label>
      <p class="tool-note">Uses any destination or subject you’ve picked in your answers.</p>
      <button class="button secondary" type="submit">Check my profile</button>
      ${result}`)}
    ${tool('interest', 'Find a field to explore based on what you enjoy.', `
      ${choices('Which activity sounds most like you?', 'activity', fields.map(([field, activity]) => [field, activity]))}
      <button type="button" class="button secondary">Find a field to explore</button>
      ${result}
      <button type="button" class="button secondary" data-use-interest hidden>Use this field</button>`)}
    </div>
    <div class="guidance-dialog-actions">
      <button class="button primary" type="button" data-goals>Enter study goals</button>
      <button class="button secondary" type="button" data-review>Skip to review</button>
    </div>
  </dialog>`;
}

export function connectGuidance(root, answers, transitions) {
  connectEvaluations(root, answers);
  const tools = [...root.querySelectorAll('[data-tool]')];
  const answerFields = answers.elements;
  const [explorer, cost, readiness, interest] = tools;
  const currencies = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 });

  const dialog = root.querySelector('#guidance-dialog');
  const content = dialog.querySelector('.guidance-dialog-content');
  const orbit = root.querySelector('.tool-orbit');
  const motionButton = root.querySelector('[data-orbit-motion]');
  const systemMotion = matchMedia('(prefers-reduced-motion: reduce)');

  function setMotion(paused) {
    orbit.dataset.motion = paused ? 'paused' : 'running';
    motionButton.textContent = paused ? 'Resume orbit' : 'Pause orbit';
    applyLanguage(motionButton);
  }
  setMotion(systemMotion.matches || motionPreference === 'paused');
  motionButton.onclick = () => {
    const paused = orbit.dataset.motion !== 'paused';
    motionPreference = paused ? 'paused' : 'running';
    setMotion(paused);
  };
  motionButton.hidden = !CSS.supports('left', 'calc(50% + 50% * cos(1turn))') || !('registerProperty' in CSS);

  for (const trigger of root.querySelectorAll('.orbit-option')) {
    trigger.addEventListener('click', () => {
      for (const panel of content.children) panel.hidden = panel.id !== trigger.dataset.toolPanel;
      dialog.showModal();
      content.scrollTop = 0;
    });
  }
  for (const button of root.querySelectorAll('[data-goals]')) button.onclick = transitions.goals;
  root.querySelector('[data-orbit-back]').onclick = transitions.back;
  dialog.querySelector('[data-review]').onclick = transitions.review;

  for (const toolForm of [explorer, cost]) {
    const destination = toolForm.elements.country;
    destination.addEventListener('change', () => {
      const sources = toolForm.querySelector('[data-source]');
      const [publisher, costs, funding] = studyGuides[destination.value] || [];
      sources.replaceChildren();
      if (!publisher) return;
      const source = document.createElement('a');
      source.href = costs;
      source.target = '_blank';
      source.rel = 'noopener noreferrer';
      source.textContent = `${publisher} study and cost guide (opens in a new tab)`;
      sources.append(source);
      if (funding) {
        const link = source.cloneNode();
        link.href = funding;
        link.textContent = 'Scholarship information (opens in a new tab)';
        sources.append(link);
      }
    });
  }

  const output = (form, text) => {
    form.querySelector('[role="status"]').textContent = text;
  };
  const useField = (field, form) => {
    answerFields.course.value = field;
    answerFields.course.dispatchEvent(new Event('change', { bubbles: true }));
    output(form, `${field} added to your answers.`);
  };

  explorer.addEventListener('submit', event => event.preventDefault());
  const addCountry = explorer.querySelector('[data-country]');
  explorer.elements.country.addEventListener('change', () => { addCountry.hidden = !explorer.elements.country.value; });
  addCountry.onclick = () => {
    const country = explorer.elements.country.value;
    const option = [...answerFields.destinations].find(input => input.value === country);
    option.checked = true;
    option.dispatchEvent(new Event('change', { bubbles: true }));
    output(explorer, `${country} added to your answers.`);
  };

  const addCourse = explorer.querySelector('[data-course]');
  explorer.elements.course.addEventListener('change', () => {
    const course = fields.find(([field]) => field === explorer.elements.course.value);
    explorer.querySelector('[data-course-info]').textContent = course?.[2] || '';
    addCourse.hidden = !course;
  });
  addCourse.onclick = () => useField(explorer.elements.course.value, explorer);

  cost.addEventListener('input', () => output(cost, ''));
  cost.addEventListener('submit', event => {
    event.preventDefault();
    const amount = cost.elements.tuition.valueAsNumber + 12 * cost.elements.living.valueAsNumber;
    const award = cost.elements.scholarship.valueAsNumber || 0;
    output(cost, `Estimated annual cost ${currencies.format(amount)}. After the scholarship, budget ${currencies.format(Math.max(0, amount - award))} for tuition and living costs. Add travel, insurance, and one-off fees separately.`);
  });

  readiness.addEventListener('submit', event => {
    event.preventDefault();
    const marks = readiness.elements.marks.valueAsNumber;
    const subject = answerFields.course.value;
    const destinations = [...answerFields.destinations].filter(input => input.checked).map(input => input.value);
    const subjectText = subject && subject !== 'Undecided' ? subject : 'courses that interest you';
    const locationText = destinations.length ? ` in ${destinations.join(', ')}` : '';
    const firstStep = Number.isNaN(marks) ? 'Make a note of the subjects and grades each university asks for, then revisit when your marks are available.' :
      `Use your ${marks}% and individual subject grades to compare published entry requirements.`;
    output(readiness, `Start with ${subjectText}${locationText}. ${firstStep} A counsellor can help you check academic and English-language requirements for specific programmes.`);
  });

  const interestButton = interest.querySelector('button');
  const useInterest = interest.querySelector('[data-use-interest]');
  interest.addEventListener('submit', event => event.preventDefault());
  interest.elements.activity.addEventListener('change', () => {
    useInterest.hidden = true;
    output(interest, '');
  });
  interestButton.onclick = () => {
    const choice = fields.find(([field]) => field === interest.elements.activity.value);
    useInterest.hidden = !choice;
    output(interest, choice ? `Start with ${choice[0]}. ${choice[2]}` : 'Choose an activity to see a suggestion.');
  };
  useInterest.onclick = () => useField(interest.elements.activity.value, interest);
}
