# Brief d'origine (kouam, 2026-11-29 16:03)

Vague de corrections V3 sur l'accueil de Charta, d'après la revue visuelle de neba et la QA de kofi. Dépôt : C:\Users\KURO\Documents\Projects\graphic_chart, branche comp/j3-studio. Ne commite pas, c'est le lead qui le fera.

Règle du propriétaire : le visuel et la disposition de chaque section doivent être EXACTEMENT ceux des images de C:\Users\KURO\Documents\Projects\inspi_front_legacy\. Seuls les textes sont à nous. La correspondance entre sections et images est dans docs/team/redesign/home-v3/PLAN.md.

Fichiers possédés (ne touche à rien d'autre) : apps/web/src/landing/v3/{deliverables,method,proof,manifesto,nav}/**, apps/web/src/landing/home/motion-toggle.tsx, apps/web/messages/home-story.*.json. Je viens d'ajouter à proof-dashboard.css une règle :root[data-motion-paused] : garde-la.

À corriger, par priorité :
1. BLOQUANT. Le bouton flottant « Figer les animations » (motion-toggle.tsx) recouvre le contenu à 1440 px comme à 390 px. Réduis-le à un bouton icône d'au moins 44×44 px, avec un nom accessible et un état aria-pressed, placé là où il ne masque aucun texte. Il doit rester atteignable au clavier.
2. BLOQUANT. Livrables (20.jpg) : au bureau, la matière derrière les cartes s'affiche comme un rectangle gris vide, alors qu'elle apparaît sur mobile. Trouve la cause et rends-la de façon fiable. Elle doit avoir une silhouette irrégulière qui déborde des cartes en haut et en bas, sans coins de carte. Le verre doit prendre la teinte de la matière, et le nom de la marque doit occuper environ 37 % de la largeur (64 % aujourd'hui). kofi a vu un h2 dont le textContent vaut « Ce que reçoit People PowerPeople Power » : supprime le doublon s'il est réel.
3. Méthode (7.jpg) : cartes presque carrées (et non en paysage), numéros d'allure manuscrite (une police ouverte déjà disponible, sinon dis-le), arcs pointillés qui relient les cartes au lieu de tirets droits, titre dans une police large.
4. Preuve : titre en graisse moyenne d'environ 28 px. L'avatar vide doit être rempli de façon réelle (initiales de la marque) ou retiré. Le tableau de bord doit tenir dans un cadre en 4:3, avec une carte d'étape « en cours » surélevée.
5. Manifeste (3.jpg) : retire les formes noires et n'utilise que des teintes du logo d'exemple. Aucune forme seule sur sa ligne à 390 px.

Vérification : serveur de dev déjà lancé sur http://127.0.0.1:3000/ (ne le relance pas). Prends des captures avant et après, à 1440×900 et à 390×844, dans C:\Users\KURO\AppData\Local\Temp\claude\fff9d43c820ccc77\106ae8cd-421d-4cf1-abe6-6583da152a8e\scratchpad\kouam\ (images de moins de 2000 px de côté), et compare-les aux images de référence. Lance `pnpm.cmd exec vitest run` sur tes dossiers depuis apps/web, et eslint sur tes fichiers. Ne lance PAS pnpm verify ni tsc global : d'autres agents travaillent en parallèle. Règles du dépôt (AGENTS.md) : zéro any, zéro cast `as` de contournement, prefers-reduced-motion respecté, et toute boucle figée sous :root[data-motion-paused].

Rendu en 250 mots au plus : ce qui est fait, avec les chemins, les commandes et leur sortie réelle, les captures après, et ce qui reste ou n'a pas été vérifié.

## Ajout du lead (16:34)
Changement de priorités demandé par le propriétaire, à appliquer tout de suite.
1. Le bouton « Figer les animations » est SUPPRIMÉ, pas réduit. N'y touche plus : je retire moi-même motion-toggle.tsx et son usage dans landing.tsx. Laisse en place les règles CSS :root[data-motion-paused], qui ne gênent pas.
2. À la place, crée un bouton « Revenir en haut » dans apps/web/src/landing/v3/nav/back-to-top.tsx (et son CSS) : il apparaît quand on approche du bas de la page (ou après 1,5 écran de défilement), en icône d'au moins 44 px, avec un nom accessible FR/EN dans home-story.*.json, ramène en haut et rend le focus au lien d'évitement ou au h1, et défile en douceur sauf en mouvement réduit. Exporte-le, je le branche dans landing.tsx.
3. Nouvelle règle pour le mouvement réduit : le PC du propriétaire a les animations Windows coupées, donc prefers-reduced-motion vaut reduce, et il ne voit AUCUNE animation. En mouvement réduit, ne coupe plus tout : garde les fondus, les changements d'opacité et de couleur et les séquences d'étapes (méthode, preuve qui progresse). Retire seulement les grands déplacements, la parallaxe, les rotations et les zooms. Applique-la à tes sections.
Le reste de ta liste (livrables, méthode, preuve, manifeste) reste valable.
