import { interestGroups } from '../evaluation.js';
import { fieldInfo, destinations, destinationNames } from './data.js';
import { downloadText } from '../resume.js';
import { applyLanguage, text } from '../language.js';
import { counsellorBlock, connectCounsellor, escape, selectField } from './ui.js';

// The career explorer starts with the student's stage, then shows the steps for that stage.
export const stages = {
  discover: {
    label: 'Classes 8–10', title: 'Discover and explore',
    points: ['Understanding interests and strengths', 'Exploring career clusters', 'Subject and stream awareness', 'Building curiosity and confidence']
  },
  decide: {
    label: 'Classes 11–12', title: 'Decide and plan',
    points: ['Subject-to-career connections', 'Undergraduate course exploration', 'Indian and international pathways', 'Entrance and application awareness', 'Career action planning']
  },
  progress: {
    label: 'Undergraduate', title: 'Prepare and progress',
    points: ['Specialisation and postgraduate planning', 'Employability skills', 'CV and LinkedIn readiness', 'Internship and career exploration', 'Interview preparation']
  }
};

export const stageFor = grade => Number(grade) >= 11 ? 'decide' : Number(grade) >= 8 ? 'discover' : '';

const strengths = [
  ['Solving problems', ['Technology', 'Science & Research', 'Finance']],
  ['Being creative', ['Creative Arts', 'Design', 'Media & Communication']],
  ['Talking and explaining', ['Media & Communication', 'Education', 'Law & Policy']],
  ['Leading a group', ['Business', 'Social Impact', 'Sports & Fitness']],
  ['Helping people', ['Healthcare', 'Education', 'Social Impact']],
  ['Working with numbers', ['Finance', 'Business', 'Technology']],
  ['Building and fixing things', ['Technology', 'Design', 'Science & Research']],
  ['Reading and researching', ['Science & Research', 'Law & Policy', 'Education']]
];

const streamPaths = [
  ['Science with Maths (PCM)', ['Engineering & Technology', 'Sciences', 'Business & Economics', 'Art & Design'], ['Engineer', 'Data scientist', 'Architect', 'Pilot', 'Economist']],
  ['Science with Biology (PCB)', ['Health & Medicine', 'Sciences', 'Humanities'], ['Doctor', 'Biotechnologist', 'Psychologist', 'Nutritionist', 'Physiotherapist']],
  ['Commerce', ['Business & Economics', 'Humanities', 'Art & Design'], ['Chartered accountant', 'Financial analyst', 'Marketing manager', 'Entrepreneur', 'Lawyer']],
  ['Humanities / Arts', ['Humanities', 'Art & Design', 'Business & Economics'], ['Lawyer', 'Psychologist', 'Journalist', 'Designer', 'Civil servant']]
];

const pathways = {
  'Engineering & Technology': ['JEE Main and Advanced, state entrance tests, and university tests such as BITSAT', 'SAT or ACT for some US universities, IELTS or TOEFL, and strong Maths and Physics marks'],
  'Business & Economics': ['CUET, IPMAT for integrated management programmes, and university tests', 'SAT for some US universities, IELTS or TOEFL, essays, and Maths for economics'],
  'Health & Medicine': ['NEET-UG for medicine and most health courses', 'Biology and Chemistry; UCAT for UK medicine; in the US, medicine is studied after a first degree'],
  'Art & Design': ['NID DAT, UCEED, NIFT, and NATA for architecture', 'A portfolio of your work, IELTS or TOEFL, and sometimes an interview'],
  Sciences: ['CUET and the IISER Aptitude Test or NEST for science research programmes', 'SAT for some US universities, IELTS or TOEFL, and strong science marks'],
  Humanities: ['CUET, and CLAT for law', 'IELTS or TOEFL, essays, and LNAT for some UK law courses']
};

const timeline = [
  ['Class 11', ['Shortlist 2–3 fields and destinations', 'Start building activities, projects, or a portfolio', 'Try a summer programme or online course', 'Start English test or entrance exam preparation']],
  ['Class 12, July–December', ['Take IELTS, TOEFL, or SAT if needed', 'UK applications through UCAS (medicine and Oxbridge in mid-October)', 'US early applications in November', 'Register for Indian entrance exams']],
  ['Class 12, January–June', ['US regular and UK main deadlines in January', 'Indian entrance exams from January to May', 'Compare offers, scholarships, and costs', 'Apply for visas and education loans']]
];

const planActions = ['Talk to a counsellor about my shortlist', 'Book my English test', 'Start entrance exam preparation', 'Build a portfolio or project',
  'Do a summer programme or online course', 'Research scholarships', 'Talk to my parents about the budget', 'Shortlist five universities'];

const postgraduate = {
  'Engineering & Technology': [['Computer science, data science, AI, electronics, mechanical, civil'], ['MS or MEng abroad (often GRE)', 'MTech in India (GATE)', 'MBA after 2–4 years of work']],
  'Business & Economics': [['Finance, marketing, analytics, economics, operations'], ['Master in Management (often GMAT)', 'MBA after 2–5 years of work (GMAT or CAT)', 'MSc Finance or Economics']],
  'Health & Medicine': [['Clinical specialities, public health, biomedical science, pharmacy'], ['MD or MS in India (NEET-PG)', 'Master of Public Health', 'Research master’s or PhD']],
  'Art & Design': [['UX, product, communication, fashion, architecture'], ['MDes or MA abroad with a portfolio', 'MDes in India (CEED)', 'Work experience before a master’s often helps']],
  Sciences: [['Biotechnology, data, environment, physics, chemistry'], ['MSc abroad or in India (IIT JAM)', 'Funded PhD programmes (GRE for some US universities)', 'Industry roles in labs and analytics']],
  Humanities: [['Psychology, law, policy, media, international relations'], ['MA or MSc abroad', 'LLM after a law degree', 'Master of Public Policy']]
};

const skills = ['Communication', 'Teamwork', 'Problem solving', 'Digital tools', 'Working with data', 'Time management', 'Leadership', 'Adapting to change'];
const cvChecks = ['One-page CV with a clear heading and contact details', 'Education with marks or CGPA', 'Projects with what you did and the result',
  'Internships or work, with numbers where possible', 'Skills and tools you can show', 'LinkedIn photo, headline, and about section',
  'LinkedIn experience matches your CV', 'At least one recommendation or certificate'];
const internshipTips = ['Ask your college placement cell and professors about projects and openings', 'Use internship portals and LinkedIn job alerts',
  'Try a research or virtual internship if office roles are hard to find', 'Write a short, specific message when you contact someone',
  'Keep a list of applications and follow up after a week'];
const interviewQuestions = ['Tell me about yourself.', 'Why do you want this role?', 'Describe a project you are proud of.',
  'Tell me about a time you worked in a team.', 'What is a weakness you are working on?', 'Do you have any questions for us?'];

const chips = (name, values, picked = []) => `<div class="chips">${values.map(value =>
  `<label><input type="checkbox" name="${name}" value="${escape(value)}" ${picked.includes(value) ? 'checked' : ''}><span>${escape(value)}</span></label>`).join('')}</div>`;
const spans = items => items.map(item => `<span>${escape(item)}</span>`).join(', ');
const list = items => `<ul class="planner-list">${items.map(item => `<li>${escape(item)}</li>`).join('')}</ul>`;

export function careerTool(container, ctx) {
  const saved = ctx.interest().results.career?.summary || {};
  // A known class decides the stage; otherwise reopen the stage the student chose last time.
  let stage = stageFor(ctx.model.grade) || (saved.stage && stages[saved.stage] ? saved.stage : '');
  const state = { done: [], field: ctx.model.course && fieldInfo[ctx.model.course] ? ctx.model.course : '' };

  function pickStage() {
    const suggested = stageFor(ctx.model.grade);
    container.innerHTML = `<div class="stage-picker">
      <h4 tabindex="-1">Where are you right now?</h4>
      <p class="tool-note">Choose your stage. The steps that follow are made for it.</p>
      <div class="stage-cards">${Object.entries(stages).map(([key, info]) => `<button type="button" class="stage-card stage-${key}" data-stage="${key}" aria-pressed="${key === (stage || suggested)}">
        <span class="stage-label">${info.label}</span><strong>${info.title}</strong>
        <ul>${info.points.map(point => `<li>${point}</li>`).join('')}</ul></button>`).join('')}</div>
    </div>`;
    applyLanguage(container);
    for (const button of container.querySelectorAll('[data-stage]')) {
      button.onclick = () => {
        stage = button.dataset.stage;
        state.done = [];
        ctx.track('tool_started', { tool: 'career', stage });
        renderStage(true);
      };
    }
  }

  const fieldSelect = (name = 'field') => selectField('Field of study', name, Object.keys(fieldInfo), state.field);

  function modules() {
    if (stage === 'discover') {
      return [
        ['interests', `<form data-module-form="interests"><fieldset><legend>What do you enjoy?</legend>${chips('interest', interestGroups.map(group => group[0]))}</fieldset>
          <fieldset><legend>What are you good at?</legend>${chips('strength', strengths.map(([name]) => name))}</fieldset>
          <button class="button secondary" type="submit">Show my career clusters</button><div data-module-result></div></form>
          <button class="text-button" type="button" data-open-tool="quiz">Or take the career interest quiz</button>`],
        ['clusters', `<p class="tool-note">Open a cluster to see the careers in it.</p>${interestGroups.map(([name, , , roles]) => `<details class="cluster" data-cluster="${escape(name)}">
          <summary>${escape(name)}</summary><p>${spans(roles.slice(0, 4))}</p></details>`).join('')}`],
        ['streams', `<p class="tool-note">Your Class 11 stream opens some doors more easily than others. Design, law, psychology, and business are open to every stream.</p>
          ${streamPaths.map(([stream, fields, careers]) => `<div class="evaluation-item"><h4>${escape(stream)}</h4>
          <p><strong>Fields</strong> ${spans(fields)}</p><p><strong>Careers</strong> ${spans(careers)}</p></div>`).join('')}`],
        ['curiosity', `<p class="tool-note">Pick small things to try this term. Trying things is the best way to find out what you like.</p>
          <form data-module-form="curiosity">${chips('try', ['Join a school club or competition', 'Take a free online course', 'Spend a day with someone at work',
            'Read about one career a week', 'Make something and show it to others', 'Talk to a college student about their course'])}
          <button class="button secondary" type="submit">Save my picks</button><div data-module-result></div></form>`]
      ];
    }
    if (stage === 'decide') {
      return [
        ['connections', `<form data-module-form="connections">${selectField('Your stream', 'stream', streamPaths.map(([name]) => name))}
          <button class="button secondary" type="submit">Show where it leads</button><div data-module-result></div></form>`],
        ['courses', `${Object.entries(fieldInfo).map(([field, info]) => `<div class="evaluation-item"><h4>${escape(field)}</h4><p>${escape(info.blurb)}</p>
          <p class="tool-note">${escape(info.subjects)}</p></div>`).join('')}
          <button class="text-button" type="button" data-open-tool="explorer">Compare countries in the explorer</button>`],
        ['pathways', `<form data-module-form="pathways">${fieldSelect()}<button class="button secondary" type="submit">Compare pathways</button><div data-module-result></div></form>`],
        ['applications', `<p class="tool-note">Typical timings. Always check each exam’s and university’s official dates.</p>
          ${timeline.map(([when, items]) => `<div class="evaluation-item"><h4>${escape(when)}</h4>${list(items)}</div>`).join('')}`],
        ['plan', `<form data-module-form="plan">${fieldSelect()}
          <fieldset><legend>Where would you like to study?</legend>${chips('place', ['India', ...destinationNames.slice(0, 6)], ctx.model.destinations || [])}</fieldset>
          <fieldset><legend>Your next steps</legend>${chips('action', planActions)}</fieldset>
          <button class="button secondary" type="submit">Create my action plan</button><div data-module-result></div></form>`]
      ];
    }
    return [
      ['specialise', `<form data-module-form="specialise">${fieldSelect()}<button class="button secondary" type="submit">Show options</button><div data-module-result></div></form>`],
      ['skills', `<form data-module-form="skills"><fieldset><legend>Tick the skills you can show with an example</legend>${chips('skill', skills)}</fieldset>
        <button class="button secondary" type="submit">Check my skills</button><div data-module-result></div></form>`],
      ['cv', `<form data-module-form="cv"><fieldset><legend>Tick what you already have</legend>${chips('cv', cvChecks)}</fieldset>
        <button class="button secondary" type="submit">Check my readiness</button><div data-module-result></div></form>`],
      ['internships', list(internshipTips)],
      ['interview', `<p class="tool-note">Answer with the STAR method: Situation, Task, Action, Result.</p><h4>Practise these questions</h4>${list(interviewQuestions)}`]
    ];
  }

  function renderStage(focus = false) {
    const info = stages[stage];
    const items = modules();
    container.innerHTML = `<div class="stage-view">
      <div class="stage-heading stage-${stage}"><span class="stage-label">${info.label}</span><h4 tabindex="-1">${info.title}</h4>
        <button class="text-button" type="button" data-change-stage>Change stage</button></div>
      <p class="tool-note"><span>Steps explored:</span> <span data-progress>${state.done.length}</span> / ${items.length}</p>
      <div class="planner">${items.map(([key, body], index) => `<details class="planner-section" data-module="${key}" ${index === 0 ? 'open' : ''}>
        <summary><strong>${index + 1}. ${info.points[index]}</strong></summary><div class="planner-section-body">${body}</div></details>`).join('')}</div>
      ${counsellorBlock(stage === 'progress' ? 'Plan your next step with a counsellor' : 'Turn this into a plan with a counsellor')}
    </div>`;
    applyLanguage(container);
    connectCounsellor(container, ctx, 'career');
    if (focus) container.querySelector('h4').focus({ preventScroll: true });
    container.querySelector('[data-change-stage]').onclick = () => { pickStage(); container.querySelector('h4').focus(); };
    for (const section of container.querySelectorAll('[data-module]')) {
      section.addEventListener('toggle', () => { if (section.open) markDone(section.dataset.module); });
    }
    markDone(items[0][0]);
  }

  function markDone(key, detail) {
    if (!state.done.includes(key)) state.done.push(key);
    if (detail && key !== 'interests') state[key] = detail;
    const progress = container.querySelector('[data-progress]');
    if (progress) progress.textContent = state.done.length;
    const summary = { stage, stageTitle: stages[stage].title, done: state.done.slice(), field: state.field };
    for (const name of ['clusters', 'plan', 'skills', 'cv', 'actions']) if (state[name]) summary[name] = state[name];
    summary.note = [`${stages[stage].label} · ${stages[stage].title}`, `${state.done.length} steps explored`,
      state.field && `field ${state.field}`, state.clusters && `clusters ${state.clusters}`, state.plan, state.skills && `skills ${state.skills}`, state.cv && `CV ${state.cv}`]
      .filter(Boolean).join(' · ');
    if (detail !== undefined || state.done.length === 1) ctx.record('career', summary, state.field ? { course: state.field } : {});
  }

  function result(form, html) {
    const target = form.querySelector('[data-module-result]');
    target.innerHTML = `<div class="tool-result">${html}</div>`;
    applyLanguage(target);
  }

  container.addEventListener('submit', event => {
    const form = event.target.closest('[data-module-form]');
    if (!form) return;
    event.preventDefault();
    const data = new FormData(form);
    const key = form.dataset.moduleForm;
    if (data.get('field')) state.field = data.get('field');
    if (key === 'interests') {
      const picked = new Set(data.getAll('interest'));
      for (const strength of data.getAll('strength')) for (const group of strengths.find(([name]) => name === strength)[1]) picked.add(group);
      const groups = interestGroups.filter(([name]) => picked.has(name)).slice(0, 4);
      if (!groups.length) return result(form, `<p>${escape(text('Choose at least one interest.'))}</p>`);
      result(form, groups.map(([name, , task, roles]) => `<h4>${escape(name)}</h4><p>${spans(roles.slice(0, 4))}</p><p class="tool-note"><span>Try this:</span> <span>${escape(task)}</span></p>`).join(''));
      state.field ||= groups[0][1];
      state.clusters = groups.map(([name]) => name).join(', ');
      markDone(key, state.clusters);
    } else if (key === 'curiosity') {
      result(form, `<p>Saved. Pick one to start this week.</p>`);
      markDone(key, null);
    } else if (key === 'connections') {
      const path = streamPaths.find(([name]) => name === data.get('stream'));
      if (!path) return;
      result(form, `<p><strong>Fields</strong> ${spans(path[1])}</p><p><strong>Careers</strong> ${spans(path[2])}</p>`);
      markDone(key, null);
    } else if (key === 'pathways') {
      const [india, abroad] = pathways[state.field] || [];
      if (!india) return;
      result(form, `<dl class="explore-facts"><div><dt>Studying in India</dt><dd>${escape(india)}</dd></div><div><dt>Studying abroad</dt><dd>${escape(abroad)}</dd></div></dl>`);
      markDone(key, null);
    } else if (key === 'plan') {
      const places = data.getAll('place');
      const actions = data.getAll('action');
      if (!state.field || !actions.length) return result(form, `<p>${escape(text('Choose a field and at least one next step.'))}</p>`);
      state.plan = `plan: ${state.field} in ${places.join(', ') || 'still deciding'}; ${actions.join('; ')}`;
      const lines = ['My career action plan (Higher Path)', '', `Field: ${state.field}`, `Where: ${places.join(', ') || 'Still deciding'}`, '', 'Next steps:',
        ...actions.map(action => `[ ] ${action}`), '', ...timeline.flatMap(([when, items]) => [when, ...items.map(item => `  - ${item}`), ''])];
      downloadText('my-career-action-plan.txt', lines.join('\n'));
      result(form, `<p>Your plan is downloaded. Share it with your parents and your counsellor.</p>`);
      for (const place of places) if (destinations[place]) ctx.record('field', { note: `Plan includes ${place}`, field: state.field }, { destination: place });
      markDone(key, state.plan);
    } else if (key === 'specialise') {
      const [areas, routes] = postgraduate[state.field] || [];
      if (!areas) return;
      result(form, `<p><strong>Specialisations</strong> ${escape(areas[0])}</p>${list(routes)}`);
      markDone(key, null);
    } else if (key === 'skills' || key === 'cv') {
      const total = key === 'skills' ? skills.length : cvChecks.length;
      const ticked = data.getAll(key).length;
      const missing = (key === 'skills' ? skills : cvChecks).filter(item => !data.getAll(key).includes(item)).slice(0, 3);
      result(form, `<p><strong>${ticked} / ${total}</strong></p>${missing.length ? `<p>Work on these next:</p>${list(missing)}` : '<p>You are ready. Keep it up to date.</p>'}`);
      markDone(key, `${ticked}/${total}`);
    }
  });
  container.addEventListener('toggle', event => {
    const name = event.target.dataset?.cluster;
    if (name && event.target.open) ctx.view(name);
  }, true);

  if (stage) renderStage();
  else pickStage();
}
