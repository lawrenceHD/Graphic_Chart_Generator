# ACCUEIL REDESIGN MASTER — Synthèse Complète des Travaux

> Document de référence vivant tenu à jour pour l'équipe et les agents suivants.

---

## 1. Directives Utilisateur & Décisions Clés

1. **Bannissements stricts et irrévocables** :
   - **Khan Academy** (`khan-academy`) est définitivement et totalement banni du projet (fichiers SVG supprimés, retiré des exemples démo, tests mis à jour).
   - **Prisma** (`prisma`) et **Maison Feuille** (`maison-feuille`) sont exclus de la page d'accueil.
2. **Identité Étalon Principale** :
   - Remplacement de Khan Academy par **PEOPLE POWER** (`01a1fa13-3b85-706e-a1e8-26ff8466d4b1`), le projet réel de l'utilisateur issu de la base de données PostgreSQL de production.
   - Secteur : Facilitation & Cohésion. Couleurs : `#E3405F`, `#775DE2`, `#05B89B`. Typographie : `friendly-soft · Outfit`.
   - Actif en marque démo par défaut dans la navbar et apex du dôme lumineux.
3. **Suppression des éléments indésirables** :
   - Élimination totale des mockups photoréalistes (`InSitu`, `Inside`, `Decompose`).
   - Élimination des cartes de l'équipe Kuro (`KuroBoard`).
   - Élimination des badges parasites, des faux kickers d'inspiration ("INSPIRATION GLOW IN THE DARK", "INSPIRATION SKALE", "BD RÉELLE", etc.) et des émojis (`📐`).
4. **Composants d'ergonomie exigés** :
   - **Sélecteur Jour / Nuit** : Placé en navbar (`PrintBar`) de façon visible et immédiate sur tous les viewports (icônes Soleil / Lune / Système).
   - **Bouton Scroll-to-Top** : Bouton flottant en bas à droite (`ScrollToTop`), en verre dépoli avec icône flèche vers le haut et défilement fluide.
   - **Sélecteur de marque dans la navbar (`BrandSwitcher`)** : Bouton tactile en pilule avec pastille lumineuse pulsée de la marque active, popover en verre dépoli ultra-soigné et check dynamique.

---

## 2. Fidélité Graphique aux Inspirations (`inspi_front_legacy`)

- **Section 01 · Hero (`CoverHero`) — Fidélité Millimétrée à Clario `1.jpg`** :
  - Titre centré : *Votre identité mesurée. Du logo au design system complet.* (avec "complet" en vert émeraude vibrant `#10b981`).
  - Deux boutons d'action : Bouton pilule vert *Déposer mon logo* avec effet de brillance + lien texte *Explorer le scope étalon*.
  - Scène visuelle en 3 éléments :
    - **Gauche** : Carte de *Conformité* inclinée à `-6°`, double courbe spline croisée (vert `#10b981` et corail `#f43f5e`), ligne verticale pointillée vers le sommet et point d'apex pulsé par anneau radar.
    - **Centre** : Pile tactile et organique de 6 stickers 3D arrondis et colorés avec reflets doux, ombre portée étagée et flottaison continue (`stickerBob`).
    - **Droite** : Deux cartes en pilule inclinées à `+4°` avec sparklines vectoriels en zigzag (10s livraison instantanée et 1 432 logos dans le corpus).
- **Section 02 · Dôme Lumineux (`LogoAmphitheater`) — Fidélité à Glow in the Dark `21.jpg`** :
  - Fond noir absolu `#000000`.
  - **Véritable arche semi-circulaire / dôme géométrique** composé de 11 cartes squircle disposées trigonométriquement selon $X = R \cos(\theta)$, $Y = -R \sin(\theta)$.
  - Halo néon rétroéclairé vibrant pour chaque marque selon sa teinte OKLCH.
  - Au centre de l'arche : Marque d'apex **People Power** au sommet (12h), titre lumineux centré, sous-titre et bouton pilule blanc *Explorer le scope*.
  - En bas : Inspecteur en direct affichant les ratios WCAG AAA, les teintes et la typographie.
- **Section 03 · Chemin de Confiance (`TrustPath`) — Fidélité à Skale `7.jpg`** :
  - Fond texture papier à lignes de cahier (notebook ruled lines).
  - 5 cartes d'étapes (01 à 05) fixées par des punaises en verre 3D translucides colorées avec reflets spéculaires et ombres portées réalistes.
  - Spline serpentine en pointillés animée d'un flux continu reliant les punaises.
- **Section 04 · Constat & Audiences (`Problem`) — Fidélité à GreenMotive `20.jpg` & Base Club `12.jpg`** :
  - 3 cartes d'audiences interactives en verre dépoli (`backdrop-blur-xl`, surélévation fluide et bordure réactive) : Designers indépendants, Petites agences, Entrepreneurs et PME.
  - Badges métriques concrets : *4h économisées / projet*, *100% déterministe certifié*, *Kit complet sans agence*.

- **Section 05 · Fonctionnement (`Method`) — Parcours Interactif 3 Étapes** :
  - 3 cartes d'étapes denses avec artefacts visuels réels :
    - 01 Déposez : Mini inspecteur de fichier (`drag-and-drop.svg`, validation SHA-256, zéro script).
    - 02 Regardez : Radar de synthèse en direct (spectre chromatique, 15 pages générées, 99.4% conforme).
    - 03 Signez : Carte de certification et livrables prêts (PDF RVB, Tailwind v4, Figma DTCG).

- **Section 06 · Pipeline Vectoriel (`PipelineGraph`) — Fidélité à Tran Mau Tri Tam (`X.jpg`)** :
  - Console de workstation studio sombre avec grille d'ingénierie vectorielle.
  - Nœuds avec ports et connecteurs circulaires (`●`) interactifs.
  - Câbles de connexion et inspecteur temps réel avec onglets DTCG/CSS et télémétrie de calcul (précision 99.8%, latence 42ms).
  - Piste d'exécution chronologique en bas.

- **Section 07 · Manifeste & Badges (`ManifestoBadges`) — Fidélité à Bauhaus `3.jpg` & Stickers `17.jpg`** :
  - Poster typographique suisse avec glyphes géométriques Bauhaus animés au survol.
  - 6 badges physiques prédécoupés (stickers die-cut) avec reflets spéculaires et inclinaisons 3D : 100% Vectoriel, WCAG 2.2 Certifié, Zéro Déformation IA, Tokens Figma & DTCG, Export Sans Compte, Confidentialité Absolue.

- **Section 08 · Tarifs Dépolis (`PricingFrosted`) — Fidélité Millimétrée à `14.jpg`** :
  - Fond noir intense avec le mot géant en filigrane **TARIFS** positionné directement *derrière* la partie supérieure des 3 cartes.
  - Les 3 cartes en verre dépoli (`backdrop-blur-3xl`) floutent les lettres géantes qui passent à travers leur matière physique.
  - Carte Pro mise en valeur avec bordure lumineuse et bouton blanc ultra-contrasté.
  - Sélecteur Mensuel / Annuel (-20%).

- **Section 09 · Questions Fréquentes (`Questions`)** :
  - Accordéon exclusif natif avec icône animée de rotation fluide à 45° et mise en valeur active.

- **Section 10 · Zone de Dépôt Finale (`FinalDrop`) — Fidélité à `4.jpg` (Coming Soon / Waitlist)** :
  - Ruban lumineux d'ambiance éthéré fluide tournoyant en arrière-plan (`.ambient-ribbon`).
  - Monolithe en verre dépoli avec ligne de scan laser animée (`.laser-scanner`) et puces vectorielles instantanées.

- **Colophon (`Colophon`) — Fidélité à `Resend Footer.jpg`** :
  - Typographie monumentale 3D chromée en métal liquide **CHARTA** avec reflets biseautés.
  - Pilule de statut système en direct (*Tous les systèmes opérationnels · 1 432 logos prêts*).
  - Suppression intégrale des fausses cartes de l'équipe Kuro, remplacées par les spécifications techniques réelles (OKLCH, WCAG 2.2 AAA, DTCG, Tailwind v4).

---

## 3. Résultats de Validation
- **Tests Vitest** : 66/66 tests unitaires passés (10/10 suites).
- **Test d'étanchéité de marque (`brand-leaks.test.ts`)** : 3/3 passés.
- **Vérification TypeScript** : `next typegen && tsc --noEmit` code 0 sans aucune erreur.
- **Validation Visuelle Playwright** : Instantanés capturés et vérifiés dans `.cache/snapshots/sections/`.

## 3. Matrice de Vérification & Tests

- `pnpm --filter @app/web test src/landing/examples/brand-leaks.test.ts` : **3/3 PASS** (Zéro fuite de marque).
- `pnpm --filter @app/web test src/landing/home/ src/landing/examples/` : **141/141 PASS** (14 fichiers de test verts).
- `pnpm --filter @app/web typecheck` : **PASS** (Zero erreur TypeScript).
- Captures Playwright haute fidélité (`.cache/snapshots/sections/`) inspectées via vision multimodale :
  - `0-haut.png` : Conforme à Clario `1.jpg`.
  - `1-arc-marques.png` : Conforme à Glow in the Dark `21.jpg`.
  - `2-chemin-confiance.png` : Conforme à Skale `7.jpg`.
  - `3-constat.png` : Conforme aux standards suisses épurés.
