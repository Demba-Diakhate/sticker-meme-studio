# Phase 6 — Publication et partage ✅

> Rapport de phase — branche `dev` — 2026-11-28.
> Seuls les tests réellement exécutés sont reportés ci-dessous.

## Objectif

Boucler le cycle création → validation serveur → publication → page publique →
partage → téléchargement, sans exposer de clé serveur ni laisser de fichier
orphelin, puis préparer la roadmap pour la Phase 7.

## Fonctionnalités livrées

- `POST /api/uploads` : reçoit un fichier et un type (`meme`/`sticker`), valide
  réellement les octets (signature PNG/JPEG/WEBP, décodage Sharp, correspondance
  signature/métadonnées), la taille (5 Mo max), les dimensions (64 à 4096 px) et
  les contraintes de sticker (PNG/WEBP carré avec transparence). Le nom du fichier
  fourni par le client n'est jamais conservé : le serveur génère le chemin.
- Une miniature PNG de 400 px maximum est générée par Sharp pour chaque image
  publiée. `DELETE /api/uploads/[id]` ne supprime qu'un upload encore `pending`.
- `POST /api/creations` : publication uniquement après upload validé et contrôles
  serveur (appartenance de l'upload, type, catégorie active et compatible,
  appartenance du projet). La charge utile est soumise à une liste blanche stricte :
  `status`, `slug`, `image_url` ou tout autre champ imposé par le client est rejeté.
  Le slug est généré par le serveur. La création n'est `published` qu'après tous
  les contrôles.
- `GET/PATCH/DELETE /api/creations/[id]` : lecture, modification bornée
  (titre, description, catégorie) et suppression par le propriétaire, avec
  nettoyage des fichiers Storage associés. Un autre utilisateur reçoit `404`.
- `POST /api/creations/[id]/download` : téléchargement anonyme des octets réels
  avec `Content-Disposition: attachment` et `X-Download-Counted`. Une clé
  `Idempotency-Key` au format UUID empêche le double comptage.
- `/share/[id]` : page publique avec métadonnées SEO (titre, description,
  canonique, Open Graph, Twitter), image OG et dimensions réelles. Un UUID invalide
  ou inconnu renvoie un vrai `404`.
- `ShareActions` : copie du lien, Web Share API avec repli sur la copie, liens
  WhatsApp/Facebook/X, bouton de téléchargement et message explicite indiquant
  qu'aucune publication directe n'est effectuée depuis le site. Aucun partage
  direct vers Instagram n'est annoncé.
- `PublishDialog` dans l'éditeur : export du canvas → upload → publication → lien
  vers `/share/[id]`. Le sticker est forcé en PNG transparent ; le meme peut être
  publié en PNG, WEBP ou JPEG.

## Migration et stratégie de stockage

- Nouvelle migration : `supabase/migrations/20261128020000_uploads_and_publication.sql`.
  Elle crée `public.uploads` (RLS lecture au propriétaire, aucune politique
  d'écriture client), retire `creations_insert_own` et retire les politiques
  d'écriture Storage sur le bucket `creations`. La lecture publique de ce bucket
  reste inchangée.
- `npx supabase db reset` a appliqué les trois migrations en local ;
  `npx supabase migration list --local` confirme `20261128000000`,
  `20261128010000` et `20261128020000` comme appliquées.
- Les compteurs restent pilotés uniquement par la fonction `SECURITY DEFINER`
  `public.record_download()` et le trigger `downloads_update_counter` déjà présents
  dans la migration initiale ; aucun client n'écrit dans `downloads` ni
  `downloads_count`.
- Décision explicite sur les miniatures publiques : le bucket `thumbnails` reste
  privé depuis la Phase 4. Les images **et** les miniatures des créations publiées
  utilisent donc le bucket public `creations`. Les projets privés et leurs
  miniatures ne changent pas de stratégie.
- Les écritures de confiance passent par `src/lib/supabase/service-role.ts`
  (`server-only`). Le client service_role y est volontairement non typé pour éviter
  les inférences `never` des types générés ; les lignes sont converties explicitement.

## Fichiers créés

- `supabase/migrations/20261128020000_uploads_and_publication.sql`
- `src/lib/supabase/service-role.ts`
- `src/lib/image/validation.ts`, `src/lib/image/validation.test.ts`, `src/lib/image/service.ts`
- `src/lib/storage/creations.ts`, `src/lib/storage/creations.test.ts`
- `src/features/uploads/service.ts`, `src/features/uploads/http.ts`
- `src/features/creations/validation.ts`, `src/features/creations/validation.test.ts`
- `src/features/creations/types.ts`, `src/features/creations/mapper.ts`
- `src/features/creations/service.ts`, `src/features/creations/http.ts`
- `src/features/creations/public.ts`, `src/features/creations/detail.ts`
- `src/app/api/uploads/route.ts`, `src/app/api/uploads/[id]/route.ts`
- `src/app/api/creations/[id]/route.ts`, `src/app/api/creations/[id]/download/route.ts`
- `src/components/editor/PublishDialog.tsx`
- `src/components/sharing/ShareActions.tsx`
- `docs/PHASE-6.md`

## Fichiers modifiés

- `package.json` et `package-lock.json` : ajout de Sharp `0.35.5` et du test
  `src/lib/storage/creations.test.ts` au script `npm test`.
- `src/app/api/creations/route.ts` : ajout de `POST` pour la publication.
- `src/app/(public)/share/[id]/page.tsx` : remplacement du placeholder par la page
  publique avec SEO et actions de partage.
- `src/app/layout.tsx` : `metadataBase` pour les URLs canoniques et Open Graph.
- `src/components/editor/EditorLayout.tsx` : intégration de `PublishDialog`.
- `src/components/library/CreationDetail.tsx` : lien « Partager / télécharger ».
- `src/types/database.ts` : typage de `uploads` et de la fonction `record_download`.
- `README.md`, `docs/ROADMAP.md`, `docs/AI_CONTEXT.md` : clôture de la Phase 6 et
  ouverture de la Phase 7 sans work anticipé.

## Décisions techniques

- Sharp `0.35.5` est utilisé pour le décodage réel et la miniature. La validation
  pure reste dans un module séparé afin d'être testable dans Node sans dépendre du
  décodeur.
- La publication est API-only : le navigateur exporte une image, l'envoie à
  `/api/uploads`, puis appelle `/api/creations`. Aucune insertion client directe
  n'est autorisée.
- Le suivi `uploads` passe par les statuts `pending`, `used` et `deleted`. Un upload
  est consommé au moment de la publication ; sa suppression n'est ensuite plus
  autorisée.
- `publishCreation()` supprime l'upload et ses fichiers après **tout** échec de
  validation ou d'insertion, et supprime aussi une création insérée mais non
  finalisée. Cette correction a été apportée en cours de phase puis revérifiée.
- `createCreationSlug()` génère le slug côté serveur avec un suffixe court ; le slug
  client est rejeté.
- Le téléchargement anonyme exige une clé d'idempotence UUID. Le comptage est
  délégué à `record_download()` ; la réponse indique `1` seulement lors du premier
  enregistrement.
- Aucune intégration directe avec Instagram n'est revendiquée : seuls les liens
  d'intent WhatsApp, Facebook et X et le partage natif du navigateur sont proposés.

## Tests exécutés et résultats observés

### Automatiques

- `npm test` : **37/37 réussis**, dont les nouveaux tests de validation d'image, de
  chemins Storage, de publication et de clé d'idempotence. Aucun échec.
- `npx tsc --noEmit` : réussi, sans erreur.
- `npm run lint` : réussi, sans erreur ni avertissement.
- `npm run build` : réussi. Le résultat inclut `/api/uploads`,
  `/api/uploads/[id]`, `/api/creations/[id]`, `/api/creations/[id]/download` et
  `/share/[id]`.
- Recherche de la valeur exacte de `SUPABASE_SERVICE_ROLE_KEY` dans `.next/static` :
  `NOT_FOUND`. Recherche des chaînes `SUPABASE_SERVICE_ROLE_KEY` et
  `createServiceRoleClient` dans `.next/static` : aucune correspondance.

### Supabase local et policy Storage

- `npx supabase db reset` : réussi ; la table `uploads` et les policies
  `creations_delete_own_or_admin`, `creations_read` et
  `creations_update_own_or_admin` sont présentes.
- `creations_insert_own` n'est plus présente ; les politiques d'écriture
  `storage_owner_insert_creations`, `storage_owner_update_creations` et
  `storage_owner_delete_creations` ont été retirées du bucket `creations`.
- Tentative d'upload direct dans `creations` avec un utilisateur authentifié puis
  anonyme : les deux réponses sont `400` avec
  `"new row violates row-level security policy"`.

### Publication et cycle public

1. Depuis `/editor/meme`, le dialogue de publication a exporté le canvas, uploadé
   l'image (`201`) puis créé la publication (`201`) ; le lien
   `/share/6b63986c-1bd4-42ea-abc1-ccb073db83f7` a été affiché et ouvert.
2. Depuis l'API avec un second compte, un sticker `512 × 512` a été uploadé
   (`201`, `7150` octets) puis publié (`201`) sous l'id
   `fe17ea8c-76c0-4635-a79d-30ca0b41bff9` et le slug
   `sticker-phase-6-api-4dd46e3f`. `GET /api/creations?type=sticker&q=Phase%206`
   renvoyait `total: 1`, `width: 512`, `height: 512`, et
   `/sticker/sticker-phase-6-api-4dd46e3f` renvoyait `200`.
3. `/share/<id>` renvoyait `200` avec canonical, `og:title`, `og:description`,
   `og:url`, `og:image`, `og:image:width`, `og:image:height`, `og:type` et la carte
   Twitter. Un UUID mal formé et un UUID inconnu renvoyaient **404**.
4. Sur la page de partage : « Copier le lien » a affiché
   « Lien copié dans le presse-papiers. » ; « Télécharger » a affiché
   « Fichier téléchargé. ». Les liens WhatsApp, Facebook et X étaient présents avec
   les URL encodées attendues ; aucun texte Instagram n'était présent. Le bouton
   « Partager » est rendu et `navigator.share` est disponible dans le navigateur
   utilisé ; le résultat du dialogue natif n'a pas été affirmé au-delà de sa présence.
5. Téléchargement anonyme séquentiel avec trois clés : `X-Download-Counted` a valu
   `1`, puis `0` pour la clé répétée, puis `1` pour une clé neuve. Le fichier rendu
   avait la signature PNG `89 50 4e 47 0d 0a 1a 0a`, `Content-Type: image/png` et
   `Content-Disposition: attachment`.
6. Le sticker téléchargé a été relu avec Sharp : `png`, `512 × 512`,
   `hasAlpha: true`, `188160` pixels transparents sur `262144`.
7. Cycle de modification : `PATCH` `200` avec le nouveau titre, `GET` `200` avec ce
   titre, `DELETE` `204`, puis `GET` `404`, téléchargement `404`, page de partage
   `404` et objet Storage `404 NoSuchKey`.
8. Depuis un second compte, `PATCH` et `DELETE` sur la création du premier compte
   ont renvoyé `404 {"error":"Création introuvable."}` dans les deux cas.

### Sécurité et nettoyage

- Fichier PNG falsifié : `400 {"error":"Image illisible ou trop grande."}`.
- PNG `32 × 32` : `400 {"error":"Dimensions d’image non autorisées (64 à 4096 px)."}`.
- Publication hostile contenant `status`, `slug` et `image_url` :
  `400 {"error":"Champ « status » non autorisé."}`.
- Upload valide puis publication refusée pour catégorie inexistante :
  `400 {"error":"Catégorie inactive ou incompatible avec ce type."}`. Une nouvelle
  tentative `DELETE /api/uploads/[id]` a renvoyé
  `409 {"error":"Seul un upload en attente peut être supprimé."}`, et les deux
  objets Storage répondaient `404 NoSuchKey` : le nettoyage automatique a bien eu lieu.
- Les deux comptes de test ont ensuite été supprimés. État final observé : `0`
  création, `0` upload, `0` téléchargement, `0` compte de test résiduel et `0` fichier
  Storage résiduel. `GET /api/creations` renvoie `total: 0` et la page de partage
  précédente renvoie `404`.

### Non exécuté

- Aucune vérification sur un projet Supabase hébergé : seul le projet local est lié.
- Aucune suite E2E persistée dans le dépôt ; les interactions navigateur ci-dessus
  ont été exécutées ponctuellement via Playwright.
- Aucun envoi réel vers WhatsApp, Facebook, X ou le dialogue natif : seules les URLs
  d'intent, la copie et la disponibilité de l'API ont été vérifiées.
- Aucune publication directe vers Instagram n'est proposée ou testée.

## Problèmes et limites

- Le nettoyage de `publishCreation()` ne couvrait initialement que l'échec
  d'insertion. Il a été étendu à toute validation ou finalisation ratée, puis les
  vérifications automatiques et HTTP ont été relancées.
- Le statut `404` de `/share/[id]` utilise le même rendu bloquant que les pages de
  détail (`instant = false`, `connection()`) afin d'obtenir un vrai code HTTP.
- Les miniatures publiques sont désormais dans `creations` et non dans
  `thumbnails` ; ce choix est documenté ci-dessus et dans la migration.
- Aucune création ni catégorie fictive n'a été conservée après les tests.
