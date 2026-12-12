import { applyLanguage } from '../language.js';
import { counsellorBlock, connectCounsellor, numberField } from './ui.js';

// A common rule of thumb for Indian percentages on a 4.0 scale. Universities and credential
// evaluators use their own methods, so the result is labelled as rough.
const gpaTable = [[90, 4.0], [80, 3.7], [70, 3.3], [60, 3.0], [50, 2.5], [40, 2.0], [0, 1.0]];
export const percentToGpa = percent => gpaTable.find(([min]) => percent >= min)[1];
export const cgpaToPercent = cgpa => cgpa * 9.5;

const modes = [
  ['cgpa', 'CGPA to percentage'],
  ['gpa', 'Percentage to 4.0 GPA'],
  ['average', 'Average of terms']
];

const termRow = () => `<div class="field-pair grade-row">
  ${numberField('Term GPA or CGPA', 'points', 'min="0" max="10" step="any"')}
  ${numberField('Credits (optional)', 'credits', 'min="1" max="1000" step="1" placeholder="1"')}
</div>`;

export function gradesTool(container, ctx) {
  let mode = 'cgpa';
  function render() {
    container.innerHTML = `<div class="tabs" role="tablist">${modes.map(([key, label]) =>
      `<button type="button" role="tab" data-mode="${key}" aria-selected="${mode === key}">${label}</button>`).join('')}</div>
    <form class="tool-body" novalidate>
      ${mode === 'cgpa' ? `${numberField('CGPA on a 10-point scale', 'cgpa', 'min="0" max="10" step="any" required')}
        <p class="tool-note">Uses the CBSE method: CGPA × 9.5.</p>` : ''}
      ${mode === 'gpa' ? numberField('Percentage', 'percent', 'min="0" max="100" step="any" required') : ''}
      ${mode === 'average' ? `<div data-rows>${termRow().repeat(2)}</div>
        <button class="text-button" type="button" data-add-row>Add a term</button>` : ''}
      <button class="button secondary" type="submit">Calculate</button>
      <p class="status" role="status" data-grade-status></p>
    </form>
    <div data-grade-result></div>`;
    applyLanguage(container);
    const form = container.querySelector('form');
    const add = form.querySelector('[data-add-row]');
    if (add) add.onclick = () => {
      const rows = form.querySelector('[data-rows]');
      rows.insertAdjacentHTML('beforeend', termRow());
      applyLanguage(rows);
      rows.lastElementChild.querySelector('input').focus();
    };
    form.addEventListener('submit', event => {
      event.preventDefault();
      const output = form.querySelector('[data-grade-status]');
      output.classList.add('error');
      output.textContent = '';
      let figure;
      let detail;
      let note;
      if (mode === 'cgpa') {
        const cgpa = form.elements.cgpa.valueAsNumber;
        if (!(cgpa >= 0 && cgpa <= 10)) output.textContent = 'Enter a CGPA between 0 and 10.';
        else {
          figure = `${cgpaToPercent(cgpa).toFixed(1)}%`;
          detail = 'Equivalent percentage';
          note = `CGPA ${cgpa} → ${figure}`;
        }
      } else if (mode === 'gpa') {
        const percent = form.elements.percent.valueAsNumber;
        if (!(percent >= 0 && percent <= 100)) output.textContent = 'Enter a percentage between 0 and 100.';
        else {
          figure = `${percentToGpa(percent).toFixed(1)} / 4.0`;
          detail = 'Rough GPA on a 4.0 scale';
          note = `${percent}% → GPA ${figure}`;
        }
      } else {
        let total = 0;
        let weight = 0;
        for (const row of form.querySelectorAll('.grade-row')) {
          const points = row.querySelector('[name=points]').valueAsNumber;
          const credits = row.querySelector('[name=credits]').valueAsNumber || 1;
          if (Number.isNaN(points)) continue;
          total += points * credits;
          weight += credits;
        }
        if (!weight) output.textContent = 'Enter at least one term.';
        else {
          figure = (total / weight).toFixed(2);
          detail = 'Credit-weighted average';
          note = `Average of terms ${figure}`;
        }
      }
      applyLanguage(output);
      if (!figure) return;
      const target = container.querySelector('[data-grade-result]');
      target.innerHTML = `<div class="tool-result-card"><p class="result-kicker">${detail}</p><p class="result-figure"><strong>${figure}</strong></p>
        <p class="tool-note">A rough conversion. Universities and credential services such as WES may convert grades differently.</p>
        ${counsellorBlock('Find out how universities will read your grades', `
          <button class="button secondary" type="button" data-open-tool="eligibility">Check my eligibility</button>`)}</div>`;
      applyLanguage(target);
      connectCounsellor(target, ctx, 'grades');
      ctx.track('tool_started', { tool: 'grades' });
      ctx.record('grades', { note, result: figure });
    });
  }
  container.addEventListener('click', event => {
    const tab = event.target.closest('[data-mode]');
    if (!tab) return;
    mode = tab.dataset.mode;
    render();
    container.querySelector(`[data-mode=${mode}]`).focus();
  });
  render();
}
