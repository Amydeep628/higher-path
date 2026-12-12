// npm run render:orbi (with `npm run dev` running). Opens the three.js render page through the Vite dev server in headless Chromium and saves each mood.
const { chromium } = require('playwright');
const fs = require('node:fs');
const path = require('node:path');
(async () => {
  const url = process.argv[2] || 'http://localhost:4173/scripts/orbi-3d/index.html';
  const out = path.resolve(__dirname, '../../public/orbi');
  fs.mkdirSync(out, { recursive: true });
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const page = await browser.newPage();
  page.on('pageerror', e => console.error(e.message));
  await page.goto(url);
  await page.waitForFunction(() => window.ready, null, { timeout: 30000 });
  for (const mood of ['happy', 'wink', 'thinking', 'content', 'blink']) {
    // Render at 768px, then scale to 480px WebP (about 24 KB each) so phones download very little.
    const data = await page.evaluate(async m => {
      const img = new Image();
      img.src = window.renderMood(m);
      await img.decode();
      const canvas = Object.assign(document.createElement('canvas'), { width: 480, height: 480 });
      const ctx = canvas.getContext('2d');
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(img, 0, 0, 480, 480);
      return canvas.toDataURL('image/webp', 0.82);
    }, mood);
    fs.writeFileSync(path.join(out, `${mood}.webp`), Buffer.from(data.split(',')[1], 'base64'));
    console.log('saved', mood);
  }
  await browser.close();
})();
