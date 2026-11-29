// Captures pour regarder les dessins : planche de tous les dessins coloriés (planche.png), puis le jeu
// (pointillés au départ, à moitié repassé, en coloriage) en paysage, portrait et téléphone.
// node tools/shot.js [--only coeur,fleur] [--out DIR]   (défaut /tmp/dessine-shots). Dernière ligne : VERDICT: OK|FAIL
const path = require('path'), fs = require('fs'), http = require('http');
const { chromium } = require('playwright-core');
const ROOT = path.resolve(__dirname, '..');
const args = process.argv.slice(2), opt = k => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : null; };
const OUT = opt('--out') || '/tmp/dessine-shots', ONLY = (opt('--only') || '').split(',').filter(Boolean);
const CHROME = process.env.CHROME || ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/chromium'].find(p => fs.existsSync(p));
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.wav': 'audio/wav' };
const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]).replace(/\/$/, '/index.html'));
  if (!p.startsWith(ROOT) || !fs.existsSync(p)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(res);
});
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const b = await chromium.launch({ executablePath: CHROME, headless: true });
  const base = `http://127.0.0.1:${server.address().port}/index.html`;
  // planche : chaque dessin colorié au hasard
  const p = await b.newPage({ viewport: { width: 1400, height: 900 } });
  await p.goto(base);
  await p.evaluate(only => {
    const ids = Object.keys(SHAPES).filter(k => !only.length || only.includes(k));
    document.body.innerHTML = '<div style="display:grid;grid-template-columns:repeat(5,260px);gap:12px;padding:12px;background:#fdf3e1">' +
      ids.map(k => `<div style="background:#fff;border-radius:8px;padding:8px"><div style="font:14px sans-serif">${k} (n${SHAPES[k].level})</div>` +
        drawingSVG(k, SHAPES[k].regions.map((_, i) => CRAYONS[(i * 3 + k.length) % CRAYONS.length].c)).replace('<svg ', '<svg width="240" height="240" ') + '</div>').join('') + '</div>';
    document.body.style.cssText = 'display:block;overflow:auto';
  }, ONLY);
  await p.screenshot({ path: path.join(OUT, 'planche.png'), fullPage: true });
  await p.close();
  const shapes = ONLY.length ? ONLY : ['maison'];
  for (const [w, h, tag] of [[1280, 800, 'paysage'], [800, 1280, 'portrait'], [412, 915, 'tel']]) {
    const page = await b.newPage({ viewport: { width: w, height: h } });
    for (const s of shapes) {
      await page.goto(`${base}#d=${s}`); await page.waitForTimeout(600);
      await page.screenshot({ path: path.join(OUT, `${s}-${tag}-1-pointilles.png`) });
      await page.evaluate(() => { gsap.globalTimeline.timeScale(20); game.done = Math.round(PTS.length / 2); showProgress(); });
      await page.waitForTimeout(200);
      await page.screenshot({ path: path.join(OUT, `${s}-${tag}-2-moitie.png`) });
      await page.evaluate(() => { while (game.phase === 'trace') finishStroke(); });
      await page.waitForTimeout(400);
      await page.evaluate(() => { const c = document.querySelectorAll('.crayon')[1]; chooseColor(c.dataset.c, c); fillRegion(0); });
      await page.waitForTimeout(400);
      await page.screenshot({ path: path.join(OUT, `${s}-${tag}-3-coloriage.png`) });
    }
    await page.close();
  }
  await b.close(); server.close();
  console.log(`captures dans ${OUT}`); console.log('VERDICT: OK');
})().catch(e => { console.error(e); console.log('VERDICT: FAIL'); process.exit(1); });
