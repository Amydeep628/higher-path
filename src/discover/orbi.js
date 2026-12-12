// Orbi: Higher Path's wizard guide. An original character drawn in SVG, plus the animated intro
// and its music. The music is generated in the browser with the Web Audio API, so there is no audio file
// and nothing to license.

let orbiCount = 0;
// Orbi: an original, upbeat wizard drawn in SVG in the Higher Path teal. Parts carry data-part names
// so animateOrbis() can bring them to life with Motion.
export function orbi(mood = 'happy', size = 160) {
  const id = `o${++orbiCount}`;
  const ink = '#1f2a37';
  const eye = (cx, cy) => `<g data-part="eye"><ellipse cx="${cx}" cy="${cy}" rx="9" ry="11" fill="${ink}"/>
    <circle cx="${cx + 3}" cy="${cy - 4}" r="3.6" fill="#fff"/><circle cx="${cx - 3}" cy="${cy + 4}" r="1.6" fill="#fff" opacity=".9"/></g>`;
  const closed = (cx, cy) => `<path d="M${cx - 9} ${cy + 1} q9 -9 18 0" stroke="${ink}" stroke-width="4" stroke-linecap="round" fill="none"/>`;
  const eyes = mood === 'wink' ? `${eye(84, 118)}${closed(118, 118)}`
    : mood === 'sleepy' ? `${closed(84, 118)}${closed(118, 118)}`
      : mood === 'thinking' ? `<g transform="translate(3 -3)">${eye(84, 118)}${eye(118, 118)}</g>` : `${eye(84, 118)}${eye(118, 118)}`;
  const brows = mood === 'thinking'
    ? `<path d="M74 100 q10 -8 20 -2" stroke="${ink}" stroke-width="3.5" stroke-linecap="round" fill="none"/><path d="M108 96 q10 -6 20 2" stroke="${ink}" stroke-width="3.5" stroke-linecap="round" fill="none"/>`
    : `<path d="M75 101 q9 -7 18 -1" stroke="${ink}" stroke-width="3.5" stroke-linecap="round" fill="none"/><path d="M109 100 q9 -6 18 1" stroke="${ink}" stroke-width="3.5" stroke-linecap="round" fill="none"/>`;
  const mouth = mood === 'thinking'
    ? `<ellipse cx="104" cy="141" rx="5" ry="6" fill="${ink}"/>`
    : `<path d="M88 135 q13 18 28 0 z" fill="${ink}"/><path d="M95 142 q7 6 14 0 q-7 -4 -14 0z" fill="#fb7185"/>`;
  const spark = (x, y, r, fill) => `<path data-part="spark" d="M${x} ${y - r} L${x + r * .3} ${y - r * .3} L${x + r} ${y} L${x + r * .3} ${y + r * .3} L${x} ${y + r} L${x - r * .3} ${y + r * .3} L${x - r} ${y} L${x - r * .3} ${y - r * .3}Z" fill="${fill}"/>`;
  return `<svg class="orbi orbi-${mood}" viewBox="0 0 220 230" width="${size}" height="${size * 230 / 220}" role="img" aria-label="Orbi the wizard">
    <defs>
      <linearGradient id="${id}-robe" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2bb3a3"/><stop offset="1" stop-color="#0b6b64"/></linearGradient>
      <linearGradient id="${id}-hat" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#34c3b2"/><stop offset="1" stop-color="#0d5c56"/></linearGradient>
      <linearGradient id="${id}-gold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe08a"/><stop offset="1" stop-color="#f5b83d"/></linearGradient>
      <radialGradient id="${id}-glow"><stop offset="0" stop-color="#c1f3e7" stop-opacity=".95"/><stop offset="1" stop-color="#c1f3e7" stop-opacity="0"/></radialGradient>
      <radialGradient id="${id}-face" cx=".45" cy=".4"><stop offset="0" stop-color="#ffefe3"/><stop offset="1" stop-color="#ffd7bf"/></radialGradient>
    </defs>
    <circle data-part="glow" cx="110" cy="130" r="98" fill="url(#${id}-glow)" opacity=".55"/>
    <g data-part="ring-back"><ellipse cx="110" cy="176" rx="86" ry="20" fill="none" stroke="#62d8c8" stroke-width="3" opacity=".45"/></g>
    <g data-part="body">
      <path d="M52 222 Q54 150 110 146 Q166 150 168 222 Z" fill="url(#${id}-robe)"/>
      <path d="M58 206 Q110 220 162 206 L164 216 Q110 230 56 216Z" fill="url(#${id}-gold)" opacity=".9"/>
      <circle cx="90" cy="186" r="2.6" fill="#ffe08a"/><circle cx="132" cy="176" r="2" fill="#ffe08a"/><circle cx="118" cy="198" r="2.4" fill="#ffe08a"/>
      <g data-part="head">
        <circle cx="101" cy="122" r="44" fill="url(#${id}-face)"/>
        <ellipse cx="73" cy="134" rx="8" ry="5.5" fill="#fb7185" opacity=".38"/><ellipse cx="129" cy="134" rx="8" ry="5.5" fill="#fb7185" opacity=".38"/>
        ${brows}<g data-part="eyes">${eyes}</g>${mouth}
        <g data-part="hat">
          <path d="M50 96 Q101 70 152 96 Q150 104 101 100 Q52 104 50 96Z" fill="url(#${id}-hat)"/>
          <path d="M62 94 Q84 34 118 14 Q150 0 160 22 Q140 14 128 34 Q120 60 140 92 Q101 80 62 94Z" fill="url(#${id}-hat)"/>
          <path d="M60 92 Q101 78 142 90 L143 97 Q101 86 59 99Z" fill="url(#${id}-gold)"/>
          <path d="M108 54 a9 9 0 1 0 8 13 a7 7 0 1 1 -8 -13z" fill="#ffe08a"/>
          ${spark(90, 66, 7, '#ffe08a')}
          <circle data-part="tip" cx="160" cy="22" r="6" fill="url(#${id}-gold)"/>
        </g>
      </g>
      <g data-part="wand">
        <path d="M150 196 L176 142" stroke="#7c4a1e" stroke-width="5" stroke-linecap="round"/>
        <circle cx="152" cy="190" r="7" fill="#ffd7bf"/>
        <g data-part="wand-star">${spark(178, 136, 13, `url(#${id}-gold)`)}<circle cx="178" cy="136" r="16" fill="#ffe08a" opacity=".25"/></g>
      </g>
    </g>
    <g data-part="ring-front"><path d="M24 176 A86 20 0 0 0 196 176" fill="none" stroke="#62d8c8" stroke-width="3.5" stroke-linecap="round"/>
      <circle data-part="planet" cx="196" cy="176" r="6" fill="#62d8c8"/></g>
    ${spark(30, 60, 8, '#ffe08a')}${spark(196, 80, 6, '#c1f3e7')}${spark(40, 150, 5, '#c1f3e7')}${spark(188, 40, 4, '#ffe08a')}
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

