import { evaluationTitles, evaluationTools, connectEvaluations } from './evaluation.js';
import { applyLanguage } from './language.js';
import { toolContext, mountTool } from './tools/index.js';

// Orbit panel id suffix → [short label, title, hint, tool key in src/tools].
const toolInfo = {
  explore: ['Explore', 'Country & course explorer', 'Countries and courses', 'explorer'],
  cost: ['Costs', 'Cost & scholarship estimator', 'Budget and scholarships', 'cost'],
  check: ['Eligibility', 'Eligibility checker', 'Where your marks fit', 'eligibility'],
  interest: ['Interests', 'Career interest quiz', 'Find fields you’ll enjoy', 'quiz']
};
const panelFor = Object.fromEntries(Object.entries(toolInfo).map(([panel, info]) => [info[3], panel]));

function tool(key) {
  const [, title] = toolInfo[key];
  return `<section class="tool" id="tool-${key}" aria-labelledby="tool-title-${key}" hidden>
    <h3 id="tool-title-${key}">${title}</h3>
    <div class="tool-host" data-mount="${toolInfo[key][3]}"></div>
  </section>`;
}

let motionPreference;

const nativeOptions = [
  ['stream', 'Stream Quiz', 'Compare school streams'],
  ['career', 'Career Explorer', 'Guidance for your stage'],
  ['destination', 'Destination Matcher', 'Find a budget fit']
];

export function guidanceOrbit(progress) {
  const orbitOptions = [
    ...nativeOptions.map(([key, label, hint]) => [`evaluation-${key}`, label, evaluationTitles[key], hint]),
    ...Object.entries(toolInfo).map(([key, [label, title, hint]]) => [`tool-${key}`, label, title, hint])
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
    ${Object.keys(toolInfo).map(tool).join('')}
    </div>
    <div class="guidance-dialog-actions">
      <button class="button primary" type="button" data-goals>Enter study goals</button>
      <button class="button secondary" type="button" data-review>Skip to review</button>
    </div>
  </dialog>`;
}

export function connectGuidance(root, answers, transitions, ui) {
  connectEvaluations(root, answers);
  const answerFields = answers.elements;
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
      openPanel(trigger.dataset.toolPanel);
    });
  }
  for (const button of root.querySelectorAll('[data-goals]')) button.onclick = transitions.goals;
  root.querySelector('[data-orbit-back]').onclick = transitions.back;
  dialog.querySelector('[data-review]').onclick = transitions.review;

  function openPanel(id) {
    for (const panel of content.children) panel.hidden = panel.id !== id;
    if (!dialog.open) dialog.showModal();
    content.scrollTop = 0;
  }

  // The shared tools fill in the study goal answers as the student uses them.
  const ctx = toolContext(ui, {
    prefill(prefill) {
      if (prefill.destination) {
        const option = [...answerFields.destinations].find(input => input.value === prefill.destination);
        if (option && !option.checked) {
          option.checked = true;
          option.dispatchEvent(new Event('change', { bubbles: true }));
        }
      }
      for (const [key, field] of [['course', 'course'], ['funding', 'funding']]) {
        if (prefill[key] && answerFields[field] && (key === 'course' || !answerFields[field].value)) {
          answerFields[field].value = prefill[key];
          answerFields[field].dispatchEvent(new Event('change', { bubbles: true }));
        }
      }
    },
    canOpen: key => key === 'career' || Object.hasOwn(panelFor, key),
    open(key) {
      const host = content.querySelector(`[data-mount="${key}"]`);
      mountTool(key, host, ctx);
      openPanel(key === 'career' ? 'evaluation-career' : `tool-${panelFor[key]}`);
    },
    talk() {
      dialog.close();
      transitions.review();
    }
  });
  for (const host of content.querySelectorAll('[data-mount]')) mountTool(host.dataset.mount, host, ctx);
}
