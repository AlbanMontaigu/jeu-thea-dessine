// Joue comme un enfant (souris = doigt), pour chaque dessin :
//  - repasser : un doigt loin du pointillé ne fait rien avancer ; le 1er trait se repasse en tenant le crayon par le corps
//    (décalé du trait), les suivants le doigt sur le pointillé → trait fini, puis coloriage ;
//  - colorier : sans crayon choisi, rien ne se colorie (la boîte gigote) ; un coup de crayon commencé dans une zone et
//    poussé dehors ne colorie QUE cette zone (pas de débordement, coups découpés) ; le crayon choisi sort de la boîte et suit
//    le doigt pendant qu'on frotte, puis y retourne ; frotter chaque zone → elle se remplit
//    de la couleur choisie ; une zone recoloriée change de couleur ; tout colorié → fête, le dessin va sur le frigo, un autre arrive ;
//  - mode facile (sur le premier dessin testé) : une tape trace le trait, une tape remplit la zone ;
//  - pastilles de niveau (gardées) ; mise en page à toutes les tailles : bande, feuille, boîte ne se chevauchent pas,
//    crayons ≥ 12 vmin, dans l'écran et dans la boîte, boutons dans la bande (👆 ≥ 12 vmin) ; le frigo s'ouvre et se referme ;
//  - aide : rien ne vient seul, après 8 s seul le bouton 👆 bouge ; une tape dessus = doigt fantôme / boîte qui s'allume.
// node tools/play-check.js [--only coeur,fleur] [--size 1280x800,...] [--layout] (mise en page seule)
// Les parties se jouent à la première taille ; la mise en page à toutes. Dernière ligne : VERDICT: OK|FAIL.
const path = require('path'), fs = require('fs'), http = require('http');
let chromium;
try { ({ chromium } = require('playwright-core')); } catch (e) { console.error('playwright-core manquant'); process.exit(2); }
const ROOT = path.resolve(__dirname, '..');
const args = process.argv.slice(2);
const opt = k => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : null; };
const ONLY = (opt('--only') || '').split(',').filter(Boolean);
const LAYOUT_ONLY = args.includes('--layout');
const SIZES = (opt('--size') || '1280x800,768x1024,1024x768,800x1280,1920x1080,412x915').split(',').map(s => s.split('x').map(Number));
const CHROME = process.env.CHROME || ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/chromium', '/usr/bin/google-chrome'].find(p => fs.existsSync(p));
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.wav': 'audio/wav' };
const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]).replace(/\/$/, '/index.html'));
  if (!p.startsWith(ROOT) || !fs.existsSync(p)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(res);
});

(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const browser = await chromium.launch({ executablePath: CHROME, headless: true });
  let bad = 0, played = 0;
  const base = `http://127.0.0.1:${server.address().port}/index.html`;
  for (const [si, [w, h]] of SIZES.entries()) {
    const page = await browser.newPage({ viewport: { width: w, height: h } });
    const errs = []; page.on('pageerror', e => errs.push(e.message + ' @ ' + (e.stack || '').split('\n').slice(1, 3).join(' | ')));
    await page.goto(base);
    await page.evaluate(() => { gsap.globalTimeline.timeScale(20); try { localStorage.clear(); } catch (e) {} });
    const fail = msg => { bad++; console.log(`  ✗ ${w}x${h} ${msg}`); };
    const S = () => page.evaluate(() => ({ phase: game.phase, round: game.round, shape: game.shape, stroke: game.stroke, done: game.done, level: game.level,
      refus: game.refus, frigo: game.frigo.length, color: game.color,
      regions: game.regions.map(r => ({ count: r.count, filled: r.filled, color: r.colorNow, coups: r.g.querySelectorAll('.coup').length })) }));
    const waitFor = (fn, arg, t = 8000) => page.waitForFunction(fn, arg, { timeout: t }).then(() => true).catch(() => false);
    const go = async h => { await page.evaluate(hh => { location.hash = hh; }, `${h}&r=${Math.random()}`); return waitFor(() => game.phase === 'trace' && PTS.length > 0); };
    const scr = (pts) => page.evaluate(pts => pts.map(([x, y]) => toScreen(x, y)), pts);
    const stroke = async (pts) => { // un geste continu du doigt
      await page.mouse.move(pts[0].x, pts[0].y); await page.mouse.down();
      for (const p of pts.slice(1)) await page.mouse.move(p.x, p.y);
      await page.mouse.up();
    };
    const tapScreen = async p => { await page.mouse.move(p.x, p.y); await page.mouse.down(); await page.mouse.up(); };
    const tapCrayon = async k => { const c = await page.evaluate(k => { const r = document.querySelectorAll('.crayon')[k].getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }, k); await tapScreen(c); };
    // points d'une zone (centre des points à frotter de la grille), parcours en lacets
    const zonePts = i => page.evaluate(i => game.regions[i].samples.filter(([x, y]) => (x - 1) % 6 === 0 && (y - 1) % 4 === 0).map(([x, y]) => toScreen(x, y)), i);
    const tracePts = () => page.evaluate(() => PTS.filter((_, i) => i % 4 === 0).concat([PTS[PTS.length - 1]]).map(p => toScreen(p.x, p.y)));

    // --- parties (à la première taille seulement)
    if (si === 0 && !LAYOUT_ONLY) {
      const ids = ONLY.length ? ONLY : await page.evaluate(() => Object.keys(SHAPES));
      for (const [k, id] of ids.entries()) {
        const easy = k === 0;
        await page.evaluate(e => Mode.set(e), false);
        if (!await go(`d=${id}`)) { fail(`${id} : le dessin n'arrive pas`); continue; }
        let s = await S(); if (s.shape !== id) { fail(`${id} : dessin ${s.shape} au lieu de ${id}`); continue; }
        const round = s.round, frigo0 = s.frigo;
        // doigt loin du trait : rien n'avance
        const far = await page.evaluate(() => { const out = [];
          for (let y = 2; y < 99; y += 4) for (let x = 2; x < 99; x += 4) if (PTS.every(p => Math.hypot(p.x - x, p.y - y) > 20)) out.push([x, y]);
          return out.slice(0, 12); });
        await stroke(await scr(far));
        s = await S(); if (s.done !== 0) fail(`${id} : un doigt loin du pointillé fait avancer le trait (${s.done})`);
        const nStrokes = await page.evaluate(() => SHAPES[game.shape].strokes.length);
        for (let t = 0; t < nStrokes; t++) {
          const before = (await S()).stroke;
          if (t === 0) { // tenu par le corps du crayon (14 unités au-dessus de la pointe) : le doigt suit le trait décalé
            const held = await page.evaluate(() => { const o = { x: PENCIL_DIR.x * 14, y: PENCIL_DIR.y * 14 };
              return PTS.filter((_, i) => i % 4 === 0).concat([PTS[PTS.length - 1]]).map(p => toScreen(p.x + o.x, p.y + o.y)); });
            await stroke(held);
          } else await stroke(await tracePts());
          if (!await waitFor(b => game.stroke > b || game.phase !== 'trace', before, 3000)) { s = await S(); fail(`${id} : trait ${t} non fini en le suivant (atteint ${s.done})`); break; }
        }
        if (!await waitFor(() => game.phase === 'colorie', null, 3000)) { fail(`${id} : pas de coloriage après les traits`); continue; }
        // sans crayon : rien
        const z0 = (await zonePts(0))[0];
        await stroke([z0, { x: z0.x + 20, y: z0.y + 5 }]);
        s = await S(); if (s.regions[0].coups || s.regions[0].count) fail(`${id} : colorié sans crayon choisi`);
        if (!s.refus) fail(`${id} : sans crayon, la boîte ne réagit pas`);
        // pas de débordement : commencer dans la zone 0 et sortir vers la zone 1 (ou le coin de la feuille)
        await tapCrayon(0);
        const other = s.regions.length > 1 ? (await zonePts(1)) : await scr([[2, 2], [98, 2]]);
        await stroke([z0, other[Math.floor(other.length / 2)], other[other.length - 1]]);
        s = await S();
        if (s.regions.slice(1).some(r => r.coups || r.count)) fail(`${id} : un coup de crayon déborde sur une autre zone`);
        const clipped = await page.evaluate(() => [...document.querySelectorAll('.coup')].every(c => /url\(#clip\d+\)/.test(c.parentNode.getAttribute('clip-path'))));
        if (!clipped) fail(`${id} : coups de crayon non découpés à leur zone`);
        // le crayon dans la main : visible sous le doigt pendant qu'on frotte, sa place vide dans la boîte ; parti au lâcher
        { const a = (await zonePts(0))[0], b = (await zonePts(0)).slice(-1)[0];
          await page.mouse.move(a.x, a.y); await page.mouse.down(); await page.mouse.move((a.x + b.x) / 2, (a.y + b.y) / 2); await page.mouse.move(b.x, b.y);
          await page.waitForTimeout(80);
          const h = await page.evaluate(([x, y]) => { const g = document.querySelector('.crayon-main'), tip = toScreen(gsap.getProperty(g, 'x'), gsap.getProperty(g, 'y'));
            return { op: +gsap.getProperty(g, 'opacity'), d: Math.hypot(tip.x - x, tip.y - y), vide: !!document.querySelector('.crayon.on.en-main'), angle: g.querySelector('.tenue').getAttribute('transform') }; }, [b.x, b.y]);
          if (h.angle !== 'rotate(-140)') fail(`${id} : le crayon de couleur change d'inclinaison en coloriant (${h.angle})`);
          if (h.op < .9 || h.d > 3) fail(`${id} : le crayon ne suit pas le doigt en coloriant (opacité ${h.op}, écart ${h.d.toFixed(0)} px)`);
          if (!h.vide) fail(`${id} : le crayon pris reste aussi dans la boîte`);
          await page.mouse.up(); await page.waitForTimeout(150);
          if (await page.evaluate(() => +gsap.getProperty(document.querySelector('.crayon-main'), 'opacity') > .1 || !!document.querySelector('.crayon.en-main'))) fail(`${id} : le crayon reste sur la feuille au lâcher`); }
        // frotter chaque zone avec un crayon différent
        const nReg = s.regions.length, cols = await page.evaluate(() => CRAYONS.map(c => c.id));
        for (let i = 0; i < nReg; i++) {
          if (easy) { await page.evaluate(() => Mode.set(true)); }
          await tapCrayon((i + 1) % cols.length);
          if (i === 0 && nReg > 1) { // recolorier : d'abord une couleur, puis une autre
            await stroke(await zonePts(0)); await tapCrayon(5);
          }
          if (easy) await tapScreen((await zonePts(i))[Math.floor((await zonePts(i)).length / 2)]);
          else await stroke(await zonePts(i));
          const want = i === 0 && nReg > 1 ? cols[5] : cols[(i + 1) % cols.length];
          const ok = await waitFor(([i, want]) => game.phase === 'fete' || game.phase === 'trace' && game.round > 0 || (game.regions[i].filled && game.regions[i].colorNow === want), [i, want], 3000);
          s = await S();
          if (!ok || (s.phase === 'colorie' && s.regions[i].color !== want)) fail(`${id} : zone ${i} pas remplie de ${want} (${s.regions[i] && s.regions[i].count} points, couleur ${s.regions[i] && s.regions[i].color})`);
        }
        if (easy) await page.evaluate(() => Mode.set(false));
        if (!await waitFor(r => game.round > r && game.phase === 'trace', round, 8000)) fail(`${id} : pas de fête / dessin suivant`);
        s = await S(); if (s.frigo !== frigo0 + 1) fail(`${id} : frigo à ${s.frigo} dessins (attendu ${frigo0 + 1})`);
        played++;
      }
      // mode facile : une tape trace tout seul (vérifié sur le premier dessin, ci-dessus, pour le remplissage)
      await page.evaluate(() => Mode.set(true));
      await go('d=maison');
      for (let t = 0; t < 2; t++) { await tapScreen((await scr([[50, 50]]))[0]); await waitFor(t => game.stroke > t || game.phase === 'colorie', t, 3000); }
      if ((await S()).phase !== 'colorie') fail('mode facile : une tape ne trace pas le trait');
      await page.evaluate(() => Mode.set(false));
      // niveaux
      await page.click('.niveau[data-n="3"]');
      if (!await waitFor(() => game.level === 3 && SHAPES[game.shape].level === 3 && localStorage.getItem('dessine.niveau') === '3', null, 3000)) fail('pastille de niveau 3 sans effet');
    }

    // --- aide (première taille) : rien ne vient seul ; après 8 s seul le bouton 👆 bouge ; une tape dessus = doigt fantôme,
    //     puis au coloriage sans crayon : la boîte s'allume
    if (si === 0) {
      if (await go('d=voiture&n=1')) {
        await page.waitForTimeout(900);   // 8 s à ×20 = 0,4 s
        const pre = await page.evaluate(() => ({ nudge: !!document.querySelector('.bar .tk-help.tk-nudge'), ghost: !!document.querySelector('.fantome'), boite: document.querySelector('#boite').classList.contains('aide') }));
        if (!pre.nudge) fail('aide : le bouton 👆 ne bouge pas après 8 s');
        if (pre.ghost || pre.boite) fail('aide : une aide est venue toute seule');
        await page.click('.bar .tk-help', { force: true });
        if (!await waitFor(() => !!document.querySelector('.fantome'), null, 1500)) fail('aide (trait) : pas de doigt fantôme après la tape sur 👆');
        if (await page.evaluate(() => document.querySelector('.tk-help').classList.contains('tk-nudge'))) fail('aide : le bouton bouge encore après la tape');
        await page.evaluate(() => { while (game.phase === 'trace') finishStroke(); });
        await page.waitForTimeout(900);
        if (await page.evaluate(() => document.querySelector('#boite').classList.contains('aide'))) fail('aide (coloriage) : la boîte s\'allume toute seule');
        await page.click('.bar .tk-help', { force: true });
        if (!await waitFor(() => document.querySelector('#boite').classList.contains('aide'), null, 1500)) fail('aide (coloriage) : la boîte ne s\'allume pas après la tape sur 👆');
      } else fail('aide : pas de dessin');
    }
    // --- mise en page, pendant le repassage puis le coloriage
    for (const phase of ['trace', 'colorie']) {
      if (!await go('d=voiture&n=3')) { fail('mise en page : pas de dessin'); break; }
      if (phase === 'colorie') await page.evaluate(() => { while (game.phase === 'trace') finishStroke(); });
      await page.waitForTimeout(600);
      const out = await page.evaluate(() => {
        const R = n => n.getBoundingClientRect(), vmin = Math.min(innerWidth, innerHeight) / 100, out = [];
        const inter = (a, b) => a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1;
        const inside = (a, b) => a.left >= b.left - 1 && a.right <= b.right + 1 && a.top >= b.top - 1 && a.bottom <= b.bottom + 1;
        const screen = { left: 0, top: 0, right: innerWidth, bottom: innerHeight };
        const bar = R(document.querySelector('.bar')), f = R(document.querySelector('#feuille')), b = R(document.querySelector('#boite'));
        if (inter(bar, f)) out.push('bande ∩ feuille'); if (inter(bar, b)) out.push('bande ∩ boîte'); if (inter(f, b)) out.push('feuille ∩ boîte');
        if (!inside(f, screen)) out.push('feuille hors écran'); if (!inside(b, screen)) out.push('boîte hors écran');
        if (f.width < 50 * vmin) out.push(`feuille trop petite (${(f.width / vmin).toFixed(0)} vmin)`);
        const cr = [...document.querySelectorAll('.crayon')];
        cr.forEach((c, i) => { const r = R(c);
          if (Math.min(r.width, r.height) < 12 * vmin) out.push(`crayon ${c.dataset.c} trop petit (${(Math.min(r.width, r.height) / vmin).toFixed(1)} vmin)`);
          if (!inside(r, b)) out.push(`crayon ${c.dataset.c} hors de la boîte`);
          cr.slice(i + 1).forEach(d => { if (inter(r, R(d))) out.push(`crayons ${c.dataset.c} ∩ ${d.dataset.c}`); }); });
        document.querySelectorAll('.tk-help').forEach(e => e.style.animation = 'none');   // dandinement du bouton d'aide : mesurer au repos
        const hb = document.querySelector('.bar .tk-help'); if (!hb || Math.min(R(hb).width, R(hb).height) < 12 * vmin - 1) out.push('bouton 👆 absent ou < 12 vmin');
        const btns = [...document.querySelectorAll('.bar .tk-btn, .bar .niveau, #easy-btn, #frigo-btn')];
        btns.forEach((n, i) => { const r = R(n); if (!inside(r, bar)) out.push(`bouton ${n.className || n.id} hors de la bande`);
          btns.slice(i + 1).forEach(m => { if (inter(r, R(m))) out.push(`boutons ${n.className} ∩ ${m.className}`); }); });
        // le dessin et le crayon à papier restent sur la feuille
        const svg = R(document.querySelector('#feuille svg')); if (!inside(svg, f)) out.push('dessin hors de la feuille');
        return out;
      });
      out.forEach(m => fail(`mise en page (${phase}) : ${m}`));
    }
    // le frigo s'ouvre et se referme
    await page.click('#frigo-btn');
    if (!await page.evaluate(() => !document.querySelector('#frigo').classList.contains('hidden'))) fail('le frigo ne s\'ouvre pas');
    await page.mouse.click(5, h - 5);
    if (!await page.evaluate(() => document.querySelector('#frigo').classList.contains('hidden'))) fail('le frigo ne se referme pas');
    errs.forEach(e => fail(`erreur JS : ${e}`));
    await page.close();
  }
  await browser.close(); server.close();
  console.log(`${played} dessins joués, ${SIZES.length} tailles`);
  console.log(`VERDICT: ${bad ? 'FAIL' : 'OK'}`);
  process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); console.log('VERDICT: FAIL'); process.exit(1); });
