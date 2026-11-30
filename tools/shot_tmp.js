const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const out = process.argv[2];
  const shots = [['1-magazines', 'pmag', {width:1366,height:1024}], ['2-front-pages','pfront',{width:1366,height:1024}], ['5-iphone-magazines','pmag',{width:390,height:844}], ['6-iphone-front-pages','pfront',{width:390,height:844}]];
  for (const [name, id, vp] of shots) {
    const pg = await b.newPage({ viewport: vp, deviceScaleFactor: 2 });
    pg.on('pageerror', e => console.log('ERR', e.message));
    const n = await (async () => { await pg.goto('http://localhost:8123/index.html?night=0'); await pg.waitForTimeout(1500); return pg.evaluate(id => [...document.querySelectorAll('#track > .page')].findIndex(p => p.id === id), id); })();
    await pg.goto('http://localhost:8123/index.html?night=0&page=' + (n + 1)); await pg.waitForTimeout(4000);
    await pg.screenshot({ path: `${out}/${name}.png` });
    if (name === '1-magazines') { await pg.click('#mgGrid li >> nth=3'); await pg.waitForTimeout(1500); await pg.screenshot({ path: `${out}/3-story.png` }); }
    if (name === '2-front-pages') { await pg.click('#fpGrid .fp >> nth=0'); await pg.waitForTimeout(2500); await pg.screenshot({ path: `${out}/4-front-big.png` }); }
    await pg.close();
  }
  await b.close();
})();
