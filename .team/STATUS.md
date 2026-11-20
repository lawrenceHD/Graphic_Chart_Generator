# STATUS : Team Kuro, chantier du 2026-11-20

Rapport d'analyse : `docs/team/audit/2026-11-20-analyse-equipe-kuro.md`.
Règles de charte : `docs/research/2026-11-20-regles-construction-charte.md`.

| Lot | Agent | Tâche | Fichiers possédés | État |
|---|---|---|---|---|
| A0 | endeley | Next ≥ 16.4.5, @playwright/test, playwright.config, ADR | package.json, lockfile (pnpm), apps/web/playwright.config.ts, ADR log | en cours |
| A1 | kamdem | Délais de file, verrou d'analyse, effacement rejouable | db/queue.ts, worker/analyze.ts, server/account-* | en cours |
| A2 | hayatou | Inscription robuste, interrupteur EPS | server/signup-guard.ts, turnstile.ts, worker/vector-converter.ts, env.ts | en cours |
| D1 | neba | DA de l'accueil (template 5180 + inspi), niveau de détail de la charte | docs/team/redesign/01-da-neba.md | en cours |
| D2 | kouam | Parcours, studio, projets, animations | docs/team/redesign/02-parcours-studio-kouam.md | en cours |
| D3 | ngono | Spécification de la charte, nombre de pages | docs/team/redesign/03-spec-charte-ngono.md | en cours |
| A3 | lukong | Test inspirations-panel stable, verify complet | inspirations-panel.test.tsx | à lancer |
| A4 | matip | `.catch` muets, assainissement du répertoire | mockup-stage, artwork, sheet ; racine | à lancer |
| D4 | njoya | Arbitrage et ADR du redesign | docs/14_ADR_LOG.md, docs/team/redesign/00-decisions.md | après D1 à D3 |
| B* | à définir | Build : accueil, studio, projets, pages de charte, mockups, E2E | selon D4 | après D4 |
