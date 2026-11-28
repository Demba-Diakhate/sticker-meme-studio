# Phase 3 — Meme Maker et Sticker Maker

> Statut : ✅ terminée — branche `dev` — 2026-11-28.
> Rapport basé uniquement sur des commandes et des scénarios navigateur réellement exécutés.

## Objectif

Configurer le moteur Fabric.js unique pour deux produits distincts, sans dupliquer la logique dans les composants, et livrer les contrôles et exports propres au meme et au sticker.

## Fonctionnalités livrées

### Meme Maker

- Trois formats sélectionnables : carré `1080 × 1080`, portrait `1080 × 1350`, paysage `1200 × 675`.
- Contrôles de texte appliqués à la sélection : taille, alignement `left`/`center`/`right`, contour (couleur + épaisseur 0–30 px) et ombre (couleur, flou, décalages X/Y).
- Les valeurs d'alignement, de contour et d'ombre sont exposées dans le snapshot et sérialisées dans le document ; `fabric.Shadow` n'est construit que dans `useEditor`.

### Sticker Maker

- Canvas carré `512 × 512`, fond transparent par défaut.
- Import PNG/WEBP/JPEG, texte, formes, contours, ombres et gomme manuelle.
- Gomme : les images sont aplaties en un seul calque PNG transparent, les pixels sont effacés avec `destination-out` sur un canvas hors écran, puis la source de l'image est remplacée. Aucun objet composite n'est persisté dans le JSON. Le curseur de gomme est exclu de l'export.
- Annulation/rétablissement d'un tracé, y compris pour un clic rapide : la validation est déclenchée à la fin de l'aplatissement asynchrone et non uniquement sur `mouse:up`.
- Export PNG transparent par défaut et bouton « Exporter pour WhatsApp » produisant un PNG `512 × 512` transparent.

### Sécurité et validation

- `validateTextAlign`, `validateShadowValue` et `validateBoundedNumber` bornent les nouvelles entrées ; `validateCanvasDocument` vérifie `textAlign`, `stroke`, `strokeWidth`, `shadow` et refuse toute opération de composition autre que `source-over`.
- `resolveExportMultiplier` vérifie la cible d'export (dimensions, ratio, bornes) et refuse une résolution invalide avec un message explicite.

## Corrections découvertes pendant la vérification de phase

1. **Origine des objets Fabric 7.4.0** : le défaut est `originX/originY = 'center'`, alors que les positions calculées supposaient `'left'/'top'`. Les images, textes, emojis et formes étaient décalés et partiellement hors canvas. Les quatre points de création positionnent désormais explicitement l'origine en haut à gauche.
2. **Ombre après restauration** : l'instance `Shadow` de Fabric contient des clés internes (`id`, `includeDefaultValues`) que le validateur refuse. `readShadow()` passe maintenant par `toObject()` avant validation, comme le fait l'export JSON.
3. **Historique de la gomme** : un clic rapide relâchait le pointeur avant la fin de l'aplatissement asynchrone, si bien qu'aucune entrée n'était ajoutée à l'historique. La finalisation attend désormais la mise à jour de la source avant `commit()`.
4. **État de la case « Contour »** : Fabric expose `strokeWidth: 1` par défaut même sans contour ; la case se base maintenant sur la présence de `stroke`, pas sur l'épaisseur.

## Fichiers créés

- `src/lib/editor/export.ts` — calcul et validation du multiplicateur d'export.
- `docs/PHASE-3.md` — ce rapport.

## Fichiers modifiés

- `src/types/editor.ts` — `TextAlignValue`, `ShadowValue`, champs du snapshot et de `ExportImageOptions`.
- `src/lib/editor/constants.ts` — `TEXT_ALIGNMENTS`, `ERASER_SIZES`, `WHATSAPP_STICKER_SIZE`.
- `src/lib/editor/validation.ts` — validation des alignements, ombres, contours et opérations de composition.
- `src/lib/editor/validation.test.ts` — tests ajoutés pour la Phase 3.
- `src/hooks/use-editor.ts` — contrôles de style, gomme, finalisation d'historique, corrections d'origine et d'ombre, export ciblé.
- `src/components/editor/Properties.tsx` — alignement, contour, ombre.
- `src/components/editor/Toolbar.tsx` — bouton Gomme en mode sticker.
- `src/components/editor/Sidebar.tsx` — tailles de gomme.
- `src/components/editor/ExportDialog.tsx` — transparence par défaut pour le sticker et export WhatsApp.
- `src/components/editor/EditorLayout.tsx` — transmission du mode aux panneaux.

Aucune migration Supabase n'a été ajoutée.

## Tests réellement exécutés

### Automatiques

| Commande | Résultat observé |
| --- | --- |
| `npm test` | ✅ 16 tests réussis, 0 échec (`node:test`), dont 4 nouveaux tests Phase 3 |
| `npx tsc --noEmit` | ✅ aucun diagnostic |
| `npm run lint` | ✅ aucune erreur ni avertissement |
| `npm run build` | ✅ build Next.js 16.4.6 réussi, 21 pages générées, `/editor/meme` et `/editor/sticker` en rendu partiel |

### Navigateurs (Playwright, serveur `127.0.0.1:3000`, compte `phase2.test@example.com`)

**Meme Maker**

- Connexion puis ouverture de `/editor/meme` : format Portrait sélectionné, le libellé affiche `1080 × 1350 px`.
- Ajout d'un texte, alignement `Droite`, contour `#000000` / `2 px`, ombre `#000000` / flou `8` / décalages `2`,`2` : les cases et le bouton sont actifs, aucune alerte ni erreur de page.
- JSON exporté : `mode: meme`, `1080 × 1350`, 1 objet `Textbox`, `textAlign: right`, `stroke: #000000`, `strokeWidth: 2`, ombre sérialisée complète, `originX: left`.
- PNG exporté : signature `89504e470d0a1a0a`, `1080 × 1350`, 53 880 octets, RGBA.

**Sticker Maker**

- Ouverture de `/editor/sticker` : canvas `512 × 512`, fond transparent, bouton Gomme et quatre tailles (16/32/64/96 px) présents.
- Import d'un PNG de test opaque 512 × 512 : 1 objet `Image`, centré sur le canvas.
- Gomme, clic au centre puis tracé horizontal : le JSON exporté conserve 1 objet `Image` aplati ; l'alpha du pixel central passe de `255` à `0`, les pixels hors tracé restent à `255`.
- Annulation : alpha central revenu à `255` ; rétablissement : alpha revenu à `0` ; l'historique passe de `1` à `2` annulations après le tracé, sans entrée supplémentaire pendant le glissement.
- PNG générique : signature PNG valide, `512 × 512`, 8 156 octets, type de couleur 6 (RGBA), alpha `0` dans le coin et au centre effacé, alpha `255` en quart de l'image.
- PNG WhatsApp : signature PNG valide, `512 × 512`, 8 156 octets, RGBA, alpha `0` dans le coin et au centre, alpha `255` en quart de l'image.

**Restauration et refus**

- Un JSON de meme contenant alignement, contour et ombre a été exporté puis réimporté après rechargement de la page : message « Projet restauré. », `1080 × 1350`, 1 objet, mêmes valeurs dans le JSON réexporté ; après sélection du calque, l'interface affiche alignement à droite, contour et ombre cochés.
- Un JSON avec une couleur d'ombre `url(https://example.com/x.png)` a été refusé avec le message « Ombre invalide dans l’objet 1. » ; aucune erreur de page.

Les tests unitaires couvrent aussi le refus d'un alignement `justify`, d'un flou hors limites, d'une clé d'ombre inconnue, d'une opération de composition non autorisée et d'un export cible de ratio invalide.

## Critères de sortie

Les deux éditeurs utilisent le même `useEditor`, les fichiers exportés ont été ouverts et vérifiés (signature, dimensions, transparence, poids), les formats et entrées non autorisés sont refusés avec un message clair, et les scénarios partiels « créer un meme », « créer un sticker » et « exporter chacun » ont été observés dans le navigateur. La Phase 4 peut démarrer ; le Gate G1 reste franchi en local uniquement et aucun projet Supabase hébergé n'est lié.

## Limites et décisions à valider

- La gomme n'agit que sur les objets image : un texte ou une forme peut être déplacé par-dessus la zone effacée, mais n'est pas effacé par le pinceau. Ce choix évite de sérialiser un objet composite non prévu par la liste blanche.
- La gomme aplatit toutes les images en un seul calque lors de la première utilisation ; les images précédemment distinctes ne peuvent plus être déplacées séparément après cette opération.
- Aucun test sur projet Supabase hébergé n'a été fait : la publication et la persistance serveur restent hors de cette phase.
