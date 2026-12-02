# Charte « signature » : spécification de direction artistique (2026-11-22)

Auteur : Neba (direction artistique). Destinataires : R1 (contrats, `composeInitialDocument`, plans), R4 (builders de pages, mockups), NOÉ (scènes WebGL).
Sources : analyses de 56 chartes (lots 1 à 4, scratchpad de session, non versionnées), inventaire de notre charte (`ours.md`, même dossier), captures réelles du studio (logo de test, secteur voyage), planche de référence « un objet par page » (réf. lot-1 n° 11). Skills appliqués : `impeccable` (critique), `ux-ui-agent-skills:design-doctrine`.
Statut : proposition de direction, non implémentée. Les seuils chiffrés sont des valeurs de départ à calibrer sur `apps/web/public/corpus-logos/` ; aucun n'a été mesuré sur ce corpus.
Règle produit : aucune marque réelle ne sert d'exemple dans l'interface ni dans les textes générés. Les références citées ici sont des numéros d'analyse.

---

## 1. Diagnostic (captures du 2026-11-22)

1. Couverture (`01-page-cover.png`) : la seule page qui a une idée (nom géant + écho du logo rogné en filigrane). Elle reste orpheline : rien de ce geste ne revient ensuite.
2. Logo (`05-page-logo.png`) : feuille blanche, petit titre en capitales, une grille en croix posée sur le logo, « 1.26 : 1 ». Une mesure, pas une construction : aucune forme nommée, aucune cote, aucune forme-repère.
3. Palette (`09-page-palette.png`) : quatre colonnes de même hauteur ; la principale ne pèse pas plus que l'accent. La hiérarchie 60/30/10 n'est ni montrée ni appliquée au document.
4. Cadre unique blanc + filet + petit titre + folio sur 12 pages sur 15 : la charte se lit comme un tableau de bord, pas comme un livre de marque.
5. Applications (`15-page-mockup-3.png`, `17-page-mockup-5.png`) : gabarit fixe « 1 grande + 2 petites » ; même légende générique sur chaque page (« La marque sur ses supports… »).
6. Erreur de sens : une marque de voyage reçoit des menus, des chevalets de table et des serviettes. Les scènes sont choisies par section, jamais par secteur (`section.ts`) ; l'univers 13 mêle hôtellerie et voyage.
7. Les objets ne sont pas teintés à la marque : sac orange par hasard, boîte pétrole sans rôle, menu noir doré. Aucune règle de couleur d'objet ni de bloc de spécification (format, finition).
8. Aucune photographie de marque, aucune page favicon / icône d'application / logo sur photo / proportions / combinaisons interdites / gouvernance / fin.
9. Typographie sans échelle éditoriale : pas de chiffre géant, pas d'intercalaire, titres de page à 0,95u.
10. Cause commune : la mise en page ne lit jamais le logo (forme, densité, ratio) ; seules la couleur et le nom varient. C'est ce qu'il faut inverser.

---

## 2. Entrées qui pilotent les choix

| Clé | Valeurs | Source | État |
|---|---|---|---|
| `A` ratio du logo complet (l/h) | haut < 0,8 ; carré 0,8 à 1,6 ; large 1,6 à 3,5 ; bandeau > 3,5 | `LogoMeasure.bbox`, `LogoShape.aspect` | disponible |
| `K` nature | lockup (symbole + nom) ; wordmark ; emblème | lockup = `LogoMeasure.symbol` présent ; sinon wordmark si >= 4 composantes alignées sur 1 à 3 lignes de base, emblème sinon | à produire (logo-kit, composantes déjà calculées dans `measure.ts`) |
| `D` densité d'encre | légère < 0,22 ; moyenne ; dense > 0,45 (aire couverte / aire de la boîte) | masque de couverture de `measure.ts` | à produire (calcul trivial) |
| `T` épaisseur de trait médiane | en fraction de la hauteur du logo | transformée de distance du masque | à produire |
| `S` forme-repère | primitive (cercle, quart, carré, triangle, arc) ou silhouette brute | §3.3 | à produire |
| `M` humeur | warm / strict / editorial | `moodOf(axes de ton)` | disponible |
| `U` univers | 15 univers (§5.1) | `brand-view.sector` → table secteur vers univers | table à produire ; secteur disponible |
| Palette | primaire, accent, neutre clair, neutre sombre, échelles | color-engine | disponible |
| Textes | mission, vision, valeurs, exemples de ton | saisie | disponible, souvent vide |

Règle de vide : un texte absent n'est jamais inventé. La page affiche la structure et un appel « à compléter » au même gabarit, une seule fois par page.

---

## 3. La signature dérivée du logo (répétée sur toutes les pages)

Cinq mécanismes, calculés une fois par marque (fonction pure, graine = nom de la marque via PRNG injecté ; pas de `Math.random`), stockés dans le document (`tokens.signature`, à ajouter au schéma par R1), rendus par R4.

### 3.1 Filigrane coupé par le bord
- Source : le symbole si `K` = lockup ou emblème ; le logo complet si wordmark de 1 à 2 lignes ; la première ligne seule si wordmark sur 3 lignes ou plus.
- Taille : hauteur = 1,4 x hauteur de page (intercalaires, couverture, fin) ; 0,9 x (pages blanches où il est autorisé).
- Coupe : 30 à 45 % de la forme hors page. Coin d'ancrage = `index de chapitre mod 4` (bas-droite, haut-droite, bas-gauche, haut-gauche), pour que le geste tourne d'un chapitre à l'autre.
- Couleur : ton sur ton. Sur aplat primaire : primaire mélangée à 14 % vers le neutre clair (OKLCH, L seulement). Sur blanc : neutre sombre à 5 % d'opacité. Sur sombre : neutre clair à 7 %.
- Contraste : le texte est mesuré contre le fond ET contre la couleur du filigrane ; il doit passer AA (4,5:1 texte courant, 3:1 >= 24 px) contre les deux. Sinon le filigrane est décalé jusqu'à libérer la zone de texte, puis supprimé.
- Pages : couverture, intercalaires, fin, page manifeste. Jamais sur les pages de mesure (construction, protection, palette).

### 3.2 Motif par répétition du symbole
- Cellule = boîte du symbole + marge `g` = zone de protection mesurée (`clearSpace`) x 0,5.
- Pavage selon `A` : carré → damier avec rotations 0/90/180/270 (une rotation par case, tirée par la graine) ; large → appareil en briques décalé de 50 % ; haut → colonnes décalées de 50 % ; bandeau → ruban (une seule rangée répétée, sans rotation).
- Échelle selon `D` : dense → symbole à 0,45 de la cellule ; moyen → 0,6 ; léger → 0,8 (un logo léger supporte la grande taille sans masse noire).
- Rotations interdites si le symbole contient des lettres lisibles (wordmark, monogramme) : la lettre ne se retourne pas. Dans ce cas, seulement translation et alternance de deux couleurs de la palette.
- Trois variantes de couleur (2 couleurs chacune, jamais plus) : primaire sur neutre clair, neutre clair sur primaire, accent sur neutre sombre. Chaque paire doit passer 3:1 (élément graphique, WCAG 1.4.11).
- Usages : page motif, bande des intercalaires (3.4), doublure d'enveloppe, papier de soie, fond de story, verso de carte, quatrième de couverture.

### 3.3 Forme-repère extraite du logo
- Candidats : composantes connexes du logo (ou du symbole). Score = aire x (1 - rectangularité), où rectangularité = aire / aire de la boîte. On garde la composante la plus singulière (un point, une courbe, un arc, un zigzag) plutôt qu'une lettre droite.
- Approximation : si une primitive (cercle, quart de cercle, demi-cercle, carré, triangle) épouse la composante avec un écart d'aire < 8 %, on garde la primitive ; sinon on garde la silhouette brute, recadrée, jamais redessinée.
- Usages fixes : puce de titre de page (hauteur = cap-height du titre), conteneur du folio, masque de recadrage d'une photo par chapitre (photographie, logo sur photo), repère de la règle sur la page construction (« forme-repère »), sticker et pastille dans les mockups.
- La page construction (§4, p. 8) montre l'extraction : composante d'origine, primitive, cote.

### 3.4 Bande de couleur en onglet
- Principe : l'onglet de dictionnaire. Une bande pleine collée au bord extérieur de la page (bord de page, pas bordure d'une carte : la règle « pas de bordure colorée d'un seul côté » vise les composants, pas le massicot).
- Intercalaire : bande pleine hauteur de 1 colonne (1/12 de la largeur), remplie du motif 3.2.
- Page de contenu : bande de 1/48 de largeur, hauteur = hauteur de page / nombre de chapitres, position verticale = rang du chapitre. Feuilleter le PDF montre l'onglet qui descend.
- Couleur : primaire sur pages blanches ; neutre clair sur aplat primaire ; primaire sur sombre si contraste >= 3:1 contre le neutre sombre, sinon accent.

### 3.5 Numérotation
- Chapitres 01 à 06 (§4). Folio au format `chapitre.page` (`02.4`), chiffres tabulaires, dans la forme-repère (3.3) si c'est une primitive fermée, sinon nu.
- Intercalaire : chiffre géant (§4.2) coupé par le bord bas de 12 à 20 %, même famille que les titres.
- Le même chiffre revient en petit dans l'onglet (3.4) et dans le sommaire.

---

## 4. Système éditorial

### 4.1 Cadres de page et rythme
Trois cadres, tous tirés de la palette (le blanc pur `#FFFFFF` constant de `sheet.tsx` est remplacé par le neutre clair de la marque) :
- **Blanc** : neutre clair, texte neutre sombre. Pages de mesure et de règle.
- **Aplat** : primaire plein cadre. Couverture, intercalaires, pages-manifeste. Texte : l'encre (neutre sombre ou neutre clair) qui passe 4,5:1 contre la primaire ; si aucune ne passe pour le texte courant, l'aplat ne porte que du texte >= 24 px (3:1), et le texte courant passe en page blanche.
- **Sombre** : neutre sombre. Spécimen typographique, une page d'objet sur trois maximum, « Brand in action », fin.

Rythme (vérifiable par un test sur la séquence des cadres) :
- Jamais deux aplats consécutifs ; jamais plus de 3 pages blanches consécutives.
- Cible de répartition sur le document : environ 55 % blanc, 30 % aplat, 15 % sombre : le document lui-même applique les proportions de couleur qu'il enseigne (p. 16).
- Si la primaire est très claire (L OKLCH > 0,85) : les aplats deviennent sombres et la primaire passe en onglet et en motif.

### 4.2 Échelle typographique
Unité : hauteur de page `H` (A4 paysage 210 mm ; portrait : même échelle sur la largeur). Corps courant = 1,6 % H (environ 9,5 pt). Ratio selon `M` : strict 1,25 ; warm 1,333 ; editorial 1,5.

| Rôle | Taille | Famille | Règle |
|---|---|---|---|
| Légende, spécification | 0,8 corps | texte, capitales espacées +6 % | 1 ligne |
| Corps | 1 | texte | 45 à 65 caractères par ligne |
| Chapeau | ratio^2 | texte | 2 à 3 lignes max |
| Titre de page | >= 2,5 corps (ratio^4 en strict) | titre | un mot en italique (4.3) |
| Titre d'intercalaire | 9 à 12 % H | titre | 1 à 2 mots, peut déborder la colonne |
| Chiffre géant | 55 à 65 % H | titre, chiffres tabulaires | coupé par le bord bas |

Le titre de page actuel (petites capitales 0,95u) devient l'étiquette de rubrique au-dessus du titre, pas le titre.

### 4.3 Titre en italique d'un mot
- Chaque titre de page contient exactement un mot en italique : le nom de l'objet de la page (« La *palette* », « Le logo sur *photographie* »). Le mot est marqué dans les clés i18n (balise `<em>` ICU), FR et EN.
- Si la famille de titre n'a pas d'italique dans le catalogue : italique de la famille de texte ; si aucune n'en a, contraste de graisse (light contre bold) sur le même mot. Jamais de faux italique (oblique de synthèse).

### 4.4 Colonnes
- Grille 12 colonnes (déjà là, ADR-045). Gabarit de base des pages blanches : colonne de texte 3/12 à gauche, démonstration 8/12 à droite, 1 colonne de respiration. Variante miroir sur une page de contenu sur deux d'un même chapitre.
- Texte long (manifeste, gouvernance) : 2 colonnes de 4/12.
- Une page = un message : une démonstration dominante (>= 50 % de la surface utile). Pas de cartes de taille égale côte à côte, sauf matrices de règles (interdits, fonds).

---

## 5. Socle de pages (32 pages par défaut)

Six chapitres. Mode compact (option du plan, 24 pages) : les intercalaires fusionnent avec la première page de leur chapitre (moitié gauche aplat + chiffre géant, moitié droite contenu) et les objets passent à 3.
Notation des compositions : **a / b / c**, puis la règle qui choisit. « Disp. » = données disponibles, « À prod. » = à produire.

**1. Couverture** (aplat). Nom, « Charte graphique », édition et date, logo.
Disp. : tout. Compositions : a) nom géant + filigrane coupé (actuel `giant`) ; b) coupe 7/12 aplat, 5/12 motif ; c) objet phare de l'univers teinté, pleine page, titre en surimpression.
Règle : `M` warm → a ; strict → b ; editorial → c si une scène d'objet de l'univers existe, sinon a.

**2. Sommaire** (blanc). Six chapitres numérotés, sous-titres, folios.
Compositions : a) liste à droite, chiffre du chapitre en titre ; b) six blocs en escalier suivant la position de l'onglet (3.4). Règle : `A` large ou bandeau → a ; sinon b.

**3. Intercalaire 01 Marque** (aplat). Chiffre géant, titre, filigrane, bande onglet.
Compositions (communes aux 6 intercalaires) : a) chiffre en bas à gauche, titre au-dessus ; b) chiffre à droite coupé par le bord droit, titre en bas à gauche ; c) chiffre en contour (trait = `T`) sur le motif plein cadre.
Règle : alterner a, b, a, b… ; c seulement si `D` léger (un motif dense sous un chiffre en contour devient illisible).

**4. Manifeste** (aplat ou blanc). Mission, vision, valeurs (3 à 5).
Disp. : saisie. Compositions : a) phrase de mission en titre d'intercalaire, valeurs en colonne ; b) valeurs en mots géants empilés, un en italique. Règle : mission <= 90 caractères → a ; sinon b. Vide → structure + « à compléter ».

**5. Ton de voix** (blanc). Curseurs entre deux pôles (4 axes), 3 phrases « on dit / on ne dit pas ».
Disp. : axes, exemples saisis. Compositions : a) curseurs pleine largeur, le repère du curseur = forme-repère ; b) curseurs à gauche, deux colonnes de phrases opposées à droite. Règle : exemples saisis → b ; sinon a.

**6. Intercalaire 02 Logo.**

**7. Logo principal** (aplat ou blanc). Logo seul, grand, version principale, une phrase de sens si saisie.
Compositions : a) logo centré-décalé (axe à 5/12) sur aplat ; b) logo sur blanc, coupe du filigrane en arrière-plan ; c) logo sur la bande de motif. Règle : `D` dense → a (une masse forte tient l'aplat) ; léger → b ; `A` bandeau → c.

**8. Construction et forme-repère** (blanc). Composantes nommées, cotes en fractions de `x` (hauteur de référence), extraction de la forme-repère (3.3).
Disp. : bbox, symbole, `clearSpace.x`. À prod. : composantes nommées, primitive. Compositions : a) logo sur grille de `x` avec cotes ; b) trois étapes (composante, primitive, forme-repère) en séquence horizontale ; c) éclaté : chaque composante à distance de sa place. Règle : lockup → a ; wordmark → b (la forme-repère est la seule « construction » honnête d'un mot) ; emblème → c.

**9. Zone de protection et tailles minimales** (blanc). Existant (`clear-space.tsx`), réécrit à l'échelle 4.2 ; taille mini en px et mm pour chaque version.
Règle : inchangée ; ajout de la forme-repère comme marqueur de coins.

**10. Versions et fonds** (blanc). Logo sur 4 fonds de la palette + noir et blanc ; chaque tuile porte son ratio de contraste mesuré.
Compositions : a) 2 x 3 tuiles ; b) bandes pleine largeur (actuel `bands`). Règle : `A` large ou bandeau → b ; sinon a.

**11. Logo sur photographie** (sombre). Logo posé sur 3 photos d'illustration de l'univers : une réussie, deux refusées (fond chargé, contraste < 3:1).
À prod. : choix de la zone calme (variance de luminance minimale sur une grille 8 x 8), mesure du contraste local. Photos : fonds de scènes de la bibliothèque, légende obligatoire « Image d'illustration, non fournie par la marque ».
Compositions : a) une grande + deux petites barrées ; b) trois égales (exception admise : matrice de règle). Règle : a par défaut.

**12. Favicon et icône d'application** (blanc + aplat). Rendu à 16, 32, 180 et 512 px, dans un onglet de navigateur et sur un écran d'accueil.
Source : symbole ; sinon première composante du wordmark (lettre recadrée du vrai logo, jamais redessinée), marquée « proposition à valider ». Taille de l'élément dans l'icône : 62 % du côté. Compositions : a) échelle des tailles + écran ; b) onglet de navigateur sur aplat. Règle : lockup ou emblème → a ; wordmark → b, avec l'avertissement.

**13. Usages interdits** (blanc). 6 à 9 cas montrés, jamais listés : étiré, tourné, recoloré hors palette, ombre, contraste < 3:1, fond chargé, détouré dans une forme, réarrangé.
Existant `do-dont.tsx` (14 cas) : on en garde 9 au plus, ceux qui s'appliquent à `K` (pas de « réarranger le lockup » pour un emblème).

**14. Intercalaire 03 Couleur.**

**15. Palette et rôles** (blanc). Aplats à surfaces proportionnelles aux rôles (la primaire occupe 60 % de la largeur), nom, rôle, HEX, RVB, CMJN, échelle de teintes.
Compositions : a) bandes verticales proportionnelles ; b) bloc primaire en L + trois carrés. Règle : `M` strict → a ; sinon b. Correction du défaut n° 3 : plus jamais quatre colonnes égales.

**16. Proportions 60/30/10** (aplat ou blanc). Barre de ratio + une maquette de page de la marque répartie selon le ratio.
Données : rôles disponibles ; ratio par défaut 60 neutre clair / 30 primaire / 10 accent si la primaire est saturée (chroma OKLCH > 0,15), 60 primaire / 30 neutre / 10 accent sinon. Compositions : a) barre + maquette ; b) anneau + maquette. Règle : `A` carré ou emblème → b ; sinon a.

**17. Combinaisons autorisées et interdites** (blanc). Matrice texte / fond avec ratio mesuré ; les paires < 4,5:1 sont barrées pour le texte courant, < 3:1 pour tout.
Existant `contrast.tsx` : on garde le calcul, on ajoute l'état « interdite » visuel (croix + mot, pas la couleur seule).

**18. Intercalaire 04 Typographie.**

**19. Spécimen** (sombre). « Aa » géant, alphabet, chiffres, graisses, origine de la fonte (ADR-047).
Compositions : a) Aa géant coupé par le bord + colonne de graisses ; b) mot de la marque en hors-échelle (le nom en titre) + alphabet. Règle : nom <= 8 caractères → b ; sinon a.

**20. Hiérarchie appliquée et grille** (blanc). L'échelle 4.2 appliquée à un texte rédigé de la marque (sa mission, pas du faux texte), grille 12 colonnes visible en filets.
Données : échelle, textes. Composition unique ; si mission vide, le texte d'exemple est le contenu de la charte elle-même (titre et chapeau de la page 4), jamais un texte inventé.

**21. Intercalaire 05 Langage graphique.**

**22. Motif dérivé** (aplat). Motif 3.2 en pleine page + les trois variantes de couleur + la cellule cotée.
Compositions : a) pleine page + bande de trois variantes ; b) motif coupé en diagonale par un aplat. Règle : `D` dense → a ; sinon b.

**23. Iconographie** (blanc). 8 pictogrammes de l'univers, redessinés à l'épaisseur `T` du logo et à la terminaison du logo (ronde si la forme-repère est courbe, carrée sinon), sur la grille de 24.
À prod. : liste de 8 sujets par univers ; base : la bibliothèque d'icônes déjà utilisée par l'app (trait réglable). Règle : grille 4 x 2, icônes en neutre sombre, une seule en primaire (l'icône de l'activité principale).

**24. Photographie étalonnée** (blanc). Règles d'étalonnage (§5.4) appliquées à 3 photos d'illustration, avec avant / après.
Compositions : a) une photo pleine hauteur masquée par la forme-repère + deux réglages ; b) trois photos, curseurs d'étalonnage dessous. Règle : forme-repère primitive fermée → a ; sinon b. Légende d'illustration obligatoire.

**25. Intercalaire 06 Applications.**

**26 à 29. Objets, un par page** (blanc ou aplat, un sombre au plus). Quatre objets par défaut (3 à 6), choisis par §5.1. Voir §5.2 et §5.3.

**30. Brand in action** (sombre ou aplat). Composition d'ensemble : 5 à 7 objets de l'univers dans une même scène, avec le motif sur au moins un support.
À prod. : une scène « à plat » multi-surfaces par univers (base existante : `stationery-flatlay`, 4 surfaces). En attendant : mosaïque asymétrique 7/12 + 5/12 de deux objets déjà rendus et d'une bande de motif, titre géant ; pas de grille de quatre cases égales.

**31. Gouvernance et livrables** (blanc). Qui valide (champ saisi), contact du gardien de la marque, version et date, liste des fichiers livrés (pack logo, tokens, polices).
Disp. : version, date, tokens. À prod. : champs « gardien » et « contact » (saisie facultative ; vide → structure + « à compléter »). La page `tokens` actuelle devient une annexe facultative, hors comptage.

**32. Fin** (aplat ou sombre). Quatrième de couverture : logo réduit, motif ou filigrane, version.
Compositions : a) miroir de la couverture choisie ; b) motif plein cadre + logo en réserve. Règle : couverture a → b ; b ou c → a.

---

## 5.1 Univers vers objets (taxonomie lot-4 §b, corrigée)

On reprend les 14 univers de lot-4 §b et on **scinde le 13** : la confusion hôtellerie / voyage est la cause directe de la capture `17-page-mockup-5.png`.

| Univers | Objets prioritaires (scène existante en gras) | À produire en priorité |
|---|---|---|
| 1 Restauration, café, boulangerie | **menu-table, napkin-plate, paper-bag, apron, mug-white, storefront-sign** | gobelet à emporter, sachet à pain |
| 2 Tech, SaaS | **laptop-desk, phone-table, mailer-box-blue** | sweat brodé, badge + cordon, autocollants |
| 3 Luxe, joaillerie, parfum | **gift-box, invitation** | papier de soie, sac rigide à cordon, écrin |
| 4 Mode, e-commerce vêtement | **tote-terracotta, paper-bag** | étiquette textile suspendue, tee-shirt porté, boîte d'expédition |
| 5 Beauté, bien-être | **gift-box, mailer-box-blue** | flacon, tube, pot |
| 6 Santé | **a4-sheet, laptop-desk** | sac de pharmacie, blouse brodée |
| 7 Éducation, associations | **brochure-grey, a4-sheet, tote-terracotta** | tee-shirt bénévole, bannière, badge |
| 8 Immobilier, BTP | **storefront-sign, blade-sign-street, poster-frame-console** | casque de chantier, panneau « à vendre », véhicule utilitaire |
| 9 Finance, conseil | **stationery-dark, cards-floating, a4-sheet** | dossier à rabat, carte bancaire, carnet |
| 10 Sport, jeunesse | **tote-terracotta** | gourde, tee-shirt technique, sac de sport |
| 11 Artisanat, épicerie fine, vin | **paper-bag, apron** | étiquette de bouteille (surface de révolution), caisse bois, bocal |
| 12 Culture, événementiel | **invitation, place-cards, poster-frame-console** | billet, pass, affiche d'abribus |
| 13a Hôtellerie, spa | **menu-table, gift-box, napkin-plate** | carte-clé, peignoir brodé, savon emballé |
| 13b Voyage, tourisme, expériences | **phone-table, notebook-flatlay, tote-terracotta, blade-sign-street** | étiquette de bagage, billet / pass d'activité, pancarte d'accueil, casquette, gourde, sticker de valise |
| 14 Enfance, jeu | **mug-white** | stickers, sac à dos, boîte de jeu |

Règle de sélection (pure, testable, dans `section.ts` ou un module voisin) :
1. `U` ← secteur. Secteur inconnu → univers « générique » (carte, papier à en-tête, tote, écran) ET avertissement dans la page : « Secteur non renseigné : objets génériques ».
2. Score de chaque objet de `U` = adéquation de forme + priorité de l'univers. Adéquation : `A` large ou bandeau → objets à zone large (enseigne, flanc de véhicule, ruban, étiquette de bouteille, bandeau d'écran) ; carré ou emblème → pastille, tampon, broderie poitrine, étiquette ronde, icône ; haut → étiquette suspendue, totem, flacon.
3. Toujours un objet d'identité (carte de visite ou équivalent de l'univers : carte-clé, badge, billet) en premier ; puis les 3 meilleurs scores, jamais deux objets de la même famille (deux boîtes, deux papiers).
4. Une scène hors univers n'est jamais choisie pour combler un manque : on rend moins de pages (minimum 3) plutôt qu'un menu pour une marque de voyage.
5. Finition selon `M` et l'univers : luxe → dorure ou gaufrage ; textile → broderie ; ludique ou jeunesse → impression ; artisanat → tampon ou letterpress (finitions à produire, lot-4 §c) ; strict → impression ou sérigraphie mate.

## 5.2 Objet teinté à la couleur de marque
- Le corps de l'objet prend la primaire (rôle « 60 » de l'objet) ; le logo passe en réserve dans l'encre qui obtient >= 3:1 contre la primaire (neutre clair en priorité) ; les accessoires (anse, cordon, bouchon) prennent le neutre sombre ou l'accent.
- Un objet sur quatre au plus est neutre (blanc ou sombre) avec logo en primaire : il sert de contrepoint, il n'est pas la règle.
- Rendu : recoloration de l'albédo de l'objet qui garde la luminance de la photo (remplacer teinte et chroma en OKLCH, garder L) dans le masque de surface. Faisabilité à confirmer par NOÉ (masques d'objet entier, pas seulement de la zone logo) ; hors de mon périmètre d'exécution.
- Fond de page de l'objet : blanc si l'objet est primaire ; aplat primaire si l'objet est neutre (inversion, pas d'objet orange sur aplat orange).

## 5.3 Page d'objet
- Un objet par page, objet >= 60 % de la largeur utile, jamais rogné de plus de 10 %. Mise en scène : packshot détouré à ombre douce si `M` strict ; en situation (scène) si warm ; recadrage serré sur la finition (macro) si editorial.
- Bloc de spécification (colonne 3/12, légende 0,8 corps) : **Nom** ; **Format** (mm) ; **Support / matière** ; **Finition** ; **Version du logo** ; **Couleur** (rôle + HEX) ; **Pourquoi cet objet** (une phrase tirée de l'univers, i18n). Données : finition, couleur, version déjà fournies par `directScene` ; format et matière à ajouter à `scene.json` (`format: { w, h, unit }`, `material`).
- Titre de page avec un mot en italique : « Le *billet* d'activité ». La légende générique actuelle est supprimée.

## 5.4 Étalonnage photo (mockups, logo sur photo, photographie)
- Un étalonnage par marque, identique sur toutes les images du document (cohérence de campagne).
- Ombres teintées vers la teinte du neutre sombre (mélange 15 %) ; hautes lumières vers le neutre clair (10 %) ; saturation des couleurs hors marque plafonnée à 60 % ; la primaire est la seule couleur pleinement saturée de l'image.
- Par humeur : warm → chaud, lumière rasante latérale ; strict → désaturé, lumière diffuse ; editorial → duotone neutre sombre / primaire sur la page photographie seulement.
- Implémentation : filtre SVG (`feColorMatrix` + `feComponentTransfer`) pour les pages, passe de post-traitement dans le shader pour les scènes WebGL. Le PDF doit sortir le même rendu (à vérifier à l'export).

---

## 6. Ce qu'il ne faut pas faire
1. Choisir une scène par section sans regarder l'univers ; combler un univers vide avec des objets d'un autre univers.
2. Le gabarit « 1 grande + 2 petites » sur toutes les pages d'applications ; une légende identique sur plusieurs pages.
3. Quatre colonnes ou cartes de même taille pour des choses de poids différent (palette, valeurs).
4. Un même cadre blanc + filet + petit titre sur toute la charte ; deux aplats de suite ; plus de trois pages blanches de suite.
5. Un texte posé sur un aplat ou un filigrane sans mesure de contraste contre les deux ; un ratio affiché qui n'a pas été calculé.
6. Redessiner, déformer, recolorer hors palette ou tourner un logo qui contient des lettres ; inventer un monogramme : on recadre le vrai logo et on le marque « à valider ».
7. Inventer une mission, des valeurs, des chiffres, un témoignage, un contact ; afficher du faux texte.
8. Présenter une image générée ou de bibliothèque comme une photo de la marque : légende « image d'illustration » obligatoire.
9. Citer ou imiter une marque réelle comme exemple dans le produit.
10. Un objet primaire sur un fond primaire ; plus de deux couleurs dans un motif ; une deuxième couleur saturée concurrente de la primaire dans une photo.
11. Le faux italique de synthèse ; plus d'un mot en italique par titre ; un titre de page qui n'est que du corps en gras.
12. Bordure colorée d'un seul côté sur un bloc ou une carte (la bande-onglet est un bord de page, pas une bordure de composant) ; ombres sur chaque boîte ; emoji.
13. Ajouter des pages pour atteindre un nombre : une page sans contenu propre est retirée (pas de page « rien de plus »).

---

## 7. Répartition proposée et points ouverts
- R1 : `tokens.signature` (filigrane, motif, forme-repère, onglet, numérotation) dans le schéma ; plan de 32 pages et mode compact ; table secteur vers univers ; textes i18n avec mot en italique.
- logo-kit (propriétaire à désigner) : `K`, `D`, `T`, forme-repère, zone calme sur photo.
- R4 : cadres et rythme, échelle 4.2, intercalaires, pages 8, 11, 12, 16, 22, 23, 24, 30, 31, 32 ; page d'objet unique avec bloc de spécification ; étalonnage SVG.
- NOÉ : recoloration d'objet entier, étalonnage dans le shader, scènes 13b en premier (6 objets), puis scène « à plat » par univers.
- Non vérifié : seuils `A`, `D`, rectangularité et 8 % d'écart de primitive (à calibrer sur `corpus-logos`) ; faisabilité de la recoloration d'objet entier ; rendu PDF des filtres SVG ; contraste réel des aplats pour chaque marque du corpus (le calcul existe, il n'a pas été lancé pour ce document).
- Risque : l'audace (chiffres géants, filigrane, motif) peut nuire à la lisibilité ; la règle de contraste double (3.1) et la limite d'un aplat sur deux sont les garde-fous. Revue de Kouam (accessibilité) demandée avant implémentation.
