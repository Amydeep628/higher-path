// Orbi: Higher Path's wizard guide. An original character drawn in SVG, plus the animated intro
// and its music. The music is generated in the browser with the Web Audio API, so there is no audio file
// and nothing to license.

export function orbi(mood = 'happy', size = 160) {
  const eyes = mood === 'sleepy'
    ? '<path d="M70 92q8 6 16 0M104 92q8 6 16 0" stroke="#1b1036" stroke-width="4" stroke-linecap="round" fill="none"/>'
    : mood === 'wink'
      ? '<circle cx="78" cy="92" r="8" fill="#1b1036"/><circle cx="81" cy="89" r="2.6" fill="#fff"/><path d="M104 93q8 -6 16 0" stroke="#1b1036" stroke-width="4" stroke-linecap="round" fill="none"/>'
      : '<circle cx="78" cy="92" r="8" fill="#1b1036"/><circle cx="112" cy="92" r="8" fill="#1b1036"/><circle cx="81" cy="89" r="2.6" fill="#fff"/><circle cx="115" cy="89" r="2.6" fill="#fff"/>';
  const mouth = mood === 'thinking' ? '<path d="M88 112h14" stroke="#1b1036" stroke-width="4" stroke-linecap="round"/>'
    : '<path d="M84 109q11 10 22 0" stroke="#1b1036" stroke-width="4" stroke-linecap="round" fill="none"/>';
  return `<svg class="orbi orbi-${mood}" viewBox="0 0 200 200" width="${size}" height="${size}" role="img" aria-label="Orbi the wizard">
    <defs>
      <linearGradient id="orbi-robe" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8b5cf6"/><stop offset="1" stop-color="#5b21b6"/></linearGradient>
      <radialGradient id="orbi-glow"><stop offset="0" stop-color="#d9f99d"/><stop offset="1" stop-color="#d9f99d" stop-opacity="0"/></radialGradient>
    </defs>
    <circle cx="100" cy="118" r="80" fill="url(#orbi-glow)" opacity=".35"/>
    <path d="M100 8 L148 74 Q100 64 52 74 Z" fill="url(#orbi-robe)"/>
    <circle cx="124" cy="40" r="4" fill="#d9f99d"/><circle cx="90" cy="30" r="2.5" fill="#fb7185"/>
    <path d="M100 8 q18 -6 22 8" stroke="#8b5cf6" stroke-width="6" fill="none" stroke-linecap="round"/>
    <path d="M46 182 Q48 70 100 66 Q152 70 154 182 Z" fill="url(#orbi-robe)"/>
    <ellipse cx="95" cy="100" rx="40" ry="34" fill="#ffe4d6"/>
    ${eyes}${mouth}
    <circle cx="66" cy="106" r="6" fill="#fb7185" opacity=".45"/><circle cx="124" cy="106" r="6" fill="#fb7185" opacity=".45"/>
    <g class="orbi-ring"><ellipse cx="158" cy="132" rx="24" ry="9" fill="none" stroke="#d9f99d" stroke-width="3.5"/><circle cx="158" cy="132" r="7" fill="#d9f99d"/></g>
    <path d="M140 150 q10 -8 16 -14" stroke="#ffe4d6" stroke-width="9" stroke-linecap="round" fill="none"/>
  </svg>`;
}

// An original, upbeat four-chord loop with an arpeggio and a soft beat. Starts only after a tap.
export function createMusic() {
  let context;
  let timer;
  let master;
  const chords = [[60, 64, 67, 71], [57, 60, 64, 67], [65, 69, 72, 76], [67, 71, 74, 77]];
  const freq = note => 440 * 2 ** ((note - 69) / 12);
  function tone(note, at, length, type, gain) {
    const osc = context.createOscillator();
    const amp = context.createGain();
    osc.type = type;
    osc.frequency.value = freq(note);
    amp.gain.setValueAtTime(0, at);
    amp.gain.linearRampToValueAtTime(gain, at + 0.02);
    amp.gain.exponentialRampToValueAtTime(0.0001, at + length);
    osc.connect(amp).connect(master);
    osc.start(at);
    osc.stop(at + length + 0.05);
  }
  function kick(at) {
    const osc = context.createOscillator();
    const amp = context.createGain();
    osc.frequency.setValueAtTime(140, at);
    osc.frequency.exponentialRampToValueAtTime(45, at + 0.15);
    amp.gain.setValueAtTime(0.5, at);
    amp.gain.exponentialRampToValueAtTime(0.0001, at + 0.2);
    osc.connect(amp).connect(master);
    osc.start(at);
    osc.stop(at + 0.25);
  }
  let bar = 0;
  function schedule() {
    const beat = 0.5;
    const start = context.currentTime + 0.05;
    const chord = chords[bar % chords.length];
    for (const note of chord) tone(note - 12, start, beat * 4, 'triangle', 0.05);
    for (let step = 0; step < 8; step++) tone(chord[step % 4] + 12, start + step * beat / 2, 0.22, 'sine', 0.06);
    for (let step = 0; step < 4; step++) kick(start + step * beat);
    bar += 1;
  }
  return {
    get playing() { return !!timer; },
    start() {
      const Audio = window.AudioContext || window.webkitAudioContext;
      if (!Audio) return false;
      context ||= new Audio();
      if (!master) {
        master = context.createGain();
        master.gain.value = 0.7;
        master.connect(context.destination);
      }
      context.resume();
      if (!timer) { schedule(); timer = setInterval(schedule, 2000); }
      return true;
    },
    stop() {
      clearInterval(timer);
      timer = null;
      if (master) master.gain.setTargetAtTime(0, context.currentTime, 0.3);
      master = null;
    }
  };
}

// The intro "video": six short scenes, about 18 seconds, skippable at any time.
export const introScenes = [
  { mood: 'wink', line: 'Psst. Yes, you.', sub: '' },
  { mood: 'happy', line: 'I’m Orbi. I read futures.', sub: 'Well… sort of.' },
  { mood: 'thinking', line: 'Not with magic. With you.', sub: 'Your interests. Your strengths. Your marks.' },
  { mood: 'happy', line: 'Every big career started with one small “what if”.', sub: 'Doctors, designers, AI builders, founders. All of them.' },
  { mood: 'wink', line: 'Parents, this one’s for you too.', sub: 'See what your child could become, and how to help.' },
  { mood: 'happy', line: 'Ready to see your future?', sub: '' }
];
