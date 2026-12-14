# P-007 — Visuels de marque générés par IA, niveau Pinterest

- **Date** : 2026-12-14. **Statut** : proposition, en attente de la facturation Gemini et de l'essai de phase A.
- **Concertation** : fosso (analyse de `C:\Users\KURO\Documents\Projects\branding`, 26 images distinctes, schéma),
  manga (pratiques officielles, architecture, coûts, protocole). Aucun appel payant, aucun code.
- **Décision du propriétaire (2026-12-14)** : l'IA peut intégrer le logo elle-même, risque de déformation accepté ;
  réussir du premier coup grâce à un JSON de base compilé en prompt très détaillé. À consigner en ADR (amende
  ADR-008 et ADR-043 pour ces visuels seulement ; les pages de charte restent déterministes).

## 1. Constat
- Les références (OUNJE LAGOS, Rana's, So Matcha, NOVA…) sont en partie produites par des modèles d'image récents.
  Leurs défauts visibles : texte inventé (« ABCDEFGRYFRUDEGGBHTOVWXYZ », « AFRICAN TYPE DISPLAY »), logo qui varie
  d'une case à l'autre (OUNJE, Rana's), couleurs qui dérivent entre les cases (Global Plate).
- Clé Gemini du projet : modèles `gemini-3.1-flash-image` et `gemini-3-pro-image` listés, **quota gratuit = 0**
  (vérifié le 2026-12-14). La facturation est requise.

## 2. Principes (fosso + manga)
1. **Le modèle ne génère aucun texte hors logo.** Palette, HEX, typographie, accroche : composés par Charta (SVG ou
   HTML) dans la grille. C'est la parade au premier défaut des références.
2. **Un brand board se compose case par case** avec un **verrou commun** (lumière, heure, Kelvin, grain,
   étalonnage), puis la grille est assemblée par Charta. Pas de grille entière en une image.
3. **Références numérotées et nommées** dans le prompt : image 1 = logo (copie exacte), image 2 = palette, image 3 =
   spécimen de police ; dire aussi ce qu'il ne faut pas copier. Jusqu'à 14 images (guide Google Cloud).
4. **Le JSON est la source de vérité, le prompt est de la prose** : Google recommande des phrases structurées
   (sujet, action, lieu, composition, style), pas du JSON brut. Un compilateur pur rend l'un dans l'autre.
5. **Contrôle après coup qui signale sans bloquer** : logo présent et lisible (vision), ΔE des couleurs dominantes
   (calculé par code), texte parasite (OCR).

## 3. Formats retenus (références)
| Format | Références | Clés du rendu pro |
|---|---|---|
| Brand board en grille | OUNJE, taste mood, NOVA, So Matcha, Rana's | 8-14 cases, logo héros 25-30 %, aplats de palette alternés, motif dérivé du logo |
| Collage 3×3 homogène | KIRO, RERO, FLOWIX | même lumière et étalonnage sur 9 photos, logo au centre |
| Objet héros sur fond uni | Zapby, CREATE BY ROSHAN, Cocola | ton sur ton, objet incliné 10-25°, ombre dure décollée, 85-100 mm |
| Objet au soleil dur | Opay, Bank of Baku, nalu | gobo de fenêtre, 5 000-5 500 K, flat lay à 40° |
| Humain et geste | knead, Global Plate, TONW | mains et visage coupé, logo face caméra, 50-85 mm |
| Packaging en série | Makeit, Rana's, Cocola | même sol, 4-7 formats, motif en bas, kraft mat |
| Signalétique | OUNJE, NOVA, So Matcha | enseigne ronde en drapeau, contre-plongée 3/4 |
| Textile et papeterie | Astra, Wearo, RERO | étiquettes à ficelle, étiquette tissée |
| Social et écran | Bank of Baku, Touko, NOVA | profil, fil dans un téléphone, post typographique |

## 4. Schéma du brief (brouillon v0, à figer en Zod dans `packages/ai/src/visuals/`)
- `brand` (lu dans la charte, lecture seule) : `name`, `sector` (19 secteurs du corpus), `logo` (`primary_ref`,
  `mono_light_ref`, `mono_dark_ref`, `symbol_ref`, `min_width_ratio` 0,12, `fine_detail`), `palette[]` (`hex`,
  `name`, `role`, `share`), `fonts[]`, `tagline`, `tone[]`, `pattern_ref`.
- `scene` (choisi pour le visuel) : `format`, `aspect_ratio`, `grid`, `framing` (`lens_mm`, `angle`, `dof`,
  `object_tilt_deg`, `floating`), `lighting_lock` (`type`, `direction`, `kelvin`, `shadow`), `background`
  (`kind`, `material`, `hex_from_palette`), `surfaces[]`, `props` (`allowed`, `max` 4), `human` (`presence`,
  `gesture`, `skin_and_style`), `logo_placement` (`per_surface` 1, `application`, `curvature`), `finish`
  (`grain`, `grade`), `negatives[]`.
- `output` : `aspectRatio`, `imageSize` (1K, 2K, 4K), `n`. `references[]` : `ref`, `role`, `assetHash`.
- `qa` : `logo_identical`, `no_parasite_text`, `palette_delta_e_max` (6, à calibrer), `light_consistent_across_cells`.
- `sector_defaults` : valeurs par secteur (restaurant, cosmétique, mode, finance rédigés ; 15 restants à écrire).
Le JSON complet de fosso et deux exemples remplis (brand board de restaurant, post de cosmétique) sont dans le
compte rendu de la session ; à reprendre tels quels comme point de départ du schéma Zod.

## 5. Chaîne
1. La charte fournit `brand` ; le secteur choisit `sector_defaults` ; l'utilisateur peut tout surcharger.
2. Compilateur pur et déterministe (gabarit par format, clés triées, textes de marque délimités comme données,
   test d'injection) → `{prompt, parts[], config}` ; tests « golden ».
3. Appel `generateContent` avec `imageConfig` (délai long, coût compté à chaque essai).
4. Cache sur le hash du prompt, des références, du modèle et de la configuration ; enregistrement rejouable pour la démo.
5. Contrôle après coup → `warnings[]` affichés dans le studio (« logo à vérifier »), régénération à la demande.
6. Composition par Charta : grille, textes, HEX, typographie.
7. Budget par charte décompté avant l'appel ; repli sur le modèle moins cher ou sur le rejeu.

## 6. Coûts (prix recoupés, page officielle non lue)
| Modèle | Par image (2K) | Charte de 10 visuels |
|---|---|---|
| Gemini 3.1 flash image | ≈ 0,10 $ | ≈ 1,0 $ (≈ 1,3 $ avec reprises) |
| Gemini 3 pro image | ≈ 0,13 $ | ≈ 1,3 $ (≈ 1,7 $) |
| GPT Image 2 (high) | ≈ 0,17 $ | ≈ 1,7 $ |
| FLUX Kontext max (fal) | 0,08 $ | 0,8 $ (une seule référence) |
Le mode batch de Gemini divise le prix par deux pour ce qui n'est pas interactif.

## 7. Essai avant tout développement
- 5 logos réels × 4 formats (brand board 16:9, packaging 4:5, mockup 3:2, post 1:1) = 20 cellules.
- **Phase A** : Gemini flash et pro en 2K, ≈ 4,70 $. **Phase B**, seulement si la fidélité du logo échoue : GPT
  Image et FLUX Kontext, ≈ 4,90 $. Plafond 25 $.
- Prompt compilé à la main avec un gabarit unique ; notation en aveugle 0-3 : fidélité du logo, réalisme,
  palette (ΔE), texte. Critère : médiane du logo ≥ 2 et 80 % des cellules sans déformation grave.

**Variante sans revenus (propriétaire, 2026-12-14)** : coût jugé élevé chez Gemini tant que l'app ne rapporte rien.
Option étudiée : OpenAI GPT Image en crédits prépayés (dépense plafonnée par construction). Phase A révisée :
GPT Image medium (≈ 0,04 $) et high (≈ 0,17 $) sur les 20 cellules, ≈ 4,1 $ ; Gemini flash en témoin facultatif.
Prix tiers, à relire sur la page officielle avant l'achat.

## 8. Ce qui reste au propriétaire
- Activer la facturation Google sur le projet de la clé, avec un plafond de dépense.
- Valider l'ADR qui autorise l'intégration du logo par l'IA pour ces visuels.
- Feu vert pour la phase A (≈ 4,70 $).
