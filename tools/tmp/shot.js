const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const url = 'http://localhost:8765/skylive.html';
  for (const [n, w, h] of [['ipad', 1366, 1024], ['phone', 390, 844]]) {
    const p = await b.newPage({ viewport: { width: w, height: h } });
    p.on('pageerror', e => console.log('ERR', e.message));
    await p.goto(url);
    await p.waitForTimeout(16000);
    await p.screenshot({ path: `preview-sky-${n}.png` });
  }
  await b.close();
})();
// r
