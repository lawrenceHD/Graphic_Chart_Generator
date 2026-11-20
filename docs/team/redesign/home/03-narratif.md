# 03 — Narratif et textes de l'accueil (stratège marketing, 2026-11-20)

Sources : `apps/web/PRODUCT.md`, `messages/product.fr.json` (`homePage`), `00-decisions.md` (D1, D4 à D6, D13, D14, D16), `landing/pricing-plans.ts`, `server/plans.ts`, `research/2026-11-20-regles-construction-charte.md`, `packages/ai/src/references/`. Le design-director arbitre l'ordre et la mise en forme.

## 1. Choix de ton
- **Vouvoiement.** Le public est professionnel (designers, agences, PME) ; au Cameroun et en Afrique francophone, le tutoiement d'une marque inconnue passe pour familier ; tout le produit vouvoie déjà (`start`, `studio`, erreurs). Changer de registre entre l'accueil et le studio casserait la voix.
- Registre : grandiose par l'image et le rythme (phrases courtes, affirmations nettes), jamais par l'adjectif ni le superlatif. Aucun « révolutionnaire », « magique », « en un clic ».
- EN : « you », même sobriété ; ce n'est pas une traduction mot à mot.

## 2. Proposition de valeur
- **FR** : Déposez un logo ; Charta en tire une charte graphique complète, mesurée et argumentée, que vous pouvez reprendre page par page et signer.
- **EN** : Drop a logo; Charta turns it into a complete, measured, reasoned brand guideline you can refine page by page and sign.

## 3. Arc narratif (émotion, puis preuve, puis action)
1. **Révélation** (hero) : le logo contient déjà la charte. 2. **Tension** (problème) : des jours de gestes répétés. 3. **Démonstration** : une vraie charte, en direct, sur une marque d'exemple. 4. **Méthode** : trois gestes. 5. **Profondeur** : ce que contient la charte. 6. **Intelligence** : les codes du secteur. 7. **Monde réel** : les mockups. 8. **Preuve** : ce qui est mesuré, ce qui est garanti. 9. **Livrables**. 10. **Tarifs**. 11. **Objections**. 12. **Action**.
Un seul CTA principal par écran : **« Déposer mon logo »** (EN « Drop your logo »), qui mène à `/start` en session invitée. Les liens secondaires restent des liens texte.

## 4. Sections
Règle D16 : aucun nombre de pages ni de scènes en dur. `{pages}` = `sections.length` du document affiché ; `{scenes}` = longueur de `SCENES`.

### 4.1 Hero
- Surtitre — FR : Charte graphique, à partir de votre logo · EN : Brand guidelines, from your logo
- Titre — FR : **Votre logo contient déjà votre charte.** · EN : **Your logo already holds your brand guidelines.**
- Sous-titre — FR : Charta la mesure, la compose et la met en scène : construction, couleurs, typographies, règles d'usage, mockups et fichiers. Page après page, sous vos yeux. · EN : Charta measures them, lays them out and stages them: construction, colours, type, usage rules, mockups and files. Page by page, before your eyes.
- CTA — FR : Déposer mon logo · EN : Drop your logo. Lien secondaire — FR : Voir une charte d'exemple · EN : See a sample guideline
- Microtexte — FR : Essai sans compte. Compte gratuit pour exporter. Votre logo n'est jamais redessiné. · EN : Try without an account. Free account to export. Your logo is never redrawn.
- Mention exemples — FR : Marques existantes citées en exemple, ni clientes ni partenaires. · EN : Existing brands shown as examples, neither customers nor partners.

### 4.2 Problème (designers)
- Surtitre — FR : Le constat · EN : The problem
- Titre — FR : **Vous êtes payé pour juger. Pas pour décliner.** · EN : **You are paid for judgement. Not for repetition.**
- Sous-titre — FR : Palette en quatre systèmes, matrice de contrastes, variantes noir et blanc, zone de protection, tailles minimales, grille, mockups, fichiers à livrer. À chaque marque, les mêmes gestes, les mêmes jours. Charta prend la part systématique ; la direction reste la vôtre. · EN : Colours in four systems, contrast matrix, black and white variants, clear space, minimum sizes, grid, mockups, files to deliver. Every brand, the same moves, the same days. Charta takes the systematic part; direction stays yours.
- Microtexte — FR : Pour les designers indépendants, les petites agences et les entrepreneurs qui ont déjà un logo. · EN : For freelance designers, small studios and founders who already have a logo.

### 4.3 Démonstration (atelier en direct)
- Surtitre — FR : Démonstration · EN : Live demo
- Titre — FR : **Une vraie charte. Pas une maquette.** · EN : **A real guideline. Not a mock-up.**
- Sous-titre — FR : Cette marque d'exemple est composée par les mêmes moteurs que la vôtre. Changez de marque : couleurs, contrastes, pages et fichiers se recalculent. · EN : This example brand is built by the same engines as yours. Switch brands: colours, contrasts, pages and files recompute.
- Microtextes — FR : Exemple de démonstration, pas un client. · Page {n} sur {pages} · EN : Demo example, not a customer. · Page {n} of {pages}
- CTA — FR : Composer la mienne · EN : Build mine

### 4.4 Méthode
- Surtitre — FR : La méthode · EN : How it works
- Titre — FR : **Trois gestes. Une identité entière.** · EN : **Three moves. A whole identity.**
- 1 — FR : **Déposez.** Le logo, ses variantes si vous les avez, un brief si vous voulez. SVG, AI, EPS, PDF, PNG, WebP ou JPEG ; le fichier est vérifié et assaini avant toute lecture. · EN : **Drop.** The logo, its variants if you have them, a brief if you like. SVG, AI, EPS, PDF, PNG, WebP or JPEG; the file is checked and sanitised before it is read.
- 2 — FR : **Regardez.** L'analyse avance en direct : lecture du logo, secteur, palette et contrastes, typographies, puis les pages se posent une à une. · EN : **Watch.** The analysis runs live: logo reading, sector, palette and contrasts, type, then pages land one by one.
- 3 — FR : **Signez.** Reprenez chaque page à la main ou en une phrase au copilote. Chaque modification s'annule. · EN : **Sign off.** Edit any page by hand or in one sentence to the copilot. Every change can be undone.
- CTA — FR : Déposer mon logo · EN : Drop your logo

### 4.5 Profondeur (contenu de la charte)
- Surtitre — FR : Dans la charte · EN : Inside the guideline
- Titre — FR : **{pages} pages. Aucune pour faire du volume.** · EN : **{pages} pages. None of them filler.**
- Sous-titre — FR : Un socle commun à toute marque, puis les pages que votre secteur exige. Chaque page porte une idée et une valeur calculée ou fournie. · EN : A foundation every brand needs, then the pages your sector calls for. Each page carries one idea and a value that is computed or supplied.
- Étiquettes — FR : Logo et construction · Zone de protection · Tailles minimales · Déclinaisons · Fonds autorisés · À faire, à éviter · Couleurs HEX, RVB, CMJN indicatif · Proportions · Typographies · Grille · Motifs · Iconographie · Ton · Applications · Livrables — EN : Logo and construction · Clear space · Minimum sizes · Variants · Approved backgrounds · Do and don't · Colours HEX, RGB, indicative CMYK · Proportions · Type · Grid · Patterns · Iconography · Tone · Applications · Deliverables
- Microtexte — FR : Les planchers de taille sont des conventions d'agence, affichées comme telles à côté de la mesure. · EN : Size floors are agency conventions, labelled as such next to the measurement.

### 4.6 Secteur (références)
- Surtitre — FR : Les codes du métier · EN : Sector codes
- Titre — FR : **Votre secteur a ses codes. Charta les a lus.** · EN : **Your sector has its codes. Charta has read them.**
- Sous-titre — FR : Une fois le secteur reconnu, Charta rapproche votre marque des chartes de référence de ce secteur : elles orientent le choix des pages, des mises en situation et du ton. Chaque choix cite sa source. Rien n'est copié. · EN : Once your sector is identified, Charta compares your brand with reference guidelines from that sector; they steer the choice of pages, mockups and tone. Each choice cites its source. Nothing is copied.
- Microtexte — FR : Si la recherche n'aboutit pas, la charte suit le plan standard, et le studio vous le dit. · EN : If the search falls short, the guideline follows the standard plan, and the studio tells you so.

### 4.7 Mockups
- Surtitre — FR : En situation · EN : In context
- Titre — FR : **Votre marque, déjà dans le monde.** · EN : **Your brand, already out in the world.**
- Sous-titre — FR : Papeterie, signalétique, écrans, objets : le logo est placé au pixel près, avec perspective et ombres calculées. Chaque scène se modifie dans le studio. · EN : Stationery, signage, screens, objects: the logo is placed to the pixel, with computed perspective and shading. Every scene can be edited in the studio.
- Microtexte — FR : {scenes} scènes disponibles. Marques citées en exemple, sans affiliation. · EN : {scenes} scenes available. Brands shown as examples, no affiliation.
- CTA — FR : Voir ma marque en situation · EN : See my brand in context

### 4.8 Preuve
- Surtitre — FR : Vérifiable · EN : Verifiable
- Titre — FR : **Mesuré, pas deviné.** · EN : **Measured, not guessed.**
- Sous-titre — FR : Les moteurs calculent ; l'IA lit, classe et explique. Chaque valeur affichée dit d'où elle vient. · EN : Engines compute; the AI reads, classifies and explains. Every value shown says where it comes from.
- Quatre engagements — FR : Le logo n'est jamais redessiné par une IA. · Chaque contraste est calculé selon WCAG 2.2. · Chaque choix cite sa source : mesure, brief ou référence. · Chaque modification s'annule et se rétablit. — EN : The logo is never redrawn by an AI. · Every contrast is computed to WCAG 2.2. · Every choice cites its source: measurement, brief or reference. · Every change can be undone and redone.
- Pas de témoignage, de logo client ni de compteur d'usage : il n'en existe pas (`PRODUCT.md`, Evidence on Hand). La preuve, c'est la démonstration elle-même.

### 4.9 Livrables
- Surtitre — FR : À livrer · EN : Ready to hand over
- Titre — FR : **Des fichiers, pas des promesses.** · EN : **Files, not promises.**
- Sous-titre — FR : La charte en PDF, le kit logo en SVG et PNG, et vos couleurs en tokens CSS, Tailwind et DTCG lisibles par Figma. · EN : The guideline as a PDF, the logo kit in SVG and PNG, and your colours as CSS, Tailwind and DTCG tokens Figma can read.
- Microtexte — FR : PDF de référence en RVB : il n'est pas présenté comme prêt pour l'impression. · EN : Reference PDF in RGB: not presented as print-ready.

### 4.10 Tarifs
- Surtitre — FR : Tarifs · EN : Pricing
- Titre — FR : **Commencez gratuitement. Pour de vrai.** · EN : **Start free. For real.**
- Sous-titre — FR : Le plan gratuit donne trois projets, la charte PDF, le kit logo, les tokens et le copilote. Les plans Pro et Agence ne sont pas encore ouverts ; leurs prix sont indicatifs. · EN : The free plan gives you three projects, the PDF guideline, the logo kit, the tokens and the copilot. Pro and Agency plans are not open yet; their prices are indicative.
- CTA — FR : Créer mon compte gratuit · EN : Create my free account. Microtexte — FR : Sans carte bancaire. · EN : No card required.

### 4.11 Appel final
- Titre — FR : **Votre charte vous attend dans votre logo.** · EN : **Your guideline is waiting inside your logo.**
- Sous-titre — FR : Déposez-le. Regardez-la se composer. Gardez la main sur chaque page. · EN : Drop it. Watch it take shape. Keep control of every page.
- CTA — FR : Déposer mon logo · EN : Drop your logo. Microtexte — FR : Essai sans compte · compte gratuit pour exporter · logo privé · EN : No account to try · free account to export · your logo stays private

## 5. Objections (FAQ)
1. **FR : Une IA va-t-elle redessiner mon logo ?** Non. Aucun modèle génératif ne touche au logo : variantes et mockups sont calculés à partir de votre fichier. · **EN : Will an AI redraw my logo?** No. No generative model touches it: variants and mockups are computed from your file.
2. **FR : Le résultat est-il au niveau d'un designer ?** Charta produit la part systématique et la justifie ; la direction reste la vôtre. Chaque page se reprend, et c'est vous qui signez. · **EN : Is it designer-grade?** Charta produces the systematic part and justifies it; direction stays yours. Every page can be reworked, and you sign it.
3. **FR : Puis-je exporter sans compte ?** Non. L'essai est libre ; l'export demande un compte gratuit, et votre projet invité y est rattaché. · **EN : Can I export without an account?** No. Trying is open; exporting needs a free account, and your guest project moves into it.
4. **FR : Le PDF part-il tel quel chez l'imprimeur ?** Non. C'est un PDF de référence en RVB, vectoriel ; les valeurs CMJN sont indicatives. Faites valider vos fichiers d'impression par votre imprimeur. · **EN : Can the PDF go straight to print?** No. It is a vector reference PDF in RGB; CMYK values are indicative. Have your print files checked by your printer.
5. **FR : Que devient mon logo ?** Il est vérifié et assaini, reste privé et n'est lisible que depuis votre projet. Vous gardez tous vos droits. · **EN : What happens to my logo?** It is checked and sanitised, stays private and is only readable from your project. You keep all your rights.

## 6. Garde-fous pour l'intégration
- Retirés : « en quelques minutes » (aucune mesure de durée) ; « prêt pour l'impression » ; « Pro : tokens » (D14) ; « export sans compte » (D13) ; EPS et fichier source en livrables (D5).
- Conditionnels : 4.5 suppose le socle de 24 pages livré (lot 1-2) et 4.7 « écrans » les applications vectorielles (lot 1) ; sinon, couper ces mentions. FAQ 3 suppose le rattachement invité livré (lot 4, r5).
- Clés : fragments i18n par r7 (D12) ; le grep des chiffres sur `messages/` doit rester à 0 (« trois projets » passe par `{count}` côté code si le test l'exige).
