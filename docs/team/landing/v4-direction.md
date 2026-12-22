# Accueil v4 : direction artistique (lot 1)

Auteur : Neba. Date : 2026-12-14. Skills lus : `ux-ui-agent-skills:design-doctrine`, `impeccable`. Jetons : `apps/web/src/landing/v4/tokens.css` (classe racine `.home-v4`).
Entrées : 15 captures bureau + mobile de l'accueil v3, 25 inspirations (`inspi_front_legacy/`), captures du vrai studio (`scratchpad/tamfu/p/`), `styles/tokens.css`, `styles/motion.css`, `globals.css`, `docs/team/OWNER_DECISIONS.md` l.317-331, `02-marketing-copy.md`, `v4-seo.md`.

## 0. Preflight (doctrine)

| | |
|---|---|
| Domaine | outil de studio pour designers de marque (Persuade) |
| Public et ton | designers et studios freelance : experts, méfiants envers le générique et le « fait par IA ». Précis, calme, sûr de lui. |
| Humeur à mériter | **précis** (puis « cher » par conséquence : rien n'est décoratif) |
| Profondeur de mouvement | chorégraphie expressive, mais finie (voir §3) |
| Famille de composition | asymétrique sur grille : titre à gauche / pièce à droite en section 2, rail épinglé en 3, plateau en 4, rangée de colonnes en 5 et 6 ; hero et final centrés comme deux bornes |
| Ancre | le vrai studio de Charta (papier chaud, grille pointillée, filets fins) et la planche technique du designer (cotes, repères) |

## 1. Principe directeur

**La page est une charte appliquée à Charta : papier, encre, un seul repère. La couleur vive n'appartient qu'aux marques d'exemple.**

Pourquoi : le produit vend la cohérence de marque et le v3 en offrait dix univers. La seule couleur forte de la page est celle des couvertures et des planches calculées par le produit ; elle est donc la preuve, pas le décor. Quand le visiteur ouvre le studio après la page, il retrouve le même papier, les mêmes filets, les mêmes pointillés.

Conséquences non négociables :
1. Aucune section n'a son propre univers : toutes lisent `--v4-*`.
2. Jour : tout clair. Nuit : tout sombre. Pas de bloc inversé, pas de `.theme-night` (le v3 en posait sur 5 sections : à bannir). Le rythme vient de trois surfaces : base, creuse (le plateau), relevée.
3. Pas de verre, pas de flou animé, pas de dégradé de fond, pas de chrome. Une seule élévation.
4. Aucun visage, logo client, chiffre ou témoignage inventé. Tout chiffre affiché sort d'un calcul (contraste, nombre de pages du document, nombre de couleurs).
5. Les exemples sont People Power et La Mèza (`landing/examples/data/`). DreamHost, GetYourGuide, Shogun sont retirés de la page.

## 2. Typographie

Déjà installées (`apps/web/package.json`), aucune nouvelle dépendance.

| Rôle | Police | Réglage |
|---|---|---|
| Titres h1, h2, chiffres de tarif | Bricolage Grotesque Variable (`--v4-font-display`) | graisse 650 (h1), 600 (h2), interlignage 0,98 / 1,04, approche -0,035 / -0,028 em, mesure 18 ch |
| Corps, interface | Geist Variable | 400, 1 rem, interlignage 1,55, mesure 62 ch |
| Un mot par titre | Fraunces Variable, **romain** | graisse 500. L'italique n'est pas importé (`styles/fonts.css`) : ne pas la synthétiser. Importer `fraunces/wght-italic.css` n'ajoute pas de dépendance mais un fichier à charger ; je le refuse tant que le budget n'est pas mesuré. |
| Valeurs mesurées | Geist Mono Variable | hex, ratios, noms de fichiers, « étape 2 sur 5 » |

Échelle : h1 `clamp(2.75rem, 1.6rem + 5.6vw, 6rem)` (44 px à 390, 96 px dès 1100 : 6x le corps, au-delà des 2,5x exigés) ; h2 `clamp(2rem, 1.3rem + 3.2vw, 3.75rem)` ; lead 17 à 21 px. Le titre est court, jamais un gras de corps. Un mot en Fraunces par h2 au plus, jamais dans le h1 (le h1 reçoit le surlignage, §4.1).

## 3. Couleur (jour / nuit)

Branchée sur le mécanisme existant : `light-dark()` résolu par le `color-scheme` de `:root` (système par défaut, `<html data-theme>` pour forcer). Zéro hex en dur, zéro nouvelle bascule.

| Jeton | Jour | Nuit | Usage |
|---|---|---|---|
| `--v4-surface-base` | papier `oklch(.965 .008 85)` | `oklch(.16 .008 60)` | fond, hero, problème, livrables, questions |
| `--v4-surface-sunk` | `oklch(.935 .011 85)` | `oklch(.13 .008 60)` | plateau : démonstration, tarifs, final |
| `--v4-surface-raised` | `oklch(.99 .004 85)` | `oklch(.2 .009 60)` | cartes, tarifs, fenêtre du studio |
| `--v4-sheet` | `oklch(.985 .004 85)` | idem (reste claire) | une planche A4 est un objet imprimé |
| `--v4-ink` / `-2` / `-3` | textes du design system | idem | |
| `--v4-mark` | `oklch(.47 .14 240)` | `oklch(.8 .11 220)` | **le repère**, seul accent : cotes, guides, étape active, surlignage |
| `--v4-cta-bg` | encre | encre claire | bouton principal : noir sur papier, clair sur nuit |
| `--v4-brand` | marque d'exemple via `BrandScope` | | uniquement dans les planches, échantillons, sélecteur de marque |

Pourquoi un bleu de calque : il ne ressemble à aucune couleur des exemples (rose People Power, violet, vert d'eau) donc ne les concurrence pas ; c'est la couleur de la cote dans un dessin technique, donc elle porte un sens. Il n'est jamais un fond de bouton.

Contrastes mesurés (script maison sur les valeurs oklch ci-dessus ; WCAG 2.x, aucun n'est sous AA) :

| Paire | Jour | Nuit |
|---|---|---|
| repère sur base | 5,88 | 10,72 |
| repère sur creuse | 5,38 | 11,10 |
| repère sur relevée | 6,32 | 10,00 |
| repère sur aplat repère | 5,33 | 8,25 |
| texte sur aplat repère | 11,01 | 11,94 |
| texte du bouton au survol | 11,83 | 13,11 |
| contour de contrôle (`--border-strong`) sur creuse/base | 6,72 (base) | 4,69 (creuse) |
| texte tertiaire sur creuse | 5,90 | 6,98 |
| encre sur planche | 17,36 | 17,36 |

Non mesuré : le texte de marque (`--v4-brand-ink`) dépend de la couleur d'exemple ; `brand-vars.ts` le choisit déjà à 4,5:1 sur les papiers v3 (`#F4F0E8`, `#121010`) qui ne sont plus tout à fait les papiers v4 : **le bâtisseur doit relancer `brandVars` contre `--bg-canvas` et `--v4-surface-sunk`** ou prouver l'écart négligeable. Un test de contraste v4 (lire les `light-dark(oklch())` de `tokens.css` comme `design-tokens.contrast.test.ts`) est à ajouter.

Rythme des surfaces (de haut en bas) : 1 base, 2 base, 3 creuse (plateau pointillé), 4 base (plateau creux à l'intérieur), 5 creuse, 6 base, 7 creuse. Le changement de surface plus un filet 1 px (`--v4-rule`) remplacent tout dégradé.

## 4. Sections

Squelette du lead conservé (7 sections), avec trois ajustements justifiés :
- **Le mur de mockups, le carrousel 3D et le tableau de bord vitré disparaissent comme sections** : leur contenu réel (mockups composés, contrastes mesurés, pages) est absorbé par la démonstration (3) et les livrables (4). Trois « preuves » séparées, c'était trois univers.
- **« Méthode » (cartes punaisées) disparaît** : la démonstration épinglée est la méthode, jouée au lieu d'être décrite.
- **Le dépôt (zone de dépôt) est le même composant en 1 et en 7** : les deux bornes de la page se répondent.

Mécaniques empruntées : numéros = fichiers de `inspi_front_legacy/` (voir tableau §6). Règle : on prend un mécanisme, jamais un habillage.

### Commun à toute la page

- **Pas de boucle infinie.** Aucune animation ne dure plus de 5 s sans que le visiteur agisse : séquences finies, ambiance liée au pointeur ou au défilement. C'est ce qui tient la règle « pas de bouton pause » sans violer WCAG 2.2.2.
- **Trois verbes de mouvement** : *poser* (une pièce arrive : opacité, translation, échelle 0,96 vers 1), *mesurer* (un trait de repère se dessine : `scaleX/scaleY` 0 vers 1), *relever* (un état change : couleur, coche). Pas d'autre chorégraphie.
- **Déclencheurs** : `IntersectionObserver` partagé, seuil 0,35, une fois. Où `animation-timeline: view()` existe, l'utiliser en amélioration progressive pour les révélations simples ; repli IO. Les classes `.reveal` / `.word` de `motion.css` ne servent pas (flou animé, et elles cachent le contenu sous mouvement réduit).
- **Mouvement réduit** : tous les `--v4-travel-*` et `--v4-tilt-*` tombent à 0, `--v4-scale-from` à 1, les durées montent à `--v4-dur-still` (360 ms) pour que le fondu se voie. Les éléments qui doivent garder leur fondu portent `data-v4-soft` (opacité, couleur, fond, filet) ; ceux qui animent par keyframes d'opacité, `data-v4-soft-anim`. Sans cela, la règle globale de `globals.css` les met à 0 ms (`!important`) et le propriétaire ne verrait rien. Ne jamais mettre `data-v4-soft` sur un élément dont `transform` change.
- **Navigation** : `v3/nav/pill-nav.tsx` sans `theme-night` : pilule papier + filet, pas de pilule noire en jour. Boutons langue et thème conservés. **Pas de bouton de pause** (décision). Retour en haut conservé (`back-to-top.tsx`).
- Jamais de `.theme-night` ni de `bg-black` dans `v4/`.

### 4.1 Hero

- **Rôle** : promesse, preuve immédiate, entrée.
- **Mécanique** : éventail de planches colorées posé à plat sur fond clair et coupé par le bas de l'écran (18 Drops), planche centrale plus haute (9, 11), capsule de saisie (4), curseur qui fait réellement l'action (8), un mot surligné (19).
- **Bureau** : titre centré en deux lignes (texte marketing, un mot surligné par une pastille `--v4-mark-soft`), sous-titre court, **capsule de dépôt** (champ + bouton encre « déposer ») avec le lien discret « Vous n'êtes pas designer ? » dessous. Dessous : 7 planches A4 paysage réelles (couverture au centre), coupées par le pli de l'écran ; elles occupent ~45 % de la hauteur de 100 svh. Un seul CTA principal par écran.
- **390 px** : h1 44 px sur 2 à 3 lignes ; capsule pleine largeur, bouton empilé sous le champ (cible 48 px) ; éventail réduit à 5 planches, centrale 300 x 212, coupé par le bas.
- **Chorégraphie** (durées : jetons `--v4-*`) :
  1. t = 0 : h1, sous-titre et capsule sont dans le HTML serveur et **visibles** (LCP = le h1). Aucun `opacity: 0` initial.
  2. t = 300 ms : *poser* : les 7 planches, empilées au centre, s'ouvrent en éventail (`--v4-dur-compose` 900 ms, `--v4-ease-settle`, ordre centre puis ±1, ±2, ±3, décalage 70 ms). Géométrie reprise de `hero/fan-geometry.ts` (`FAN_SLOTS`).
  3. t = 400 ms : *mesurer* : la pastille derrière le mot surligné se dessine (`scaleX` 0 vers 1, 600 ms, `--v4-ease-out`).
  4. t = 1 600 ms : le curseur fantôme (décoratif, `aria-hidden`) glisse un chip « nom-du-logo.svg » du bord droit vers la capsule (1 100 ms, `--v4-ease-inout`, trajet en arc) ; à l'arrivée, la capsule *relève* son état (bordure et libellé en repère, 120 ms) puis les planches changent de marque (People Power vers La Mèza) par fondu de couleur de 360 ms. **Une seule fois** ; un second passage au retour de l'onglet n'est pas fait.
  5. Pointeur fin : l'éventail s'incline vers le pointeur (`--v4-tilt-pointer`), une seule boucle rAF qui écrit deux variables CSS, `transform` seulement.
- **Mouvement réduit** : h1 statique ; les planches arrivent l'une après l'autre **par opacité** (centre d'abord, 160 ms de décalage, 360 ms chacune) à leur position finale ; pas de curseur ; le chip du fichier apparaît dans la capsule par fondu, puis les planches changent de marque par fondu de couleur. Le visiteur voit donc une charte changer, sans déplacement.
- **Contenu réel** : planches de `landing/examples` (couverture, palette, contrastes, typographie, logo) rendues par `CharterSheet`/`DemoSheet` ; libellé du chip = nom de fichier de l'exemple actif.
- **À reprendre du v3** : `hero/fan-geometry.ts`, `hero/charter-sheet.tsx`, `hero/painted-sheet.tsx`, `hero/fan-tints.ts` (à vérifier : teintes issues de la marque seulement), `home/brand-context.tsx`, `home/brand/brand-scope.tsx`, `home/motion/mode.ts` (`useMotionMode().still`), logique de dépôt de `final/glass-drop.tsx` (validation de fichier, route). À jeter : `fan-hero.css` (fond gris, flottement infini), titre « Charta » en pilule en double avec la nav.

### 4.2 Problème

- **Rôle** : nommer la part répétitive d'une charte, du point de vue du designer.
- **Mécanique** : tas de puces-étiquettes (1 Clario, 5 ACE), cochées une à une. Pas de couleurs vives : puces papier relevé, contour `--v4-rule-strong`, repère pour la coche.
- **Bureau** : grille 12 colonnes, titre collant à gauche (cols 1-5), à droite (cols 6-12) un tas de 8 à 9 puces (les tâches réelles que fait Charta, texte marketing : relever les couleurs, calculer les contrastes, décliner le logo, régler les typographies, composer les pages, écrire les variables…). Compteur mono « 4 tâches sur 9 prises en charge » calculé du nombre de puces cochées.
- **390 px** : titre au-dessus, puces en nuage `flex-wrap`, rotation statique ±3°.
- **Chorégraphie** : à l'entrée (seuil 0,35), les puces *tombent* dans le tas (`--v4-travel-l` 64 px, rotation finale ±6° tirée d'un tableau fixe, pas de `Math.random`), décalage 60 ms, 640 ms, `--v4-ease-settle`. Puis, liées à la progression du défilement dans la section (`--p` écrite par ref, jamais de `setState` par image), chaque puce est *relevée* : coche en repère, texte vers `--v4-ink-3`, un trait barre le libellé (`scaleX`). À p = 1 le tas se replie en une seule puce « Votre charte » (fondu 240 ms). Condition de vérité : chaque puce correspond à une fonction livrée ; le marketing valide la liste.
- **Mouvement réduit** : puces visibles et immobiles ; la coche et la couleur passent puce par puce par fondu (`data-v4-soft`) quand chaque puce entre dans le viewport ; pas de chute, pas de trait animé (le trait apparaît par opacité).
- **À reprendre** : rien du manifeste (`manifesto/shapes.tsx`, formes colorées : supprimé). `home/lazy-mount.tsx` si besoin.

### 4.3 Démonstration épinglée « du logo à la charte » (section signature)

- **Rôle** : le visiteur *voit* une charte se créer, avec les chiffres réels. C'est la section qui doit convaincre un designer.
- **Mécanique** : rail épinglé à étapes avec statuts Terminé / En cours / À venir (carte « Analyse en cours », DNA), étiquettes nommées reliées aux éléments comme les curseurs de la planche collaborative (Miro), entrée à gauche / sortie à droite (éditeur à nœuds, Tran Mau Tri Tam), pastilles qui volent le long d'un arc (6), liaisons en pointillé entre étapes (7). On **ne reprend pas** l'éditeur à nœuds noir (mal lu par un designer : c'est un outil d'ingénieur, et il casse la règle jour/nuit).
- **Bureau** : sur la surface creuse pointillée (comme le vrai studio). Bloc épinglé (`position: sticky; top: var(--v4-pin-top)`), rail de `--v4-pin-rail` (5 x 70 svh), hauteur déclarée en CSS. À gauche (cols 1-4) : liste des 5 étapes, chacune avec son statut et une valeur mesurée en mono ; un trait de liaison pointillé (`scaleY`) relie les étapes ; sélecteur de marque à deux positions (People Power / La Mèza), contrôle segmenté à vraie sémantique `radiogroup`. À droite (cols 5-12) : la planche A4 paysage, ratio 297/210, ombre `--v4-lift-sheet`.
- **390 px** : bloc épinglé = planche pleine largeur (358 x 253) en haut + sous elle une ligne « étape 2 sur 5 » (mono), libellé et valeur ; le sélecteur de marque passe au-dessus de la planche. 5 x 60 svh de rail.
- **Les 5 états de la planche** (un état = un jeu de classes, transitions CSS de durée fixe ; le défilement ne fait que changer l'état, au franchissement de 5 seuils, donc 5 `setState` au total) :
  1. **Le logo** (p 0 à 0,2) : le logo se *pose* au centre (640 ms) ; les quatre coins de la zone de protection se *mesurent* (traits en repère, 600 ms) ; deux étiquettes-cotes nommées (« zone de protection », nom du fichier) se fixent par fondu.
  2. **Les couleurs** (0,2 à 0,4) : le logo passe à 40 % d'opacité ; chaque couleur extraite part du logo en pastille le long d'un arc (900 ms, `--v4-ease-inout`, décalage 60 ms, 5 pastilles) et se range dans une bande ; l'hex apparaît en mono et la source (« extraite » ou « dérivée ») vient des données (`colors.*.source`).
  3. **Les contrastes** (0,4 à 0,6) : une grille de paires « Aa » ; pour chacune une barre se *mesure* (`scaleX` proportionnel au ratio, jusqu'à un repère à 4,5) puis le ratio réel (`contrastRatio` de `@app/color-engine`) et son niveau (AAA / AA / AA 18 pt) apparaissent par fondu. Valeurs de `proof/proof-data.ts` à reprendre.
  4. **Les typographies** (0,6 à 0,8) : l'« Aa » de la paire (`pairingId` de l'exemple) se compose dans la planche, titre et corps par fondu croisé (240 ms) ; noms des polices en mono.
  5. **Les pages** (0,8 à 1,0) : **animation signature.** La planche *se détache* en 8 pages réelles de la charte qui glissent chacune à sa place en éventail (même géométrie que le hero : `--v4-dur-signature` 1 400 ms, `--v4-ease-settle`, décalage 70 ms, centre vers l'extérieur) ; le nombre de pages vient du document (`N pages`, jamais saisi) ; apparaissent deux liens : « Ouvrir dans le studio » et « Déposer mon logo ».
- **Interaction** : chaque étape de la liste est un `button`, clavier compris ; il fait défiler jusqu'à son seuil (défilement doux, instantané en mouvement réduit). Au changement de marque, les états 2 à 5 se recalculent (transitions de couleur de 360 ms) : le visiteur constate que rien n'est figé.
- **Mouvement réduit** : le bloc reste collant, la hauteur par étape tombe à 50 svh ; les 5 états se succèdent **par fondu croisé de 360 ms** (aucune translation, aucune pastille volante : les couleurs apparaissent rangées par opacité, une à une) ; l'étape 5 affiche la grille des pages par fondu successif. La séquence d'étapes reste donc entièrement visible.
- **Contenu réel** : exemples People Power et La Mèza ; planches rendues par `demo-sheet.tsx`. Aucun chiffre saisi à la main.
- **À reprendre du v3** : `pipeline/sequence.ts`, `use-sequence.ts` (logique de seuils, à adapter au défilement), `pipeline/model.ts`, `pipeline/logo-ground.ts`, `pipeline/pipeline-code.tsx` (afficher en option un extrait réel de jetons à l'étape 5), `proof/proof-data.ts`, `method/pinned-method.tsx` (mécanique de rail, vérifier que la hauteur est en CSS), `landing/demo-sheet.tsx`, `home/palette-tools.ts`. À jeter : `pipeline-canvas.tsx` (nœuds sur noir), `pipeline.css`, `proof-dashboard.css` (verre et blobs).

### 4.4 Livrables

- **Rôle** : montrer ce qu'on emporte, avec son usage. Le propriétaire a rejeté le concept v3 (« non compris ») : ici chaque rangée = un vrai fichier ou une vraie planche et la phrase qui dit à quoi il sert.
- **Mécanique** : onglets d'étiquettes posés sur un plateau (20 GreenMotive, pour l'étiquette de catégorie seulement), tuiles uniformes avec profondeur au pointeur (13), liste d'export du vrai studio (capture `e-export.png`).
- **Bureau** : à gauche 3 onglets verticaux (« Les pages », « Les mises en situation », « Les fichiers ») ; à droite un plateau creux pointillé qui affiche la vue :
  - **Pages** : pile de 4 planches A4 paysage réelles qui s'étalent ; légende « PDF, N pages, A4 paysage ».
  - **Mises en situation** : grille 3 x 2 de scènes **réellement composées** (`mockups/wall-tiles.tsx`, `wall-snapshots.ts`) toutes au même cadre 4:3, légende dessous : l'objet et ce qui est posé (« Carte de visite : logo à l'échelle d'impression »). Rien ne recouvre une carte ou une légende (le sac en tissu du v3 est supprimé).
  - **Fichiers** : lignes comme la fenêtre d'export du studio : kit logo (.zip, SVG et PNG de 512 à 2 048 px), fichiers du logo (couleur, noir, blanc, favicon), variables CSS et Tailwind, jetons JSON W3C (DTCG) importables dans Figma. Nom de fichier en mono, usage en une phrase. Au focus ou à la sélection d'une ligne, un extrait réel s'affiche (jetons ou CSS de l'exemple).
- **390 px** : onglets horizontaux défilants (`scroll-snap`), vue dessous ; mockups en défilement horizontal 1,15 carte visible, pages idem.
- **Chorégraphie** : au passage d'onglet, la vue sortante s'efface (160 ms), l'entrante se *pose* (`--v4-travel-s` 12 px, 240 ms, décalage 60 ms, 8 éléments max). À l'entrée de la section, le plateau se *pose* (640 ms). Pointeur fin : tuile inclinée de `--v4-tilt-pointer`.
- **Mouvement réduit** : fondu croisé seul (360 ms), pas d'étalement de pile (les 4 planches apparaissent une à une par opacité), pas d'inclinaison.
- **À reprendre** : `mockups/wall-tiles.tsx`, `wall-scene.tsx`, `wall-snapshots.ts`, `deliverables/glass-deliverables.tsx` (données de fichiers, à vérifier une à une contre l'export réel). À jeter : `mockup-wall.css` (fond noir, flou, courbure), les CSS « glass ».
- **Honnêteté** : chaque ligne doit exister dans la fenêtre d'export du studio (vérifié sur `e-export.png`). Le propriétaire a décidé 24 à 32 pages (2026-11-30) mais le studio capturé en rend 16 : afficher le nombre du document, pas la décision.

### 4.5 Tarifs

- **Rôle** : décision de prix, sans bruit.
- **Mécanique** : trois colonnes avec la colonne centrale mise en avant par contraste (14), sans le verre, le noir ni le mot géant.
- **Bureau** : surface creuse ; trois cartes relevées de même hauteur ; la carte recommandée porte un **contour plein** de 2 px en encre (jamais une bordure d'un seul côté) et le seul bouton plein de la section ; les deux autres ont un bouton à contour. Prix en Bricolage 3 rem, tabulaires ; liste de ce qui est **livré** seulement (`pricing-plans.ts` est la source). Aucune formulation « le plus choisi » ni chiffre de popularité.
- **390 px** : cartes empilées, recommandée en premier.
- **Chorégraphie** : entrée : *poser* (28 px, 640 ms, décalage 80 ms) ; survol : élévation de 4 px (160 ms, `transform`) et filet en encre. Les prix ne s'animent pas (pas de compteur).
- **Réduit** : fondu seul.
- **À reprendre** : `pricing/frosted-pricing.tsx` (structure et liaisons à `pricing-plans.ts`, `pricing-cta.tsx`). À jeter : `frosted.css`, `rise.tsx` s'il anime du flou, le mot « Tarifs » géant.

### 4.6 Questions

- **Rôle** : lever les objections réelles (6, `02-marketing-copy.md` §6).
- **Mécanique** : accordéon à filets (aucune source visuelle ; c'est un usage, pas un habillage). Pas de cartes noires.
- **Bureau** : surface base ; titre à gauche (cols 1-4), accordéon à droite (cols 5-12), filets de 1 px entre les questions ; une question ouverte à la fois par défaut.
- **390 px** : titre au-dessus, accordéon pleine largeur, zone tactile 56 px.
- **Chorégraphie** : l'ouverture déplie par `grid-template-rows 0fr vers 1fr` (240 ms) et opacité ; l'icône plus devient moins par fondu croisé (pas de rotation). La réponse s'ouvre sous le contenu déjà lu.
- **Réduit** : hauteur instantanée, opacité 360 ms.
- **À reprendre** : `faq/faq.tsx` (contenu, ARIA). À jeter : `bg-black`, `theme-night`, cartes arrondies noires.

### 4.7 Appel final et pied de page

- **Rôle** : refermer sur le même geste que l'ouverture.
- **Mécanique** : même capsule de dépôt qu'en hero (4), mot surligné (19), nom géant rogné par le bas (16 Faizur ; 25 Resend rejeté pour son chrome).
- **Bureau** : surface creuse ; titre (« À votre logo. », texte marketing) avec son mot surligné ; capsule de dépôt ; trois liens de réassurance (sans carte bancaire, logo jamais redessiné, compte gratuit pour exporter : si et seulement si le marketing les valide). Dessous, colonnes de liens du pied (Produit, Exemples, Légal) puis le mot **Charta** en Bricolage, encre pleine, ~28 vw, rogné à 40 % par le bord bas de la page.
- **390 px** : capsule empilée ; le mot Charta à 38 vw, rogné de même.
- **Chorégraphie** : entrée : la capsule se *pose* (échelle 0,96 vers 1, 640 ms) ; le surlignage se *mesure* (600 ms) ; le mot monte de 18 % de sa hauteur (`translateY`, 1 000 ms, `--v4-ease-out`), une fois. Le dépôt d'un fichier réel : coche *relevée* en repère (120 ms) puis navigation.
- **Réduit** : fondu seul ; le mot apparaît par opacité.
- **À reprendre** : `final/glass-drop.tsx` (logique de dépôt), `footer/chrome-footer.tsx` (liens), `footer/example-links.tsx`. À jeter : `halo.tsx`, `glass-drop.css`, `chrome-footer.css` (chrome, noir).

## 5. Système de mouvement

Jetons dans `tokens.css`. Rappel de l'échelle ADR-039 reprise (`--dur-*`) et trois paliers ajoutés.

| Jeton | Valeur | Usage |
|---|---|---|
| `--v4-dur-tick` | 120 ms | coche, couleur, bordure |
| `--v4-dur-fade` | 240 ms (`--dur-base`) | fondu, libellé |
| `--v4-dur-rise` | 640 ms | une pièce se pose |
| `--v4-dur-compose` | 900 ms | éventail, pastilles en arc |
| `--v4-dur-signature` | 1 400 ms | la pose finale des pages en 4.3 |
| `--v4-dur-still` | 360 ms | fondu sous mouvement réduit |
| `--v4-stagger` | 60 ms (max 8 éléments) | cascade |
| `--v4-ease-out` / `-settle` / `-inout` / `-scroll` | expo-out / `cubic-bezier(.22,1,.36,1)` / in-out / linéaire | arrivées / pose sans rebond / trait et aller / lié au défilement |
| `--v4-travel-s/m/l` | 12 / 28 / 64 px | translations (0 en mouvement réduit) |

**Animation signature : « la composition »** : la planche unique se détache en pages qui s'ouvrent en éventail (4.3, état 5). Le hero en joue la version courte à l'ouverture (4.1, étape 2) ; c'est la même géométrie, donc l'œil reconnaît le geste. Rien d'autre sur la page n'a cette ampleur.

**Budget** (mesuré avant livraison, `v4-seo.md` §7) :
- Animer `transform` et `opacity` seulement ; `scaleX/Y` pour les traits (pas `stroke-dashoffset`, pas `width`). Jamais `filter: blur` animé, jamais `backdrop-filter`. `will-change` posé juste avant, retiré à la fin.
- LCP <= 2,5 s (le h1, texte serveur, police préchargée) ; **CLS <= 0,05** (plus strict que les 0,1 du lot : c'est le budget de `v4-seo.md`, que je garde) ; INP <= 200 ms.
- Un seul `IntersectionObserver` partagé ; un seul rAF pour le suivi de pointeur et la progression, qui n'écrit que des variables CSS ; aucune lecture de layout dans un gestionnaire de défilement ; `setState` aux seuils seulement.
- Sections 3 et 4 en îlots client chargés par `next/dynamic` à l'approche (600 px avant) ; les sections 2, 5, 6 en composants serveur partout où l'interaction le permet ; un placeholder de même `aspect-ratio`.
- Pas de WebGL dans le chemin critique. Les mockups sont des images composées (snapshots), pas une scène 3D vivante.
- Polices : Bricolage + Geist préchargées ; Geist Mono et Fraunces chargées seulement pour ce qui les utilise (mono apparaît dès la section 3 : à charger à l'approche).

**Écarts à signaler à Njoya** : (a) `REDUCED_FADE_MAX = 150 ms` dans `ui/motion-tokens.ts` contredit `--v4-dur-still = 360 ms` ; la décision du propriétaire (mouvement visible sous réduction) prime, mais la constante et son test devront recevoir une valeur v4 ou une exception ; (b) `v4-seo.md` demande « pas de pin animé » sous mouvement réduit ; je garde le collant (une position n'est pas un mouvement) et je coupe tout déplacement : à confirmer avec le propriétaire.

## 6. Tri des 25 inspirations

Statut : G = mécanique gardée, R = rejetée.

| # | Source | Mécanique | Statut | Section | Raison |
|---|---|---|---|---|---|
| 1 | Clario (marketing, puces) | puces-étiquettes entassées | G | 2 | donne un corps visible à « la part répétitive » ; palette, courbes et vert rejetés |
| 2 | Kreative (connexion 3D) | formes 3D, mascotte | R | | générique, faux visage ; rien à vendre à un designer |
| 3 | Mots et formes colorées | mot + pictogramme | R | | c'était le manifeste v3 : couleur sans lien avec le produit |
| 4 | Waitlist (verre sombre) | capsule champ + bouton | G | 1, 7 | structure du dépôt ; verre, noir et orange rejetés |
| 5 | ACE UX (agence) | tas de puces ; note 4,9/5 | G / R | 2 / | le tas oui ; la note et les visages sont des preuves inventées |
| 6 | Arc de statistiques | éléments sur un arc | G | 3 (étape 2) | trajet des pastilles de couleur ; les chiffres affichés sont inventés, rejetés |
| 7 | Skale (cartes punaisées) | liaisons pointillées entre étapes | G | 3 | rail à liaison ; punaises, papier ligné et pastels rejetés |
| 8 | GlowAI (hero) | curseur qui fait l'action | G | 1 | le visiteur voit le geste ; dégradé violet, visages, logos d'investisseurs rejetés |
| 9 | Lunettes (éventail sombre) | planche centrale + éventail | G | 1 | structure de l'éventail ; photos néon rejetées |
| 10 | Astro (linge, polaroïds) | cartes suspendues | R | | mignon, redouble le papier punaisé de 7 ; ne dit rien du produit |
| 11 | Avatars 3D (éventail noir) | étiquette de nom sur la carte | G | 1 | légende « page 3 : contrastes » sur la planche active ; 3D et fond noir rejetés |
| 12 | BaseClub (type géant bleu) | texte superposé, autocollant rond | R | | cri visuel, crypto, vert fluo : contraire de « précis » |
| 13 | Mur courbé de tuiles | tuiles uniformes, profondeur au pointeur | G | 4 | planche-contact des mises en situation ; mur courbe, flou, sombre rejetés |
| 14 | Tarifs sombres | 3 colonnes, centrale marquée | G | 5 | lisibilité de la décision ; verre, noir, mot géant rejetés |
| 15 | Carrousel d'images en arc | défilé de cartes en arc | R | | double l'éventail du hero : deux carrousels = collage |
| 16 | Faizur (pied de page) | nom géant rogné | G | 7 | clôture à l'échelle de l'identité ; version plate retenue |
| 17 | Autocollants | pastilles colorées en désordre | R | | couleur hors marque d'exemple, bruit |
| 18 | Drops (hero) | éventail plat sur clair, coupé en bas | G | 1 | hero ; les couvertures sont des planches réelles |
| 19 | Drops (mot surligné) | pastille sous un mot | G | 1, 7 | une seule pastille aux deux bornes de la page |
| 20 | GreenMotive (cartes givrées) | étiquette de catégorie | G | 4 | onglets des livrables ; flou et pierre rejetés |
| 21 | Icônes en arc lumineux | arc néon | R | | sombre, néon ; l'arc est déjà pris en 3 |
| 22 | Mind Mapping (tableau collaboratif) | étiquettes nommées reliées | G | 3 | cotes nommées sur la planche (visages, emoji, notes jaunes rejetés) |
| 23 | Analyse en cours (tableau vitré) | statuts Terminé / En cours / À venir | G | 3 | statut de chaque étape ; verre, blobs rejetés |
| 24 | Resend (pied chromé) | lettres chromées | R | | chrome, noir ; remplacé par 16 |
| 25 | Éditeur à nœuds | entrée à gauche, sortie à droite | G | 3 | disposition de la démonstration ; nœuds, fond noir et copie de l'outil rejetés |

Règle de tri (rappel pour les prochaines sources) : un emprunt doit servir « cohérence calculée », s'exprimer avec `--v4-*`, ne pas doubler un emprunt de même rôle, et rester à un emprunt fort par section. Toute source qui n'apporte qu'une atmosphère (néon, 3D, verre, photo de mode) est rejetée ; elle n'est jamais « compensée » par un habillage maison.

## 7. Contrôles avant d'accepter le rendu du lot 2

Non faits (aucun rendu v4 n'existe encore) ; à exécuter par le bâtisseur et à relire avec captures par Neba :
1. Captures Playwright bureau 1440 et mobile 390, thèmes jour et nuit, mouvement normal **et** réduit (`emulateMedia({ reducedMotion: 'reduce' })`), **fenêtre par fenêtre** (une pleine page vide les sections animées).
2. Contrastes de `tokens.css` lus par test + `brandVars` recalé sur les papiers v4.
3. `grep -R "theme-night\|bg-black\|backdrop-filter\|filter: blur" apps/web/src/landing/v4` : zéro résultat.
4. Lighthouse mobile en build de production : LCP, CLS, INP aux budgets du §5.
5. Aucun texte de marque réelle retirée (DreamHost, GetYourGuide, Shogun) dans le rendu ni les snapshots.
