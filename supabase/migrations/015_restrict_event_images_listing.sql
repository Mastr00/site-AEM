-- ============================================================
--  Migration 015 : Restreindre le listage du bucket event-images
-- ============================================================
-- Le bucket event-images est public : les URLs publiques
-- /storage/v1/object/public/... fonctionnent SANS RLS check.
-- La policy event_images_public_read sur storage.objects servait
-- uniquement à autoriser le listage (GET /list), exposant tous
-- les fichiers à un attaquant. On la retire.
-- L'affichage des images via URL publique continue normalement.
-- ============================================================

DROP POLICY IF EXISTS event_images_public_read ON storage.objects;
