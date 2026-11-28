-- Phase 4 — Les miniatures de projets sont des données privées.
-- Le bucket était public en Phase 1 : une miniature pouvait être lue sans session.
-- Le stockage reste dans `thumbnails`, mais l'accès passe désormais par les
-- politiques owner et par la route API authentifiée /api/projects/assets/[id]/thumbnail.png.
-- Les créations publiques de la Phase 6 utiliseront le bucket public `creations`.

update storage.buckets
set public = false,
    file_size_limit = 2097152,
    allowed_mime_types = array['image/png']
where id = 'thumbnails';

drop policy if exists "storage_public_read_thumbnails" on storage.objects;

-- La politique owner existante (`storage_owner_all_thumbnails`) couvre
-- select/insert/update/delete pour `thumbnails/<user-id>/<fichier>`.
-- Aucune policy anonyme n'est recréée : aucune lecture publique des projets.
