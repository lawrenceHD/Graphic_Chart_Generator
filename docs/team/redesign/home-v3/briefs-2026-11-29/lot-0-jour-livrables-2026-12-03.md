# Lot 0 : tout clair en jour, Livrables, mouvement réduit (2026-12-03)

Ce lot découle de la décision du propriétaire du 2026-12-02 (docs/team/OWNER_DECISIONS.md, « Photos, présélection et droits »). Il démarre une fois la vague 2 commitée.

## Règles communes (identiques à la vague 2)
- Skills : `impeccable` et `ux-ui-agent-skills:design-doctrine`. Si l'outil Skill manque, lis le SKILL.md et dis-le dans le rendu.
- Ne touche qu'aux fichiers que tu possèdes. Jamais de `git stash`, `checkout`, `reset`, `restore` ni de commit.
- Tests ciblés uniquement (`vitest run <dossier> --testTimeout 90000`), plus `eslint` et `tsc` sur tes fichiers. Pas de `pnpm verify`.
- Scripts Playwright : `browser.close()` dans un `finally`, toujours.
- Polices : les titres en `var(--font-display)`, le texte en `var(--font-sans)`, la mono réservée au code et aux valeurs (hex, jetons).
- Chiffres : le nombre de pages vient de `guidelinePageCount`, les formats de dépôt de `logo-dropzone` ACCEPT et les formats d'export de `export-files`.
- Rendu : 15 lignes au plus, en trois parties : fait, vérifié (avec les sorties), non vérifié.

## 1. Tout clair en jour, tout sombre en nuit
Règle : en thème jour, aucune section n'a de fond sombre. En thème nuit, toutes sont sombres. Le fond suit les jetons de page (`light-dark(...)` ou `--bg-canvas`), jamais un `#000` en dur.
Constat du lead (captures du 2026-12-02) : le mur de mockups est noir en jour, et la moitié basse du mur reste vide.
Fonds sombres en dur relevés par grep : curved-carousel.css l.14 et 58, mockup-wall.css l.12 et 72, frosted.css l.38 et 43, glass-drop.css l.31, back-to-top.css l.16 et 25.

| Agent | Sections |
|---|---|
| bayiha | hero, mockups (mur), inside (carrousel), nav/back-to-top |
| mia | pipeline, pricing, final, footer |
| kouam | deliverables, method, proof, manifesto |

Fini quand : il y a une capture de chaque section à 1440 et 390 px, en jour et en nuit ; tu as regardé chacune ; les contrastes du texte valent au moins 4.5:1, mesurés et non estimés.

## 2. Livrables, nouveau concept (kouam)
Le propriétaire n'a pas compris la section. Elle doit montrer les vrais fichiers reçus et à quoi sert chacun :
- la charte en PDF (A4 paysage, `guidelinePageCount` pages), qu'on envoie à l'imprimeur ou à l'agence ;
- le kit logo en zip (SVG, et PNG en 512, 1024 et 2048 px), pour le site et les réseaux ;
- les jetons CSS et le thème Tailwind, pour les développeurs ;
- les jetons DTCG, pour Figma.

Chaque fichier se présente avec son vrai nom, sa vraie extension et un aperçu réel (page de couverture, grille du kit, extrait de jetons), tiré du rendu des exemples. Aucune image générée.
Fini quand : une personne qui ne connaît pas le produit comprend en 5 secondes ce qu'elle reçoit. Tu le prouves par une capture et une phrase de test : « Je reçois… ».

## 3. Mouvement visible en mouvement réduit (bayiha, toutes sections, lecture seule hors de ses fichiers)
Règle (mémoire accueil-mouvement-visible) : en `prefers-reduced-motion`, la création reste visible, en fondus et en apparitions, sans translation ni parallaxe.
Passe sur chaque section en mouvement réduit, à 1440 px en jour. Pour toute section figée hors de ton périmètre, signale-la au lead avec le fichier et la ligne : tu ne la corriges pas.
