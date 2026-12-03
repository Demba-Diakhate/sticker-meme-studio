# Refonte UI/UX de l’éditeur — 2026-11-29 / 2026-11-30

> Travaux post-MVP réalisés sur `dev`, sans ouvrir de nouvelle phase dans la roadmap.
> Production promue le 2026-11-29 vers `dpl_8fwc5xixF7MCTYmxWNkqHq2MgzV7`
> (précédemment `dpl_7yShBjuBgZjMwffM3K6iov9ZLahJ`) pour la première itération.
> Les seconde (scène ajustée et panneaux repliables) et troisième (canvas mobile
> compact) itérations sont validées en local et sur Preview
> (`dpl_4apPc3tzMmaBDb7upmXSuMLcyEaU`), sans promotion en production. La quatrième
> (barres d’actions et d’outils compactes sur téléphone) est validée en local et
> sur Preview (`dpl_MUqZh5QvgyTJRUF8JfvWk1edHQC7`), sans promotion.

## Objectif

Rapprocher l’éditeur d’un studio type Canva/Figma : coque sombre dense, trois zones
visibles sur desktop, scène centrale prépondérante, actions de document toujours
accessibles et panneaux repliables en barre inférieure sur mobile. Aucune donnée
fictive ni nouvelle dépendance n’a été introduite.

## Itération 2 — scène ajustée et panneaux repliables

À la demande de l’utilisateur, l’espace de travail a été optimisé sans toucher aux
dimensions réelles du document :

- `useEditor()` expose `displayScale` et `fitToViewport()`. Le canvas garde ses
  dimensions internes (`1080 × 1080`, `1080 × 1350`, `1200 × 675`, `512 × 512`) pour
  l’export et le JSON ; seul l’affichage CSS est réduit via
  `setDimensions(..., { cssOnly: true })`.
- Le facteur d’affichage est calculé depuis la zone réellement visible, avec un
  `ResizeObserver` au montage, au changement de format et à chaque ouverture ou
  fermeture de panneau. La légende conserve le préfixe `1080 × 1080 px —` et
  indique `affiché à X %`.
- Un bouton **Ajuster à l’écran** réinitialise le zoom logique et recalcule
  l’affichage ; le zoom Fabric existant reste disponible à côté.
- La bibliothèque et l’inspecteur sont **fermés par défaut**. Le rail gauche ouvre
  et referme la bibliothèque (ou saute directement à Texte, Formes ou Images) ;
  le rail droit ouvre et referme les onglets **Propriétés**, **Calques** et
  **Historique**. La scène récupère automatiquement la place libérée.
- Le sélecteur de format est déplacé dans la barre d’actions supérieure via
  `FormatMenu` (`Carré`, `Portrait`, `Paysage`, `Sticker`). Le libellé accessible
  complet (`Portrait — 1080 × 1350`) est conservé pour les E2E.
- Sur mobile, les bottom sheets sont placées au-dessus de la barre inférieure, qui
  reste cliquable pour refermer le panneau actif ; le voile et le bouton de
  fermeture restent disponibles.

## Itération 3 — canvas mobile compact

À la demande de l’utilisateur, le rendu mobile a été inspecté puis rapproché de la
logique Canva : bouton **Fit**, page largement dégagée autour du dessin et outils
restant en bas d’écran. Aucune copie d’interface ni nouvelle dépendance.

- L’inspection DOM initiale montrait un canvas de **322 px sur 390 px** (83 % de
  la largeur), une page haute de **726 px pour 640 px de fenêtre** à 360 × 640 et
  un ajustement qui dérivait de 322 à 292 px après redimensionnement.
- `EditorCanvas` mesure désormais une zone en position absolue, indépendante des
  dimensions du canvas. Le `ResizeObserver` ne réagit plus à sa propre correction.
- `EditorShell` utilise `h-dvh overflow-hidden` sur toutes les tailles : la page
  elle-même ne défile plus sur téléphone.
- `EditorLayout` applique sous 640 px des marges compactes (64 px horizontales,
  32 px verticales) et un plafond de **288 px** au canvas affiché. Les dimensions
  internes du document et les exports restent inchangés.
- `Toolbar` passe sur une seule ligne défilante en mobile ; **Ajuster à l’écran**
  et le zoom sont placés en premier et les séparateurs ne se compriment plus.

Après correction, le canvas affiché mesure **258 px** à 390 × 844, **214 px** à
360 × 640, **288 px** à 430 × 932 et **672 px** à 820 × 1180. Aucun débordement
vertical de page n’est observé à ces tailles, le bouton **Ajuster à l’écran**
reste visible à `x = 17` sur mobile et le bottom sheet « Créer » reste ouvrable.

## Itération 4 — barres d’actions et d’outils compactes (validée sur Preview)

À la suite de la plainte selon laquelle l’espace de travail mobile dépassait
encore trop de l’écran, l’inspection DOM a montré que la page et la scène ne
défilent plus, mais que les boutons **Enregistrer**, **Exporter** et **Publier**
s’étendaient jusqu’à `x = 524` sur une fenêtre de 390 px. Le compteur
`1 / 80 éléments` et le dernier outil débordaient aussi de la barre défilante.

- Les trois actions de document affichent désormais seulement leur icône sous
  640 px. Le libellé accessible est conservé avec `aria-label` et `title`, pour
  les E2E comme pour les lecteurs d’écran ; le texte complet revient à partir de
  `sm`.
- `Toolbar` réduit ses boutons de `36` à `32 px`, ses espacements et ses marges
  sous `sm`. Le pourcentage de zoom et le compteur d’objets sont masqués sur
  téléphone ; ils restent visibles sur tablette et desktop, où
  `1 / 80 éléments` continue d’être vérifié.
- **Ajuster à l’écran**, le zoom, les actions d’historique et les outils de
  sélection restent présents et accessibles, sans défilement horizontal de la
  barre à 390 × 844 et 360 × 640.

Après correction, aucun élément de la page ne dépasse horizontalement ou
verticalement à 390 × 844, 360 × 640 et 430 × 932 ; le canvas reste à **258 px**,
**222 px** et **288 px** respectivement. Les bottom sheets « Créer », « Calques »
et « Historique » restent ouvrables.

## Réalisations

### Desktop

- `EditorShell` remplace `ProtectedPage` sur `/editor/meme` et `/editor/sticker` :
  en-tête compact, navigation privée et zone de travail hauteur plein écran.
- `EditorLayout` organise l’espace en rail d’outils (56 px), panneaux repliables
  de création (288 px) et d’inspection (320 px), et scène flexible. Les panneaux
  sont fermés au départ et défilent indépendamment quand ils sont ouverts.
- Le rail gauche ouvre la bibliothèque ou saute vers Texte, Formes et Images ;
  le rail droit ouvre les onglets Propriétés, Calques et Historique.
- La barre d’actions regroupe Enregistrer, Exporter et Publier au-dessus de la scène.
- `Toolbar` passe en boutons icônes denses avec infobulles et libellés accessibles ;
  le compteur d’objets reste au format `1 / 80 éléments`.

### Mobile et tablette

- Barre inférieure à quatre entrées : Créer, Modifier, Calques, Historique.
- Panneaux ouverts en bottom sheet avec fond de voile et bouton de fermeture.
- Le canvas est ajusté à la zone visible sans défilement par défaut ; un
  `overflow-auto` reste comme filet de sécurité en cas de zoom fort. Le fond
  damier apparaît pour le sticker et pour un fond transparent.
- Aucun débordement horizontal ou vertical de la scène détecté à 390, 820 et
  1440 px ; la barre inférieure reste visible au-dessus des bottom sheets.

### Préservation fonctionnelle

- `useEditor()` reste l’unique source de vérité ; aucun composant n’importe Fabric.js.
- Aucun changement de validation, de migration, de RLS, de publication ni de
  dépendance.
- Sélecteurs E2E conservés : titre `Meme Maker`, `Zone de dessin`,
  `/1080 × 1080 px —/`, `Portrait`, `Nouveau texte`, `Ajouter le texte`,
  `1 / 80 éléments`, `Enregistrer`, `Exporter`, `Publier`.

## Fichiers

| Fichier | Changement |
| --- | --- |
| `src/components/layout/EditorShell.tsx` | Créé : coque dédiée aux éditeurs, session derrière `Suspense` ; hauteur `h-dvh` sans défilement de page. |
| `src/components/editor/EditorLayout.tsx` | Rail, panneaux repliables, scène, barre d’actions, bottom sheets, `ResizeObserver` et marges de fit compactes sous 640 px. |
| `src/components/editor/FormatMenu.tsx` | Créé : sélecteur de format compact dans la barre d’actions. |
| `src/components/editor/Toolbar.tsx` | Boutons compacts, compteur conservé sur desktop, **Ajuster à l’écran** en tête et barre sans débordement sur mobile. |
| `src/components/editor/EditorCanvas.tsx` | Scène ajustable, zone de mesure absolue indépendante du canvas, fond damier optionnel, libellé d’aperçu. |
| `src/hooks/use-editor.ts` | `displayScale` et `fitToViewport()` sans changer les dimensions du document. |
| `src/types/editor.ts`, `src/lib/editor/constants.ts` | `shortLabel` des formats et `displayScale` du snapshot. |
| `src/components/projects/SaveDialog.tsx`, `src/components/editor/ExportDialog.tsx`, `src/components/editor/PublishDialog.tsx` | Boutons d’action en icône sous `sm`, avec `aria-label` et `title` inchangés pour les E2E. |
| `tests/e2e/flow.spec.ts` | Contrôles d’ajustement, de repli des panneaux, de non-débordement à 360/390/820/1440 px, de taille compacte du canvas et de présence des actions dans le viewport sur mobile. |
| `src/app/(protected)/editor/meme/page.tsx` | Utilise `EditorShell`. |
| `src/app/(protected)/editor/sticker/page.tsx` | Utilise `EditorShell`. |

## Vérifications réellement exécutées

### Itération 1 (promue en production)

- `npm test` : **44/44** réussis.
- `npx tsc --noEmit` : réussi.
- `npm run lint` : réussi.
- `npm run build` : réussi, Cache Components et Partial Prefetching actifs.
- `npm run e2e` : **31/31** réussis en local (11 flux, 5 sécurité/API, 15 smoke
  Chromium/Firefox/WebKit), avec les sélecteurs historiques inchangés.
- Preview Vercel `dpl_42J7RMR8NoUNCdqmMkZmeiYTeUbz` déployée depuis `dev`
  (`dcbabba`) sur `https://sticker-meme-studio-nmzl8tlg7-demba-diakhates-projects.vercel.app` ;
  `npm run e2e` **31/31** réussis contre cette Preview avec les variables Supabase
  hébergées. Après accord explicite, cette Preview a été promue le 2026-11-29
  vers la production `dpl_8fwc5xixF7MCTYmxWNkqHq2MgzV7`.
- `npm run e2e` **31/31** réussis contre `https://sticker-meme-studio.vercel.app`
  après promotion, avec les variables Supabase hébergées. Contrôles HTTP rejoués
  sur le même alias : `/`, `/memes`, `/stickers`, `/explore`, `/login`, `/register`,
  `/robots.txt` et `/sitemap.xml` en `200` ; `/dashboard`, `/editor/meme` et
  `/admin` en `307` sans session.
- Test Playwright temporaire (supprimé après exécution) : connexion d’un compte
  fixture, ouverture de `/editor/meme` à 1440, 820 et 390 px, contrôle
  `expectNoHorizontalOverflow`, capture d’écran et mesure des zones. À 1440 px,
  le corps fait 900 px de haut, le rail 56 px, le panneau de création 288 px,
  la scène 776 px et l’inspecteur 320 px. À 390 px, la barre inférieure est
  visible et le panneau « Créer » s’ouvre avec le champ `Nouveau texte`.

### Itération 2 (validée en local et sur Preview, non promue)

- `npm test` : **44/44** réussis après les modifications.
- `npx tsc --noEmit` : réussi.
- `npm run lint` : réussi sans avertissement.
- `npm run build` : réussi avec Cache Components et Partial Prefetching actifs.
- `npm run e2e` : **31/31** réussis en local. Le scénario 2 vérifie désormais
  l’absence de défilement horizontal et vertical de la scène, l’ajustement du
  canvas, l’ouverture et la fermeture des deux panneaux et l’absence de
  débordement à 820 et 390 px. Les exports restent en `1080 × 1350`.
- Deux échecs intermédiaires ont été corrigés avant le run final : un sélecteur
  E2E trop large (`getByLabel` trouvait aussi le bouton de fermeture) et un état
  de fermeture qui laissait le panneau mobile ouvert.
- Test Playwright temporaire (supprimé après exécution) : mesure de la scène et
  du canvas à 1440, 820 et 390 px. Aucun débordement de page ni de scène ;
  canvas affiché à **545 × 545 px** à 1440 et 820 px, **322 × 322 px** à 390 px,
  contre `1080 × 1080 px` en dimensions internes. Ouverture et fermeture des
  bottom sheets « Créer » et « Calques » vérifiées à 390 px.

### Itération 3 (validée en local et sur Preview, non promue)

- `npm test` : **44/44** réussis.
- `npx tsc --noEmit` : réussi.
- `npm run lint` : réussi sans avertissement.
- `npm run build` : réussi avec Cache Components et Partial Prefetching actifs.
- `npm run e2e` : **31/31** réussis en local. Le scénario 2 vérifie en plus
  l’absence de débordement vertical de la page, un canvas affiché `<= 280 px` à
  390 px, la présence dans le viewport du bouton **Ajuster à l’écran** et un
  retour à un canvas `> 400 px` après 1440 px.
- Test Playwright temporaire (configuration, scénario et captures supprimés
  après exécution) : mesures à 390 × 844, 360 × 640, 430 × 932 et 820 × 1180,
  bouton **Ajuster à l’écran** visible dans la barre défilante et ouverture du
  bottom sheet « Créer » vérifiées.
- Preview Vercel `dpl_4apPc3tzMmaBDb7upmXSuMLcyEaU` déployée depuis `dev`
  (`880c3ab`) sur `https://sticker-meme-studio-ibkktkp4s-demba-diakhates-projects.vercel.app` :
  `npm run e2e` **31/31 réussis** avec les variables Supabase hébergées, y compris
  les contrôles mobiles ajoutés au scénario 2. Contrôles HTTP rejoués (`200`
  public, `307` privé) et fixtures supprimées (`auth.users = 1`, `0` profil E2E,
  `0` création, `0` projet, `0` signalement). Aucune promotion demandée ni
  effectuée.

### Itération 4 (validée en local et sur Preview, non promue)

- Inspection Playwright temporaire (configuration, scénario et captures supprimés
  après exécution) : à 390 × 844, 360 × 640, 430 × 932, iPhone 13 et Pixel 7, la
  page reste à `scrollWidth = innerWidth` et aucun élément visible ne dépasse
  horizontalement ou verticalement. Mesure initiale des actions à `x = 524`, puis
  absence de débordement après correction ; canvas à 258/222/288 px et toolbar
  haute de 59 px sans `scrollWidth` supérieur à `clientWidth`.
- `npm test` : **44/44** réussis.
- `npx tsc --noEmit` : réussi.
- `npm run lint` : réussi sans avertissement.
- `npm run build` : réussi avec Cache Components et Partial Prefetching actifs.
- `npm run e2e` : **31/31** réussis en local. Le scénario 2 couvre maintenant
  360 × 640 en plus de 390 × 844, vérifie l’absence de débordement horizontal de
  la page et de la barre d’outils, et exige que **Ajuster à l’écran**,
  **Enregistrer**, **Exporter** et **Publier** soient dans le viewport. Les
  sélecteurs historiques, dont `1 / 80 éléments` à 1440 px, restent inchangés.
- Preview Vercel `dpl_MUqZh5QvgyTJRUF8JfvWk1edHQC7` déployée depuis `dev`
  (`d880351`) sur `https://sticker-meme-studio-pyw01ehow-demba-diakhates-projects.vercel.app` :
  `npm run e2e` **31/31 réussis** avec les variables Supabase hébergées, y compris
  les nouveaux contrôles mobiles du scénario 2. Contrôles HTTP rejoués (`200`
  public, `307` privé) et fixtures supprimées (`auth.users = 1`, `0` profil E2E,
  `0` création, `0` projet, `0` signalement). Aucune promotion demandée ni
  effectuée.

## Phase 9 — refonte UI complète (P0 + P1 + P2)

Source visuelle : `C:\Users\DELL\Downloads\UI_SPEC.md`. Périmètre et arbitrages dans
`DECISIONS.md`. Les lots sont exécutés dans l’ordre, chacun avec ses vérifications.

### UI-0 — Fondations ✅ (local)

- `src/styles/tokens.css` : palette framboise et neutre, rôles clair/sombre,
  typographie (11 → 56 px), rayons, ombres 1–4 et page, z-index, mouvement,
  cibles tactiles et largeurs de contrôles. `prefers-reduced-motion` coupe
  déplacements et échelles.
- `src/app/globals.css` : import des tokens, `@theme inline` (breakpoints `xs` à
  `2xl`, couleurs de rôles, ombres renommées `--shadow-e*` pour éviter
  l’autoréférence), variants `pointer-fine`, `pointer-coarse` et
  `compact-landscape`, focus visible 2 px et mode `forced-colors`.
- `src/app/layout.tsx` : Inter via `next/font/google` (`latin`, `latin-ext`,
  `display: 'swap'`, `preload: false`), racine `bg-app font-sans text-ink`.
- `src/config/messages.fr.ts` : source unique des textes §26 et §25, avec
  `message()` pour les jetons. Les formats canoniques en reprennent les libellés.
- `src/hooks/use-breakpoint.ts` : largeur → `xs/sm/md/lg/xl/2xl`, mode
  mobile/tablette/bureau, paysage compact, modalité de pointeur ; abonnement
  `useSyncExternalStore` SSR-safe, sans user-agent.
- `src/lib/editor/constants.ts` : identifiants canoniques `meme-carre`,
  `meme-portrait`, `meme-paysage` (1280 × 720 selon §24.1) et
  `sticker-whatsapp` ; `LEGACY_FORMAT_IDS` conserve les anciens identifiants.
- `src/components/ui/` : Button, IconButton, Field, Checkbox, Switch, Slider,
  Popover, Dialog, BottomSheet non modale, AdaptiveOverlay, Toast + `useToast`,
  Tabs, Menu, Tooltip, Select, ScrollArea, Skeleton, Separator, Chip et barrel.
  Radix fournit l’accessibilité ; `vaul` est écarté (voir `DECISIONS.md`).
- Le `setState` synchronisé de `Slider` est un ajustement dérivé pendant le
  rendu, et `AdaptiveOverlay` remonte par `key={mode}` : aucun `setState` dans
  un effet, conformément à la règle React 19 du lint.
- Vérifications réellement exécutées : `npx tsc --noEmit` réussi, `npm run lint`
  sans erreur ni avertissement, `npm test` **44/44**, `npm run build` réussi,
  `npm run e2e` **31/31** en local. Les sélecteurs E2E restent historiques à ce
  stade ; leur alignement sur la spec est prévu avec les lots UI-5/UI-6.
- Aucune promotion ni Preview demandée pour UI-0.

### UI-1 — Coquille bureau ✅ (local)

- `src/styles/tokens.css` : variables de la coquille (barre supérieure 56, rail
  72, panneau 360, barre contextuelle 48, barre du bas 44), réduites à 64/320
  entre 1024 et 1279 px, et `--panel-w: 0` quand `data-panel-collapsed="true"`.
- `src/components/layout/EditorShell.tsx` : coque pleine hauteur `h-dvh` sans
  défilement de page ; la description reste annoncée aux lecteurs d’écran.
- `src/components/layout/EditorAccount.tsx` et `AccountMenu.tsx` : session
  résolue côté serveur dans un `<Suspense>` au fallback non interactif ; menu
  client avec les cinq liens privés existants et la déconnexion.
- `src/components/editor/shell/TopBar.tsx` : logo lien `/`, menu Fichier,
  Redimensionner, annuler/rétablir, état « Prêt à enregistrer », titre éditable
  (80 caractères) et emplacement du compte. Le `TooltipProvider` est local à la
  barre ; sans lui, le prerender échouait avec `Tooltip must be used within
  TooltipProvider`.
- `src/components/editor/shell/ResizeMenu.tsx` : popover des formats canoniques
  du mode, avec format courant coché. Le sélecteur historique `Portrait` reste
  porté par `FormatMenu` dans la barre d’actions, sans doublon.
- `src/components/editor/shell/BottomBar.tsx` : barre du bas de 44 px, paliers
  de zoom 10 – 800 %, « Ajuster », zoom 100 %, plein écran et raccourcis.
- `src/features/editor/ui-store.ts` : store Zustand de l’interface (onglets,
  repli du panneau, sélection, zoom, mode ajusté, panneau mobile) ; seul
  `ui.panel.collapsed` est persisté dans `localStorage`.
- `src/components/editor/EditorLayout.tsx` : grille bureau rail/secondaire/
  scène/inspecteur, rail à sept onglets avec les `aria-label` historiques,
  panneau repliable, barre d’outils existante conservée, barre du bas et feuilles
  mobiles. Les dimensions internes du document et les exports restent inchangés.
- `Toolbar` et `FormatMenu` adoptent les couleurs de rôles des tokens au lieu
  des couleurs en dur de l’ancienne barre sombre. Les sélecteurs E2E historiques
  (`Meme Maker`, `Zone de dessin`, `1080 × 1080 px —`, `Portrait`, `Nouveau
  texte`, `Ajouter le texte`, `1 / 80 éléments`, `Enregistrer`, `Exporter`,
  `Publier`, `Bibliothèque`, `Texte et emojis`, `Propriétés`, `Ajuster à
  l’écran`) restent inchangés.
- Contrôle navigateur temporaire (configuration, scénario et capture supprimés
  après exécution) : `header = 56 px`, `rail = 72 px`, `bottom = 44 px`,
  `--panel-w = 360 px`, aucun débordement horizontal ou vertical à 1440 × 900
  et 390 × 844.
- Vérifications réellement exécutées : `npx tsc --noEmit` réussi, `npm run lint`
  sans erreur ni avertissement, `npm test` **44/44**, `npm run build` réussi,
  `npm run e2e` **31/31** en local après la correction du doublon des actions
  `Enregistrer` / `Exporter` / `Publier` dans la barre supérieure.
- Écarts délibérément reportés aux lots suivants : la recherche et les
  contenus des panneaux (UI-3), les libellés « Partager » / « Télécharger » de
  la barre supérieure et les raccourcis clavier globaux (UI-5/UI-6). Les actions
  de sauvegarde, d’export et de publication restent dans la barre d’actions
  existante pour préserver les sélecteurs E2E.
- Aucune promotion ni Preview demandée pour UI-1.

### UI-2 — Canvas et sélection ✅ (local)

- `src/types/editor.ts` et `src/lib/editor/constants.ts` : `GuideLine`,
  `ObjectBounds`, champs de sélection du snapshot (police, graisse, italique,
  souligné, barré, interlettrage, interligne, angle, retournements, limites),
  paliers de taille, polices système autorisées et palette exacte.
- `src/hooks/use-editor.ts` : poignées Fabric dimensionnées pour rester constantes
  à l’écran malgré `displayScale` (angles ronds, pastilles latérales 8 × 20,
  rotation ronde décalée), visibilité par type d’objet, guides magnétiques
  (centre et bords, seuil 6 px souris / 10 px tactile, désactivables avec Ctrl/⌘),
  alignement, ordre, retournements, déplacement au pixel, sélection
  suivante/précédente, tout sélectionner, désélection et édition de texte.
  `serialize()` exclut désormais l’`ActiveSelection` et le curseur de gomme.
- Correction d’un blocage rencontré pendant le lot : Fabric 7.4.0 crée les
  `controls` par instance (`InteractiveFabricObject.createControls()`), pas sur
  `FabricObject.prototype`. Une configuration globale provoquait
  `Cannot read properties of undefined (reading 'tl')` et empêchait
  l’initialisation du canvas. Les poignées sont maintenant configurées sur
  chaque objet et sur la sélection active, jamais sur un prototype inexistant.
- `src/components/editor/shell/ContextBar.tsx` : barre contextuelle de 48 px avec
  états vide, texte, image/forme et multi-sélection. Elle regroupe police,
  taille, couleur, gras/italique/souligné/barré, alignement, espacement, effets,
  position/ordre, opacité et redimensionnement. Les popovers sont ceux de UI-0 ;
  les textes viennent exclusivement de `messages.fr.ts`.
- `src/components/editor/shell/ColorPopover.tsx` : palette, couleur personnalisée
  et pipette native lorsque le navigateur la fournit. La pipette est rendue en
  permanence pour éviter une divergence d’hydratation SSR/client ; un clic sans
  API disponible ne modifie rien.
- `src/components/editor/shell/SelectionOverlay.tsx` : mini-barre flottante
  verrouiller/dupliquer/supprimer/plus, masquée par CSS avec délai pendant les
  transformations. Aucun `setState` synchrone dans un effet, conformément au lint
  React 19.
- `src/components/editor/EditorCanvas.tsx` : guides positionnés dans le repère
  affiché et emplacement de la mini-barre ; la zone de mesure du
  `ResizeObserver` reste indépendante du canvas.
- `src/components/editor/EditorLayout.tsx` : câblage de la barre contextuelle et
  des raccourcis `Ctrl/⌘+A`, `Tab`/`Maj+Tab`, flèches (1 px, `Maj` 10 px),
  `Entrée`, `Échap`, `Ctrl/⌘+B/I/U`, `Ctrl/⌘+Maj+X`, `Ctrl/⌘+0` (ajuster) et
  `Ctrl/⌘+1` (100 %). La boîte « Raccourcis clavier » les liste. Les champs
  de saisie et les dialogues ne sont pas interceptés.
- Contrôle navigateur temporaire (compte supprimé après exécution) : à
  1440 × 900, 820 × 1180 et 390 × 844, aucun débordement de page ou de scène,
  en-tête 56 px, barre contextuelle 48 px, barre du bas 44 px, mini-barre
  visible uniquement avec une sélection. Un guide vertical de 1 px est apparu
  lors d’un glissement proche du centre ; les popovers Effets, Position et
  Espacement se sont ouverts avec leurs libellés ; `Ctrl+A` sélectionne,
  `Échap` désélectionne, sans `pageerror`. Les sélecteurs E2E historiques
  restent uniques pour `Enregistrer`, `Exporter`, `Publier`, `Redimensionner`
  et `Portrait`.
- Vérifications réellement exécutées : `npx tsc --noEmit` réussi, `npm run lint`
  sans erreur ni avertissement, `npm test` **44/44**, `npm run build` réussi,
  `npm run e2e` **31/31** en local, y compris les 11 scénarios de flux qui
  avaient été bloqués par l’erreur Fabric.
- Aucune promotion ni Preview demandée pour UI-2.

### UI-3 — Panneaux ✅ (local)

- `src/components/editor/panels/` : sept panneaux réellement câblés sur les onglets
  du rail et de la barre mobile — Modèles (`templates`, catégories actives, recherche),
  Éléments (14 formes vectorielles et emojis par catégorie), Texte (styles par
  défaut et 12 styles de meme), Importer (cache IndexedDB, 50 images maximum),
  Arrière-plan (couleurs unies et transparence), Outils (contour sticker,
  retournement, remplacement d'image ; suppression d'arrière-plan et recadrage
  explicitement désactivés) et Projets (projets Supabase de l'utilisateur,
  recherche, ouverture, renommage et suppression). Les états vides distinguent
  désormais « aucun texte », « aucune image » et « aucun projet ».
- `src/lib/editor/shapes.ts` et `src/lib/editor/validation.ts` : tracés des formes
  intégrés, validation des dimensions 50–4096 px et des chemins `Path` ; la liste
  blanche de sérialisation inclut `paintFirst`. Deux tests unitaires supplémentaires
  portent la suite de **44/44 à 46/46**.
- `src/hooks/use-editor.ts` : nouvelles commandes (`addStyledText`, `addEmoji`,
  `addShape`, `replaceSelectedImage`, `resizeDocument`, `flipSelected`,
  `updateSelected`, `loadDocument`, `clearCanvas`) sans déplacer la logique Fabric
  hors du hook unique.
- `src/features/library/service.ts` : `project_data` des modèles validé par
  `validateCanvasDocument()` avant exposition au panneau Modèles. Aucun modèle ni
  sticker fictif n'est ajouté.
- `src/components/editor/shell/ResizeMenu.tsx` : formats historiques et taille
  personnalisée 50–4096 px avec cadenas de proportions et adaptation du contenu.
  `src/components/editor/shell/DownloadMenu.tsx` : types PNG/JPG/WebP/WhatsApp/
  Telegram, échelle ×0,5–×4 plafonnée à 4096 px, qualité conditionnelle, fond
  transparent, compression vers une cible de poids, estimation après 300 ms,
  copie, filigrane réel uniquement sur les exports génériques et nom de fichier
  normalisé. Le déclencheur « Télécharger » est distinct du bouton « Exporter ».
- `src/config/messages.fr.ts` : tous les nouveaux libellés visibles sont
  centralisés ; les sélecteurs E2E historiques restent inchangés et uniques.
- Contrôle navigateur temporaire (configuration, scénario et compte supprimés
  après exécution) : ouverture des sept panneaux, popovers Télécharger et
  Redimensionner, absence de débordement horizontal à 320, 390, 820, 1440 et
  2560 px, feuille mobile « Créer » toujours ouvrable, aucun `pageerror`. La
  vérification a fait corriger l'état vide « Aucun texte » qui apparaissait à tort
  dans Images et Projets, le libellé « projets.empty », les options d'échelle et
  de filigrane du panneau Télécharger, ainsi que deux boutons désactivés qui
  portaient encore un `onClick` mort.
- Vérifications réellement exécutées sur l'état final : `npx tsc --noEmit` réussi,
  `npm run lint` sans erreur ni avertissement, `npm test` **46/46**,
  `npm run build` réussi, `npm run e2e` **31/31** en local.
- Aucune promotion ni Preview demandée pour UI-3.

### UI-4 — Mobile et tablette ✅ (local)

- `src/app/layout.tsx` exporte `viewport` (`width=device-width`, `initialScale=1`,
  `viewportFit=cover`, `interactiveWidget=resizes-content`). `src/styles/tokens.css`
  applique les hauteurs 48 px (téléphone), 52 px (tablette) et 44 px (paysage
  compact), les largeurs de rail/panneau correspondantes et les arrêts de feuille
  45/88 dvh. `src/app/globals.css` ajoute les zones de sécurité, le blocage du
  défilement du `body` dans l'éditeur, `overscroll-behavior: none`, `touch-action:
  none` sur la scène et le masquage compact pendant l'édition de texte.
- `src/components/ui/BottomSheet.tsx` : feuille Radix non modale, poignée de
  glisser 36 × 4, en-tête 48 px, deux arrêts, geste de fermeture/réduction/
  agrandissement et contenu `overscroll-contain`. `AdaptiveOverlay` l'utilise
  désormais sous forme de feuille de réglage au lieu d'un popover sur téléphone.
- `src/components/editor/shell/MobileToolbar.tsx` : barre du bas à trois états —
  A (sept outils), B (outils selon le type de sélection) et C (édition de texte
  avec « Terminé »). Les cibles sont larges et toutes les actions passent par
  `useEditor` ; les outils non implémentés restent désactivés.
- `src/hooks/use-canvas-gestures.ts` : Pointer Events avec seuil 6 px, appui long
  450 ms, double toucher, panoramique sur le vide quand le zoom dépasse l'ajustement,
  pincement objet ou vue selon la boîte de sélection élargie de 24 px, menu
  contextuel neutralisé. `src/hooks/use-editor.ts` ajoute `exitTextEditing`,
  `panBy`, `zoomAroundPoint`, `hitTest`, un champ Fabric à 16 px et le suivi IME
  pour ne pas interrompre la composition.
- `TopBar` est responsive : retour et menu « ⋯ » sur téléphone, annuler/rétablir,
  état d'enregistrement centré, compte masqué sous `sm`, bouton Télécharger en
  icône seule sous 380 px. `EditorLayout` bascule les panneaux/rails sur `md`,
  monte les feuilles et la barre mobile, synchronise le store UI avec la sélection,
  le zoom et l'édition de texte, et ajuste le canvas au clavier virtuel via
  `visualViewport`. `FormatMenu` passe en icônes tactiles de 44 px sous 380 px
  pour que les trois actions `Enregistrer`, `Exporter` et `Publier` restent dans
  le viewport à 320 px sans dupliquer de sélecteur E2E.
- Contrôle navigateur temporaire (configuration, scénario et compte supprimés
  après exécution) : 320 × 568, 390 × 844, 820 × 1180, 844 × 390, 1440 × 900 et
  2560 × 1440 sans débordement horizontal ni vertical de la page ou de la scène ;
  barre mobile présente uniquement sous 768 px ; canvas ≤ 288 px sous 390 px ;
  actions historiques dans le viewport ; cibles de la barre mobile ≥ 44 px ;
  feuilles « Modèles », « Texte » et « Fichier » ouvertes et fermées ; états A/B/C
  de la barre observés avec ajout de texte, « Terminé » et retour à l'état A ;
  aucun `pageerror`, aucune erreur console.
- Vérifications réellement exécutées sur l'état final : `npx tsc --noEmit` réussi,
  `npm run lint` sans erreur ni avertissement, `npm test` **46/46**,
  `npm run build` réussi, `npm run e2e` **31/31** en local.
- Aucune promotion ni Preview demandée pour UI-4.

### UI-5 — Pages ✅ (local)

- Routes canoniques livrées : `/modeles`, `/modeles/[slug]`, `/editeur`. Alias
  historiques conservés : `/memes`, `/stickers`, `/explore`, `/meme/[slug]`,
  `/sticker/[slug]`, `/editor/meme`, `/editor/sticker`. `/editeur` est ajouté
  aux préfixes protégés et à `robots.ts` ; `/modeles` et les modèles actifs sont
  ajoutés au sitemap.
- Accueil `/` refondue : hero avec recherche GET `/modeles?q=`, 8 raccourcis de
  format, reprise « Reprendre où vous en étiez » uniquement à partir des projets
  Supabase réels (section omise sans session), sections modèles/stickers,
  « Comment ça marche », FAQ accordéon et JSON-LD `FAQPage` avec `<` échappé.
  Aucun mode « sans compte » fictif n'est présenté.
- Galerie `/modeles` : recherche, tri `Nouveautés`/`A–Z` (pas de « Populaires »
  fictif), catégories collantes, grille masonry, pagination `?page=N`, état vide
  avec suggestions. Le détail `/modeles/[slug]` affiche breadcrumb, aperçu, infos
  honnêtes (licence/auteur non renseignés si absents), personnalisation, copie de
  lien, modèles similaires et barre d'action mobile.
- `/editeur` : `EditorEntry` lit `searchParams` côté client derrière `<Suspense>`
  avec fallback non interactif. Gère `format`, `modele`, `p/project`, `w/h`,
  `tab=projects`, reprise du dernier projet et dialogue de taille personnalisée.
  `EditorLayout` applique `initialFormat/document/projectId/title/tab/notice`
  après `snapshot.ready`. `GET /api/templates/[slug]` expose les modèles actifs.
- `/signaler?modele={slug}` est honnête : `POST /api/reports` exige un `creationId`,
  donc aucun signalement de modèle n'est persisté ; la page oriente vers `/explore`.
- Proxy : `/modeles/[slug]` vérifié via `activeTemplateExists()` avant rendu pour
  un vrai `404` sous Cache Components. `SaveDialog` conserve l'écriture `?project=`
  pour les E2E historiques, tout en lisant `p` ou `project`.
- Textes visibles centralisés dans `src/config/messages.fr.ts` ; `TemplateCard`
  rendu en `article` pour permettre une composition correcte dans des listes.
  `src/lib/editor/creation-formats.ts` ajoute 10 presets et la validation des
  dimensions personnalisées (50–4096).
- Vérifications réellement exécutées : `npm test` **52/52**, `npx tsc --noEmit`
  réussi, `npm run lint` sans erreur ni avertissement, `npm run build` réussi.
  `npm run e2e` : flow-chromium **11/11** relancé après correctif `SaveDialog`
  (`?project=` conservé) ; security-api **5/5** et smoke **15/15** verts lors du
  run complet précédent (même codebase, seul correctif SaveDialog appliqué ensuite).
- Aucune Preview ni promotion demandée pour UI-5.

### UI-6 — Accessibilité, performance, QA visuelle ✅ (local)

- Nouvelle dépendance de développement `@axe-core/playwright@4.10.2` (0 vulnérabilité
  signalée par `npm audit` au moment de l'ajout) ; aucune dépendance d'exécution
  ajoutée.
- `tests/e2e/qa.ts` centralise les 14 viewports obligatoires de `UI_SPEC.md`
  (320×568, 360×740, 390×844, 412×915, 430×932, 768×1024, 820×1180, 1024×768,
  1280×800, 1440×900, 1920×1080, 2560×1440, 844×390, 667×375), le helper
  `prepareForQa` (police Inter chargée, animations coupées), `expectNoSeriousA11yViolations`
  (axe-core, tags WCAG 2.x A/AA), la détection de débordement horizontal et la
  recherche de cibles tactiles inférieures à 44×44 (liens en ligne exclus).
- `tests/e2e/a11y.spec.ts` (projet `a11y`, Chromium 1440×900) : **12/12** scénarios
  axe sans violation sérieuse/critique sur `/`, `/modeles`, `/memes`, `/stickers`,
  `/explore`, `/login`, `/register`, `/signaler`, le détail de modèle, l'éditeur
  vide, l'éditeur avec texte sélectionné (barre contextuelle) et la feuille de
  téléchargement. Les fixtures (utilisateur, modèle actif) sont créées via la clé
  de service et supprimées en fin de suite.
- `tests/e2e/responsive.spec.ts` (projet `responsive`, Chromium `hasTouch: true`) :
  **15/15** — un scénario par viewport obligatoire vérifiant l'absence de
  défilement horizontal des pages publiques, les cibles tant qu'ils sont tactiles,
  puis un scénario de zoom navigateur à 200 % qui reste utilisable.
- Corrections responsive issues de ces tests : logo `SiteHeader` en `min-h-11 min-w-0`,
  `CreateDesignMenu` en libellé court/plein via CSS (`sm:hidden`/`hidden sm:inline`)
  pour supprimer le décalage SSR avant hydratation, recherche d'accueil et de
  `/modeles` à `h-11`, bouton de recherche en `pointer-coarse:size-11`, `INPUT_CLASS`
  à `min-h-11`.
- Raccourcis clavier (`src/components/editor/EditorLayout.tsx`) : `?` ouvre
  `ShortcutsDialog`, `Ctrl/⌘+S` déclenche `editor:save` (dialog de sauvegarde),
  `Ctrl/⌘+D` duplique la sélection, `Ctrl/⌘+U` bascule le soulignement en canvas ;
  `preventDefault()` appliqué sur S, D, G, U hors champs de saisie et jamais dans
  un `input`/`textarea`. `messages.fr.ts` complété (`shortcuts.save/duplicate/help/browser`).
  `SaveDialog` écoute `editor:save` et ferme sur Escape immédiatement via `onKeyDown`
  React (course avec l'écouteur `window` corrigée).
- `tests/e2e/interaction.spec.ts` (projet `interaction`, Chromium 1440×900) :
  **6/6** — ouverture de l'aide et neutralisation de Ctrl+G/U (vérifiée par
  `dispatchEvent(...) === false`), Ctrl+S, Ctrl+D, inactivité des raccourcis dans
  un champ, budget d'interaction et budget de chargement.
  - Budget d'interaction (UI_SPEC §19.5) mesuré sur la bascule « Gras » (rendu
    React + Fabric), médiane de 3 essais après un essai à froid : **34,0 ms** en
    exécution isolée, **59,0 ms** lors du run complet (seuil 100 ms).
  - Budget de chargement mesuré sur 2 contextes neufs (sans cache) avec émulation
    CDP 4 Gbit/s et 60 ms de latence, canvas prêt via `[data-testid="canvas-stage"] canvas` :
    **539 ms** en isolé, **1 402 ms** lors du run complet (seuil 3 000 ms).
- `tests/e2e/visual.spec.ts` (projet `visual`, Chromium 1440×900) : **7/7**
  captures `toHaveScreenshot` stables deux fois de suite — accueil 390/1440,
  galerie 820, connexion 390, signaler 1440, éditeur 1440 et 390. Baselines
  versionnées dans `tests/e2e/__screenshots__/visual/`. `openHealthyEditor`
  recharge l'éditeur et vérifie l'initialisation Fabric avant capture (le bandeau
  d'erreur transitoire du serveur de dev décalait la mise en page) ; l'alerte
  Next dev tools (`p[role="alert"]` uniquement) est tolérée.
- Configuration Playwright : nouveaux projets `a11y`, `responsive`, `interaction`,
  `visual` ; `snapshotPathTemplate` vers `__screenshots__/{projectName}` ;
  `expect.toHaveScreenshot` global `maxDiffPixelRatio: 0.002`, `animations: 'disabled'`,
  `caret: 'hide'`.
- Vérifications réellement exécutées sur l'état final : `npm test` **52/52**,
  `npx tsc --noEmit` réussi, `npm run lint` sans erreur ni avertissement,
  `npm run build` réussi, `npm run e2e` **71/71** en local
  (flow-chromium 11/11, security-api 5/5, smoke 15/15, a11y 12/12,
  responsive 15/15, interaction 6/6, visual 7/7).
- Aucune Preview ni promotion demandée pour UI-6 ; la production reste
  `dpl_8fwc5xixF7MCTYmxWNkqHq2MgzV7`.

### Itération 5 — conformité stricte à `UI_SPEC.md` ✅ (local et production)

Correction demandée après UI-6 : l’éditeur devait suivre la spécification « à la
lettre » (canvas réel, page blanche, barres uniques, éléments hors spec retirés,
panneau latéral à côté du rail, route et nom uniques).

- **P1 — canvas réel** : suppression de l’aperçu factice et du message
  « Le canvas n’est pas prêt. » ; `fitToViewport()` applique `Math.min(1, …)` et
  `applyDisplaySize` borne l’échelle entre 0,1 et 1 (UI_SPEC §9.2). Ajout de
  texte, déplacement et export PNG sont vérifiés par le scénario 3 et le
  scénario 6 des E2E ; aucun `pageerror` ni erreur console.
- **P2 — page blanche** : fond `--bg-workspace`, page blanche aux dimensions du
  document, ombre `--shadow-page`, damier 8 px pour les stickers ; le cadre
  sombre arrondi et le badge sont supprimés (UI_SPEC §9.1).
- **P3 — barres** : une seule barre contextuelle de 48 px (UI_SPEC §11.1) et une
  barre supérieure de 56 px conforme au §6, avec « Télécharger » comme action
  principale à droite. Les anciennes barres empilées et les doublons
  (annuler/rétablir, zoom, « Redimensionner », état d’enregistrement) sont
  retirés ; les actions passent par le menu « Fichier » et les événements
  `editor:save|export|publish`.
- **P4 — éléments hors spec** : compte utilisateur, compteur « 0 / 80 éléments »,
  inspecteur « Édition » à droite et mention « Pages 1/1 » supprimés. La
  sauvegarde locale automatique remplace l’indicateur permanent : un seul
  brouillon par navigateur (`meme-studio:draft.v1`), écrit au plus une fois par
  seconde sur changement de `snapshot.revision` (UI_SPEC §28.2/§19.5).
- **P5 — structure et routes** : panneau latéral à côté du rail (360 px ≥ 1280,
  320 px de 1024 à 1279, 300 px en tablette) selon §8 ; route canonique
  `/editeur?format=meme-carre` (§24.3) ; nom unique « Meme & Sticker Studio »
  centralisé dans `src/config/site.ts`.
- **Correctif de robustesse découvert par les E2E** : `EditorEntry` ne remonte
  plus l’éditeur à chaque changement de `searchParams`. La sauvegarde écrivait
  `?project=…` via `history.replaceState`, ce qui déclenchait un remontage et
  vidait visuellement le canvas. Les paramètres initiaux sont désormais capturés
  une fois et les changements explicites de projet/taille utilisent une
  génération dédiée.
- **Instrumentation de test** : `data-object-count`, `data-canvas-width` et
  `data-canvas-height` exposés sur `[data-testid="canvas-stage"]` pour remplacer
  les assertions sur le compteur d’éléments supprimé. Les E2E utilisent la route
  `/editeur?format=meme-carre`, le menu « Fichier », la poignée
  « Replier/Déplier le panneau » et les onglets `role="tab"`.
- **Vérifications réellement exécutées** : `npm test` **52/52**,
  `npx tsc --noEmit`, `npm run lint` (aucun avertissement) et `npm run build`
  réussis. Suite E2E complète rejouée contre le build de production
  (`next start` sur le port 3001, `E2E_BASE_URL`) : **71/71** (flow 11/11,
  security 5/5, smoke 15/15, a11y 12/12, responsive 15/15, interaction 6/6,
  visual 7/7). Budgets UI_SPEC §19.5 observés sur ce build : interaction
  **16,5 ms** < 100 ms, éditeur prêt **1 044–1 180 ms** < 3 s. En dev, le budget
  de chargement dépasse 3 s à cause des 1,17 Mo de bundles propres à Next dev
  (devtools, client, React DOM de développement) : la mesure de référence est
  donc celle du build de production.
- Captures et mesures aux quatre viewports demandés : 1920×1080 (canvas 868 px,
  panneau 360, rail 72), 1280×800 (canvas 588 px, panneau 360, rail 72),
  768×1024 (canvas 356 px, panneau 300, rail 64), 390×844 (canvas 358 px,
  panneau/rail 0, barre mobile). Aucun défilement horizontal ou vertical de page,
  état vide visible, aucun `pageerror`. Captures dans
  `C:/Users/DELL/AppData/Local/Temp/opencode/ui-shots/`.
- Les baselines `visual-editeur-1440.png` et `visual-editeur-390.png` sont
  régénérées ; les cinq autres captures restent inchangées. Aucune Preview Vercel
  dédiée : le 2026-12-03, la PR #1 `dev → main` a été mergée sur accord explicite
  de l'utilisateur et la production `dpl_B5phNPgjcVGb34HcfXnZD56wb9XR` (`Ready`
  35 s, alias `https://sticker-meme-studio.vercel.app`) sert cette itération ;
  contrôles HTTP verts (200 `/`, `/modeles`, `/login` ; 307 `/editeur` ; 404 slug
  absent). Les E2E distants n'ont pas été rejoués sur l'alias après le merge.

## Limites

- Audit axe-core automatisé livré en UI-6 (`tests/e2e/a11y.spec.ts`) : 12 scénarios
  sans violation sérieuse/critique. Aucun audit Lighthouse complet et aucun
  appareil iOS/Android réel.
- Les itérations 2 et 3 sont déployées et validées sur la Preview
  `dpl_4apPc3tzMmaBDb7upmXSuMLcyEaU`, mais non promues : la production reste sur
  `dpl_8fwc5xixF7MCTYmxWNkqHq2MgzV7`, qui contient l’itération 1. L’itération 4
  est déployée et validée sur `dpl_MUqZh5QvgyTJRUF8JfvWk1edHQC7`, mais non promue.
- La validation de la Preview et la promotion de l’itération 1 sont consignées
  dans `docs/DEPLOYMENT.md` §6 et §10. La PR #1 `dev → main` reste ouverte et
  n’a pas été mergée ; la production a été déployée depuis `dev`.
- Aucune phase de la roadmap n’a été rouverte : Phases 0 à 8 restent terminées.
