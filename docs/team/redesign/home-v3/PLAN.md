# Accueil v3 : reproduction exacte des templates (2026-11-27)

Décision du propriétaire (2026-11-27) : le visuel et les dispositions de l'accueil sont **exactement** ceux des images de `C:\Users\KURO\Documents\Projects\inspi_front_legacy\`. Seuls les textes sont à nous. On prend les images les plus intéressantes et on les anime. Cette décision prime sur `docs/team/redesign/home/00-arbitrage.md` et `01-direction.md` (direction « presse imprimée », abandonnée). La v2 est archivée dans la branche `archive/home-v2` ; `ACCUEIL_REDESIGN_MASTER.md` décrit des sections qui n'ont jamais existé.

## Règles communes
1. **Fidélité** : composition, proportions, rayons, ombres, matière (verre, lueur, papier), typographie et rythme de l'image. Chaque section est comparée côte à côte avec son image (capture 1440 px) avant d'être déclarée finie.
2. **Contenu réel** : là où l'image montre des photos, on met les vraies pages de charte (`landing/demo-sheet.tsx`), les vraies scènes de mockup (`public/scenes/*`, `studio/mockups/mockup-stage.tsx`) et les vraies marques d'exemple (`landing/example-source.ts`, `home/brand-context.tsx`). Interdits même si l'image en montre : avatars, statistiques, témoignages, murs de logos d'entreprises, logos ou images générés par nous.
3. **Thèmes** (`:root[data-theme='light'|'dark']`, sinon le système) : en **jour**, chaque section garde le mode natif de son image (les sections sombres restent sombres, c'est le rythme des templates) ; en **nuit**, toutes les sections sont sombres (les templates clairs sont inversés, même disposition). Contraste AA mesuré dans les deux.
4. **Mouvement** : `motion` (ADR-027) et jetons `ui/motion-tokens.ts` (ADR-039). Transform et opacity seulement. Tout s'arrête sous `prefers-reduced-motion` (état final statique). Un seul contexte WebGL actif à la fois, démarré par IntersectionObserver, repli en image.
5. **Code** : `apps/web/src/landing/v3/<section>/`, zéro `any`, pas de `as` de contournement, tests Vitest par section (rendu, textes FR/EN, mode réduit). Un seul `h1` (le hero). Textes dans le fichier de messages du constructeur seulement.
6. Responsive 360, 390, 768, 1440 px, sans débordement horizontal.

## Sections retenues

| # | Section | Image source | Mode natif | Contenu réel | Animation | Constructeur |
|---|---|---|---|---|---|---|
| 0 | Navigation en pilule | `14.jpg` (pilule centrée, bouton blanc à droite) | sombre | liens de la page, « Commencer » | apparition, pilule qui suit la section active | kouam |
| 1 | Hero | `18.jpg` (titre centré sur 2 lignes, 2 boutons, éventail de 7 cartes en arc qui monte au centre) | clair | 7 vraies pages A4 de la marque d'exemple | éventail qui se déploie, flottement léger, retournement au changement de marque | bayiha |
| 2 | Manifeste | `3.jpg` (verbes en gras sur 5 lignes, formes de couleur intercalées) | clair | verbes du produit, formes et couleurs tirées du logo d'exemple | mots et formes qui entrent au défilement | kouam |
| 3 | Méthode | `7.jpg` (cartes punaisées en zigzag, numéros manuscrits, chemin en pointillé, papier ligné) | clair | les 5 vraies étapes (dépôt, analyse, couleurs, typographie, export) | punaises qui tombent, pointillé qui se trace | kouam |
| 4 | Pipeline | `Tran Mau Tri Tam ✪ (@tranmautritam) on X.jpg` (éditeur à nœuds, câbles lumineux, panneau de code, aperçu à droite, frise en bas) | sombre | nœuds logo → couleurs/typo → page de charte, jetons réels | impulsions le long des câbles, frappe du code, curseur de frise | mia-homepage |
| 5 | Intérieur de la charte | `15.jpg` (titre centré, carrousel courbe de cartes inclinées, lueur centrale, 3 colonnes en bas) | sombre | vraies pages de charte | rotation continue du carrousel, accélérée au défilement | bayiha |
| 6 | Mockups | `13.jpg` (mur courbe de vignettes, titre centré, barre de saisie en verre, pastilles) | sombre | vraies scènes de mockup de la marque | dérive lente du mur, parallaxe au pointeur | bayiha |
| 7 | Preuve | `765682374195291456.jpg` (tableau de bord en verre clair, titre, indicateurs, forme organique, tableau, cartes d'étapes) | clair | ratios de contraste et étapes d'analyse réellement calculés | étapes qui progressent, forme qui respire | kouam |
| 8 | Livrables | `20.jpg` (nom géant, 3 cartes en verre dépoli devant une matière) | clair | PDF, jetons, Figma, posés devant un vrai mockup | cartes qui glissent devant la matière | kouam |
| 9 | Tarifs | `14.jpg` (mot géant flouté derrière 3 cartes sombres, bouton blanc au centre) | sombre | `landing/pricing-plans.ts` | mot qui se floute au défilement, cartes qui montent | mia-homepage |
| 10 | Questions | (pas d'image : même matière que 14) | sombre | clés FAQ existantes (JSON-LD, `f8cb7c2`) | ouverture fluide | mia-homepage |
| 11 | Dépôt final | `4.jpg` (halo, pastille, titre, carte en verre avec champ et bouton, mot géant en contour en bas) | sombre | dépôt de logo vers `/start` | halo qui tourne lentement | mia-homepage |
| 12 | Pied de page | `Resend Footer.jpg` (mot géant chromé coupé en bas, 4 colonnes de liens, pastille de statut) | sombre | liens réels | reflet qui balaie le chrome | mia-homepage |

Écartées : 1, 2, 5, 6, 8, 10, 12, 19 (avatars, statistiques, murs de logos ou générique), 17 (autocollants : lisibilité), 9, 11, 16, 21 (redondantes avec 18, 15 et Resend).

## Déroulé
1. Construction parallèle (bayiha, kouam, mia-homepage), chacun dans ses dossiers et son fichier de messages.
2. Assemblage `landing/landing.tsx` par le lead, suppression de `landing/home/` (v2) sauf ce qui est réutilisé.
3. Revue : neba et jules-design-critic (capture contre image), kofi-qa (parcours, 4 largeurs, jour et nuit, axe), typescript-reviewer, puis `pnpm verify`.
