import { destinations, destinationNames, fieldInfo, typicalCost, lakhRange, budgetBands } from './data.js';
import { budgets } from '../options.js';
import { applyLanguage } from '../language.js';
import { roughLabel, counsellorBlock, connectCounsellor, escape, selectField } from './ui.js';

// Separate spans so each item can be translated on its own.
const spans = items => items.map(item => `<span>${escape(item)}</span>`).join(', ');

const fields = Object.keys(fieldInfo);

export function explorerTool(container, ctx) {
  const filters = { field: ctx.model.course && fieldInfo[ctx.model.course] ? ctx.model.course : '', budget: '' };
  let tab = 'countries';

  function shortlist() {
    return ctx.interest().shortlist;
  }

  function countryCards() {
    const band = budgetBands[filters.budget];
    const list = destinationNames.filter(name => {
      const data = destinations[name];
      if (filters.field && !data.strengths.includes(filters.field)) return false;
      if (band && typicalCost(name)[0] / 100000 > band[1]) return false;
      return true;
    });
    if (!list.length) return '<p class="tool-note">No destinations match these filters. Try a different budget.</p>';
    const saved = shortlist();
    return `<ul class="explore-cards">${list.map(name => {
      const data = destinations[name];
      return `<li class="explore-card"><h4>${escape(name)}</h4>
        <p>${escape(data.blurb)}</p>
        <p class="explore-cost"><span>Typical yearly cost</span> <strong>${lakhRange(typicalCost(name))}</strong></p>
        <details data-country="${escape(name)}"><summary>More about studying here</summary>
          <dl class="explore-facts">
            <div><dt>Bachelor’s length</dt><dd><span>${data.years.Undergraduate}</span> <span>years</span></dd></div>
            <div><dt>Intakes</dt><dd>${escape(data.intakes)}</dd></div>
            <div><dt>Teaching language</dt><dd>${escape(data.language)}</dd></div>
            <div><dt>Work after study</dt><dd>${escape(data.work)}</dd></div>
            <div><dt>Popular fields</dt><dd>${spans(data.strengths)}</dd></div>
          </dl>
          <button class="text-button" type="button" data-cost="${escape(name)}">Estimate my costs here</button>
        </details>
        <button class="button secondary shortlist-button" type="button" data-shortlist="${escape(name)}" aria-pressed="${saved.includes(name)}">
          ${saved.includes(name) ? 'Shortlisted' : 'Add to shortlist'}</button>
      </li>`;
    }).join('')}</ul>`;
  }

  function courseCards() {
    return `<ul class="explore-cards">${fields.map(field => {
      const info = fieldInfo[field];
      const places = destinationNames.filter(name => destinations[name].strengths.includes(field)).slice(0, 5);
      return `<li class="explore-card"><h4>${escape(field)}</h4><p>${escape(info.blurb)}</p>
        <p class="tool-note">${escape(info.subjects)}</p>
        <details data-field="${escape(field)}"><summary>Careers and destinations</summary>
          <dl class="explore-facts"><div><dt>Careers</dt><dd>${spans(info.careers)}</dd></div>
          <div><dt>Popular destinations</dt><dd>${spans(places)}</dd></div></dl>
        </details>
        <button class="button secondary" type="button" data-use-field="${escape(field)}" aria-pressed="${ctx.model.course === field}">
          ${ctx.model.course === field ? 'Interested' : 'This interests me'}</button></li>`;
    }).join('')}</ul>`;
  }

  function compare() {
    const saved = shortlist().filter(name => destinations[name]).slice(0, 3);
    if (saved.length < 2) return '<p class="tool-note">Shortlist two or three destinations to compare them side by side.</p>';
    const rows = [
      ['Typical yearly cost', name => lakhRange(typicalCost(name))],
      ['Bachelor’s length', name => `${destinations[name].years.Undergraduate} years`],
      ['Intakes', name => destinations[name].intakes],
      ['Work after study', name => destinations[name].work],
      ['Teaching language', name => destinations[name].language]
    ];
    return `<div class="table-wrap"><table class="compare-table"><thead><tr><th scope="col"><span class="visually-hidden">Measure</span></th>
      ${saved.map(name => `<th scope="col">${escape(name)}</th>`).join('')}</tr></thead>
      <tbody>${rows.map(([label, value]) => `<tr><th scope="row">${label}</th>${saved.map(name => `<td>${escape(value(name))}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  }

  function render() {
    const count = shortlist().length;
    container.innerHTML = `<div class="explorer">
      <div class="tabs" role="tablist">
        <button type="button" role="tab" data-tab="countries" aria-selected="${tab === 'countries'}">Countries</button>
        <button type="button" role="tab" data-tab="courses" aria-selected="${tab === 'courses'}">Courses</button>
        <button type="button" role="tab" data-tab="compare" aria-selected="${tab === 'compare'}"><span>Compare</span> <span>(${count})</span></button>
      </div>
      ${tab === 'countries' ? `<div class="field-pair">${selectField('Field of study', 'field', fields, filters.field, 'All fields')}
        ${selectField('Yearly budget', 'budget', budgets.filter(item => budgetBands[item]), filters.budget, 'Any budget')}</div>
        ${roughLabel}${countryCards()}` : tab === 'courses' ? courseCards() : compare()}
      <p class="status" role="status" data-explorer-status></p>
      ${count ? counsellorBlock('Turn your shortlist into a plan') : ''}
    </div>`;
    applyLanguage(container);
    connectCounsellor(container, ctx, 'explorer');
  }

  container.addEventListener('change', event => {
    if (event.target.name in filters) {
      filters[event.target.name] = event.target.value;
      render();
      container.querySelector(`[name=${event.target.name}]`).focus();
    }
  });
  container.addEventListener('toggle', event => {
    const name = event.target.dataset?.country || event.target.dataset?.field;
    if (name && event.target.open) ctx.view(name);
  }, true);
  container.addEventListener('click', event => {
    const tabButton = event.target.closest('[data-tab]');
    const shortlistButton = event.target.closest('[data-shortlist]');
    const fieldButton = event.target.closest('[data-use-field]');
    const costButton = event.target.closest('[data-cost]');
    if (tabButton) {
      tab = tabButton.dataset.tab;
      render();
      container.querySelector(`[data-tab=${tab}]`).focus();
    } else if (shortlistButton) {
      const name = shortlistButton.dataset.shortlist;
      const added = ctx.toggleShortlist(name);
      render();
      container.querySelector(`[data-shortlist="${CSS.escape(name)}"]`)?.focus();
      const output = container.querySelector('[data-explorer-status]');
      output.textContent = added ? 'Added to your shortlist.' : 'Removed from your shortlist.';
      applyLanguage(output);
    } else if (fieldButton) {
      ctx.record('field', { note: `Interested in ${fieldButton.dataset.useField}`, field: fieldButton.dataset.useField }, { course: fieldButton.dataset.useField });
      render();
      container.querySelector(`[data-use-field="${CSS.escape(fieldButton.dataset.useField)}"]`)?.focus();
    } else if (costButton) {
      ctx.shared.preset = { country: costButton.dataset.cost };
      if (ctx.canOpen('cost')) ctx.open('cost');
    }
  });
  render();
}
