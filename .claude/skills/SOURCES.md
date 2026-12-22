# Provenance des skills

Les skills ci-dessous sont des copies **non modifiées** de ECC (https://github.com/affaan-m/ECC, licence MIT),
version `2.2.3`, commit `76aaa77df6adc5b889e689007bf99b9a4f74af34` (2026-10-15).
`AGENTS.md` prime sur tout skill en cas de contradiction.

| Skill | Usage dans ce projet |
|---|---|
| `mcp-dependency-review` | Revue statique de `.mcp.json` avant toute modification. |
| `nextjs-turbopack` | Next.js 16 : `proxy.ts` remplace `middleware.ts` (T-002). Toujours vérifier dans la version installée. |
| `eval-harness` | Méthode du jeu d'évaluation IA (`docs/07_AI_COPILOT.md` §5). La section « Local Framework Utilities » et les commandes `/eval` renvoient à des scripts ECC absents de ce dépôt : les ignorer. |
| `i18n-sync` | Synchronisation des fichiers de traduction FR/EN. |
| `brand-discovery` | Référence métier pour concevoir le brief guidé (archétypes, ton, positionnement) ; pas un outil de code. |

Copies antérieures, également issues d'ECC sans modification : `browser-qa`, `conventional-commit-review`,
`database-migrations`, `frontend-a11y`, `prompt-caching-strategy`, `react-patterns`, `verification-loop`.

`security-review` (2026-12-02) : github/awesome-copilot (MIT), remplace la copie d'ECC.

Les autres skills présents dans ce dossier sur la machine du propriétaire sont ignorés par Git (`.gitignore`) :
ils ne sont pas redistribués.

Retirés le 2026-10-17 (contradictoires avec `AGENTS.md` ou hors sujet) : `fal-ai-media`, `postgres-patterns`,
`token-budget-advisor`, `prompt-optimizer`, `strategic-compact`, `tdd-workflow`.

- `frontend-anchors` (2026-11-07) : Ilm-Alan/frontend-design @ f8966e6cc9b9 (MIT), renommé ; invocation sur demande seulement. Voir `docs/team/skills/INSTALL-LOG.md`.
- `sharp-edges` (2026-11-07) : trailofbits/skills plugins/sharp-edges @ e4dd0bb (CC-BY-SA-4.0), copié sans modification. Voir `docs/team/skills/INSTALL-LOG.md`.
