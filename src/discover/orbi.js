// Orbi: Higher Path's wizard guide. An original 3D character, plus the animated intro
// and its music. The music is generated in the browser with the Web Audio API, so there is no audio file
// and nothing to license.

// Orbi is a 3D character, modelled and lit in three.js (scripts/orbi-3d) and rendered ahead of time to small
// transparent WebP images, one per mood. Phones only download a 24 KB picture, so Orbi looks 3D on any
// device, including cheap Android phones and older iPhones, with no WebGL needed. animateOrbis() in
// motion.js then brings the picture to life: float, tilt, blink, sparkles and a glow.
const files = { happy: 'happy', wink: 'wink', thinking: 'thinking', sleepy: 'content', content: 'content' };
const spark = (x, y, r, fill) => `<path data-part="spark" d="M${x} ${y - r} L${x + r * .3} ${y - r * .3} L${x + r} ${y} L${x + r * .3} ${y + r * .3} L${x} ${y + r} L${x - r * .3} ${y + r * .3} L${x - r} ${y} L${x - r * .3} ${y - r * .3}Z" fill="${fill}"/>`;

export function orbi(mood = 'happy', size = 160) {
  const file = files[mood] || 'happy';
  const blink = file === 'happy' ? `<img class="orbi-blink" data-part="blink" src="/orbi/blink.webp" alt="" width="${size}" height="${size}" decoding="async" draggable="false">` : '';
  return `<span class="orbi orbi-3d orbi-${mood}" role="img" aria-label="Orbi the wizard" style="--orbi-size:${size}px">
    <span class="orbi-glow" data-part="glow"></span><span class="orbi-shadow" data-part="shadow"></span>
    <span class="orbi-figure" data-part="body"><img src="/orbi/${file}.webp" alt="" width="${size}" height="${size}" decoding="async" draggable="false">${blink}</span>
    <svg class="orbi-sparks" viewBox="0 0 100 100" aria-hidden="true">${spark(12, 22, 4, '#ffe08a')}${spark(90, 34, 3, '#c1f3e7')}${spark(8, 66, 2.6, '#c1f3e7')}${spark(86, 12, 2.2, '#ffe08a')}</svg>
  </span>`;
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

