# P-006 — Ce que le dépôt Idem peut apporter à Charta

- **Date** : 2026-11-29. **Analyse** : mahamat (lecture seule du dépôt `github.com/Idem-AI/idem`, clone superficiel, aucun code exécuté).
- **Statut** : proposition. Chaque piste devient un ticket séparé, après l'accueil v3.

## Verdict
On n'intègre pas Idem. On ré-implémente trois idées chez nous, sans copier ni code ni prompt.

- **Licence** : Apache 2.0 + Commons Clause. Elle interdit de vendre un service dont la valeur vient substantiellement du logiciel. Charta vise la vente : on ne reprend ni code ni prompt. On cite Idem comme inspiration.
- **Méthode opposée à la nôtre** : chez Idem, le modèle écrit chaque page en HTML Tailwind, validée par Chromium côté serveur, et les mockups sont des images générées (`apps/api/api/services/brandMockup.service.ts`). Chez nous, le rendu est déterministe, les packages sont purs, les mockups sont en WebGL et aucune image n'est générée.
- **Exports** : ni Figma ni jetons chez eux. Seulement du PPTX (`packages/graphic-engine/src/export/pptx.ts`) et un zip de logo.

## Pistes retenues, par valeur

| # | Idée (source Idem) | Cible chez nous | Coût estimé |
|---|---|---|---|
| 1 | Juge visuel à cinq questions fermées, où un « oui » est un défaut : texte coupé, deux foyers, zone vide, contraste, logo absent ou illisible. Il départage des variantes, il ne réécrit jamais (`packages/design-tools/src/judge.ts`) | `packages/ai`, sur nos rendus de pages, avec Gemini vision, sortie Zod et plafond de quota | ~1 jour |
| 2 | Bonnes pratiques par type de logo, mesurées : wordmark sans symbole, monogramme limité aux lettres du nom, symbole entre 1:2 et 2:1 (`logo-engine/validate/practices.ts`) | `packages/logo-kit/src/rules`, à partir de nos propres sources (`docs/research`) | ~1 jour |
| 3 | Critique de logo à verdict borné : test noir et blanc, silhouette, lisibilité à 16 px, trois couleurs au plus, liste des clichés, quatre remarques au plus (`BandIdentity/prompts/singleGenerations/logo-critique.prompt.ts`) | `packages/ai`, prompt réécrit, sortie Zod | ½ jour |

## Principes à confronter à nos builders (sans coût propre)
- Une page dont l'unique contenu est un actif (logo, motif ou nuancier) ne passe jamais par l'IA : titre et actif en très grand, rien d'autre (`runtime/asset-page.ts`).
- Le repli est dit, jamais une fausse image : une page « pleine image » sans image redevient éditoriale (`asset-planner/index.ts`).
- Les sorties IA sont décrites par des paramètres bornés et ramenés dans leurs bornes, jamais en SVG libre (`logo-engine/ir/logo.schema.ts`).
- Couleur secondaire reconstruite quand le logo n'a qu'une couleur : écart d'au moins 25° de teinte, 0,10 de clarté ou 0,05 de chroma (`brand/paletteRoles.ts`). Notre `color-engine/extract` gère des rôles, mais ce cas n'a pas été vérifié : test à écrire.
- Garde SVG avant tout appel IA : viewBox absente, texte vivant, raster embarqué, explosion de chemins (`brand/svgGate.ts`). Peut-être déjà couvert par `svg-engine` : non vérifié.

## Visuels et mockups : comparaison (complément du 2026-11-29 soir)
Sources : mahamat pour Idem, noé pour nos mockups, r3 pour notre chaîne. Tout est en lecture seule, rien n'a été mesuré.

| Outil | Idem | Charta | Décision |
|---|---|---|---|
| Mockups de supports | Scène générée par Gemini image, avec le logo en référence. Une vision côte à côte (seuil 7/10, aucune autre marque écrite) valide, 2 essais, puis repli par incrustation avec `sharp` (`brandMockup.service.ts:452-800`). Environ 0,15 $ par charte, résultat non déterministe. | 38 scènes fixes, avec le logo exact en WebGL, sans coût, mais un catalogue tenu à la main et un rendu lent. | On garde le logo exact (ADR-008). On reprend leurs contrôles **hors ligne**, pour fabriquer des scènes : détection de texte dans le fond généré, zone de pose rendue en boîte 0-1000, fusion `multiply`/`screen` selon la luminance de l'encre. |
| Mockups de réseaux sociaux | Gabarits HTML à marqueurs, photographiés dans Chrome, sans IA. Un script contrôle leurs dimensions (`socialMockup.service.ts`, `checkSocialMockups.ts`). | Absents. Le module `digital/` de l'ADR-043 n'a jamais été écrit. | **À faire en priorité**, en composants React déterministes et avec nos jetons. |
| Visuels (post, story, bannière, A4) | Textes en cases bornées ; le modèle choisit parmi des gabarits filtrés par le code ; Chromium contrôle le texte coupé ou recouvert (`visual.composer.ts`, `graphic-engine`). | Absents. | Même principe, à partir de nos builders : déclinaison en plusieurs formats et contrôle de débordement déterministe. |
| Vidéo motion | Catalogue GSAP, HyperFrames, ffmpeg, clips Seedance ou Veo. | Absente. | Hors périmètre de la compétition. |
| Couleurs | Quantification RVB en 100×100, neutres écartés, fond clair forcé. Plus faible que nous. | Histogramme exact, ΔE OKLab, gestion du fond et des halos ; le snap aux couleurs exactes d'un SVG existe mais n'est pas branché. | Brancher `snapClustersToPaints`. Reprendre seulement leur règle de distinction des rôles en OKLCH. |

Correction de la piste 1 : chez Idem, le juge visuel est **désactivé à tous les niveaux** (`graphic-engine/src/foundation/effort.ts:57-62`). Leurs contrôles réels sont techniques. Les contrôles déterministes (débordement, contraste, zone vide) passent donc avant le juge par IA.

## Écarté
Code et prompts tels quels (licence) ; HTML écrit par le modèle ; mockups générés ; logo-engine complet (~12 000 lignes, dépendant de Node) ; pile Mongo, Redis, Angular, OpenRouter.

## Non vérifié
`branding.service.ts` (6 235 lignes), `brandRewrite.ts` et `logoJsonToSvg.service.ts` n'ont pas été lus en entier. Le dépôt séparé `idem-templates` n'a pas été lu. Aucun scan de sécurité.
