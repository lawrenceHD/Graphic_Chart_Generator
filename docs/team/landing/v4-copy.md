# Accueil v4 : textes (lot 1)

Source des textes : `apps/web/messages/home-v4.fr.json` et `home-v4.en.json` (espace `homeV4`, parité vérifiée par script : mêmes clés). Pluriel ICU : `pricing.free.projects`. Variables : `{amount}`, `{current}`, `{total}`, `{count}`.

Méthode : les skills `ux-writing` et `i18n-sync` n'ont pas pu être invoqués (pas d'outil Skill dans cette session). Leurs règles (court, verbes d'action, parité FR/EN) ont été appliquées à la main, à revalider.

## 1. Hero
| Clé | Texte FR | Rôle |
|---|---|---|
| title | La charte, hors du temps de production. | Promesse, lisible d'un coup d'œil |
| subtitle | Logo et brief en entrée… Le logo n'est jamais redessiné. | Entrée, sortie, garantie |
| dropLabel / dropHint | Déposez votre logo ici / SVG, PNG, JPEG ou WebP | Zone de dépôt, formats vrais |
| cta | Déposer un logo | CTA principal unique |
| note | Essai sans compte | Lève la friction |
| founderLink | Vous n'êtes pas designer ? | Lien discret vers /start |

## 2. Problème
Titre « Ce qui prend des jours », 6 cartes (palette, contrastes, déclinaisons, mockups, mise en page, transmission), phrase de clôture « Charta calcule cette partie. Vous gardez le reste. » Aucun chiffre. Une carte par verbe animable.

## 3. Démonstration épinglée
5 étapes nommées : Logo, Couleurs, Contrastes, Typographie, Pages. Chaque étape a `label` (court, pour la barre de progression), `title`, `text` (une phrase). `progress` : « Étape {current} sur {total} ». Mention « Marque d'exemple, sans affiliation » (exemples autorisés : People Power, La Mèza).

## 4. Livrables et usage
7 livrables, chacun avec `text` (ce que c'est) et `use` (ce qu'on en fait) : pages, PDF, mockups, kit logo, CSS, Tailwind, DTCG. Encadré copilote « Réservé aux comptes ».

## 5. Tarifs : décision
- Gratuit : affiché, disponible, CTA « Déposer un logo ».
- Pro : affiché avec badge « Bientôt », sans bouton, prix « prévu, à confirmer » (15 €, valeur de `pricing-plans.ts:28`, passée en variable `{amount}`). Fonctions listées : projets sans limite, jetons, mockups.
- Agence : masquée. Ses 4 fonctions (`pricing-plans.ts:42` : seats, share, whiteLabel, support) ne sont pas livrées ; aucune ne peut figurer sur la page, la carte serait vide ou mensongère.
- Pourquoi garder Pro : le propriétaire vise l'abonnement designer, et la carte montre où mener l'essai. Aucun CTA mort : « Bientôt » n'est pas un lien. Aucun prix fondateur (non fixé).
- Réserve pour kouam : `priority` (Pro, `pricing-plans.ts:33`) n'est pas livré, ne pas l'afficher. Je liste donc « projets sans limite », ce qui suppose que le quota de 3 projets (`pricing-plans.ts:21`) soit réellement appliqué : à vérifier avant publication, sinon retirer cette ligne.

## 6. Questions
7 objections : logo redessiné, rôle de l'IA, propriété des fichiers, modification à la main, formats, fichiers récupérables, compte. Réponse « propriété » : je n'affirme pas de licence ; elle dit que les conditions restent à publier (aucune CGU vérifiée).

## 7. Appel final et pied de page
« À votre logo. » + même CTA et même note que le hero. Pied de page : signature et mention des marques d'exemple.

## Faits vérifiés
| Fait | Source |
|---|---|
| Formats acceptés : SVG, PNG, JPEG, WebP ; PDF et PostScript n'entrent que si `VECTOR_EPS_ENABLED=true` (défaut faux), donc refusés | `apps/worker/src/vector-converter.ts:36` ; `apps/worker/src/scan.ts:35,41-48` ; `vector-converter.test.ts:222-225` |
| Le front propose `.ai .eps .pdf` alors que le worker les refuse (incohérence, à corriger hors de la page) | `apps/web/src/studio/logo-dropzone.tsx:22` ; audit §3 P1-8 |
| PDF = impression du navigateur | `apps/web/src/studio/workspace/studio-workspace.tsx:294` ; `messages/fr.json:385` (« Imprimer en PDF ») |
| ZIP du kit logo | `apps/web/src/studio/workspace/export-dialog.tsx:76` |
| Exports CSS, Tailwind, DTCG | `export-dialog.tsx:15,186,201` ; `export-files.ts:41,53` |
| Mockups exportés en PNG | `apps/web/src/studio/mockups/scene-export.ts:32,59` |
| Copilote réservé aux comptes | `docs/team/audit/2026-12-14-audit-complet.md:23` |
| Formats A4 paysage ou portrait | `messages/fr.json:384` |
| Essai sans compte | `PRODUCT.md` (guest sessions) ; `home-story.fr.json:61` |

## Non vérifié, donc absent du texte
- Nombre de fichiers du ZIP (18 annoncé, introuvable dans `logo-kit-export.ts`) : non écrit.
- Nombre de pages : non écrit.
- Marque blanche, partage client, fichier Figma, PDF serveur, support, places : absents.
- Application effective du quota de 3 projets : voir §5.
