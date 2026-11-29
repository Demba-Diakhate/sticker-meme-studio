# Refonte UI/UX de l’éditeur — 2026-11-29

> Travaux post-MVP réalisés sur `dev`, sans ouvrir de nouvelle phase dans la roadmap.
> Production promue le 2026-11-29 vers `dpl_8fwc5xixF7MCTYmxWNkqHq2MgzV7`
> (précédemment `dpl_7yShBjuBgZjMwffM3K6iov9ZLahJ`) pour la première itération.
> Les seconde (scène ajustée et panneaux repliables) et troisième (canvas mobile
> compact) itérations sont validées en local et sur Preview
> (`dpl_4apPc3tzMmaBDb7upmXSuMLcyEaU`), sans promotion en production.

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
| `src/components/editor/Toolbar.tsx` | Boutons compacts, compteur conservé, **Ajuster à l’écran** et ligne défilante sur mobile. |
| `src/components/editor/EditorCanvas.tsx` | Scène ajustable, zone de mesure absolue indépendante du canvas, fond damier optionnel, libellé d’aperçu. |
| `src/hooks/use-editor.ts` | `displayScale` et `fitToViewport()` sans changer les dimensions du document. |
| `src/types/editor.ts`, `src/lib/editor/constants.ts` | `shortLabel` des formats et `displayScale` du snapshot. |
| `tests/e2e/flow.spec.ts` | Contrôles d’ajustement, de repli des panneaux, de non-débordement à 390/820/1440 px et de taille compacte du canvas sur mobile. |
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

## Limites

- Aucun audit axe/Lighthouse complet, aucun appareil iOS/Android réel.
- Les itérations 2 et 3 sont déployées et validées sur la Preview
  `dpl_4apPc3tzMmaBDb7upmXSuMLcyEaU`, mais non promues : la production reste sur
  `dpl_8fwc5xixF7MCTYmxWNkqHq2MgzV7`, qui contient l’itération 1.
- La validation de la Preview et la promotion de l’itération 1 sont consignées
  dans `docs/DEPLOYMENT.md` §6 et §10. La PR #1 `dev → main` reste ouverte et
  n’a pas été mergée ; la production a été déployée depuis `dev`.
- Aucune phase de la roadmap n’a été rouverte : Phases 0 à 8 restent terminées.
