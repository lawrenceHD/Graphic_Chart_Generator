# 02 — SEO de la page d'accueil (décisions)

Auteur : SEO, 2026-11-20. Ce fichier tranche le SEO ; `01-direction.md` (forme) et `03-narratif.md` (ton) le respectent pour tout ce qui suit.
Sources lues : `app/page.tsx`, `lib/seo.ts`, `lib/page-metadata.ts`, `app/sitemap.ts`, `app/robots.ts`, `landing/json-ld.tsx`, `landing/landing.tsx`, `home/deferred.tsx`, `messages/product.fr.json` (`homePage`), ADR-042. HTML rendu par le serveur de dev (curl, avant son arrêt).

## 0. Constats sur l'existant (mesurés)
- **7 balises `<h1>`** dans le HTML : un h1 du héros, vide en SSR (mots animés), plus 6 h1 dans les planches de démo (« Charte graphique », « Brand guidelines »). C'est à corriger en premier.
- **Les sections sous `<Deferred>` sont absentes du HTML serveur** (FlowGraph, Journey, Hanging, Inside, Showcase) : `Deferred` renvoie `null` jusqu'au premier frame. Robots, aperçus de liens et lecteurs sans JS n'ont que le héros, Metrics, Manifesto, la FAQ et le CTA final.
- `og:image` pointe sur `/og/home.png`, qui renvoie **404**.
- Une seule `<img>` dans le HTML ; aucune police préchargée (Fontsource en CSS, 5 familles variables installées).
- La langue vient du cookie, puis d'`Accept-Language`, sinon FR. Googlebot n'envoie pas d'`Accept-Language` : **seule la version FR est indexable** (ADR-042, sans hreflang). La version EN sert aux visiteurs, pas au référencement, tant qu'O-11 reste ouverte.
- Points sains, à garder : canonical, robots, sitemap sans date inventée, JSON-LD sans note ni avis, `force-dynamic` et nonce CSP.

## 1. Mots-clés (estimés, non mesurés)
Je n'ai **aucun outil de volume** (ni Search Console, ni Semrush ou Ahrefs). Les volumes et la concurrence ci-dessous sont des estimations d'ordre de grandeur, fondées sur la forme des SERP connues du secteur. À vérifier dans Search Console après la mise en ligne.

| Requête FR | Intention | Volume estimé | Concurrence estimée | Rôle |
|---|---|---|---|---|
| charte graphique | info + exemples | élevé | très forte (Wikipédia, agences, Canva) | sémantique, pas cible directe |
| **créer une charte graphique** | transactionnelle / outil | moyen | forte (Canva, blogs, agences) | **principale** |
| générateur de charte graphique | outil, gratuit | faible à moyen | moyenne | secondaire, forte conversion |
| charte graphique à partir d'un logo / charte graphique logo | outil | faible | faible à moyenne | secondaire (différenciant) |
| exemple de charte graphique (PDF) | inspiration | moyen | forte | secondaire, servie par la démo |
| mockup logo / maquette logo | outil, visuel | moyen | forte (Placeit, Smartmockups) | secondaire |
| brand guidelines (utilisé tel quel en FR) | pro / designers | faible à moyen | moyenne | secondaire, cible designers |
| palette de couleurs à partir d'un logo, contraste WCAG | outil | faible | faible | longue traîne (section preuve) |

Longue traîne à couvrir par un texte réel, sans liste de mots-clés : « charte graphique PME », « charte graphique pour indépendant », « kit logo SVG PNG », « tokens CSS charte », « charte graphique IA ».
EN, pour plus tard (indexable seulement avec `/en`) : `brand guidelines generator`, `create brand guidelines from logo`, `logo mockup`.
**À ne pas employer** : « gratuit » sans réserve (le plan gratuit est limité à 3 projets) ; « prêt pour l'impression » (faux, PDF RVB) ; « en 30 secondes » ou tout délai non mesuré ; « niveau agence ».

## 2. Métadonnées (`messages/product.*.json` → `homePage.metaTitle` / `metaDescription`)
- **Title FR** (≈ 55 car.) : `Créer une charte graphique à partir de votre logo · Charta`
- **Meta FR** (≈ 150 car.) : `Déposez votre logo : Charta compose une charte graphique complète, avec palette mesurée, contrastes WCAG, kit logo et mockups. Essai sans compte.`
- **Title EN** : `Create brand guidelines from your logo · Charta`
- **Meta EN** : `Upload your logo: Charta builds complete brand guidelines with a measured palette, WCAG contrast checks, a logo kit and mockups. Try it without an account.`
- **Attention** : `STANDARD_PAGE_COUNT` vaut 14 + 1 = 15 (`packages/document/src/plans.ts`) ; seules les sections sectorielles s'y ajoutent. Tant que le code ne garantit pas 24 pages pour chaque logo, on écrit « une charte graphique complète » sans nombre. Un nombre éventuel s'interpole depuis le code, jamais écrit en dur.
- OG et Twitter reprennent le title et la meta (déjà le cas dans `buildPageMetadata`).

## 3. H1 unique et plan Hn (le design le respecte)
- **H1** (FR), texte statique et complet dans le HTML : « Créez la charte graphique de votre marque à partir de son logo ». Les mots qui tournent (charte, palette, typographie…) sont **décoratifs** : un `span` en `aria-hidden` à côté du h1, ou un h1 complet suivi de l'animation, jamais à l'intérieur du h1. EN : « Create your brand guidelines from your logo ».
- **Les planches de démo n'emploient jamais `h1`-`h6`** : le rendu « page de charte » des aperçus doit sortir des `div` ou `p` stylés (prop `headingLevel={null}` ou équivalent dans le renderer côté accueil). Le studio, lui, n'est pas concerné.
- Plan (les libellés exacts viennent de `03-narratif.md`, mais chaque H2 doit contenir l'idée indiquée) :
  1. H1 : héros.
  2. H2 : comment ça marche, logo → charte (trois H3 : déposer, regarder, ajuster).
  3. H2 : ce que contient la charte, avec H3 par bloc (palette mesurée, contrastes WCAG, typographie, kit logo, règles d'usage).
  4. H2 : mockups de marque (« votre logo sur des supports réels » ou équivalent).
  5. H2 : fichiers livrés (PDF, SVG/PNG, tokens CSS, Tailwind, DTCG).
  6. H2 : pour qui, avec H3 designers, indépendants, PME (texte réel, pas seulement des icônes).
  7. H2 : exemple de charte (lien vers la démo).
  8. H2 : questions fréquentes, une question par H3.
  9. H2 : CTA final.
- Un titre de section ne saute jamais de niveau. Les « gros mots » graphiques (Manifesto, compteurs) sont des `p` stylés, pas des titres.

## 4. Contenu indexable minimum (HTML serveur, sans JS)
- Environ **600 mots de texte réel** dans le HTML initial : héros, chaque section du §3, la FAQ entière (questions **et** réponses, même repliées : `<details>` ou contenu présent mais masqué en CSS, jamais injecté au clic).
- **Fin du `Deferred` qui renvoie `null`** : le serveur rend le titre et le texte de chaque section ; seul le visuel lourd (WebGL, scroll-linked, canvas) se monte ensuite dans un conteneur à taille réservée.
- Tout chiffre rendu dans un canvas ou par WebGL a son équivalent texte dans le DOM.
- Mockups et planches : `alt` descriptif (« Mockup d'enseigne avec le logo de {marque} ») pour une image porteuse de sens, `alt=""` pour une image décorative. Pas de mots-clés dans les `alt`.
- Mentions obligatoires conservées en texte : « marques citées en exemple, sans affiliation », « PDF de référence en RVB ».

## 5. FAQ et JSON-LD (`landing/json-ld.tsx`)
- `@graph` : `Organization` (name, url, logo absolu quand il existe), `WebSite` (name, url, inLanguage `fr`), `SoftwareApplication` (existant, plus `inLanguage: ["fr","en"]`, `featureList` tiré des H3 du §3).
- `offers` : garder `price: "0"` uniquement parce qu'un plan gratuit réel existe ; pas de prix payant (indicatif, non ouvert).
- **`FAQPage`** : seulement si la FAQ est rendue dans le HTML de la page, et généré **depuis les mêmes clés i18n** que la FAQ affichée (une seule source, test d'égalité). Google ne montre plus de résultat enrichi FAQ pour la plupart des sites depuis 2023 : le gain attendu est sémantique, pas visuel.
- Interdits : `aggregateRating`, `review`, nombre d'utilisateurs, `sameAs` vers des comptes qui n'existent pas.
- FAQ à couvrir (intentions réelles) : redessin du logo par l'IA, qualité face à un designer, confidentialité du logo, impression, formats acceptés, essai et prix, **« qu'est-ce qu'une charte graphique ? »** (capte l'intention informative), **« que contient une charte graphique ? »**.

## 6. Maillage interne
- Header et footer : `/tarifs`, la démo (ancre ou page d'exemple), `/inscription` et `/connexion` (non indexées, liens normaux).
- Ancres de section (`#fonctionnement`, `#contenu-charte`, `#mockups`, `#faq`), en français, stables.
- Libellés d'ancre descriptifs (« voir un exemple de charte graphique », pas « en savoir plus »).
- Si une page d'exemple publique est créée (`/exemple/<marque>`), elle entre dans `PUBLIC_PAGES` et donc dans le sitemap. C'est la meilleure cible de « exemple de charte graphique ».
- `/start` reste dans `DISALLOWED_PATHS` ; les CTA y mènent quand même.

## 7. Image OG
- Fichier **1200 × 630**, moins de 300 Ko, à `public/og/home.png` (aujourd'hui 404) ou en `app/opengraph-image.tsx` statique. Contenu : une planche de charte et un mockup réels, issus des renderers, avec le titre court. Pas de logo généré, pas de marque tierce réelle en grand. `og:image:alt` renseigné.
- Version EN seulement quand `/en` existera (une URL par langue).

## 8. Performance avec animations lourdes (cibles p75 mobile)
- **LCP < 2,5 s** : l'élément LCP est le **texte du h1**, rendu au serveur, visible dès le premier paint (aucune opacité 0 initiale ni `transform` d'entrée sur le h1 et le lead). Si le LCP est une image : `next/image` avec `priority`, dimensions fixes, AVIF/WebP.
- **Polices** : préchargez seulement la police du h1 (sous-ensemble latin, `woff2`) et celle du corps. `font-display: swap` avec une police de repli ajustée (`size-adjust`) pour éviter le saut. Les familles des marques d'exemple se chargent à la demande, jamais dans le CSS global.
- **CLS < 0,1** : chaque visuel différé (WebGL, éventail, graphe) occupe un conteneur à `aspect-ratio` ou hauteur fixe dès le SSR. Les animations n'utilisent que `transform` et `opacity`. Pas de bannière injectée au-dessus du contenu.
- **INP < 200 ms** : un seul contexte WebGL (ADR-044), monté par IntersectionObserver (`rootMargin` ≈ 200 px) et démonté hors écran. Les gestionnaires de scroll sont passifs, sans lecture de layout en boucle (ou via `animation-timeline: scroll()` en CSS). Les gros modules (`three`, moteurs de mockup) passent par `dynamic(() => import(...), { ssr: false })`, jamais dans le bundle du héros.
- **JS initial** : budget indicatif ≤ 200 Ko gzip pour l'accueil, à mesurer avec `next build` et Lighthouse. Non mesuré à ce jour.
- `prefers-reduced-motion` et le bouton « Figer les animations » coupent le scroll-linked et le WebGL automatique (repli sur une vignette statique).

## 9. Ce que les animations ne doivent jamais casser
1. Le h1, le lead, les CTA et tous les textes des sections existent et sont **visibles sans JS** : aucun `opacity:0` posé par le SSR et levé seulement par JS ; état initial visible, animation en amélioration progressive.
2. Aucun texte seulement dans un canvas, un SVG animé ou une vidéo.
3. Un seul h1 dans tout le document, démos comprises.
4. L'ordre du DOM suit l'ordre de lecture du §3, même si la mise en scène le change visuellement.
5. Pas de piège de défilement (scroll-jacking) qui empêche d'atteindre le pied de page au clavier.
6. Le chargement du WebGL ne décale jamais la page (CLS) et ne bloque jamais le premier clic (INP).

## 10. Vérification (définition de fini côté SEO)
`curl -s <url>/` sans cookie : 1 seul `<h1>`, tous les H2 du §3 présents, FAQ complète, JSON-LD valide (Rich Results Test), `og:image` en 200. Lighthouse mobile : SEO = 100, LCP, CLS et INP dans les cibles du §8. Désactiver JS dans Playwright : tout le texte reste lisible.
