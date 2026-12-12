// Brings every Orbi on the page to life with Motion (motion.dev): float, blink, sparkle, wand glow and an
// entrance pop. Only transforms and opacity are animated, so it stays smooth on low-end phones.
// Motion is loaded after the first paint (a separate chunk), so the page appears fast on slow networks.
let motion;
const load = () => (motion ??= import('motion'));

const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const alive = new WeakSet();

function blinkLoop(eyes, animate) {
  if (!eyes.isConnected) return;
  setTimeout(() => {
    if (!eyes.isConnected) return;
    animate(eyes, { scaleY: [1, 0.08, 1] }, { duration: 0.22, ease: 'easeInOut' });
    blinkLoop(eyes, animate);
  }, 2200 + Math.random() * 2800);
}

export async function animateOrbis(root = document) {
  if (reduced() || !root) return;
  const { animate, stagger } = await load();
  for (const svg of root.querySelectorAll('svg.orbi')) {
    if (alive.has(svg)) continue;
    alive.add(svg);
    const part = name => svg.querySelector(`[data-part="${name}"]`);
    const all = name => svg.querySelectorAll(`[data-part="${name}"]`);
    for (const el of svg.querySelectorAll('[data-part]')) el.style.transformBox = 'fill-box';
    // Entrance: a springy pop.
    animate(svg, { scale: [0.6, 1], opacity: [0, 1], y: [20, 0] }, { type: 'spring', stiffness: 260, damping: 14 });
    // Idle: float and a gentle sway.
    animate(part('body'), { y: [0, -7, 0], rotate: [-1.5, 1.5, -1.5] }, { duration: 3.2, repeat: Infinity, ease: 'easeInOut' });
    const hat = part('hat');
    hat.style.transformOrigin = '50% 100%';
    animate(hat, { rotate: [0, -4, 3, 0] }, { duration: 4, repeat: Infinity, ease: 'easeInOut', delay: 0.6 });
    animate(part('tip'), { scale: [1, 1.35, 1] }, { duration: 1.6, repeat: Infinity, ease: 'easeInOut' });
    const wand = part('wand');
    wand.style.transformOrigin = '10% 90%';
    animate(wand, { rotate: [0, -10, 6, 0] }, { duration: 2.4, repeat: Infinity, ease: 'easeInOut' });
    animate(part('wand-star'), { rotate: [0, 180, 360], scale: [1, 1.25, 1] }, { duration: 3, repeat: Infinity, ease: 'linear' });
    animate(all('spark'), { scale: [0.4, 1.2, 0.4], opacity: [0.3, 1, 0.3] }, { duration: 1.8, repeat: Infinity, delay: stagger(0.3), ease: 'easeInOut' });
    animate(part('glow'), { scale: [0.95, 1.06, 0.95], opacity: [0.45, 0.7, 0.45] }, { duration: 3, repeat: Infinity, ease: 'easeInOut' });
    const planet = part('planet');
    animate(planet, { x: [0, -172, 0], y: [0, 10, 0] }, { duration: 5, repeat: Infinity, ease: 'easeInOut' });
    const eyes = part('eyes');
    if (eyes && svg.querySelector('[data-part="eye"]')) {
      eyes.style.transformOrigin = '50% 50%';
      blinkLoop(eyes, animate);
    }
  }
}

// A happy bounce for moments like finishing a quest or getting a Future Card.
export async function cheer(root = document) {
  if (reduced() || !root) return;
  const { animate } = await load();
  for (const svg of root.querySelectorAll('svg.orbi')) {
    animate(svg, { y: [0, -24, 0], rotate: [0, -8, 8, 0], scale: [1, 1.08, 1] }, { duration: 0.8, ease: 'easeOut' });
  }
}
