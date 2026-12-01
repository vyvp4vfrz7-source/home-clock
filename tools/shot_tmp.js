const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const out = process.argv[2], base = process.argv[3] || 'http://localhost:8123';
  for (const [name, vp, id] of [['1-magazines', {width:1366,height:1024}, 'pmag'], ['2-front-pages', {width:1366,height:1024}, 'pfront'], ['3-iphone-magazines', {width:390,height:844}, 'pmag'], ['4-iphone-front', {width:390,height:844}, 'pfront'], ['5-sunday-life', {width:1366,height:1024}, 'psun']]) {
    const pg = await b.newPage({ viewport: vp, deviceScaleFactor: +(process.argv[4] || 1) });
    pg.on('pageerror', e => console.log('ERR', e.message));
    await pg.goto(base + '/index.html?night=0'); await pg.waitForTimeout(1500);
    const n = await pg.evaluate((id) => [...document.querySelectorAll('#track > .page')].findIndex(p => p.id === id), id);
    await pg.goto(base + '/index.html?night=0&page=' + (n + 1)); await pg.waitForTimeout(5000);
    await pg.screenshot({ path: `${out}/${name}.png` });
    await pg.close();
  }
  await b.close();
})();
