import { applyLanguage } from '../language.js';
import { lakh, lakhRange } from './data.js';
import { roughLabel, counsellorBlock, connectCounsellor, numberField, selectField } from './ui.js';

// Rough planning assumptions, not any lender's terms.
const unsecuredLimit = { 'Top-ranked': 75, 'Well-ranked': 40, 'Other or not sure': 20 }; // lakh
const rateRange = { secured: [0.09, 0.11], unsecured: [0.105, 0.135] };
const tenureMonths = 120;

const emi = (principal, rate) => {
  const monthly = rate / 12;
  return principal * monthly / (1 - (1 + monthly) ** -tenureMonths);
};

export function assessLoan({ need, savings, income, emis, collateral, university, years }) {
  const loan = Math.max(0, need - savings) * 100000;
  if (!loan) return { verdict: 'none', loan };
  const secured = collateral !== 'None';
  const limit = unsecuredLimit[university] * 100000;
  const covered = secured || loan <= limit;
  const rates = rateRange[secured ? 'secured' : 'unsecured'];
  // Interest builds up during the course and a six-month grace period. Money is drawn year by year, so on average it is out for about half the course.
  const balances = rates.map(rate => loan * (1 + rate * (years / 2 + 0.5)));
  const payments = balances.map((balance, index) => Math.round(emi(balance, rates[index]) / 100) * 100);
  const available = Math.max(0, income - emis);
  const ratio = available ? payments[1] / available : Infinity;
  let verdict = 'work';
  if (covered && ratio <= 0.5) verdict = 'strong';
  else if ((covered && ratio <= 0.8) || (!covered && loan <= limit * 1.5 && ratio <= 0.5)) verdict = 'possible';
  return { verdict, loan, secured, covered, limit, rates, payments, ratio };
}

const verdictText = {
  strong: 'Looks likely. Your numbers fit what lenders usually look for.',
  possible: 'Possible. A lender may ask for collateral, a second co-applicant, or a smaller amount.',
  work: 'Needs work. Consider collateral, a lower-cost option, or more scholarship support first.',
  none: 'Your savings cover the cost you entered, so you may not need a loan.'
};

export function loanTool(container, ctx) {
  const cost = ctx.shared.cost;
  const suggested = cost ? Math.round((cost.amount[0] + cost.amount[1]) / 2 / 100000) : '';
  container.innerHTML = `<form class="tool-body" novalidate>
    ${cost ? `<p class="tool-note"><span>Filled in from your cost estimate for</span> <span>${cost.country}</span>.</p>` : ''}
    <div class="field-pair">${numberField('Total cost of the course (₹ lakh)', 'need', 'min="1" max="1000" step="any" required', suggested)}
    ${numberField('Family savings for it (₹ lakh)', 'savings', 'min="0" max="1000" step="any"', '')}</div>
    <div class="field-pair">${numberField('Parent or co-applicant monthly income (₹)', 'income', 'min="0" step="1000" required')}
    ${numberField('Existing monthly EMIs (₹)', 'emis', 'min="0" step="500"')}</div>
    <div class="field-pair">${selectField('Collateral you could offer', 'collateral', [['None', 'None'], ['Property', 'Property'], ['Deposit', 'Fixed deposit or other security']], 'None', '')}
    ${selectField('University ranking', 'university', Object.keys(unsecuredLimit), 'Other or not sure', '')}</div>
    ${numberField('Course length (years)', 'years', 'min="1" max="6" step="1" required', cost?.years || 4)}
    <p class="status" role="status" data-form-status></p>
    <button class="button secondary" type="submit">Check loan eligibility</button>
  </form>
  <div data-result></div>`;
  applyLanguage(container);
  const form = container.querySelector('form');
  form.addEventListener('submit', event => {
    event.preventDefault();
    const number = name => form.elements[name].valueAsNumber || 0;
    const values = { need: number('need'), savings: number('savings'), income: number('income'), emis: number('emis'),
      collateral: form.elements.collateral.value, university: form.elements.university.value, years: number('years') || 1 };
    const output = form.querySelector('[data-form-status]');
    output.classList.add('error');
    output.textContent = !values.need ? 'Enter the total cost of the course in lakh.' : !values.income ? 'Enter the co-applicant’s monthly income.' : '';
    applyLanguage(output);
    if (output.textContent) return;
    ctx.track('tool_started', { tool: 'loan' });
    const result = assessLoan(values);
    const target = container.querySelector('[data-result]');
    const rupees = value => `₹${value.toLocaleString('en-IN')}`;
    target.innerHTML = `<div class="tool-result-card" tabindex="-1">
      ${roughLabel}
      <p class="result-fit">${verdictText[result.verdict]}</p>
      ${result.verdict === 'none' ? '' : `<dl class="result-totals">
        <div><dt>Loan you may need</dt><dd><strong>${lakh(result.loan)}</strong></dd></div>
        <div><dt>Without collateral, lenders often go up to about</dt><dd><strong>${lakh(result.limit)}</strong></dd></div>
        <div><dt>Monthly repayment over 10 years</dt><dd><strong>${rupees(result.payments[0])}–${rupees(result.payments[1]).slice(1)}</strong></dd></div>
        <div><dt>Interest rate range used</dt><dd><strong>${(result.rates[0] * 100).toFixed(1)}–${(result.rates[1] * 100).toFixed(1)}%</strong></dd></div>
      </dl>
      <p class="tool-note">Repayments usually start 6–12 months after the course ends, and the student often repays from their salary.</p>
      <h4>Documents lenders usually ask for</h4>
      <ul class="planner-list"><li>Admission letter and fee schedule</li><li>Class 10 and 12 marksheets and test scores</li>
        <li>Co-applicant’s income proof and bank statements</li><li>KYC for student and co-applicant</li>
        ${result.secured ? '<li>Collateral papers and a valuation report</li>' : ''}</ul>`}
      ${counsellorBlock('Get matched with education loan options')}
    </div>`;
    applyLanguage(target);
    connectCounsellor(target, ctx, 'loan');
    target.firstElementChild.focus();
    ctx.record('loan', {
      note: result.verdict === 'none' ? 'Savings cover the cost' :
        `Needs ${lakh(result.loan)} · ${values.collateral === 'None' ? 'no collateral' : values.collateral} · ${values.university} · income ₹${values.income}/month → ${result.verdict}`,
      verdict: result.verdict, amount: lakhRange([result.loan, result.loan])
    }, { funding: result.verdict === 'none' ? '' : 'Education loan' });
  });
}
