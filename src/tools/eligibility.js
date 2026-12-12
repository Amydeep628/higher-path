import { destinations, destinationNames, levels } from './data.js';
import { courses } from '../options.js';
import { applyLanguage } from '../language.js';
import { roughLabel, counsellorBlock, connectCounsellor, escape, selectField, numberField } from './ui.js';

export const streams = ['PCM (Physics, Chemistry, Maths)', 'PCB (Physics, Chemistry, Biology)', 'PCMB (all four sciences)',
  'Commerce with Maths', 'Commerce without Maths', 'Humanities / Arts'];
const englishLevels = ['Not taken yet', 'Below 6.0', '6.0', '6.5', '7.0 or above'];
const activityLevels = ['A few', 'Some', 'Strong'];
const tiers = ['Top-ranked universities', 'Well-ranked universities', 'Wider choice of universities'];
const chances = ['Likely match', 'Possible match', 'Reach', 'Stretch for now'];

const hasMaths = stream => /Maths|PCMB/.test(stream);
const hasBiology = stream => /PCB|PCMB/.test(stream);
const isScience = stream => /^PC/.test(stream);

export function assessEligibility({ level, marks, stream, country, field, english, activities }) {
  const data = destinations[country];
  const notes = [];
  const thresholds = [...data.eligibility[level]];
  const extra = field === 'Health & Medicine' ? 3 : field === 'Engineering & Technology' ? 2 : 0;
  let shift = 0;
  if (level === 'Undergraduate') {
    if (field === 'Engineering & Technology' && !hasMaths(stream)) {
      shift++;
      notes.push('Engineering usually needs Maths and Physics in Class 12. Ask about foundation years.');
    }
    if (field === 'Health & Medicine' && !hasBiology(stream)) {
      shift++;
      notes.push('Health and medicine courses usually need Biology and Chemistry.');
    }
    if (field === 'Business & Economics' && !hasMaths(stream)) notes.push('Some economics and finance courses ask for Maths. Many business courses do not.');
    if (field === 'Sciences' && !isScience(stream)) {
      shift++;
      notes.push('Science degrees usually need the related science in Class 12.');
    }
  }
  const results = thresholds.map((threshold, tier) => {
    const diff = marks - (threshold + extra);
    let chance = diff >= 3 ? 0 : diff >= -2 ? 1 : diff >= -7 ? 2 : 3;
    if (tier < 2) chance += shift;
    if (tier === 0 && activities === 'Strong' && ['United States', 'United Kingdom', 'Canada'].includes(country)) chance--;
    if (tier === 0 && activities === 'A few' && country === 'United States') chance++;
    if (tier < 2 && english === 'Below 6.0') chance++;
    return Math.min(3, Math.max(0, chance));
  });
  if (english === 'Not taken yet') notes.push('Most universities ask for IELTS, TOEFL, PTE, or Duolingo. An IELTS score of 6.0–7.0 is typical.');
  if (english === 'Below 6.0') notes.push('Your English score is below what most universities ask for. A retake or a pathway course can help.');
  notes.push(data.note);
  const band = results[0] <= 1 ? 'strong' : results[1] <= 1 ? 'good' : 'building';
  return { results, notes, band };
}

const bandText = {
  strong: 'Strong profile. You could aim for top-ranked universities.',
  good: 'Good profile. Many well-ranked universities could be a match.',
  building: 'Your profile is still building. There are good options, and a plan can widen them.'
};

export function eligibilityTool(container, ctx) {
  const model = ctx.model;
  const firstCountry = model.destinations?.find(name => destinations[name]) || '';
  container.innerHTML = `<form class="tool-body" novalidate>
    ${selectField('Study level', 'level', levels, 'Undergraduate', '')}
    ${numberField('Class 12 marks (%)', 'marks', 'min="33" max="100" step="any" required placeholder="Use predicted or Class 11 marks if results are pending"')}
    ${selectField('Class 12 stream', 'stream', streams)}
    <div class="field-pair">${selectField('Destination', 'country', destinationNames, firstCountry)}
    ${selectField('Field of study', 'field', courses.filter(course => course !== 'Undecided'), model.course !== 'Undecided' ? model.course : '')}</div>
    <div class="field-pair">${selectField('English test (IELTS band or equivalent)', 'english', englishLevels, 'Not taken yet', '')}
    ${selectField('Activities, projects, and awards', 'activities', activityLevels, 'Some', '')}</div>
    <p class="status" role="status" data-form-status></p>
    <button class="button secondary" type="submit">Check my eligibility</button>
  </form>
  <div data-result></div>`;
  applyLanguage(container);
  const form = container.querySelector('form');
  const marksLabel = form.querySelector('[name=marks]').closest('label').querySelector('span');
  form.elements.level.addEventListener('change', () => {
    marksLabel.textContent = form.elements.level.value === 'Postgraduate' ? 'Bachelor’s marks (%)' : 'Class 12 marks (%)';
    form.elements.stream.closest('label').hidden = form.elements.level.value === 'Postgraduate';
    applyLanguage(marksLabel.parentElement);
  });
  form.addEventListener('submit', event => {
    event.preventDefault();
    const values = Object.fromEntries(new FormData(form));
    const marks = form.elements.marks.valueAsNumber;
    const output = form.querySelector('[data-form-status]');
    output.classList.add('error');
    if (!(marks >= 33 && marks <= 100)) output.textContent = 'Enter your marks as a percentage between 33 and 100.';
    else if (!values.country || !values.field || (values.level === 'Undergraduate' && !values.stream)) output.textContent = 'Choose your stream, destination, and field of study.';
    else output.textContent = '';
    applyLanguage(output);
    if (output.textContent) return;
    ctx.track('tool_started', { tool: 'eligibility' });
    const assessment = assessEligibility({ ...values, marks });
    const target = container.querySelector('[data-result]');
    target.innerHTML = `<div class="tool-result-card" tabindex="-1">
      ${roughLabel}
      <p class="result-kicker"><span>${escape(values.country)}</span> · <span>${escape(values.field)}</span> · <span>${marks}%</span></p>
      <p class="result-fit">${bandText[assessment.band]}</p>
      <ul class="match-list">${assessment.results.map((chance, tier) => `<li class="match-${chance}">
        <span>${tiers[tier]}</span><strong>${chances[chance]}</strong></li>`).join('')}</ul>
      <h4>Things to check</h4>
      <ul class="planner-list">${assessment.notes.map(note => `<li>${escape(note)}</li>`).join('')}</ul>
      ${counsellorBlock('Get a named list of universities for your profile', `
        <button class="button secondary" type="button" data-open-tool="cost">Estimate costs</button>`)}
    </div>`;
    applyLanguage(target);
    connectCounsellor(target, ctx, 'eligibility');
    target.firstElementChild.focus({ preventScroll: false });
    ctx.shared.preset = { country: values.country };
    ctx.record('eligibility', {
      note: `${values.level} · ${marks}% · ${values.stream || 'n/a'} · ${values.country} · ${values.field} · English ${values.english} → ${assessment.band}` +
        ` (${assessment.results.map(chance => chances[chance]).join(' / ')})`,
      band: assessment.band, marks: String(marks), country: values.country, field: values.field, english: values.english
    }, { destination: values.country, course: values.field });
  });
}
