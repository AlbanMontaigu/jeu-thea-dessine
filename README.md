# Trace et colorie

Jeu pour Théa (3 ans, tablette) : https://dessine.montaigu.org (derrière Cloudflare Access `*.montaigu.org`). Accès depuis https://thea.montaigu.org.

## Le jeu

1. **Repasser** — un dessin apparaît en pointillés. Le crayon à papier attend sur le rond vert ; une petite piste jaune court devant lui pour montrer le sens. Théa pose le doigt sur le pointillé, ou attrape le crayon par n'importe quel bout (pointe, corps, gomme), et suit le trait : le crayon reste collé au pointillé et n'avance que si sa pointe le suit. Trait fini → étincelles, et le trait suivant s'il y en a. Dessin fini → il saute et prend vie (yeux, sourire, fenêtres, ficelle…).
2. **Colorier** — la boîte de crayons s'ouvre (8 couleurs). Une tape sur un crayon le choisit. Elle frotte une zone : le crayon sort de la boîte et sa pointe suit son doigt, bien incliné, puis il y retourne quand elle lève le doigt. Le coloriage reste dans la zone où le doigt s'est posé, même si le doigt sort (**on ne peut pas déborder**). Assez frotté → la zone se remplit proprement de la couleur. Une zone déjà coloriée peut changer de couleur.
3. **Fête** — tout est colorié : confettis, le dessin s'envole vers le **frigo** (bouton en haut à droite, avec le dernier dessin). Une tape sur le frigo montre tous les dessins aimantés ; une tape n'importe où le referme. Un nouveau dessin arrive.

Pas d'échec : un doigt loin du trait ne fait rien ; frotter sans crayon fait gigoter la boîte ; frotter hors du dessin ne fait rien. Aide seulement sur demande : bouton main 👆 dans la bande du haut (kit commun). Après 8 s sans rien faire, seul ce bouton bouge ; une tape dessus fait repasser le bout de trait suivant par un doigt fantôme, ou, au coloriage, allume la boîte (pas de crayon choisi) ou une zone vide, jusqu'au prochain geste.

## Niveaux (pastilles en haut, gardées sur la tablette)

| Niveau | Dessins | Tolérance du trait | Crayon | À frotter |
|---|---|---|---|---|
| ● | soleil, cœur, ballon, cadeau, sapin, nuage, lune, œuf, goutte, feuille, citron, fromage, cookie (un trait, une zone) | large | gros | 55 % |
| ●● | maison, glace, poisson, pomme, chat, étoile, champignon, parapluie, escargot, tasse, cerises, fraise, bonhomme de neige, gâteau (deux traits ou des coins) | moyenne | moyen | 60 % |
| ●●● | fleur, voiture, papillon, bateau, fusée, arc-en-ciel, tortue, coccinelle, hibou, camion (trois traits ou plus) | plus fine | fin | 65 % |

**Mode facile 🐣** (pour les parents, 2 tapes, gardé) : tolérance plus large, une tape sur la feuille fait repasser le trait tout seul, une tape sur une zone la remplit.

Liens directs : `#d=coeur`, `#d=maison`… (premier dessin choisi, puis au hasard), `#n=2` (niveau).

## Fichiers

| Fichier | Rôle |
|---|---|
| `index.html` | la page, charge les scripts dans l'ordre |
| `game.js` | moteur : repasser, colorier, fête, frigo, aide, niveaux |
| `content.js` | les dessins (`SHAPES`), les crayons, les réglages par niveau |
| `art.js` | les détails des dessins, le crayon à papier, les crayons, le frigo |
| `style.css` | mise en page (paysage / portrait) et décor |
| `sounds/` | bruitages (aucune voix) |
| `vendor/` | GSAP 3.15.1 (+ Draggable, MotionPath), Howler 2.2.4, canvas-confetti 1.9.4 |
| `thea-kit.js` | kit commun (🌈 retour, plein écran, numéro de build, 🔄) — source dans `jeux-thea` |
| `sw.js`, `manifest.json`, `icons/` | mode appli, hors ligne |
| `tools/` | `play-check.js` (parties + mise en page), `shot.js` (captures), `make-icons.js` |

Ajouter un dessin : une entrée dans `SHAPES` (`content.js`) — contrat dans `CLAUDE.md`.

## Mise en ligne

`python3 ../jeux-thea/tools/build.py .`, commit, `git push`, puis `python3 ~/.openclaw/scripts/coolify-deploy.py dessine`.

Framework commun : `docs/FRAMEWORK.md`.
