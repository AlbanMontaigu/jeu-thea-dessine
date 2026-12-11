/* ====== Trace et colorie : moteur ======
   1. Repasser : un dessin en pointillés ; le crayon à papier attend sur le rond vert. Elle repasse le trait au doigt :
      le crayon reste collé au pointillé et avance seulement si le doigt le suit (de l'avant, jamais de raccourci).
      Trait fini → le suivant ; tous finis → le dessin s'anime (yeux, ficelle, fenêtres…).
   2. Colorier : elle choisit un crayon dans la boîte, frotte une zone. Le coloriage reste DANS la zone où le doigt
      s'est posé (clipPath) : impossible de déborder. Assez frotté → la zone se remplit d'un coup, bien propre.
      Une zone déjà coloriée peut changer de couleur. Toutes coloriées → fête, le dessin va sur le frigo, un autre arrive.
   Mode facile (🐣, 2 tapes) : tolérance plus large, une tape trace le trait toute seule et remplit la zone.
   Pas d'échec : sans crayon choisi, la boîte gigote ; hors du dessin, rien.
   Pile (docs/FRAMEWORK.md § 2, 6) : GSAP (Draggable, timelines, delayedCall), Howler, canvas-confetti. */
gsap.registerPlugin(Draggable, MotionPathPlugin);
gsap.defaults({ overwrite: 'auto' });

/* ====== Raccourcis ====== */
const $ = (s, root = document) => root.querySelector(s);
const $$ = (s, root = document) => [...root.querySelectorAll(s)];
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const rand = (a, b) => a + Math.random() * (b - a);
const pick = arr => arr[Math.floor(Math.random() * arr.length)];
const centerOf = node => { const r = node.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; };
const VM = () => Math.min(innerWidth, innerHeight) / 100;
const vm = n => n * VM();
const NS = 'http://www.w3.org/2000/svg';
const svgNode = (tag, attrs) => { const n = document.createElementNS(NS, tag); for (const k in attrs) n.setAttribute(k, attrs[k]); return n; };
const store = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* navigation privée : pas gardé */ } } };
const fx = $('#fx'), feuilleEl = $('#feuille'), boiteEl = $('#boite'), frigoBtn = $('#frigo-btn'), frigoEl = $('#frigo'),
  niveauxEl = $('.niveaux'), easyBtn = $('#easy-btn'), dernierEl = $('#dernier');

/* ====== Portée d'un dessin (gsap.context, FRAMEWORK § 6.8) ====== */
const Scope = {
  ctx: gsap.context(() => {}),
  reset() { this.ctx.revert(); this.ctx = gsap.context(() => {}); fx.replaceChildren(); },
  run(fn) { let r; this.ctx.add(() => { r = fn(); }); return r; },
  bind(fn) {
    const c = this.ctx, scope = this;
    return function (...a) { if (c !== scope.ctx) return; let r; c.add(() => { r = fn.apply(this, a); }); return r; };
  },
};
const later = (s, fn) => Scope.run(() => gsap.delayedCall(s, Scope.bind(fn)));
const bump = node => Scope.run(() =>
  gsap.to(node, { keyframes: { rotation: [0, -6, 6, 0], scale: [1, 1.06, 1.06, 1] }, duration: .45, data: 'pop', transformOrigin: '50% 50%' }));

const SPARK_COLORS = ['#ffd23f', '#ff8fb1', '#7ed4ff', '#9be38a', '#ffb703'];
function sparkle(x, y, n = 8, colors = SPARK_COLORS) {
  Scope.run(() => {
    for (let i = 0; i < n; i++) {
      const s = el('div', 'spark', STAR(pick(colors))); fx.appendChild(s);
      s.style.width = s.style.height = '4vmin';
      const a = (i / n) * Math.PI * 2, d = rand(vm(7), vm(16));
      gsap.fromTo(s, { x, y, xPercent: -50, yPercent: -50 },
        { x: x + Math.cos(a) * d, y: y + Math.sin(a) * d, scale: .3, rotation: rand(-90, 90), opacity: 0, duration: .8, ease: 'power2.out', onComplete: () => s.remove() });
    }
  });
}
function party() {
  if (typeof confetti !== 'function') return;
  const opts = { particleCount: 60, spread: 75, startVelocity: 50, disableForReducedMotion: true,
    colors: ['#ff5c93', '#ffd23f', '#2ec4b6', '#8e6bff', '#ff9f1c', '#6ad35a', '#4fb8ee'] };
  confetti({ ...opts, angle: 60, origin: { x: 0, y: .8 } });
  confetti({ ...opts, angle: 120, origin: { x: 1, y: .8 } });
}
/* Fait voler un dessin en arc. .then(fn) : fn à l'arrivée, jamais si le dessin a changé. */
function fly(html, from, to, { size = 16, dur = .7, endScale = 1 } = {}) {
  const f = el('div', 'flyer', html); fx.appendChild(f);
  f.style.width = f.style.height = size + 'vmin';
  const arrive = [];
  Scope.run(() => {
    gsap.set(f, { x: from.x, y: from.y, xPercent: -50, yPercent: -50 });
    gsap.timeline({ onComplete: () => { f.remove(); arrive.forEach(fn => fn()); } })
      .to(f, { duration: dur, ease: 'power1.inOut', motionPath: { path: [{ x: (from.x + to.x) / 2, y: Math.min(from.y, to.y) - vm(10) }, to], curviness: 1 } }, 0)
      .to(f, { duration: dur, scale: endScale, rotation: 8 }, 0);
  });
  return { then(fn) { arrive.push(Scope.bind(fn)); } };
}

/* ====== Sons (bruitages seulement, le jeu se comprend sans) ====== */
const SND = {};
const lastPlay = {};
function sound(n, every = 0) {
  const t = performance.now(); if (every && t - (lastPlay[n] || 0) < every) return; lastPlay[n] = t;
  try { if (!SND[n]) SND[n] = new Howl({ src: [`sounds/${n}.wav`], volume: .5 }); SND[n].play(); } catch (e) { /* sans son, tant pis */ }
}

/* ====== Mode facile (bouton 🐣 pour les parents, 2 tapes, gardé sur la tablette) ====== */
const Mode = {
  easy: store.get('thea-dessine-facile') === '1',
  set(v) { this.easy = !!v; store.set('thea-dessine-facile', v ? '1' : '0'); easyBtn.classList.toggle('on', this.easy); },
};
let easyArmed = null;
easyBtn.onclick = () => {
  const disarm = () => { if (easyArmed) easyArmed.kill(); easyArmed = null; easyBtn.classList.remove('armed'); };
  if (easyArmed) { disarm(); Mode.set(!Mode.easy); gsap.fromTo(easyBtn, { scale: .7 }, { scale: 1, duration: .3, ease: 'back.out(3)' }); return; }
  easyBtn.classList.add('armed'); easyArmed = gsap.delayedCall(2, disarm);
};

/* ====== État ====== */
const game = {
  phase: 'trace',   // trace | colorie | fete
  level: 1,         // 1, 2, 3 (LEVELS) ; gardé sur la tablette, #n=2 le force
  shape: null,      // clé de SHAPES
  stroke: 0,        // trait en cours de repasse
  done: 0,          // indice du point atteint sur ce trait (PTS)
  auto: false,      // mode facile : le crayon trace tout seul
  regions: [],      // [{ d, path2d, samples:[[x,y]], hit:Uint8Array, count, color, filled, g }]
  color: null,      // crayon choisi (id de CRAYONS)
  active: -1,       // zone qu'on est en train de frotter
  last: null,       // dernier point du doigt (repère du dessin)
  round: 0, lastShape: null, forced: null,
  frigo: [],        // [{ s, c:[couleurs] }] gardés sur la tablette
  refus: 0,         // gestes sans effet (pour les tests)
};
const STEP = .5;    // les traits sont échantillonnés tous les 0,5 unité
let PTS = [];       // points du trait en cours : [{x, y}]
const L = () => LEVELS[game.level];
const tol = () => L().tol * (Mode.easy ? SETTINGS.easyTol : 1);
const svgEl = () => $('svg', feuilleEl);   // le dessin (zones, détails, pointillés, traits) ; le crayon est dans svg.haut
const pileEl = () => $('.pile', feuilleEl);
// un rond du repère du dessin en élément HTML : boîte de 2h unités (h = rayon + trait), centrée sur left/top (1 unité = 1 % de la feuille)
const rond = (cls, r, fill, stroke = 'none', sw = 0, h = r + sw) => `<i class="${cls}" style="width:${2 * h}%;height:${2 * h}%;margin:-${h}% 0 0 -${h}%">`
  + `<svg viewBox="${-h} ${-h} ${2 * h} ${2 * h}"><circle r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/></svg></i>`;
// déplacement composé (translate) jusqu'au point p : en % de la largeur de l'élément
const toward = (n, p) => { const w = parseFloat(n.style.width); return `${p.x * 100 / w}% ${p.y * 100 / w}%`; };
// boucles sans fin = animations du navigateur (composées sur le GPU, rien à repeindre) ; arrêtées au trait / dessin suivant
const SINE = 'cubic-bezier(.37, 0, .63, 1)';
let loops = [], pisteAnim = null;
function loop(n, frames, o) { const a = n.animate(frames, { iterations: Infinity, ...o }); loops.push(a); return a; }
function stopLoops() { loops.forEach(a => a.cancel()); loops = []; pisteAnim = null; }
const part = n => $(`g.${n}`, svgEl());
function toSvg(px, py) { const s = svgEl(), p = s.createSVGPoint(); p.x = px; p.y = py; return p.matrixTransform(s.getScreenCTM().inverse()); }
function toScreen(x, y) { const s = svgEl(), p = s.createSVGPoint(); p.x = x; p.y = y; const r = p.matrixTransform(s.getScreenCTM()); return { x: r.x, y: r.y }; }
const CTX = document.createElement('canvas').getContext('2d');
const inside = (r, x, y) => CTX.isPointInPath(r.path2d, x, y);

/* ====== Un dessin arrive ====== */
function chooseShape() {
  const f = game.forced; game.forced = null; // raccourci : seulement le premier dessin, puis on varie
  if (f && SHAPES[f]) return f;
  const pool = Object.keys(SHAPES).filter(k => SHAPES[k].level === game.level && k !== game.lastShape);
  return pick(pool);
}
function startRound() {
  Scope.reset(); clearHelp();
  game.round++; game.shape = chooseShape(); game.lastShape = game.shape;
  game.stroke = 0; game.done = 0; game.auto = false; game.color = null; game.active = -1; game.refus = 0;
  const S = SHAPES[game.shape];
  // couches, de bas en haut : zones (fond blanc, coups de crayon découpés, remplissage) | détails | pointillés | traits repassés | repères | crayon
  // marques (rond vert, piste jaune) et doigt fantôme = éléments HTML animés par le navigateur, entre le dessin et le crayon (FRAMEWORK § 17)
  stopLoops();
  feuilleEl.innerHTML = `<div class="pile"><svg viewBox="0 0 100 100" xmlns="${NS}"><defs>${S.regions.map((d, i) => `<clipPath id="clip${i}"><path d="${d}"/></clipPath>`).join('')}</defs>
    <g class="regions">${S.regions.map((d, i) => `<g class="zone" data-i="${i}"><path class="fond" d="${d}" fill="#fff"/>
      <path class="plein" d="${d}" fill="#fff" opacity="0"/><g class="coups" clip-path="url(#clip${i})"></g></g>`).join('')}</g>
    <g class="details" opacity="0">${detailsSVG(S)}</g>
    <g class="guides">${S.strokes.map((d, i) => `<path class="guide" data-i="${i}" d="${d}"/>`).join('')}</g>
    <g class="traces">${S.strokes.map((d, i) => `<path class="trace" data-i="${i}" d="${d}"/>`).join('')}</g>
    </svg><div class="marques">${rond('depart', 4.2, '#4ade80', '#fff', 1.6)}${rond('piste', 1.8, '#ffb703')}</div>
    <svg class="haut" viewBox="0 0 100 100" xmlns="${NS}"><g class="crayon-papier">${PENCIL}</g><g class="crayon-main" opacity="0"></g></svg></div>`;
  game.regions = S.regions.map((d, i) => ({ d, path2d: new Path2D(d), samples: [], hit: null, count: 0, color: null, filled: false,
    g: $(`.zone[data-i="${i}"]`, svgEl()) }));
  // points à frotter : grille de 2 unités, chaque point va à la zone du DESSUS (une zone cachée sous une autre n'est pas à colorier)
  for (let x = 1; x < 100; x += 2) for (let y = 1; y < 100; y += 2) {
    for (let i = game.regions.length - 1; i >= 0; i--) if (inside(game.regions[i], x, y)) { game.regions[i].samples.push([x, y]); break; }
  }
  game.regions.forEach(r => { r.hit = new Uint8Array(r.samples.length); });
  $$('.trace', svgEl()).forEach(p => { const t = p.getTotalLength(); p.style.strokeDasharray = `0 ${t + 2}`; });
  boiteEl.classList.add('ferme'); drawBox();
  game.phase = 'trace';
  Scope.run(() => gsap.from(pileEl(), { scale: .85, opacity: 0, duration: .45, ease: 'back.out(2)', transformOrigin: '50% 50%' }));
  startStroke();
}

/* ====== 1. Repasser les pointillés ====== */
function startStroke() {
  const g = $(`.guide[data-i="${game.stroke}"]`, svgEl()), len = g.getTotalLength();
  PTS = []; for (let l = 0; l <= len; l += STEP) { const p = g.getPointAtLength(l); PTS.push({ x: p.x, y: p.y }); }
  const end = g.getPointAtLength(len); PTS.push({ x: end.x, y: end.y });
  game.done = 0;
  const dep = $('.depart', feuilleEl), pen = $('.crayon-papier', feuilleEl);
  stopLoops();
  dep.style.left = PTS[0].x + '%'; dep.style.top = PTS[0].y + '%';
  gsap.set(dep, { opacity: 1 });
  Scope.run(() => {
    gsap.fromTo(dep, { scale: 0 }, { scale: 1, duration: .35, ease: 'back.out(3)' });
    gsap.to(pen, { x: PTS[0].x, y: PTS[0].y, duration: game.stroke ? .5 : 0, ease: 'power2.inOut' });
  });
  // le rond vert respire ; la petite piste jaune court devant le crayon : elle montre dans quel sens aller
  loop(dep.firstElementChild, { scale: [1, 1.35] }, { duration: 600, delay: 350, direction: 'alternate', easing: SINE });
  pisteAnim = loop($('.piste', feuilleEl), pisteFrames(), { duration: 900, easing: 'linear' });
  armHelp();
}
// la piste : 14 unités devant le crayon, en s'effaçant
function pisteFrames() {
  const n = Math.round(14 / STEP), f = [], piste = $('.piste', feuilleEl);
  for (let k = 0; k <= n; k++) { const p = PTS[Math.min(PTS.length - 1, game.done + k)]; f.push({ translate: toward(piste, p), opacity: 1 - k / n }); }
  return f;
}
function showProgress() {
  const p = PTS[game.done], t = $(`.trace[data-i="${game.stroke}"]`, svgEl());
  if (!t || !p) return;
  t.style.strokeDasharray = `${game.done * STEP} ${PTS.length * STEP + 2}`; t.classList.toggle('on', game.done > 0);
  if (pisteAnim) pisteAnim.effect.setKeyframes(pisteFrames());
  if (game.done > 0) { const dep = $('.depart', feuilleEl); if (+gsap.getProperty(dep, 'opacity') === 1) Scope.run(() => gsap.to(dep, { opacity: 0, duration: .25 })); }
  gsap.set($('.crayon-papier', feuilleEl), { x: p.x, y: p.y });
}
// le doigt est en p (repère du dessin) : le crayon avance jusqu'au point du pointillé le plus proche, un peu plus loin seulement
function follow(p) {
  if (game.phase !== 'trace' || game.auto) return;
  const end = Math.min(PTS.length - 1, game.done + Math.round(SETTINGS.lookAhead / STEP));
  let best = -1, bd = Infinity;
  for (let i = game.done; i <= end; i++) { const d = Math.hypot(PTS[i].x - p.x, PTS[i].y - p.y); if (d < bd) { bd = d; best = i; } }
  if (bd > tol() || best <= game.done) return;
  game.done = best; showProgress(); sound('scratch', 260); armHelp();
  if (game.done >= PTS.length - 1 - Math.round(1.5 / STEP)) finishStroke();
}
// mode facile : une tape et le crayon repasse le trait tout seul
function autoTrace() {
  if (game.phase !== 'trace' || game.auto) return;
  game.auto = true; clearHelp();
  const o = { i: game.done };
  Scope.run(() => gsap.to(o, { i: PTS.length - 1, duration: (PTS.length - game.done) * STEP / 70, ease: 'none',
    onUpdate: () => { if (game.phase !== 'trace' || !game.auto) return; game.done = Math.round(o.i); showProgress(); sound('scratch', 260); }, // revert() rejoue onUpdate
    onComplete: Scope.bind(() => { game.auto = false; finishStroke(); }) }));
}
function finishStroke() {
  game.done = PTS.length - 1; showProgress();
  const i = game.stroke, guide = $(`.guide[data-i="${i}"]`, svgEl()), end = PTS[PTS.length - 1], s = toScreen(end.x, end.y);
  sound('ding'); sparkle(s.x, s.y, 8);
  Scope.run(() => gsap.to(guide, { opacity: 0, duration: .3 }));
  game.stroke++;
  if (game.stroke < SHAPES[game.shape].strokes.length) startStroke();
  else startColoring();
}

/* ====== 2. Colorier ====== */
function startColoring() {
  game.phase = 'colorie'; clearHelp();
  const svg = svgEl();
  Scope.run(() => {
    gsap.to($('.marques', feuilleEl), { opacity: 0, duration: .25, onComplete: stopLoops });
    gsap.to($('.crayon-papier', feuilleEl), { opacity: 0, scale: .4, duration: .4, transformOrigin: '0 0' });
    // le dessin prend vie : il saute, ses détails apparaissent
    gsap.timeline()
      .to(pileEl(), { scale: 1.06, duration: .2, transformOrigin: '50% 60%' })
      .to(pileEl(), { scale: 1, duration: .45, ease: 'elastic.out(1, .4)' })
      .fromTo($('.details', svg), { opacity: 0 }, { opacity: 1, duration: .4 }, .1);
  });
  boiteEl.classList.remove('ferme');
  later(.4, () => { const b = $$('.crayon', boiteEl); Scope.run(() => gsap.from(b, { y: vm(3), duration: .35, stagger: .04, ease: 'back.out(3)' })); });
  armHelp();
}
function drawBox() {
  boiteEl.replaceChildren(...CRAYONS.map(c => {
    const b = el('div', 'crayon' + (game.color === c.id ? ' on' : ''), CRAYON(c.c));
    b.dataset.c = c.id; b.setAttribute('role', 'button'); b.setAttribute('aria-label', c.id);
    b.onpointerdown = () => chooseColor(c.id, b);
    return b;
  }));
}
function chooseColor(id, b) {
  if (game.phase !== 'colorie') { sound('non'); bump(boiteEl); return; }
  game.color = id; $$('.crayon', boiteEl).forEach(n => n.classList.toggle('on', n === b));
  sound('pop'); Scope.run(() => gsap.fromTo(b, { scale: .85 }, { scale: 1, duration: .3, ease: 'back.out(3)', data: 'pop' }));
  boiteEl.classList.remove('aide'); armHelp();
}
const colorOf = id => (CRAYONS.find(c => c.id === id) || {}).c;
const regionAt0 = p => { for (let i = game.regions.length - 1; i >= 0; i--) if (inside(game.regions[i], p.x, p.y)) return i; return -1; };
// doigt posé sur le contour (ou une pointe fine) : on prend la zone juste à côté, à moins de 3,5 unités
function regionAt(p) {
  let i = regionAt0(p); if (i >= 0) return i;
  for (const r of [1.5, 3.5]) for (let k = 0; k < 8; k++) {
    const a = k * Math.PI / 4; i = regionAt0({ x: p.x + Math.cos(a) * r, y: p.y + Math.sin(a) * r }); if (i >= 0) return i;
  }
  return -1;
}
function noColor() { game.refus++; sound('non'); bump(boiteEl); boiteEl.classList.add('aide'); later(1.2, () => boiteEl.classList.remove('aide')); }
// le doigt se pose : la zone touchée devient la seule où ce coup de crayon peut aller
function rubStart(p) {
  if (game.phase !== 'colorie') return;
  const i = regionAt(p);
  if (i < 0) { game.active = -1; return; }
  if (!game.color) { game.active = -1; noColor(); return; }
  game.active = i; game.last = p;
  const r = game.regions[i], w = L().brush * 2;
  r.cur = svgNode('path', { class: 'coup', d: `M${p.x.toFixed(1)} ${p.y.toFixed(1)} l.01 0`, stroke: colorOf(game.color), 'stroke-width': w });
  $('.coups', r.g).appendChild(r.cur);
  cover(r, p, p); armHelp();
}
function rubMove(p) {
  if (game.phase !== 'colorie' || game.active < 0) return;
  const r = game.regions[game.active];
  r.cur.setAttribute('d', r.cur.getAttribute('d') + ` L${p.x.toFixed(1)} ${p.y.toFixed(1)}`);
  cover(r, game.last, p); game.last = p; sound('scratch', 220);
}
// marque les points de la zone sous le crayon, le long du segment a → b ; assez frotté → elle se remplit
function cover(r, a, b) {
  const rad = L().brush, n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / (rad / 2)));
  for (let k = 0; k <= n; k++) {
    const x = a.x + (b.x - a.x) * k / n, y = a.y + (b.y - a.y) * k / n;
    r.samples.forEach(([sx, sy], j) => { if (!r.hit[j] && (sx - x) ** 2 + (sy - y) ** 2 < rad * rad) { r.hit[j] = 1; r.count++; } });
  }
  if (r.count >= r.samples.length * L().cover && r.colorNow !== game.color) fillRegion(game.regions.indexOf(r));
}
function fillRegion(i) {
  const r = game.regions[i]; if (!r || !game.color) return;
  r.color = game.color; r.colorNow = game.color; r.filled = true; r.hit.fill(0); r.count = 0; r.cur = null;
  if (game.active === i) game.active = -1;
  const plein = $('.plein', r.g), coups = $('.coups', r.g), old = [...coups.children];
  plein.setAttribute('fill', colorOf(r.color));
  const c = r.samples.reduce((m, [x, y]) => ({ x: m.x + x / r.samples.length, y: m.y + y / r.samples.length }), { x: 0, y: 0 }), s = toScreen(c.x, c.y);
  sound('ding'); sparkle(s.x, s.y, 7, [colorOf(r.color), '#ffd23f', '#fff']);
  Scope.run(() => {
    gsap.fromTo(plein, { opacity: .3 }, { opacity: 1, duration: .45 });
    gsap.to(old, { opacity: 0, duration: .45, onComplete: () => old.forEach(n => n.remove()) });
    gsap.fromTo(r.g, { scale: 1 }, { keyframes: { scale: [1, 1.04, 1] }, duration: .4, transformOrigin: '50% 50%', data: 'pop' });
  });
  // une zone recoloriée repart de zéro : on peut changer d'avis autant qu'on veut
  if (game.phase === 'colorie' && game.regions.every(z => z.filled)) finish();
  else armHelp();
}
// mode facile : une tape sur une zone la remplit
function tapFill(p) {
  if (game.phase !== 'colorie') return;
  const i = regionAt(p); if (i < 0) return;
  if (!game.color) return noColor();
  if (game.regions[i].colorNow === game.color) return bump(game.regions[i].g);
  touchDown(p); fillRegion(i);
}

/* ====== Le crayon de couleur dans la main : il quitte la boîte, sa pointe suit le doigt, toujours incliné pareil (il ne se secoue pas, Alban 29/11) ====== */
const handEl = () => $('.crayon-main', feuilleEl);
function handIn(p) {
  const g = handEl(); if (!g || !game.color) return;
  // CRAYON : pointe en (20,4) de son repère 40×100, corps vers le bas ; ici pointe en (0,0), corps vers le haut à droite
  g.innerHTML = `<g class="tenue" transform="rotate(-140)"><g transform="scale(.24) translate(-20 -4)">${CRAYON(colorOf(game.color)).replace(/^<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '')}</g></g>`;
  gsap.killTweensOf(g); gsap.set(g, { x: p.x, y: p.y }); gsap.to(g, { opacity: 1, duration: .1 });
  const b = $(`.crayon[data-c="${game.color}"]`, boiteEl); if (b) b.classList.add('en-main');
}
function handMove(p) {
  const g = handEl(); if (!g || !g.firstChild) return;
  gsap.set(g, { x: p.x, y: p.y });
}
function handOut() {
  const g = handEl(); if (g) gsap.to(g, { opacity: 0, duration: .2 });
  $$('.crayon.en-main', boiteEl).forEach(b => b.classList.remove('en-main'));
}
// mode facile : une tape = le crayon se pose sur la zone le temps qu'elle se remplisse, puis retourne dans la boîte
function touchDown(p) {
  handIn(p); if (handEl()) later(.45, handOut);
}

/* ====== Fête, puis le dessin va sur le frigo ====== */
function finish() {
  game.phase = 'fete'; clearHelp(); game.active = -1; handOut();
  boiteEl.classList.add('ferme');
  const svg = pileEl();
  party(); sound('ding');
  Scope.run(() => gsap.timeline()
    .to(svg, { keyframes: { rotation: [0, -4, 4, -2, 0], scale: [1, 1.08, 1.08, 1.04, 1] }, duration: 1, transformOrigin: '50% 60%' }));
  const item = { s: game.shape, c: game.regions.map(r => colorOf(r.color)) };
  game.frigo.push(item); game.frigo = game.frigo.slice(-SETTINGS.frigoMax);
  store.set('dessine.frigo', JSON.stringify(game.frigo));
  later(1.4, () => {
    const from = centerOf(feuilleEl), size = feuilleEl.getBoundingClientRect().width / VM();
    Scope.run(() => gsap.to(svg, { opacity: 0, duration: .2 }));
    fly(drawingSVG(item.s, item.c), from, centerOf(frigoBtn), { size, endScale: 7 / size, dur: .8 })
      .then(() => { sound('tampon'); drawFrigoBtn(); Scope.run(() => gsap.fromTo(frigoBtn, { scale: 1.25 }, { scale: 1, duration: .4, ease: 'back.out(3)' })); later(.6, startRound); });
  });
}
function drawFrigoBtn() {
  const last = game.frigo[game.frigo.length - 1];
  dernierEl.innerHTML = last ? drawingSVG(last.s, last.c) : '';
}
const AIMANTS = ['#ef4444', '#facc15', '#4ade80', '#60a5fa', '#a78bfa', '#fb923c'];
function openFrigo() {
  if (game.phase === 'fete') return bump(frigoBtn);
  const d = $('.dessins', frigoEl);
  const items = game.frigo.slice().reverse().map((it, i) => { const n = el('div', 'dessin', drawingSVG(it.s, it.c)); n.style.setProperty('--aimant', AIMANTS[i % AIMANTS.length]); return n; });
  while (items.length < 4) items.push(el('div', 'dessin vide'));
  d.replaceChildren(...items);
  frigoEl.classList.remove('hidden'); sound('pop');
  gsap.from($('.porte', frigoEl), { scale: .8, opacity: 0, duration: .3, ease: 'back.out(2)' });
}
frigoBtn.onclick = openFrigo;
frigoEl.onclick = () => frigoEl.classList.add('hidden');

/* ====== Le doigt sur la feuille (Draggable : un témoin invisible, déclenché par toute la feuille) ====== */
const fingerOf = d => toSvg(d.pointerX - scrollX, d.pointerY - scrollY);
/* Le crayon à papier se prend par n'importe quel bout (pointe, corps, gomme) : on retient l'écart doigt → pointe
   et c'est la POINTE qui suit le pointillé, comme un vrai crayon tenu plus haut. Doigt posé ailleurs : écart nul. */
const PENCIL_DIR = { x: Math.cos(-50 * Math.PI / 180), y: Math.sin(-50 * Math.PI / 180) }; // même angle que PENCIL (art.js)
function grabOffset(p) {
  const tip = PTS[game.done]; if (!tip) return { x: 0, y: 0 };
  const dx = p.x - tip.x, dy = p.y - tip.y, along = dx * PENCIL_DIR.x + dy * PENCIL_DIR.y, across = Math.abs(dx * PENCIL_DIR.y - dy * PENCIL_DIR.x);
  return along > -4 && along < 33 && across < 7 ? { x: -dx, y: -dy } : { x: 0, y: 0 };
}
let grab = { x: 0, y: 0 };
const tipOf = p => ({ x: p.x + grab.x, y: p.y + grab.y });
Draggable.create('#proxy', {
  trigger: feuilleEl, type: 'x,y', minimumMovement: 1, allowContextMenu: false,
  onPress() {
    if (!svgEl()) return;
    const p = fingerOf(this);
    grab = game.phase === 'trace' ? grabOffset(p) : { x: 0, y: 0 };
    if (game.phase === 'trace') follow(tipOf(p));
    else if (game.phase === 'colorie') { handIn(p); if (!Mode.easy) rubStart(p); }
  },
  onDrag() {
    const p = fingerOf(this);
    if (game.phase === 'trace') follow(tipOf(p)); else if (game.phase === 'colorie') { handMove(p); if (game.active < 0 && Mode.easy) rubStart(p); rubMove(p); }
  },
  onClick() {
    const p = fingerOf(this);
    if (game.phase === 'trace') { if (Mode.easy) autoTrace(); else if (game.done === 0) bump($('.crayon-papier', feuilleEl)); }
    else if (game.phase === 'colorie' && Mode.easy) tapFill(p);
  },
  // au lâcher, le crayon retourne dans la boîte ; une tape en mode facile le repose sur la zone (onClick vient après)
  onRelease() { game.active = -1; grab = { x: 0, y: 0 }; if (game.phase === 'colorie') handOut(); gsap.set(this.target, { x: 0, y: 0 }); },
});

/* ====== Aide : seulement sur le bouton 👆 (kit, dans la bande du haut) ======
   L'aide ne vient jamais seule (Alban, 06/12/2026) : SETTINGS.aideS s sans rien faire → seul le bouton bouge.
   Une tape dessus → l'aide appuyée (doigt fantôme sur le trait ; boîte qui s'allume ou zone vide qui s'illumine),
   jusqu'au prochain geste. */
const aide = window.TheaKit && TheaKit.help ? TheaKit.help({ into: $('.bar'), idle: SETTINGS.aideS, onAsk: () => showHelp() })
  : { arm() {}, stop() {} };
if (aide.button) $('.bar .kit').after(aide.button);
let helpCalls = [], ghostTween = null;
function clearHelp() {
  helpCalls.forEach(c => c.kill()); helpCalls = [];
  if (ghostTween) { ghostTween.cancel(); ghostTween = null; }
  boiteEl.classList.remove('aide');
  const g = $('.fantome', feuilleEl); if (g) g.remove();
  aide.stop();
}
function armHelp() {
  clearHelp();
  if (game.phase === 'trace' || game.phase === 'colorie') aide.arm();
}
function showHelp() {
  if (game.phase === 'trace') { if (!ghostTween) { bump($('.crayon-papier', feuilleEl)); ghost(); } showMe(); }
  else if (game.phase === 'colorie') {
    if (!game.color) { boiteEl.classList.add('aide'); bump(boiteEl); showMe(); }
    else { pulseEmpty(); showMe(); helpCalls.push(gsap.delayedCall(2.5, showHelp)); }   // la zone vide se rallume jusqu'au prochain geste
  }
}
/* projecteur + main du kit (Alban, 07/12/2026 : l'aide doit montrer clairement quoi faire) */
function svgPt(p) {
  const s = svgEl(), m = s && s.getScreenCTM(); if (!m || !p) return null;
  const q = s.createSVGPoint(); q.x = p.x; q.y = p.y; const r = q.matrixTransform(m); return { x: r.x, y: r.y };
}
function showMe() {
  if (!window.TheaKit || !TheaKit.show || TheaKit.showing()) return;
  if (game.phase === 'trace') {
    const pen = $('.crayon-papier', feuilleEl), to = Math.min(PTS.length - 1, game.done + Math.round(26 / STEP));
    return TheaKit.show({ on: [pen, () => svgPt(PTS[to])], from: () => svgPt(PTS[game.done]), to: () => svgPt(PTS[to]), pad: 1.5 });
  }
  if (!game.color) return TheaKit.show({ on: [boiteEl], tap: boiteEl, pad: 1 });
  const r = game.regions.find(z => !z.filled); if (!r) return;
  const at = f => () => { const b = r.g.getBoundingClientRect(); return { x: b.left + b.width * f, y: b.top + b.height / 2 }; };
  TheaKit.show({ on: [r.g], from: at(.3), to: at(.7), pad: 1.5 });
}
// un doigt fantôme repasse le bout de trait suivant, en boucle
// (animation du navigateur : 1,3 s en power1.inOut le long du trait, puis 0,5 s d'arrêt au bout)
function ghost() {
  pileEl().insertAdjacentHTML('beforeend', rond('fantome', 5, '#ffffff', '#ffb703', 1.4)); const g = $('.fantome', feuilleEl);
  const from = game.done, to = Math.min(PTS.length - 1, from + Math.round(26 / STEP)), n = 32, f = [];
  for (let k = 0; k <= n; k++) {
    const t = k / n, e = t < .5 ? 2 * t * t : 1 - 2 * (1 - t) ** 2, p = PTS[Math.round(from + (to - from) * e)];
    f.push({ offset: t * 1.3 / 1.8, translate: toward(g, p) });
  }
  f.push({ offset: 1, translate: f[n].translate });
  ghostTween = g.animate(f, { duration: 1800, iterations: Infinity });
}
function pulseEmpty() {
  const r = game.regions.find(z => !z.filled); if (!r) return;
  Scope.run(() => gsap.fromTo($('.fond', r.g), { attr: { fill: '#fff' } }, { attr: { fill: '#fff3b0' }, duration: .5, repeat: 3, yoyo: true }));
}

/* ====== Niveaux (pastilles) ====== */
function drawLevels() {
  niveauxEl.replaceChildren(...Object.keys(LEVELS).map(Number).map(n => {
    const b = el('button', 'niveau' + (n === game.level ? ' on' : ''), '<span></span>'.repeat(n));
    b.dataset.n = n; b.setAttribute('aria-label', 'Niveau ' + n);
    b.onclick = () => { if (n === game.level || game.phase === 'fete') return bump(b);
      game.level = n; store.set('dessine.niveau', n); drawLevels(); game.lastShape = null; game.forced = null; startRound(); };
    return b;
  }));
}

/* ====== Démarrage ====== */
function readHash() {
  const h = new URLSearchParams(location.hash.slice(1));
  game.forced = h.get('d');
  const saved = +store.get('dessine.niveau'), n = +h.get('n');
  game.level = LEVELS[n] ? n : SHAPES[game.forced] ? SHAPES[game.forced].level : LEVELS[saved] ? saved : 1;
}
['contextmenu', 'gesturestart', 'gesturechange', 'dblclick', 'selectstart', 'dragstart'].forEach(t =>
  document.addEventListener(t, e => e.preventDefault(), { passive: false }));
document.addEventListener('touchmove', e => { if (e.touches.length > 1 || (e.scale && e.scale !== 1)) e.preventDefault(); }, { passive: false });
let wakeLock = null;
async function keepAwake() {
  try { if ('wakeLock' in navigator && !wakeLock) { wakeLock = await navigator.wakeLock.request('screen'); wakeLock.addEventListener('release', () => { wakeLock = null; }); } } catch (e) { /* pas grave */ }
}
document.addEventListener('pointerdown', keepAwake);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') keepAwake(); });
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});

$('.frigo-btn .icone').innerHTML = FRIGO;
try { game.frigo = JSON.parse(store.get('dessine.frigo') || '[]').filter(it => SHAPES[it.s]); } catch (e) { game.frigo = []; }
drawFrigoBtn(); Mode.set(Mode.easy);
if (window.TheaKit) { TheaKit.dock($('.bar .kit')); if (TheaKit.buildIn) TheaKit.buildIn($('.bar')); }
window.addEventListener('hashchange', () => { readHash(); drawLevels(); startRound(); });
readHash(); drawLevels();
startRound();
