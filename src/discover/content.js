// Content for the Career Discovery Programme. Plain data, so schools and the Higher Path team
// can review and change it without touching the app's logic. Written by Higher Path as a starting set.

// Interest letters (RIASEC style): R build, I investigate, A create, S help, E lead, C organise.
export const letters = {
  R: { name: 'Builder', blurb: 'You like making real things work with your hands, tools or machines.' },
  I: { name: 'Explorer', blurb: 'You ask why, dig into puzzles and enjoy figuring things out.' },
  A: { name: 'Creator', blurb: 'You think in ideas, colours, stories and sounds.' },
  S: { name: 'Helper', blurb: 'You notice people, explain things well and like making a difference.' },
  E: { name: 'Leader', blurb: 'You like pitching ideas, convincing people and making things happen.' },
  C: { name: 'Organiser', blurb: 'You like systems, lists, numbers and getting details right.' }
};

// Hobbies count as gentle signals: each adds one point to the interests it often connects to. No single hobby
// decides anything; a student who loves a museum trip is not automatically "a science student".
export const hobbies = [
  ['sports', 'Sports or fitness', 'RS'], ['gaming', 'Gaming', 'IA'], ['music', 'Music, playing or making', 'A'],
  ['art', 'Drawing, painting or crafts', 'AR'], ['reading', 'Reading or writing stories', 'AI'], ['coding', 'Coding or tech projects', 'IR'],
  ['cooking', 'Cooking or baking', 'RA'], ['dance', 'Dance or theatre', 'AS'], ['videos', 'Making videos or reels', 'AE'],
  ['helping', 'Volunteering or helping out', 'S'], ['organising', 'Collecting or organising things', 'C'], ['puzzles', 'Puzzles, chess or quizzes', 'IC'],
  ['nature', 'Nature, pets or gardening', 'RI'], ['selling', 'Selling things or a side hustle', 'E'], ['speaking', 'Debating or public speaking', 'ES']
];
export const hobbyIds = new Set(hobbies.map(([id]) => id));
export const hobbyName = Object.fromEntries(hobbies.map(([id, name]) => [id, name]));

// Orbi's opening reading: four quick choices about how you like to spend your energy, plus your hobbies.
// Every question has a "none of these" way out, and the result is framed as a starting point, never a label.
export const swipes = [
  { type: 'multi', q: 'What do you do for fun? Pick up to five.', max: 5 },
  { q: 'Something you use breaks. What’s your first move?', options: [['Try to fix it myself', 'R'], ['Look up why it broke', 'I'], ['Turn it into something new', 'A'], ['Ask someone and figure it out together', 'S']] },
  { q: 'In a group project, you naturally end up…', options: [['Pitching the idea and leading', 'E'], ['Keeping everyone together', 'S'], ['Making the plan and tracking it', 'C'], ['Making it look and sound great', 'A']] },
  { q: 'Which kind of win feels best?', options: [['I built something that works', 'R'], ['I finally understood something hard', 'I'], ['I helped someone', 'S'], ['I convinced people or sold something', 'E'], ['I got everything sorted and on time', 'C']] },
  { q: 'Which compliment would make your day?', options: [['You’re so creative', 'A'], ['You’re so smart', 'I'], ['You’re so kind', 'S'], ['You’re so reliable', 'C'], ['You’re a natural leader', 'E']] }
];

export const careers = [
  { id: 'engineer', name: 'Engineer', letters: 'RI', cluster: 'Engineering & Technology', does: 'Designs and builds machines, structures, software or systems.', subjects: 'Physics, Chemistry, Maths', route: 'JEE Main and Advanced, state entrance tests, BITSAT', stream: 'pcm' },
  { id: 'architect', name: 'Architect', letters: 'AR', cluster: 'Design', does: 'Designs buildings and spaces people live and work in.', subjects: 'Maths, Physics, drawing', route: 'NATA or JEE Main Paper 2', stream: 'pcm' },
  { id: 'pilot', name: 'Pilot', letters: 'RC', cluster: 'Aviation', does: 'Flies passenger or cargo aircraft safely.', subjects: 'Physics, Maths', route: 'Flying school and a DGCA licence', stream: 'pcm' },
  { id: 'data', name: 'Data scientist', letters: 'IC', cluster: 'Technology', does: 'Finds patterns in data to help teams decide.', subjects: 'Maths, computer science', route: 'Degree in CS, stats or maths', stream: 'pcm' },
  { id: 'doctor', name: 'Doctor', letters: 'IS', cluster: 'Health & Medicine', does: 'Diagnoses and treats illness.', subjects: 'Biology, Chemistry, Physics', route: 'NEET-UG, then MBBS', stream: 'pcb' },
  { id: 'psych', name: 'Psychologist', letters: 'SI', cluster: 'Health & Social', does: 'Helps people understand thoughts, feelings and behaviour.', subjects: 'Psychology, Biology or Humanities', route: 'BA or BSc Psychology, then a master’s', stream: 'any' },
  { id: 'biotech', name: 'Biotechnologist', letters: 'IR', cluster: 'Sciences', does: 'Uses living cells to make medicines, food or fuels.', subjects: 'Biology, Chemistry', route: 'CUET, IISER Aptitude Test', stream: 'pcb' },
  { id: 'physio', name: 'Physiotherapist', letters: 'SR', cluster: 'Health & Medicine', does: 'Helps people recover movement after injury.', subjects: 'Biology, Physics', route: 'BPT through state or university tests', stream: 'pcb' },
  { id: 'designer', name: 'Product designer', letters: 'AI', cluster: 'Design', does: 'Shapes how apps and products look and feel.', subjects: 'Any stream, art helps', route: 'NID DAT, UCEED, portfolio', stream: 'any' },
  { id: 'animator', name: 'Animator', letters: 'AR', cluster: 'Media & Arts', does: 'Brings characters and stories to life on screen.', subjects: 'Art, computer skills', route: 'Design and animation schools, portfolio', stream: 'any' },
  { id: 'journalist', name: 'Journalist', letters: 'AS', cluster: 'Media & Communication', does: 'Finds and tells true stories that matter.', subjects: 'English, Humanities', route: 'CUET, journalism schools', stream: 'hum' },
  { id: 'lawyer', name: 'Lawyer', letters: 'EI', cluster: 'Law & Policy', does: 'Argues cases and advises on rights and rules.', subjects: 'Any stream, English matters', route: 'CLAT, AILET', stream: 'any' },
  { id: 'teacher', name: 'Teacher', letters: 'SA', cluster: 'Education', does: 'Helps students learn and grow.', subjects: 'The subject you love', route: 'Degree, then B.Ed', stream: 'any' },
  { id: 'counsellor', name: 'School counsellor', letters: 'SE', cluster: 'Education', does: 'Guides students on wellbeing and careers.', subjects: 'Psychology helps', route: 'Psychology degree, counselling diploma', stream: 'any' },
  { id: 'civil', name: 'Civil servant', letters: 'ES', cluster: 'Government', does: 'Runs public services and policy.', subjects: 'Any stream', route: 'Any degree, then UPSC or state PSC', stream: 'any' },
  { id: 'entrepreneur', name: 'Entrepreneur', letters: 'ER', cluster: 'Business', does: 'Starts and grows a business.', subjects: 'Any stream', route: 'No fixed route; business degrees help', stream: 'any' },
  { id: 'marketer', name: 'Marketing manager', letters: 'EA', cluster: 'Business', does: 'Gets people excited about products.', subjects: 'Commerce or any stream', route: 'BBA, IPMAT, CUET', stream: 'com' },
  { id: 'ca', name: 'Chartered accountant', letters: 'CE', cluster: 'Finance', does: 'Audits accounts and advises on tax and money.', subjects: 'Accountancy, Maths', route: 'ICAI CA Foundation after Class 12', stream: 'com' },
  { id: 'analyst', name: 'Financial analyst', letters: 'CI', cluster: 'Finance', does: 'Studies markets to guide investments.', subjects: 'Maths, Economics', route: 'B.Com, BBA or Economics', stream: 'com' },
  { id: 'chef', name: 'Chef', letters: 'RA', cluster: 'Hospitality', does: 'Creates dishes and runs kitchens.', subjects: 'Any stream', route: 'NCHM JEE for hotel management', stream: 'any' },
  { id: 'sports', name: 'Sports scientist', letters: 'RS', cluster: 'Sports & Fitness', does: 'Helps athletes train smarter and avoid injury.', subjects: 'Biology, Physical Education', route: 'BSc Sports Science', stream: 'pcb' },
  { id: 'environment', name: 'Environmental scientist', letters: 'IR', cluster: 'Sciences', does: 'Studies and protects air, water and land.', subjects: 'Biology, Chemistry, Geography', route: 'CUET, BSc Environmental Science', stream: 'any' },
  { id: 'cyber', name: 'Cybersecurity analyst', letters: 'IC', cluster: 'Technology', does: 'Protects systems and data from attacks.', subjects: 'Maths, computer science', route: 'BTech or BSc in CS', stream: 'pcm' },
  { id: 'hr', name: 'HR manager', letters: 'SC', cluster: 'Business', does: 'Hires people and helps teams work well.', subjects: 'Any stream', route: 'BBA, then MBA in HR', stream: 'any' },
  // Emerging careers for the 2027-and-later cohorts.
  { id: 'ai', name: 'AI engineer', letters: 'IR', cluster: 'Technology', does: 'Builds and tests AI models and the apps that use them.', subjects: 'Maths, computer science', route: 'BTech or BSc in CS, AI or data science', stream: 'pcm', future: true },
  { id: 'aiproduct', name: 'AI product designer', letters: 'AI', cluster: 'Design', does: 'Designs how people use AI tools safely and simply.', subjects: 'Any stream, design and CS help', route: 'Design or CS degree, portfolio', stream: 'any', future: true },
  { id: 'aiethics', name: 'AI policy and ethics specialist', letters: 'IS', cluster: 'Law & Policy', does: 'Checks AI is fair, safe and follows the rules.', subjects: 'Any stream', route: 'Law, policy, philosophy or CS degree', stream: 'any', future: true },
  { id: 'climate', name: 'Climate and sustainability analyst', letters: 'IC', cluster: 'Sciences', does: 'Measures carbon and helps companies cut it.', subjects: 'Science or Economics', route: 'Environmental science, economics or engineering', stream: 'any', future: true },
  { id: 'renewable', name: 'Renewable energy engineer', letters: 'RI', cluster: 'Engineering & Technology', does: 'Designs solar, wind and battery systems.', subjects: 'Physics, Maths', route: 'JEE, BTech in electrical or energy engineering', stream: 'pcm', future: true },
  { id: 'ev', name: 'EV and battery engineer', letters: 'RI', cluster: 'Engineering & Technology', does: 'Builds electric vehicles and the batteries that power them.', subjects: 'Physics, Chemistry, Maths', route: 'JEE, BTech in mechanical or electrical', stream: 'pcm', future: true },
  { id: 'creator', name: 'Content creator', letters: 'AE', cluster: 'Media & Communication', does: 'Makes videos, podcasts or posts and builds an audience.', subjects: 'Any stream', route: 'No fixed route; media courses and a portfolio help', stream: 'any', future: true },
  { id: 'game', name: 'Game designer', letters: 'AI', cluster: 'Media & Arts', does: 'Designs the rules, worlds and stories of games.', subjects: 'Any stream, maths and art help', route: 'Game design or CS degree, portfolio', stream: 'any', future: true },
  { id: 'ux', name: 'UX researcher', letters: 'IS', cluster: 'Design', does: 'Watches how people use products and finds what to fix.', subjects: 'Psychology or any stream', route: 'Psychology, design or HCI degree', stream: 'any', future: true },
  { id: 'genetic', name: 'Genetic counsellor', letters: 'SI', cluster: 'Health & Medicine', does: 'Explains DNA test results to families.', subjects: 'Biology, Chemistry', route: 'BSc Life Sciences, MSc Genetic Counselling', stream: 'pcb', future: true },
  { id: 'space', name: 'Space technologist', letters: 'IR', cluster: 'Engineering & Technology', does: 'Works on satellites, rockets and space data.', subjects: 'Physics, Maths', route: 'JEE, IIST admission, aerospace engineering', stream: 'pcm', future: true },
  { id: 'drone', name: 'Drone pilot and operator', letters: 'RC', cluster: 'Aviation', does: 'Flies drones for mapping, farming, films and delivery.', subjects: 'Any stream', route: 'DGCA-approved remote pilot training', stream: 'any', future: true }
];

// Skills that stay valuable as AI changes jobs. Shown on every career card.
export const futureSkills = ['Using AI tools well', 'Critical thinking', 'Communication', 'Creativity', 'Working with data', 'Adaptability'];

// Personality snapshot: ten original statements, two per trait, rated 1 to 5. A self-reflection tool, not a clinical test.
export const traits = {
  curious: { name: 'Curious', high: 'You love new ideas and asking why.', low: 'You prefer what you know works.' },
  organised: { name: 'Organised', high: 'You plan ahead and finish what you start.', low: 'You go with the flow and adapt fast.' },
  outgoing: { name: 'Outgoing', high: 'You get energy from people.', low: 'You recharge with quiet time.' },
  team: { name: 'Team player', high: 'You care about keeping the group happy.', low: 'You say it straight, even if it stings.' },
  calm: { name: 'Calm under pressure', high: 'You stay steady when things go wrong.', low: 'You feel things deeply; stress shows up fast.' }
};
export const traitItems = [
  ['I get excited trying something I have never done before.', 'curious'],
  ['I like learning things that are not in the syllabus.', 'curious'],
  ['I make a plan before starting homework or projects.', 'organised'],
  ['My bag and desk are usually in order.', 'organised'],
  ['I enjoy meeting new people.', 'outgoing'],
  ['I am happy speaking in front of the class.', 'outgoing'],
  ['I notice when a friend is upset.', 'team'],
  ['I would rather agree than argue in a group.', 'team'],
  ['I stay calm before exams.', 'calm'],
  ['When something goes wrong, I bounce back quickly.', 'calm']
];
export function traitProfile(ratings) {
  const sums = {};
  traitItems.forEach(([, key], index) => {
    const value = Number(ratings?.[index]);
    if (value >= 1 && value <= 5) (sums[key] ||= []).push(value);
  });
  return Object.keys(traits).map(key => {
    const values = sums[key] || [];
    const average = values.length ? values.reduce((a, b) => a + b, 0) / values.length : 0;
    return { key, name: traits[key].name, score: Math.round(average * 20), text: average >= 3.5 ? traits[key].high : average && average <= 2.5 ? traits[key].low : 'A balance of both.' };
  });
}

// Scores answers into interest letters. A chosen answer counts 2; each hobby adds 1 to its interests.
export function interestScores(answers) {
  const score = Object.fromEntries(Object.keys(letters).map(key => [key, 0]));
  for (const answer of answers || []) {
    if (Array.isArray(answer)) {
      for (const id of answer) for (const letter of hobbies.find(([h]) => h === id)?.[2] || '') score[letter] += 1;
    } else if (typeof answer === 'string' && Object.hasOwn(score, answer)) score[answer] += 2;
  }
  return Object.entries(score).sort((a, b) => b[1] - a[1] || 'RIASEC'.indexOf(a[0]) - 'RIASEC'.indexOf(b[0]));
}

// Orbi's Future Card: a playful name for the student's current vibe, three careers to peek at, and their hobbies.
// With little signal, or a near tie, the card says the student is still exploring rather than forcing a type.
export function futureCard(answers) {
  const ranked = interestScores(answers);
  const [[first, top], [second, next], [, third]] = ranked;
  const matches = careers.map(c => ({ c, fit: (c.letters[0] === first ? 3 : 0) + (c.letters.includes(second) ? 2 : 0) + (c.letters.includes(first) ? 1 : 0) }))
    .sort((a, b) => b.fit - a.fit).slice(0, 3).map(m => m.c.id);
  const picked = (answers || []).find(Array.isArray) || [];
  const open = top < 4 || (top === next && next === third);
  return {
    code: first + second, title: open ? 'The Open Explorer' : `The ${letters[first].name}-${letters[second].name}`, careers: matches,
    scores: Object.fromEntries(ranked), hobbies: picked.filter(id => hobbyIds.has(id)).slice(0, 5)
  };
}

export const streams = {
  pcm: 'Science with Maths (PCM)', pcb: 'Science with Biology (PCB)', com: 'Commerce', hum: 'Humanities / Arts'
};

// Class 10 stream fit: interests count for less than marks and what the student tried, and every stream stays open.
// The result is a list of options worth exploring with reasons, not a verdict.
export function streamFit(scores = {}, marks = {}) {
  const s = key => scores[key] || 0;
  const m = key => marks[key] ?? null;
  const fit = {
    pcm: { score: (s('R') + s('I') + s('C') / 2) / 2, reasons: [] },
    pcb: { score: (s('I') + s('S') + s('R') / 2) / 2, reasons: [] },
    com: { score: (s('E') + s('C') + s('S') / 2) / 2, reasons: [] },
    hum: { score: (s('A') + s('S') + s('E') / 2) / 2, reasons: [] }
  };
  const subject = (key, name, streamsHelped) => {
    const value = m(key);
    if (value == null) return;
    for (const stream of streamsHelped) {
      if (value >= 75) { fit[stream].score += 3; fit[stream].reasons.push(`${name} ${value}%`); }
      else if (value < 50) { fit[stream].score -= 3; fit[stream].reasons.push(`${name} needs work (${value}%)`); }
    }
  };
  subject('maths', 'Maths', ['pcm', 'com']);
  subject('science', 'Science', ['pcm', 'pcb']);
  subject('social', 'Social science', ['hum', 'com']);
  subject('english', 'English', ['hum']);
  return Object.entries(fit).map(([key, value]) => ({ key, name: streams[key], score: value.score, reasons: value.reasons }))
    .sort((a, b) => b.score - a.score);
}

// Quests are a list of steps: choice (pick one), multi (pick some), text, rate (1 to 5), careers (save careers).
const q = (key, title, type, minutes, steps) => ({ key, title, type, minutes, steps });

const sparkQuests = [
  q('spark-swipe', 'What are you into?', 'Swipe and sort', 5, [
    { type: 'choice', prompt: 'Pick the class you’d never skip.', options: ['Science lab', 'Art or music', 'Sports', 'Maths', 'Languages', 'Computers', 'Social science', 'It depends on the teacher'] },
    { type: 'choice', prompt: 'Which could you do for hours without anyone asking you to?', options: ['Building or fixing things', 'Figuring out how things work', 'Creating art, music, stories or videos', 'Talking with and helping people', 'Organising an event or a plan', 'Starting something of my own', 'Honestly, a mix of these'] },
    { type: 'multi', prompt: 'Which hobbies have you kept up for more than a few months?', options: ['Sports or fitness', 'Gaming', 'Music', 'Art or crafts', 'Reading or writing', 'Coding or tech', 'Cooking', 'Dance or theatre', 'Making videos', 'Volunteering', 'Puzzles or chess', 'Nature or pets', 'Something else'], max: 6 },
    { type: 'text', prompt: 'Pick one hobby. What exactly do you enjoy about it? (The people, the challenge, making something, winning, learning…)' }
  ]),
  q('spark-strengths', 'Your superpowers', 'Reflect', 5, [
    { type: 'multi', prompt: 'Pick up to three things friends ask you for help with.', options: ['Tech problems', 'Homework doubts', 'Creative ideas', 'Advice', 'Planning events', 'Keeping track of things'], letters: ['R', 'I', 'A', 'S', 'E', 'C'], max: 3 },
    { type: 'text', prompt: 'Describe a time you lost track of time because you were enjoying something.' }
  ]),
  q('spark-personality', 'Personality snapshot', 'Psychometric', 5, [
    { type: 'traits', prompt: 'Rate each line from 1 (not me) to 5 (so me). No right answers.' }
  ]),
  q('spark-careers', 'Save your first careers', 'Career cards', 5, [
    { type: 'careers', prompt: 'Swipe through the cards and save at least three careers that look interesting.' }
  ])
];

const exploreQuests = [
  q('explore-clusters', 'Career cluster tour', 'Career cards', 10, [
    { type: 'careers', prompt: 'Open at least five career cards from clusters you haven’t explored and save the ones you like.' },
    { type: 'choice', prompt: 'Which cluster surprised you most?', options: ['Engineering & Technology', 'Health & Medicine', 'Design', 'Business', 'Media & Communication', 'Law & Policy', 'Sciences', 'Education'] }
  ]),
  q('explore-day', 'A day in the life', 'Reflect', 10, [
    { type: 'choice', prompt: 'Pick one saved career. Which part of its day sounds best?', options: ['The problem solving', 'Working with people', 'Making something new', 'The money and status', 'Helping others'] },
    { type: 'text', prompt: 'What is one question you would ask someone who does this job?' }
  ]),
  q('explore-talk', 'Talk to a grown-up', 'Talk to a human', 15, [
    { type: 'text', prompt: 'Ask a parent, relative or neighbour: what do you actually do all day at work? Write their answer in two lines.' },
    { type: 'rate', prompt: 'How interesting did their job sound?', low: 'Not for me', high: 'Tell me more' }
  ])
];

const tryQuests = [
  q('try-task', 'Try it for 10 minutes', 'Try-it task', 15, [
    { type: 'choice', prompt: 'Pick a mini task.', options: ['Design a poster for a school event', 'Write a 100-word news story about your school', 'Solve a logic puzzle', 'Plan a budget for a class trip', 'Explain photosynthesis to a younger kid', 'Sketch an app that solves a problem'] },
    { type: 'text', prompt: 'Do it now, then write what you made or found.' },
    { type: 'rate', prompt: 'How much did you enjoy it?', low: 'Meh', high: 'Loved it' },
    { type: 'rate', prompt: 'How confident did you feel?', low: 'Lost', high: 'Nailed it' }
  ]),
  q('try-skills', 'Future skills map', 'Reflect', 5, [
    { type: 'multi', prompt: 'Which future skills do you want to get better at this year?', options: ['Using AI tools well', 'Public speaking', 'Coding', 'Writing', 'Design', 'Working with data', 'Teamwork', 'Time management'], max: 3 },
    { type: 'text', prompt: 'Try an AI tool for a school task with a teacher’s permission. What did it do well, and what did you have to check?' }
  ])
];

const reflectQuests = [
  q('reflect-marks', 'Marks check-in', 'Report card', 5, [
    { type: 'marks', prompt: 'Add your latest marks in the Report Card Calculator.' },
    { type: 'text', prompt: 'Which subject will you give 20 extra minutes a week?' }
  ]),
  q('reflect-plan', 'Update my plan', 'Reflect', 5, [
    { type: 'choice', prompt: 'After this year, my career list is…', options: ['Clearer', 'About the same', 'More confusing, honestly'] },
    { type: 'text', prompt: 'One thing you will try next year to learn more about a career.' }
  ])
];

const streamQuests = [
  q('stream-know', 'Know the four streams', 'Career cards', 10, [
    { type: 'choice', prompt: 'Which stream do you know least about?', options: Object.values(streams) },
    { type: 'careers', prompt: 'Save two careers from a stream you hadn’t considered.' }
  ]),
  q('stream-plan', 'My stream plan', 'Milestone', 15, [
    { type: 'stream', prompt: 'Orbi compares your interests and marks. Pick your stream and say why.' },
    { type: 'choice', prompt: 'My backup stream is…', options: Object.values(streams) },
    { type: 'text', prompt: 'Why this stream? Write it as if explaining to your parents.' }
  ])
];

const testQuests = [
  q('test-deepdive', 'Career deep-dive', 'Career cards', 15, [
    { type: 'careers', prompt: 'Pick two saved careers to deep-dive.' },
    { type: 'text', prompt: 'For each, list the entrance exams or applications you would need.' }
  ]),
  q('test-summer', 'Plan a summer project', 'Try-it task', 10, [
    { type: 'choice', prompt: 'Pick a summer plan.', options: ['Internship or job shadow', 'Online course', 'Personal project', 'Volunteering', 'Competition or olympiad'] },
    { type: 'text', prompt: 'What will you make or learn by the end of it?' }
  ])
];

const nextQuests = [
  q('next-shortlist', 'College and course shortlist', 'Plan', 15, [
    { type: 'multi', prompt: 'Where are you applying?', options: ['India', 'USA', 'UK', 'Canada', 'Australia', 'Germany', 'Not sure yet'] },
    { type: 'text', prompt: 'List up to five courses or colleges you are aiming for.' }
  ]),
  q('next-plan', 'My next-step plan with backups', 'Milestone', 15, [
    { type: 'text', prompt: 'Plan A: course, college and the exam or application it needs.' },
    { type: 'text', prompt: 'Plan B and Plan C.' },
    { type: 'multi', prompt: 'Deadlines you are tracking', options: ['JEE', 'NEET', 'CUET', 'CLAT', 'NID / UCEED', 'SAT', 'IELTS / TOEFL', 'UCAS', 'Common App'] }
  ])
];

// Four seasons a year that follow the school terms. The middle two vary by class.
export const seasons = [
  { key: 'spark', name: 'Spark', months: 'April to June', blurb: 'Find out what you’re into.' },
  { key: 'explore', name: 'Explore', months: 'July to September', blurb: 'Tour the world of work.' },
  { key: 'try', name: 'Try', months: 'October to December', blurb: 'Test careers with real mini tasks.' },
  { key: 'reflect', name: 'Reflect and plan', months: 'January to March', blurb: 'Check marks, update your plan.' }
];

export const programme = {
  8: { theme: 'Discover me', spark: sparkQuests, explore: exploreQuests, try: tryQuests, reflect: reflectQuests },
  9: { theme: 'Explore the world of work', spark: sparkQuests, explore: exploreQuests, try: tryQuests, reflect: reflectQuests },
  10: { theme: 'Choose my stream', spark: sparkQuests, explore: streamQuests, try: tryQuests, reflect: reflectQuests },
  11: { theme: 'Test my path', spark: sparkQuests, explore: testQuests, try: tryQuests, reflect: reflectQuests },
  12: { theme: 'Plan my next step', spark: sparkQuests, explore: nextQuests, try: testQuests, reflect: reflectQuests }
};

export const questsFor = grade => {
  const plan = programme[grade] || programme[8];
  return seasons.flatMap(season => plan[season.key].map(quest => ({ ...quest, season: season.key })));
};
export const allQuestKeys = [...new Set(Object.values(programme).flatMap(plan => seasons.flatMap(s => plan[s.key].map(quest => quest.key))))];

// The season that matches today's month in the Indian school year (April start).
export function currentSeason(date = new Date()) {
  const month = date.getMonth() + 1;
  return month >= 4 && month <= 6 ? 'spark' : month >= 7 && month <= 9 ? 'explore' : month >= 10 ? 'try' : 'reflect';
}

// Milestones the counsellor certifies. The Class 10 one also needs a parent's sign-off.
export const milestones = {
  'interest-profile': { title: 'Interest profile complete', grades: [8, 9], needs: ['spark-swipe', 'spark-strengths', 'spark-careers'], parent: false },
  'stream-plan': { title: 'Stream decision with evidence', grades: [10], needs: ['stream-know', 'stream-plan'], parent: true },
  'next-step-plan': { title: 'Post-school plan with backups', grades: [11, 12], needs: ['next-shortlist', 'next-plan'], parent: true }
};
export const milestoneFor = grade => Object.entries(milestones).find(([, m]) => m.grades.includes(Number(grade)))?.[0] || null;

// A one-period activity a class teacher can run with the whole section.
export const classActivities = [
  { key: 'career-charades', title: 'Career charades', minutes: 30, steps: ['Split the class into four teams.', 'Each team picks three career cards without showing others.', 'Act out a day in that job in 60 seconds; others guess.', 'After each round, ask: what subjects does this job need?'] },
  { key: 'myth-or-fact', title: 'Career myth or fact', minutes: 25, steps: ['Read a statement such as “Only Science students can become designers.”', 'Students stand on the left for myth, right for fact.', 'Reveal the answer from the career card and discuss for one minute.', 'Repeat with five statements.'] },
  { key: 'stream-debate', title: 'Stream fair debate (Class 10)', minutes: 40, steps: ['Assign four groups, one per stream.', 'Each group has 10 minutes to prepare a 2-minute pitch for its stream.', 'Pitches, then open questions.', 'Students note one new fact in the app.'] }
];

// A short personal note shown on the sign-in screen. Edit it to sound like you.
export const counsellorNote = {
  title: 'A note from your counsellor',
  body: 'I remember how confusing it felt to pick a stream at 15, with everyone giving different advice. Higher Path is the guide I wish I’d had: start with what you enjoy, learn what careers really involve, and make your big choices with someone in your corner.',
  signature: 'Higher Path career counselling team'
};
