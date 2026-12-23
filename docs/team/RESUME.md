# RESUME : où reprendre

> À lire en premier, avec `AGENTS.md` et `WORK-RULES.md`. Mis à jour à chaque lot clos ; l'historique est dans Git.
> Dernière mise à jour : 2026-12-23 (lot 1 clos).

## Où on en est
- Branche `comp/j3-studio`, poussée. Seul plan actif : `PLAN-2026-12-23.md`. Prochain lot : **2, Charte juste**.
- `pnpm verify` vert au 2026-12-23 : 2 145 tests, build de production compris.
- Aucune copie de travail (`.claude/worktrees/` vide).

## Lancer l'application
- Web : `. tools/dev-env.sh; cd apps/web && pnpm.cmd dev` (3000). Stockage : `pnpm.cmd dev:storage` (9000). Worker : `. tools/dev-env.sh; cd apps/worker && pnpm.cmd start`.
- Si `localhost` ne répond pas, utiliser `127.0.0.1`.

## Pièges connus
- Un seul worker à la fois : un ancien `dist/index.js` survit souvent à l'arrêt.
- Lancer le worker avec `RESEARCH_CORPUS_DIR` en chemin absolu, sinon la recherche de références se replie.
- Ne jamais lier `node_modules` d'une copie de travail à celui du dépôt : cela avait cassé l'analyse de tout logo.
- Développement : 5 sessions invitées par heure (vider `rate_limit` de la base locale seulement).
- Gemini gratuit répond en 5 à 68 s, 20 requêtes par jour et par modèle.
- `tools/psd-mockups/bake.py` et `tools/scenes/package.py` réécrivent `scene.json` sans `universes` ni `affinity` : le test du catalogue le signale.
- Tests de `apps/web` : ils échouent si la machine est très chargée ; ne pas les lancer pendant un build.

## Attendu du propriétaire
- `prototypes/studio/.env.local` (autre clé Gemini) et `prototypes/studio/src/data` : restés sur le disque, hors de Git. À garder ou supprimer.
- Avant le lot 7 : identifiant OAuth Google, choix de Gemini payant, hébergeur, clé pour les visuels IA.
