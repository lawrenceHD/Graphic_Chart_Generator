# Brief d'origine (jules, 2026-11-29 16:03)

Analyse critique en profondeur de la page d'accueil de Charta, en lecture seule : ne modifie aucun fichier du code. Seuls tes scripts et tes captures, dans C:\Users\KURO\AppData\Local\Temp\claude\fff9d43c820ccc77\106ae8cd-421d-4cf1-abe6-6583da152a8e\scratchpad\fable\, sont autorisés. Garde chaque image sous 2000 px de côté pour pouvoir la relire.

Charta transforme un logo en charte graphique complète : analyse du logo, couleurs, typographie, pages de charte, mockups, export PDF, jetons et Figma. Dépôt : C:\Users\KURO\Documents\Projects\graphic_chart. Accueil : apps/web/src/landing/landing.tsx et apps/web/src/landing/v3/<section>/. Serveur de dev déjà lancé sur http://127.0.0.1:3000/ (ne le relance pas). Trois agents corrigent des sections en ce moment : le rendu peut bouger pendant ton analyse, et c'est normal.

Règles fixées par le propriétaire :
- le visuel et la disposition des sections reprennent exactement les images de C:\Users\KURO\Documents\Projects\inspi_front_legacy\ ; la correspondance est dans docs/team/redesign/home-v3/PLAN.md ; seuls les textes sont à nous ;
- les pages de charte se présentent en A4 paysage ;
- aucune image ni aucun logo générés ;
- la page doit montrer comment une charte se crée.

Ce que le propriétaire constate aujourd'hui, avec ses mots : « celui qui parcourt voit des pages figées, pas comment une charte se crée » ; « les pages de la charte sont statiques et en portrait » ; « je ne vois vraiment pas les animations ». Fait vérifié : son Windows a les effets d'animation coupés, donc prefers-reduced-motion vaut reduce. La décision prise est de garder fondus et séquences en mouvement réduit, et de retirer seulement les grands déplacements.

Ce que je te demande :
1. Parcourir la page dans un vrai navigateur (Playwright 1.65 global), à 1440×900 et à 390×844, dans les deux modes (reducedMotion 'reduce' et 'no-preference'). Pour juger le mouvement, prends des séries de captures espacées dans le temps.
2. Juger sans complaisance : le récit, c'est-à-dire si l'on comprend en 10 s ce que fait Charta et comment une charte naît ; la hiérarchie ; la fidélité aux images ; la qualité perçue face aux références du secteur (Linear, Stripe, Resend, Vercel) ; la vie de la page ; le mobile ; l'accessibilité visible.
3. Concevoir précisément la séquence « une charte se crée sous vos yeux » : où elle se place (hero, pipeline ou section dédiée), ses étapes (logo déposé, extraction des couleurs, typographie, pages paysage qui se composent, mockups, export), sa durée, son déclenchement (temps ou défilement), sa variante en mouvement réduit, et les composants existants à réutiliser (cherche dans apps/web/src/studio/pages et apps/web/src/landing/examples).

Rendu en français, 900 mots au plus :
- verdict global ;
- les 10 corrections prioritaires, chacune avec le fichier concerné, le constat avec sa preuve (le nom de la capture) et le correctif précis ;
- la spécification de la séquence de création ;
- ce que tu n'as pas pu vérifier.

## Ajout du lead (16:34)
