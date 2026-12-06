/* ====== Trace et colorie : CONTENU (données seulement, pas de logique de jeu) ======
   Un dessin = des traits en pointillés à repasser (strokes, dans l'ordre) puis des zones à colorier (regions).
   Repère : viewBox 0 0 100 100. Contrat d'un dessin (README § Contrat) :
   - strokes : chemins SVG à repasser au doigt, dans l'ordre ; chacun commence à son « M » (rond vert).
   - regions : zones fermées à colorier, de la plus basse à la plus haute (la dernière est dessus).
     Leurs bords doivent être couverts par les strokes (ils deviennent le contour noir).
     Aucun contour ne doit traverser l'intérieur d'une autre zone.
   - details : clés de DETAILS (art.js), dessinées quand le trait est fini (yeux, ficelle, fenêtres…), jamais coloriables.
   - level : 1 (un trait, une zone), 2 (deux traits, des coins), 3 (trois traits ou plus). */

/* Petits générateurs de chemins (géométrie pure). */
const circleD = (cx, cy, r) => `M${cx} ${cy - r} A${r} ${r} 0 0 1 ${cx} ${cy + r} A${r} ${r} 0 0 1 ${cx} ${cy - r} Z`;
function starD(cx, cy, R, r, n = 5) {
  const pts = [];
  for (let i = 0; i < n * 2; i++) {
    const a = -Math.PI / 2 + i * Math.PI / n, k = i % 2 ? r : R;
    pts.push(`${(cx + Math.cos(a) * k).toFixed(1)} ${(cy + Math.sin(a) * k).toFixed(1)}`);
  }
  return `M${pts[0]} L${pts.slice(1).join(' L')} Z`;
}
// pétales : n arcs autour d'un centre (contour festonné d'une fleur), départ en haut
function petalsD(cx, cy, R, n = 5) {
  const half = Math.PI / n, pr = R * Math.sin(half) * 1.15, P = a => `${(cx + Math.cos(a) * R).toFixed(1)} ${(cy + Math.sin(a) * R).toFixed(1)}`;
  let d = `M${P(-Math.PI / 2 - half)}`;
  for (let i = 0; i < n; i++) d += ` A${pr.toFixed(1)} ${pr.toFixed(1)} 0 1 1 ${P(-Math.PI / 2 + half + i * 2 * half)}`;
  return d + ' Z';
}

const SHAPES = {
  /* ---------- Niveau 1 : un trait, une zone ---------- */
  soleil: { level: 1, icon: '☀️', strokes: [circleD(50, 50, 28)], regions: [circleD(50, 50, 28)], details: ['rayons', 'visage'] },
  coeur: { level: 1, icon: '❤️',
    strokes: ['M50 84 C20 62 8 42 20 26 C30 13 45 16 50 30 C55 16 70 13 80 26 C92 42 80 62 50 84 Z'],
    regions: ['M50 84 C20 62 8 42 20 26 C30 13 45 16 50 30 C55 16 70 13 80 26 C92 42 80 62 50 84 Z'], details: ['reflet'] },
  ballon: { level: 1, icon: '🎈',
    strokes: ['M50 10 C72 10 80 30 77 44 C74 60 60 70 50 70 C40 70 26 60 23 44 C20 30 28 10 50 10 Z'],
    regions: ['M50 10 C72 10 80 30 77 44 C74 60 60 70 50 70 C40 70 26 60 23 44 C20 30 28 10 50 10 Z'], details: ['ficelle', 'reflet-ballon'] },
  cadeau: { level: 1, icon: '🎁', strokes: ['M20 36 H80 V88 H20 Z'], regions: ['M20 36 H80 V88 H20 Z'], details: ['noeud'] },
  sapin: { level: 1, icon: '🎄', strokes: ['M50 10 L86 74 H14 Z'], regions: ['M50 10 L86 74 H14 Z'], details: ['tronc'] },
  nuage: { level: 1, icon: '☁️', strokes: ['M22 66 C8 66 8 46 22 46 C22 30 42 24 50 36 C56 22 78 24 78 42 C92 42 94 66 78 66 Z'], regions: ['M22 66 C8 66 8 46 22 46 C22 30 42 24 50 36 C56 22 78 24 78 42 C92 42 94 66 78 66 Z'], details: ['visage-nuage', 'pluie'] },
  lune: { level: 1, icon: '🌙', strokes: ['M60 16 A35.4 35.4 0 1 0 60 84 A40 40 0 0 1 60 16 Z'], regions: ['M60 16 A35.4 35.4 0 1 0 60 84 A40 40 0 0 1 60 16 Z'], details: ['visage-lune', 'etoiles'] },
  oeuf: { level: 1, icon: '🥚', strokes: ['M50 12 C70 12 80 44 80 60 C80 78 66 90 50 90 C34 90 20 78 20 60 C20 44 30 12 50 12 Z'], regions: ['M50 12 C70 12 80 44 80 60 C80 78 66 90 50 90 C34 90 20 78 20 60 C20 44 30 12 50 12 Z'], details: ['pois-oeuf'] },
  goutte: { level: 1, icon: '💧', strokes: ['M50 10 C58 26 76 44 76 62 C76 78 64 88 50 88 C36 88 24 78 24 62 C24 44 42 26 50 10 Z'], regions: ['M50 10 C58 26 76 44 76 62 C76 78 64 88 50 88 C36 88 24 78 24 62 C24 44 42 26 50 10 Z'], details: ['visage-goutte'] },
  feuille: { level: 1, icon: '🍃', strokes: ['M50 88 C20 70 18 30 50 12 C82 30 80 70 50 88 Z'], regions: ['M50 88 C20 70 18 30 50 12 C82 30 80 70 50 88 Z'], details: ['nervures'] },
  citron: { level: 1, icon: '🍋', strokes: ['M10 50 C20 22 80 22 90 50 C80 78 20 78 10 50 Z'], regions: ['M10 50 C20 22 80 22 90 50 C80 78 20 78 10 50 Z'], details: ['reflet-citron'] },
  fromage: { level: 1, icon: '🧀', strokes: ['M10 72 L84 30 V72 Z'], regions: ['M10 72 L84 30 V72 Z'], details: ['trous'] },
  cookie: { level: 1, icon: '🍪', strokes: [circleD(50, 50, 32)], regions: [circleD(50, 50, 32)], details: ['pepites'] },

  /* ---------- Niveau 2 : deux traits, ou des coins ---------- */
  maison: { level: 2, icon: '🏠',
    strokes: ['M12 46 L50 14 L88 46 Z', 'M20 46 V88 H80 V46'],
    regions: ['M20 46 H80 V88 H20 Z', 'M12 46 L50 14 L88 46 Z'], details: ['porte', 'fenetre'] },
  glace: { level: 2, icon: '🍦',
    strokes: ['M28.8 52 A22 22 0 1 1 71.2 52', 'M28.8 52 L50 92 L71.2 52 Z'],
    regions: ['M28.8 52 L50 92 L71.2 52 Z', 'M28.8 52 A22 22 0 1 1 71.2 52 Z'], details: ['gaufre', 'cerise'] },
  poisson: { level: 2, icon: '🐟',
    strokes: ['M72 50 A28 20 0 0 0 16 50 A28 20 0 0 0 72 50 Z', 'M72 50 L90 32 L90 68 Z'],
    regions: ['M72 50 L90 32 L90 68 Z', 'M72 50 A28 20 0 0 0 16 50 A28 20 0 0 0 72 50 Z'], details: ['oeil-poisson', 'bulles'] },
  pomme: { level: 2, icon: '🍎',
    strokes: ['M50 30 C34 18 14 28 16 50 C18 72 34 88 50 82 C66 88 82 72 84 50 C86 28 66 18 50 30 Z', 'M51 27 C54 14 68 9 76 12 C72 22 62 29 51 27 Z'],
    regions: ['M50 30 C34 18 14 28 16 50 C18 72 34 88 50 82 C66 88 82 72 84 50 C86 28 66 18 50 30 Z', 'M51 27 C54 14 68 9 76 12 C72 22 62 29 51 27 Z'],
    details: ['queue-pomme'] },
  chat: { level: 2, icon: '🐱',
    strokes: ['M24 42 L22 14 L40 28 Q50 25 60 28 L78 14 L76 42 Q88 62 72 78 Q50 92 28 78 Q12 62 24 42 Z'],
    regions: ['M24 42 L22 14 L40 28 Q50 25 60 28 L78 14 L76 42 Q88 62 72 78 Q50 92 28 78 Q12 62 24 42 Z'], details: ['visage-chat'] },
  etoile: { level: 2, icon: '⭐', strokes: [starD(50, 53, 40, 18)], regions: [starD(50, 53, 40, 18)], details: ['visage-etoile'] },
  champignon: { level: 2, icon: '🍄',
    strokes: ['M14 52 C14 22 86 22 86 52 Z', 'M36 52 L34 84 Q50 90 66 84 L64 52'],
    regions: ['M36 52 L34 84 Q50 90 66 84 L64 52 Z', 'M14 52 C14 22 86 22 86 52 Z'], details: ['pois-champignon'] },
  parapluie: { level: 2, icon: '☂️',
    strokes: ['M12 50 C14 24 34 12 50 12 C66 12 86 24 88 50 Q81 43 75 50 Q69 43 63 50 Q56 43 50 50 Q44 43 37 50 Q31 43 25 50 Q19 43 12 50 Z'],
    regions: ['M12 50 C14 24 34 12 50 12 C66 12 86 24 88 50 Q81 43 75 50 Q69 43 63 50 Q56 43 50 50 Q44 43 37 50 Q31 43 25 50 Q19 43 12 50 Z'], details: ['manche', 'gouttes'] },
  escargot: { level: 2, icon: '🐌',
    strokes: [circleD(58, 52, 22), 'M10 84 C10 72 16 64 24 64 C30 64 32 74 36 76 H82 Q88 76 88 81 Q88 86 82 86 H14 Q10 86 10 84 Z'],
    regions: ['M10 84 C10 72 16 64 24 64 C30 64 32 74 36 76 H82 Q88 76 88 81 Q88 86 82 86 H14 Q10 86 10 84 Z', circleD(58, 52, 22)], details: ['spirale', 'tete-escargot'] },
  tasse: { level: 2, icon: '☕',
    strokes: ['M20 34 H72 V62 Q72 81 46 81 Q20 81 20 62 Z', 'M10 87 Q46 79 82 87 Q46 96 10 87 Z'],
    regions: ['M10 87 Q46 79 82 87 Q46 96 10 87 Z', 'M20 34 H72 V62 Q72 81 46 81 Q20 81 20 62 Z'], details: ['anse', 'vapeur'] },
  cerises: { level: 2, icon: '🍒', strokes: [circleD(34, 68, 13), circleD(64, 66, 13)], regions: [circleD(34, 68, 13), circleD(64, 66, 13)], details: ['tiges-cerises'] },
  fraise: { level: 2, icon: '🍓',
    strokes: ['M50 88 C30 78 16 56 22 40 C26 30 40 30 50 34 C60 30 74 30 78 40 C84 56 70 78 50 88 Z', 'M50 33 Q38 28 30 20 L40 22 L44 12 L50 20 L56 12 L60 22 L70 20 Q62 28 50 33 Z'],
    regions: ['M50 88 C30 78 16 56 22 40 C26 30 40 30 50 34 C60 30 74 30 78 40 C84 56 70 78 50 88 Z', 'M50 33 Q38 28 30 20 L40 22 L44 12 L50 20 L56 12 L60 22 L70 20 Q62 28 50 33 Z'], details: ['pepins'] },
  bonhomme: { level: 2, icon: '⛄', strokes: [circleD(50, 66, 24), circleD(50, 28, 14)], regions: [circleD(50, 66, 24), circleD(50, 28, 14)], details: ['neige'] },
  gateau: { level: 2, icon: '🎂', strokes: ['M14 56 H86 V86 H14 Z', 'M24 56 V34 H76 V56'], regions: ['M14 56 H86 V86 H14 Z', 'M24 34 H76 V56 H24 Z'], details: ['glacage', 'bougie'] },

  /* ---------- Niveau 3 : trois traits ou plus ---------- */
  fleur: { level: 3, icon: '🌼',
    strokes: [petalsD(50, 38, 17), circleD(50, 38, 10), 'M50 82 C58 68 74 66 80 70 C72 80 60 85 50 82 Z'],
    regions: [petalsD(50, 38, 17), circleD(50, 38, 10), 'M50 82 C58 68 74 66 80 70 C72 80 60 85 50 82 Z'], details: ['tige'] },
  voiture: { level: 3, icon: '🚗',
    strokes: ['M10 63 V52 Q10 46 18 46 H30 L40 30 H64 L74 46 H84 Q90 46 90 54 V63 Z', circleD(30, 72, 9), circleD(70, 72, 9)],
    regions: ['M10 63 V52 Q10 46 18 46 H30 L40 30 H64 L74 46 H84 Q90 46 90 54 V63 Z', circleD(30, 72, 9), circleD(70, 72, 9)],
    details: ['vitres', 'enjoliveurs'] },
  papillon: { level: 3, icon: '🦋',
    strokes: ['M45 50 C36 22 10 14 12 36 C13 46 24 50 32 52 C18 58 16 76 28 80 C38 83 44 66 45 50 Z',
      'M55 50 C64 22 90 14 88 36 C87 46 76 50 68 52 C82 58 84 76 72 80 C62 83 56 66 55 50 Z', 'M50 28 A5 22 0 0 1 50 72 A5 22 0 0 1 50 28 Z'],
    regions: ['M45 50 C36 22 10 14 12 36 C13 46 24 50 32 52 C18 58 16 76 28 80 C38 83 44 66 45 50 Z',
      'M55 50 C64 22 90 14 88 36 C87 46 76 50 68 52 C82 58 84 76 72 80 C62 83 56 66 55 50 Z', 'M50 28 A5 22 0 0 1 50 72 A5 22 0 0 1 50 28 Z'],
    details: ['antennes'] },
  bateau: { level: 3, icon: '⛵',
    strokes: ['M12 62 H88 L76 80 H24 Z', 'M53 56 V14 L82 56 Z', 'M47 56 V22 L20 56 Z'],
    regions: ['M12 62 H88 L76 80 H24 Z', 'M53 56 V14 L82 56 Z', 'M47 56 V22 L20 56 Z'], details: ['mat', 'vagues'] },
  fusee: { level: 3, icon: '🚀',
    strokes: ['M50 8 C66 22 66 52 64 72 H36 C34 52 34 22 50 8 Z', 'M36 54 L20 78 L36 72', 'M64 54 L80 78 L64 72', circleD(50, 36, 8)],
    regions: ['M36 54 L20 78 L36 72 Z', 'M64 54 L80 78 L64 72 Z', 'M50 8 C66 22 66 52 64 72 H36 C34 52 34 22 50 8 Z', circleD(50, 36, 8)], details: ['flamme'] },
  arcenciel: { level: 3, icon: '🌈',
    strokes: ['M10 74 A40 40 0 0 1 90 74 H66 A16 16 0 0 0 34 74 Z', 'M18 74 A32 32 0 0 1 82 74', 'M26 74 A24 24 0 0 1 74 74'],
    regions: ['M10 74 A40 40 0 0 1 90 74 H82 A32 32 0 0 0 18 74 Z', 'M18 74 A32 32 0 0 1 82 74 H74 A24 24 0 0 0 26 74 Z', 'M26 74 A24 24 0 0 1 74 74 H66 A16 16 0 0 0 34 74 Z'],
    details: ['nuages-arc'] },
  tortue: { level: 3, icon: '🐢',
    strokes: ['M16 64 C16 32 80 32 80 64 Z', circleD(90, 54, 8), 'M26 64 V76 H38 V64', 'M58 64 V76 H70 V64'],
    regions: ['M26 64 V76 H38 V64 Z', 'M58 64 V76 H70 V64 Z', 'M16 64 C16 32 80 32 80 64 Z', circleD(90, 54, 8)], details: ['carapace', 'visage-tortue'] },
  coccinelle: { level: 3, icon: '🐞',
    strokes: ['M36 40.5 A15 15 0 1 1 64 40.5 Q50 31 36 40.5 Z', circleD(50, 60, 24), 'M50 36 V84'],
    regions: ['M36 40.5 A15 15 0 1 1 64 40.5 Q50 31 36 40.5 Z', 'M50 36 A24 24 0 0 0 50 84 Z', 'M50 36 A24 24 0 0 1 50 84 Z'], details: ['pois-coccinelle'] },
  hibou: { level: 3, icon: '🦉',
    strokes: ['M30 30 L26 14 L40 24 Q50 20 60 24 L74 14 L70 30 C82 46 80 78 50 86 C20 78 18 46 30 30 Z', circleD(40, 42, 9), circleD(60, 42, 9)],
    regions: ['M30 30 L26 14 L40 24 Q50 20 60 24 L74 14 L70 30 C82 46 80 78 50 86 C20 78 18 46 30 30 Z', circleD(40, 42, 9), circleD(60, 42, 9)], details: ['yeux-hibou'] },
  camion: { level: 3, icon: '🚚',
    strokes: ['M8 30 H58 V66 H8 Z', 'M58 40 H76 L88 52 V66 H58', circleD(24, 75, 8.5), circleD(74, 75, 8.5)],
    regions: ['M8 30 H58 V66 H8 Z', 'M58 40 H76 L88 52 V66 H58 Z', circleD(24, 75, 8.5), circleD(74, 75, 8.5)], details: ['vitre-camion'] },
};

/* Les crayons de la boîte (dans l'ordre). */
const CRAYONS = [
  { id: 'rouge', c: '#ef4444' }, { id: 'orange', c: '#fb923c' }, { id: 'jaune', c: '#facc15' }, { id: 'vert', c: '#4ade80' },
  { id: 'bleu', c: '#60a5fa' }, { id: 'violet', c: '#a78bfa' }, { id: 'rose', c: '#f9a8d4' }, { id: 'marron', c: '#a16207' },
];

/* Réglages par niveau (unités du dessin : 100 = la feuille).
   tol : distance au pointillé tolérée ; brush : rayon du crayon ; cover : part de la zone à frotter avant qu'elle se remplisse. */
const LEVELS = {
  1: { tol: 11, brush: 5.5, cover: .55 },   // trait plus fin et un peu plus à frotter (Alban, 29/11 : « ça se remplit trop vite »)
  2: { tol: 9, brush: 5, cover: .6 },
  3: { tol: 7.5, brush: 4.5, cover: .65 },
};
const SETTINGS = {
  easyTol: 1.6,        // mode facile : tolérance × 1,6 (et une tape trace toute seule / remplit la zone)
  lookAhead: 28,       // le doigt peut avancer d'au plus 28 unités d'un coup (évite de sauter d'un bout à l'autre d'un rond)
  aideS: 8,            // s sans rien faire → le bouton d'aide 👆 bouge (l'aide ne vient jamais seule)
  frigoMax: 40,        // dessins gardés sur le frigo (tablette)
};
