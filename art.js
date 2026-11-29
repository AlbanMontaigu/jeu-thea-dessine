/* ====== Trace et colorie : DESSINS (fonctions qui renvoient du SVG, pas de logique de jeu) ====== */
const INK = '#3b2f2f';
const ln = (d, w = 2.4, c = INK) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const dot = (x, y, r, fill = INK, stroke = 'none') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="1.6"/>`;

/* Détails ajoutés quand le trait est fini (jamais coloriables). Repère 0-100 du dessin. */
const DETAILS = {
  rayons: () => [0, 1, 2, 3, 4, 5, 6, 7].map(i => {
    const a = i * Math.PI / 4, c = Math.cos(a), s = Math.sin(a);
    return ln(`M${(50 + c * 34).toFixed(1)} ${(50 + s * 34).toFixed(1)} L${(50 + c * 44).toFixed(1)} ${(50 + s * 44).toFixed(1)}`, 3);
  }).join(''),
  visage: () => dot(41, 45, 2.6) + dot(59, 45, 2.6) + ln('M40 56 Q50 65 60 56'),
  reflet: () => ln('M27 32 Q28 25 35 23', 3, '#ffffffcc'),
  ficelle: () => `<path d="M46 75 L50 70 L54 75 Z" fill="${INK}"/>` + ln('M50 75 C44 82 56 88 50 96', 2),
  'reflet-ballon': () => ln('M33 30 Q34 21 42 18', 3, '#ffffffcc'),
  noeud: () => ln('M46 36 V88 M54 36 V88', 1.8) +
    `<path d="M50 36 C42 22 28 24 34 33 C38 38 46 37 50 36 Z M50 36 C58 22 72 24 66 33 C62 38 54 37 50 36 Z" fill="#fff" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/>`,
  tronc: () => `<rect x="44" y="74" width="12" height="14" fill="#a0714f" stroke="${INK}" stroke-width="2.4"/>` +
    `<path d="M50 3 L52 8 L57 8 L53 11 L55 16 L50 13 L45 16 L47 11 L43 8 L48 8 Z" fill="#facc15" stroke="${INK}" stroke-width="1.4" stroke-linejoin="round"/>`,
  porte: () => `<rect x="42" y="62" width="16" height="26" rx="2" fill="none" stroke="${INK}" stroke-width="2.2"/>` + dot(54.5, 76, 1.4),
  fenetre: () => [26, 62].map(x => `<rect x="${x}" y="54" width="12" height="12" rx="1" fill="#e0f2fe" stroke="${INK}" stroke-width="2.2"/>` +
    ln(`M${x + 6} 54 V66 M${x} 60 H${x + 12}`, 1.6)).join(''),
  gaufre: () => ln('M35 62 H65 M40 72 H60 M45 82 H55', 1.6),
  cerise: () => ln('M50 18 Q52 11 57 8', 1.8) + dot(50, 21, 4, '#ef4444', INK),
  'oeil-poisson': () => dot(29, 46, 4.2, '#fff', INK) + dot(30, 46, 2) + ln('M19 55 Q23 58 27 55', 2),
  bulles: () => dot(9, 40, 2, 'none', INK) + dot(7, 30, 3, 'none', INK),
  'queue-pomme': () => ln('M50 30 Q48 22 45 15', 3),
  'visage-chat': () => `<ellipse cx="40" cy="52" rx="3" ry="4" fill="${INK}"/><ellipse cx="60" cy="52" rx="3" ry="4" fill="${INK}"/>` +
    `<path d="M47 60 H53 L50 63 Z" fill="#f9a8d4" stroke="${INK}" stroke-width="1.4" stroke-linejoin="round"/>` +
    ln('M50 63 Q46 68 43 66 M50 63 Q54 68 57 66', 1.8) + ln('M37 61 L25 59 M37 64 L25 66 M63 61 L75 59 M63 64 L75 66', 1.4),
  'visage-etoile': () => dot(44, 51, 2.2) + dot(56, 51, 2.2) + ln('M44 58 Q50 63 56 58', 2),
  tige: () => ln('M50 55 V94', 4.6) + ln('M50 56 V93', 2.4, '#4ade80'),
  vitres: () => `<path d="M34 45 L42 33 H50 V45 Z M54 45 V33 H62 L70 45 Z" fill="#e0f2fe" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>`,
  enjoliveurs: () => dot(30, 72, 3, '#e5e7eb', INK) + dot(70, 72, 3, '#e5e7eb', INK),
  antennes: () => ln('M48 29 Q44 18 38 14 M52 29 Q56 18 62 14', 2) + dot(38, 14, 2) + dot(62, 14, 2),
  mat: () => ln('M50 62 V10', 2.6),
  vagues: () => ln('M6 88 Q12 84 18 88 T30 88 T42 88 T54 88 T66 88 T78 88 T90 88', 2.2, '#60a5fa'),
  'visage-nuage': () => dot(42, 52, 2.4) + dot(58, 52, 2.4) + ln('M43 58 Q50 63 57 58', 2),
  pluie: () => [[30, 76], [50, 80], [70, 76]].map(([x, y]) => `<path d="M${x} ${y} q-3 5 0 7 q3 -2 0 -7 Z" fill="#60a5fa" stroke="${INK}" stroke-width="1.2"/>`).join(''),
  'visage-lune': () => ln('M24 44 Q28 48 32 44', 2) + ln('M26 58 Q31 62 36 57', 2),
  etoiles: () => [[78, 26, 1], [86, 52, .8], [74, 76, .9]].map(([x, y, k]) =>
    `<path d="M${x} ${y - 6 * k} L${x + 1.8 * k} ${y - 1.8 * k} L${x + 6 * k} ${y} L${x + 1.8 * k} ${y + 1.8 * k} L${x} ${y + 6 * k} L${x - 1.8 * k} ${y + 1.8 * k} L${x - 6 * k} ${y} L${x - 1.8 * k} ${y - 1.8 * k} Z" fill="#facc15" stroke="${INK}" stroke-width="1.2" stroke-linejoin="round"/>`).join(''),
  'pois-oeuf': () => [[40, 32], [58, 40], [34, 56], [52, 60], [68, 64], [42, 76], [60, 80]].map(([x, y]) => dot(x, y, 3, '#ffffffaa', INK)).join(''),
  'visage-goutte': () => dot(43, 62, 2.4) + dot(57, 62, 2.4) + ln('M44 70 Q50 75 56 70', 2) + ln('M34 50 Q36 42 41 37', 2.6, '#ffffffcc'),
  'pois-champignon': () => dot(32, 42, 4.5, '#fff', INK) + dot(52, 33, 5.5, '#fff', INK) + dot(70, 43, 4, '#fff', INK),
  manche: () => ln('M50 50 V84 Q50 91 43 90 Q38 89 39 84', 3),
  gouttes: () => [[18, 66], [84, 64], [70, 84]].map(([x, y]) => `<path d="M${x} ${y} q-3 5 0 7 q3 -2 0 -7 Z" fill="#93c5fd" stroke="${INK}" stroke-width="1.2"/>`).join(''),
  spirale: () => ln('M58 52 A4 4 0 1 1 62 56 A9 9 0 1 1 49.5 47 A14 14 0 1 1 72 59', 2.2),
  'tete-escargot': () => dot(19, 70, 2) + ln('M18 65 Q14 56 12 50 M26 64 Q28 56 31 50', 1.8) + dot(12, 50, 2) + dot(31, 50, 2) + ln('M15 77 Q19 80 23 77', 1.8),
  anse: () => ln('M72 42 C88 40 90 64 71 66', 3.2),
  vapeur: () => ln('M36 28 Q32 22 36 16 Q40 10 36 4 M52 28 Q48 22 52 16 Q56 10 52 4', 2, '#94a3b8'),
  flamme: () => `<path d="M40 73 Q42 86 50 96 Q58 86 60 73 Z" fill="#fb923c" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/><path d="M45 73 Q47 82 50 88 Q53 82 55 73 Z" fill="#facc15"/>`,
  'nuages-arc': () => [[14, 76], [86, 76]].map(([x, y]) => `<path d="M${x - 11} ${y + 5} Q${x - 12} ${y - 3} ${x - 5} ${y - 3} Q${x - 3} ${y - 10} ${x + 3} ${y - 6} Q${x + 11} ${y - 7} ${x + 11} ${y + 1} Q${x + 13} ${y + 6} ${x + 7} ${y + 6} H${x - 8} Q${x - 11} ${y + 6} ${x - 11} ${y + 5} Z" fill="#fff" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>`).join(''),
  carapace: () => ln('M30 64 Q32 52 48 48 Q64 52 66 64 M48 48 V42 M34 55 L26 53 M62 55 L70 53', 1.8),
  'visage-tortue': () => dot(92, 52, 1.8) + ln('M88 57 Q91 59 94 57', 1.6) + `<path d="M16 60 L8 64 L16 64 Z" fill="#fff" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/>`,
  nervures: () => ln('M50 95 V20', 2.2) + ln('M50 40 L39 32 M50 40 L61 32 M50 56 L35 46 M50 56 L65 46 M50 72 L39 64 M50 72 L61 64', 1.6),
  'reflet-citron': () => ln('M26 40 Q34 32 48 31', 3, '#ffffffcc') + dot(10, 50, 1.6) + dot(90, 50, 1.6),
  trous: () => dot(62, 60, 5, '#fffdf8', INK) + dot(74, 47, 3.5, '#fffdf8', INK) + dot(40, 64, 3.5, '#fffdf8', INK) + dot(76, 64, 2.5, '#fffdf8', INK),
  pepites: () => [[38, 36], [60, 32], [66, 52], [44, 56], [30, 50], [56, 70], [38, 70], [70, 66]].map(([x, y]) => dot(x, y, 3, '#7c4a1e')).join(''),
  'tiges-cerises': () => ln('M34 55 Q40 32 56 16 M64 53 Q60 32 56 16', 2.2) +
    `<path d="M56 16 Q66 8 76 14 Q66 20 56 16 Z" fill="#4ade80" stroke="${INK}" stroke-width="1.6" stroke-linejoin="round"/>` + ln('M28 62 Q29 58 32 57', 2.4, '#ffffffcc') + ln('M58 60 Q59 56 62 55', 2.4, '#ffffffcc'),
  pepins: () => [[36, 46], [50, 44], [64, 46], [30, 58], [44, 58], [58, 58], [70, 58], [38, 70], [52, 70], [64, 70], [46, 80], [56, 80]]
    .map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="1.3" ry="2" fill="#fde047" stroke="${INK}" stroke-width=".6"/>`).join(''),
  neige: () => `<rect x="38" y="4" width="24" height="11" rx="1.5" fill="${INK}"/><rect x="33" y="13" width="34" height="3.5" rx="1.5" fill="${INK}"/>` +
    dot(45, 25, 2) + dot(55, 25, 2) + `<path d="M50 29 L63 31.5 L50 34 Z" fill="#fb923c" stroke="${INK}" stroke-width="1.2" stroke-linejoin="round"/>` +
    dot(44, 36, 1.2) + dot(48, 37.5, 1.2) + dot(52, 37.5, 1.2) + dot(56, 36, 1.2) + dot(50, 56, 2.4) + dot(50, 66, 2.4) + dot(50, 76, 2.4) +
    ln('M27 60 L12 50 M73 60 L88 50 M16 53 L12 46 M84 53 L88 46', 2.2, '#8d5a2b'),
  glacage: () => ln('M24 42 Q30 48 36 42 Q42 48 48 42 Q54 48 60 42 Q66 48 72 42 L76 42', 2) + ln('M14 70 H86', 1.6) + [22, 34, 46, 58, 70, 80].map(x => dot(x, 78, 1.6, '#f9a8d4', INK)).join(''),
  bougie: () => `<rect x="47" y="19" width="6" height="15" rx="1" fill="#fff" stroke="${INK}" stroke-width="1.8"/>` +
    `<path d="M50 6 Q55 12 52 16 Q50 18 48 16 Q45 12 50 6 Z" fill="#fb923c" stroke="${INK}" stroke-width="1.4" stroke-linejoin="round"/>`,
  'pois-coccinelle': () => [[39, 50, 4.5], [36, 66, 5], [42, 77, 3.5], [61, 50, 4.5], [64, 66, 5], [58, 77, 3.5]].map(([x, y, r]) => dot(x, y, r)).join('') +
    dot(44, 29, 2.2, '#fff', INK) + dot(56, 29, 2.2, '#fff', INK) + ln('M45 21.5 Q40 12 35 9 M55 21.5 Q60 12 65 9', 1.8) + dot(35, 9, 1.8) + dot(65, 9, 1.8),
  'yeux-hibou': () => dot(40, 42, 4.2) + dot(60, 42, 4.2) + dot(41.5, 40.5, 1.3, '#fff') + dot(61.5, 40.5, 1.3, '#fff') +
    `<path d="M46 52 H54 L50 60 Z" fill="#fb923c" stroke="${INK}" stroke-width="1.6" stroke-linejoin="round"/>` +
    ln('M40 68 q3 3 6 0 M48 68 q3 3 6 0 M56 68 q3 3 6 0 M44 76 q3 3 6 0 M52 76 q3 3 6 0', 1.6) + ln('M30 50 Q24 62 30 74 M70 50 Q76 62 70 74', 1.8),
  'vitre-camion': () => `<path d="M64 45 H75 L82 52 H64 Z" fill="#e0f2fe" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>` +
    dot(24, 75, 3, '#e5e7eb', INK) + dot(74, 75, 3, '#e5e7eb', INK) + ln('M20 40 H46 M20 48 H46 M20 56 H46', 1.4, '#ffffff99'),
};
const detailsSVG = shape => shape.details.map(k => DETAILS[k]()).join('');

/* Un dessin fini (frigo, icône) : zones remplies (blanc si pas coloriée), contours, détails. */
function drawingSVG(id, colors = []) {
  const S = SHAPES[id];
  return `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">` +
    S.regions.map((d, i) => `<path d="${d}" fill="${colors[i] || '#fff'}"/>`).join('') +
    S.strokes.map(d => ln(d, 2.8)).join('') + detailsSVG(S) + `</svg>`;
}

/* Le crayon à papier qui repasse les pointillés : pointe en (0,0), il penche vers le haut à droite. */
const PENCIL = `<g transform="rotate(-50)">
  <path d="M0 0 L6 -2.6 V2.6 Z" fill="#f2c79b"/><path d="M0 0 L2.2 -1 V1 Z" fill="#444"/>
  <rect x="6" y="-2.6" width="16" height="5.2" fill="#ffcc33" stroke="#c9961a" stroke-width=".5"/>
  <rect x="6" y="-.6" width="16" height="1.2" fill="#f5b800"/>
  <rect x="22" y="-2.8" width="2.6" height="5.6" fill="#c0c0c0"/><rect x="24.6" y="-2.6" width="3.6" height="5.2" rx="1.2" fill="#ff8fb1"/>
</g>`;

/* Un crayon de couleur pour la boîte (debout, pointe en haut). */
const CRAYON = c => `<svg viewBox="0 0 40 100" xmlns="http://www.w3.org/2000/svg">
  <path d="M10 30 L20 4 L30 30 Z" fill="#f2c79b"/><path d="M16.2 14 L20 4 L23.8 14 Z" fill="${c}"/>
  <rect x="10" y="30" width="20" height="64" rx="3" fill="${c}"/>
  <rect x="10" y="44" width="20" height="30" fill="#ffffff55"/><rect x="13" y="32" width="4" height="60" rx="2" fill="#ffffff44"/>
</svg>`;

/* Le frigo (bouton de la galerie) avec un aimant. */
const FRIGO = `<svg viewBox="0 0 60 80" xmlns="http://www.w3.org/2000/svg">
  <rect x="6" y="2" width="48" height="76" rx="7" fill="#e8f1f8" stroke="#9fb3c4" stroke-width="2.5"/>
  <line x1="6" y1="28" x2="54" y2="28" stroke="#9fb3c4" stroke-width="2.5"/>
  <rect x="45" y="10" width="4" height="12" rx="2" fill="#9fb3c4"/><rect x="45" y="35" width="4" height="16" rx="2" fill="#9fb3c4"/>
  <rect x="14" y="38" width="22" height="26" rx="2" fill="#fff" stroke="#d0dbe4"/><circle cx="25" cy="38" r="3.5" fill="#ef4444"/>
</svg>`;

const STAR = c => `<svg viewBox="0 0 24 24"><path d="M12 1l3.1 6.9 7.4.7-5.6 5 1.7 7.4L12 17.2 5.4 21l1.7-7.4-5.6-5 7.4-.7z" fill="${c}"/></svg>`;
