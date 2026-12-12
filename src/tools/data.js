// Rough planning figures for the engagement tools. These are our own averages, not quotes from any
// university, lender, or other website. Update them here; every tool and the gated country comparison
// read from this file. Amounts are per year in the local currency unless the name says otherwise.

export const ratesUpdated = 'December 2026';

// Indian rupees per unit of local currency, rounded.
export const rates = { USD: 93, GBP: 122, CAD: 66, AUD: 60, EUR: 106, JPY: 0.6, NZD: 54, SGD: 71, AED: 25 };

export const levels = ['Undergraduate', 'Postgraduate'];

// Tuition multipliers by field. Lab-heavy and clinical courses usually cost more.
export const fieldCost = {
  'Engineering & Technology': 1.1, 'Business & Economics': 1.05, 'Health & Medicine': 1.25,
  'Art & Design': 1, Sciences: 1.05, Humanities: 0.95, Undecided: 1
};

export const lifestyles = { Budget: 0.82, Moderate: 1, Comfortable: 1.3 };

// How monthly living money usually splits. Used only to show a breakdown.
export const livingSplit = [['Housing', 0.45], ['Food and groceries', 0.25], ['Transport and phone', 0.12], ['Personal and other', 0.18]];

export const scholarshipLevels = { None: 0, 'A small award': 0.1, 'A partial scholarship': 0.25, 'A large scholarship': 0.5 };

// tuition: [low, high] per year. living: per month at a moderate lifestyle. insurance and visa: local currency.
// flight: one-way from India in rupees. eligibility: rough Class 12 % (UG) and bachelor’s % (PG) bands for
// top-ranked, well-ranked, and wider-choice universities.
export const destinations = {
  'United States': {
    currency: 'USD', years: { Undergraduate: 4, Postgraduate: 2 },
    tuition: { Undergraduate: { Public: [28000, 45000], Private: [45000, 65000] }, Postgraduate: { Public: [25000, 40000], Private: [40000, 60000] } },
    living: { 'Big city': 2200, 'Smaller city': 1500 }, insurance: 2500, visa: 535, flight: 75000,
    intakes: 'August–September, some in January', language: 'English',
    work: 'About 1 year of practical training, up to 3 years for STEM degrees',
    strengths: ['Engineering & Technology', 'Business & Economics', 'Sciences', 'Art & Design'],
    blurb: 'Flexible degrees where you can try subjects before choosing a major.',
    scholarships: ['Merit and need-based aid from many universities', 'Sports and talent scholarships', 'Fulbright-Nehru fellowships (postgraduate)'],
    eligibility: { Undergraduate: [95, 85, 65], Postgraduate: [80, 65, 55] },
    note: 'Essays, activities, and recommendation letters matter as much as marks at top universities.'
  },
  'United Kingdom': {
    currency: 'GBP', years: { Undergraduate: 3, Postgraduate: 1 },
    tuition: { Undergraduate: { Public: [18000, 30000], Private: [14000, 22000] }, Postgraduate: { Public: [17000, 32000], Private: [13000, 20000] } },
    living: { 'Big city': 1500, 'Smaller city': 1150 }, insurance: 776, visa: 524, flight: 50000,
    intakes: 'September, some in January', language: 'English',
    work: '18 months on the Graduate visa (from January 2027)',
    strengths: ['Business & Economics', 'Humanities', 'Health & Medicine', 'Art & Design'],
    blurb: 'Shorter degrees: usually 3 years for a bachelor’s and 1 year for a master’s.',
    scholarships: ['University merit scholarships for Indian students', 'GREAT Scholarships (postgraduate)', 'Chevening and Commonwealth awards (postgraduate)'],
    eligibility: { Undergraduate: [92, 80, 65], Postgraduate: [75, 60, 55] },
    note: 'You apply through UCAS with one personal statement for up to five courses.'
  },
  Canada: {
    currency: 'CAD', years: { Undergraduate: 4, Postgraduate: 2 },
    tuition: { Undergraduate: { Public: [25000, 45000], Private: [16000, 26000] }, Postgraduate: { Public: [20000, 38000], Private: [15000, 24000] } },
    living: { 'Big city': 1800, 'Smaller city': 1300 }, insurance: 800, visa: 235, flight: 80000,
    intakes: 'September, some in January and May', language: 'English and French',
    work: 'Post-graduation work permit of up to 3 years',
    strengths: ['Engineering & Technology', 'Business & Economics', 'Sciences', 'Health & Medicine'],
    blurb: 'Popular for co-op programmes that mix study with paid work terms.',
    scholarships: ['Entrance scholarships at most universities', 'University awards for top Class 12 results'],
    eligibility: { Undergraduate: [90, 80, 70], Postgraduate: [75, 65, 60] },
    note: 'Check the study permit cap and provincial letter rules each year.'
  },
  Australia: {
    currency: 'AUD', years: { Undergraduate: 3, Postgraduate: 2 },
    tuition: { Undergraduate: { Public: [35000, 50000], Private: [25000, 38000] }, Postgraduate: { Public: [35000, 52000], Private: [25000, 38000] } },
    living: { 'Big city': 2400, 'Smaller city': 1900 }, insurance: 700, visa: 2000, flight: 60000,
    intakes: 'February and July', language: 'English',
    work: 'Temporary graduate visa of about 2–3 years',
    strengths: ['Health & Medicine', 'Engineering & Technology', 'Business & Economics', 'Sciences'],
    blurb: 'Two intakes a year and strong links between universities and industry.',
    scholarships: ['University merit scholarships, often 10–50% of tuition', 'Destination Australia awards for regional campuses'],
    eligibility: { Undergraduate: [85, 75, 65], Postgraduate: [70, 60, 55] },
    note: 'The visa asks you to show savings for a year of living costs.'
  },
  Germany: {
    currency: 'EUR', years: { Undergraduate: 3, Postgraduate: 2 },
    tuition: { Undergraduate: { Public: [300, 3500], Private: [10000, 20000] }, Postgraduate: { Public: [300, 3500], Private: [12000, 22000] } },
    living: { 'Big city': 1250, 'Smaller city': 1000 }, insurance: 1500, visa: 75, flight: 50000,
    intakes: 'October, some in April', language: 'German, with many English master’s programmes',
    work: '18 months to look for work after graduating',
    strengths: ['Engineering & Technology', 'Sciences', 'Business & Economics'],
    blurb: 'Public universities charge little or no tuition, but you pay for living costs.',
    scholarships: ['DAAD scholarships (mostly postgraduate)', 'Deutschlandstipendium', 'Foundation scholarships'],
    eligibility: { Undergraduate: [90, 80, 70], Postgraduate: [75, 65, 60] },
    note: 'After Class 12 most students need a foundation year (Studienkolleg) or a year of university in India first.'
  },
  Ireland: {
    currency: 'EUR', years: { Undergraduate: 4, Postgraduate: 1 },
    tuition: { Undergraduate: { Public: [15000, 28000], Private: [10000, 16000] }, Postgraduate: { Public: [14000, 30000], Private: [10000, 16000] } },
    living: { 'Big city': 1600, 'Smaller city': 1150 }, insurance: 500, visa: 60, flight: 55000,
    intakes: 'September, some in January', language: 'English',
    work: 'Stay-back of 1–2 years depending on degree level',
    strengths: ['Engineering & Technology', 'Business & Economics', 'Health & Medicine', 'Sciences'],
    blurb: 'English-speaking and home to the European offices of many tech companies.',
    scholarships: ['Government of Ireland International Education Scholarships', 'University merit awards'],
    eligibility: { Undergraduate: [90, 80, 70], Postgraduate: [70, 60, 55] },
    note: 'Housing in Dublin is tight, so plan accommodation early.'
  },
  France: {
    currency: 'EUR', years: { Undergraduate: 3, Postgraduate: 2 },
    tuition: { Undergraduate: { Public: [2900, 4000], Private: [8000, 20000] }, Postgraduate: { Public: [3900, 5000], Private: [12000, 25000] } },
    living: { 'Big city': 1300, 'Smaller city': 900 }, insurance: 300, visa: 50, flight: 50000,
    intakes: 'September, some in January', language: 'French, with many English programmes',
    work: 'Temporary stay of 1–2 years to work after a master’s',
    strengths: ['Business & Economics', 'Art & Design', 'Sciences', 'Humanities'],
    blurb: 'Low public fees and well-known business and design schools.',
    scholarships: ['Charpak scholarships for Indian students', 'Eiffel Excellence scholarships (postgraduate)'],
    eligibility: { Undergraduate: [85, 75, 60], Postgraduate: [70, 60, 55] },
    note: 'Some French is useful even on English-taught programmes.'
  },
  Japan: {
    currency: 'JPY', years: { Undergraduate: 4, Postgraduate: 2 },
    tuition: { Undergraduate: { Public: [535800, 820000], Private: [1000000, 1600000] }, Postgraduate: { Public: [535800, 820000], Private: [900000, 1500000] } },
    living: { 'Big city': 150000, 'Smaller city': 110000 }, insurance: 20000, visa: 0, flight: 45000,
    intakes: 'April, some in September', language: 'Japanese, with a growing number of English programmes',
    work: 'Can switch to a work visa after a job offer',
    strengths: ['Engineering & Technology', 'Sciences', 'Art & Design'],
    blurb: 'Strong in engineering and technology, with safe cities and low crime.',
    scholarships: ['MEXT Japanese government scholarships', 'JASSO support'],
    eligibility: { Undergraduate: [90, 80, 65], Postgraduate: [75, 65, 55] },
    note: 'Many undergraduate courses ask for Japanese language and the EJU exam.'
  },
  Netherlands: {
    currency: 'EUR', years: { Undergraduate: 3, Postgraduate: 1 },
    tuition: { Undergraduate: { Public: [10000, 20000], Private: [9000, 14000] }, Postgraduate: { Public: [15000, 25000], Private: [10000, 16000] } },
    living: { 'Big city': 1400, 'Smaller city': 1100 }, insurance: 1200, visa: 230, flight: 50000,
    intakes: 'September, some in February', language: 'English for most international programmes',
    work: 'One orientation year to look for work',
    strengths: ['Business & Economics', 'Engineering & Technology', 'Sciences', 'Art & Design'],
    blurb: 'Many English-taught programmes and a practical, project-based style.',
    scholarships: ['NL Scholarship', 'University excellence scholarships'],
    eligibility: { Undergraduate: [90, 80, 70], Postgraduate: [75, 65, 60] },
    note: 'Research universities may ask for more than Class 12; universities of applied sciences are often more open.'
  },
  'New Zealand': {
    currency: 'NZD', years: { Undergraduate: 3, Postgraduate: 2 },
    tuition: { Undergraduate: { Public: [30000, 45000], Private: [22000, 32000] }, Postgraduate: { Public: [30000, 48000], Private: [22000, 32000] } },
    living: { 'Big city': 2000, 'Smaller city': 1600 }, insurance: 700, visa: 750, flight: 75000,
    intakes: 'February and July', language: 'English',
    work: 'Post-study work visa of up to 3 years',
    strengths: ['Sciences', 'Engineering & Technology', 'Health & Medicine'],
    blurb: 'Smaller classes and a relaxed pace of life.',
    scholarships: ['University international excellence awards'],
    eligibility: { Undergraduate: [85, 75, 65], Postgraduate: [70, 60, 55] },
    note: 'All eight universities are public, so quality is consistent.'
  },
  Singapore: {
    currency: 'SGD', years: { Undergraduate: 4, Postgraduate: 1 },
    tuition: { Undergraduate: { Public: [17000, 30000], Private: [20000, 40000] }, Postgraduate: { Public: [30000, 55000], Private: [20000, 35000] } },
    living: { 'Big city': 1600, 'Smaller city': 1600 }, insurance: 300, visa: 90, flight: 25000,
    intakes: 'August', language: 'English',
    work: 'Can stay to look for work for a short time; jobs need a work pass',
    strengths: ['Engineering & Technology', 'Business & Economics', 'Sciences'],
    blurb: 'Top-ranked public universities, a short flight from India.',
    scholarships: ['Tuition Grant (with a 3-year work commitment)', 'University merit scholarships'],
    eligibility: { Undergraduate: [95, 88, 70], Postgraduate: [80, 70, 60] },
    note: 'Public university places are very competitive; the Tuition Grant lowers fees in return for working in Singapore.'
  },
  'United Arab Emirates': {
    currency: 'AED', years: { Undergraduate: 4, Postgraduate: 2 },
    tuition: { Undergraduate: { Public: [40000, 70000], Private: [50000, 90000] }, Postgraduate: { Public: [45000, 80000], Private: [50000, 90000] } },
    living: { 'Big city': 5000, 'Smaller city': 4000 }, insurance: 2000, visa: 3000, flight: 15000,
    intakes: 'September, some in January', language: 'English',
    work: 'Graduate visas available; jobs need employer sponsorship',
    strengths: ['Business & Economics', 'Engineering & Technology', 'Art & Design'],
    blurb: 'Branch campuses of international universities, close to home.',
    scholarships: ['Merit scholarships at most private universities'],
    eligibility: { Undergraduate: [85, 70, 60], Postgraduate: [70, 60, 55] },
    note: 'Check that the campus and degree are accredited for where you want to work.'
  }
};

export const destinationNames = Object.keys(destinations);

export const fieldInfo = {
  'Engineering & Technology': {
    blurb: 'Computer science, mechanical, electrical, civil, and data science courses.',
    subjects: 'Usually needs Physics and Maths in Class 12.', careers: ['Software engineer', 'Data scientist', 'Robotics engineer', 'Civil engineer']
  },
  'Business & Economics': {
    blurb: 'Business management, finance, economics, accounting, and marketing.',
    subjects: 'Maths is often expected for economics and finance.', careers: ['Financial analyst', 'Product manager', 'Consultant', 'Economist']
  },
  'Health & Medicine': {
    blurb: 'Medicine, nursing, pharmacy, biomedical science, and public health.',
    subjects: 'Usually needs Biology and Chemistry; medicine is very competitive abroad.', careers: ['Doctor', 'Physiotherapist', 'Pharmacist', 'Public health analyst']
  },
  'Art & Design': {
    blurb: 'Graphic, product, fashion, and interior design, architecture, and film.',
    subjects: 'Most courses ask for a portfolio of your work.', careers: ['UX designer', 'Architect', 'Animator', 'Fashion designer']
  },
  Sciences: {
    blurb: 'Physics, chemistry, biology, environmental science, and mathematics.',
    subjects: 'Needs strong marks in the science you want to study.', careers: ['Research scientist', 'Biotechnologist', 'Environmental consultant', 'Data analyst']
  },
  Humanities: {
    blurb: 'Psychology, law, politics, history, media, and literature.',
    subjects: 'Open to every stream; strong English and writing help.', careers: ['Psychologist', 'Lawyer', 'Journalist', 'Policy analyst']
  }
};

// Budget bands used in the student form, in lakh per year.
export const budgetBands = {
  'Under ₹15 lakh': [0, 15], '₹15–30 lakh': [15, 30], '₹30–50 lakh': [30, 50], 'Over ₹50 lakh': [50, Infinity]
};

const round = value => Math.round(value / 1000) * 1000;

// Returns rupee amounts per year as [low, high] pairs, plus one-time costs.
export function estimateCost({ country, level = 'Undergraduate', field = 'Undecided', type = 'Public', city = 'Big city', lifestyle = 'Moderate', scholarship = 'None' }) {
  const data = destinations[country];
  if (!data) return null;
  const rate = rates[data.currency];
  const factor = fieldCost[field] ?? 1;
  const [tuitionLow, tuitionHigh] = data.tuition[level][type].map(value => value * factor * rate);
  const monthly = data.living[city] * (lifestyles[lifestyle] ?? 1) * rate;
  const living = [monthly * 12 * 0.9, monthly * 12 * 1.1];
  const insurance = data.insurance * rate;
  const award = scholarshipLevels[scholarship] ?? 0;
  const savings = [tuitionLow * award, tuitionHigh * award];
  const breakdown = [
    ['Tuition', [tuitionLow, tuitionHigh]],
    ...livingSplit.map(([label, share]) => [label, living.map(value => value * share)]),
    ['Health insurance', [insurance, insurance]]
  ].map(([label, pair]) => [label, pair.map(round)]);
  const annual = [tuitionLow + living[0] + insurance, tuitionHigh + living[1] + insurance].map(round);
  const oneTime = [['Visa and application fees', round(data.visa * rate)], ['Flight from India', round(data.flight)],
    ['Deposits and setting up', round(monthly * 1.5)]];
  const oneTimeTotal = oneTime.reduce((sum, [, value]) => sum + value, 0);
  const years = data.years[level];
  const afterAward = annual.map((value, index) => round(value - savings[index]));
  return {
    country, years, annual, afterAward, award, breakdown, oneTime, oneTimeTotal,
    course: annual.map(value => round(value * years + oneTimeTotal)),
    courseAfterAward: afterAward.map(value => round(value * years + oneTimeTotal))
  };
}

// Typical annual cost at a public university, moderate lifestyle, used by the explorer and comparison.
export function typicalCost(country, level = 'Undergraduate') {
  return estimateCost({ country, level, city: 'Big city' }).annual;
}

export function lakh(value) {
  const amount = value / 100000;
  if (amount >= 100) return `₹${(amount / 100).toFixed(amount >= 1000 ? 0 : 2).replace(/\.?0+$/, '')} crore`;
  return `₹${amount >= 10 ? Math.round(amount) : amount.toFixed(1).replace(/\.0$/, '')} lakh`;
}

export function lakhRange([low, high]) {
  const a = lakh(low);
  const b = lakh(high);
  if (a === b) return a;
  if (a.endsWith(' lakh') && b.endsWith(' lakh')) return `${a.slice(0, -5)}–${b.slice(1)}`;
  return `${a} – ${b}`;
}
