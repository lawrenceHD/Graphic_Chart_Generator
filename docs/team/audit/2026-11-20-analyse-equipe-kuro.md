# Analyse complète de Charta par Team Kuro (2026-11-20)

Branche `comp/j3-studio` (HEAD `e08f861`, identique à `origin`). Concertation en lecture seule, 10 agents : Ngono (produit + doc), Njoya (architecture), Kouam (front), Neba (DA), Kamdem (backend/BDD), Manga (IA/données), Hayatou (sécurité), Lukong (QA), Endeley (DevOps/release), Matip (dette). Aucun navigateur disponible : **aucun rendu n'a été vu ni mesuré** (360/390 px, contraste, WebGL, Core Web Vitals).

## 1. Verdict en une phrase

Le cœur technique est sérieux (moteurs purs, autorisation, assainissement SVG, CI épinglée, 1 534 tests), mais **le produit n'est prouvé ni par un navigateur, ni par un utilisateur, ni par une éval IA**, le corpus de références est vide pour 11 secteurs sur 19, il n'existe aucun chemin de déploiement, et la documentation se contredit.

## 2. Preuve exécutée (Lukong)

`pnpm verify` du 2026-11-20 : **ROUGE**.
- Format, typecheck (22/22), lint : verts.
- Tests : 1 534 (1 531 verts, **1 rouge**, 2 ignorés). Rouge : `apps/web/src/studio/workspace/inspirations-panel.test.tsx:27`, délai de 5 s dépassé (test lent sous charge, hors diff en cours).
- `build` et `deps:check` **non exécutés** (arrêt sur l'échec).
- Les 4 tests fragiles de RESUME (`startup`, `start-form`, worker `research`, `analyze`) sont verts cette fois.

`pnpm audit --prod` (Hayatou) : 8 avis modérés, dont 7 sur Next 16.4.0 à 16.4.4.

## 3. Ce qui est fait (solide)

| Domaine | Preuve |
|---|---|
| Pureté des packages et hiérarchie | `eslint.config.mjs:29-118`, `.dependency-cruiser.cjs:17-79` ; grep sans violation |
| Discipline TS | 0 `eslint-disable`, 0 `@ts-ignore`, 0 TODO, 0 catch vide non justifié (Matip) |
| Autorisation | `guardProject`/`guardAsset` sur toutes les routes projet (`server/route-guard.ts:44-76`) ; 404 identique pour absent et étranger |
| Upload et SVG | assainisseur par liste blanche ; vectorcraft sans shell, SHA-256, safe-mode, 30 s, 5 Mo (ADR-033) |
| SSRF | Pexels, Unsplash, Are.na : hôtes fixes, `redirect:'error'` |
| En-têtes | CSP à nonce + `strict-dynamic`, HSTS, URL pré-signées `nosniff` |
| Secrets | `gemini key.txt` et `.env*` jamais commités ; aucune clé dans l'historique |
| File de jobs | pg-boss, `singletonKey`, 3 reprises, lettres mortes, Zod sur chaque charge |
| IA | `runResearch` avec score pondéré + MMR, rejeu par empreinte, plafonds par exécution, repli typé, Zod + reprise, anti-injection testée |
| CI | actions épinglées par SHA, Postgres par digest, gitleaks, verify sur vrai Postgres |
| Front | thèmes sans flash, parité des clés FR/EN testée, menu mobile `<dialog>`, onglets studio mobiles, WebGL différé |
| Produit | parcours logo vers charte, 14 pages denses (ADR-035), mockups dont mug cylindrique (ADR-034), univers de marque U-01/U-02 (ADR-036), tarifs, 36 ADR |

## 4. Ce qui reste

- U-04 à U-06 (affiche), polices ouvertes au catalogue Google Fonts (8 paires seulement contre 1 203 familles classées).
- Indexation de 1 027 images de référence (492 indexées sur 1 519).
- Copilote : panneau côté interface, aucune route serveur.
- Lien de partage (US-14), paiement (O-5).
- Dockerfiles, compose de production, déploiement, runbook, sauvegardes testées.
- Dette sécurité de la vague F (6 points sur 8 encore ouverts).
- 7 essais utilisateurs de `P-003`.
- Image OG, retours de jules et kofi sur l'accueil, diff en cours (reduced-motion) non commité.

## 5. Critiques, classées par gravité

### Critiques
1. **Aucun E2E navigateur** (Lukong). Ni `playwright.config`, ni spec dans `apps/`. Le parcours logo, charte, export, la promesse même du produit, n'est prouvé que par des scripts manuels perdus au redémarrage.
2. **Corpus de références vide pour 11 secteurs sur 19** (Manga) : finance, tech, santé, hôtellerie, médias, ONG, immobilier, commerce, sport, transport, enfance à 0 ; mode 4, restaurant 3. Un logo tech reçoit des références de café ou de beauté. La règle des 25 % (ADR-028) repose sur 3 à 8 images : une seule image fait basculer le plan.
3. **Aucun jeu d'éval IA** (Manga). `docs/07_AI_COPILOT.md:118-131` promet 40 marques et des seuils ; `packages/ai/eval/` n'existe pas.
4. **Aucune preuve visuelle ni utilisateur** (Neba, Kouam, Ngono). Aucune capture de Charta de moins de 10 jours ; « niveau agence » et « gain de temps designers » jamais mesurés.

### Élevées
5. **Promesse de pages incohérente** (Ngono, Neba) : PRD 12, code 14 (`STANDARD_PAGE_COUNT`), RESUME 16 à 18, navigation « 07 / 25 », audit 25. Un jury le relèvera.
6. **Cinq fichiers de reprise qui se contredisent** (Ngono) : `HANDOFF.md`, `POINT-DE-REPRISE.md`, `docs/team/RESUME.md`, `STATE.md`, `QUEUE.md`/`NIGHT-PLAN.md`. `PROGRESS_TRACKER.md` date du 2026-10-29 (574 tests). Le journal des ADR liste des décisions ouvertes déjà tranchées, et ADR-029, 031, 032 n'existent pas (Njoya).
7. **Aucun chemin de déploiement** (Endeley) : pas de Dockerfile, de compose de production, de runbook ni de sauvegarde. `main` a 243 commits de retard (2026-10-29).
8. **Worker en double** (Kamdem) : `packages/db/src/queue.ts:11`, `expireInSeconds: 300` pour toutes les files. Une analyse de plus de 5 min est relancée pendant qu'elle tourne encore, sans verrou (`analyze.ts:536`).
9. **vectorcraft lit du PostScript hostile en code natif sans conteneur** (Hayatou) : même utilisateur et même réseau que le worker, qui détient les identifiants base et R2.
10. **Next 16.4.0 à 16.4.4** : 7 avis modérés, dont une injection de réponse entre clients en auto-hébergement.
11. **Effacement RGPD non rejouable** (Kamdem, Hayatou) : `account-routes.ts:59` supprime d'abord les fichiers, puis appelle `eraseAccountRows` sans try/catch ; un fichier téléversé pendant l'effacement reste orphelin.
12. **Front sans `error.tsx`, `loading.tsx` ni `not-found.tsx`** (Kouam). Cibles tactiles de 28 à 32 px dans le studio (`inspector.tsx:617`, `copilot-panel.tsx:125,472`).

### Moyennes
13. Seau d'inscription `sign-up:unknown` partagé : 10 requêtes ferment l'inscription pour tous derrière un proxy mal réglé (`signup-guard.ts:51`).
14. Le limiteur d'inscription n'a pas de try/catch, et une panne Cloudflare répond comme pour un bot (`signup-guard.ts:50`, `turnstile.ts:28`).
15. Plafond IA seulement par exécution : rien par jour ni par utilisateur, et l'interface ne signale pas qu'une charte vient du plan par défaut.
16. Erreurs de rendu avalées par `.catch(() => undefined)` : `mockup-stage.tsx:194,254,290,298`, `artwork.ts:106`, `sheet.tsx:240`.
17. `getProject` renvoie le corps du document sans `migrate()` (`server/project-service.ts:153-160`), contre ADR-036 §4.
18. Fichiers trop gros, qui sont aussi les zones de conflit entre agents :
    - `inspector.tsx` (722 lignes)
    - `analyze.ts` (577)
    - `use-studio.ts` (556)
    - `copilot-panel.tsx` (519)
    - `page-canvas.tsx` (515)
19. Seulement 4 index en base, aucun sur `project_id`, et des migrations sans retour arrière.
20. Golden limité à color-engine ; ni couverture mesurée ni test de charge.
21. Images de l'accueil sans `loading`, `width` ni `height` : risque de CLS.
22. 10 pages du studio sans alternative pour lecteur d'écran.
23. Huit paires de polices : chartes trop proches pour des marques voisines. De plus, une demande de « police moderne » renvoie Cormorant.

### Basses
24. Le dépôt contient 201 Mo de `prototypes/`, plus `journal/`, `sortie tikets/`, `HANDOFF.md` et `GEMINI.md`. Le fichier `gemini key.txt` est à la racine, et une copie se trouve aussi dans `corpus-reel/` : il n'est pas commité, mais il doit sortir du dossier.
25. Une quarantaine de branches mortes, et aucun tag de version.
26. `.gemini/settings.json` exécute un script du dépôt à chaque commande, ce qui fait une chaîne d'approvisionnement ouverte aux contributeurs d'un dépôt public.

## 6. Désaccords et arbitrage

- **Branche poussée ou pas** : Ngono lit « non poussée » dans les documents ; Endeley l'a vérifié avec `git ls-remote`, et `origin/comp/j3-studio` vaut `e08f861`. **Elle est poussée** : c'est la documentation qui est fausse.
- **Refactors (découpe du studio et du worker)** : Njoya et Matip les veulent, Njoya les repousse si un gel de compétition s'applique. **Arbitrage** : P2, après la sécurité, la preuve E2E et le corpus.
- **Priorité du déploiement** : Endeley la classe P0 sauf si la compétition se joue en démo locale. C'est au propriétaire de trancher (§8).

## 7. Plan d'action concret

Les lots indiqués comme parallèles ne partagent aucun fichier. Chaque ligne suit le TDD, `pnpm verify` et la revue.

### Vague 0 (une demi-journée) : remettre au vert et assainir
| # | Agent | Action | Fichiers | Taille |
|---|---|---|---|---|
| 0.1 | lukong | Stabiliser le test inspirations (trouver la cause, ne pas relever le délai) ; verify complet avec build et deps:check | `studio/workspace/inspirations-panel.test.tsx` | S |
| 0.2 | kouam | Commiter le diff reduced-motion après le verify | `landing/home/*`, `ui/fx.tsx`, `ui/reduced-motion.*` | S |
| 0.3 | hayatou | Passer à Next ≥ 16.4.5 (pnpm), viser 0 avis modéré en production | `package.json`, lockfile via pnpm | S |
| 0.4 | (propriétaire) | Sortir `gemini key.txt` du dossier projet ; rotation de la clé si elle a circulé | — | S |

### Vague 1 (P0, en parallèle) : fiabilité et sécurité
| # | Agent | Action | Fichiers | Taille |
|---|---|---|---|---|
| 1.1 | kamdem | Délai d'expiration par file (analyse 900 à 1 200 s) et heartbeat ; verrou `heartbeat_at` sur l'analyse | `db/src/queue.ts`, `worker/src/analyze.ts`, migration 0003 | M |
| 1.2 | kamdem | Effacement : try/catch avec 503, suppression idempotente, marque « en effacement », purge des fichiers orphelins | `server/account-routes.ts`, `account-service.ts` | M |
| 1.3 | hayatou | Inscription : seau par IP obligatoire en production, try/catch du limiteur, codes distincts pour une panne Cloudflare, journaux | `server/signup-guard.ts`, `turnstile.ts` | S |
| 1.4 | hayatou + endeley | Isoler vectorcraft dans un conteneur sans réseau, non-root et en lecture seule ; à défaut, désactiver EPS | `worker/src/vector-converter.ts`, Dockerfile du worker | M |
| 1.5 | matip | Remplacer les `.catch` muets par des journaux ou une erreur remontée | `mockup-stage.tsx`, `artwork.ts`, `sheet.tsx` | S |

### Vague 2 (P0, en parallèle) : prouver le produit
| # | Agent | Action | Fichiers | Taille |
|---|---|---|---|---|
| 2.1 | ayuk (lukong) | E2E Playwright du parcours logo, « Charte prête », export ; job dans la CI (dépendance via ADR) | `apps/web/e2e/journey.spec.ts`, `playwright.config.ts`, `ci.yml` | L |
| 2.2 | ayuk | Accueil à 360, 390 px et sur bureau, avec et sans reduced-motion, axe | `apps/web/e2e/landing.spec.ts` | M |
| 2.3 | neba + kouam | Captures de référence : accueil jour et nuit, 6 pages de charte ; verdict de DA signé | `docs/team/audit/captures/` | S |
| 2.4 | manga | Jeu d'éval IA : 20 marques enregistrées, rejouées en CI, et 10 cas d'injection | `packages/ai/eval/`, `safety/untrusted.test.ts` | M |
| 2.5 | manga | Indexer les 1 027 images, avec 0 secteur vide et au moins 40 par secteur ; au moins 8 références avant d'appliquer la règle des 25 % | `tools/references/`, `direction.ts` | L |

### Vague 3 (P0/P1) : vérité documentaire et décisions
| # | Agent | Action | Fichiers | Taille |
|---|---|---|---|---|
| 3.1 | ngono + nchare | Garder un seul point d'entrée, `RESUME.md` ; archiver `HANDOFF.md`, `POINT-DE-REPRISE.md` et `STATE.md` ; refaire `PROGRESS_TRACKER.md` avec preuves | `docs/team/*`, `docs/PROGRESS_TRACKER.md`, `CLAUDE.md` §6 | S |
| 3.2 | ngono | PRD v5 : nombre de pages unique, tiré de `STANDARD_PAGE_COUNT` ; critères Given/When/Then pour ADR-033 à 036 ; non-objectifs à jour ; table de traçabilité critère vers test | `docs/01_PRODUCT_MVP.md`, `docs/TRACEABILITY.md` | M |
| 3.3 | njoya | ADR-037 (`/fr` et `/en` pour les pages publiques), ADR-038 (pas d'export pour l'invité, texte de l'accueil corrigé), ADR-039 (tokens gratuits) ; nettoyage du journal (O-1 à O-10, ADR-029, 031 et 032 « non attribués ») | `docs/14_ADR_LOG.md` | S |
| 3.4 | ngono + marketing | Aligner `/tarifs` sur le code : 3840×2160 vérifié, « illimité » remplacé par un usage équitable chiffré | `server/plans.ts`, page tarifs | S |

### Vague 4 (P1) : produit et UX
| # | Agent | Action | Fichiers | Taille |
|---|---|---|---|---|
| 4.1 | kouam | Ajouter `error.tsx`, `loading.tsx` et `not-found.tsx` (FR/EN) | `app/studio`, `app/projets`, `app/start`, `app/` | M |
| 4.2 | kouam | Cibles tactiles d'au moins 44 px, images `lazy` avec dimensions, `role="img"` et libellé sur les pages | `inspector.tsx`, `copilot-panel.tsx`, `landing/home/*`, `studio/pages/*` | M |
| 4.3 | neba + r4 | Une composition par archétype (PAGE-ARCHETYPES), séparateurs en aplat, échelle typographique contrastée | `studio/pages/*` | L |
| 4.4 | manga + njoya | Polices ouvertes au catalogue Google Fonts (ADR) | `contracts/document-types.ts`, `brand/pairings.ts` | L |
| 4.5 | manga | Plafond IA par jour et par projet ; signaler « plan par défaut » dans l'interface | `ai/safety/budget.ts`, worker, studio | M |
| 4.6 | njoya | Faire passer `getProject` par `migrate()` | `server/project-service.ts` | S |

### Vague 5 (P1/P2) : déploiement et exploitation
| # | Agent | Action | Taille |
|---|---|---|---|
| 5.1 | endeley | Dockerfiles web et worker (épinglés, non-root, vectorcraft Linux avec somme de contrôle), compose de production avec Caddy et conteneur de migrations, `deploy.sh` avec retour arrière | L |
| 5.2 | endeley | Runbook, sauvegarde `pg_dump` chiffrée, test de restauration en CI | M |
| 5.3 | endeley | CI : build d'image, `pnpm audit`, Dependabot ; arrêt du worker au démarrage si `RESEARCH_CORPUS_DIR` est relatif ou si un second worker tourne | S |
| 5.4 | kamdem | Index sur `project_id` (`CONCURRENTLY`), avec `EXPLAIN` sur 10 000 projets ; sonde `/api/health/worker` | M |
| 5.5 | ndumbe | Stratégie `main` (fusion après CI verte), tag `v0.1.0`, nettoyage des branches mortes après archivage | S |

### Vague 6 (P2) : dette
- Découper `use-studio.ts`, `inspector.tsx` et `analyze.ts` avec des tests de caractérisation (matip).
- Déplacer la composition de `contracts/collateral.ts` vers `document` (njoya).
- Étendre le golden à document, svg-engine et logo-kit ; couverture v8 ; test de charge sur l'export (lukong, oumarou).
- Ranger `prototypes/` (201 Mo), `journal/` et `sortie tikets/` après accord du propriétaire (matip).
- Remplacer les quatre marques d'exemple par des marques inventées crédibles (neba).

## 8. Décisions qui reviennent au propriétaire

1. **Cible de la compétition** : démo locale ou en ligne ? La réponse décide si la vague 5 passe en P0.
2. **Dépendance Playwright** dans `apps/web` (ADR-026) : nécessaire à la vague 2. Recommandé : oui.
3. **EPS pendant la compétition** : le désactiver tant que vectorcraft n'est pas isolé. Recommandé : oui.
4. **Essais utilisateurs P-003** : en faire au moins E1 et E2. Seul le propriétaire peut les mener.
5. **Clés et dépenses** : Pexels, Unsplash, facturation Gemini (l'éval et l'indexation tiennent dans l'offre gratuite, mais lentement).
6. **Nombre de pages promis** : 14, 16 à 18, ou 25 ? Une seule valeur pour le produit, l'accueil et le PRD.
7. **Nettoyage** de `prototypes/`, `journal/` et des branches mortes.

## 9. Non vérifié
Rendu navigateur (toutes largeurs), contrastes, performances, `build` et `deps:check` du jour, couverture réelle, conformité de `docs/04_API_CONTRACTS.md` aux routes, qualité réelle des fiches Gemini, durées réelles d'analyse, raison des 2 tests worker ignorés.
