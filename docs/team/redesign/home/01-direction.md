# Accueil — Direction artistique (directeur artistique, 2026-11-20)

Vu : accueil actuel capturé à 1440 et 390 px (pleine page) ; template 5180 (captures pleine page et 14 fenêtres de Neba) ; 12 planches (`corpus-reel/` : NOVA, INOVA, So Matcha, HorizonCo, Coffee's World, ZamSon, Unika, planche des 30 logos géométriques, Judith Gamliel, Uplift ; `new/` : FORMA, upside law, täaka, boundary). Lus : `00-decisions.md`, `01-da-neba.md`, `regles-construction-charte.md`, skills impeccable (mode Persuade) et design-doctrine.
Cette direction remplace la partie « Accueil » de `01-da-neba.md` §1 ; ses §2 et §3 (pages, langage commun) restent valables. Jetons de mouvement : D7 et D8 de `00-decisions.md`, sans nouvelle échelle.

## 0. Ce qu'on jette (constaté sur les captures)
- La moitié de la page est vide dans une capture pleine page : le contenu reste masqué tant qu'il n'a pas été révélé. C'est la cause du « je ne vois pas d'animation » : on ne voit rien, puis on voit trop tard.
- Les taches floues orange et violet, la pilule inclinée réutilisée trois fois, les stickers, le graphe pointillé décoratif, les 4 métriques, la corde à linge qui coupe les planches au bord, la grille de « vrais objets » posée en tableau.
- Le récit explique la charte au lieu de la montrer. Le studio produit des pages A4 et des scènes réelles, et l'accueil n'en montre presque aucune.

## 1. Parti pris
**L'accueil ne décrit pas une charte : il en imprime une sous vos yeux, page après page, pour la marque d'exemple choisie.**
Le site entier porte la marque d'exemple active : sa couleur principale devient l'unique accent, et ses vraies pages (`studio/pages` via `RENDERERS`) ainsi que ses vraies scènes (`public/scenes`, `mockup-engine`) font toute l'imagerie. Le vocabulaire visuel de Charta, ce sont les repères d'imprimeur : traits de coupe, cotes, folio, mires de repérage. La page se lit comme un document qu'on imprime, et non comme un SaaS.

## 2. Grille, typographie, couleur, grain
- **Grille** : 12 colonnes, contenu de 1320 px au plus, gouttière de 24 px, marges de 32 px (64 px au-delà de 1280). Mobile : 4 colonnes, marges de 16 px. Toute planche A4 garde le ratio 297/210, réservé en CSS (`aspect-ratio`), pour un CLS nul. Asymétrie voulue : les titres sont calés sur les colonnes 1 à 8 et l'image déborde à droite jusqu'au bord de l'écran.
- **Typographie** (polices déjà chargées, aucune nouvelle) :
  - `display-xxl` : Bricolage Grotesque 800, `clamp(4rem, 12.5vw, 13rem)`, interligne 0,86, approche −0,045em (hero seulement).
  - `display-xl` : Bricolage 750, `clamp(2.75rem, 7vw, 7rem)`, interligne 0,92, approche −0,035em (titre de section, mesure de 14 à 18 caractères).
  - `display-l` : Bricolage 700, `clamp(2rem, 3.6vw, 3.5rem)`, interligne 1.
  - Accent éditorial : Fraunces Variable italique 400, SOFT 100, sur **un seul mot par titre**, à la place de la pilule inclinée. La pilule ne reste que sur « palette » dans le hero, l'élément que le propriétaire aimait.
  - Texte : Geist 400, 18/1,55 (16/1,5 sur mobile), mesure de 60 caractères au plus.
  - Repères : Geist Mono 500, 11 à 12 px, capitales, approche +0,12em. Ils servent aux folios, aux cotes, aux HEX et aux ratios, c'est-à-dire à tout ce qui est mesuré.
- **Couleur** : jour, papier `#F4F0E8`, encre `#1B1713`, encre-2 `#5C544B`, filet `#1B17131F` ; nuit, papier `#121010`, encre `#EEE8DE`, encre-2 `#A69D91`, filet `#EEE8DE1F`.
  - Accent unique : `--brand`, la principale de la marque active, avec `--on-brand` calculé par `contrastRatio` (`palette-tools.ts`). Quand on change de marque, `--brand` passe d'une valeur à l'autre en 480 ms, puisque la propriété est déclarée avec `@property`.
  - Aucun dégradé ni violet par défaut. Les aplats de la marque n'apparaissent qu'à l'intérieur des planches et du board.
- **Grain** : bruit SVG `feTurbulence` statique, à 3 % sur le papier et à 5 % sur le noir, dans un seul pseudo-élément fixe, jamais animé.
- **Repères** : quatre traits de coupe de 12 px aux coins de chaque bloc majeur, plus un folio `NN / 09` en mono au coin haut droit de chaque section. C'est la signature visuelle.

## 3. Storyboard (du haut vers le bas, 9 sections, folio `NN / 09`)
Textes : voir `03-narratif.md`. SEO : voir `02-seo.md`. Les libellés ci-dessous sont des rôles, pas de la copie.

**00 · Barre d'impression** (fixe). Barre plate sur fond papier, filet bas, sans pilule flottante. On y trouve le mot-symbole Charta, 4 ancres, le **sélecteur de marque d'exemple** (pastille de couleur, nom et mention « exemple, sans affiliation » lisible) et un bouton « Déposer un logo ». Une jauge de 1 px sous la barre suit la progression du scroll en `--brand`, avec `scaleX` lié au scroll.

**01 · Couverture (hero, 100svh)**. C'est le moment fort 1, **le tracé**.
- Le titre en `display-xxl` occupe les colonnes 1 à 9. À droite, la vraie couverture A4 paysage de la marque active (`RENDERERS.cover`) est posée à 4° sur le papier, avec ses traits de coupe.
- 0 à 800 ms : chaque ligne du titre sort d'un masque (`clip-path` inset de 100 % à 0 %), 800 ms en `ease-out-expo`, avec 60 ms d'écart entre lignes. Le texte est rendu côté serveur et visible sans JavaScript : l'élément LCP n'est jamais masqué avant l'hydratation, seule l'animation est ajoutée après.
- 200 à 1400 ms : sur la couverture, la **construction du logo** se dessine (grille 8×8, cercles inscrits, axes, zone de protection en pointillés, cotes en mono), en `stroke-dashoffset`, 800 ms en `ease-in-out`. Le logo se remplit ensuite (fondu de 240 ms). La géométrie est calculée depuis la boîte englobante du SVG, jamais dessinée à la main.
- 1400 ms : trois aplats 60/30/10 de la palette réelle glissent sous la couverture comme des feuilles qui dépassent, avec leur HEX en mono.
- Survol de la couverture : inclinaison de 3° au plus, en ressort 220/18, et cotes qui s'écartent de 4 px.
- Changement de marque : la couverture se retourne (`rotateY` 0 à 90°, puis la nouvelle de 90 à 0°, 240 ms + 240 ms) et la construction se redessine.
- C'est mémorable parce que la première image est une vraie page produite, en train d'être construite.

**02 · Sommaire (manifeste)**.
- C'est une table des matières de charte, et elle remplace les métriques. À gauche, le titre ; à droite, la liste numérotée des sections du document réel (`orderedPages`), en `display-l`, avec des filets et le folio de chaque page. Le nombre de pages se lit dans `sections.length` (D16).
- Survol d'une ligne (pointeur fin) : la vignette de cette page suit le pointeur (ressort 220/18, `scale` de 0,9 à 1, 160 ms) et le numéro passe en `--brand`.
- Entrée : les filets se tracent de gauche à droite (`scaleX`, 480 ms, 60 ms d'écart, 8 lignes au plus).

**03 · Décomposition (sticky, 300vh)**. C'est le moment fort 2, **le logo éclaté en charte**.
- Le logo de la marque, centré, se décompose au fil du scroll. Les cinq états qui suivent sont liés à la progression (`useScroll`), sans aucun scroll-jacking :
  - 0 à 20 % : le logo seul, à 40vh.
  - 20 à 40 % : le trio principal, secondaire et symbole sur trois aplats à ras (So Matcha, ZamSon).
  - 40 à 60 % : la palette sort du logo en pastilles qui deviennent des bandes proportionnelles avec nom et HEX.
  - 60 à 80 % : le spécimen « Aa » géant sur aplat, avec l'alphabet.
  - 80 à 100 % : les pièces se rangent dans un **brand board** à ras de 9 cellules (NOVA, INOVA), avec la mosaïque 2/3 + 1/3.
- Chaque pièce garde son identité (`layoutId`) d'un état à l'autre, ce qui donne une vraie transformation et non un fondu enchaîné.
- C'est mémorable parce que la promesse « un logo devient une charte » se voit en un geste.

**04 · La presse (planches A4)**. C'est le moment fort 3, **le tirage**.
- Section sombre (`.theme-night`) avec une bande horizontale de vraies pages A4 paysage de la marque active, rendues par `RENDERERS` : logo, construction, zone de protection, palette, contrastes, typo, do/don't, applications.
- Le scroll vertical fait défiler la bande horizontalement (sticky, `translateX` lié au scroll). Chaque page entre par le bas comme une feuille qui sort de la machine (`translateY` de 8 % à 0, avec une ombre qui se resserre, 480 ms) et reçoit ses traits de coupe.
- Un compteur mono `NN / {pages}` suit la page centrée (D2). Au clic, la page s'ouvre en plein écran : transition partagée de la vignette vers la vue, avec retour par Échap.
- Rendu : seule la page visible ± 1 est rendue (D10).

**05 · En situation (scènes)**. C'est le moment fort 4, **la scène vivante**.
- Une grande scène WebGL du `mockup-engine` occupe les colonnes 1 à 8 et 9 vignettes de scènes réelles (`public/scenes`, licences vérifiées) les colonnes 9 à 12.
- Survol ou focus d'une vignette : la grande scène change. Le logo est réappliqué dans le même contexte WebGL, avec un fondu de texture de 240 ms. Le pointeur déplace un peu la lumière (le ressort).
- Libellé « scène », jamais « photo ». **Un seul contexte WebGL sur toute la page** : il n'est monté qu'à l'entrée de la section (IntersectionObserver plus `requestIdleCallback`), et il est remplacé par l'image fixe de la scène avant le montage, en cas d'échec ou sur mobile.
- Changement de marque : toutes les vignettes se recomposent en cascade, avec 60 ms d'écart.

**06 · D'un mot (copilote)**. C'est le moment fort 5, **la recoloration**.
- Un champ de commande, saisi automatiquement une seule fois puis éditable, avec des suggestions de commandes réelles du copilote.
- Validation : le board de la section 03, réduit, se recolore cellule par cellule (60 ms d'écart, `--brand` interpolé). La nouvelle palette est calculée en direct par `@app/color-engine` à partir de la vraie principale. Elle est étiquetée « démonstration », et un bouton Annuler la rejoue à l'envers. Les contrastes recalculés s'affichent en mono, avec un échec présenté en icône plus texte.
- Ce moment montre le produit, pas une capture.

**07 · Livrables**.
- Une arborescence de fichiers réelle : SVG, PNG, PDF RVB, tokens CSS, Tailwind et DTCG. L'EPS est marqué « non fourni » (D5), et les tokens sont gratuits (D14).
- À droite, un bloc de code qui affiche les vrais tokens de la marque active. Il se met à jour au changement de marque, ligne par ligne (fondu de 160 ms).
- Pas de carte de prix ici.

**08 · Questions**. Accordéon sur filets pleins, numéros en mono, ouverture en `grid-template-rows` (240 ms). Un seul ouvert à la fois.

**09 · À vous de jouer + colophon**.
- Une vraie zone de dépôt sur toute la largeur. Au survol avec un fichier, le cadre en pointillés se resserre et prend `--brand`. Le dépôt envoie vers `/start` avec le fichier.
- Le pied est un **colophon** de livre : polices réellement utilisées, version, date de mise à jour, mention des marques d'exemple sans affiliation, liens. Aucun réseau social fictif.

## 4. Mouvement (jetons D7, usages de l'accueil)
| Usage | Durée | Courbe | Mode réduit |
|---|---|---|---|
| Survol, pression | `--dur-fast` 160 | `--ease-out-expo` | identique (couleur et opacité seulement) |
| Accordéon, chips, code | `--dur-base` 240 | `--ease-out-expo` | fondu de 150 ms |
| Révélation de section, `--brand` | `--dur-slow` 480 | `--ease-out-expo` | fondu de 150 ms, aucune translation |
| Masque du titre, tracé, retournement | `--dur-stage` 800 | expo (masque), `--ease-in-out` (tracé) | état final immédiat |
| Pointeur (vignette, inclinaison, lumière) | ressort 220/18 | — | désactivé |
| Liés au scroll (03, 04, jauge) | progression | aucun lissage au-delà de `useSpring` 300/40 | 03 devient une suite empilée de 5 blocs statiques ; 04 devient une grille de pages à défilement natif |
Règles :
- Seuls `transform`, `opacity`, `clip-path` et `stroke-dashoffset` s'animent. Aucun flou animé.
- La sortie dure 0,6 × l'entrée. Cascade de 8 éléments au plus. Révélation unique à 20 % de visibilité.
- `useReducedMotionSafe` combiné à `MotionToggle` réduit toute la page.
- Une capture pleine page montre tout, sans JavaScript.

## 5. Mobile (base, 390 px)
- Hero : titre à `clamp` 4rem, couverture sous le titre, à plat, sans inclinaison.
- 03 : séquence de 5 blocs verticaux, chacun révélé une fois (pas de pin sous 768 px).
- 04 : carrousel natif `scroll-snap` avec une page par écran.
- 05 : image fixe ; le WebGL ne démarre qu'au toucher « Animer la scène ».
- Le sélecteur de marque passe dans une feuille basse. Cibles de 44 px. Aucun débordement horizontal à 320 px.

## 6. Performance
- LCP : le titre en texte. Polices en `preload` avec `font-display: swap`, et la couverture du hero en SVG inline. Cible : LCP inférieur à 2,5 s et CLS inférieur à 0,1, mesurés par Lighthouse au lot de recette, pas annoncés.
- Tout ce qui est sous la ligne de flottaison passe par `Deferred` ou `lazy-mount`. Le WebGL est chargé par `import()` dynamique.

## 7. Banni
- Taches et dégradés flous, glassmorphism, violet SaaS.
- Murs de logos, métriques d'ego, témoignages, presse, clients.
- Toute image ou tout logo générés. Le mot « photo » pour une scène.
- Les émojis, le texte en rebond, la parallaxe sur le texte, le scroll-jacking, le défilement lissé imposé.
- Les cartes identiques en série, la bordure colorée d'un seul côté, le curseur personnalisé qui suit la souris, la marquee.
- Le contenu invisible sans JavaScript. Tout chiffre écrit en dur dans `messages/`.

## 8. Dépendances
**Aucune nouvelle.** `motion` 12 couvre déjà `useScroll` (il s'appuie sur le ScrollTimeline natif quand il existe), `layoutId`, les ressorts et `useReducedMotion`. Le moteur WebGL est interne. GSAP et Lenis sont rejetés : ils ajouteraient du poids et un défilement lissé imposé, sans aucun effet qui manque.

## 9. Composants à construire (un propriétaire par fichier, sous `apps/web/src/landing/home/`)
Les sous-dossiers sont nouveaux. Les anciens fichiers (`fan`, `hanging`, `flow-graph`, `metrics`, `manifesto`, `inside`, `journey*`, `hero-*`, `showcase`) sont supprimés par le lead à l'assemblage.

| Fichier | Rôle | Propriétaire |
|---|---|---|
| `motion/choreography.ts` (+ test) | Constantes d'usage de l'accueil, dérivées de `ui/motion-tokens.ts` (D8) | Bayiha |
| `motion/use-scroll-stage.ts` (+ test) | Progression d'une section sticky, sans effet en mode réduit | Bayiha |
| `marks/crop-marks.tsx`, `marks/folio.tsx`, `marks/dimension.tsx` | Repères d'imprimeur (SVG statique) | mia-homepage |
| `marks/grain.tsx` | Grain SVG fixe | mia-homepage |
| `brand/brand-switcher.tsx` (+ test) | Sélecteur, feuille basse sur mobile, `--brand` animé par `@property` | mia-homepage |
| `sections/print-bar.tsx`, `sections/progress-rule.tsx` | 00 | mia-homepage |
| `sections/cover-hero.tsx` | 01 : structure, titre, couverture | mia-homepage |
| `motion/construction-trace.tsx` (+ test) | 01 : géométrie calculée et tracé | Bayiha |
| `sections/contents.tsx`, `motion/hover-preview.tsx` | 02 | mia-homepage / Bayiha |
| `sections/decompose.tsx`, `motion/decompose-stage.tsx` (+ test) | 03 : contenus statiques (mia) et chorégraphie `layoutId` (Bayiha) | mia-homepage / Bayiha |
| `sections/press-run.tsx`, `motion/press-track.tsx`, `motion/page-lightbox.tsx` | 04 | mia-homepage / Bayiha |
| `sections/in-situ.tsx`, `motion/scene-live.tsx` (+ test, un seul contexte) | 05 | mia-homepage / Bayiha |
| `sections/one-word.tsx`, `motion/recolor-board.tsx` (+ test, `color-engine`) | 06 | mia-homepage / Bayiha |
| `sections/deliverables.tsx`, `sections/questions.tsx`, `sections/drop-colophon.tsx` | 07, 08, 09 | mia-homepage |
| `landing.tsx` | Assemblage | lead |
| `docs/team/redesign/i18n/home-<agent>.json` | Clés i18n, fusionnées par r7 (D12) | chaque agent |
Critère de fini : captures à 1440 et 390 px, en jour et nuit, en mode réduit, et sans JavaScript ; axe à zéro ; une capture pleine page sans zone vide ; relecture par le directeur artistique avant tout commit.
