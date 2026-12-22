# STATUS : Team Kuro, chantier du 2026-11-20

Rapport d'analyse : `docs/team/audit/2026-11-20-analyse-equipe-kuro.md`.
Règles de charte : `docs/research/2026-11-20-regles-construction-charte.md`.

| Lot | Agent | Tâche | Fichiers possédés | État |
|---|---|---|---|---|
| A0 | endeley | Next ≥ 16.4.5, @playwright/test, playwright.config, ADR | package.json, lockfile (pnpm), apps/web/playwright.config.ts, ADR log | fait |
| A1 | kamdem | Délais de file, verrou d'analyse, effacement rejouable | db/queue.ts, worker/analyze.ts, server/account-* | fait |
| A2 | hayatou | Inscription robuste, interrupteur EPS | server/signup-guard.ts, turnstile.ts, worker/vector-converter.ts, env.ts | fait |
| D1 | neba | DA de l'accueil (template 5180 + inspi), niveau de détail de la charte | docs/team/redesign/01-da-neba.md | fait |
| D2 | kouam | Parcours, studio, projets, animations | docs/team/redesign/02-parcours-studio-kouam.md | fait |
| D3 | ngono | Spécification de la charte, nombre de pages | docs/team/redesign/03-spec-charte-ngono.md | fait |
| A3 | lukong | Test inspirations-panel stable, verify complet | inspirations-panel.test.tsx | fait |
| A4 | matip | `.catch` muets, assainissement du répertoire | mockup-stage, artwork, sheet ; racine | fait |
| D4 | njoya | Arbitrage et ADR du redesign | docs/14_ADR_LOG.md, docs/team/redesign/00-decisions.md | fait |
| H0 | design-director, seo-specialist, marketing-strategist | Direction, SEO, récit, arbitrage de l'accueil | docs/team/redesign/home/ | fait |
| H-a | bayiha (recrue) | Mouvement et WebGL de l'accueil | landing/home/motion/, ui/motion-tokens.ts | en cours |
| H-b | mia-homepage | Sections et assemblage de l'accueil | landing/home/sections, marks, brand, landing.tsx, app/page.tsx | en cours |
| H-c | r7-da-i18n | Textes FR/EN, SEO technique, un seul h1 | messages/*, lib/seo.ts, page-metadata.ts, json-ld.tsx, studio/pages/heading.tsx | en cours |
| B* | à définir | Build : accueil, studio, projets, pages de charte, mockups, E2E | selon D4 | après D4 |

## Chantier studio-éditeur (2026-11-20 soir) — option C, accent proposé, ordre Ngono

Concertation : manga, kouam, njoya, neba, ngono. Correctifs préalables commités : `ceb8c18`, `089cd5b`.

| Lot | Agent | Tâche | Fichiers possédés | État |
|---|---|---|---|---|
| S1 | njoya | ADR-045 à 048, schéma document v3 additif (origine des couleurs, emplacements, formats, polices ouvertes) + migration | packages/document/src/*, packages/contracts/src/document-types.ts, docs/14_ADR_LOG.md | fait (cda0d9f, a5b5fc0, 083a2d1) |
| S1 | manga | Copilote Gemini : module, route, budget, repli, éval 30 consignes, injection | packages/ai/src/copilot/*, app/api/v1/projects/[id]/copilot/*, server/copilot-* | fait (28bc011, 29ab7ff ; éval sur réponses écrites, quota Gemini 20/j) |
| S1 | kouam | Copilote côté studio : appel de la route, repli regex, raisons de l'IA | workspace/copilot-panel.tsx, intents.ts, copilot-client.ts, messages fr/en (workspace) | fait (2e2a5a3) |
| S1 | matip | Découpe sans changement de comportement de inspector.tsx et page-canvas.tsx | ces 2 fichiers + sous-fichiers | fait (dd08597, 842a084, 0c68bb2) |
| S1 | ondoua | Extraction : HEX exacts des SVG, part de surface, accent marqué proposé | packages/color-engine/src/extract/* | fait (2bc08d0, 79 tests) ; reste branchement worker (svgPaintHexes, snapClustersToPaints, provenance/share) |
| S2 | manga, kouam, r4 | Origine des couleurs dans le worker et l'inspecteur, détection de police, colonne gauche en onglets | après S1 | à faire |
| S3 | r4, kouam, kamdem | Emplacements sur grille par page, formats, catalogue de polices ouvert via serveur, inspecteur contextuel, barre d'outils | après S2 | à faire |
| S2 | manga, ondoua | Logo : détourage sans retraçage (alpha par écart au fond), redessin vectoriel en variante proposée (≥ 0,97), 16 encres, détails et angles gardés, dégradés gardés en raster | logo-kit/vector, worker/vectorizer.ts, analyze.ts | à faire |
| F0 | kamdem | Spécification Figma (import REST + plugin), faits vérifiés, P-005 | docs/proposals/P-005_INTEGRATION_FIGMA.md | fait (7a640a1) |
| S3 | kamdem, hayatou | Import Figma : URL + jeton, logo SVG, couleurs et polices exactes, job worker, revue sécurité | selon P-005 | à faire |
| S4 | ondoua | Plugin Figma : styles de couleur et de texte, variables, pages de charte | apps/figma-plugin (selon P-005) | à faire |

### Recette Tchinda (2026-11-20, NO-GO partiel, studio non atteint)
- 500 sur /api/auth : faux positif, serveur de dev partagé en recompilation pendant les découpes (sonde hors serveur : 401 correct). À rejouer après S1.
- À corriger (lot S2) : message 429 « trop de projets » affiché pour une limite de sessions invitées ; quota invité consommé avant la vérification Turnstile (guest-routes.ts:57) ; doublon de logo accepté ; SVG hostile sans retour côté client ; /projets sans session affiche « Se déconnecter » et 2 requêtes 401 ; aperçu de couverture tronqué ; 404 non identifié sur /start.

### Lot S2 — avancement
- r4 : grille par emplacements et formats livrés (29d5ad5, 9340f65, a984ba3), 122 tests pages. Restent clear-space, contents, visual-language, beyond. Impression : contexte à passer par kouam (studio-workspace.tsx).
- a984ba3 embarque heading.tsx, heading.test.tsx et pages.test.tsx de l'équipe accueil (r7-da-i18n, non commités) : imports nécessaires.
- Écarts PAGE_SLOTS à corriger par njoya au lot S3 : do-dont (pas de `dont`/`aside`), tokens (pas de `table`), tone-of-voice (`examples` dans `axes`), palette (pas de `proportions`), typography (`specimen` = aside hors glyphes), mockup (`caption` papeterie seulement), cover (`subtitle` dans `title`, `meta` selon variante), logo (`lead`/`aside` selon variante).

## Chantier « charte non générique » (2026-11-22) — 56 exemples Pinterest analysés

Analyses : `docs/research/2026-11-22-exemples-pinterest/` (lot-1 à lot-4, ours.md, captures-avant/). Preuve : une marque de voyage reçoit des menus de restaurant ; 12 pages sur 15 au même cadre blanc ; page usages interdits qui gèle le navigateur > 30 s.

| Lot | Agent | Tâche | Fichiers possédés | État |
|---|---|---|---|---|
| G1 | neba | Spécification DA : socle 24-32 pages, signature dérivée du logo, compositions par règle | docs/research/2026-11-22-charte-signature.md | en cours |
| G1 | noe | Choix des mockups par univers de marque (secteur, ton, forme du logo), tags des 27 scènes | module de choix, scene.json existants, schéma de scène | en cours (worktree) |
| G1 | ondoua | 12 à 16 nouvelles scènes par univers, objet teintable | nouveaux dossiers public/scenes/, tools/scenes/specs | en cours (worktree) |
| G1 | matip | Gel du navigateur sur la page usages interdits | studio/pages/do-dont*, mockup-stage | en cours (worktree) |
| G1 | kamdem | Plugin Figma : charte éditable (styles, variables, frames) | apps/figma-plugin/** | en cours (worktree) |
| G2 | r1 + r4 | Socle de pages et compositions selon la spec de neba | packages/document, studio/pages | après G1 |
| G3 | reviewers, kofi-qa, design-critic | Revue, captures après | lecture seule | après G2 |

## Chantier accueil v3 (2026-11-27) — templates exacts (décision du propriétaire)

Plan : `docs/team/redesign/home-v3/PLAN.md`. Concertation : neba (fidélité 0-1/5 sur presque toutes les sections v2), bayiha (WebGL de la v2 bloque ~2 s, section 04 coûteuse), kouam (clés i18n manquantes, groupes radio thème/langue en double, 24 fichiers morts). v2 archivée : branche `archive/home-v2`.

| Lot | Agent | Sections (image) | Fichiers possédés | État |
|---|---|---|---|---|
| V1 | bayiha | hero (18), intérieur (15), mockups (13) | landing/v3/{hero,inside,mockups}, messages/home-stage.* | en cours |
| V1 | kouam | nav (14), manifeste (3), méthode (7), preuve (7656…), livrables (20) | landing/v3/{nav,manifesto,method,proof,deliverables}, messages/home-story.*, ui/preferences.tsx | en cours |
| V1 | mia-homepage | pipeline (Tran Mau Tri Tam), tarifs (14), FAQ, dépôt final (4), pied (Resend) | landing/v3/{pipeline,pricing,faq,final,footer}, messages/home-close.* | en cours |
| V2 | lead | assemblage, suppression de landing/home (v2) | landing/landing.tsx, i18n/request.ts | assemblage fait |
| V3 | neba, jules-design-critic, kofi-qa, typescript-reviewer | capture contre image, parcours, verify | lecture seule | après V1 |

---

# Chantier accueil v4 (2026-12-14, plan validé par le propriétaire)

Cible : designers et studios = payants ; fondateurs = entrée gratuite. Règle « mécanique, pas habillage » (remplace « templates exacts »).
Le v3 (`landing/v3/**`, 79 fichiers non commités) n'est PAS modifié : le v4 se construit à côté, dans `landing/v4/**`.
**Fichiers réservés à ce chantier** (autre session : ne pas y toucher sans coordination) :
`apps/web/src/landing/v4/**`, `apps/web/messages/home-v4.*.json`, `apps/web/src/app/tarifs/**`, `docs/team/landing/v4-*.md`,
et pour le seul branchement final : `apps/web/src/landing/landing.tsx`, `apps/web/src/i18n/request.ts`.

| Lot | Agent | Tâche | Fichiers possédés | État |
|---|---|---|---|---|
| 1 | neba | Direction v4, tri des 25 inspirations, jetons | docs/team/landing/v4-direction.md, landing/v4/tokens.css | en cours |
| 1 | marketing-strategist | Récit et textes FR/EN | docs/team/landing/v4-copy.md, messages/home-v4.{fr,en}.json | en cours |
| 1 | seo-specialist | Titres, métadonnées, hiérarchie Hn | docs/team/landing/v4-seo.md | en cours |
| 1 | kouam | Correctifs /start (libellé 360 px, jargon, message de limite) | app/start/**, start/** (textes `start` de fr/en.json) | en cours |
| 1b | uiux-lead | Revue des trois documents avant code | (lecture seule) | à venir |
| 2 | bayiha | Construction v4 animée | landing/v4/** (sauf tokens.css), landing.tsx, i18n/request.ts | à venir |
| 2 | kouam | /tarifs en v4, promesses vraies | app/tarifs/**, landing/pricing-plans.ts | à venir |
| 3 | design-critic, code-reviewer, typescript-reviewer, ayuk, tchinda | Revue et recette | lecture seule | à venir |
