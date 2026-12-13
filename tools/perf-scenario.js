// Scénario de mesure pour ../jeux-thea/tools/perf-check.js (FRAMEWORK § 17) :
//   node ../jeux-thea/tools/perf-check.js . 2>&1 | tail -30
// la maison arrive → repos en repassage (rond vert + piste jaune) → repasser les 2 traits → repos en coloriage
// → frotter les zones avec 2 crayons → aide 👆 (voile + main) → fini de colorier : fête + confetti
const tracePts = () => PTS.slice(game.done).filter((_, i) => i % 3 === 0).concat([PTS[PTS.length - 1]]).map(p => toScreen(p.x, p.y));
async function stroke(h, pts) {
  const m = h.page.mouse;
  await m.move(pts[0].x, pts[0].y); await m.down();
  for (const p of pts.slice(1)) { await m.move(p.x, p.y); await h.wait(16); }
  await m.up();
}
// frotter une zone : aller-retour sur ses points à frotter (une rangée sur deux)
const zonePts = i => game.regions[i].samples.filter(([x, y]) => (x - 1) % 6 === 0 && (y - 1) % 4 === 0).map(([x, y]) => toScreen(x, y));
const crayon = k => { const r = document.querySelectorAll('.crayon')[k].getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; };
module.exports = {
  hash: '#d=maison',
  phases: [
    { name: 'arrivee', ms: 2500 },
    { name: 'repos-trace', ms: 5000, rest: true },
    { name: 'trace', run: async (page, h) => {
      for (let s = 0; s < 4; s++) {
        if (await h.eval(() => game.phase) !== 'trace') break;
        await stroke(h, await h.eval(tracePts)); await h.wait(500);
      } } },
    { name: 'repos-colorie', ms: 5000, rest: true },
    { name: 'colorie', run: async (page, h) => {
      const n = await h.eval(() => game.regions.length);
      for (let i = 0; i < n - 1; i++) {
        const c = await h.eval(crayon, i % 2 ? 2 : 5); await h.tap(c.x, c.y); await h.wait(300);
        const pts = await h.eval(zonePts, i); if (pts.length) await stroke(h, pts.slice(0, 60));
        await h.wait(400);
      } } },
    { name: 'aide', ms: 4000, run: async (page, h) => { await h.tapEl('.tk-help'); } },
    { name: 'fete', ms: 4500, run: async (page, h) => {
      // dernière zone remplie d'un coup : la fête, puis un autre dessin
      await h.eval(() => { const i = game.regions.findIndex(r => !r.filled); if (i >= 0) { game.color = game.color || CRAYONS[0].id; game.regions.forEach((r, k) => { if (!r.filled) fillRegion(k); }); } });
    } },
  ],
};
