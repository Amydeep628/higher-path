// Report Card Calculator: pure functions shared by the browser and the tests.
// Every converted figure is an estimate. Boards and universities set their own rules,
// so pass marks and requirements are editable data rather than fixed code.

export const boards = {
  cbse: { name: 'CBSE', pass: 33, grades: 'cbse', twoAttempts: [10], note: 'CBSE does not declare an overall percentage or division. Colleges calculate it, usually from five subjects.' },
  icse: { name: 'ICSE (CISCE, Class 10)', pass: 33, grades: 'percent', classes: [8, 9, 10] },
  isc: { name: 'ISC (CISCE, Class 12)', pass: 35, grades: 'percent', classes: [11, 12] },
  nios: { name: 'NIOS', pass: 33, grades: 'percent' },
  maharashtra: { name: 'Maharashtra State Board', pass: 35, grades: 'percent', state: true },
  tamilnadu: { name: 'Tamil Nadu State Board', pass: 35, grades: 'percent', state: true },
  karnataka: { name: 'Karnataka State Board', pass: 35, grades: 'percent', state: true },
  up: { name: 'UP Board', pass: 33, grades: 'percent', state: true },
  westbengal: { name: 'West Bengal Board', pass: 30, grades: 'percent', state: true }
};

// CBSE's nine-point bands from its CCE years. Today CBSE grades are positional, so these are approximate.
export const cbseBands = [[91, 'A1', 10], [81, 'A2', 9], [71, 'B1', 8], [61, 'B2', 7], [51, 'C1', 6], [41, 'C2', 5], [33, 'D', 4], [21, 'E1', 0], [0, 'E2', 0]];

// A common rule of thumb for Indian percentages on a 4.0 scale. WES and universities use their own methods.
const usBands = [[90, 'A', 4.0], [80, 'A-', 3.7], [70, 'B+', 3.3], [60, 'B', 3.0], [50, 'C', 2.5], [40, 'D', 2.0], [0, 'F', 0]];

const round = (value, places = 1) => Math.round(value * 10 ** places) / 10 ** places;
export const percentOf = subject => subject.max > 0 ? subject.marks / subject.max * 100 : 0;

// Cleans raw form rows. A second CBSE Class 10 attempt counts only if it is higher.
export function cleanSubjects(rows) {
  return (rows || []).map(row => {
    const max = Number(row.max) || 100;
    const first = Number(row.marks);
    const second = row.second === '' || row.second == null ? NaN : Number(row.second);
    const marks = Number.isFinite(second) && second > first ? second : first;
    return { name: String(row.name || '').trim().slice(0, 40), marks, max, improved: Number.isFinite(second) && second > first, core: !!row.core };
  }).filter(row => row.name && Number.isFinite(row.marks) && row.marks >= 0 && row.max > 0 && row.marks <= row.max);
}

export function overall(subjects) {
  const obtained = subjects.reduce((sum, s) => sum + s.marks, 0);
  const max = subjects.reduce((sum, s) => sum + s.max, 0);
  return max ? round(obtained / max * 100, 2) : 0;
}

// Best N: subjects marked core (such as English or the main language) are always included.
export function bestOf(subjects, count = 5) {
  const core = subjects.filter(s => s.core);
  const rest = subjects.filter(s => !s.core).sort((a, b) => percentOf(b) - percentOf(a));
  const chosen = [...core, ...rest].slice(0, Math.max(count, core.length));
  return { subjects: chosen, percent: overall(chosen) };
}

const find = (subjects, pattern) => subjects.find(s => pattern.test(s.name));
// Averages of named groups used by entrance exams and college cut-offs (PCM, PCB).
export function groupAverage(subjects, patterns) {
  const found = patterns.map(pattern => find(subjects, pattern));
  if (found.some(item => !item)) return null;
  return overall(found);
}
export const pcm = subjects => groupAverage(subjects, [/phys/i, /chem/i, /math/i]);
export const pcb = subjects => groupAverage(subjects, [/phys/i, /chem/i, /bio/i]);

export const cbseGrade = percent => cbseBands.find(([min]) => percent >= min);
export const cgpaToPercent = cgpa => round(cgpa * 9.5, 1);

export function usGpa(subjects) {
  if (!subjects.length) return null;
  const points = subjects.map(s => usBands.find(([min]) => percentOf(s) >= min)[2]);
  const gpa = points.reduce((a, b) => a + b, 0) / points.length;
  // Shown as a range because evaluators differ by about a third of a grade point.
  return { gpa: round(gpa, 2), low: round(Math.max(0, gpa - 0.3), 1), high: round(Math.min(4, gpa + 0.2), 1) };
}
export const usLetter = percent => usBands.find(([min]) => percent >= min)[1];

// Modified Bavarian formula used in Germany: 1.0 is best, 4.0 is a pass.
export function germanGrade(percent, pass) {
  if (percent < pass) return null;
  return round(Math.min(4, Math.max(1, 1 + 3 * (100 - percent) / (100 - pass))), 1);
}

// Checks a university's published requirement, such as "80% in best four".
export function meetsRequirement(subjects, required, count) {
  const best = bestOf(subjects, count);
  return { percent: best.percent, gap: round(best.percent - required, 1), meets: best.percent >= required };
}

export function report(boardKey, rows) {
  const board = boards[boardKey] || boards.cbse;
  const subjects = cleanSubjects(rows);
  if (!subjects.length) return null;
  const percent = overall(subjects);
  const best5 = bestOf(subjects, 5);
  const weakest = [...subjects].sort((a, b) => percentOf(a) - percentOf(b))[0];
  const strongest = [...subjects].sort((a, b) => percentOf(b) - percentOf(a))[0];
  return {
    board: board.name, pass: board.pass, percent, best5: best5.percent,
    pcm: pcm(subjects), pcb: pcb(subjects),
    passedAll: subjects.every(s => percentOf(s) >= board.pass),
    subjects: subjects.map(s => ({ ...s, percent: round(percentOf(s), 1), grade: board.grades === 'cbse' ? cbseGrade(percentOf(s))[1] : null, us: usLetter(percentOf(s)) })),
    us: usGpa(subjects), germany: germanGrade(best5.percent, board.pass),
    strongest: strongest.name, weakest: weakest.name
  };
}
