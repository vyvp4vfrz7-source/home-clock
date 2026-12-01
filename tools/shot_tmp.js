const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const out = process.argv[2];
  for (const [name, vp, id] of [['1-front-pages', {width:1366,height:1024}, 'pfront'], ['3-iphone-front-pages', {width:390,height:844}, 'pfront'], ['4-sunday-life', {width:1366,height:1024}, 'psun'], ['5-iphone-sunday-life', {width:390,height:844}, 'psun']]) {
    const pg = await b.newPage({ viewport: vp, deviceScaleFactor: 2 });
    pg.on('pageerror', e => console.log('ERR', e.message));
    await pg.goto('http://localhost:8123/index.html?night=0'); await pg.waitForTimeout(1500);
    const n = await pg.evaluate((id) => [...document.querySelectorAll('#track > .page')].findIndex(p => p.id === id), id);
    await pg.goto('http://localhost:8123/index.html?night=0&page=' + (n + 1)); await pg.waitForTimeout(5000);
    await pg.screenshot({ path: `${out}/${name}.png` });
    if (name === '1-front-pages') { await pg.click('#fpGrid .fp >> nth=0'); await pg.waitForTimeout(3000); await pg.screenshot({ path: `${out}/2-front-big.png` }); }
    await pg.close();
  }
  await b.close();
})();
// run 1796087926
