# Vague critique et réparation de verify — 2026-11-29 (soir)

Règles communes :
- lecture seule du code, sauf matip, qui est limité à logo-kit ;
- serveur de dev sur http://127.0.0.1:3000/, à ne pas relancer ;
- un seul navigateur par agent ;
- captures de moins de 2000 px, dans le scratchpad de l'agent ;
- aucun commit ;
- rendu de 30 lignes au plus : constats classés BLOQUANT, MAJEUR ou MINEUR, chacun avec fichier, capture et correctif proposé ;
- le vérifié séparé du supposé.

Règles du propriétaire :
- les pages de charte sont en A4 paysage ;
- les sections de l'accueil reprennent les images de C:\Users\KURO\Documents\Projects\inspi_front_legacy\ (correspondance dans docs/team/redesign/home-v3/PLAN.md) ;
- aucune image ni aucun logo générés sur l'accueil ;
- l'accueil montre comment une charte se crée ;
- en mouvement réduit, les fondus et les apparitions restent et seuls les grands déplacements sont retirés ;
- les mockups doivent appartenir à l'univers de la marque (test d'échange de logo de neba : si l'image tient encore avec un autre logo, elle est générique) ;
- le niveau visé est celui d'une charte d'agence (références : C:\Users\KURO\Downloads\Telegram Desktop\exemple de charte\exemple de charte\, analysées dans docs/research/2026-11-22-exemples-pinterest/).

## jules-design-critic (Fable) — accueil
- Reprise de l'analyse interrompue à 16 h 45 : brief d'origine dans jules.md. Ses captures de 16 h sont dans C:\Users\KURO\AppData\Local\Temp\claude\fff9d43c820ccc77\106ae8cd-421d-4cf1-abe6-6583da152a8e\scratchpad\fable\ et servent à comparer l'avant et l'après.
- Tranche le point ouvert de bayiha : les cartes du hero sont désormais entièrement couvertes par la page, et les teintes saturées de 18.jpg disparaissent. Propose une solution qui garde les deux, par exemple des pages pleine couleur sur les cartes latérales.

## ux-ui-agent-skills:design-critic (Opus) — studio
- Le studio d'un projet existant : canvas des pages, panneaux, copilote, onglet pages, mockups, dialogue d'export, aux formats 1440 et 390 px, en thème jour et nuit.
- Juge les pages de charte elles-mêmes face aux références, avec le diagnostic de docs/research/2026-11-22-exemples-pinterest/ours.md §4, et le fait que l'interface couvre la planche.

## tchinda (Sonnet) — parcours complet, en boîte noire
- Parcours : accueil, inscription ou connexion, création d'un projet, dépôt d'un logo, analyse, studio, puis export du PDF, des jetons, du fichier Figma et du zip de logo. Chaque fichier exporté est ouvert et contrôlé.
- Les services nécessaires sont décrits dans docs/team/RESUME.md : stockage, worker. Avant de lancer un worker, arrête les processus `node dist/index.js` égarés.
- Si une étape bloque (base, worker, Gemini sans facturation), dis-le comme un fait, avec le message exact.
- Verdict : GO ou NO-GO.

## matip (Sonnet) — verify au vert
- packages/logo-kit/src/vector/inks.test.ts l.100 : `gradient` vaut `true` alors que le test attend `false`. inks.ts et son test ne sont pas suivis par Git : c'est un travail en cours d'une session précédente.
- Trouve la cause racine et décide, preuve à l'appui, entre finir le travail ou le mettre de côté proprement, hors de l'arbre des tests.
- Les dépassements de délai de rastérisation de logo-kit : est-ce la charge de la machine ou un vrai défaut ?
- Ne lance que les tests de logo-kit, jamais `pnpm verify`.
