# RESUME : où reprendre

> À lire en premier, avec `AGENTS.md` et `WORK-RULES.md`. Mis à jour à chaque lot clos ; l'historique est dans Git.
> Dernière mise à jour : 2026-12-26 (lot 2 clos).

## Où on en est
- Branche `comp/j3-studio`, poussée. Seul plan actif : `PLAN-2026-12-26.md`. Prochain lot : **3, Police et icônes propres à la marque**.
- `pnpm verify` au 2026-12-26 : vert, 2 221 tests, build de production compris.
- Le logo déposé en image est redessiné par `packages/logo-kit/src/vector/` (ADR-052) ; l'ancien traceur et ses dépendances ont disparu.
- Aucune copie de travail (`.claude/worktrees/` vide).

## Lancer l'application
- Web : `. tools/dev-env.sh; cd apps/web && pnpm.cmd dev` (3000). Stockage : `pnpm.cmd dev:storage` (9000). Worker : `. tools/dev-env.sh; cd apps/worker && pnpm.cmd start`.
- Si `localhost` ne répond pas, utiliser `127.0.0.1`.

## Pièges connus
- Un seul worker à la fois : un ancien `dist/index.js` survit souvent à l'arrêt.
- Lancer le worker avec `RESEARCH_CORPUS_DIR` en chemin absolu, sinon la recherche de références se replie.
- Ne jamais lier `node_modules` d'une copie de travail à celui du dépôt : cela avait cassé l'analyse de tout logo.
- Développement : 5 sessions invitées par heure (vider `rate_limit` de la base locale seulement).
- Gemini gratuit répond en 5 à 68 s, 20 requêtes par jour et par modèle. Quota épuisé (429) : la charte sort quand même, sans textes ni ton proposés par l'IA.
- Regarder une charte réelle : parcours invité, « Exporter », « Imprimer en PDF ». Un WebP est décompressé dans le PDF : une grande photo passe par un JPEG (`photo-library.ts`, champ `file`).
- `apps/web` : arrêter `next dev` avant les tests, sinon `startup.test.ts` échoue.
- `tools/psd-mockups/bake.py` et `tools/scenes/package.py` réécrivent `scene.json` sans `universes` ni `affinity` : le test du catalogue le signale.
- Tests de `apps/web` : ils échouent si la machine est très chargée ; ne pas les lancer pendant un build.

## Attendu du propriétaire
- `prototypes/studio/.env.local` (autre clé Gemini) et `prototypes/studio/src/data` : restés sur le disque, hors de Git. À garder ou supprimer.
- Avant le lot 9 : identifiant OAuth Google, choix de Gemini payant, hébergeur, clé pour les visuels IA.
