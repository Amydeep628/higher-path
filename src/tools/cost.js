import { destinations, destinationNames, levels, lifestyles, scholarshipLevels, estimateCost, lakh, lakhRange, budgetBands, ratesUpdated, rates } from './data.js';
import { courses } from '../options.js';
import { applyLanguage } from '../language.js';
import { wizard, bars, roughLabel, counsellorBlock, connectCounsellor, escape } from './ui.js';

const typeDetail = {
  Public: 'State-funded universities, usually lower fees',
  Private: 'Privately run universities and colleges'
};
const cityDetail = {
  'Big city': 'For example a capital or a large metro',
  'Smaller city': 'A university town or regional city'
};
const lifestyleDetail = {
  Budget: 'Shared room, cooking most meals, public transport',
  Moderate: 'Shared flat, some eating out',
  Comfortable: 'Own room or studio, eating out often'
};
const scholarshipDetail = {
  None: 'Plan to pay full fees',
  'A small award': 'About 10% off tuition',
  'A partial scholarship': 'About 25% off tuition',
  'A large scholarship': 'About 50% off tuition'
};

export function costTool(container, ctx) {
  const state = { country: ctx.shared.preset?.country || '', level: '', field: '', type: '', city: '', lifestyle: '', scholarship: '' };
  const preferred = ctx.model.destinations?.filter(name => destinations[name]) || [];
  const countryOptions = [...preferred, ...destinationNames.filter(name => !preferred.includes(name))]
    .map(name => [name, name, preferred.includes(name) ? 'In your answers' : '']);
  const steps = [
    { key: 'country', title: 'Where would you like to study?', options: countryOptions },
    { key: 'level', title: 'What will you study?', options: levels.map(level => [level, level, level === 'Undergraduate' ? 'Bachelor’s degree after Class 12' : 'Master’s degree after a bachelor’s']) },
    { key: 'field', title: 'Which field of study?', hint: 'Lab and clinical courses usually cost more.', options: courses.map(course => [course, course]) },
    { key: 'type', title: 'What type of university?', options: Object.entries(typeDetail).map(([value, detail]) => [value, value === 'Public' ? 'Public university' : 'Private university', detail]) },
    { key: 'city', title: 'What kind of city?', hint: 'Rent is the biggest part of living costs.', options: Object.entries(cityDetail).map(([value, detail]) => [value, value, detail]) },
    { key: 'lifestyle', title: 'How do you plan to live?', options: Object.keys(lifestyles).map(value => [value, value, lifestyleDetail[value]]) },
    { key: 'scholarship', title: 'Do you expect a scholarship?', hint: 'Most scholarships cover part of the tuition, not living costs.', options: Object.keys(scholarshipLevels).map(value => [value, value, scholarshipDetail[value]]) }
  ];

  const flow = wizard(container, steps, state, () => result(), () => ctx.track('tool_started', { tool: 'cost' }));

  function result() {
    const estimate = estimateCost(state);
    const data = destinations[state.country];
    const annualText = lakhRange(estimate.annual);
    const max = Math.max(...estimate.breakdown.map(([, [, high]]) => high));
    const mid = pair => (pair[0] + pair[1]) / 2;
    const band = budgetBands[ctx.model.budget];
    let fit = '';
    if (band) {
      const yearly = mid(estimate.award ? estimate.afterAward : estimate.annual) / 100000;
      fit = yearly <= band[1] ? 'This fits within the yearly budget in your answers.' :
        yearly <= band[1] * 1.25 ? 'This is a little above the yearly budget in your answers. A scholarship or loan could close the gap.' :
          'This is well above the yearly budget in your answers. A counsellor can suggest lower-cost options.';
    }
    container.innerHTML = `<div class="tool-result-card">
      ${roughLabel}
      <p class="result-kicker"><span>${escape(state.country)}</span> · <span>${escape(state.level)}</span> · <span>${escape(state.type)} university</span></p>
      <p class="result-figure"><span>About</span> <strong>${annualText}</strong> <span>per year</span></p>
      ${estimate.award ? `<p class="result-sub"><span>After the scholarship:</span> <strong>${lakhRange(estimate.afterAward)}</strong> <span>per year</span></p>` : ''}
      ${fit ? `<p class="result-fit">${fit}</p>` : ''}
      <h4>Yearly breakdown</h4>
      ${bars(estimate.breakdown.map(([label, pair]) => [label, mid(pair), lakhRange(pair)]), max)}
      <h4>One-time costs</h4>
      ${bars(estimate.oneTime.map(([label, value]) => [label, value, lakh(value)]), max)}
      <dl class="result-totals">
        <div><dt>Whole course</dt><dd><strong>${lakhRange(estimate.course)}</strong> <span>for</span> <span>${estimate.years}</span> <span>${estimate.years === 1 ? 'year' : 'years'}</span></dd></div>
        ${estimate.award ? `<div><dt>Whole course after the scholarship</dt><dd><strong>${lakhRange(estimate.courseAfterAward)}</strong></dd></div>` : ''}
      </dl>
      <h4>Scholarships to ask about</h4>
      <ul class="planner-list">${data.scholarships.filter(item => state.level === 'Postgraduate' || !item.includes('(postgraduate)')).map(item => `<li>${escape(item)}</li>`).join('')}</ul>
      <p class="tool-note">Uses ₹${rates[data.currency]} per ${data.currency} (${ratesUpdated}). Real fees depend on the university and course.</p>
      ${counsellorBlock('Get exact fees and scholarships for your profile', `
        <button class="button secondary" type="button" data-open-tool="loan">Check loan eligibility</button>`)}
      <button class="text-button" type="button" data-restart>Change my answers</button>
    </div>`;
    applyLanguage(container);
    container.querySelector('[data-restart]').onclick = () => flow.restart();
    connectCounsellor(container, ctx, 'cost');
    ctx.shared.cost = { amount: estimate.award ? estimate.courseAfterAward : estimate.course, years: estimate.years, country: state.country };
    ctx.record('cost', {
      note: `${state.country} · ${state.level} · ${state.field} · ${state.type} · ${state.city} · ${state.lifestyle} → ${annualText}/yr` +
        (estimate.award ? `, ${lakhRange(estimate.afterAward)}/yr with ${state.scholarship.toLowerCase()}` : ''),
      country: state.country, level: state.level, annual: annualText, course: lakhRange(estimate.course),
      scholarship: state.scholarship, fit: fit ? (fit.startsWith('This fits') ? 'fits' : 'above') : 'unknown'
    }, { destination: state.country, course: state.field });
  }
}
