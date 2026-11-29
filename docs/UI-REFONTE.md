# Refonte UI/UX de l’éditeur — 2026-11-29

> Travaux post-MVP réalisés sur `dev`, sans ouvrir de nouvelle phase dans la roadmap.
> Production promue le 2026-11-29 vers `dpl_8fwc5xixF7MCTYmxWNkqHq2MgzV7`
> (précédemment `dpl_7yShBjuBgZjMwffM3K6iov9ZLahJ`) pour la première itération.
> La seconde itération (scène ajustée et panneaux repliables) est validée en local
> et reste à valider sur Preview avant toute nouvelle promotion.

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
| `src/components/layout/EditorShell.tsx` | Créé : coque dédiée aux éditeurs, session derrière `Suspense`. |
| `src/components/editor/EditorLayout.tsx` | Rail, panneaux repliables, scène, barre d’actions, bottom sheets et `ResizeObserver`. |
| `src/components/editor/FormatMenu.tsx` | Créé : sélecteur de format compact dans la barre d’actions. |
| `src/components/editor/Toolbar.tsx` | Boutons compacts, compteur conservé et bouton **Ajuster à l’écran**. |
| `src/components/editor/EditorCanvas.tsx` | Scène ajustable, zone de mesure, fond damier optionnel, libellé d’aperçu. |
| `src/hooks/use-editor.ts` | `displayScale` et `fitToViewport()` sans changer les dimensions du document. |
| `src/types/editor.ts`, `src/lib/editor/constants.ts` | `shortLabel` des formats et `displayScale` du snapshot. |
| `tests/e2e/flow.spec.ts` | Contrôles d’ajustement, de repli des panneaux et de non-débordement à 390/820/1440 px. |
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

### Itération 2 (validée en local, non promue)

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

## Limites

- Aucun audit axe/Lighthouse complet, aucun appareil iOS/Android réel.
- L’itération 2 n’a pas encore été déployée sur Preview ni promue : la production
  reste sur `dpl_8fwc5xixF7MCTYmxWNkqHq2MgzV7`, qui contient l’itération 1.
- La validation de la Preview et la promotion de l’itération 1 sont consignées
  dans `docs/DEPLOYMENT.md` §6 et §10. La PR #1 `dev → main` reste ouverte et
  n’a pas été mergée ; la production a été déployée depuis `dev`.
- Aucune phase de la roadmap n’a été rouverte : Phases 0 à 8 restent terminées.
