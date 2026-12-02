# Brief d'origine (mia, 2026-11-29 16:03)

Vague de corrections V3 sur l'accueil de Charta, d'après la revue visuelle de neba et la QA de kofi. Dépôt : C:\Users\KURO\Documents\Projects\graphic_chart, branche comp/j3-studio. Ne commite pas, c'est le lead qui le fera.

Règle du propriétaire : le visuel et la disposition de chaque section doivent être EXACTEMENT ceux des images de C:\Users\KURO\Documents\Projects\inspi_front_legacy\. Seuls les textes sont à nous. La correspondance entre sections et images est dans docs/team/redesign/home-v3/PLAN.md.

Fichiers possédés (ne touche à rien d'autre) : apps/web/src/landing/v3/{faq,pricing,footer,pipeline,final}/**, apps/web/messages/home-close.*.json. Je viens d'ajouter à pipeline.css et à chrome-footer.css des règles :root[data-motion-paused] : garde-les.

À corriger, par priorité :
1. BLOQUANT. FAQ : à 1440 px, le « s » géant de « Questions » chevauche la deuxième question. Supprime le chevauchement : colonne du titre bornée ou taille fluide. À 390 px, le « ? » passe seul à la ligne : mets une espace insécable avant « ? », « ! » et « : » dans les textes FR de home-close.fr.json.
2. Pipeline : la page de charte d'exemple de la section rend un `<h1>` (« Charte graphique ») alors que la page doit avoir un seul h1. Remplace-le par un élément qui n'est pas un titre de premier niveau. S'il vient d'un composant partagé de studio/pages, passe par HeadingScope (apps/web/src/studio/pages/heading.tsx, scope 'none') sans modifier ce fichier. La pastille « 16.80:1 Texte sur fond, aaa » déborde de son contour : corrige-la, et écris « AAA » en majuscules.
3. Tarifs (14.jpg) : le mot « Tarifs » derrière les cartes reste net, alors que `backdrop-filter: blur(22px)` est déclaré. Trouve la cause (empilement des couches, parent en opacity, transform ou filter) et rends le flou effectif comme sur l'image.
4. Pied de page (Resend Footer.jpg) : la police à contour laisse voir les contours internes qui se superposent dans les « a » et le « t ». Le mot doit être plein et occuper toute la largeur. Retire aussi la bande crème et le petit carré sous le pied de page.
5. Dépôt final (4.jpg), si le temps le permet : halo plus matière, avec des reflets, en CSS seulement, sans image générée.

Vérification : serveur de dev déjà lancé sur http://127.0.0.1:3000/ (ne le relance pas). Prends des captures avant et après, à 1440×900 et à 390×844, dans C:\Users\KURO\AppData\Local\Temp\claude\fff9d43c820ccc77\106ae8cd-421d-4cf1-abe6-6583da152a8e\scratchpad\mia\ (images de moins de 2000 px de côté), et compare-les aux images. Lance `pnpm.cmd exec vitest run` sur tes dossiers depuis apps/web, et eslint sur tes fichiers. Ne lance PAS pnpm verify ni tsc global : d'autres agents travaillent en parallèle. Règles du dépôt (AGENTS.md) : zéro any, zéro cast `as` de contournement, prefers-reduced-motion respecté, et toute boucle figée sous :root[data-motion-paused].

Rendu en 250 mots au plus : ce qui est fait, avec les chemins, les commandes et leur sortie réelle, les captures après, et ce qui reste ou n'a pas été vérifié.

## Ajout du lead (16:34)
Une demande du propriétaire s'ajoute à ta liste. Il ne voit AUCUNE animation : son Windows a les effets d'animation coupés, donc prefers-reduced-motion vaut reduce, et nos sections coupent tout. Nouvelle règle : en mouvement réduit, garde les fondus, l'opacité, la couleur, la frappe du code et l'avancée du pipeline (nœud après nœud, page qui se remplit). Retire seulement les grands déplacements, la parallaxe, les rotations et les zooms. Le pipeline est la section qui montre comment une charte se crée : elle doit se voir dans les deux modes. Vérifie avec Playwright (reducedMotion: 'reduce', puis 'no-preference'). Le reste de ta liste reste valable.
