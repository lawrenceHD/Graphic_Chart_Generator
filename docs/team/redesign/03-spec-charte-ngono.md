# 03 — Spec produit : la charte Charta (Ngono, 2026-11-20)

Sources : `docs/research/2026-11-20-regles-construction-charte.md` (S), `docs/16_GUIDELINE_RULES.md` (R), ADR-028/035/036, `packages/contracts/src/charter-sections.ts`, `packages/document/src/plans.ts`. Les seuils chiffrés de S sont des avis d'agences, sauf WCAG (norme). Non vérifié : le rendu réel de chaque page (aucun lancement dans cette concertation).

## 1. Écart : synthèse vs Charta aujourd'hui
| Règle (S) | État | Preuve / manque |
|---|---|---|
| Plateforme de marque, ton | couvert | `brand-story`, `tone-of-voice` ; R4 : texte « à compléter » si inconnu |
| Logo : versions, symbole, favicon | couvert | `logo-variants`, `logo-kit/mono`, `rules/favicon.ts` ; fonds en même page que versions |
| Zone de protection en unité du logo | couvert | `logo-kit/rules/clear-space.ts`, origine dite (ADR-035) |
| Tailles min. mm et px | couvert | `measureLogo` ; seuils 25 mm/120 px et 10 mm/32 px de S non imposés |
| Interdits (6 à 12) | couvert | `DONT_KINDS` : 12 cas |
| Couleurs HEX/RVB/CMJN | couvert | `palette.tsx` (`cmykOf`) ; Pantone « à faire vérifier » (ADR-035) |
| Proportions 60/30/10 | partiel | parts mesurées (`ColorToken.share`), pas de page ni de test sur 60/30/10 |
| Contraste 4,5:1 / 3:1 | couvert | `contrast.tsx`, R3 |
| Typo : 2 familles, repli, échelle 1,25 | couvert | `section.ts` (`SCALE`, `fallbackOf`) |
| Typo : 16 px, interlignage, 45–75 car., styles nommés | partiel | niveaux à interlignage fixe ; mesure de ligne et noms de styles non vérifiés |
| Grille et mise en page | partiel | `grid-layout` rangé dans `stationery` (`GROUPED`), pas de page propre |
| Éléments secondaires, icônes, photo | partiel | rangés dans `pattern` ; photo seulement si fournie |
| Accessibilité (taille min. de texte) | partiel | contrastes oui, taille minimale de texte non |
| Applications ≥ 10 cas | partiel | 21 scènes (`SCENES`), couverture inégale (§4) |
| Print (300 DPI, Fogra39, fond perdu) / digital (SVG, WOFF2, WebP) | absent | PDF RVB seulement ; AC-12.2 interdit « prêt pour l'impression » |
| Livrables, version, révision 12–18 mois | absent | pas de page ; version/date de couverture à vérifier |
| Volume 24–40 pages | écart | 15 pages (`STANDARD_PAGE_COUNT` = 14 + tokens) ; test `compose.test.ts` attend 15 |

## 2. Décision : sommaire cible
- **Plage 24 à 31 pages A4**, jamais plus de 40 (au-delà : refusé par le plan). Socle fixe de **24** ; +0 à +7 pages de secteur (`SECTOR_SECTIONS` moins `social-media`, promu au socle), ajoutées seulement si montrées par ≥ 25 % des références (ADR-028).
- **Une seule valeur** : `STANDARD_PAGE_COUNT = 24` (socle) ; le nombre affiché partout = `chartPlan.sections.length` du document réel (jamais écrit en dur : ICU `{count}`). Les scènes de mockup se comptent à part (« scènes »), pas dans les pages.
- **Socle obligatoire (ordre)** : 1 couverture (nom, version, date) ; 2 sommaire et mode d'emploi ; 3 plateforme ; 4 ton ; 5 logo : anatomie ; 6 logo : versions ; 7 logo : fonds *(nouvelle section `logo-backgrounds`)* ; 8 zone de protection ; 9 tailles minimales ; 10 interdits ; 11 couleurs : valeurs ; 12 couleurs : proportions et nuancier *(`color-proportions`)* ; 13 contrastes ; 14 typographie : familles ; 15 hiérarchie ; 16 grille et mise en page ; 17 motif ; 18 iconographie ; 19 style d'image ; 20 papeterie ; 21 réseaux sociaux ; 22 livrables et version *(`deliverables`)* ; 23 clôture et contact ; 24 annexe tokens.
- **Selon le secteur** : menu, emballage, signalétique, site, produits dérivés, uniforme, véhicule. Sans image fournie, la page 19 montre les règles et un cadre « à compléter » (R4, jamais de photo inventée).
- Retirer 5 entrées de `GROUPED` (`grid-layout`, `iconography`, `photography`, `closing`, `minimum-size`) ; `contents` et `homeOf` suivent.

## 3. Contenu exigé et critères (testables)
Format : **AC-C.n** Given / When / Then. Chaque page porte le folio `NN / {count}`.
- **Plan** — AC-C.1 Given une charte standard, When le plan est composé, Then `sections.length` vaut 24 sans secteur et ≤ 31 avec ; la valeur de `STANDARD_PAGE_COUNT` est la seule source (grep : aucun « 12/14/15/16/18/25 pages » dans le code, les messages et le PRD).
- **Couverture** — AC-C.2 Given une charte, When la page 1 est rendue, Then nom, « v1.0 » et date ISO y figurent (date injectée, pas `Date`).
- **Plateforme/ton** — AC-C.3 Given un champ vide (mission, valeurs), When la page est rendue, Then « à compléter » s'affiche et aucun texte inventé ; 3 à 5 adjectifs de personnalité quand fournis.
- **Versions/fonds** — AC-C.4 Given un logo, When la page 6 est rendue, Then principal, négatif, noir, blanc, + symbole si séparable, chacun nommé avec son usage ; AC-C.5 page 7 : 5 fonds (clair, sombre, couleur de marque, photo claire, photo sombre), chacun avec la version adaptée, ratio du logo ≥ 3:1 sur son fond sinon la combinaison est marquée interdite.
- **Protection** — AC-C.6 Given un logo mesuré, When la page 8 est rendue, Then la zone est exprimée en x (unité tirée d'un élément du logo, légende « x = … ») sur 4 côtés ; une valeur non mesurée est dite « convention ».
- **Tailles** — AC-C.7 Given un logo complet, When la page 9 est rendue, Then mm et px sont donnés pour le logo complet et le symbole, avec rendu à ces tailles, favicon 16 et 32 px, icône 512 px ; si le logo mesuré est plus petit que le plancher 25 mm/120 px, c'est le plancher qui s'applique (garde-fou).
- **Interdits** — AC-C.8 Given un logo, When la page 10 est rendue, Then ≥ 9 vignettes (12 cibles) transformées, barrées, légendées à l'impératif.
- **Couleurs** — AC-C.9 Given une palette, When la page 11 est rendue, Then chaque couleur principale et secondaire porte HEX, RVB, CMJN (« approximation » signalée) ; 2 à 3 primaires, ≤ 6 couleurs hors neutres, au-delà un avertissement.
- **Proportions** — AC-C.10 Given les rôles de couleur, When la page 12 est rendue, Then les surfaces sont proportionnelles et l'écart à 60/30/10 est affiché ; la proposition vaut 60/30/10 ± 5 points ou dit pourquoi elle s'en écarte.
- **Contrastes** — AC-C.11 Given toute paire texte/fond recommandée, When `contrastRatio` est calculé, Then ≥ 4,5 (texte) ou ≥ 3 (grand texte) ; une paire en échec n'est jamais « recommandée ».
- **Typo** — AC-C.12 Given la charte, When les pages 14-15 sont rendues, Then 2 familles (3 au plus), repli Arial/Georgia, 3 niveaux au moins, corps 16 px/10 pt, échelle 1,25, interlignage corps 1,5–1,7 et titres 1,1–1,3, graisses titres 600–800, mesure 45–75 caractères indiquée, styles nommés (Title-XL, Body-M).
- **Grille** — AC-C.13 Given la page 16, When rendue, Then 12 colonnes (web) et 6 (A4), gouttière 24 px, marges 16/32 px, marges A4 ≥ 1,5 cm.
- **Motif/icônes/image** — AC-C.14 Given un motif, When rendu, Then il est déterministe (graine = nom de marque) et dérivé du logo sans le déformer ; icônes sur grille carrée ; page image : règles seules si aucune photo fournie.
- **Applications** — AC-C.15 Given les pages 20-21, When rendues, Then formats exacts : carte 85 × 55 mm, post 1080 × 1080, story 1080 × 1920, bannière 1584 × 396, avatar 320 × 320, chacun avec le logo selon AC-C.4 à C.8.
- **Livrables** — AC-C.16 Given la page 22, When rendue, Then SVG, PNG, PDF listés comme livrés ; EPS et source « non fournis » tant qu'ils n'existent pas ; date, version, révision conseillée 12–18 mois ; specs print (300 DPI, Fogra39, fond perdu 3 mm, PDF/X-4) présentées comme **recommandations**, jamais comme garantie (AC-12.2).
- **Tokens** — AC-C.17 Given l'annexe, Then les tokens affichés égalent `design-tokens.json`.

## 4. Applications / mockups (≥ 10, priorisés)
P0 : 1 carte de visite (`business-cards-sage`, `cards-stack`) ; 2 papier à en-tête A4 (`a4-sheet`) ; 3 enseigne (`blade-sign-street`, `storefront-sign`) ; 4 affiche (`poster-frame-console`, ADR-036) ; 5 post et story réseaux (`phone-table`, à étendre aux formats AC-C.15) ; 6 site/écran (`laptop-desk`) ; 7 favicon et icône d'appli (rendus de `logo-page`, à faire scène).
P1 : 8 emballage (`mailer-box-blue`, `paper-bag`, `gift-box`) ; 9 tote/vêtement (`tote-terracotta`, `apron`) ; 10 mug (`mug-white`) ; 11 enveloppe + dossier (absents) ; 12 diapositive de présentation (absente).
P2 : bannière LinkedIn et avatar, signature e-mail 600 px, badge/carte recto-verso (ADR-036), véhicule, uniforme.
AC-C.18 Given une charte, When le plan est fini, Then ≥ 10 cas distincts apparaissent (au moins 7 P0 + 3 P1) et le logo reste lisible à 16 px dans la vignette de chaque cas.

## 5. Textes produit à corriger
- `docs/01_PRODUCT_MVP.md` §4 (12 pages) : réécrire avec le sommaire §2 (v5), compte tiré de `STANDARD_PAGE_COUNT`.
- `docs/team/RESUME.md` (« 16-18 ») : remplacer par « 24 à 31 ».
- `apps/web/src/studio/workspace/page-navigator.tsx` : le folio `{two(total)}` compte pages + scènes (`entries`), le commentaire cite « /25 » : compter les pages seules, mettre le commentaire à jour.
- `product.fr/en.json` : `metrics.pages` est lu du document (bon) ; ajouter « A4, 24 à 31 pages » aux fonctionnalités d'export (`pricing.feature.pdf`), garder « PDF de référence RVB » ; `feature.mockups` : citer le nombre de scènes lu dans `SCENES`, pas un chiffre écrit.
- Interdit sur l'accueil et les tarifs : « prêt pour l'impression », « charte complète » sans nombre lu du plan. Test : grep des chiffres de pages dans `messages/` = 0.

## 6. Questions ouvertes (propriétaire)
O-A : accord pour 3 nouvelles sections de contrat (`logo-backgrounds`, `color-proportions`, `deliverables`) et schéma de version suivante. O-B : le plancher 25 mm/120 px est-il imposé ou seulement conseillé ? O-C : EPS et fichier source (non produits aujourd'hui) : hors périmètre ou à livrer ?
Non-objectifs : PDF/X réel, Pantone sous licence, 40 pages pour toutes les marques.
