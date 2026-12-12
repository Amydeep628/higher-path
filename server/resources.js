import { destinations, destinationNames, typicalCost, lakhRange, ratesUpdated } from '../src/tools/data.js';

// Free guides unlocked by a submitted profile. Served by the API so the lead session is checked.
export const resourceKeys = ['comparison', 'sop', 'english', 'report'];

const escape = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);

const page = (title, body, schoolName) => `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${escape(title)} | Higher Path by ReckonIT Edu</title>
  <style>
    body{margin:0;font-family:system-ui,-apple-system,"Segoe UI",sans-serif;color:#173634;background:#f1f8f7;line-height:1.55}
    main{max-width:46rem;margin:0 auto;padding:2rem 1.25rem 3rem}
    .wordmark{display:flex;gap:.75rem;align-items:center;color:inherit;text-decoration:none;font-weight:700}
    .wordmark small{display:block;font-weight:400;font-size:.8rem}
    h1{font-size:1.75rem;margin:1.5rem 0 .5rem} h2{font-size:1.2rem;margin:1.6rem 0 .4rem}
    li{margin:.45rem 0}
    .partner,.note{color:#4a6765;font-size:.9rem}
    .rough{display:inline-block;background:#fff4d6;color:#6b4e00;border-radius:6px;padding:.15rem .5rem;font-size:.8rem;font-weight:700}
    .table{overflow-x:auto} table{border-collapse:collapse;width:100%;font-size:.88rem;background:#fff}
    th,td{border:1px solid #d7e4e1;padding:.5rem;text-align:left;vertical-align:top} thead th{background:#e7f2f0}
    .cta{margin-top:2rem;padding:1rem;border-radius:12px;background:#e7f2f0}
    @media print{body{background:#fff}.cta a{color:inherit}}
  </style>
</head>
<body>
  <main>
    <a href="/" class="wordmark"><img src="/reckonitedu-logo.jpeg" width="44" height="44" alt=""><span>Higher Path<small>by ReckonIT Edu</small></span></a>
    <h1>${escape(title)}</h1>
    ${schoolName ? `<p class="partner">In association with ${escape(schoolName)}</p>` : ''}
    ${body}
    <p class="cta"><strong>Want help with this?</strong> Message your Higher Path counsellor or book a free session from the student page.</p>
    <p class="note">Use your browser’s Print option to save a PDF copy.</p>
  </main>
</body>
</html>`;

function comparison() {
  const rows = destinationNames.map(name => {
    const data = destinations[name];
    return `<tr><th scope="row">${escape(name)}</th><td>${lakhRange(typicalCost(name))}</td>
      <td>${data.years.Undergraduate} years / ${data.years.Postgraduate} ${data.years.Postgraduate === 1 ? 'year' : 'years'}</td>
      <td>${escape(data.intakes)}</td><td>${escape(data.work)}</td><td>${escape(data.language)}</td></tr>`;
  }).join('');
  return `<p><span class="rough">Rough figures</span> Yearly cost is our own estimate for a public university in a big city at a moderate lifestyle,
    including tuition, living costs, and insurance (exchange rates from ${ratesUpdated}). Real costs vary by university and course.</p>
    <div class="table"><table><thead><tr><th scope="col">Destination</th><th scope="col">Typical yearly cost</th><th scope="col">Bachelor’s / master’s length</th>
    <th scope="col">Intakes</th><th scope="col">Work after study</th><th scope="col">Teaching language</th></tr></thead><tbody>${rows}</tbody></table></div>
    <h2>Things to know</h2>
    <ul>${destinationNames.map(name => `<li><strong>${escape(name)}:</strong> ${escape(destinations[name].note)}</li>`).join('')}</ul>
    <p class="note">Visa and work rules change often. Check the official immigration website or ask your counsellor before you decide.</p>`;
}

const sop = `<p>A statement of purpose (SOP) or personal statement tells a university why you want this course and why you are ready for it.</p>
  <h2>Before you write</h2>
  <ul><li>Read the course page and note two or three modules or projects that excite you.</li>
    <li>List moments that led you to this subject: a class, a project, a book, a competition, or a problem you noticed.</li>
    <li>Check the length limit. UCAS allows 4,000 characters; many universities ask for 500–1,000 words.</li></ul>
  <h2>A simple structure</h2>
  <ol><li><strong>Opening:</strong> a specific moment or question that shows your interest, not a famous quote.</li>
    <li><strong>What you have done:</strong> subjects, projects, reading, internships, or competitions, and what each taught you.</li>
    <li><strong>Why this course:</strong> link your interests to what the course teaches.</li>
    <li><strong>Why you will do well:</strong> skills such as teamwork, independence, or problem solving, with examples.</li>
    <li><strong>Where you are heading:</strong> a realistic goal for after the degree.</li></ol>
  <h2>Common mistakes</h2>
  <ul><li>Listing achievements without saying what you learned.</li><li>Writing about the country more than the course.</li>
    <li>Using the same statement for very different courses.</li><li>Copying samples from the internet. Universities check for this.</li></ul>
  <h2>Final checks</h2>
  <ul><li>Ask a teacher to read it for clarity.</li><li>Read it aloud to catch mistakes.</li><li>Keep every sentence about you.</li></ul>`;

const english = `<p>Most universities accept IELTS Academic, TOEFL iBT, PTE Academic, or the Duolingo English Test. Check which tests and scores each course accepts before you book.</p>
  <h2>Typical scores</h2>
  <ul><li>Undergraduate: IELTS 6.0–6.5 overall, or TOEFL iBT 80–90.</li><li>Top-ranked universities: IELTS 7.0 or more, or TOEFL iBT 100 or more.</li>
    <li>Some courses also set a minimum for each section, often 5.5–6.5.</li></ul>
  <h2>A 12-week plan</h2>
  <ol><li><strong>Weeks 1–2:</strong> take a free practice test from the official test website. Note your weakest section.</li>
    <li><strong>Weeks 3–6:</strong> practise each section three times a week. Read an English news article daily and summarise it in writing.</li>
    <li><strong>Weeks 7–9:</strong> do timed practice. Record your speaking answers and listen back.</li>
    <li><strong>Weeks 10–11:</strong> take two full mock tests under exam conditions and review every mistake.</li>
    <li><strong>Week 12:</strong> rest, revise your notes, and check test-day rules and ID requirements.</li></ol>
  <h2>When to take it</h2>
  <p>Aim to have your score at least two months before your first application deadline, so you have time for a retake. Scores usually stay valid for two years.</p>`;

const toolNames = { cost: 'Cost estimate', eligibility: 'Eligibility check', explorer: 'Explorer', quiz: 'Career interest quiz', field: 'Field of interest',
  grades: 'Grade conversion', loan: 'Education loan check', counsellor: 'Counsellor request' };

function report({ lead, signals }) {
  const latest = new Map();
  for (const signal of signals) if (signal.tool !== 'resource' && !latest.has(signal.tool)) latest.set(signal.tool, signal.summary);
  const eligibility = latest.get('eligibility');
  const profile = lead?.profile || {};
  const tierAdvice = {
    strong: 'Research top-ranked universities alongside a few well-ranked ones as safer choices.',
    good: 'Focus on well-ranked universities, with one or two top-ranked ones as a reach.',
    building: 'Start with universities that offer a wider choice of entry routes, including foundation years and pathway programmes.'
  };
  return `<p>Prepared for <strong>${escape(lead?.name)}</strong>, Class ${escape(lead?.grade)}.</p>
    <h2>Your goals</h2>
    <ul><li>Destinations: ${escape(lead?.destinations?.join(', ') || 'Still exploring')}</li><li>Field of study: ${escape(profile.course || 'Still exploring')}</li>
      <li>Timeline: ${escape(profile.timeline || 'Not set')}</li><li>Budget: ${escape(profile.budget || 'Not set')}</li></ul>
    <h2>Your tool results</h2>
    ${latest.size ? `<ul>${[...latest].filter(([tool]) => toolNames[tool]).map(([tool, summary]) => `<li><strong>${toolNames[tool]}:</strong> ${escape(summary.note)}</li>`).join('')}</ul>` :
      '<p>You haven’t used the free tools yet. Try the eligibility checker and cost estimator, then open this report again.</p>'}
    <h2>Universities to research next</h2>
    <p>${eligibility ? escape(tierAdvice[eligibility.band] || tierAdvice.good) : 'Run the eligibility checker to see which group of universities fits your marks.'}</p>
    <p class="note">This report is a rough starting point from your own answers. Your counsellor will share a named shortlist after reviewing your marks, test plans, and budget.</p>`;
}

export function resourcePage(key, data = {}) {
  const school = data.lead?.school;
  if (key === 'locked') {
    return page('Unlock this guide', '<p>Complete your free Higher Path profile to open this guide. Use the link or QR code from your school to start.</p>');
  }
  if (key === 'comparison') return page('Country comparison guide', comparison(), school);
  if (key === 'sop') return page('SOP and essay tips', sop, school);
  if (key === 'english') return page('IELTS and TOEFL roadmap', english, school);
  return page('My profile report', report(data), school);
}
