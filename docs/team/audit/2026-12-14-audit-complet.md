# Audit complet de Charta — 2026-12-14

Branche `comp/j3-studio` (`d382195`, 79 fichiers modifiés non commités, surtout l'accueil v3).
Méthode : parcours réels dans Chrome (Playwright, canal `chrome` ; l'extension Claude in Chrome n'était pas branchée),
serveurs locaux (web 3000, stockage 9000, worker, Postgres), logo réel `corpus-reel/flat-design-ac-logo-design.png`.
Concertation en lecture seule : lukong (qualité, tests), matip (code mort), kamdem (back, worker), ngono (promesses).
Captures et journaux : dossier temporaire de la session (`scratchpad/crawl`, `flow1`, `studio1`, `signup1`, `home-reduce`).

## 1. Verdict

Le cœur fonctionne : logo déposé en invité → analyse (≈ 150 s) → studio de 15 pages + 8 mockups → export ZIP, CSS,
Tailwind, JSON et impression PDF. Mais **trois défauts bloquent une démo ou un lancement** : l'authentification est
cassée (500), la charte retombe à 15 pages au lieu de 24-32 dès que la recherche IA échoue, et `pnpm verify` est rouge.
Aucun parcours n'a de test E2E : c'est pour cela que l'authentification cassée passe les tests.

## 2. Ce qui marche (vérifié au navigateur)

| Parcours | Résultat |
|---|---|
| 6 pages publiques × 3 configurations (bureau jour, bureau nuit, mobile 390) | 200, un seul `h1`, aucun débordement horizontal, liens internes en 200 |
| Invité : dépôt PNG, nom, brief, « Créer ma charte » | Studio ouvert en 15 s, « Charte prête » en ≈ 150 s, 4 étapes visibles |
| Studio : propositions du copilote, Appliquer, Annuler, Rétablir, onglet Pages, inspecteur, vue d'ensemble | OK |
| Copilote en invité | Refus propre : « Le copilote est réservé aux comptes » |
| Export ZIP du kit logo | 18 fichiers (original, couleur, noir, blanc, couleur principale ; SVG + PNG 512/1024/2048, LISEZMOI) |
| Export CSS, Tailwind, JSON (DTCG) | Fichiers corrects, échelle 50-950 |
| PDF par impression | Produit, texte des 14 sections présent (rendu visuel non contrôlé page par page) |
| Rechargement du studio | Charte prête en 8,9 s |
| Studio à 390 px | Barre basse Copilote / Pages / Réglages, pas de débordement |
| Back : 20 routes, `can()`, Zod, worker (5 files), migrations 0000-0003 | Refus 401/403/404 corrects, aucune file bloquée (kamdem) |
| `typecheck`, `lint`, `deps:check` | Verts (1 848 modules, 0 violation) |

## 3. Défauts, par gravité

### P0 — bloquants
1. **Inscription, connexion et déconnexion en 500.** `POST /api/auth/sign-up/email`, `sign-in/email`, `sign-out` →
   `TypeError: Cannot read private member #state` dans `apps/web/src/server/client-ip.ts:26`
   (`new Request(request, { headers })`). L'écran affiche « L'opération a échoué de notre côté ». Code commité
   (pas le travail en cours). Conséquences : aucun compte, donc ni copilote Gemini, ni rattachement du projet invité.
   Les tests unitaires passent parce qu'ils construisent des `Request` simples.
2. **Charte de 15 pages au lieu de 24-32.** Le worker journalise `RESEARCH_FAILED / AI_UNAVAILABLE` ; le studio
   annonce « la charte utilise le plan standard ». Le plan standard reste à 15 pages, alors que la décision O-A
   (2026-11-30) fixe 24-32. Cause Gemini à établir (clé, quota de 20/jour, nom de modèle `gemini-3.5-flash`).
3. **`pnpm verify` rouge** (lukong) : `format:check` sur 2 tests non commités (`glass-drop.test.tsx`,
   `mockup-wall.test.tsx`) ; `startup.test.ts` lance `next dev` et échoue si un serveur de dev tourne. `build` non
   lancé pendant l'audit.
4. **79 fichiers non commités** (accueil v3, messages, tarifs) : état ni vérifié ni sauvegardé.

### P1 — à corriger avant toute nouveauté
5. **Démarrage à froid** : premier `POST /guest-sessions` en 500 (délai de connexion du pool `pg`, kamdem).
6. **Accueil, thème jour** : 9 écrans sur 15 restent noirs (pipeline, charte, mockups, tarifs, FAQ, final, pied de
   page), contraire à la décision du 2026-12-02 « en jour, toutes les sections claires ».
7. **Accueil, Livrables** : texte posé sur la photo du sac, illisible (« people-power-tokens.css » sur le logo) ;
   annonce « 11 pages, vectorielle » ; concept déjà refusé par le propriétaire.
8. **Promesses publiques fausses ou contradictoires** (ngono) : plans Pro et Agence (partage clients, marque
   blanche, mockups HD, file prioritaire, sièges) sans aucun code ; « un PDF … en un seul export » et « PDF
   vectorielle » alors que c'est l'impression du navigateur ; jetons payants en Pro mais livrés gratuitement ; formats :
   l'accueil et `/start` acceptent l'EPS, le worker le refuse ; « valeurs » et « signer » sans contrepartie.
9. **Mockup « Menu » proposé à un atelier de céramique** (et « Papeterie sombre » rendue sur fond gris clair) :
   le défaut connu du plan de recherche persiste dans le plan standard.
10. **CSP** : 12 erreurs ou plus « Applying inline style violates … style-src-elem » sur chaque page. À vérifier en
    build de production : si elles y restent, des styles d'animation sont bloqués.
11. **/projets** : « Se déconnecter » affiché à un visiteur non connecté ou invité (cliquer → 500, cf. P0-1) ;
    vignette de projet = une lettre « A » au lieu de la couverture.

### P2 — finitions
12. `/start` : aperçu de couverture tronqué « Votre marq… ».
13. Studio : mockups numérotés 16 à 23 alors que le navigateur affiche « -- / 15 » ; boutons de proposition coupés
    (« Accent compl ») ; à 390 px, la 2e colonne de pages déborde à droite ; logo rogné sur l'enseigne en drapeau et
    l'enseigne dorée.
14. Premier `POST /api/v1/projects` en 401 avant création de la session invitée (bruit console) ; un 404 non identifié.
15. Analyse de 150 s sans estimation de durée.

## 4. Code mort et inutile (matip, chaque ligne prouvée par Grep)

| Élément | Verdict |
|---|---|
| `components/preferences-bar.tsx`, `ui/fx.tsx`, `components/status-message.tsx` (≈ 440 l.) | Retirer |
| `landing/scene-index.ts` + test | Retirer |
| Routes `GET /projects/[id]/revisions` et `POST …/revisions/[seq]/undo` (aucun client) | Retirer (avec `routes.ts`) |
| Variables d'env validées, jamais lues : `EMAIL_API_KEY`, `EMAIL_FROM`, `SENTRY_DSN`, `INTERNAL_PRINT_SECRET`, `AI_PROVIDER`, `AI_DAILY_BUDGET_EUR`, `AI_USER_DAILY_TOKENS` | Retirer de `env.ts`, `startup.test.ts`, `.env.example` |
| `prototypes/studio` (7,9 Mo suivis, 193 Mo de `node_modules`) | Retirer (à décider) |
| `apps/figma-plugin` (hors workspace, tests jamais lancés) | À décider |
| `studio/pages/charter-words.tsx` (seulement testé) | À décider (ADR-049) |
| `DELETE /api/v1/account` sans bouton | Garder et brancher (RGPD) |
| Tables `share_links`, `exports` sans route | Garder (schéma du partage futur) |
| `.catch(() => undefined)` : `worker/analyze.ts:577`, `db/events.ts:97` | Revoir (silent-failure-hunter) |

## 5. Trous de tests (lukong)
Aucun test E2E (`apps/web/e2e/` vide). Non couverts : authentification (`auth-panel`, `auth-screen`, route Better
Auth), dialogue d'export, assemblage du studio (`studio-workspace`, `canvas/`, `inspector/`), 14 pages de charte.
Analyse, purge et scan du worker sautés sans base admin.

## 6. Plan d'exécution proposé (stabiliser, retirer, puis seulement ajouter)

**Lot 0 — Remettre au vert (≈ 1 jour, en parallèle)**
- matip : cause racine du 500 d'authentification (`client-ip.ts`) + test d'intégration sur une vraie `NextRequest`.
- manga : diagnostic Gemini (`AI_UNAVAILABLE`) ; rejeux enregistrés pour la démo.
- kamdem : délai et démarrage du pool `pg` (500 à froid).
- lukong : `format:check`, `startup.test.ts` indépendant d'un serveur de dev, `pnpm verify` complet avec `build`.
- Propriétaire : sort des 79 fichiers non commités (commiter après verify, ou mettre de côté).

**Lot 1 — Retirer (≈ ½ jour)**
- matip : code mort du §4 (verdicts « Retirer »).
- r7-da-i18n + marketing-strategist : textes publics vrais (plans Pro/Agence en « bientôt » sans liste, PDF par
  impression, formats alignés sur le worker, pages selon le vrai nombre, « valeurs » et « signer »).
- mia-homepage : retirer la section Livrables jusqu'à sa refonte.

**Lot 2 — Stabiliser le parcours unique (≈ 2-3 jours)**
Parcours de référence : invité → dépôt → analyse → studio → inscription et rattachement → copilote → export.
- r1-contrats-document + ngono : plan standard à 24-32 pages (décision O-A) même sans recherche ; scènes filtrées
  par univers (plus de menu hors restauration).
- r5-front-produit : `/projets` (bouton selon la session, vignette = couverture), aperçu `/start`.
- r4-front-charte : numérotation des mockups, chips du copilote, colonne mobile, logos rognés des enseignes.
- mia-homepage : thème jour entièrement clair (décision du 2026-12-02), mouvement visible en mouvement réduit.
- r6-api-securite : CSP en build de production, bruit 401/404.
- ayuk : suite E2E Playwright du parcours de référence (bureau + 360 px), branchée dans `pnpm e2e`.

**Lot 3 — Recette**
- tchinda : recette boîte noire GO/NO-GO ; design-critic sur studio et accueil ; code-reviewer et typescript-reviewer
  sur chaque diff.

## 7. Compléments (questions du propriétaire, même jour)
- **Gemini** : la clé fonctionne (appel direct `gemini-3.5-flash` → « OK » ; `gemini-embedding-2` → vecteur de 3 072).
  L'échec de la recherche ne vient donc pas de la clé. La cause exacte est perdue : `run-research.ts:236` ne garde
  que le nom de l'erreur et le worker ne journalise que `AI_UNAVAILABLE` (défaut à corriger au lot 0).
- **Accueil comparé à `inspi_front_legacy`** : hero (`18.jpg`), méthode (`7.jpg`), carrousel (`15.jpg`), mur de
  mockups (`13.jpg`) et tarifs (`14.jpg`) sont fidèles en disposition. Écarts : bande noire vide sous le mur de
  mockups, aperçu du pipeline vide en mouvement réduit, Livrables (`20.jpg`) mal transposée, sections sombres en
  thème jour, marques tierces réelles (DreamHost, GetYourGuide, Shogun) en exemples.
- **Studio comparé à `inspi studio` (SETO)** : la structure suit la décision (chat à gauche, toile au centre), pas
  l'esthétique (conteneur arrondi, verre, dégradé doux, cartes d'actions, invite centrale) ; le studio reste en
  dessous de l'accueil, déjà noté le 2026-11-30.
- **Rendu** : mockups réalistes avec le logo exact, mais sans humains (priorité du 2026-11-29 non tenue) ; polices
  tirées d'une liste figée de 8 paires ; page Tokens presque vide ; couverture au même gabarit pour toutes les marques.

## 8. Qualité du logo, couleurs et visuels sociaux (recherches du soir)
Sources : ondoua (mesure sur 10 rasters et 9 SVG réels, scripts dans `scratchpad/colors/`), mahamat (outils, licences),
manga (génération d'images). Rien installé, rien payé.

**Couleurs — mesuré.** Les valeurs extraites sont souvent exactes (ΔE 0 à 0,002 sur les logos à codes imprimés ;
SVG exacts). Les erreurs viennent surtout :
1. de l'attribution des rôles (6 cas sur 10) : accent pris sur une teinte de 1,6 %, navy jugé « chromatique » et
   ardoise « neutre » (seuil de chroma fixe 0,04), neutre clair = blanc de page au lieu de la crème de la marque
   (`packages/color-engine/src/extract/roles.ts`) ;
2. d'images de présentation au lieu du logo (4 cas) : ombres, peau, papier ;
3. du fond non retiré dès qu'un élément touche le bord (3 cas, règle des 75 % de bordure, `pixels.ts`) ;
4. des dégradés éclatés en 7 clusters (1 cas) ;
5. côté SVG : `snapClustersToPaints` non branché dans `apps/worker/src/analyze.ts`, couleurs nommées (`black`) non
   lues, un SVG à `clipPath` rendu vide (Manjaro).
Un détourage règle 2, une partie de 3 et 5 ; il ne règle ni les rôles ni les dégradés.

**Outils retenus (licence commerciale vérifiée par mahamat)** : couleurs OKLab maison (aucune dépendance) ;
VTracer (MIT, WASM) avec palette imposée, puis Paper.js (MIT) pour les booléennes et les déclinaisons, svgo pour
nettoyer ; Gemini vision pour le nom, le slogan et la police (plusieurs candidats Google Fonts avec score) ;
BiRefNet `lite` (MIT, ONNX) pour les logos sur photo, après essai comparé ; Real-ESRGAN pour les rasters < 512 px.
Écartés : RMBG-2.0 (non commercial), `@imgly/background-removal` (AGPL), Potrace (GPL), Upscayl (AGPL).
Option payante : vectorizer.ai (0,05 à 0,20 $ par image, logo envoyé à un tiers).

**Visuels sociaux par IA.** Faisable sous la règle actuelle : l'IA fait la scène sans texte ni logo avec une zone
vide, le moteur pose le logo exact, nos gabarits posent titre et slogan. Modèle principal proposé : Recraft V4.1
(≈ 0,035 $ par image, palette imposable) ; repli gratuit : FLUX sur Cloudflare (quota quotidien). Prix tirés de
sources tierces, non mesurés. Demande d'amender l'ADR-043 et un essai de 10 scènes (< 1 $) avant tout développement.

**Gelé jusqu'à la fin du lot 3** : PDF serveur, partage avec filigrane, import d'éléments de marque, plans payants,
plugin Figma, nouvelles scènes, F-04 à F-24.
