# Refonte UI/UX de l’éditeur — 2026-11-29

> Travaux post-MVP réalisés sur `dev`, sans ouvrir de nouvelle phase dans la roadmap.
> Production promue le 2026-11-29 vers `dpl_8fwc5xixF7MCTYmxWNkqHq2MgzV7`
> (précédemment `dpl_7yShBjuBgZjMwffM3K6iov9ZLahJ`).

## Objectif

Rapprocher l’éditeur d’un studio type Canva/Figma : coque sombre dense, trois zones
visibles sur desktop, scène centrale prépondérante, actions de document toujours
accessibles et panneaux repliables en barre inférieure sur mobile. Aucune donnée
fictive ni nouvelle dépendance n’a été introduite.

## Réalisations

### Desktop

- `EditorShell` remplace `ProtectedPage` sur `/editor/meme` et `/editor/sticker` :
  en-tête compact, navigation privée et zone de travail hauteur plein écran.
- `EditorLayout` organise l’espace en quatre colonnes : rail d’outils (56 px),
  panneau de création (288 px), scène flexible (776 px à 1440 px) et inspecteur
  (320 px). Les panneaux défilent indépendamment.
- Le rail permet de sauter vers Format, Texte, Formes, Images, Calques,
  Propriétés et Historique.
- La barre d’actions regroupe Enregistrer, Exporter et Publier au-dessus de la scène.
- `Toolbar` passe en boutons icônes denses avec infobulles et libellés accessibles ;
  le compteur d’objets reste au format `1 / 80 éléments`.

### Mobile et tablette

- Barre inférieure à quatre entrées : Créer, Modifier, Calques, Historique.
- Panneaux ouverts en bottom sheet avec fond de voile et bouton de fermeture.
- Le canvas reste dans un conteneur défilant ; le fond damier apparaît pour le
  sticker et pour un fond transparent.
- Aucun débordement horizontal détecté à 390, 820 et 1440 px.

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
| `src/components/editor/EditorLayout.tsx` | Restructuré : rail, panneaux, scène, barre d’actions, bottom sheets. |
| `src/components/editor/Toolbar.tsx` | Boutons compacts à icônes et compteur conservé. |
| `src/components/editor/EditorCanvas.tsx` | Scène restylée, fond damier optionnel, libellé d’aperçu. |
| `src/app/(protected)/editor/meme/page.tsx` | Utilise `EditorShell`. |
| `src/app/(protected)/editor/sticker/page.tsx` | Utilise `EditorShell`. |

## Vérifications réellement exécutées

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

## Limites

- Aucun audit axe/Lighthouse complet, aucun appareil iOS/Android réel.
- La validation de la Preview et la promotion subséquente sont consignées dans
  `docs/DEPLOYMENT.md` §6 et §10. La PR #1 `dev → main` reste ouverte et n’a pas
  été mergée ; la production a été déployée depuis `dev`.
- Aucune phase de la roadmap n’a été rouverte : Phases 0 à 8 restent terminées.
