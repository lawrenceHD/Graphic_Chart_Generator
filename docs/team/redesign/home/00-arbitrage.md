# 00 — Arbitrage de l'accueil (directeur artistique, 2026-11-20)

Entrées : `01-direction.md` (forme), `02-seo.md` (SEO), `03-narratif.md` (textes). En cas de conflit, ce fichier prime sur les trois. Vérifié dans le code : `studio/pages/{cover,logo-page,sheet}.tsx` émettent des `h1`, et `STANDARD_PAGE_COUNT` vaut 15 (02 §2).

## 1. Points tranchés
- **Le H1 est statique, sans masque.** Il est rendu au serveur et visible au premier affichage : ni `opacity: 0`, ni `clip-path`, ni `transform` d'entrée, sur lui comme sur le sous-titre et les CTA. Il contient deux parties :
  - le surtitre en mono, qui porte le mot-clé : « Charte graphique, à partir de votre logo » ;
  - la phrase du narratif en `display-xxl` : « Votre logo contient déjà votre charte. ».
  Le mot-clé complet « Créer une charte graphique » va dans le `<title>` (02 §2). Les mots qui tournent sont supprimés. L'animation du hero passe tout entière sur le tracé de la couverture, qui n'est pas l'élément LCP.
- **Masques sur les H2** : seulement en amélioration progressive. Le JavaScript ajoute l'état masqué à un titre encore hors de l'écran, jamais par le SSR. La capture pleine page sans JavaScript doit être complète (02 §9).
- **Planches de démo sans titres Hn** : un contexte `HeadingScope` rend les titres des pages en `p` sur l'accueil et laisse `h1`/`h2` dans le studio (interface au §3).
- **Nombre de pages** : jamais écrit. `{pages}` vient de `sections.length` du document de démo affiché (15 aujourd'hui, 24 quand l'ADR-038 sera construit, sans toucher aux textes). Les métadonnées et le JSON-LD ne citent aucun nombre. `{scenes}` vient de `SCENES.length`. Le grep des chiffres sur `messages/` reste à 0 : « trois projets » passe par `{count}`.
- **Coupés** : 4.6 Secteur (aucun visuel réel à montrer, et la promesse dépend de la recherche). La section Tarifs autonome devient une ligne avec lien dans Livrables. Mon « Sommaire » fusionne avec « Dans la charte ».
- **Ajouts du SEO acceptés** : un H2 « pour qui », porté par le Constat (3 H3), et deux questions de FAQ, « qu'est-ce qu'une charte graphique ? » et « que contient une charte graphique ? ». r7 rédige ces 5 textes à partir de `regles-construction-charte.md` §1, dans le ton de 03 §1, et je les relis.

## 2. Liste finale (ordre du DOM = ordre de lecture ; folio `NN / 10`)
| # | Ancre | Hn | Texte (03) | Mise en scène (01) |
|---|---|---|---|---|
| 01 | `#haut` | H1 | 4.1 | Couverture, tracé de la construction |
| 02 | `#constat` | H2 + 3 H3 (pour qui) | 4.2 | Composition typographique seule, colonnes 1 à 8 |
| 03 | `#fonctionnement` | H2 + 3 H3 | 4.4 | Trois étapes sur filets numérotés, pas de cartes. « Regardez » montre la timeline d'analyse |
| 04 | `#demonstration` | H2 | 4.3 | Décomposition sticky (moment 2) ; le sélecteur de marque y est présenté |
| 05 | `#contenu-charte` | H2 + H3 par bloc | 4.5 | Sommaire à vignettes, puis la presse A4 (moment 3), sur fond nuit |
| 06 | `#mockups` | H2 | 4.7 | Scène vivante (moment 4) |
| 07 | `#preuve` | H2 | 4.8 | « D'un mot » : recoloration (moment 5) et les 4 engagements en liste |
| 08 | `#livrables` | H2 | 4.9 + phrase de 4.10 | Arborescence de fichiers et tokens réels, plus un lien vers /tarifs |
| 09 | `#faq` | H2 + H3 par question | §5 + 2 questions SEO | Accordéon `<details>`, réponses dans le HTML |
| 10 | `#commencer` | H2 | 4.11 | Zone de dépôt et colophon |

## 3. Build : 3 lots parallèles, fichiers disjoints
**(a) bayiha, mouvement et WebGL** : tout `apps/web/src/landing/home/motion/*`, en lecture seule sur `studio/mockups/*` et `@app/mockup-engine`. `motion/choreography.ts` recopie les valeurs D7. Un test d'égalité avec `ui/motion-tokens.ts` sera ajouté quand kouam livrera ce fichier.
**(b) mia-homepage, sections et assemblage** :
- `landing/home/{sections,marks,brand}/*`, `landing/home/home.css` (`@property --brand`, grain, classes typographiques) ;
- `landing/home/deferred.tsx`, qui rend désormais ses enfants au serveur ;
- `landing/home/brand-context.tsx`, `landing/landing.tsx`, `app/page.tsx`, `landing/site-header.tsx` ;
- la suppression des anciens fichiers `home/*` à l'assemblage.
**(c) r7-da-i18n, textes et SEO technique** :
- `apps/web/messages/{fr,en,product.fr,product.en}.json` ;
- `lib/seo.ts`, `lib/page-metadata.ts`, `landing/json-ld.tsx` (FAQ JSON-LD générée depuis les clés `homePage.faq`, avec un test d'égalité) ;
- `app/layout.tsx` et `styles/fonts.css` (préchargement du display et du corps, `size-adjust`) ;
- `studio/pages/heading.tsx` (nouveau) et le remplacement des `h1` dans `cover.tsx`, `logo-page.tsx` et `sheet.tsx`, avec mise à jour de `pages.test.tsx`. Si r4 tient déjà ces fichiers (lot 2 de 00-decisions), le lead lui confie ce point.
**Après le build** : le lead capture l'image OG (1200×630) depuis la section 05 et la place dans `public/og/home.png`. ayuk lance l'E2E à 360, 390 et 1440 px, en jour et nuit, en mode réduit et sans JavaScript.

## 4. Interfaces figées (les trois démarrent ensemble)
**Clés i18n** : espace `homePage.<section>.<champ>`, dans les fichiers `product.*.json` où vit déjà `homePage`.
- Sections : `nav`, `brand`, `cover`, `problem`, `method`, `demo`, `inside`, `inSitu`, `proof`, `deliverables`, `faq`, `final`, `colophon`.
- Champs : `eyebrow`, `title`, `lead`, `cta`, `ctaSecondary`, `micro`, `examplesNotice`.
- Listes à clés numérotées (jamais de tableaux) : `problem.audience.{designers,studios,founders}.{title,body}`, `method.steps.{drop,watch,sign}.{title,body}`, `inside.blocks.<id>.label`, `proof.pledges.{p1..p4}`, `faq.items.{q1..q7}.{q,a}`.
- Variables ICU : `{pages}`, `{scenes}`, `{n}`, `{count}`, `{brand}`.
- Au premier jour, r7 pousse les clés avec le texte final de 03. mia code contre ces noms dès le début, sans attendre les textes.
**Contrats de props** (bayiha exporte, mia monte). Les composants de mouvement lisent eux-mêmes `useReducedMotionSafe` et `useBrand()`.
- `ConstructionTrace({ logoSvg: string; viewBox: string; color: string })` : SVG superposé à la couverture.
- `DecomposeStage({ frames: readonly ReactNode[] })` : 5 états statiques rendus par mia dans l'ordre du DOM. bayiha les épingle et les anime par `layoutId`.
- `HoverPreview({ items: readonly { id: string; preview: ReactNode }[]; children: ReactNode })`.
- `PressTrack({ pages: readonly ReactNode[]; counterLabel: (n: number, total: number) => string })`.
- `PageLightbox({ open: boolean; onClose: () => void; children: ReactNode })`.
- `SceneLive({ sceneIds: readonly string[]; logoSvg: string; fallback: { src: string; alt: string } })`.
- `RecolorBoard({ example: LandingExample; command: string })`.
- `ScrollProgress()`.
**Autres interfaces partagées** :
- `HeadingScope` (r7, `studio/pages/heading.tsx`) : `<HeadingScope value="none">` autour des démos rendues par mia ; par défaut, `h1`.
- `--brand` et `--on-brand` : définis par mia dans `home.css`, lus par bayiha.
- Fragments i18n, si besoin hors de r7 : `docs/team/redesign/i18n/home-<agent>.json`, fusionnés par r7 (D12).
**Ordre** : les trois lots partent ensemble. mia assemble en dernier, une fois les exports de bayiha verts (tests unitaires). Ensuite `pnpm verify`, puis la relecture des captures par le directeur artistique avant tout commit.
