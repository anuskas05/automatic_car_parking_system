
ALTER TABLE public.bookings
  ADD COLUMN IF NOT EXISTS dl_photo_url TEXT,
  ADD COLUMN IF NOT EXISTS live_photo_url TEXT,
  ADD COLUMN IF NOT EXISTS face_match_score NUMERIC(4,3),
  ADD COLUMN IF NOT EXISTS face_verified_at TIMESTAMPTZ;

INSERT INTO storage.buckets (id, name, public)
VALUES ('verification-photos', 'verification-photos', false)
ON CONFLICT (id) DO NOTHING;

-- users upload to their own folder
CREATE POLICY "users upload own verification photos"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'verification-photos'
    AND auth.uid()::text = (storage.foldername(name))[1]
  );

CREATE POLICY "users view own verification photos"
  ON storage.objects FOR SELECT
  USING (
    bucket_id = 'verification-photos'
    AND auth.uid()::text = (storage.foldername(name))[1]
  );

CREATE POLICY "admins view all verification photos"
  ON storage.objects FOR SELECT
  USING (
    bucket_id = 'verification-photos'
    AND public.is_admin(auth.uid())
  );

CREATE POLICY "admins delete verification photos"
  ON storage.objects FOR DELETE
  USING (
    bucket_id = 'verification-photos'
    AND public.is_admin(auth.uid())
  );
