# v4 · SEO et performance de l'accueil (lot 1)

Rôle : seo-specialist. Date : 2026-12-14. Remplace `03-seo.md` §2, §3, §4 (`/`), §5 (`/`) et §7 pour l'accueil v4 ; le reste de `03-seo.md` (locale par cookie, canonical sans hreflang, sitemap, robots) reste vrai. Skills `nextjs-turbopack` et `web-perf` : non invocables depuis cet agent (pas d'outil Skill) ; le bâtisseur du lot 2 les applique.

## 1. Constats vérifiés dans le code

- Locale par cookie, pas de segment d'URL : un canonical auto-référent, pas de hreflang (inchangé). Googlebot indexe le FR ; l'EN reste non indexable.
- `buildPageMetadata` (`src/lib/seo.ts`) gère canonical, OG, Twitter ; `page.tsx` passe `image: '/og/home.png'` **sans `imageAlt`** et **`apps/web/public/og/` n'existe pas** : l'OG pointe aujourd'hui vers un 404.
- `buildHomeJsonLd` est déjà honnête (Organization, WebSite, SoftwareApplication offre 0 EUR, FAQPage lue sur les mêmes clés que la FAQ affichée). Deux défauts : `WebSite.inLanguage: 'fr'` figé ; `featureList` lue sur `homePage.inside.blocks.*` (section qui peut disparaître en v4).
- `layout.tsx` précharge déjà Bricolage Grotesque et Geist (latin) via `next/font/local` : à conserver.
- `PLANS` : `free` disponible, `pro` (15 EUR) et `agency` (49 EUR) `available: false`, prix à valider.

## 2. Positionnement et requêtes

Cible payante : designers et studios freelance. Entrée gratuite : fondateurs. Le SEO suit l'intention « j'ai un logo client, je dois livrer une charte vite », sans cacher l'essai gratuit.

| Rôle | FR | EN |
|---|---|---|
| Principale (h1/title/lead) | charte graphique, générateur de charte graphique | brand guidelines generator |
| Designers (h2 livrables/tarifs) | charte graphique à partir d'un logo, livrable client, gagner du temps de production | brand guidelines from a logo, client deliverable |
| Livrables (h2/h3) | kit logo SVG PNG, palette et contrastes WCAG, jetons CSS Tailwind, design tokens JSON DTCG | logo kit SVG PNG, WCAG contrast, design tokens, DTCG JSON |
| Secondaires (une fois chacune) | mockups de marque, charte graphique PDF | brand mockups, brand guidelines PDF |

Règles : un terme principal par page ; chaque variante apparaît dans un titre ou une phrase réelle, jamais en liste de mots-clés ; pas de « n°1 », « meilleur », « en 30 secondes » (aucune durée non mesurée), pas de chiffre. « Design tokens » seulement là où les jetons sont réellement livrés (CSS, Tailwind, JSON DTCG, déjà annoncés). Les requêtes informationnelles (« qu'est-ce qu'une charte graphique ») restent hors accueil.

## 3. Title et meta description (longueurs mesurées)

Title <= 60, description <= 155 (mesure par `${#s}`).

| | Texte | Car. |
|---|---|---|
| FR title | `Charta · Charte graphique depuis un logo, pour designers` | 57 |
| EN title | `Charta · Brand guidelines from a logo, built for designers` | 59 |
| FR desc | `Déposez un logo : Charta calcule la charte graphique en pages A4 paysage, kit logo SVG/PNG, contrastes WCAG mesurés et jetons CSS. Essai sans compte.` | 151 |
| EN desc | `Drop a logo: Charta builds the brand guidelines as A4 landscape pages, SVG/PNG logo kit, measured WCAG contrasts and CSS tokens. Try it without an account.` | 155 |

Le format « Charta · … » inverse l'actuel « … · Charta » : voulu (marque + intention dans les 60 premiers caractères). La desc EN est à la limite : toute retouche doit retirer des caractères. Si le titre h1 du hero change, ces textes ne changent pas.

## 4. Plan Hn (un seul h1)

h1 : « La charte, hors du temps de production. » (EN à rédiger par le copy, même sens). Il ne contient pas « charte graphique » : le lead (`<p>` juste après) doit l'écrire en toutes lettres, avec « logo » et « designers ».

1. Hero : `h1` seul. Lead en `p`. Les CTA sont des liens/boutons, pas des Hn.
2. Problème : `h2` (une phrase, idéalement avec « charte graphique »). Éventuels points en `h3` ou `p`, pas de `h4`.
3. Démonstration épinglée : `h2` « du logo à la charte » (ou équivalent). Chaque étape (déposer, mesurer, composer) en `h3` **dans le HTML serveur**, même si la scène est canvas/pin ; les étapes visibles seulement par le scroll doivent exister dans le DOM (texte réel, pas de `display:none`).
4. Livrables : `h2` contenant « livrables » ; `h3` par livrable (pages A4, kit logo, palette et contrastes, typographie, mockups, jetons).
5. Tarifs : `h2` ; `h3` par plan **affiché**. Plans non disponibles : voir §5.
6. Questions : `h2` ; chaque question en `h3`.
7. Appel final : `h2` (verbe d'action) ; pied de page : `footer`, titres de colonnes en `p`/`nav aria-label`, pas de Hn.

Mots d'ambiance, grands chiffres, textes défilants : `p aria-hidden="true"`, jamais Hn. Marquees/répétitions décoratives : `aria-hidden` pour ne pas polluer le texte indexé.

## 5. JSON-LD honnête

- Conserver `Organization` (name, url seulement), `WebSite`, `SoftwareApplication` (`DesignApplication`, `Web`, `offers` unique : `Offer` price `0` EUR = plan gratuit réel). Pro et Agency : **aucun `Offer`**, aucun `priceSpecification`, aucune mention dans le JSON-LD tant que `available: false`. Idem pour toute fonction non livrée dans `featureList`.
- `description` de l'application : même texte que la meta description du locale rendu.
- `WebSite.inLanguage` : suivre la locale rendue (pas `'fr'` figé).
- `featureList` : à réécrire sur les 6 livrables réellement présents en section 4 (clés i18n de la section Livrables v4), plus la liste actuelle si la section `inside` est supprimée (sinon clés orphelines).
- `FAQPage` : uniquement si la section 6 affiche ces questions en clair, texte identique (même source de clés : `HOME_FAQ_KEYS`). Si le nombre de questions change, mettre à jour `HOME_FAQ_KEYS` d'abord. Aucune question rédigée pour le JSON-LD seul.
- Jamais : `aggregateRating`, `Review`, nombre d'utilisateurs, `sameAs`, `Product`, `logo`, témoignage, marque tierce.
- Garder le nonce CSP et `serialiseJsonLd`.

## 6. Image Open Graph

- Fichier `apps/web/public/og/home.png` (ou `opengraph-image` généré, au choix du bâtisseur), 1200x630, <= 200 Ko, PNG ou JPEG. Aujourd'hui absent : sans lui, `twitter:card=summary_large_image` pointe vers un 404.
- À capturer : une vraie page A4 paysage de charte (palette + contrastes + couple typo) issue du moteur, sur fond neutre, **marque d'exemple fictive** (aucune marque réelle ; passer `check-brand-names.ts`). Pas de logo ni image générés, pas de chiffre, pas de capture d'écran de l'interface.
- Quand : après le lot 2, une fois la section Livrables stable, depuis le build de prod (`playwright screenshot` sur une page de démo ou rendu de scène à 1200x630, `deviceScaleFactor` 1, animations coupées via `prefers-reduced-motion`). Pas avant : l'image doit refléter ce qui est livré.
- `imageAlt` obligatoire (ex. « Page de charte graphique A4 paysage : palette, contrastes et typographie d'une marque d'exemple »). L'ajouter à `page.tsx` (le helper `publicMetadata` le supporte déjà) ; clé i18n `homePage.ogImageAlt`.
- Même image FR/EN tant qu'elle ne contient pas de texte localisé ; sinon pas de texte dans l'image.

## 7. Performance d'une page très animée

Budgets inchangés (`03-seo.md` §7) : LCP <= 2,5 s, CLS <= 0,05, INP <= 200 ms (P75 mobile), JS+CSS critiques <= 170 Ko gz, chargement initial <= 800 Ko.

**LCP**
- Élément LCP = le `h1` (texte) en police préchargée. Il est dans le HTML serveur, visible au premier rendu : aucun `opacity:0`/`visibility:hidden` en attendant le JS ou une police. L'animation d'entrée du h1 ne doit pas retarder sa peinture (pas de split mots/lettres masqués avant hydratation ; si split, le texte est visible côté serveur et l'animation part d'un état déjà lisible, ou se limite à `transform`).
- Pas d'image ni de vidéo au-dessus de la ligne de flottaison qui concurrence le h1. Si une visuelle de hero existe : `next/image` `priority`, `sizes` exact, dimensions réservées, <= 250 Ko.
- Pas de WebGL, pas de lib d'animation lourde dans le chemin critique du hero.

**WebGL / canvas (démonstration épinglée, mockups)**
- `next/dynamic` avec `ssr: false` **dans un composant client** ; import déclenché par IntersectionObserver (`rootMargin` ~ 600 px avant la section) puis `requestIdleCallback` (repli `setTimeout`). Le bundle three/WebGL n'est jamais dans le JS initial (vérifier avec `ANALYZE`/sortie `next build`).
- Placeholder serveur de **même dimension** (`aspect-ratio`) avec le texte réel de la section (Hn, paragraphes) : CLS 0 au montage, contenu indexable.
- Un seul contexte WebGL actif à la fois ; `dispose` + arrêt de la boucle `requestAnimationFrame` quand la section sort du viewport (IO) ou l'onglet est caché (`visibilitychange`). Pas de rAF permanent hors écran.
- Plafonner `devicePixelRatio` à 2 (1,5 sur mobile), textures compressées/dimensionnées, pas de post-traitement coûteux sur mobile (détection `matchMedia('(pointer: coarse)')`). Repli statique (image ou rendu CSS) si WebGL indisponible ou `prefers-reduced-motion: reduce`.

**CLS**
- Animations `transform` et `opacity` seulement ; jamais `top/left/width/height/margin`, ni `filter: blur` animé sur grandes surfaces.
- Sections épinglées : `position: sticky` + hauteur de rail fixée en CSS (`height: Nvh` ou `calc`), pas calculée par JS après le premier rendu. Pas de pin JS qui insère un wrapper (spacer) au montage : c'est la première source de CLS avec ScrollTrigger-like.
- Pas de `100vh` seul sur mobile : `100svh`/`dvh` ; pas de variable de hauteur écrite par JS au premier rendu.
- Tout bloc dynamique (compteurs, tarifs, FAQ ouverte) a une hauteur réservée ou s'ouvre sous le contenu déjà lu (accordéon sans reflow au-dessus).
- Polices : conserver `next/font/local` (fallback à métriques ajustées) ; Bricolage + Geist uniquement sur l'accueil. Les 15 autres familles de `styles/fonts.css` ne doivent pas être téléchargées sur `/` (contrôler l'onglet réseau). Aucune nouvelle police web sans preload ni fallback ajusté.

**INP**
- Aucun listener `scroll`/`wheel`/`touchmove` non passif ; pas de lecture de layout (`getBoundingClientRect`, `offsetHeight`) dans un handler de scroll. Préférer `animation-timeline: view()/scroll()` avec repli IntersectionObserver, ou une seule boucle rAF partagée qui ne lit que `scrollY`.
- Pas de `setState` React par frame de scroll : écrire des variables CSS (`--p`) via ref, la progression ne re-rend pas l'arbre.
- Tâches > 50 ms découpées (`scheduler.yield` avec repli `setTimeout`) ; hydratation différée des sections basses (`Suspense`, composants client seulement là où il y a de l'interaction). Les sections 2, 4, 5, 6 sont des composants serveur par défaut.
- Vérifier INP sur : ouverture FAQ, bascule mensuel/annuel éventuelle, menu mobile, CTA.

**Mouvement**
- `prefers-reduced-motion: reduce` : pas de pin animé, pas de parallaxe, pas de boucle ; la création de charte reste visible en rendu statique (décision du 2026-11-29 : contenu jamais caché en mouvement réduit).
- Animations « fortes » autorisées tant qu'elles respectent ci-dessus ; en cas de conflit avec le budget, le budget prime sur l'effet.
- `will-change` seulement sur l'élément animé, retiré à la fin ; pas de `backdrop-filter` sur de grandes surfaces animées (coût GPU sur mobile).

**Images**
- `next/image` partout, `width/height` ou `aspect-ratio`, lazy hors hero, `sizes` réalistes ; `alt` réel et descriptif (« Page palette de la charte d'une marque d'exemple ») ou `alt=""` si décoratif ; aucun `alt` bourré de requêtes.
- Mur de mockups : vignettes <= 60 Ko ; pleine taille à la demande.

**Mesure avant livraison** : `next build` (taille des routes), Lighthouse mobile sur build de prod, trace Performance Chrome (scroll complet de la section épinglée : aucune tâche longue, aucune ressource WebGL avant l'approche), `curl -s / | grep -c "<h1"` = 1 et h2 présents dans le HTML initial.

## 8. Consigne pour le bâtisseur du lot 2 (fichiers existants)

Tu ne crées que ce qui est listé ; textes dans `messages/product.{fr,en}.json` (skill `i18n-sync`), jamais en dur.

1. `apps/web/messages/product.fr.json` et `product.en.json` : `homePage.metaTitle` et `homePage.metaDescription` = textes §3 (ligne 21 et 261 actuellement). Ajouter `homePage.ogImageAlt`. Test de longueur (<= 60 / <= 155) dans `product-messages.test.ts`.
2. `apps/web/src/app/page.tsx` : ajouter `imageAlt: t('ogImageAlt')` ; garder `path: '/'` et `image: '/og/home.png'` **seulement quand le fichier existe** (sinon omettre `image`, le helper bascule sur `summary`).
3. `apps/web/public/og/home.png` : produit après le lot 2 selon §6 (ne pas committer un fichier factice).
4. `apps/web/src/lib/seo.ts` : `buildHomeJsonLd` : `WebSite.inLanguage` = `input.locale` ; `HOME_FEATURE_BLOCKS` / `homeFeatures` ré-alignés sur les clés réelles de la section Livrables v4 (ne pas lire une clé supprimée : `getTranslations` lèverait au rendu) ; `HOME_FAQ_KEYS` = exactement les questions affichées en section 6. Mettre à jour `seo.test.ts` (offre unique à 0, pas de FAQPage si FAQ vide, pas de `aggregateRating`).
5. `apps/web/src/landing/json-ld.tsx` : inchangé sauf si la signature de `buildHomeJsonLd` change.
6. `apps/web/src/lib/seo.ts` `PUBLIC_PAGES` et `app/sitemap.ts`, `app/robots.ts` : inchangés (`/` et `/tarifs` indexables ; `/start` reste en Disallow). Le sitemap n'a toujours pas de `lastModified`.
7. Hn : un test (Testing Library) sur le rendu de `Landing` : exactement 1 `h1`, aucun saut de niveau (h1 -> h2 -> h3), aucun `h4+`, et les `h2` des 7 sections présents sans JS (rendu serveur).
8. Section Tarifs : afficher Pro/Agency comme « à venir » (non cliquables, `available: false`), sans prix dans le JSON-LD ; si les prix sont affichés, rester étiquetés « à valider ».
9. Aucun nom de marque réelle dans le code ni les images (`check-brand-names.ts`) ; aucun chiffre ou avis inventé.

## 9. Points de vigilance

- Le h1 v4 ne contient pas le terme requêté : le compenser par title, lead et h2, pas en modifiant le h1 décidé.
- OG actuellement cassé (fichier absent) : à corriger au lot 2 au plus tard.
- Épinglage + WebGL = principal risque CLS/INP ; si le budget est dépassé, simplifier l'effet.
- L'EN reste non indexable (cookie) ; ne pas promettre de SEO anglophone. Segment `/en` = décision propriétaire.
- Le rendu par requête (nonce CSP) interdit le cache CDN du HTML : surveiller le TTFB (< 600 ms) en gardant les sections basses en composants serveur légers.
