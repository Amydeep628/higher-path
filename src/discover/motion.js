// Brings every 3D Orbi on the page to life with Motion (motion.dev): float, 3D turn, blink, sparkle, glow and an
// entrance pop. Only transforms and opacity are animated, so it stays smooth on low-end phones.
// Motion is loaded after the first paint (a separate chunk), so the page appears fast on slow networks.
let motion;
const load = () => (motion ??= import('motion'));

const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const alive = new WeakSet();

function blinkLoop(lid, animate) {
  if (!lid.isConnected) return;
  setTimeout(() => {
    if (!lid.isConnected) return;
    animate(lid, { opacity: [0, 1, 1, 0] }, { duration: 0.24, times: [0, 0.2, 0.7, 1] });
    blinkLoop(lid, animate);
  }, 2400 + Math.random() * 2800);
}

export async function animateOrbis(root = document) {
  if (reduced() || !root) return;
  const { animate, stagger } = await load();
  for (const orbi of root.querySelectorAll('.orbi')) {
    if (alive.has(orbi)) continue;
    alive.add(orbi);
    const part = name => orbi.querySelector(`[data-part="${name}"]`);
    // Entrance: a springy pop.
    animate(orbi, { scale: [0.6, 1], opacity: [0, 1], y: [20, 0] }, { type: 'spring', stiffness: 260, damping: 14 });
    // Idle: float with a slow 3D turn, so the rendered model feels like it is turning in space.
    animate(part('body'), { y: [0, -8, 0], rotateY: [-9, 9, -9], rotate: [-1.5, 1.5, -1.5] }, { duration: 4, repeat: Infinity, ease: 'easeInOut' });
    animate(part('shadow'), { scaleX: [1, 0.82, 1], opacity: [0.5, 0.3, 0.5] }, { duration: 4, repeat: Infinity, ease: 'easeInOut' });
    animate(part('glow'), { scale: [0.94, 1.08, 0.94], opacity: [0.5, 0.85, 0.5] }, { duration: 3, repeat: Infinity, ease: 'easeInOut' });
    animate(orbi.querySelectorAll('[data-part="spark"]'), { scale: [0.4, 1.25, 0.4], opacity: [0.2, 1, 0.2] }, { duration: 1.8, repeat: Infinity, delay: stagger(0.35), ease: 'easeInOut' });
    const lid = part('blink');
    if (lid) blinkLoop(lid, animate);
  }
}

// A happy bounce for moments like finishing a quest or getting a Future Card.
export async function cheer(root = document) {
  if (reduced() || !root) return;
  const { animate } = await load();
  for (const orbi of root.querySelectorAll('.orbi')) {
    animate(orbi, { y: [0, -24, 0], rotate: [0, -8, 8, 0], scale: [1, 1.08, 1] }, { duration: 0.8, ease: 'easeOut' });
  }
}
