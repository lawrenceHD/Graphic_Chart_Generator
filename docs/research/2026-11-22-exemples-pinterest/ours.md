# Inventaire réel de la charte Charta (branche comp/j3-studio, lecture seule, 2026-11-22)

## 0. Méthode et limites
- Lu : packages/document/src/{compose,plans,slots}.ts, packages/contracts/src/charter-sections.ts, packages/ai/src/plan/chart-plan.ts, apps/web/src/studio/pages/*, apps/web/src/studio/mockups/*, public/scenes/*, ADR-035/038/045/046.
- Capture : NON. Aucun serveur sur 127.0.0.1:3000 (curl = 000) ; le studio exige base, stockage (9000) et worker (RESUME.md l.10, l.45), donc non lancé. Aucune capture existante d'une page de charte actuelle : seulement `docs/_archives/journal/research/captures-2026-10-28/` et `captures-flow/05-studio.png` (studio de fin octobre, avant ADR-035/045), et `.cache/snapshots/*` (accueil, pas la charte). Les pages ci-dessous sont donc décrites depuis le code : rendu non vérifié.
- Écart code/ADR : ADR-038 décide un socle de 24 pages, mais `plans.ts` et `compose.test.ts` (l.314-315) fixent encore 14 pages denses + tokens = 15 (`STANDARD_PAGE_COUNT = 15`). Le socle 24 n'est pas dans le code de cette branche.

## 1. Pages générées

### 1.1 Composition du document
- `composeInitialDocument(input, plan?)` : sans plan, 11 pages fixes (cover, manifesto, logo, clear-space, do-dont, palette, contrast, typography, tone-of-voice, mockup, tokens). Avec `standardChartPlan` : 15 pages (14 DENSE_PAGES + tokens). Avec un plan de recherche (worker, ADR-028) : sections communes + sections de secteur présentes chez >= 25 % des références (SECTOR_SECTIONS : menu, packaging, signage, website, merchandise, uniform, vehicle ; `social-media` dans le socle selon ADR-038). 16 à 18 pages selon RESUME.
- Ids : `page-<type>`, puis `page-<type>-2`... ; `data = { evidence, section }`.
- 11 types de page, 4 slots nommés chacun (PAGE_SLOTS, grille 12 colonnes, surcharge utilisateur de column/span/order/hidden/scale, ADR-045). Formats A4 paysage (défaut) ou portrait, ADR-046.
- Les 14 pages denses (section -> type) : cover, contents (manifesto), brand-story (manifesto), tone-of-voice, logo (anatomie), logo-variants, clear-space, misuse (do-dont), palette, color-ratio (contrast), typography, type-hierarchy (typography), pattern (mockup, « langage visuel »), stationery (mockup). + tokens.

### 1.2 Cadre commun (sheet.tsx)
Feuille blanche (PAPER `#FFFFFF`, constante), filet 1 px en haut + petit titre capitales 0,95u, SlotGrid (lead + contenu principal + aside), pied : nom marque · « guideline », ligne « preuve » (compte seulement), folio `NN`. Encre = neutralDark de la marque si contraste >= 7, sinon noir/blanc. Police du texte = paire typographique de la marque. Polices de titre : display de la paire. Pas de photo, pas d'image de fond.

### 1.3 Page par page
| Page (type) | Contenu | Mise en page | Variantes | Dépend de la marque | Fixe |
|---|---|---|---|---|---|
| Couverture (cover.tsx, FullPage) | « Guide de marque » + édition/année + logo | plein aplat primaire (ou neutre clair si logo à vérifier) ; 3 compositions : `giant` (titre géant + écho rogné du logo), `split` (coupe 58,3 % / 41,7 % + bande accent), `mosaic` (mosaïque du logo) | choisie par `moodOf(axes de ton)` : warm=giant, strict=split, editorial=mosaic ; +1 cran par couverture supplémentaire | couleurs, logo, humeur (3 axes de ton), nom | titre « Guide de marque », structure des 3 compositions |
| Sommaire / manifeste (manifesto.tsx) | sommaire, plateforme de marque (mission, vision, 4 valeurs) | overview / mission / vision / values ; sommaire par section `contents`/`closing` | par rang ou section | texte saisi par la marque (vide par défaut : « à compléter »), couleurs | pas de texte inventé ; gabarit typographique |
| Ton de voix (tone.tsx) | 4 curseurs (axes) + 3 exemples de phrases | colonne de curseurs sur filet, 3 citations en bas | aucune | valeurs des axes, exemples saisis | cercle sur glissière, libellés d'axes |
| Logo (logo-page.tsx) | logo, construction, versions/fonds, usages | 3 vues d'ensemble `hero`/`bands`/`crop` (humeur) + `construction`, `variants` (bandes de fonds), `usages` | par humeur et rang | logo (versions mono mesurées), couleurs | grille de construction générique |
| Protection / taille mini (clear-space.tsx) | schéma de zone d'exclusion (ratio mesuré), tailles minimales px/mm | dessin à proportions fixes en unités de conteneur ; overview / zone / minimum | par rang | ratio et tailles mesurés sur le logo (sinon 0,25 H, 24 px, 12 mm « défaut ») | forme du schéma |
| Usages interdits (do-dont.tsx) | 14 panneaux possibles (étirer, tourner, recolorer, effet, contraste, chargé, entouré, blanc, sombre, primaire, accent, même, transparent, ok) | grille de panneaux ; logo / colours / un panneau agrandi par page | par rang | le logo et les couleurs de la marque | les 14 cas |
| Palette (palette.tsx) | 4 rôles (primaire, accent, neutres), hex/RGB/CMJN, proportions, échelles de teintes | aplats juxtaposés ; vues overview, roles (une couleur ou les neutres), detail (échelle en 2 moitiés) | jusqu'à 11 pages (primary, accent, neutres, overview, 8 détails) | couleurs extraites/dérivées du logo, 4 extras | 4 rôles, structure |
| Contrastes (contrast.tsx) | matrice de contrastes WCAG, paires | matrice ou paires | 2 | couleurs | calcul |
| Typographie (typography.tsx, type-sections.tsx) | familles display/texte, échelle modulaire 1,25 (10 pt corps), alphabets | both / headings / text / glyphs (4 jeux x 2 familles) / hiérarchie | jusqu'à 11 | police(s) choisie(s) parmi catalogue Google Fonts (ADR-047) | texte de specimen, échelle 1,25 identique pour toutes les marques |
| Langage visuel (visual-language.tsx) | motif répété du logo 6x4 + 3 règles (fixe, libre, imagerie) | motif centré + aside | `MotifGrid` : repeat/checker/scatter, graine = nom de marque, paires de champs (4) | logo + couleurs | texte « photographie/illustration : pas de donnée » |
| Applications (applications.tsx) | 3 scènes mockup par page | grille 5 col x 2 rangées : 1 grande à gauche (3 col) + 2 à droite | par section (§2) | scènes choisies par section, pas par secteur ; artwork aux couleurs/logo/nom | gabarit 1 grande + 2 petites ; texte `formats` sur stationery |
| Tokens (tokens.tsx) | tableau + code des tokens | tableau | aucune | couleurs/typo | - |
| Hors contenu (beyond.tsx) | page qui avoue « rien de plus » quand un type est répété au-delà de son contenu | - | - | - | - |

## 2. Mockups
- Moteur : packages/mockup-engine (scene.json, 2 types : `psd` rejoué couche par couche avec homographie/UV, et photos de la bibliothèque ; mug en cylindre de révolution ADR-034). Direction artistique automatique `directScene` (direct.ts) : couleur d'impression par objet (rôle de palette, partagée entre objets d'une scène), finition, version du logo (couleur/blanc/noir), dorure. Surchargeable par l'utilisateur (choices.ts, avec annuler/rétablir).
- Artwork dessiné en canvas 2D (mockups/artwork.ts) : carte recto (aplat primaire + logo inversé), verso (contacts, libellés fictifs), papier à en-tête, affiche, mug, gobelet. Texte : nom, mission, ton ; contacts = espaces réservés.
- Catalogue `SCENES` (23) : blade-sign-street, brochure-grey, business-cards-sage, laptop-desk, mailer-box-blue, notebook-flatlay, poster-frame-console, stationery-dark, tote-terracotta (pack de photos générées « Pinterest-grade ») ; cards-floating, a4-sheet, cards-stack, mug-white (PSD Firmbee CC0) ; place-cards, menu-table, storefront-sign, gift-box, paper-bag, apron, invitation, napkin-plate, phone-table, stationery-flatlay (photos générées « hospitality »). Retirées : poster-living, poster-held, poster-hanging, mug-stripes. Les dossiers public/scenes contiennent 27 entrées.
- Sélection (pages/section.ts + variant.ts) :
  - par section de page, JAMAIS par secteur de la marque : stationery = business-cards-sage, a4-sheet, stationery-flatlay ; menu = menu-table, place-cards, napkin-plate ; packaging = paper-bag, gift-box, mailer-box-blue ; signage = storefront-sign, blade-sign-street, poster-frame-console ; social-media = phone-table, cards-floating, laptop-desk ; website = laptop-desk, phone-table, notebook-flatlay ; merchandise = mug-white, tote-terracotta, notebook-flatlay ; uniform = apron, tote-terracotta, invitation ; vehicle = page « manquant » (aucune scène) ; pattern = motif, pas de scène.
  - sans section (anciens documents) : une seule page = cards-floating, a4-sheet, mug-white ; plusieurs = trio décalé de 3 dans SCENE_ORDER.
  - le secteur (`brand-view.sector`) n'est lu par aucun renderer de page. Il influence seulement le PLAN (quelles sections de secteur sont ajoutées, par les références du worker).
- Les scènes de secteur sont des photos génériques (cuisine/café/hospitality) quelle que soit la marque ; seul l'artwork (couleur, logo) change.

## 3. Captures
Aucune nouvelle (serveur non lancé, aucune capture de charte récente trouvée). Existantes, non représentatives du rendu actuel : docs/_archives/journal/research/captures-2026-10-28/{e2e-6-studio,e2e-8-white,proto-studio-done}.png, captures-flow/05-studio.png, 06-export-modal.png. Prochaine étape pour capturer : démarrer web + stockage + worker (RESUME.md l.10), créer un projet, puis `playwright screenshot` de /studio/<id> en attendant « Charte prête ».

## 4. Diagnostic de généricité
Constat global : la structure (cadre, grille, texte, nombre de pages) est identique pour toute marque ; seules la couleur, le logo et le nom changent. Variation voulue = 3 humeurs, appliquées surtout à la couverture et à la page logo.

1. Feuille blanche + filet + petit titre en capitales + folio, imposés à tout (règle du projet) : les pages SheetFrame (tone, tokens, palette, contrast, typography, manifesto, applications) se ressemblent toutes ; 3 pages seulement (cover, clear-space, logo-page) utilisent le plein aplat FullPage. Pas de page-séparateur de section, pas de grand aplat de couleur, pas de page « mot » ou « slogan ».
2. Aucune photographie ni illustration dans les pages : la page « imagerie » dit « pas de donnée ». Les seules images sont les scènes mockup, à la même place (1 grande + 2 petites) sur toutes les pages applications. Pas de tonalité photo propre au secteur, pas de mise en scène d'ambiance.
3. Mockups choisis par section, pas par secteur ni par logo : une pâtisserie et un cabinet d'avocats reçoivent les mêmes scènes (mêmes photos hospitality). La grille de trois est fixe. Peu de variété de supports (23 scènes, dont plusieurs hospitality très proches) ; pas de scène mise en page par l'ADR-036 (affiche U-05 pas faite).
4. Typographie non expressive : titres de page en petites capitales 0,95u, échelle modulaire unique (1,25, 10 pt), spécimen « Aa » standard ; peu de très grands caractères, pas de mot de marque en hors-échelle, pas de lettrage ni d'ornements. Les pages typographie/ton/tokens sont des listes et tableaux.
5. Pas de langage graphique propre à la marque : un seul motif (grille 6x4 du logo, graine = nom, 3 types), pas de formes dérivées, de grilles de construction illustrées riches, de bandes, de pictogrammes, d'icônes, de patterns pleine page, ni de dispositions asymétriques de type planche (Pinterest). La mise en page est la même quelle que soit la forme du logo (carré, large, texte).
6. Humeur à 3 valeurs seulement (warm/strict/editorial) calculée à partir de 3 axes ; les autres types de page n'y répondent pas (seulement cover et logo-hero). Les pages répétées sont des déclinaisons de rang (palette 1/2/3, glyphes) plutôt que des compositions différentes.
7. Contenu textuel vide ou fixe : mission/vision/valeurs « à compléter » par défaut, exemples de ton vides, contacts fictifs, textes sectoriels absents ; la charte est une mise en forme de mesures (palette, contraste, zones) sans récit.
8. Sommaire à 15 pages en code, alors que les chartes réelles font 24 à 40 (ADR-038, non implémenté) : manquent logo-backgrounds, color-proportions, deliverables, grid-layout, iconography, photography, closing, minimum-size.
9. Contraintes qui aplatissent : pas de plaque ni cadre ni coin arrondi (règle), pas de police mono, dessins à proportions fixes en cqw/cqh : cela donne une cohérence mais exclut des compositions débordantes, rognées ou superposées.

Causes principales (top 5) : (1) cadre unique blanc+filet+folio sur 12 pages sur 15 ; (2) zéro photo/illustration dans les pages et mockups génériques non sectoriels ; (3) typographie non expressive (une échelle, petites capitales) ; (4) une composition par type de page, variations seulement par couleur et rang ; (5) aucun langage graphique dérivé du logo au-delà d'un motif 6x4 (et socle 15 pages au lieu de 24).

## 5. Fichiers clés
- packages/document/src/{compose,plans,slots,schema}.ts ; packages/contracts/src/charter-sections.ts ; packages/ai/src/plan/chart-plan.ts
- apps/web/src/studio/pages/{sheet,slot-grid,slot-layout,variant,section,section-words,sheet-words}.ts(x), art/{chrome,mood,motif,mark}, cover/logo-page/palette/typography/applications/visual-language.tsx
- apps/web/src/studio/mockups/{mockup-stage.tsx,artwork.ts,choices.ts} ; packages/mockup-engine/src/direct.ts ; apps/web/public/scenes/*
- docs/14_ADR_LOG.md (ADR-028, 035, 038, 045, 046), docs/16_GUIDELINE_RULES.md, docs/team/redesign/{01-da-neba,03-spec-charte-ngono}.md
