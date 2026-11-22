# Contrat `LogoMeasures` (R1 vers manga, 2026-11-22)

Auteur : R1 (contrats et document). Lecteur : manga (logo-kit). Source : `docs/research/2026-11-22-charte-signature.md` §2 et §3.
Emplacement du code : `packages/contracts/src/logo-measures.ts` (branche `comp/r1-signature-32`), exporté par `@app/contracts`.
Consommateur : `composeInitialDocument` (packages/document), qui choisit cadres, compositions et signature. logo-kit PRODUIT une valeur de ce type ; document ne l'importe jamais de logo-kit (contracts seulement).

## Forme (Zod, `.strict()`, tout champ facultatif)

Toutes les longueurs sont des fractions sans unité ; les boîtes sont normalisées dans la boîte du logo complet (0 à 1).

| Champ | Type | Sens | Défaut si absent |
|---|---|---|---|
| `ratio` | nombre > 0, <= 50 | `A` : largeur / hauteur du logo complet (`LogoMeasure.bbox`) | `1` (carré) |
| `nature` | `'lockup' \| 'wordmark' \| 'emblem'` | `K` : symbole + nom ; nom seul ; emblème (nom dans la forme) | `'wordmark'` |
| `wordmarkLines` | entier 1 à 6 | lignes de base du nom (source du filigrane §3.1) | `1` |
| `legibleLetters` | booléen | le symbole contient des lettres lisibles : aucune rotation du motif (§3.2) | `true` (prudent) |
| `inkDensity` | nombre 0 à 1 | `D` : aire couverte / aire de la boîte (masque de `measure.ts`) | `0.33` (moyenne) |
| `strokeWeight` | nombre > 0, <= 0.5 | `T` : épaisseur médiane du trait / hauteur du logo | `0.08` |
| `clearSpace` | nombre > 0, <= 1 | `clearSpace.x` / hauteur du logo (marge du motif = 0,5 x) | `0.25` |
| `landmark` | objet (ci-dessous) | `S` : forme-repère §3.3 | `{ kind: 'silhouette', closed: false }` |
| `calmZone` | boîte normalisée | zone calme pour le logo sur photo (variance de luminance minimale, grille 8 x 8), dans le repère de la photo | absente : coin bas-gauche décidé par le rendu |

`landmark` :
- `kind` : `'circle' | 'quarter-circle' | 'half-circle' | 'square' | 'triangle' | 'arc' | 'silhouette'` (primitive si écart d'aire < 8 %, sinon `silhouette`).
- `closed` : booléen (primitive fermée : le folio s'y loge, la photo s'y masque).
- `box` (facultatif) : boîte de la composante d'origine, normalisée dans la boîte du logo.
- `path` (facultatif) : chemin SVG de la forme, normalisé dans une boîte de 100 (`keyShape.path`), 2 000 caractères au plus, commandes et nombres seulement.

Boîte normalisée : `{ x, y, width, height }`, chaque valeur dans [0, 1], `x + width <= 1`, `y + height <= 1`, `width > 0`, `height > 0`.

## Classes dérivées (fonctions pures, contracts)

- `ratioClass(ratio)` : `'tall'` < 0,8 ; `'square'` 0,8 à < 1,6 ; `'wide'` 1,6 à 3,5 ; `'banner'` > 3,5.
- `densityClass(inkDensity)` : `'light'` < 0,30 ; `'dense'` > 0,55 ; `'medium'` sinon (calibrés sur 79 logos réels).
- `resolveLogoMeasures(input?: unknown)` : valide par Zod, remplit les défauts ; une entrée invalide donne les défauts complets (jamais d'exception) et `defaulted: true`.

Seuils non calibrés sur `apps/web/public/corpus-logos/` (spec §7).

## Ce que logo-kit doit fournir

Une fonction (nom au choix de manga, par exemple `logoMeasures(svg, rasterizer)`) qui retourne `Result<LogoMeasures, MeasureError>` ; tout champ non calculable est OMIS (pas de valeur inventée) : le document applique le défaut et le dit.
