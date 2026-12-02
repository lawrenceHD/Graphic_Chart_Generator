# Corrections, vague 2 (2026-11-30) — liste fusionnée des critiques

Sources :
- jules (accueil, 26/40, « accepter avec réserves ») : captures dans `C:\Users\KURO\AppData\Local\Temp\claude\fff9d43c820ccc77\81b047ae-7bae-4be4-a579-394a741bd4e3\scratchpad\jules\` ;
- design-critic (studio, « à reprendre ») : captures dans `...\scratchpad\critic\` (pages `p01` à `p15`). Il a créé le projet invité `01a22978-d8ca-709d-bf51-58c998d834e3` (logo Goliath).

Pour toutes les captures : `C:\Users\KURO\AppData\Local\Temp\claude\fff9d43c820ccc77\81b047ae-7bae-4be4-a579-394a741bd4e3\scratchpad\`. Règles communes : celles de `vague-critique.md`.

## bayiha — `apps/web/src/landing/v3/{hero,mockups,inside}/**`, `home-stage.*.json`
1. BLOQUANT. Mur de mockups : chaque tuile est un logo seul sur un dégradé gris, la tuile centrale est vide, et trois marques sont mélangées (Shogun, GetYourGuide, La Mèza), alors que le reste de la page montre People Power. À faire : uniquement la marque active, en vraies scènes ; en repli, un instantané de scène pré-rendu, jamais le logo nu. Capture : `jules\d2\dl-mockups-0b.png`.
2. MAJEUR. Hero : six cartes sur sept sont du papier rose pâle. `pickPages` (`hero/charter-sheet.tsx`) doit réserver les emplacements ±1 à ±3 à de vraies pages pleine couleur : intercalaires en aplat primaire, accent, mélange et neutre sombre, une page logo en négatif et une page motif. Ces pages sont en A4 paysage bord à bord, sans plaque, et les couleurs de `fan-tints.ts` deviennent leur fond.
3. MAJEUR. Hero de 747 px dans une fenêtre de 900 : bande vide sous l'éventail, et deux noirs différents se raccordent la nuit. L'éventail est encore vide 2,5 s après le chargement. À faire : `min-height: 100svh`, un seul jeton de fond, un fondu de 300 ms au plus dès le premier rendu.
4. MINEUR. Carrousel : la lueur verte n'a pas de lien avec la marque (prendre la primaire), et le voile grise les pages.

## mia — `apps/web/src/landing/v3/{pipeline,pricing,final,faq,footer}/**`, `landing/pricing-plans.ts`, `home-close.*.json`
1. BLOQUANT. Nœud LOGO et aperçu du pipeline : logo blanc sur papier rose pâle, presque invisible. À faire : choisir la variante du logo selon le contraste mesuré. Captures : `jules\dl\dl-s11-pipeline-0b.png`, `jules\m\ml-pipeline-0b.png`.
2. BLOQUANT (demande du propriétaire). Séquence « une charte se crée », 8 s, déclenchée à l'entrée dans la vue :
   - 0 à 1 s : le logo en couleur se pose ;
   - 1 à 3 s : les pastilles extraites rejoignent RÉGLAGES ;
   - 3 à 4 s : le spécimen Aa se compose ;
   - 4 à 6,5 s : la page se monte bloc par bloc, en A4 paysage ;
   - 6,5 à 7 s : la frise se remplit de vraies miniatures (aujourd'hui, dix rectangles roses identiques) ;
   - 7 à 8 s : export.

   En mouvement réduit, mêmes étapes en fondus. À réutiliser : `studio/pages` et `landing/examples`.
3. MAJEUR. Tarifs : « prix indicatif, à valider » sous 15 € et 49 €, doublon « Projets illimités » / « Tous les projets que vous voulez », interrupteur sans fonction, « /par mois ».
4. MAJEUR (partagé avec kouam, mia propose et kouam aligne). Chiffres contradictoires : « 10 pages » contre « 11 ». Formats : « SVG, AI, EPS, PDF » contre « SVG, PNG, WebP ou JPEG ». La valeur vraie se trouve dans le code du produit : une seule source.
5. MINEUR. Dépôt final : trois boutons à icône seule, sans libellé visible.

## kouam — `apps/web/src/landing/v3/{deliverables,method,proof,manifesto,nav}/**`, `home-story.*.json`
1. MAJEUR. Livrables : sac en toile vierge, sans logo de la marque ; « Importables dans Figma via Tokens Studio » est illisible sur la matière brune (voile, AA mesuré) ; à 390 px, la matière ne se charge pas.
2. MAJEUR. Méthode : 2 885 px pour cinq cartes de texte seul, et des pointillés coupés. À faire : un fragment réel par carte (pastilles, Aa, mini-page), et une hauteur d'environ 1 600 px.
3. MAJEUR. Quatre voix typographiques sur la page. À faire : une police d'affichage, une police de texte, la mono réservée au code. Les fichiers CSS des autres sections (curved-carousel.css, frosted.css) restent à leurs propriétaires : donne-leur la règle exacte, eux l'appliquent.
4. MINEUR. Preuve : l'avatar « PP » remplace le vrai logo.

## r4 — studio (`apps/web/src/studio/**`, `apps/web/messages/fr.json`, `en.json`)
1. BLOQUANT. Clés brutes à l'écran : « workspace.scenes.cosmetic-tube », plus `bank-card` et `conference-badge` manquants dans `fr.json` et `en.json` (`workspace.scenes`, l.263). À faire : ajouter les clés, et un test qui vérifie que chaque scène du catalogue a son libellé.
2. BLOQUANT. Dialogue d'export à 390 px : sur « Fichiers du logo », les boutons recouvrent la description et « Blanc » sort du cadre (`export-dialog.tsx`). À faire : sous 480 px, les actions passent sous le texte.
3. MAJEUR. La navigation ne suit pas le défilement : la barre reste à « 01 / 15 » et le panneau sur Couverture (`use-sheet-jump.ts`). À faire : un IntersectionObserver.
4. MAJEUR. L'interface couvre la planche : panneaux de 652 px pour une planche d'environ 690 px, et la barre flottante posée sur la planche (`floating-bar.tsx`). À faire : une marge basse réservée, l'inspecteur replié par défaut.
5. MAJEUR. Mockups : 26 scènes pour 15 pages, sans lien avec l'univers (un traiteur reçoit un tube cosmétique). À faire : un plafond d'environ 8 scènes et un filtre par univers (`choose.ts`, `mockup-section.tsx`). Le travail de fond sur les mockups d'univers relève du lot 3. Pastille « Dorure or · #0D4715 » avec un point vert : corriger le libellé.
6. MINEUR. Texte d'attente du copilote tronqué ; quatre étapes à « 6.9 s » après rechargement ; titres coupés dans le panneau Pages ; pastille #101810 invisible la nuit ; logo d'environ 4 px sur la page 07.
- Hors de ta liste : la couverture, la typographie et le langage visuel relèvent du lot 2, après la réécriture des règles par neba.

## Hors périmètre de cette vague
- Les erreurs CSP « inline style violates style-src-elem » (r6, à instruire).
- La nuit à 390 px qui affiche « Charta runs on http://localhost:3000/ » (non reproduit).
