# Brief d'origine (bayiha, 2026-11-29 16:03)

Vague de corrections V3 sur l'accueil de Charta, d'après la revue visuelle de neba. Dépôt : C:\Users\KURO\Documents\Projects\graphic_chart, branche comp/j3-studio. Ne commite pas, c'est le lead qui le fera.

Règle du propriétaire : le visuel et la disposition de chaque section doivent être EXACTEMENT ceux des images de C:\Users\KURO\Documents\Projects\inspi_front_legacy\. Seuls les textes sont à nous. La correspondance entre sections et images est dans docs/team/redesign/home-v3/PLAN.md. Aucune image ni aucun logo générés.

Fichiers possédés (ne touche à rien d'autre) : apps/web/src/landing/v3/hero/**, apps/web/src/landing/v3/mockups/**, apps/web/src/landing/v3/inside/**, apps/web/messages/home-stage.*.json.

À corriger, par priorité :
1. BLOQUANT. Mockups (13.jpg) : le titre « Votre marque, partout où elle vit » est posé sans voile sur une vignette orange et devient illisible. Ajoute le voile sombre et le vignettage central de l'image, et vise un contraste AA mesuré sur le titre.
2. BLOQUANT. Mockups : plusieurs vignettes sont grises et vides, et le mur montre surtout des pages de charte. Il faut de vraies scènes de mockup de la marque (catalogue de scènes existant : packages/mockup-engine, apps/web/public/scenes), sans vignette vide, et une courbure du mur plus marquée, comme sur l'image.
3. Hero (18.jpg) : comme sur l'image, les cartes latérales prennent chacune un fond saturé différent (teintes tirées de la palette de la marque). L'éventail descend jusqu'au bord de la section, sans bande blanche sous les cartes. Mets une petite marque devant « Charta » si l'image en a une (le vrai logo de Charta s'il existe, jamais un logo généré).
4. Intérieur (15.jpg) : alterne les couleurs des cartes comme sur l'image.

Vérification : serveur de dev déjà lancé sur http://127.0.0.1:3000/ (ne le relance pas). Prends des captures avant et après, à 1440×900 et à 390×844, dans C:\Users\KURO\AppData\Local\Temp\claude\fff9d43c820ccc77\106ae8cd-421d-4cf1-abe6-6583da152a8e\scratchpad\bayiha\ (images de moins de 2000 px de côté), et compare-les à l'image de référence. Lance `pnpm.cmd exec vitest run src/landing/v3/hero src/landing/v3/mockups src/landing/v3/inside` dans apps/web, et `pnpm.cmd exec eslint` sur tes fichiers. Ne lance PAS pnpm verify ni tsc global : d'autres agents travaillent en parallèle. Règles du dépôt (AGENTS.md) : zéro any, zéro cast `as` de contournement, prefers-reduced-motion respecté, et toute animation en boucle figée sous :root[data-motion-paused].

Rendu en 250 mots au plus : ce qui est fait, avec les chemins, les commandes lancées et leur sortie réelle, les captures après, et ce qui reste ou n'a pas été vérifié.

## Ajout du lead (16:34)
Deux demandes du propriétaire s'ajoutent à ta liste, avec la priorité la plus haute.
1. Les pages de charte présentées sur l'accueil (éventail du hero, carrousel de l'intérieur, et les pages du mur de mockups s'il en reste) passent en A4 PAYSAGE (rapport √2:1, plus large que haute), et non plus en portrait. C'est une règle permanente du propriétaire. Adapte l'éventail et le carrousel à ce format, en restant fidèle à la disposition des images.
2. Le propriétaire ne voit AUCUNE animation : son Windows a les effets d'animation coupés, donc prefers-reduced-motion vaut reduce, et nos sections coupent tout. Il trouve les pages figées. Nouvelle règle : en mouvement réduit, garde les fondus, l'opacité, la couleur et les séquences d'apparition des pages. Retire seulement les grands déplacements, la parallaxe, les rotations et les zooms. Hors mouvement réduit, les pages doivent vivre de façon visible (déploiement, retournement, défilement du carrousel).
Vérifie au navigateur les deux modes (Playwright, option reducedMotion: 'reduce', puis 'no-preference').
