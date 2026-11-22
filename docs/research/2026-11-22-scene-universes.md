# Univers des scènes de mockups : contrat du champ `universes` (2026-11-22)

> Contrat fixé avant le code (branche `comp/scene-universes`). Toute nouvelle scène
> `apps/web/public/scenes/<id>/scene.json` le respecte. Origine : une marque de voyage (GetYourGuide, « visites
> guidées ») recevait des pages « Menu et cartes » de restaurant, parce que les scènes se choisissaient par section
> de page et jamais par univers de marque.

## 1. Les deux champs, à la racine de `scene.json` (photo v1/v2 et PSD v3)

```json
{
  "id": "tote-terracotta",
  "universes": ["fashion", "retail", "culture", "education"],
  "affinity": 0.8,
  "...": "le reste du fichier ne change pas"
}
```

- `universes` : tableau non vide d'identifiants **uniques** pris dans la liste du §2, plus éventuellement `"any"`.
  - Les univers nommés sont ceux où l'objet est **emblématique** (bonus de score).
  - `"any"` = la scène peut aussi être montrée à une marque de tout autre univers (papeterie, numérique, affiche
    générique). `["any"]` seul = scène neutre ; `["tech", "any"]` = emblématique en tech, neutre ailleurs.
  - Une scène de catégorie `hospitality` (menu, serviette, marque-place, objets de table) ne porte **jamais**
    `any` et ne nomme que `restaurant`, `craft-food` ou `hospitality` (refusé par le schéma).
  - Les scènes PSD (schéma 3) peuvent porter aussi `category` (mêmes valeurs que les scènes photo).
  - Ne mettre un univers que si l'objet y existe vraiment (un menu n'existe pas chez un voyagiste).
- `affinity` : nombre de 0 à 1 (deux décimales suffisent). Force avec laquelle la scène parle de ses univers :
  1 = l'objet emblématique (menu pour un restaurant), 0,5 = plausible, 0,2 = de remplissage. Elle ordonne les
  scènes d'un même univers ; à affinité égale, l'ordre du catalogue décide.
- Les deux champs sont validés par Zod (`packages/contracts/src/mockup-scene.ts`, `SceneUniversesSchema`,
  `SceneAffinitySchema`). Ils sont optionnels dans le schéma pour les anciens fichiers de test, mais **obligatoires
  dans le catalogue** : un test d'`apps/web` échoue si un dossier de `public/scenes` n'a pas ses univers.

## 2. Les 16 univers (identifiants)

| id | Univers | Secteurs de la recherche (`REFERENCE_SECTORS`) |
|---|---|---|
| `restaurant` | Restaurant, café, boulangerie | `restaurant`, `cafe-bakery` |
| `craft-food` | Artisanat alimentaire, brasserie, épicerie fine, vin, produits agricoles | `agriculture-food-products` |
| `hospitality` | Hôtellerie, spa, réception, événement privé | `hospitality-events` |
| `travel` | Voyage, tourisme, visites, transport, logistique | `transport-logistics` |
| `tech` | Tech, SaaS, startup, numérique | `tech-startup` |
| `finance` | Finance, assurance, conseil, juridique | `finance`, `consulting-legal` |
| `health` | Santé, pharmacie, clinique | `health-clinic` |
| `education` | Éducation, associations, ONG | `education`, `ngo-community` |
| `real-estate` | Immobilier, architecture, BTP | `real-estate-construction` |
| `fashion` | Mode, streetwear, vêtements | `fashion` |
| `beauty` | Beauté, bien-être, cosmétique | `beauty-cosmetics` |
| `luxury` | Luxe, joaillerie, parfum | (aucun secteur dédié : déduit du texte) |
| `sport` | Sport, fitness | `sport-fitness` |
| `culture` | Culture, musique, médias, création | `media-music-creative` |
| `kids` | Enfance, jeu, marque ludique | `kids-family` |
| `retail` | Commerce, e-commerce, boutique | `retail-ecommerce` |

`african-brands` et `other` ne donnent pas d'univers : le texte du secteur et du brief (« Voyages et expériences »,
« visites guidées ») est alors lu par mots-clés (FR/EN). Rien de détecté : **repli neutre** (§4).

## 3. Règle de choix (module pur `chooseMockups`, `packages/mockup-engine/src/choose.ts`)

Entrée : univers (ou `null`), humeur (`luxe` | `ludique` | `sobre`, lue des axes de ton), forme du logo (`wide`
wordmark large, `square` emblème, `unknown`), catalogue. Sortie : liste ordonnée `{ sceneId, finish }`, chaque
scène une seule fois.
1. Candidates : scènes qui nomment l'univers, puis scènes `any`. Une scène qui ne nomme ni l'univers ni `any` est
   exclue (donc jamais de menu pour un voyagiste).
2. Score = affinité (+ 0,15 si la scène nomme l'univers) + 0,1 si le cadre du logo de la scène convient à sa forme
   (cadre large pour un wordmark, cadre carré pour un emblème).
3. Finition : textile → `embroidery` ; écran → `screen` ; luxe → `foil`, puis `emboss`, `deboss` ; ludique →
   `print` ; sobre → aucune finition imposée (`null` : la direction artistique `directScene` garde celle qui se lit
   sur le support). Jamais une finition que la scène ne déclare pas.
4. Pages : chaque page mockup reçoit 3 scènes jamais vues sur une page précédente, d'abord celles de la
   catégorie de sa section (emballage → `packaging`, enseigne → `signage`…), puis les meilleures restantes.
   Moins de 3 scènes neuves : la page dit que la bibliothèque n'a pas encore de mise en situation.

Univers lu dans `BrandView` : libellé d'activité (`sector`, issu de la lecture du logo) puis brief. La clé de
secteur `REFERENCE_SECTORS` est prise en premier quand elle est fournie (`SECTOR_UNIVERSE`). Humeur : `luxe` pour
l'univers `luxury` ou un ton formel (formal-casual ≤ 30) et sérieux (serious-playful ≤ 40), `ludique` si
serious-playful ≥ 60, sinon `sobre`. Forme du logo : rapport largeur/hauteur de la taille minimale mesurée
(`rules.versions.full`), ≥ 1,8 large, ≤ 1,25 carré.

## 4. Repli si aucun univers

Seules les scènes `any` (papeterie, numérique, affiche) sont proposées, dans l'ordre de leur affinité. Le repli est
explicite : la sortie porte `fallback: true`.

## 5. Ajouter une scène (ondoua)

1. Dossier neuf `apps/web/public/scenes/<id>/` (jamais un dossier existant), `scene.json` avec `universes` et
   `affinity`, catégorie juste (`hospitality` jamais `any`).
2. Le lead l'inscrit ensuite dans le catalogue (`apps/web/src/studio/mockups/scene-catalogue.ts`) et dans `SCENES`
   (`mockup-stage.tsx`) : le test de synchronisation dit lequel manque.

## 6. Ids des 27 scènes existantes

a4-sheet, apron, blade-sign-street, brochure-grey, business-cards-sage, cards-floating, cards-stack, gift-box,
invitation, laptop-desk, mailer-box-blue, menu-table, mug-stripes, mug-white, napkin-plate, notebook-flatlay,
paper-bag, phone-table, place-cards, poster-frame-console, poster-hanging, poster-held, poster-living,
stationery-dark, stationery-flatlay, storefront-sign, tote-terracotta. Leurs univers sont dans leur `scene.json`.
