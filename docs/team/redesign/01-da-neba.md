# 01 — Direction artistique (Neba), 2026-11-20

Sources vues : prototype 5180 capturé fenêtre par fenêtre (accueil 14 vues, start, studio) ; 16 planches lues (racine `corpus-reel/` : HorizonCo, NOVA, Unika, ZamSon, So Matcha, Lumora, Coffee's World, INOVA, Henobel Agro, Artistry Academy, Uplift, planche 30 logos géométriques, Jala ; `new/` : upside law, FORMA ; `docs/_archives/journal/research/inspirations/02`) ; agrégat des 492 fiches `corpus-reel/pinterest/index.jsonl` (images absentes du dossier, seules les fiches existent) ; `PAGE-ARCHETYPES.md` et `regles-construction-charte.md`, qui restent la loi pour les pages : ce document les complète, il ne les remplace pas.
Non vérifié : l'accueil Next n'a pas été capturé (aucun serveur sur 3000 au moment de l'étude) ; l'écart ci-dessous vient du code (`landing.tsx`, `home/*`).

## 1. Accueil

**Écart Next / template.** Même ordre de sections (Hero+Fan, Metrics, Manifesto, FlowGraph, Journey, Hanging, Inside, Showcase, FAQ, FinalCta, Footer). Différences voulues, à garder : pas de mur de logos (retiré le 2026-11-11), pied sans newsletter ni réseaux fictifs, métriques calculées depuis les données (`metrics.tsx`). Tout le reste du template est la référence visuelle.

**Gardé à l'identique** (c'est ce que le propriétaire aime, on n'y touche pas) : papier chaud + encre brune, nav en pilule flottante, titre Bricolage très gras et serré, mot en pilule inclinée (« palette », « en situation »), éventail de couvertures, graphe à liens pointillés, bloc sombre sticky « Déposez / Regardez / Changez », corde à linge de planches, chips de marques, FAQ en pilules, « À vous de jouer. », bouton retour en haut avec anneau de progression.

**Amélioré, section par section**
- **Hero.** Les taches floues orange/violet deviennent une scène de construction : derrière le titre, le logo de la marque active se trace (grille de construction, cercles, cotes, zone de protection en pointillés), comme la planche Lumora. Trait 1 px à 18 % d'opacité, couleur = principale de la marque. Les chips flottantes (pastilles, ratio) restent mais sont accrochées aux cotes du tracé, pas posées au hasard.
- **Fan.** Garder ; chaque carte devient une vraie couverture produite par `studio/pages/cover.tsx` (archétype A ou B selon la marque), plus de couverture dessinée à la main. Mention « exemple, sans affiliation » sous l'éventail, lisible (12 px mini, contraste AA).
- **Metrics.** Garder les 4 chiffres calculés. Ajouter un compteur qui monte une fois (0 vers valeur, 900 ms), rien d'autre.
- **Manifesto.** Garder. Les stickers (« Design tokens », « Annulable », « CMJN indicatif ») tombent avec une physique légère au scroll (une seule fois), puis se laissent attraper au pointeur.
- **FlowGraph.** Les pastilles minuscules (« RÈGLES », « TOKENS » à 9 px) passent à 12 px mini et deviennent des vignettes de planches réelles (miniature de la page palette, contraste, do/don't). Les pointillés se dessinent (stroke-dashoffset) quand le nœud entre dans l'écran.
- **Journey.** Garder le sticky. L'étape 02 montre la vraie timeline d'analyse du studio (même composant), l'étape 03 un vrai changement de couleur rejoué avec annulation.
- **Hanging.** Garder la corde et le balancement. Les planches sont les builders réels ; 8 planches au lieu de 5, dont un séparateur aplat (archétype « marque-mot ») et une page mosaïque mockups, pour montrer la variété de composition.
- **Inside.** Abandonner les cartes de couleur de même taille : aplats proportionnels 60/30/10 à ras (archétype Couleurs A), matrice de contraste en cellules pleines. Les tuiles de variantes en bandes colorées à ras (archétype Logo B).
- **Showcase (le gros chantier).** Devient un **brand board** au niveau Pinterest (réf. NOVA, INOVA, HorizonCo, ZamSon) : mosaïque à ras de 9 à 12 cellules mêlant scènes mockup du moteur, aplats de la palette, logo en version négative, spécimen « Aa », motif dérivé du logo, applications digitales vectorielles (icône d'app, post 1080, story). Changer de marque recompose tout le board en cascade (60 ms entre cellules). Étiquette des scènes : « scène » et non « photo » tant que les fonds sont générés.
- **FinalCta.** Les logos orbitants de la fin du template sont un mur de marques déguisé : remplacés par les planches de la marque active qui orbitent.

**Système d'animation** (une seule source : jetons dans `globals.css`, primitives dans `ui/fx.tsx`)
- Durées : `--dur-micro 120ms` (survol, pression), `--dur-ui 240ms` (chips, accordéon), `--dur-reveal 480ms` (entrée de section), `--dur-stage 900ms` (tracé du hero, recomposition du board).
- Courbes : sortie `cubic-bezier(0.16,1,0.3,1)` pour tout ce qui entre ; `cubic-bezier(0.65,0,0.35,1)` pour les tracés ; ressort `stiffness 220, damping 18` pour le magnétique et les stickers. Jamais de bounce sur du texte.
- Scroll : révélation une seule fois à 20 % de visibilité, translateY 24 px + opacité, cascade 60 ms, 6 éléments max. Liées au scroll seulement : Journey (sticky), Hanging (balancement), Fan (ouverture). Pas de scroll-jacking, pas de smooth-scroll imposé.
- Le contenu est visible sans JavaScript et dans une capture pleine page : l'état initial masqué n'est appliqué qu'après hydratation (la capture full-page du template montre de grandes zones vides : défaut à ne pas porter).
- Survol : cellule du board +2 % d'échelle et ombre courte ; carte de l'éventail qui se soulève de 12 px ; bouton magnétique 6 px max. Rien d'autre ne bouge au survol.
- Seuls `transform`, `opacity`, `stroke-dashoffset` s'animent. Pas de flou animé, pas de filtre.
- `prefers-reduced-motion` ou bouton `MotionToggle` : aucune translation, rotation ni balancement ; fondus de 150 ms au plus ; marquees et orbites figées ; Journey devient une liste empilée ; le tracé du hero s'affiche fini. Vérifié via `useReducedMotionSafe`.

**Interdit (rappel).** Aucun logo, image, chiffre, témoignage, client ou presse inventé présenté comme réel. Seules les marques d'exemple validées (`landing/examples/data/`) avec la mention de non-affiliation. Aucune planche Pinterest ni extrait de `corpus-reel/` publié : on s'en inspire, on ne les montre pas. Aucune image générée appelée « photo ». Pas d'emoji, pas de lorem.

## 2. Niveau de détail de la charte

**Ce que font les planches** : une idée par cellule, cellules à ras sans marge ; aplats de couleur pleins comme fonds (ZamSon, Coffee's World, So Matcha) ; trio logo principal / secondaire / symbole sur trois aplats ; construction du logo en grille et cercles (Lumora) ; zone de protection cotée ; palette avec nom + HEX (souvent nom poétique : « Tea Green », « Rouge pompier ») ; spécimen « Aa » géant sur aplat ; motif dérivé du logo (Henobel, INOVA, Coffee's World) ; mockups en série par famille (papeterie, textile, signalétique, digital, emballage). Fréquences dans l'index (492 fiches) : logo 382, palette 235, papeterie 165, emballage 163, typo 153, variantes 126, signalétique 101, motif 84, réseaux sociaux 77, construction 49, zone de protection 26.

**Exigences par page** (`apps/web/src/studio/pages/*`, en plus de PAGE-ARCHETYPES)
- `cover.tsx` : archétypes A/B ; version et date en haut ; logo jamais sur plaque.
- `manifesto.tsx` : mission en grand + 3 à 5 adjectifs numérotés ; seulement des phrases issues du brief ou du copilote, citées.
- `logo-page.tsx`, `variant.ts` : trio principal / secondaire / symbole sur aplats ; nouvelle sous-page **construction** (grille 8×8, cercles inscrits, axes), calculée depuis la boîte englobante et les tracés vectorisés, jamais dessinée à la main.
- `clear-space.tsx` : cotes avec flèches, x fantôme 25 %, tailles minimales 25 mm / 120 px, 10 mm / 32 px ; favicon 16 et 32 px rendus réellement.
- `palette.tsx` : aplats proportionnels ; HEX, RVB, CMJN indicatif ; nom de couleur proposé par le copilote et modifiable.
- `contrast.tsx` : matrice texte/fond en cellules pleines, échecs grisés avec croix + libellé.
- `typography.tsx`, `type-sections.tsx` : « Aa » à 22 u, alphabet, graisses empilées, hiérarchie chiffrée.
- `do-dont.tsx` : 8 vignettes à ras, logo réellement transformé, barre diagonale + impératif.
- `visual-language.tsx`, `art/motif.ts` : page motif (grille, rotation, bandes recadrées), graine = nom de marque.
- `applications.tsx`, `beyond.tsx` : mosaïque à ras 2/3 + 1/3 puis 3 × 1/3, au moins 10 cas, groupés par famille avec un séparateur par famille.

**Applications à viser (14, dont 10 minimum par charte)** : carte de visite recto/verso, en-tête de lettre + enveloppe, carnet, gobelet/mug, tote bag, sac papier, boîte d'expédition, enseigne en drapeau, façade, t-shirt ou tablier, affiche/abribus, icône d'application + favicon dans un onglet, post 1080×1080 + story 1080×1920, signature d'email 600 px. Les quatre derniers sont vectoriels et déterministes (pas de photo) : ce sont les plus rapides à livrer et ceux qui manquent le plus aujourd'hui.

## 3. Langage commun (accueil, studio, charte exportée)

- **Charta** (accueil + studio) : papier `#F7F4EE`-famille, encre brune, une seule couleur d'accent par écran = la principale de la marque active. Bricolage Grotesque (titres), Geist (texte), Geist Mono réservé aux valeurs mesurées (ratios, HEX) dans l'interface. Grain SVG à 3 % sur les fonds papier et sombres de l'accueil seulement.
- **Signature commune** : les **repères d'imprimeur** (traits de coupe aux coins, cotes, folio « 07 / 16 », étiquette de section en capitales espacées). Ils apparaissent sur l'accueil (hero construit, cellules du board), dans le studio (cadre de page) et dans la charte exportée (micro-ligne du cadre standard). C'est notre motif, pas un ornement ajouté.
- **Charte exportée** : elle porte la marque du client, jamais celle de Charta ; ni grain ni police mono ; polices de la marque sinon l'appariement Bricolage/Fraunces/Geist ; aplats sans coins ni ombres.
- Rayon : 44 px pour les grands blocs de l'accueil, 0 dans les planches.

## 4. Chantiers de build (par priorité, un propriétaire par fichier)

1. **Board de l'accueil** : `landing/home/showcase.tsx`, nouveau `landing/home/brand-board.tsx` (+ test).
2. **Applications digitales vectorielles** : nouveau dossier `studio/mockups/digital/` (icône d'app, onglet favicon, post, story, signature email) + tests ; consommé ensuite par 1 et 6.
3. **Jetons de mouvement et primitives** : `app/globals.css`, `ui/fx.tsx`, `ui/reduced-motion.ts`, `landing/home/motion-toggle.tsx`.
4. **Hero construit** : `landing/home/hero.tsx`, `hero-pill.tsx`, `hero-chips.tsx`, nouveau `landing/home/construction.tsx`.
5. **Pages logo** : `studio/pages/logo-page.tsx`, `variant.ts`, `clear-space.tsx`, `do-dont.tsx`.
6. **Pages applications et motif** : `studio/pages/applications.tsx`, `beyond.tsx`, `visual-language.tsx`, `art/motif.ts`.
7. **Pages couleur** : `studio/pages/palette.tsx`, `contrast.tsx`, `tokens.tsx`.
8. **Pages typo et ouverture** : `studio/pages/typography.tsx`, `type-sections.tsx`, `tone.tsx`, `cover.tsx`, `manifesto.tsx`, `contents.tsx`.
9. **Sections secondaires de l'accueil** : `landing/home/fan.tsx`, `hanging.tsx`, `flow-graph.tsx`, `journey.tsx`, `journey-visual.tsx`, `inside.tsx`, `final-cta.tsx`, `manifesto.tsx`.
Hors périmètre DA, à arbitrer par le lead : nouvelles scènes photo (t-shirt, abribus, façade) = droits des fonds à établir avant tout ajout dans `public/scenes/` ; textes FR/EN dans `messages/*` = un seul propriétaire i18n pour éviter les conflits.

**Critère de fini commun** : capture Playwright avant/après à 1440 et 390 px, en jour et nuit, et en mouvement réduit ; contraste AA mesuré par un outil, pas annoncé.
