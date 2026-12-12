import { destinations, destinationNames, fieldInfo } from './data.js';
import { applyLanguage } from '../language.js';
import { counsellorBlock, connectCounsellor, escape } from './ui.js';

const E = 'Engineering & Technology';
const B = 'Business & Economics';
const H = 'Health & Medicine';
const A = 'Art & Design';
const S = 'Sciences';
const U = 'Humanities';

// Each answer adds a point to one field.
export const quizQuestions = [
  ['A free Saturday. What sounds best?', [['Building or fixing a gadget, or coding', E], ['Running a stall or planning a small business', B], ['Drawing, filming, or designing something', A], ['Reading or debating about people and society', U]]],
  ['Which school project would you pick?', [['A science experiment', S], ['A survey on a health topic', H], ['A business plan', B], ['A poster or short film', A]]],
  ['What do friends ask you for help with?', [['Maths or tech problems', E], ['Listening and giving advice', U], ['Making things look good', A], ['Explaining how the body or nature works', S]]],
  ['Which news story would you read first?', [['A new medical treatment', H], ['A space or climate discovery', S], ['A start-up raising money', B], ['A new phone or electric car', E]]],
  ['Which subject do you enjoy most?', [['Physics or Maths', E], ['Biology or Chemistry', H], ['Economics or Accountancy', B], ['History, English, or Psychology', U]]],
  ['What kind of work day appeals to you?', [['In a lab or field, testing ideas', S], ['In a studio, creating', A], ['Helping patients or clients', H], ['In meetings, making decisions', B]]],
  ['Which problem would you most like to solve?', [['Making cities greener', S], ['Making apps easier to use', A], ['Getting care to more people', H], ['Making the justice system fairer', U]]],
  ['What would you like to be known for?', [['Inventing something useful', E], ['Building a successful company', B], ['Changing how people think', U], ['Making a scientific discovery', S]]]
];

export function quizTool(container, ctx) {
  const answers = [];
  let position = 0;

  function render() {
    if (position === quizQuestions.length) return result();
    const [question, options] = quizQuestions[position];
    container.innerHTML = `<div class="wizard">
      <div class="wizard-progress"><span>Question ${position + 1} of ${quizQuestions.length}</span>
        <span class="wizard-bar" aria-hidden="true"><span style="width:${Math.round(((position + 1) / quizQuestions.length) * 100)}%"></span></span></div>
      <h4 tabindex="-1">${question}</h4>
      <div class="wizard-options">${options.map(([label], index) => `<button type="button" class="wizard-option" data-answer="${index}"
        aria-pressed="${answers[position] === index}"><strong>${label}</strong></button>`).join('')}</div>
      ${position ? '<button class="text-button" type="button" data-previous>Previous question</button>' : ''}
    </div>`;
    applyLanguage(container);
    for (const button of container.querySelectorAll('[data-answer]')) {
      button.onclick = () => {
        if (!position) ctx.track('tool_started', { tool: 'quiz' });
        answers[position] = Number(button.dataset.answer);
        position++;
        render();
      };
    }
    const previous = container.querySelector('[data-previous]');
    if (previous) previous.onclick = () => { position--; render(); };
    if (position) container.querySelector('h4').focus({ preventScroll: true });
  }

  function result() {
    const scores = Object.fromEntries(Object.keys(fieldInfo).map(field => [field, 0]));
    answers.forEach((answer, index) => { scores[quizQuestions[index][1][answer][1]]++; });
    const ranked = Object.entries(scores).sort((a, b) => b[1] - a[1]);
    const [top, second] = ranked;
    const showSecond = second[1] >= top[1] - 1 && second[1] > 0;
    const places = field => destinationNames.filter(name => destinations[name].strengths.includes(field)).slice(0, 4);
    const card = ([field]) => `<div class="evaluation-item"><h4>${escape(field)}</h4><p>${escape(fieldInfo[field].blurb)}</p>
      <dl class="explore-facts"><div><dt>Careers to explore</dt><dd>${fieldInfo[field].careers.map(item => `<span>${escape(item)}</span>`).join(', ')}</dd></div>
      <div><dt>Popular destinations</dt><dd>${places(field).map(item => `<span>${escape(item)}</span>`).join(', ')}</dd></div></dl></div>`;
    container.innerHTML = `<div class="tool-result-card">
      <p class="rough-label"><strong>A starting point</strong> <span>A short quiz, not a full career test.</span></p>
      <p class="result-kicker">Your strongest interest</p>
      <p class="result-figure"><strong>${escape(top[0])}</strong></p>
      ${card(top)}
      ${showSecond ? `<p class="result-kicker">Also worth a look</p>${card(second)}` : ''}
      ${counsellorBlock('Talk through your result with a counsellor', `
        <button class="button secondary" type="button" data-open-tool="eligibility">Check my eligibility</button>`)}
      <button class="text-button" type="button" data-retake>Retake the quiz</button>
    </div>`;
    applyLanguage(container);
    connectCounsellor(container, ctx, 'quiz');
    container.querySelector('[data-retake]').onclick = () => { answers.length = 0; position = 0; render(); };
    ctx.record('quiz', {
      note: `Top interest ${top[0]}${showSecond ? `, also ${second[0]}` : ''}`, top: top[0], second: showSecond ? second[0] : ''
    }, { course: top[0] });
  }
  render();
}
