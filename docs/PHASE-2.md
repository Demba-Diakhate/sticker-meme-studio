# Phase 2 — Moteur graphique Fabric.js ✅ terminé

> Date : 2026-11-28 · Branche `dev` · Rapport basé sur des tests réellement exécutés.

## Objectif

Fournir un moteur graphique unique, réutilisable par le Meme Maker et le Sticker Maker, sans disperser la logique Fabric dans les composants.

## Versions et guides consultés

- **Fabric.js `7.4.0`** installé (`npm install fabric@7.4.0`) ; version confirmée par `npm view fabric version` et `node_modules/fabric/package.json`.
- **Next.js `16.4.6`**, React `19.3.0`, Node `v24.14.1`.
- Guides Next.js lus avant écriture de code : `01-getting-started/05-server-and-client-components.md`, `02-guides/lazy-loading.md`, `03-api-reference/01-directives/use-client.md`.
- Tests unitaires avec le runner intégré `node:test` (pas de Vitest) ; `allowImportingTsExtensions: true` ajouté à `tsconfig.json` pour les imports `.ts` des tests.

## Fonctionnalités livrées

- `useEditor()` : unique source d'état et de commandes Fabric. Fabric est chargé par `import('fabric')` dans un `useEffect`, puis le canvas est libéré au démontage (`canvas.off()` + `canvas.dispose()`).
- Ajout de texte, emoji, formes (rectangle, cercle, triangle), image locale et image distante HTTPS.
- Sélection simple et multiple, déplacement/redimensionnement/rotation natifs Fabric, duplication, suppression, verrouillage.
- Calques : sélection, visibilité, verrouillage, montée/descente, suppression.
- Historique : annulation/rétablissement (50 états maximum) et effacement du canvas.
- Zoom borné à 0,25–4, changement de format, bascule de fond transparent.
- Export image PNG/WEBP/JPEG avec multiplicateur 1×/2×/4× et fond transparent optionnel ; export/restauration du projet au format JSON applicatif versionné.
- Validation des fichiers, dimensions, couleurs, textes, URL distantes et documents JSON ; limites de 80 objets, 20 images, 8 Mo par image et 4096 px par côté.

## Fichiers créés

- `src/types/editor.ts`
- `src/lib/editor/constants.ts`, `src/lib/editor/validation.ts`, `src/lib/editor/validation.test.ts`
- `src/hooks/use-editor.ts`
- `src/components/editor/` : `EditorCanvas.tsx`, `Toolbar.tsx`, `Sidebar.tsx`, `Properties.tsx`, `Layers.tsx`, `History.tsx`, `TextControls.tsx`, `ImageControls.tsx`, `ShapeControls.tsx`, `ExportDialog.tsx`, `EditorLayout.tsx`

## Fichiers modifiés

- `src/app/(protected)/editor/meme/page.tsx` et `src/app/(protected)/editor/sticker/page.tsx` : placeholders remplacés par `EditorLayout` (`mode="meme"` / `mode="sticker"`).
- `package.json` : dépendance `fabric@7.4.0` et script `test`.
- `tsconfig.json` : `allowImportingTsExtensions: true`.

## Migrations

Aucune. Le schéma Supabase reste inchangé (Phase 1).

## Tests exécutés

| Commande | Résultat observé |
| --- | --- |
| `npm test` | ✅ 12 tests réussis, 0 échec (`node:test`) |
| `npx tsc --noEmit` | ✅ aucun diagnostic |
| `npm run lint` | ✅ aucune erreur ni avertissement |
| `npm run build` | ✅ compilation, 21 pages générées, routes `/editor/meme` et `/editor/sticker` en Partial Prerender |

Avertissement non bloquant : Node signale `MODULE_TYPELESS_PACKAGE_JSON` pour le fichier de test `.ts` ; le runner le réinterprète comme module ES.

### Vérification manuelle dans le navigateur (serveur `next dev`, Supabase local)

| Scénario | Résultat observé |
| --- | --- |
| Inscription d'un compte test puis accès à `/editor/meme` | ✅ redirection vers `/dashboard`, puis canvas prêt en `1080 × 1080` |
| Ajout texte + emoji + rectangle | ✅ 3 calques, historique `3 annulation(s)` |
| Duplication de la sélection | ✅ 4 calques |
| Verrouillage | ✅ le bouton « Verrouiller » devient « Déverrouiller » |
| Annulation / rétablissement | ✅ 4 → 3 calques après annulation de la duplication, 3 → 4 après rétablissement |
| Zoom avant | ✅ affichage `125 %` |
| Format paysage | ✅ canvas `1200 × 675 px` |
| Export JSON | ✅ fichier `projet-*.json` de 5234 octets, `version: 1`, `mode: meme`, 1200 × 675, 4 objets (`Textbox`, `Textbox`, `Rect`, `Rect`) |
| Export PNG | ✅ fichier de 23583 octets, en-tête `89504e470d0a1a0a` (signature PNG valide) |
| Effacement puis restauration du JSON | ✅ 0 → 4 calques, message « Projet restauré. » |
| Visibilité / verrouillage / montée / descente / suppression d'un calque | ✅ bascule des libellés accessibles, suppression 4 → 3 puis annulation 3 → 4 |
| URL distante `http://` | ✅ refusée avec « Seules les URL HTTPS sont autorisées. », aucun objet ajouté |
| Import d'un PNG local de 120 × 80 | ✅ 1 calque `image`, JSON exporté avec `src` en `data:image/png;base64,…`, aucune chaîne `blob:` |
| Sticker Maker | ✅ canvas `512 × 512`, case « Fond transparent » cochée par défaut |
| Export PNG sticker transparent | ✅ fichier de 13198 octets, 512 × 512, alpha du coin = 0 |
| Responsive 390 / 820 / 1440 px | ✅ `scrollWidth === clientWidth` à chaque taille, aucune erreur de page |
| Navigation hors de l'éditeur | ✅ aucun `pageerror`, canvas démonté sans erreur |

## Problème rencontré et corrigé

Le premier essai d'export JSON échouait avec « Propriété « path » non autorisée dans l'objet 1. ». La liste blanche avait omis `path`, pourtant sérialisé par Fabric 7.4.0 pour les objets texte. La propriété a été rétablie, puis l'export, la restauration et l'annulation ont été revérifiés avec succès. La liste blanche a été alignée sur une sérialisation réelle observée via `fabric/node` (formes, texte, image) ; les types autorisés sont limités à ceux que le moteur sait créer.

## Décisions techniques

- Fabric n'est importé que dans `useEditor` ; les panneaux reçoivent une interface `EditorApi` et n'importent jamais Fabric.
- Le document applicatif est versionné séparément (`version: 1`) de la version interne Fabric ; les propriétés de verrouillage sont explicitement demandées à `toObject()` car Fabric ne les sérialise pas par défaut.
- Les couleurs sont validées (hex ou `rgb()` sans URL/expression), les sources d'image acceptées sont limitées aux data URL image et aux URL HTTPS publiques ; les filtres d'image non vides sont refusés.
- L'état de sélection est exposé dans le snapshot pour la mise en évidence des calques ; les panneaux de propriétés utilisent des champs non contrôlés remontés par clé afin d'éviter les effets React qui synchronisent un état local.
- Sur mobile, le canvas conserve sa taille intrinsèque et défile dans sa zone dédiée : aucune mise à l'échelle n'est appliquée afin de ne pas fausser les coordonnées de pointeur gérées par Fabric.

## Limites et points non testés

- Aucun test sur un projet Supabase **hébergé** ; le Gate G1 reste validé en local uniquement.
- Aucune persistance serveur des projets : l'export JSON reste local (Phase 4).
- Le chargement effectif d'une image distante HTTPS n'a pas été testé (seule la validation de l'URL l'a été) ; le réseau externe n'était pas garanti.
- Les exports WEBP et JPEG sont exposés mais seuls les exports PNG ont été vérifiés à l'exécution.
- Les groupes et chemins Fabric ne sont pas acceptés dans les documents importés : ils ne font pas partie des outils du moteur.

## Conclusion

Les critères de sortie de la Phase 2 sont observés : moteur unique, cycle de vie React maîtrisé, interactions vérifiées dans le navigateur, limites appliquées, 12 tests unitaires réussis et vérifications `tsc`/`lint`/`build` au vert. La Phase 3 peut démarrer ; elle devra configurer les deux produits sans dupliquer la logique du moteur.
