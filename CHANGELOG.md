# Changelog

Modifications notables du projet, par ticket. Format inspiré de
[Keep a Changelog](https://keepachangelog.com/fr/1.1.0/). Mis à jour par l'agent à chaque ticket ou correctif livré
(`docs/_archives/journal/PROTOCOL.md`). Les dates sont celles des commits.

## [Unreleased]

### Ajouté (2026-12-26, lot 3 « Police et icônes », en cours)
- **Police du logo** : les lettres du logo sont comparées à celles de 1 203 familles libres (ADR-053, `logo-kit/src/letters`, `apps/worker/src/typefaces.ts`). Quand l'application sert cette police (14 familles aujourd'hui), les titres de la charte la prennent.
- **Atelier** : la police choisie dans l'inspecteur s'applique enfin aux pages ; elles gardaient celles du couple d'origine.

### Corrigé (2026-12-26, lot 2 « Charte juste », `docs/team/PLAN-2026-12-26.md`)
- **Logo** : un logo déposé en image est redessiné entre les pixels au lieu d'être calqué sur eux : droites, angles, cercles et arcs, dégradés droits, superpositions et couleurs hors palette (ADR-052). Ses marges ne comptent plus dans ses proportions ni dans sa zone de protection.
- **Couleurs** : aucune couleur du logo n'est perdue (ADR-050) et aucune couleur de bord flou n'entre dans la palette. Au-delà de quatre à huit couleurs secondaires selon le format, leurs valeurs passent sur plusieurs lignes au lieu de se chevaucher.
- **Versions une couleur** : vrai vectoriel, sans masque ; les superpositions restent lisibles.
- **Charte** : 32 pages (ADR-049), chacune avec son propre dessin ; ton de voix, photographie, motif, icône d'application et combinaisons de couleurs mesurées.
- **PDF** : plus de traits parasites ni d'export qui plante ; charte People Power de 30,8 à 17 Mo.
- **Exemple People Power** : logo refait depuis le fichier d'origine, neuf couleurs.

### Supprimé (2026-12-26)
- `@neplex/vectorizer` et le port `Vectorizer`, messages `charter.fr.json` et `charter.en.json`, `charter-words.tsx`.

### Corrigé (2026-12-23, lot 1 « Remettre debout », `docs/_archives/plans/PLAN-2026-12-23.md`)
- **Application** : toutes les pages répondaient 500 et le build échouait (`name-from-file.ts` contenait deux versions du fichier).
- **Comptes** : inscription, connexion et déconnexion répondaient 500, car l'adresse du client était posée en recopiant la requête.
- **Base** : une connexion lente due à une boucle bloquée est retentée une fois au lieu d'échouer.
- **IA** : 90 s par génération au lieu de 30, une seule relance après dépassement, cause réelle gardée dans l'avertissement (clé masquée).
- **Studio** : le sommaire ne s'ouvre plus hors de l'écran ; le suivi de lecture ne confond plus une page et une mise en situation.

### Supprimé (2026-12-23)
- Prototype `prototypes/studio`, composants d'interface sans usage, variables d'environnement jamais lues, copies de travail d'agents. Anciens plans archivés dans `docs/_archives/plans/`.

### Corrigé (2026-11-22, mockups par univers de marque, `docs/research/2026-11-22-scene-universes.md`)
- **Mockups** : les pages mockups prennent les scènes de l'univers de la marque (16 univers lus du secteur et du brief), plus jamais celles de la section seule ; une marque de voyage ne reçoit plus de menu de restaurant. Champs `universes` et `affinity` dans `scene.json` (27 scènes taguées), finition par humeur (luxe : dorure ou gaufrage, ludique : impression, textile : broderie), aucune scène répétée d'une page à l'autre, repli neutre signalé si aucun univers n'est détecté.

### Corrigé (2026-11-20, analyse Team Kuro, `docs/team/audit/2026-11-20-analyse-equipe-kuro.md`)
- **Sécurité** : Next 16.4.3 → 16.4.6 (7 avis modérés) ; inscription : limiteur protégé (503 journalisé), IP non résoluble refusée en production, panne Cloudflare distinguée d'un bot, secret factice refusé en production ; EPS/PostScript refusés tant que `VECTOR_EPS_ENABLED` n'est pas activé.
- **Fiabilité** : délai d'expiration par file (analyse et scan 1 200 s) et heartbeat ; verrou `analysis_runs.heartbeat_at` (migration 0003) contre la double exécution ; effacement de compte en 503 `ERASE_FAILED` rejouable ; erreurs de rendu des mockups journalisées (`studio/soft-failure.ts`) ; test des inspirations stabilisé.
- **Outillage** : `@playwright/test` dans apps/web (ADR-037) ; mouvement réduit respecté sur l'accueil (`ui/reduced-motion.ts`).
- **Dépôt** : fichiers de reprise périmés, `journal/` et `sortie tikets/` archivés dans `docs/_archives/` ; 1,4 Go de caches `.turbo` et 39 branches locales fusionnées supprimés.
- **Décisions** : ADR-038 à 044 (charte de 24 pages + secteur, échelle de mouvement, export invité, tokens gratuits, `/fr` `/en` reporté, scènes vectorielles, toile virtualisée).

### Modifié
- **Applications construites** (2026-11-12, ADR-036, U-01 et U-02) : contrat des gabarits (`CollateralKind`, grille en modules, `compositionFor`, `CollateralLayout`) et moteur pur `layoutCollateral` dans `@app/document` (affiche en 5 compositions, recto et verso de carte ; accroche sourcée, planchers en points, logo à sa taille minimale ou symbole, zone de protection, contraste mesuré) ; champs facultatifs `brand.tagline` et `brand.contact` éditables ; `schemaVersion` 2 avec migration 1 → 2.
- **Charte, contenu** (2026-11-12, ADR-035) : 14 pages denses rendues par leur section (vrai sommaire et mode d'emploi, polices de repli, hiérarchie en pt et px avec interlignage, approche et interdits, langage visuel tiré du logo, scènes propres à chaque support) ; tailles minimales par version, origine de la zone de protection et parts de couleur mesurées sur le logo ; Pantone renvoyé à l'imprimeur.
- **Mockups sur objets courbes** (2026-11-11, ADR-034) : surfaces de révolution calculées (deux ellipses de trois points, perspective lue sur la photo) et grille de Bézier, carte UV tracée sur GPU au format des cartes cuites ; `mug-white` devient un vrai cylindre (logo serré vers les bords, coupé derrière la silhouette, multiplié dans la céramique) ; `bake.py` refuse les préréglages de déformation et les grilles divisées et suit l'ordre de Photoshop.
- **Accueil** (2026-11-11) : mur de logos de marques tierces retiré ; marques d'exemple signalées « sans affiliation », plus jamais « fictives ».
- **Studio** (2026-11-11) : mockups modifiables (version du logo, finition, couleur par objet, annuler et rétablir, export PNG et ZIP), refonte des pages couverture, logo et zone d'exclusion, variantes des logos d'exemple ; trois défauts de revue corrigés (sélection d'un objet au clic, export de la scène dirigée, Ctrl+Z dans un champ).
- **ai / worker** (2026-11-11) : titres du plan dans la langue du projet ; chemins de la recherche lus depuis la racine du dépôt.
- **Studio** (2026-11-11) : navigation entre les pages d'une charte dans la barre du canvas (précédent, suivant, « 07 / 25 », sommaire avec saut vers une page ou vers les mises en situation).

- **Docs** (2026-11-11) : essai de `vectorcraft-cli` 0.23.0 (`.ai`, PDF, EPS, SVG avec texte vers SVG) consigné dans `docs/proposals/P-004_ESSAI_VECTORCRAFT.md` ; rien n'est branché, ADR à décider.

- **Logos .ai, EPS, PDF et SVG avec texte** (2026-11-11, ADR-033) : lus par `vectorcraft-cli` dans le worker (processus isolé, sortie nettoyée comme un dépôt, logo recadré sur son dessin) ; refus `ASSET_FONT_MISSING` quand une police manque au serveur ; brief PDF lu par le même programme (`unpdf` abandonné) ; dans le navigateur, `.ai`, `.eps`, `.pdf` acceptés et option « Garder en vectoriel » pour un SVG avec texte. Sans `VECTORCRAFT_CLI`, comportement inchangé.

### Corrigé
- **Studio, navigation** (2026-11-11, QA au navigateur) : le compteur ne passe plus sur deux lignes ; un saut fait défiler la seule toile, plus la page entière ; l'entrée du sommaire porte le titre de la section (« En situation »).
- **Studio, mockups** (2026-11-11) : l'inspecteur suit les objets mesurés par la scène (plus de liste en retard) ; un objet garde son numéro quand le masque d'un objet précédent ne se charge pas.
- **Dépôt** (2026-11-11) : l'analyse échouait pour tout logo (`RASTER_FAILED`), les liens de `node_modules` passant par une copie de travail d'agent ; copies de travail supprimées, liens refaits. `pnpm verify` de nouveau vert : `robots.ts` et `sitemap.ts` rendus à la requête (plus de lecture d'`APP_URL` au build), balise bornée par `[^<>]` dans `sanitizeManifestText`, 19 fichiers reformatés. Analyse et détail : `docs/team/audit/2026-11-11-analyse-et-nettoyage.md`.

### Ajouté
- **Studio, inspirations** (2026-11-11) : bouton « Chercher des inspirations » sous les mises en situation ; canaux publics Are.na choisis d’après le secteur et l’archétype de la marque (mises en situation, pages d’usage du logo), vignettes servies par la source avec auteur et lien d’origine, jamais stockées ni exportées ; limite de 10 recherches par minute et par personne, une heure de cache. Pinterest et Freepik écartés (conditions d’usage, coût).
- **Équipe et méthode** (2026-11-09) : agents persistants `design-director`, `seo-specialist`, `marketing-strategist`, `uiux-lead` (`.claude/agents/`) ; `docs/team/WORK-RULES.md` (jamais sans skills ni agents, concertation par rôle), `RESUME.md` (reprise après arrêt), `NIGHT-PLAN.md`.
- **Accueil** (2026-11-09) : briefs `docs/team/landing/01-04` (direction artistique, copy FR/EN, SEO, UI/UX) ; base du portage = `prototypes/studio`.
- **SEO** (2026-11-09) : `lib/seo.ts`, `sitemap.ts`, `robots.ts` (+ tests).
- **ai / tools** (2026-11-09) : classement des références par secteurs voisins, couverture de palette et `purpose` ; `pnpm refs:on-demand` (téléchargement à la demande, images brutes supprimées après usage) et `pnpm refs:stats` ; correctif d'`analyze.py` (clés `sector` et `file`).
- **worker** (2026-11-09) : avertissement `RESEARCH_SECTOR_NOT_INDEXED` testé.
- **apps/web** (2026-11-09) : `DELETE /api/v1/account` (AC-13.3), pages tarifs, connexion, inscription, projets, quota de 3 projets.

### Retiré
- **prototypes/showcase-flow** (2026-11-09) : supprimé (copie sur la branche `comp/prototype-snapshot`). Caches `.turbo`, `.cache/psd-mockups`, copies `.github/{skills,hooks,agents}` d'impeccable.

### Ajouté
- **T-019 partie 2a** (2026-10-23) : `POST /projects/:id/analyze` (idempotent par `Idempotency-Key`, limites §7),
  table `analysis_runs`, job `project.analyze` : palette (étape 1) et variantes noire et blanche (étape 2),
  événements `analysis.step`, reprise après la dernière étape faite, lettre morte.

### Corrigé
- **svg-engine** (2026-10-23) : resvg 2.6.2 tuait le processus de rendu sur les SVG issus de PDF (groupe découpé
  hors du canevas) : 6 chartes sur 8 en `RASTER_FAILED` ; rendu sur canevas élargi puis découpé, pixels identiques.
- **logo-kit** (2026-10-23) : la variante blanche d'un logo extrait avec son fond de présentation devenait un pavé
  (Instacart) : `withoutBackdrop` retire la page et le panneau clairs qui couvrent tout le canevas.
- **tests** (2026-10-23) : délais portés à 30 s là où l'on rastérise (un processus isolé par rendu, SEC-15).
- **color-engine** (2026-10-18) : un logo transparent dont le dessin touche les bords perdait sa couleur, prise
  pour un fond (`EMPTY_IMAGE` pour 45 % des logos plats de l'échantillon) : pourtour jugé en entier (décision D) ;
  fond JPEG toléré (ΔE_OK 0,03) et halo de compression retiré (décision A) ; centre recalculé après fusion
  (décision C) ; fond vif retiré proposé comme couleur de marque, `brandClusters` (décision B). Logos plats
  parfaits : PNG transparent 56 → 98 %, JPEG sur blanc 20 → 67 %, planche de présentation 13 → 65 %.
- **logo-kit** (2026-10-18) : variante monochrome vide quand une forme claire est posée sous les formes sombres
  (pastille, fond d'icône) : une surface claire ne perce plus que ce qui est peint avant elle.
- **web** (2026-10-18) : le test de limite d'upload échouait chaque jour après 12 h UTC (horloge fixée à midi alors
  que les tests précédents comptaient à l'heure réelle) ; table `rate_limit` vidée avant le test. Rejet de connexion
  non traité dans le test « mauvais mot de passe » supprimé.
- **document** (2026-10-18) : délai des tests de propriétés porté à 20 s (0,6 s seuls, > 5 s sous `pnpm verify`).
- **svg-engine** (2026-10-18) : `viewBox` imbriqué (`symbol`, `pattern`, `marker`) validé comme celui de la racine
  (valeur libre conservée auparavant, trouvée par un test de propriété).
- **web** (2026-10-18) : délai du test de démarrage élargi (instable sous `pnpm verify` parallèle).

### Ajouté
- **Banc d'essai du corpus privé** (2026-10-18) : `tools/corpus/bench.mjs` (échantillon stratifié de la
  bibliothèque, même logo en PNG transparent, PNG et JPEG sur blanc, planche de présentation ; logos des chartes
  contre leur vérité terrain ; images réelles). Rapports écrits dans le dépôt privé uniquement.
- **Corpus de 20 logos (`05_ENGINES.md` §6)** (2026-10-18) : 14 SVG créés pour le projet (simples, dégradés,
  masque et filtre, traits fins) et 6 rasters qui en sont tirés (`tools/corpus/render.mjs`), palettes écrites à la
  main et fidélité de référence (`manifest.json`) ; test `logo-kit` (composition, acceptation, palette extraite,
  variantes) ; 36 tests, 2 sabotages détectés. Dossier local `corpus-reel/` (ignoré par Git) pour des logos réels.
- **Lettres mortes de `asset.scan`** (2026-10-18) : après 3 tentatives en échec, le job passe dans
  `asset.scan.failed` et le worker rejette l'asset encore en quarantaine avec `ASSET_SCAN_TIMEOUT` (jamais un asset
  déjà jugé) ; 2 tests, 2 sabotages détectés.
- **Purge horaire (AC-01.2, `03_DATA_MODEL.md` §6)** (2026-10-18) : job `maintenance.purge` du worker (cron UTC) :
  expiration des projets invités à 24 h, suppression des fichiers R2 puis des lignes des projets supprimés, des
  sessions invitées expirées sans référence ; 2 tests.
- **SEC-24 — Limites de débit** (2026-10-18) : limiteur à fenêtre fixe sur `rate_limit` (clés hachées), appliqué à
  la déclaration d'upload (15/min par identité, 30/min par IP) et à la création de session invitée (5/h par IP) ;
  6 tests.
- **T-018 — Upload et scan d'assets** (2026-10-18) : worker `asset.scan` (assainissement, normalisation raster,
  copie `logo_sanitized`, rejet par code stable) ; port `ObjectStorage` et adaptateur R2 (`packages/storage`,
  URL présignées de 5 min, taille signée), file pg-boss (`@app/db/queue`), routes `assets/uploads`, `complete`,
  `assets/:id`, `assets/:id/content` (302 présigné, originaux jamais servis) ; 18 tests.
- **SEC-05 — Limite par compte** (2026-10-18) : 5 échecs de connexion en 15 min verrouillent le compte ; 3 tests.
- **T-017 — Sessions invitées** (2026-10-18) : cookie signé HMAC, jeton haché en base, Turnstile, rattachement au
  compte, expiration à 24 h ; 9 tests.
- **T-016 (en cours)** (2026-10-18) : service transactionnel du document (commandes, annuler, rétablir,
  annulation ciblée), Better Auth configuré, routes `/api/v1/projects/:id/{commands,undo,redo,revisions/:seq/undo}`
  derrière `can()`, table des routes et tests d'accès générés.
- **T-014 — Base de données** (2026-10-18) : schéma Drizzle complet (tables métier et Better Auth), migration
  commitée, `uuidV7` pur, tests d'intégration sur base jetable ; PostgreSQL dans la CI.
- **T-013 — Spike authentification** (2026-10-18) : Better Auth 1.7.7 confirmé ; Argon2id natif de Node 24
  (`apps/web/src/lib/password.ts`, sans dépendance) ; réglages SEC-01 à SEC-06 consignés.
- **T-015 (partie 1) — Autorisation centrale** (2026-10-18) : `can()` (matrice ADR-025, refus par défaut, e-mail
  vérifié) et `authorize()` (401 / 404 / 403) ; 13 tests.
- **T-012 — Règles du logo** (2026-10-18) : favicon (80 %, fond arrondi, avertissement d'allongement), zone
  d'exclusion et son schéma, 4 panneaux Do & Don't (teinte hors palette ADR-021, fond < 3:1) ; 14 tests.
- **T-009 — Variantes monochromes** (2026-10-18) : chemin structurel avec évidements réels (masque de découpe),
  dégradés remplacés, repli raster signalé ; IoU et score de fidélité via le `Rasterizer` injecté ; 10 tests.
- **T-008 — Rasterisation isolée** (2026-10-18) : port `Rasterizer`, enfant resvg confiné (permissions Node,
  512 Mo, 5 s), `ensureViewBox`, `normalizeRaster` (sharp), `detectType`, `downscaleNearest` ; 22 tests.
- **T-007 — Assainisseur SVG** (2026-10-18) : liste blanche, arbre reconstruit, 30 cas d'attaque, corpus légitime,
  propriétés ; 1 431 logos réels acceptés sur 1 432 ; 76 tests.
- **T-006 — Échelles et contrastes** (2026-10-18) : `buildScale` (11 pas, §2.8), `buildContrastMatrix` et
  `bestTextFor` (§2.9) ; golden `scales` reproduit ; 14 tests.
- **T-005 — Extraction de palette** (2026-10-18) : extraction déterministe §2.4 (fond uni, bords anti-aliasés, fusion
  gloutonne, réduction), rôles exclusifs §2.5, couleurs dérivées §2.6, `mapToGamut` §2.7 ; 21 tests dont golden.
- **Bibliothèque de logos** (2026-10-18) : `pnpm logos:fetch` (cache local ignoré, marques non redistribuées).
- **Outillage multi-agents** (`chore/agent-relay-tooling`, 2026-10-18) : protocole de relais
  (`docs/_archives/journal/PROTOCOL.md`, `docs/_archives/HANDOFF.md`, journaux de session, `docs/team/OWNER_DECISIONS.md`), ce changelog,
  configuration Gemini (`.gemini/settings.json` : contexte `AGENTS.md`, MCP ; commandes `/reprendre` et `/relais`),
  rapport historique `docs/_archives/sortie-tickets/T-001.md`. En attente d'installation par le propriétaire : skills et agents ECC
  et `logo-design`, MCP Context7, GitHub et Cloudflare Docs, hooks de relais.
- **T-004 — Moteur couleur** (`96d68ef`, 2026-10-18) : conversions sRGB, contraste et niveaux WCAG, affichage
  tronqué, OKLab/OKLCH (teinte `null` pour les gris), CIELAB D65, ΔE_OK, CIEDE2000 ; 15 tests golden et de propriétés.
- **T-003 — Document de marque** (`a2ddb84`, 2026-10-18) : schéma `BrandDocument`, 11 commandes pures réversibles
  avec précondition `expect` et `EXPECTATION_FAILED` (ADR-018), identifiant de page fourni par l'appelant
  (ADR-019), valeurs de marque `{ label, description }` (ADR-020), `migrate` ; 48 tests.
- **T-002 — Application web** (`fff8bfc`, 2026-10-18) : configuration validée par Zod (refus de démarrer, noms sans
  valeurs), `ProblemDetails` RFC 9457, logger pino masqué, `/api/health` (200 / 503), proxy Next.js 16 avec CSP à
  nonce par requête (ADR-024), PostgreSQL local ; 14 tests.
- **Outillage et spécification v4.1** (PR #1, `5d95f32`, 2026-10-17) : package `@app/kernel` (`Result`, ADR-017),
  règles de pureté et graphe de dépendances vérifiés, ADR-016 à ADR-026, tickets v4.1, agents de revue, skills ECC,
  hooks d'agent, `CLAUDE.md`, `GEMINI.md`.

### Modifié
- T-002 à T-004 refaits sur la v4.1 (2026-10-18). Les versions v4.0 du 2026-10-12/13 restent sous les tags
  `backup/pre-v4.1/*`.

### Corrigé
- **CI rouge depuis le 2026-10-17** : sur une machine propre, le lint typé s'exécutait avant tout build (1 208
  erreurs) ; `verify` lance désormais le typecheck (qui construit les dépendances) avant le lint. Le rapport SARIF
  de Gitleaks est exclu de prettier. La CI vérifie chaque branche poussée et publie ses erreurs en annotations.
- **Analyse SVG** : arrêt à la première limite franchie (cas 22 : de ≈ 5 s à 0,2 s) ; pixels RGBA en alpha droit.
- 9 défauts de la revue du 2026-10-18 (`fix/code-review-2026-10-18`) : pool PostgreSQL sans écouteur d'erreur,
  masquage des logs, `RestoreMockup` accepté de l'extérieur (`applyInverse` séparé), positions de page
  incohérentes, hex non validé, troncature de `formatRatio`, NFC, identifiants vides, panne de base non journalisée.
- Fins de ligne LF imposées (`.gitattributes`) ; `next-env.d.ts` (généré) n'est plus suivi.

## [T-001] — Squelette du monorepo et CI — 2026-10-07

### Ajouté
- Monorepo pnpm + Turborepo, TypeScript strict, ESLint 9 `strictTypeChecked`, Prettier, dependency-cruiser,
  CI GitHub (Gitleaks puis `pnpm verify`), contrat `HexColor` et ses 6 tests.

### Vérifié
- Corrections C1–C9 et 10 sabotages d'architecture le 2026-10-08 (rapport `docs/_archives/sortie-tickets/T-001.md`, état v4.0).
  Le statut « vérifié » au sens de `docs/PROGRESS_TRACKER.md` attend le verdict du chef de projet.
