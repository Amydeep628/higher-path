import { countries } from './options.js';
import { applyLanguage, text } from './language.js';

const streams = [
  { name: 'Science', field: 'Sciences', reason: 'You often chose technical or evidence-based activities. Compare maths and biology combinations, then look at engineering, health, and research pathways.' },
  { name: 'Commerce', field: 'Business & Economics', reason: 'Your choices leaned towards organisations, markets, and practical trade-offs. Explore accountancy, economics, finance, and management.' },
  { name: 'Humanities', field: 'Humanities', reason: 'Your answers leaned towards people, ideas, and stories. Explore combinations such as history, politics, psychology, literature, or sociology.' }
];

const questions = [
  ['Which kind of lesson holds your attention?', 'Working through a maths or science problem', 'Discussing a business or economic decision', 'Discussing a story, event, or social issue'],
  ['What would you do with a free afternoon?', 'Build a model, code, or try an experiment', 'Plan a small business or a budget', 'Write, debate, or read about a new topic'],
  ['How do you help a friend make a choice?', 'Look at evidence and compare explanations', 'Weigh the costs, benefits, and risks', 'Ask what matters to them and why'],
  ['Which work setting would you want to visit?', 'A laboratory, hospital, or engineering studio', 'A start-up, bank, or company office', 'A newsroom, courtroom, or community organisation'],
  ['What kind of problem would you pick?', 'Design something to work better', 'Help an organisation use resources well', 'Understand how a decision affects people'],
  ['Which Class 11–12 subjects sound appealing?', 'Physics, chemistry, maths, or biology', 'Accountancy, business studies, or economics', 'History, psychology, literature, or politics'],
  ['Which achievement would make you proud?', 'Developing a useful product or scientific discovery', 'Turning an idea into a thriving business', 'Changing how people understand an issue'],
  ['What do you want more of in your future work?', 'Technical challenges and discovery', 'Strategy, growth, and decision-making', 'Communication, creativity, or public impact']
];

const interestGroups = [
  ['Technology', 'Engineering & Technology', 'Prototype an app or analyse a public dataset.', ['Software Developer', 'Data Scientist', 'Cybersecurity Analyst', 'Robotics Engineer', 'Cloud Engineer']],
  ['Business', 'Business & Economics', 'Compare two businesses and how they serve their customers.', ['Product Manager', 'Operations Analyst', 'Human Resources Manager', 'Management Consultant', 'Supply Chain Planner']],
  ['Healthcare', 'Health & Medicine', 'Compare health roles that involve patients, research, and devices.', ['Biomedical Engineer', 'Physiotherapist', 'Radiographer', 'Public Health Analyst', 'Occupational Therapist']],
  ['Creative Arts', 'Art & Design', 'Build a small portfolio in a medium you enjoy.', ['Illustrator', 'Animator', 'Art Director', 'Museum Curator', 'Game Artist']],
  ['Law & Policy', 'Humanities', 'Summarise both sides of a proposed public policy.', ['Policy Analyst', 'Lawyer', 'Compliance Analyst', 'Mediator', 'Legal Researcher']],
  ['Science & Research', 'Sciences', 'Design a small experiment and report what you found.', ['Environmental Scientist', 'Materials Scientist', 'Biotechnologist', 'Astronomer', 'Laboratory Technologist']],
  ['Education', 'Humanities', 'Teach a short lesson and see which methods help others learn.', ['Teacher', 'Instructional Designer', 'Education Researcher', 'Educational Technologist', 'School Counsellor']],
  ['Media & Communication', 'Humanities', 'Report a local story in writing, audio, or video.', ['Journalist', 'Documentary Filmmaker', 'Public Relations Specialist', 'Copywriter', 'Audio Producer']],
  ['Social Impact', 'Humanities', 'Research a community issue and map who is working on it.', ['Urban Planner', 'Social Worker', 'Development Programme Officer', 'Sustainability Analyst', 'Community Organiser']],
  ['Finance', 'Business & Economics', 'Build a simple budget and compare assumptions in a spreadsheet.', ['Financial Analyst', 'Accountant', 'Actuary', 'Risk Analyst', 'Behavioural Economist']],
  ['Design', 'Art & Design', 'Interview someone about a frustrating product and sketch an improvement.', ['UX Researcher', 'Industrial Designer', 'Architect', 'Service Designer', 'Fashion Designer']],
  ['Sports & Fitness', 'Health & Medicine', 'Compare how sports teams train, measure performance, and plan events.', ['Sports Scientist', 'Strength and Conditioning Coach', 'Sport Psychologist', 'Performance Analyst', 'Sport Event Manager']]
];

export const destinationGuides = {
  Germany: ['DAAD', 'https://www.daad.de/en/studying-in-germany/living-in-germany/finances/', 0, 'Compare public university fees, semester contributions, and teaching language.'],
  France: ['Campus France', 'https://www.campusfrance.org/en/tuition-fees-France', 0, 'Check public and private fees, possible exemptions, and the teaching language.'],
  Japan: ['Study in Japan', 'https://www.studyinjapan.go.jp/en/planning/academic-fees/', 0, 'Compare national and private university fees, first-year charges, and teaching language.'],
  Netherlands: ['Study in NL', 'https://www.studyinnl.org/finances/tuition-fees', 1, 'Look up fees for non-EEA students and research housing separately.'],
  Ireland: ['European Education Area', 'https://education.ec.europa.eu/study-in-europe/country-profiles/ireland', 1, 'Compare tuition by subject and housing costs in your target city.'],
  Singapore: ['NTU Singapore', 'https://www.ntu.edu.sg/admissions/undergraduate/fees-and-funding/tuition-fees', 1, 'Compare subsidised and full fees, and read any conditions attached to a grant.'],
  'United Arab Emirates': ['Study Dubai', 'https://www.visitdubai.com/en/study-dubai', 1, 'Compare campus accreditation and fees, and budget separately for accommodation.'],
  'United Kingdom': ['British Council Study UK', 'https://study-uk.britishcouncil.org/moving-uk/cost-studying', 2, 'Compare course fees and living costs in London and other university cities.'],
  'United States': ['EducationUSA', 'https://educationusa.state.gov/node/2622', 2, 'Compare each institution’s total costs and aid for international students.'],
  Canada: ['EduCanada', 'https://www.educanada.ca/programs-programmes/index.aspx?lang=eng', 2, 'Compare programmes by province and confirm tuition with the institution.'],
  Australia: ['Study Australia', 'https://www.studyaustralia.gov.au/en/life-in-australia/living-and-education-costs.html', 2, 'Compare programme fees and use the official living-cost calculator for your city.'],
  'New Zealand': ['Study with New Zealand', 'https://www.studywithnewzealand.govt.nz/en/plan-with-new-zealand/cost-of-living', 2, 'Compare tuition and living costs using the university’s own estimates.']
};

export const evaluationTitles = {
  stream: 'Stream Selector Quiz',
  career: 'Career Awareness Expander',
  destination: 'Abroad Destination Matcher'
};

const option = (value, label) => `<option value="${value.replaceAll('&', '&amp;')}">${label}</option>`;
const countryOptions = countries.filter(country => Object.hasOwn(destinationGuides, country));
const toggleOptions = (name, values) => `<div class="chips">${values.map((value, index) =>
  `<label><input type="checkbox" name="${name}" value="${index}"><span>${value}</span></label>`).join('')}</div>`;

export function evaluationTools() {
  return `<section class="tool evaluation-panel" id="evaluation-stream" hidden aria-label="Stream Selector Quiz"></section>
  <section class="tool evaluation-panel" id="evaluation-career" hidden aria-label="Career Awareness Expander">
    <h3>Discover careers to explore</h3>
    <form>
      <fieldset><legend>Pick the interests you want to explore</legend>${toggleOptions('interest-area', interestGroups.map(group => group[0]))}</fieldset>
      <button class="button secondary" type="submit">Show matching careers</button>
      <p class="status" role="status"></p>
      <div class="evaluation-results"></div>
    </form>
  </section>
  <section class="tool evaluation-panel" id="evaluation-destination" hidden aria-label="Abroad Destination Matcher">
    <h3>Find destinations to research</h3>
    <form>
      <label class="field"><span>Annual study budget</span><select name="budget">
        ${option('unsure', 'Not sure yet')}${option('0', 'Under ₹10 lakh')}${option('1', '₹10–20 lakh')}${option('2', '₹20–35 lakh')}${option('3', 'Above ₹35 lakh')}
      </select></label>
      <label class="field"><span>Study level</span><select name="level">
        ${option('Undergraduate', 'Undergraduate')}${option('Postgraduate', 'Postgraduate')}${option('MBA', 'MBA')}
      </select></label>
      <fieldset><legend>What matters most to you?</legend>${toggleOptions('priority', ['Lower cost', 'Course quality', 'Visa requirements', 'Post-study work'])}</fieldset>
      <fieldset><legend>Countries you already have in mind (optional)</legend>${toggleOptions('preferred', countryOptions)}</fieldset>
      <button class="button secondary" type="submit">Find matching destinations</button>
      <p class="status" role="status"></p>
      <div class="evaluation-results"></div>
    </form>
  </section>`;
}

const resultChecks = [
  'Compare tuition plus housing and other living costs before shortlisting.',
  'Compare modules, professional recognition, and subject rankings for specific courses.',
  'Check the current student visa rules on the destination’s immigration website.',
  'Check current post-study work rules for the degree and institution you choose.'
];

function fieldOption(answers, field, output) {
  answers.elements.course.value = field;
  answers.elements.course.dispatchEvent(new Event('change', { bubbles: true }));
  output.textContent = text('Study field added to your answers.');
}

function showStreamQuiz(panel, answers) {
  const selections = [];
  let position = 0;
  function render() {
    if (position === questions.length) {
      const counts = streams.map((_, index) => selections.filter(answer => answer === index).length);
      const high = Math.max(...counts);
      const leaders = streams.filter((_, index) => counts[index] === high);
      panel.innerHTML = `<h3>${leaders.length === 1 ? 'Your suggested stream' : 'Two streams to compare'}</h3>
        ${leaders.map(stream => `<div class="evaluation-item"><h4>${stream.name}</h4><p>${stream.reason}</p>
          <button type="button" class="button secondary" data-field="${stream.field.replaceAll('&', '&amp;')}">Use suggested study field</button></div>`).join('')}
        <p class="tool-note">Use the result as a discussion starter with your school or counsellor.</p>
        <button class="text-button" type="button" data-retake>Retake quiz</button><p class="status" role="status"></p>`;
      for (const button of panel.querySelectorAll('[data-field]')) {
        button.onclick = () => fieldOption(answers, button.dataset.field, panel.querySelector('[role=status]'));
      }
      panel.querySelector('[data-retake]').onclick = () => {
        selections.length = 0;
        position = 0;
        render();
      };
    } else {
      const [question, ...choices] = questions[position];
      panel.innerHTML = `<p class="tool-note">Question ${position + 1} of ${questions.length}</p>
        <h3>${question}</h3>
        <div class="evaluation-answers">${choices.map((choice, index) => `<button class="button secondary" type="button"
            data-choice="${index}" aria-pressed="${selections[position] === index}">${choice}</button>`).join('')}</div>
        ${position ? '<button class="text-button" type="button" data-previous>Previous question</button>' : ''}`;
      for (const button of panel.querySelectorAll('[data-choice]')) {
        button.onclick = () => {
          selections[position] = Number(button.dataset.choice);
          position++;
          render();
        };
      }
      const previous = panel.querySelector('[data-previous]');
      if (previous) previous.onclick = () => { position--; render(); };
    }
    const title = panel.querySelector('h3');
    title.tabIndex = -1;
    applyLanguage(panel);
    if (!panel.hidden) title.focus({ preventScroll: true });
  }
  render();
}

function connectCareer(form, answers) {
  const selectedResults = form.querySelector('.evaluation-results');
  const output = form.querySelector('[role=status]');
  form.addEventListener('submit', event => {
    event.preventDefault();
    const groups = new FormData(form).getAll('interest-area').map(index => interestGroups[index]);
    output.textContent = groups.length ? '' : text('Choose at least one interest.');
    selectedResults.innerHTML = groups.map(([interest, field, task, roles]) => `<div class="evaluation-item">
      <h4>${interest}</h4><p>${task}</p><ul>${roles.map(role => `<li>${role}</li>`).join('')}</ul>
      <button class="button secondary" type="button" data-field="${field.replaceAll('&', '&amp;')}">Use suggested study field</button>
    </div>`).join('');
    if (groups.length) selectedResults.insertAdjacentHTML('beforeend', `<p class="tool-note">Check pay and outlook for your location.
      <a href="https://www.ncs.gov.in/" target="_blank" rel="noopener noreferrer">India’s National Career Service</a> ·
      <a href="https://www.bls.gov/ooh/" target="_blank" rel="noopener noreferrer">U.S. Occupational Outlook Handbook</a>
    </p>`);
    applyLanguage(selectedResults);
  });
  selectedResults.addEventListener('click', event => {
    const selected = event.target.closest('[data-field]');
    if (selected) fieldOption(answers, selected.dataset.field, output);
  });
}

function shortlist(budget, priorities, preferred) {
  const budgetTier = budget === 'unsure' ? null : Math.min(2, Number(budget));
  const costWeight = priorities.includes('0') ? 1.6 : 0;
  return Object.entries(destinationGuides).map(([country, [, , tier]], order) => ({
    country, order,
    score: (preferred.includes(country) ? 4 : 0) -
      costWeight * tier -
      (budgetTier === null ? 0 : tier > budgetTier ? (tier - budgetTier) * 5 : (budgetTier - tier) * 0.4)
  })).sort((a, b) => b.score - a.score || a.order - b.order).slice(0, 4);
}

function connectDestinations(form, answers) {
  const results = form.querySelector('.evaluation-results');
  const output = form.querySelector('[role=status]');
  form.addEventListener('submit', event => {
    event.preventDefault();
    const data = new FormData(form);
    const priorities = data.getAll('priority');
    const preferred = data.getAll('preferred').map(index => countryOptions[index]);
    const matches = shortlist(data.get('budget'), priorities, preferred);
    results.innerHTML = `<h4>Destinations to research</h4>
      <p class="tool-note">Ordered by your budget and preferred countries. Check costs and entry requirements for your ${data.get('level')} course.</p>
      ${matches.map(({ country }) => {
        const [publisher, url, , research] = destinationGuides[country];
        return `<div class="evaluation-item"><h4>${country}</h4><p>${research}</p>
          <a href="${url}" target="_blank" rel="noopener noreferrer">${publisher}</a>
          <button class="button secondary" type="button" data-match="${country}">Add destination</button></div>`;
      }).join('')}
      ${priorities.length ? `<h4>What to compare</h4><ul>${priorities.map(index => `<li>${resultChecks[index]}</li>`).join('')}</ul>` : ''}`;
    output.textContent = '';
    applyLanguage(results);
  });
  results.addEventListener('click', event => {
    const country = event.target.closest('[data-match]')?.dataset.match;
    if (!country) return;
    const choice = [...answers.elements.destinations].find(input => input.value === country);
    choice.checked = true;
    choice.dispatchEvent(new Event('change', { bubbles: true }));
    output.textContent = text('Destination added to your answers.');
  });
}

export function connectEvaluations(root, answers) {
  const streamPanel = root.querySelector('#evaluation-stream');
  showStreamQuiz(streamPanel, answers);
  connectCareer(root.querySelector('#evaluation-career form'), answers);
  connectDestinations(root.querySelector('#evaluation-destination form'), answers);
}
