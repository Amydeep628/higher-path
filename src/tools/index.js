import { costTool } from './cost.js';
import { careerTool } from './career.js';
import { eligibilityTool } from './eligibility.js';
import { explorerTool } from './explorer.js';
import { quizTool } from './quiz.js';
import { gradesTool } from './grades.js';
import { loanTool } from './loan.js';
import { readInterest, updateInterest } from './interest.js';
import { applyLanguage } from '../language.js';
import { escape } from './ui.js';
import './hindi.js';

export const tools = {
  career: ['Career explorer', 'Guidance for your stage: discover in Classes 8–10, decide in 11–12, or prepare in college.', careerTool],
  cost: ['Cost & scholarship estimator', 'A step-by-step rough budget in rupees, with scholarships to ask about.', costTool],
  eligibility: ['Eligibility checker', 'See where your Class 12 marks could take you.', eligibilityTool],
  explorer: ['Country & course explorer', 'Browse, shortlist, and compare destinations and courses.', explorerTool],
  quiz: ['Career interest quiz', 'Eight quick questions to find the field that suits you.', quizTool],
  grades: ['CGPA & GPA calculator', 'Convert CGPA to percentage, or percentage to a 4.0 GPA.', gradesTool],
  loan: ['Education loan check', 'See whether an education loan could cover the gap.', loanTool]
};

export const resources = [
  ['checklist', 'Study abroad checklist', 'Every step from shortlist to visa.', '/guide.html'],
  ['comparison', 'Country comparison guide', 'Costs, course length, and work rights side by side.', '/resources/comparison.html'],
  ['sop', 'SOP and essay tips', 'How to write a statement that stands out.', '/resources/sop.html'],
  ['english', 'IELTS and TOEFL roadmap', 'A 12-week plan for your English test.', '/resources/english.html'],
  ['report', 'My profile report', 'Your tool results and the universities to research next.', '/resources/report.html']
];

// Shared by every tool. ui comes from app.js: { school, model, lead(), post, track, embedded hooks }.
export function toolContext(ui, hooks = {}) {
  const slug = ui.school.slug;
  const send = signals => {
    if (ui.lead()) ui.post('/api/signals', { signals }).catch(() => {});
  };
  const applyPrefill = prefill => {
    const model = ui.model;
    if (prefill.destination && !model.destinations.includes(prefill.destination)) model.destinations.push(prefill.destination);
    if (prefill.course) model.course = prefill.course;
    if (prefill.funding && !model.funding) model.funding = prefill.funding;
    hooks.prefill?.(prefill);
  };
  const explorerSignal = data => ({ tool: 'explorer', summary: {
    note: `Viewed ${data.viewed.join(', ') || 'none'}; shortlisted ${data.shortlist.join(', ') || 'none'}`,
    viewed: data.viewed.slice(0, 12), shortlist: data.shortlist.slice(0, 12)
  } });
  const ctx = {
    model: ui.model,
    shared: ui.shared,
    track: ui.track,
    interest: () => readInterest(slug),
    record(tool, summary, prefill = {}) {
      updateInterest(slug, data => {
        data.results[tool] = { summary, at: new Date().toISOString() };
        if (prefill.destination && !data.prefill.destinations?.includes(prefill.destination)) {
          data.prefill.destinations = [...(data.prefill.destinations || []), prefill.destination].slice(-6);
        }
        if (prefill.course) data.prefill.course = prefill.course;
        if (prefill.funding) data.prefill.funding = prefill.funding;
      });
      applyPrefill(prefill);
      ui.track('tool_completed', { tool });
      send([{ tool, summary }]);
    },
    view(name) {
      updateInterest(slug, data => { if (!data.viewed.includes(name)) data.viewed = [...data.viewed, name].slice(-12); });
      ui.track('explorer_viewed', { item: name });
    },
    toggleShortlist(name) {
      let added;
      const data = updateInterest(slug, store => {
        added = !store.shortlist.includes(name);
        store.shortlist = added ? [...store.shortlist, name] : store.shortlist.filter(item => item !== name);
        if (added && !store.prefill.destinations?.includes(name)) store.prefill.destinations = [...(store.prefill.destinations || []), name].slice(-6);
      });
      if (added) applyPrefill({ destination: name });
      ui.track('explorer_shortlist', { item: name, added });
      send([explorerSignal(data)]);
      return added;
    },
    canOpen: key => hooks.canOpen ? hooks.canOpen(key) : Object.hasOwn(tools, key),
    open: key => hooks.open ? hooks.open(key) : ui.openTool(key),
    async talk(tool, output, button) {
      ui.track('counsellor_cta', { tool });
      if (hooks.talk) return hooks.talk(tool);
      if (!ui.lead()) {
        updateInterest(slug, data => { data.results.counsellor = { summary: { note: `Asked for a counsellor from the ${tool} tool`, from: tool }, at: new Date().toISOString() }; });
        location.href = `/s/${encodeURIComponent(slug)}/abroad?from=${encodeURIComponent(tool)}`;
        return;
      }
      button.disabled = true;
      try {
        const result = await ui.post('/api/signals', { signals: [{ tool: 'counsellor', summary: { note: `Asked for a counsellor from the ${tool} tool`, from: tool } }], callback: true });
        output.classList.remove('error');
        output.innerHTML = `<span>${result.callback === 'existing' ? 'Your counsellor already has your request and will see this result too.' :
          'Thanks. A counsellor will call you about this.'}</span> <button class="text-button" type="button" data-pick-time>Pick a time instead</button>`;
        applyLanguage(output);
        output.querySelector('[data-pick-time]').onclick = () => ui.openHandoff();
      } catch (error) {
        output.classList.add('error');
        output.textContent = error.message;
        applyLanguage(output);
      } finally {
        button.disabled = false;
      }
    }
  };
  return ctx;
}

export function mountTool(key, container, ctx) {
  tools[key][2](container, ctx);
}

export function hubContent(ui) {
  const lead = ui.lead();
  const done = readInterest(ui.school.slug).results;
  return `<div class="tools-grid">${Object.entries(tools).map(([key, [title, description]]) => `<a class="tool-card" href="${ui.toolLink(key)}" data-tool-link="${key}">
      <strong>${title}</strong><small>${description}</small>${done[key] ? '<span class="tool-done">Done</span>' : ''}</a>`).join('')}</div>
    <h2 class="tools-heading">Free resources</h2>
    <p class="subtext">${lead ? 'Unlocked with your profile. Open any guide and save it as a PDF.' : 'Unlock all five with a free 2-minute profile.'}</p>
    <ul class="resource-list">${resources.map(([key, title, description, href]) => `<li>
      ${lead ? `<a href="${href}" target="_blank" rel="noopener" data-resource="${key}"><strong>${title}</strong><small>${description}</small></a>` :
        `<button type="button" data-locked="${key}"><strong>${title}</strong><small>${description}</small><span class="lock">Locked</span></button>`}
    </li>`).join('')}</ul>`;
}

export function connectHub(root, ui) {
  for (const button of root.querySelectorAll('[data-locked]')) {
    button.onclick = () => {
      ui.track('resource_locked', { resource: button.dataset.locked });
      location.href = `/s/${encodeURIComponent(ui.school.slug)}/abroad?from=resources`;
    };
  }
  for (const link of root.querySelectorAll('[data-resource]')) link.addEventListener('click', () => ui.track('resource_opened', { resource: link.dataset.resource }));
}

export const toolTitle = key => escape(tools[key]?.[0] || '');
