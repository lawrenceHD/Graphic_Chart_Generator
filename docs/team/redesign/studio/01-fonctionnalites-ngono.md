# 01 : Studio, fonctionnalités manquantes (Ngono, lot 2b, 2026-11-30)

Constat du propriétaire : le studio « manque cruellement de fonctionnalités ». Cette liste dit lesquelles, pour qui, et comment on saura qu'elles existent.

## 0. Méthode et limites
- Lu (lecture seule) : `apps/web/src/studio/workspace/**` (top-bar, export-dialog, intents, left-rail, inspector, canvas, mockup-inspector, copilot), `packages/document/src/command-schema.ts`, `docs/team/redesign/{02,03}`, `docs/research/2026-11-22-exemples-pinterest/{ours,lot-2,lot-3}.md`.
- **Non fait** : aucun lancement du studio, aucune capture. L'existant est déduit du code ; « présent » = fichier lu, rendu non vérifié.
- **Outils réels (Figma, Frontify, Brandpad, Zeroheight, Canva Brand Kit)** : comparés de mémoire, sans page consultée ce jour. Ce sont des repères de pratique, pas des citations. À re-vérifier avant toute promesse marketing.
- Commandes du document aujourd'hui (liste fermée) : SetColorToken, SetTypographyPairing, SetTypography, SetBlockOverride, SetPageFormat, SetBrandField, SetPageField (titre), SetPageOverride (fond, disposition, format), ClearPageOverride, SetLogoRules, ReorderPage, AddPage, RemovePage, SelectScene, RestoreMockup. Tout ce qui n'est pas là n'est pas éditable.
- Utilisateurs : **D** = designer d'agence qui livre à un client ; **F** = fondateur sans designer ; **C** = client destinataire de la charte.

## 1. Écart en une phrase par outil
| Outil (de mémoire) | Ce qu'il donne et que Charta n'a pas |
|---|---|
| Figma | texte libre partout, historique de versions nommées, commentaires, mode présentation, plugins |
| Frontify / Brandpad | charte en ligne partagée par lien, bibliothèque d'actifs téléchargeables, versions, droits d'accès |
| Zeroheight | publication d'un site de charte, blocs de contenu libres, tokens synchronisés |
| Canva Brand Kit | kit de marque (logos, couleurs nommées, polices) réutilisable, modèles, téléversement d'images |
| Charta | génération automatique de 15 pages (24 cibles), 4 couleurs fixes, textes marque limités à mission et vision, export par impression navigateur, mockups pilotables |

## 2. P0 : sans cela, un designer ne livre pas une charte complète dans Charta

### F-01 Contenu rédigé éditable (M)
- Utilisateur : D, F.
- Existant : `workspace/inspector/brand-texts.tsx` édite **mission** et **vision** seulement ; `SetPageField` ne porte que `title`. Valeurs, adjectifs de personnalité, exemples de ton, légendes et textes de page : pas de commande, donc pas d'édition (à confirmer en lisant `section-words.ts`).
- AC-S.1 Given une charte prête, When le designer saisit 4 valeurs, 3 adjectifs et 3 phrases de ton dans l'inspecteur, Then les pages plateforme et ton affichent exactement ces textes, l'annulation (Ctrl+Z) restaure l'état d'avant en 1 pas, et un champ vide affiche « à compléter » (jamais un texte inventé, AC-C.3).

### F-02 PDF livrable réel (M à L)
- Utilisateur : D, C.
- Existant : `studio-workspace.tsx` appelle `window.print()` ; `workspace/print-context.ts` prépare le contexte. Pas de fichier nommé, pas de sélection de pages, rendu dépendant du navigateur de l'utilisateur.
- AC-S.2 Given une charte de N pages, When l'utilisateur lance « PDF » avec les pages 1 à 12 cochées, Then un fichier `<marque>-charte-v<version>.pdf` de 12 pages A4 est téléchargé, dont les polices sont embarquées et les pages respectent leur format paysage ou portrait, produit identiquement sous Chrome et Firefox.
- Risque : le PDF reste RVB, jamais « prêt pour l'impression » (AC-12.2).

### F-03 Charte complète : sommaire cible 24 à 31 pages (L)
- Utilisateur : D, C.
- Existant : `STANDARD_PAGE_COUNT` = 15 dans `packages/document/src/plans.ts` ; manquent `logo-backgrounds`, `color-proportions`, `deliverables`, grille, iconographie, style d'image, clôture (spec `03-spec-charte-ngono.md` §1 à §3, O-A ouverte).
- AC-S.3 Given une marque standard, When la charte est composée, Then `sections.length` vaut 24 sans section de secteur et au plus 31 avec, chaque page porte le folio `NN / {count}` lu du document, et aucun nombre de pages n'est écrit en dur dans `messages/`.
- Décision requise du propriétaire (O-A) avant de coder.

### F-04 Remplacer ou ajouter un logo depuis le studio (M)
- Utilisateur : D (le client envoie un nouveau fichier, ou une variante horizontale).
- Existant : le dépôt se fait sur `/start` (`logo-dropzone.tsx`, `upload.ts`) ; dans le studio, seul `SetLogoRules` agit sur le logo. Aucune commande de remplacement.
- AC-S.4 Given une charte prête, When le designer dépose un nouveau SVG de 2 Mo ou moins depuis le studio, Then l'analyse est relancée sur lui seul, les pages logo, protection, interdits et mockups se mettent à jour en moins de 60 s, l'ancien logo reste restaurable pendant 30 jours, et un fichier refusé affiche cause, raison et remède sous le champ.

### F-05 Palette éditable au-delà de 4 rôles, avec noms et références (M)
- Utilisateur : D.
- Existant : `inspector/palette-editor.tsx` : 4 rôles fixes, « verrouillé » pour les neutres (`locked.neutral`, `locked.role`), commande `SetColorToken` par rôle. Pas de couleur additionnelle, pas de nom, pas de Pantone saisi.
- AC-S.5 Given la page couleurs, When le designer ajoute une couleur « Corail » `#FF6B5A` avec référence Pantone saisie à la main, Then la couleur apparaît avec nom, HEX, RVB, CMJN (« approximation » signalée) et la référence marquée « saisie par le designer », la palette dépasse 6 couleurs hors neutres déclenche un avertissement (AC-C.9), et l'export tokens la contient.

### F-06 Versions de la charte nommées et restaurables (M)
- Utilisateur : D, C (« quelle version ai-je reçue ? »).
- Existant : `use-studio.ts` / `history.ts` : annuler et rétablir en séance seulement ; pas de version nommée ; la page « livrables et version » n'existe pas (F-03).
- AC-S.6 Given une charte éditée, When le designer enregistre « v1.1 » avec une note, Then la version est listée avec date et auteur, sa restauration redonne exactement les mêmes tokens et pages (comparaison profonde), la couverture affiche « v1.1 » et la date ISO injectée, et au moins 20 versions sont conservées.

### F-07 Images de marque téléversées (photos, icônes, illustrations) (M)
- Utilisateur : D.
- Existant : routes `app/api/v1/assets` existent ; aucun panneau de téléversement dans `studio/workspace/**` (à vérifier). `inspirations-panel.tsx` cherche des références mais n'alimente pas les pages. Les pages iconographie et style d'image n'existent pas (F-03).
- AC-S.7 Given la page style d'image, When le designer glisse 6 photos JPEG de 5 Mo ou moins, Then elles s'affichent sur la page dans leur ratio, chacune avec une légende éditable et un texte alternatif obligatoire, et sans photo la page montre les règles et un cadre « à compléter » (jamais de photo inventée, R4).

### F-08 Raccourcis clavier du studio (S)
- Utilisateur : D (usage intensif).
- Existant : seul `mockup-inspector.tsx` gère Ctrl+Z, Ctrl+Maj+Z et Ctrl+Y ; `left-rail.tsx` gère les flèches et `page-navigator.tsx` Échap. Pas de `use-shortcuts.ts` (prévu en `02-parcours-studio-kouam.md` §3).
- AC-S.8 Given le studio ouvert et le focus hors champ de saisie, When l'utilisateur presse Ctrl+Z, Ctrl+Maj+Z, J, K, G, `[`, `]`, E, `?`, Then respectivement : annuler, rétablir, page suivante, page précédente, bande/grille, replier rail, replier inspecteur, ouvrir l'export, ouvrir l'aide ; aucune ne réagit dans un champ de texte ; chaque raccourci est listé dans l'aide `?`.

## 3. P1 : un studio crédible face à Figma, Frontify et Zeroheight

### F-09 Mode présentation plein écran (S)
- Utilisateur : D devant le client.
- Existant : absent (la toile a zoom et ajuster dans `canvas/floating-bar.tsx`).
- AC-S.9 Given une charte prête, When le designer lance la présentation, Then une page A4 occupe l'écran sans interface, les flèches changent de page, Échap sort, le focus revient au bouton de départ, et le changement de page est annoncé en `aria-live="polite"` (« Page 3 sur 24, Palette »).

### F-10 Lien de lecture seule vers la charte (L)
- Utilisateur : D, C. Repère : Frontify, Brandpad, Zeroheight.
- Existant : absent ; projets en `app/api/v1/projects` sans notion de partage. Décision à sens unique : exposition de données, à faire valider par Hayatou et le propriétaire.
- AC-S.10 Given une charte prête, When le propriétaire crée un lien, Then un client sans compte voit la charte en lecture seule sur mobile 390 px, le lien expire à la date choisie (7 jours par défaut), et sa révocation rend la page inaccessible (404) en moins de 60 s.

### F-11 Copilote réel, avec aperçu avant validation (L)
- Utilisateur : D, F.
- Existant : `intents.ts` lit 8 formes de demandes par expressions régulières (couleur, échange, plus sombre ou clair, plus chaud ou froid, police, format, titre) ; « jusqu'à ce que le copilote Gemini soit branché ». Toute autre phrase : « inconnu ».
- AC-S.11 Given une demande hors catalogue (« rends la page couleurs plus sobre »), When le copilote répond, Then il propose des commandes typées, montre l'avant et l'après en surimpression, rien n'est appliqué avant « Valider », et un refus ou une erreur laisse le document identique.
- Préalable : limites de coût et évaluation (`eval-harness`).

### F-12 Édition directe sur la toile (L)
- Utilisateur : D.
- Existant : l'édition passe par l'inspecteur à droite (`inspector/inspector-panel.tsx`) ; la toile sélectionne une page (`canvas/selection.ts`) mais n'édite pas.
- AC-S.12 Given une page de texte, When le designer double-clique un bloc, Then le texte devient éditable en place, Entrée valide, Échap annule, et l'opération est une seule entrée d'historique.

### F-13 Dupliquer une page ou un projet (S)
- Utilisateur : D (déclinaisons pour un client, variante de test).
- Existant : `AddPage`, `RemovePage`, `ReorderPage` (`left-rail/page-commands.ts`) ; pas de duplication ; menu projet prévu en `02-parcours...` §2 mais non lu comme existant.
- AC-S.13 Given une page sélectionnée, When le designer choisit « Dupliquer », Then une copie identique apparaît juste après avec id distinct et titre suffixé « (copie) », le nombre de pages reste sous 40, et au-delà l'action est désactivée avec sa raison visible.

### F-14 Kit de marque téléchargeable complet (M)
- Utilisateur : D, C. Repère : bibliothèque d'actifs Frontify, Canva Brand Kit.
- Existant : `export-dialog.tsx` : PDF, kit logo ZIP (`logo-kit-export.ts`), 5 versions de logo, CSS, Tailwind, JSON DTCG. Pas d'ASE/ACO pour les palettes, pas de fiche polices avec licence, pas de page « téléchargements » reprise dans la charte.
- AC-S.14 Given une charte prête, When le client ouvre l'export, Then un seul ZIP contient logos (SVG, PNG 3 tailles), palette (CSS, JSON, ASE), fiche polices avec licence, charte PDF, et `LISEZMOI.txt` ; la liste affichée égale le contenu réel (test par comparaison).

### F-15 Contrôle de conformité de la charte avant livraison (M)
- Utilisateur : D.
- Existant : contrastes calculés (`pages/contrast.tsx`) mais aucun écran de contrôle global.
- AC-S.15 Given une charte, When le designer ouvre « Vérifier », Then la liste affiche chaque règle de la spec (contraste 4,5:1, au plus 6 couleurs, 2 familles de police, texte « à compléter » restants), avec le compte d'échecs et un lien vers la page concernée, et zéro échec active la mention « prête à livrer ».

### F-16 Mockups : photo de l'utilisateur et choix par univers (M)
- Utilisateur : D.
- Existant : `mockups/choices.ts` et `mockup-inspector.tsx` règlent logo, finition, peinture ; 23 scènes choisies par section, pas par secteur (`ours.md` §2) ; pas de téléversement de scène.
- AC-S.16 Given une marque de secteur « restauration », When l'onglet Mockups s'ouvre, Then les 3 premières scènes proposées appartiennent à l'univers du secteur, chacune annonce son motif en une ligne, et le designer peut déposer sa propre photo (JPEG, 8 Mo au plus) comme fond d'un objet.

### F-17 Thèmes de charte (humeur) choisis par le designer (M)
- Utilisateur : D, F.
- Existant : humeur à 3 valeurs calculée (`pages/art/mood.ts`), non choisie ; `SetPageOverride` touche fond, disposition, format page par page.
- AC-S.17 Given une charte, When le designer choisit l'humeur « éditoriale », Then toutes les couvertures et intercalaires adoptent la composition correspondante en un seul pas d'historique, et « automatique » restaure le choix calculé.

## 4. P2 : confort et différenciation

| Id | Fonctionnalité | Utilisateur | Existant | AC (résumé G/W/T) | Taille |
|---|---|---|---|---|---|
| F-18 | Commentaires sur une page (relecture client) | D, C | absent | Given un lien F-10, When C écrit sur la page 5, Then D voit le fil avec auteur, date, et peut le résoudre | L |
| F-19 | Charte en deux langues (FR/EN) | D | `messages/` couvre l'interface seulement, texte de charte non traduit | Given une charte FR, When « EN » est ajouté, Then chaque champ de texte a une version et l'export suit la langue choisie | L |
| F-20 | Export PNG par page et PPTX | D | seul le PNG de scène de mockup (`scene-export.ts`) | Given 3 pages cochées, When « PNG », Then 3 fichiers 2480 x 1754 px | M |
| F-21 | Recherche dans la charte et dans les pages | D | absent | Given 24 pages, When « Pantone » est tapé, Then les pages contenant le mot sont listées en moins de 200 ms | S |
| F-22 | Gouvernance : qui valide, contact du gardien de la marque, révision 12-18 mois | C | page absente (`ours.md`, synthèse lot-2 point 10) | Given la page livrables, When rendue, Then contact, date de révision et statut de validation figurent | S |
| F-23 | Annotations de construction (grille et cotes) éditables | D | grille générique (`logo-page.tsx`) | Given la page anatomie, When le designer déplace une cote, Then la valeur affichée suit et reste en unité x | M |
| F-24 | Import de couleurs et polices depuis un fichier (ASE, JSON DTCG) | D | export seulement (`export-files.ts`) | Given un JSON DTCG valide, When importé, Then les couleurs deviennent des commandes annulables ; invalide : erreur précise, document intact | M |

## 5. Ce qui n'est pas dans cette liste (non-objectifs)
- Éditeur vectoriel du logo (hors périmètre : Charta analyse, ne dessine pas).
- PDF/X réel, Pantone sous licence, impression certifiée (spec 03, non-objectifs).
- Refonte visuelle du studio : lot de Kouam (`02-parcours-studio-kouam.md`) ; cette liste ne traite que ce que le studio **sait faire**.
- Édition collaborative simultanée (curseurs en direct).

## 6. Dépendances et ordre conseillé
1. F-08 (S) et F-13 (S) : gains immédiats, sans contrat nouveau.
2. F-01, F-05 : nouvelles commandes dans `command-schema.ts` (propriétaire : r1 / kamdem, avec migration de schéma).
3. F-03 : bloqué par O-A. Débloque F-07, F-22 et F-06 (page versions).
4. F-02 et F-14 : l'export est la promesse de livraison ; à faire avant F-10.
5. F-10 : décision à sens unique et revue Hayatou avant toute ligne de code.

## 7. Questions ouvertes (propriétaire)
- O-1 : PDF produit côté serveur (fiable, coût et file d'attente) ou impression navigateur améliorée (gratuit, rendu variable) ?
- O-2 : le partage par lien (F-10) est-il dans le périmètre du concours GDG Fest ou après ?
- O-3 : les versions (F-06) sont-elles conservées sans limite de durée pour les comptes invités ?
- O-4 : un remplacement de logo (F-04) conserve-t-il les surcharges de page du designer, ou repart-il de zéro ?

## 8. Non vérifié
Rendu réel du studio, existence d'un téléversement d'images dans l'UI (F-07), édition du texte de ton et des valeurs (F-01), parité réelle des outils concurrents, mesures de temps des AC (aucun test écrit : ce sont des cibles).
