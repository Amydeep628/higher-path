import { applyLanguage } from '../language.js';

export const escape = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);

const arrow = '<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12h15m-6-6 6 6-6 6"/></svg>';

export const roughLabel = '<p class="rough-label"><strong>Rough estimate</strong> <span>Based on our own averages, not official figures. A counsellor can confirm real numbers.</span></p>';

// The call to action every result ends with.
export function counsellorBlock(heading, extra = '') {
  return `<div class="tool-cta">
    <h4>${heading}</h4>
    <p>A counsellor can check exact options with you for free.</p>
    <div class="form-actions"><button class="button primary" type="button" data-talk>Talk to a counsellor ${arrow}</button>${extra}</div>
    <p class="status" role="status" data-talk-status></p>
  </div>`;
}

export function connectCounsellor(root, ctx, tool) {
  const talk = root.querySelector('[data-talk]');
  if (talk) talk.onclick = () => ctx.talk(tool, root.querySelector('[data-talk-status]'), talk);
  for (const link of root.querySelectorAll('[data-open-tool]')) {
    if (!ctx.canOpen(link.dataset.openTool)) link.remove();
    else link.onclick = () => ctx.open(link.dataset.openTool);
  }
}

// A one-question-per-screen journey. Each step is { key, title, hint, options: [[value, label, detail]] }.
// Steps with a skip(state) function returning true are passed over.
export function wizard(container, steps, state, done, onStart) {
  let index = 0;
  const visible = () => steps.filter(step => !step.skip?.(state));
  function render(focus = true) {
    const list = visible();
    const step = list[index];
    container.innerHTML = `<div class="wizard">
      <div class="wizard-progress"><span>Step ${index + 1} of ${list.length}</span>
        <span class="wizard-bar" aria-hidden="true"><span style="width:${Math.round(((index + 1) / list.length) * 100)}%"></span></span></div>
      <fieldset class="wizard-step"><legend><h4 tabindex="-1">${step.title}</h4></legend>
        ${step.hint ? `<p class="tool-note">${step.hint}</p>` : ''}
        <div class="wizard-options${step.options.length > 6 ? ' wide' : ''}">${step.options.map(([value, label, detail]) => `<button type="button" class="wizard-option"
          data-value="${escape(value)}" aria-pressed="${state[step.key] === value}"><strong>${label}</strong>${detail ? `<small>${detail}</small>` : ''}</button>`).join('')}</div>
      </fieldset>
      ${index ? '<button class="text-button" type="button" data-wizard-back>Back</button>' : ''}
    </div>`;
    applyLanguage(container);
    for (const option of container.querySelectorAll('.wizard-option')) {
      option.onclick = () => {
        if (!index) onStart?.();
        state[step.key] = option.dataset.value;
        index++;
        if (index >= visible().length) {
          index = visible().length - 1;
          done(state, () => render());
        } else render();
      };
    }
    const back = container.querySelector('[data-wizard-back]');
    if (back) back.onclick = () => { index--; render(); };
    if (focus) container.querySelector('h4').focus({ preventScroll: true });
  }
  render(false);
  return { restart: () => { index = 0; render(); } };
}

export function bars(rows, max) {
  return `<ul class="cost-bars">${rows.map(([label, value, text]) => `<li><span>${label}</span><strong>${text}</strong>
    <span class="cost-bar" aria-hidden="true"><span style="width:${Math.max(2, Math.round((value / Math.max(max, 1)) * 100))}%"></span></span></li>`).join('')}</ul>`;
}

export function numberField(label, name, attributes = '', value = '') {
  return `<label class="field"><span>${label}</span><input type="number" name="${name}" inputmode="decimal" value="${escape(value)}" ${attributes}></label>`;
}

export function selectField(label, name, options, selected = '', placeholder = 'Choose an option') {
  return `<label class="field"><span>${label}</span><select name="${name}">
    ${placeholder ? `<option value="">${placeholder}</option>` : ''}
    ${options.map(item => {
      const [value, text] = Array.isArray(item) ? item : [item, item];
      return `<option value="${escape(value)}"${String(selected) === String(value) ? ' selected' : ''}>${escape(text)}</option>`;
    }).join('')}</select></label>`;
}
