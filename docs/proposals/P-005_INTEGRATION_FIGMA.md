# P-005 — Intégration Figma (import automatique + plugin)

Statut : proposition ; **F-8 première tranche livrée le 2026-11-22** (voir §5.1). Auteur : Kamdem. Date : 2026-11-20. À relire par hayatou (§6) et njoya (ADR si adoptée).
Décision propriétaire reçue : connexion OAuth 2 configurée une seule fois, processus entièrement automatisé, plus de jeton collé.

## 1. Faits vérifiés (documentation officielle Figma)

| Sujet | Fait | Source |
|---|---|---|
| Lire un nœud | `GET /v1/files/:key/nodes?ids=…` (`depth`, `geometry=paths`), scope `file_content:read`, Tier 1. Entrées `null` si id absent. | [file-endpoints](https://developers.figma.com/docs/rest-api/file-endpoints/) |
| Fichier entier | `GET /v1/files/:key` (`ids`, `depth`), même scope, Tier 1 | idem |
| Export SVG | `GET /v1/images/:key?ids=…&format=svg`, `file_content:read`, Tier 1. Options : `svg_outline_text` (défaut `true`), `svg_include_id` (`false`), `svg_include_node_id` (`false`), `svg_simplify_stroke` (`true`), `use_absolute_bounds` (`false`), `contents_only` (`true`). Réponse : URLs d'images, **expirent après 30 jours** ; `null` si rendu impossible (nœud invisible). Plusieurs ids par appel. | idem |
| Métadonnées | `GET /v1/files/:key/meta`, scope `file_metadata:read`, Tier 3 (léger, pour la resynchronisation) | idem |
| Polices | Nœud `TEXT.style` : `fontFamily`, `fontPostScriptName`, `fontWeight`, `fontSize`, `italic` ; surcharges par `characterStyleOverrides` + `styleOverrideTable` | [file-property-types](https://developers.figma.com/docs/rest-api/file-property-types/), [file-node-types](https://developers.figma.com/docs/rest-api/file-node-types/) |
| Couleurs | `Paint` `SOLID` : `color` {r,g,b,a} **entre 0 et 1**, `opacity`, `visible`, `boundVariables` ; nœuds : map `styles` (id de style de couleur) | idem |
| Variables (lecture REST) | `GET /v1/files/:key/variables/local` et `/published`, scope `file_variables:read`, **réservé aux membres complets d'organisations Enterprise** ; erreur 403 « Limited by Figma plan ». Écriture : `file_variables:write`, Enterprise. | [variables-endpoints](https://developers.figma.com/docs/rest-api/variables-endpoints/), [scopes](https://developers.figma.com/docs/rest-api/scopes/) |
| Débit | Limite par type de siège × tier × plan, par utilisateur/app pour OAuth. Tier 1 : 10/15/20 par minute (sièges Dev/Full) ; sièges View/Collab : de l'ordre de 6 à 20 **par mois** (la page se contredit entre 6 et 20). 429 avec `Retry-After`, `X-Figma-Plan-Tier`, `X-Figma-Rate-Limit-Type` (`low`/`high`), `X-Figma-Upgrade-Link`. | [rate-limits](https://developers.figma.com/docs/rest-api/rate-limits/) |
| Lister les fichiers | **Aucun endpoint « mes fichiers récents ».** Il faut un `team_id` (introuvable par l'API, lu dans l'URL de l'équipe) puis `GET /v1/teams/:id/projects` (`projects:read`, déprécié) ou les endpoints `folders` (`folders:read`). `folders:read` est **interdit aux apps OAuth publiques** ; l'accès aux endpoints projets exige une approbation depuis le 28 avril 2025. | [projects-endpoints](https://developers.figma.com/docs/rest-api/projects-endpoints/), [changelog](https://developers.figma.com/docs/rest-api/changelog/) |
| OAuth : autorisation | `https://www.figma.com/oauth` avec `client_id`, `redirect_uri` (doit figurer parmi les URL de rappel de l'app), `scope`, `state`, `response_type=code` (seul flux) ; PKCE : `code_challenge`, **S256 seul**, optionnel mais recommandé. | [oauth-apps](https://developers.figma.com/docs/rest-api/oauth-apps/) |
| OAuth : jeton | `POST https://api.figma.com/v1/oauth/token`, `application/x-www-form-urlencoded` : `redirect_uri`, `code`, `grant_type=authorization_code`, `code_verifier`. Le code expire en **30 s**. Réponse : `access_token`, `refresh_token`, `expires_in`, `user_id_string`. | idem |
| OAuth : durée | Access token **90 jours par défaut** ; refresh token réutilisable ; **un seul access token par app et par utilisateur** : rafraîchir invalide l'ancien. Refresh : migré (16 mai 2025) de `/v1/oauth/refresh` vers `/v1/oauth/token` ; l'ancien reste toléré. | idem, [changelog](https://developers.figma.com/docs/rest-api/changelog/) |
| Jeton personnel | En-tête `X-Figma-Token`, scopes choisis à la création, valeur affichée une fois, révocation immédiate. Agit « comme l'utilisateur ». | [personal-access-tokens](https://developers.figma.com/docs/rest-api/personal-access-tokens/) |
| Plugin : styles | `figma.createPaintStyle()`, `figma.createTextStyle()` (défaut Inter Regular 12, Figma Design seulement), `figma.createFrame()`, `figma.createNodeFromSvg(svg)`, `figma.loadFontAsync()` obligatoire avant `characters`/`fontSize`/`fontName`. | [figma](https://developers.figma.com/docs/plugins/api/figma/) |
| Plugin : variables | `figma.variables.createVariableCollection(name)`, `createVariable(name, collection, resolvedType)`, `setBoundVariableForPaint`. L'API plugin n'a pas la mention Enterprise des endpoints REST. | [figma-variables](https://developers.figma.com/docs/plugins/api/figma-variables/) |
| Plugin : manifeste | `networkAccess.allowedDomains` (obligatoire si réseau ; `["none"]` sinon), `reasoning` obligatoire pour `*` ou localhost, `devAllowedDomains` pour le dev ; `documentAccess: "dynamic-page"` obligatoire pour un nouveau plugin ; `editorType: ["figma"]`. | [manifest](https://developers.figma.com/docs/plugins/manifest/) |

**Non vérifié** (page inaccessible ou muette) : valeur exacte `grant_type=refresh_token` sur `/v1/oauth/token` ; point de révocation OAuth côté app (seule la révocation par l'utilisateur dans ses réglages Figma est attestée pour les PAT) ; champs du formulaire d'enregistrement d'app et délai de revue pour une app publique ; limites de plan de l'API variables du plugin (`setValueForMode`, nombre de modes) ; scope exigé par `GET /v1/me`.

## 2. Authentification : OAuth 2 + PKCE, une seule application Figma

Recommandation : OAuth 2 (code + PKCE S256 + `state`). Le jeton personnel est écarté (copier-coller, durée de vie courte à gérer, droits de l'utilisateur entiers).
- **Scopes demandés : `file_content:read` + `file_metadata:read`.** Rien d'autre. `file_variables:read` est Enterprise : jamais demandé par défaut (échec 403 sinon, hypothèse à tester) ; variables obtenues via le SVG/styles du fichier, sans la route Variables. `folders:read` inaccessible aux apps publiques : pas de liste de fichiers.
- **Conséquence produit** : « choisir son fichier dans une liste » n'est pas faisable par l'API publique. Parcours retenu : coller l'URL du fichier (ou la copier depuis Figma via « Copier le lien vers la sélection » pour avoir `node-id`). Charta mémorise les fichiers déjà importés (liste « récents » **côté Charta**).
- **Stockage** : table `figma_connection` (userId unique, `figmaUserId`, `scopes`, `accessTokenEnc`, `refreshTokenEnc`, `expiresAt`, `createdAt`). Chiffrement AES-256-GCM, clé dérivée (HKDF) de `FIGMA_TOKEN_KEY` (secret serveur, ≥ 32 octets, validé par Zod au démarrage), nonce aléatoire par valeur, `userId` en AAD. Jamais journalisés (redaction pino), jamais renvoyés au client (le DTO expose seulement `connected`, `figmaHandle`, `expiresAt`).
- **Rafraîchissement** : par le worker, à la demande (avant tout appel si `expiresAt` < 7 jours) ; verrou par utilisateur (pg advisory lock) car rafraîchir invalide l'ancien jeton ; en cas d'échec définitif, état `needs_reconnect` et message « Reconnecter Figma ».
- **Déconnexion** : supprime la ligne ; la révocation côté Figma passe par les réglages Figma de l'utilisateur (point de révocation serveur non attesté, voir ci-dessus). Effacement du compte : `eraseAccountRows` (`apps/web/src/server/account-service.ts`) supprime `figma_connection` et les imports (RGPD).
- **Variables d'environnement** : `FIGMA_CLIENT_ID`, `FIGMA_CLIENT_SECRET`, `FIGMA_REDIRECT_URI`, `FIGMA_TOKEN_KEY` (Zod, `.env.local` et secrets de prod). Absents : la fonction est désactivée, aucun bouton affiché.

## 3. Contrat de l'import (à consigner dans `docs/04_API_CONTRACTS.md`)

Routes (session Better Auth + `can()`, quota existant) :
- `GET /api/v1/figma/connect` → redirige vers Figma (`state` signé, 10 min, lié à la session ; `code_verifier` en cookie httpOnly SameSite=Lax).
- `GET /api/v1/figma/callback?code&state` → vérifie `state`, échange le code (< 30 s), chiffre, enregistre, redirige vers le studio.
- `DELETE /api/v1/figma/connection` ; `GET /api/v1/figma/connection` → `{connected, figmaHandle?, status: 'ok'|'needs_reconnect'}`.
- `POST /api/v1/projects/{id}/figma-import` → 202 `{jobId}`. `GET …/figma-import/{jobId}` → état et rapport.
- `POST /api/v1/projects/{id}/figma-import/{jobId}/confirm` → choix du logo parmi les candidats.

```ts
FigmaImportRequest = z.object({
  fileUrl: z.string().url().max(500),      // figma.com/(file|design)/<key>/…?node-id=1-2
  nodeId: z.string().regex(/^\d+[:-]\d+$/).optional(),
  resync: z.boolean().default(false),
}).strict();
FigmaImportReport = z.object({
  fileKey: z.string(), fileVersion: z.string(), lastModified: z.string().datetime(),
  logoCandidates: z.array(z.object({ nodeId: z.string(), name: z.string(), score: z.number(), reason: z.enum(['named-logo','component','largest-vector']) })).max(8),
  chosenNodeId: z.string().nullable(),
  colors: z.array(z.object({ hex: z.string(), share: z.number().min(0).max(1), source: z.enum(['fill','style']) })).max(64),
  fonts: z.array(z.object({ family: z.string(), weight: z.number(), italic: z.boolean(), postScriptName: z.string() })).max(16),
  variants: z.array(z.object({ nodeId: z.string(), kind: z.enum(['horizontal','vertical','icon','mono']) })).max(8),
  warnings: z.array(z.string()).max(20),
});
```

Le serveur extrait `fileKey` et `nodeId` de l'URL par analyse stricte (hôte `www.figma.com` exact) ; il ne suit jamais l'URL fournie.

**Job worker** `figma.import` (pg-boss, file existante) : (1) jeton déchiffré/rafraîchi ; (2) `GET /v1/files/:key/nodes?ids=…&depth=4` ; (3) détection : frame/composant nommé `logo` (insensible à la casse), sinon plus grand nœud vectoriel de premier niveau ; plusieurs candidats : état `awaiting_confirmation` ; (4) un seul `GET /v1/images/:key?ids=<logo+variantes>&format=svg&svg_outline_text=false&svg_include_id=false` ; (5) téléchargement des SVG ; (6) `sanitizeSvg` puis le même chemin que l'upload (ADR-033 : texte vivant → conversion `vectorcraft-cli`, `ASSET_FONT_MISSING` si police absente) ; (7) analyse avec couleurs et polices exactes. Événements : `figma.import.started|awaiting_confirmation|completed|failed`.

**Erreurs** (code stable, message localisé) : `FIGMA_NOT_CONNECTED` (401), `FIGMA_TOKEN_REVOKED` (409, reconnexion), `FIGMA_FILE_NOT_FOUND` (404 Figma ou accès refusé 403 : même message pour ne rien révéler), `FIGMA_NODE_NO_LOGO` (422), `FIGMA_RATE_LIMITED` (429, `retryAfter` repris de `Retry-After`, plus `X-Figma-Upgrade-Link` si siège View/Collab : message « votre siège Figma limite les imports »), `FIGMA_SVG_INVALID` (422 après nettoyage), `FIGMA_UPSTREAM` (502). Aucun retry automatique sur 429 au-delà de `Retry-After` plafonné à 60 s ; sinon l'erreur est rendue.

**SSRF** : client HTTP unique `figmaFetch` avec liste blanche : `https://api.figma.com/` (REST) et `https://www.figma.com/oauth` (redirection) ; téléchargement d'image : seulement l'URL renvoyée par `/v1/images`, après contrôle `https:` + hôte résolu appartenant à un domaine Figma/S3 attendu (domaine exact à relever sur une réponse enregistrée, non vérifié ici), pas de redirection suivie, plafond 2 Mo, délai 10 s, type `image/svg+xml`.

## 4. Correspondance Figma → document Charta

| Figma | Charta |
|---|---|
| SVG exporté du nœud choisi | logo principal (après `sanitizeSvg`) |
| Paints `SOLID` visibles des nœuds du logo, converti 0–1 → hex, alpha ignorée sauf < 1 (alors signalé) | couleurs `origin: 'measured'`, `share` = aire du nœud ÷ aire totale des fills (fourni par l'arbre `absoluteBoundingBox`) ; fusion des teintes à ΔE < 1 |
| Style de couleur (`styles.fill`) | nom du rôle proposé, couleur `measured` |
| `TEXT` du logo : `fontFamily`, `fontWeight`, `italic` | police `origin: 'logo-detected'`, confiance 1 |
| `TEXT` hors logo (page de présentation) | polices secondaires `origin: 'measured'`, hors confiance 1 |
| Frames/composants nommés `horizontal`, `vertical`, `icon|icône`, `mono` | variantes du kit logo |
| Variables (Enterprise, option future) | couleurs `measured` si lisibles, sinon ignorées |

Resynchronisation : le worker interroge `GET /meta` (Tier 3) à l'ouverture du projet (au plus 1 fois/heure) ; si `lastModified` diffère du rapport, proposition « Mettre la charte à jour » (aucune écriture automatique).

## 5. Plugin Figma

- Package `apps/figma-plugin` (hors `packages/*` purs) : `manifest.json` (`editorType: ["figma"]`, `documentAccess: "dynamic-page"`, `networkAccess.allowedDomains: ["https://<domaine Charta>"]`, `devAllowedDomains: ["http://localhost:3000"]`), `code.ts` (sandbox Figma), `ui.html` (iframe). Dépendances de dev à autoriser : `@figma/plugin-typings`, un bundler (`esbuild`, déjà présent ? à vérifier) ; aucune dépendance d'exécution.
- **Connexion sans copier-coller** : le plugin ouvre `https://<charta>/plugin/connect?code=<id>` (ouverture par `figma.openExternal`), où l'utilisateur, déjà connecté à Charta, approuve ; le plugin interroge `POST /api/v1/plugin/session/poll` avec son `code` (secret aléatoire 256 bits généré par le plugin, valable 5 min, à usage unique) et reçoit un **jeton de plugin Charta** (distinct du jeton Figma, scope lecture seule des chartes de l'utilisateur, 30 jours, révocable) stocké dans `figma.clientStorage`.
- Lecture : `GET /api/v1/projects/{id}/export/tokens` (JSON DTCG existant) + SVG du logo. Liste des projets : `GET /api/v1/projects`.
- Création : `createPaintStyle` par rôle de couleur ; `createTextStyle` après `loadFontAsync` (repli Inter + avertissement si police absente chez le designer) ; collection de variables « Charta » (couleurs, tailles) ; une page Figma « Charta » avec un frame par page de la charte, logo par `createNodeFromSvg`. Idempotent : nom + `setPluginData('charta:id')`, la 2e exécution met à jour.
- Publication : compte Figma du propriétaire, soumission en revue (délai non vérifié).

### 5.1 État au 2026-11-22 : première tranche (F-8 partiel, sans réseau)

Décision du lead : le plugin d'export passe avant l'import REST. Livré dans `apps/figma-plugin/` :
- **Entrée** : le fichier `<marque>-tokens.json` que le studio exporte déjà (`dtcgTokens()`, dialogue d'export, carte Figma) et, en option, le SVG du logo, choisis par le designer dans la fenêtre du plugin. Aucun appel réseau (`allowedDomains: ["none"]`).
- **Sortie, idempotente** (`setPluginData('charta:id', '<slug>:<id>')`, la 2e exécution met à jour, les styles non marqués ne sont jamais touchés) : collection de variables « Charta — <marque> » (couleurs de rôle, nuancier du primaire, zone de protection et taille minimale du logo) ; un PaintStyle par couleur, lié à sa variable ; deux TextStyles (titres, texte) après `loadFontAsync`, repli Inter + avertissement ; une page « Charta — <marque> » avec un frame auto-layout A4 paysage par page (couverture, logo, couleurs, typographie), logo par `createNodeFromSvg`.
- **Écarts assumés** : (1) pas de `package.json` dans `apps/figma-plugin` : le glob `apps/*` de `pnpm-workspace.yaml` en ferait un importeur et `pnpm install --frozen-lockfile` échoue sans entrée de lockfile (essayé). Le package est donc hors workspace ; il utilise le `typescript` et le `vitest` de la racine. (2) Pas de Zod (non résoluble hors workspace) : gardes de type écrites à la main sur `unknown`, plafonds de longueur (tokens 1 000 000, logo 500 000 caractères ; taille du fichier contrôlée dans l'iframe avant lecture), logo refusé s'il contient `<script`, `<foreignObject`, `<!ENTITY` ou un `href` non local (seul `#…`), codes d'erreur stables. (3) Types de l'API Figma déclarés localement (`src/figma.d.ts`, sous-ensemble utilisé). (4) Bundler : aucun n'est autorisé ; `build.config.mjs` transpile chaque module par l'API TypeScript et les relie en un script (imports relatifs seulement).
- **Commandes** : `pnpm exec vitest run --root apps/figma-plugin` (tests), `pnpm exec tsc -p apps/figma-plugin/tsconfig.json` (types), `node apps/figma-plugin/build.config.mjs` (produit `dist/code.js` et `dist/ui.html`). `pnpm verify` couvre le format et le lint du package, **pas** ses tests ni ses types (hors turbo).
- **Charger dans Figma** (application de bureau) : construire, puis Plugins → Development → Import plugin from manifest… → `apps/figma-plugin/manifest.json`. L'`id` `charta-dev` est provisoire : le remplacer par celui que Figma attribue (§7.7) avant publication.
- **Reporté** : routes `session/poll` et jeton de plugin (F-7). Raison : il faut deux tables (code de session haché, jeton haché révocable) et leur migration dans `packages/db`, la page d'approbation `/plugin/connect`, et la route `export/tokens` côté serveur, qui n'existe pas encore (l'export est calculé dans le navigateur) : bien au-delà de 250 lignes et hors du périmètre de cette tranche. Contrat de sécurité inchangé (§5). Pour l'activer : ajouter le domaine de prod à `allowedDomains`.
- **À faire pour F-8 complet** : entrée en workspace (entrée de lockfile, Zod, `@figma/plugin-typings`, esbuild) par ADR ; pages de la charte réelles (aujourd'hui quatre pages fixes, faute de plan de pages dans l'export DTCG) ; images des mockups ; essai manuel dans Figma.

## 6. Tickets, tests, risques

| Ticket | Taille | Contenu |
|---|---|---|
| F-1 | M | Schémas Zod, table `figma_connection` + migration réversible, chiffrement AES-GCM, effacement RGPD |
| F-2 | M | OAuth connect/callback/déconnexion, `state` + PKCE, rafraîchissement avec verrou |
| F-3 | S | `figmaFetch` (liste blanche, plafonds) + analyse d'URL Figma |
| F-4 | L | Job `figma.import` : détection logo, couleurs, polices, variantes, export SVG, `sanitizeSvg` |
| F-5 | M | Routes d'import, confirmation, erreurs, quota, contrats `docs/04` |
| F-6 | M | UI studio : « Connecter Figma », coller l'URL, confirmation du logo, resynchronisation, i18n FR/EN |
| F-7 | M | Connexion du plugin (session/poll, jeton de plugin) côté serveur |
| F-8 | L | `apps/figma-plugin` : styles, variables, pages |

Tests : fixtures de réponses Figma **enregistrées** (`nodes`, `images`, 401, 403, 404, 429 avec en-têtes, nœud sans logo, SVG hostile) rejouées par un `fetch` injecté ; **aucun appel réseau en CI** (échec si `fetch` réel). Chiffrement : aller-retour, altération détectée, mauvais `userId` en AAD refusé. Test de sabotage par ticket (AGENTS.md §4). Le plugin : logique pure testée sous Vitest avec une maquette de l'objet `figma`.

Risques pour hayatou : (1) jeton Figma et clé `FIGMA_TOKEN_KEY` (fuite par journaux, sauvegardes, rotation de clé : prévoir `keyId`) ; (2) CSRF OAuth (`state`, PKCE), redirection ouverte sur `redirect_uri` (valeur fixe) ; (3) SSRF par URL d'image signée ; (4) SVG hostile (scripts, `foreignObject`, entités, taille) : `sanitizeSvg` obligatoire, pas de contournement parce que la source est « Figma » ; (5) URL Figma d'un fichier tiers : l'accès suit les droits de l'utilisateur Figma, pas ceux de Charta ; (6) jeton de plugin volé : portée lecture seule, révocable ; (7) injection via noms de nœuds/polices (texte non fiable, échappé, plafonné).

## 7. Mode d'emploi du propriétaire (actions uniques)

1. Figma → menu du compte → « My apps » ([figma.com/developers/apps](https://www.figma.com/developers/apps)) → créer une app : nom « Charta », logo, description.
2. Redirect URLs : `http://localhost:3000/api/v1/figma/callback` (dev) et `https://<domaine>/api/v1/figma/callback` (prod). Les noms exacts des champs sont à relever à l'écran (non vérifiés).
3. Scopes : cocher `file_content:read` et `file_metadata:read` seulement.
4. Copier Client ID et Client secret (secret affiché une fois).
5. Ajouter dans `.env.local` et dans les secrets de prod : `FIGMA_CLIENT_ID`, `FIGMA_CLIENT_SECRET`, `FIGMA_REDIRECT_URI`, `FIGMA_TOKEN_KEY` (32 octets aléatoires : `openssl rand -base64 32`).
6. Publier l'app OAuth pour les autres utilisateurs si Figma l'exige (revue, délai non vérifié).
7. Plugin : Figma → Plugins → Development → créer un plugin pour obtenir l'`id`, le reporter dans `manifest.json`, puis publier depuis le compte du propriétaire.

**Décisions pour le propriétaire** : (a) accepter que le choix du fichier se fasse par URL collée (pas de liste Figma : impossible pour une app publique) ; recommandation : oui ; (b) variables Figma : ignorées sauf Enterprise ; recommandation : oui ; (c) autoriser `@figma/plugin-typings` (+ bundler) en dépendances de dev ; recommandation : oui.
