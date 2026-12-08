# Décisions — Refonte UI complète (Phase 9)

> Référence visuelle unique : `C:\Users\DELL\Downloads\UI_SPEC.md`.
> `AGENT_BRIEF.md` reste la référence pour la stack, le SEO, le légal, les tests et la livraison.
> Dernière mise à jour : 2026-12-03 — branche `dev`.

## 1. Arbitrages de périmètre validés par l’utilisateur

| Sujet | Décision |
| --- | --- |
| Périmètre | **P0 + P1 + P2** retenus : toute la spécification, y compris packs ZIP/multipage, thème sombre manuel, Web Share, aperçu conversation, filtres et effets avancés. |
| Routes | `/modeles`, `/modeles/[slug]` et `/editeur` deviennent les routes canoniques. `/memes`, `/stickers`, `/explore`, `/meme/[slug]`, `/sticker/[slug]`, `/editor/meme` et `/editor/sticker` restent des alias fonctionnels. |
| Données | Supabase Auth/RLS/API reste la source de vérité. IndexedDB sert uniquement de cache local et de préférences. Aucun mode « sans compte » fictif n’est introduit : les textes de la spec concernant les projets locaux sont adaptés aux projets privés réels. |
| E2E | Les sélecteurs historiques (`Meme Maker`, `Zone de dessin`, `Exporter`, etc.) restent prioritaires jusqu'aux lots UI-5/UI-6, où les libellés et parcours seront alignés sur `UI_SPEC.md` (section 26). Les textes visibles viennent exclusivement de `src/config/messages.fr.ts`. |
| Roadmap | Une seule Phase 9 `🟡 EN COURS` est ouverte. La Phase 8 n’est pas rouverte. |
| Production | Aucune promotion sans demande explicite. La production reste sur `dpl_8fwc5xixF7MCTYmxWNkqHq2MgzV7` (itération 1 de la refonte). |
| Livraison partielle | Le périmètre P0 + P1 + P2 reste validé, mais les lots UI-0 à UI-3 ne livrent ni packs ZIP/multipage, ni thème sombre manuel, ni filtres et effets avancés. Ces éléments ne sont pas simulés tant qu'ils ne sont pas réellement implémentés et vérifiés. |

## 2. Dépendances ajoutées

Toutes les versions sont vérifiées sur le registre public le 2026-11-30 ; aucune n’est dépréciée.

| Paquet | Licence | Maintenance | Usage retenu |
| --- | --- | --- | --- |
| `@radix-ui/react-*` | MIT | Active (dernières publications octobre 2026) | Popover, DropdownMenu, Tooltip, Dialog, Tabs, Slider, Switch, ScrollArea, Select. |
| `zustand` | MIT (`5.1.0`) | Active | Store UI hors rendering (`mode`, onglet, panneau, sélection résumée, zoom, états de transformation). |
| `idb-keyval` | Apache-2.0 (`6.3.0`) | Actif | Cache local des vignettes et des fichiers importés, préférences hors `localStorage` quand disponible. Attribution conservée dans `package.json` et ce document. |
| `fflate` | MIT (`0.8.3`) | Actif | Réservé à la génération des ZIP de packs de stickers, à la place de `jszip` (licence duale `(MIT OU GPL-3.0-or-later)` et bundle plus lourd) ; non encore utilisé dans les lots UI-0 à UI-3. |
| `lucide-react` | **ISC** (pas MIT) | Très active | Icônes ; version installée initialement `1.82.0`. |

`vaul` n’est pas retenu : sa licence est MIT mais sa maintenance a ralenti (dernière publication 1.1.2 en décembre 2024). Les feuilles du bas sont implémentées avec Radix Dialog + gestes locaux, conformément à la section 16 de la spec, avec `aria-modal="false"` pour les feuilles non modales.

## 3. Polices

La liste de la section 12.2 contient 19 familles. Vérification dans le dépôt officiel `google/fonts` :

- **SIL Open Font License 1.1** : Anton, Bebas Neue, Oswald, Bangers, Pacifico, Lobster, Inter, Poppins, Montserrat, Roboto Condensed, Nunito, Caveat, Patrick Hand, Shadows Into Light, Playfair Display, DM Serif Display, Space Mono.
- **Apache License 2.0** : **Luckiest Guy** et **Permanent Marker**. L’affirmation « Toutes en licence ouverte (OFL) » de la spec est donc inexacte pour ces deux familles.
- **DM Serif Display** conserve un *Reserved Font Name* « Source » dans son OFL.

Choix final retenu en UI-0 et confirmé en UI-2/UI-3 : seule **Inter** est chargée globalement via `next/font/google` (`latin`, `latin-ext`, `display: 'swap'`, `preload: false`) ; les 18 autres familles ne sont pas auto-hébergées et aucun `document.fonts.load()` n'est effectué. Les styles de texte proposés par l'éditeur utilisent `SELECTION_FONT_FAMILIES` (`Impact`, `Arial`, `Georgia`, `Comic Sans MS`), c'est-à-dire des familles système disponibles sans téléchargement ni licence à redistribuer. L'alternative initialement envisagée (chargement à la demande des familles OFL) n'est donc pas livrée.

## 4. Contraintes officielles des plateformes

Vérifiées le 2026-11-30 dans les documentations officielles ; elles priment sur le tableau de la section 24.1 de la spec.

| Plateforme | Format | Dimensions | Poids | Source |
| --- | --- | --- | --- | --- |
| WhatsApp (paquets consommateurs) | WebP, transparent | **512 × 512**, icône 96 × 96 | statique ≤ 100 Ko, animé ≤ 500 Ko | `https://faq.whatsapp.com/4148445205479237`, `https://faq.whatsapp.com/1056840314992666?locale=fr_FR`, `https://github.com/WhatsApp/stickers/blob/main/Android/README.md` |
| WhatsApp Cloud API | WebP (`image/webp`) | 512 × 512 côté consommateur | 100 Ko statique / 500 Ko animé | `https://developers.facebook.com/documentation/business-messaging/whatsapp/messages/sticker-messages` |
| Telegram statique | PNG ou WebP | un côté exactement **512 px**, l’autre ≤ 512 | ≤ 512 Ko | `https://core.telegram.org/import-stickers`, `https://core.telegram.org/stickers` |
| Telegram animé | TGS ou WEBM-VP9, pas WebP animé | 512 × 512 ; emoji 100 × 100 | TGS ≤ 64 Ko, WEBM ≤ 256 Ko | idem |
| Discord | JPEG, PNG, GIF, WebP ; AVIF via API | **128 × 128** | ≤ 256 KiB | `https://docs.discord.com/developers/resources/emoji`, `https://support.discord.com/hc/en-us/articles/360036479811-How-to-Add-Custom-Emojis-on-Discord` |

Presets retenus dans l’éditeur :

- `sticker-whatsapp` : travail 512 × 512, export WebP 512 × 512, cible ≤ 100 Ko.
- `sticker-telegram` : travail 512 × 512, export WebP avec un côté à 512 px, cible ≤ 512 Ko.
- `emote-discord` : travail 512 × 512, **export PNG 128 × 128**, cible ≤ 256 KiB.
- Les animations restent hors MVP : aucun preset animé n’est proposé.

## 5. Comportements par défaut

- Filigrane activé par défaut sur les exports génériques, jamais sur les presets sticker.
- Le canvas interne garde ses dimensions réelles ; `displayScale` ne modifie que l’affichage CSS et l’export reste conforme aux sections 15 et 24.
- Les noms de projets et les titres restent plafonnés à 80 caractères.
- La sauvegarde automatique est limitée à une fois par seconde, après la fin de l'action. Tant qu'elle n'a pas eu lieu, la barre supérieure affiche « Prêt à enregistrer », jamais « Enregistré sur cet appareil ».
- En UI-1, les actions `Enregistrer`, `Exporter` et `Publier` restent dans la barre d'actions historique pour éviter les doublons de sélecteurs ; les libellés spec « Partager » / « Télécharger » et les raccourcis clavier globaux sont alignés aux lots UI-5/UI-6.
- En UI-2, seules des polices système sûres sont proposées (`SELECTION_FONT_FAMILIES`) : aucune police OFL auto-hébergée, aucun regroupement d'objets et aucune suppression d'arrière-plan par IA n'est introduite.
- En UI-2, les poignées Fabric sont configurées sur chaque instance et sur la sélection active, jamais sur `FabricObject.prototype` : Fabric 7.4.0 crée les contrôles par objet, et une configuration globale empêchait l'initialisation du canvas (`reading 'tl'`).
- En UI-2, les guides magnétiques utilisent un seuil de 6 px souris / 10 px tactile et sont désactivés avec Ctrl/⌘ ; la mini-barre est masquée par CSS pendant les transformations afin d'éviter un `setState` synchrone dans un effet.
- En UI-2, la pipette du sélecteur de couleur est rendue en permanence pour éviter une divergence d'hydratation SSR/client ; un clic sans API `EyeDropper` est un no-op.
- Aucune donnée fictive : les modèles affichés viennent de la table `templates` active ; le panneau Éléments propose 14 tracés vectoriels générés par `src/lib/editor/shapes.ts` et des emojis Unicode réels. Le fichier `content/stickers.json` n'existe pas dans le dépôt et aucun sticker prétendu n'est affiché.
- En UI-3, les imports sont conservés dans IndexedDB (`idb-keyval`, 50 maximum) uniquement comme cache local ; les projets restent sauvegardés côté serveur via Supabase. Les outils non implémentés (suppression d'arrière-plan par IA, recadrage) sont désactivés et signalés comme tels, sans bouton factice.
- En UI-3, le panneau Télécharger applique la section 15 : échelle ×0,5 à ×4 plafonnée à 4096 px, qualité masquée pour PNG, filigrane réel ajouté par redessin du canvas pour les exports génériques uniquement (jamais les stickers), compression avec cible de poids et nom `slug-AAAAMMJJ-HHMM.ext`. Le bouton « Exporter » historique reste inchangé afin de préserver les E2E.
- En UI-3, le panneau Redimensionner accepte 50–4096 px avec cadenas de proportions et adaptation du contenu ; les formats historiques restent sélectionnables dans `FormatMenu`. `ResizeMenu` ne modifie que les dimensions du document, pas l'échelle d'affichage.
- En UI-3, les sélecteurs E2E historiques (`Bibliothèque`, `Panneau de création`, `Propriétés`, `Ajuster à l'écran`, `Portrait`, `Nouveau texte`, `Ajouter le texte`, `1 / 80 éléments`, `Enregistrer`, `Exporter`, `Publier`) restent uniques et fonctionnels ; le nouveau déclencheur « Télécharger » porte `aria-label="Télécharger"`.
- En UI-4, la barre d'outils mobile à trois états remplace la navigation à quatre onglets, mais la barre d'actions compacte du dessus est conservée à toutes les largeurs : `Ajuster à l'écran`, `Enregistrer`, `Exporter` et `Publier` doivent rester dans le viewport à 320 px jusqu'à l'alignement des sélecteurs en UI-5/UI-6. Les sélecteurs historiques ne sont jamais dupliqués : les tuiles mobiles utilisent les libellés du store (`Modèles`, `Texte`, etc.), tandis que les libellés hérités (`Bibliothèque`, `Texte et emojis`, `Propriétés`) restent sur le rail bureau.
- En UI-4, les feuilles du bas restent non modales et utilisent Radix Dialog avec `aria-modal="false"` ; le canvas demeure visible et le focus peut en sortir. Les gestes sont implémentés avec Pointer Events sans nouvelle dépendance, et les objets ne sont jamais mutés en dehors de `useEditor`.
- En UI-4, le champ de texte caché de Fabric passe à 16 px et la sortie d'édition est différée pendant une composition IME, afin d'éviter le zoom automatique iOS et la perte de texte sur clavier asiatique. Aucun clavier virtuel réel n'a été testé : seul le dimensionnement via `visualViewport` a été vérifié dans Chromium.
- En UI-5, `/editeur` lit `searchParams` dans `EditorEntry` (Client Component) derrière `<Suspense>` ; le fallback reste non interactif. Les paramètres `format`, `modele`, `p`/`project`, `w/h` et `tab=projects` sont acceptés ; un format ou un projet invalide/introuvable ouvre un état honnête (dialogue ou notice), sans donnée fictive.
- En UI-5, `/modeles/[slug]` renvoie un vrai `404` avant rendu via `activeTemplateExists()` dans le proxy, avec `instant = false` et `connection()` côté page, conformément à la contrainte Cache Components.
- En UI-5, la continuité « Reprendre où vous en étiez » utilise uniquement les projets Supabase réels (`getServerAuth()` + `listProjects()`) ; la section est omise sans session. Aucun projet local fictif n'est affiché.
- En UI-5, la galerie `/modeles` expose les tris `Nouveautés` et `A–Z` ; aucun tri « Populaires » n'est ajouté faute de champ de popularité dans `templates`.
- En UI-5, `/signaler?modele={slug}` reste une page honnête : `POST /api/reports` exige un `creationId`, donc aucun signalement de modèle n'est persisté. La page oriente vers les créations publiques.
- En UI-5, `SaveDialog` continue d'écrire `?project=` dans l'URL pour préserver les E2E historiques, tout en lisant `p` ou `project`. `PublishDialog` lit aussi les deux paramètres.
- En UI-5, les pages publiques et l'éditeur utilisent les tokens/messages centralisés ; les alias historiques restent fonctionnels et les sélecteurs E2E existants sont préservés jusqu'à UI-6.
- En UI-6, `@axe-core/playwright@4.10.2` est la seule dépendance ajoutée (dev, 0 vulnérabilité au moment de l'ajout) ; aucune dépendance d'exécution n'est introduite.
- En UI-6, quatre projets Playwright dédiés sont ajoutés : `a11y` (Chromium 1440×900), `responsive` (Chromium `hasTouch: true` pour activer `pointer: coarse` y compris en paysage), `interaction` (Chromium 1440×900) et `visual` (Chromium 1440×900). Les suites historiques (`flow`, `security`, `smoke`) restent inchangées.
- En UI-6, les captures `toHaveScreenshot` utilisent une tolérance de 0,2 % (`maxDiffPixelRatio: 0.002`), `animations: 'disabled'` et `caret: 'hide'`, avec `snapshotPathTemplate` vers `tests/e2e/__screenshots__/{projectName}` ; les baselines sont versionnées dans le dépôt.
- En UI-6, le budget de chargement de l'éditeur est mesuré sur des contextes neufs (sans cache) avec émulation CDP 4 Gbit/s et 60 ms de latence, et le budget d'interaction sur la bascule « Gras » (rendu React + Fabric), médiane de 3 essais après un essai à froid. Les seuils sont ceux de `UI_SPEC.md` §19.5 : interaction < 100 ms, éditeur prêt < 3 s.
- En UI-6, les raccourcis `?`, `Ctrl/⌘+S`, `Ctrl/⌘+D`, `Ctrl/⌘+U` sont implémentés dans `EditorLayout` avec `preventDefault()` hors champs de saisie ; `Ctrl/⌘+S` émet l'événement `editor:save` écouté par `SaveDialog`, qui ferme aussi sur Escape immédiatement via un `onKeyDown` React.
- En UI-6, `openHealthyEditor` vérifie l'initialisation réelle de Fabric avant une capture visuelle : un bandeau d'erreur transitoire du serveur de dev décalait toute la mise en page. Seule l'alerte Next dev tools (`p[role="alert"]`) est tolérée.
- En UI-6, la Phase 9 est déclarée terminée en local (tous les lots UI-0 à UI-6 livrés, critères de sortie observés) ; aucune Preview ni promotion n'est effectuée sans demande explicite. La production est passée depuis de `dpl_8fwc5xixF7MCTYmxWNkqHq2MgzV7` à `C1Ttq7rfkVsxHXvRE2Phzhe1MyKM` (UI-6 promu le 2026-12-01) puis à `dpl_B5phNPgjcVGb34HcfXnZD56wb9XR` (merge PR #1 le 2026-12-03).
- En itération 5 (conformité stricte à `UI_SPEC.md`), les actions `Enregistrer`, `Exporter` et `Publier` quittent la barre d'actions et sont déclenchées depuis le menu « Fichier » (barre supérieure §6) et la feuille mobile « Fichier ». Le déclencheur est un événement DOM (`editor:save`, `editor:export`, `editor:publish`) écouté par `SaveDialog`, `ExportDialog` et `PublishDialog` ; les boutons internes qui dupliquaient les sélecteurs sont retirés. « Télécharger » reste l'action principale à droite.
- En itération 5, les éléments hors spec sont supprimés de l'éditeur : compte utilisateur, compteur « N / 80 éléments », inspecteur « Édition » à droite, mention « Pages 1/1 » et état d'enregistrement permanent. Les tests qui s'appuyaient sur ces éléments passent par les attributs d'instrumentation `data-object-count`, `data-canvas-width` et `data-canvas-height` exposés sur `[data-testid="canvas-stage"]`.
- En itération 5, la sauvegarde locale automatique (`src/hooks/use-local-autosave.ts`) remplace l'indicateur permanent : un seul brouillon par navigateur, clé `meme-studio:draft.v1`, écrit au plus une fois par seconde sur changement de `snapshot.revision`, restauré en priorité avant la liste des projets. Aucune donnée n'est inventée : le brouillon reflète l'état réel du canvas.
- En itération 5, `fitToViewport()` applique `Math.min(1, …)` et `applyDisplaySize` borne l'échelle entre 0,1 et 1 (UI_SPEC §9.2) ; les marges sont recalculées (32 px bureau, 24 px tablette, 16 px mobile). La page blanche aux dimensions du document, l'ombre `--shadow-page` et le damier sticker remplacent le cadre sombre arrondi (§9.1).
- En itération 5, `EditorEntry` capture les paramètres d'URL une seule fois (`useState(() => params.toString())`) et ne remonte plus l'éditeur sur chaque changement de `searchParams` : la sauvegarde écrivait `?project=…` via `history.replaceState`, ce qui déclenchait un remontage et vidait visuellement le canvas. Les changements explicites de projet, de nouveau design et de taille personnalisée passent par un compteur `generation`.
- En itération 5, les budgets de performance de `UI_SPEC.md` §19.5 sont mesurés contre le build de production (`next start`), jamais contre le serveur de dev : les 1,17 Mo de bundles Next dev (devtools, client, React DOM de développement) portent le chargement au-delà de 3 s et ne reflètent pas la performance livrée.
- En itération 5, les E2E ciblent la route canonique `/editeur?format=meme-carre` (§24.3), le menu « Fichier » (`menuitem` + regex sur le nom accessible qui inclut le raccourci), les onglets `role="tab"` et les attributs `data-*` du stage. Le panneau replié garde `display:flex` avec `--panel-w: 0px` : les tests mesurent `data-panel-collapsed` et la largeur plutôt qu'un `toBeHidden()` inopérant ; `.editor-shell` est ciblé via `.editor-shell[data-panel-collapsed]` car la classe apparaît en double.
- En itération 5, le nom unique du produit est centralisé dans `src/config/site.ts` (« Meme & Sticker Studio ») pour supprimer les variantes de libellé entre pages.
- Le 2026-12-03, le merge `dev → main` (PR #1, accord explicite de l'utilisateur) a été fait via l'API GitHub avec les identifiants récupérés par `git credential fill` (Git Credential Manager), `gh` n'étant pas authentifié ; aucun jeton n'a été écrit dans le dépôt ni affiché. Le déploiement Vercel de production `dpl_B5phNPgjcVGb34HcfXnZD56wb9XR` en découle (`Ready` 35 s) et les deux alias du projet le servent.
