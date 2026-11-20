# 02 — Parcours, projets et studio (Kouam, UI/UX) — 2026-11-20

Sources regardées : prototype `http://127.0.0.1:5180/#/start` et `#/studio/data-terra` (1440 et 390 px, capturés),
`docs/_archives/journal/research/captures-flow/03-dashboard.png`, code `apps/web/src/{app,start,studio,dashboard}`. Skills : impeccable
(mode **Operate** pour projets et studio, **Experience** pour le moment d'analyse), design-doctrine, react-patterns.

Préflight : domaine outil de design ; public designers et fondateurs ; humeur **précis** ; mouvement **chorégraphie
expressive aux transitions d'étape, retenue dans l'édition** ; ancre Figma/Linear pour la structure, Behance pour la mise en scène.
Règle : le logo et la charte mènent, l'interface s'efface. Un seul accent (celui de l'UI), les couleurs de la marque vivent sur les planches.

## 1. Parcours cible

| Étape | Route | Écran | Moment « wow » | Vide / chargement / erreur |
|---|---|---|---|---|
| Accueil | `/` | landing (MIA) | inchangé ici | — |
| Dépôt | `/start` | formulaire en accordéon à gauche, **couverture vivante** à droite (prototype Start) | le logo déposé « tombe » dans la couverture (layoutId motion), le nom et le slogan s'y composent à la frappe | vide : cadre pointillé + verbe « Déposez votre logo » ; erreur fichier sous le champ (quoi, pourquoi, comment) ; bouton désactivé tant qu'il manque le logo, avec raison visible |
| Analyse | `/studio/[id]` phase `analysing` | timeline à gauche, **planches qui naissent** sur la toile | chaque étape terminée fait apparaître sa planche (fondu + montée 12 px, décalage 80 ms), la palette se « verse » en nuancier, la jauge 2/4 de la barre haute avance | squelettes de planches A4 à leur ratio exact (zéro CLS) ; erreur d'étape : la planche reste en squelette, message + « Relancer l'étape » |
| Charte prête | même route, phase `ready` | toile complète | un seul flash : contour accent qui parcourt la grille des planches, puis toast « Charte prête, 14 pages » avec « Voir l'export » | — |
| Édition | même route | inspecteur contextuel + copilote | aperçu d'une commande IA en surimpression (avant/après) avant validation ; annuler = retour animé inverse | erreur de commande : la planche revient à l'état d'avant, toast avec « Réessayer » |
| Mockups | onglet `Mockups` du studio | grille de scènes, scène plein écran au clic | transition partagée vignette vers scène (layoutId) | chargement WebGL : vignette statique puis fondu vers la scène |
| Export | dialogue | formats PDF / logos / tokens | progression par fichier, coche qui se dessine (stroke-dashoffset) | erreur par fichier, les autres continuent |

Fichiers Next manquants à créer : `app/studio/[id]/{loading,error,not-found}.tsx`, `app/projets/{loading,error}.tsx`,
`app/{error,not-found,global-error}.tsx`. `error.tsx` montre un vrai message et « Réessayer » (`reset`), jamais une page blanche.

## 2. Page projets (`/projets`)

- **Couvertures, pas des cartes de données** : grille de vignettes de la page de couverture réelle (ratio A4 paysage
  297/210), nom + secteur + date relative dessous. On abandonne bandeaux dégradés, compteurs « AA Validé » et barres de palette.
- En-tête : titre `Projets` (display), recherche (filtre client instantané, `/` focus), tri en **listbox** (récent, nom, état ;
  pas de `<select>` natif), bouton primaire « Nouvelle charte » (seul accent de l'écran).
- Grille : 1 colonne à 360, 2 à 600, 3 à 1024, 4 à 1440 ; `auto-fill, minmax(18rem, 1fr)`.
- Première vignette = tuile « Nouvelle charte » en pointillé, même format (le geste principal est toujours au même endroit).
- Survol : la couverture monte de 4 px et révèle 4 pastilles de palette en bas ; focus = anneau 2 px + même révélation.
  Menu « ... » (renommer, dupliquer, supprimer en `action.destructive`, confirmation dans un dialogue).
- États : **vide** = une couverture fantôme + « Votre première charte commence par un logo » + bouton ; **chargement** =
  6 squelettes au bon ratio ; **erreur** = message + Réessayer ; **aucun résultat** = « Aucune marque ne contient "x" » + effacer.
  Projet en cours d'analyse : vignette avec anneau de progression, clic = studio en phase analyse.
- Clic : la couverture se dilate vers le studio (View Transition non ; motion `layoutId` impossible entre routes, donc
  fondu + échelle 0.98 vers 1 du studio via `template.tsx`).

## 3. Studio

Desktop (>= 1024) : barre haute 56 px | rail gauche 320 px | toile | inspecteur droit 320 px. Zones :
- **Barre haute** : retour projets, logo + nom, jauge d'analyse, **onglets Charte / Mockups / Export** (segmenté), annuler/rétablir, thème, Exporter.
- **Rail gauche** à onglets : `Analyse` (timeline + journal, visible par défaut pendant l'analyse), `Pages` (miniatures
  ordonnables, glisser-déposer + Alt+flèches), `Copilote` (bascule automatique quand la charte est prête). Un seul rail, pas deux colonnes.
- **Toile** : planches en bande horizontale (prototype) + mode grille (G) ; zoom 25-200 %, ajuster (Maj+1). Planche
  sélectionnée = anneau accent ; libellé `03 Palette` au-dessus.
- **Inspecteur** contextuel au type de page (palette, typo, logo, textes, réglages de page) ; en mode Mockups il devient
  `MockupInspector`. Repliable (]) pour une toile plein écran.
- Mockups : même cadre, la toile montre la grille de scènes ; une scène ouverte prend toute la toile.

Tablette 600-1023 : rail en tiroir gauche (overlay), inspecteur en tiroir droit, toile pleine.
Mobile 360/390 (prototype vérifié à 390) : barre haute 56 px, rangée d'onglets de pages défilante, une planche à la fois
(balayage horizontal, scroll-snap), **feuille basse** à 3 crans (40 px poignée / 45 % / 90 %) avec onglets Copilote / Palette / Typo.
Cibles tactiles **44 px minimum partout** (aujourd'hui 28-32) ; 24 px minimum WCAG 2.5.8 même sur desktop.

Raccourcis (aide sur `?`, désactivés dans les champs) : Ctrl+Z / Ctrl+Maj+Z, `[` / `]` rail / inspecteur, J/K page
suivante/précédente, G bande/grille, Ctrl+K copilote (focus du champ), Maj+1 ajuster, Ctrl+= / Ctrl+- zoom, E export, Échap ferme.
Focus : changement de page annoncé en `aria-live="polite"` (« Page 3 sur 14, Palette ») ; tiroirs et feuille = focus piégé, retour au déclencheur.

## 4. Système d'animation

`motion` 12.43.0 est **déjà dans apps/web** ; aucune dépendance nouvelle. `--ease-out-expo` existe déjà dans `globals.css`.
Tokens à ajouter dans `globals.css` (et miroir TS `ui/motion-tokens.ts` pour motion) :

| Token | Valeur | Usage |
|---|---|---|
| `--dur-instant` | 90 ms | survol, pression |
| `--dur-fast` | 160 ms | focus, onglets, toasts |
| `--dur-base` | 240 ms | tiroirs, inspecteur, dialogues |
| `--dur-slow` | 420 ms | apparition de planche, transition de route |
| `--dur-stage` | 700 ms | moments wow (charte prête, logo qui tombe) |
| `--ease-out-expo` | cubic-bezier(.16,1,.3,1) | entrées |
| `--ease-in-out` | cubic-bezier(.65,0,.35,1) | déplacements |
| `--stagger` | 80 ms | planches, vignettes |

Règles : n'animer que `transform` et `opacity` ; aucune animation pendant la saisie ; transition de route = `template.tsx`
de `projets` et `studio/[id]` (fondu 420 ms + translation 8 px) ; sortie toujours plus courte que l'entrée (x0.6).
Reduced-motion : `useReducedMotionSafe()` (existe, `ui/reduced-motion.ts`) + `<MotionConfig reducedMotion="user">` à la racine
client ; en réduit, tout devient fondu 1 frame, la jauge reste, les moments wow sont remplacés par le toast seul.

## 5. Découpage du code

Nouveaux : `ui/motion-tokens.ts`, `ui/reveal.tsx` (apparition décalée), `ui/sheet.tsx` (feuille basse), `ui/drawer.tsx`,
`ui/listbox.tsx`, `ui/skeleton.tsx`, `studio/workspace/use-shortcuts.ts`, `studio/workspace/studio-layout.tsx` (zones + responsive),
`studio/workspace/left-rail.tsx`, `studio/workspace/sheet-tabs.tsx`, `dashboard/project-cover.tsx`, `dashboard/projects-toolbar.tsx`.

`use-studio.ts` (556 l.) en 4 hooks composés par `useStudio` (API publique inchangée, `use-studio.test.tsx` doit rester vert) :
`use-project-stream.ts` (SSE, phase, journal), `use-document-history.ts` (commandes, replay, annuler/rétablir),
`use-copilot-session.ts` (intentions, aperçu, validation), `use-studio-selection.ts` (page, mockup, zoom).
`inspector.tsx` (722 l.) en dossier `workspace/inspector/` : `index.tsx` (routeur par type), `palette-editor.tsx`,
`hex-field.tsx`, `commit-range.tsx`, `typography-picker.tsx`, `logo-rules.tsx`, `brand-texts.tsx`, `page-settings.tsx`.
`copilot-panel.tsx` et `page-canvas.tsx` : extraire `copilot-composer.tsx` et `canvas-viewport.tsx` (zoom, pan) ; le reste au lot 3.

Plan de build (propriétaires disjoints, refactor sans changement de comportement avant tout visuel) :
- **Lot 1 (parallèle)** — A matip : `use-studio.ts` + 4 hooks. B matip/r4 : `inspector.tsx` vers `inspector/`.
  C kouam : `globals.css` (tokens), `ui/motion-tokens.ts`, `ui/{reveal,skeleton,listbox,sheet,drawer}.tsx`.
  D r5 : `app/**/{loading,error,not-found,template}.tsx`.
- **Lot 2 (parallèle, après 1)** — E kouam : `studio-workspace.tsx`, `studio-layout.tsx`, `left-rail.tsx`, `sheet-tabs.tsx`,
  `top-bar.tsx`, `use-shortcuts.ts`. F r5 : `dashboard/*` (couvertures, barre d'outils, états). G r4 : `page-canvas.tsx`,
  `canvas-viewport.tsx`, `page-navigator.tsx` (apparitions, grille). H r5 : `start/*` (logo qui tombe dans la couverture).
- **Lot 3** — I r4 : `copilot-panel.tsx` + `copilot-composer.tsx` (aperçu avant/après), `export-dialog.tsx`, `mockups/mockup-stage.tsx` (transition scène).
- **Vérif** : `pnpm verify` à chaque lot ; Playwright 360/390/1440 jour et nuit, clavier seul sur tout le parcours, axe sans
  violation ; ayuk (E2E parcours), jules (critique du rendu). Rien n'est déclaré fini sans captures relues.

Risques : la bande horizontale de planches coûte en mémoire avec 14 pages + WebGL (virtualiser hors champ) ;
`template.tsx` remonte l'arbre à chaque navigation, à ne pas mettre sur `studio/[id]` si cela recharge le flux SSE (à vérifier au lot 1 D).
