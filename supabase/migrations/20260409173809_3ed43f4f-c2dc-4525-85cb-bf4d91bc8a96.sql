
-- Make the bucket private
UPDATE storage.buckets SET public = false WHERE id = 'farm-images';

-- Drop the overly permissive public SELECT policy
DROP POLICY IF EXISTS "Anyone can view farm images" ON storage.objects;

-- Drop existing INSERT and DELETE policies scoped to public role, re-create as authenticated
DROP POLICY IF EXISTS "Users can upload farm images" ON storage.objects;
DROP POLICY IF EXISTS "Users can delete own farm images" ON storage.objects;

-- Create owner-scoped SELECT policy for authenticated users only
CREATE POLICY "Users can view own farm images"
ON storage.objects FOR SELECT
TO authenticated
USING (bucket_id = 'farm-images' AND auth.uid()::text = (storage.foldername(name))[1]);

-- Create owner-scoped INSERT policy for authenticated users
CREATE POLICY "Users can upload own farm images"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'farm-images' AND auth.uid()::text = (storage.foldername(name))[1]);

-- Create owner-scoped UPDATE policy for authenticated users
CREATE POLICY "Users can update own farm images"
ON storage.objects FOR UPDATE
TO authenticated
USING (bucket_id = 'farm-images' AND auth.uid()::text = (storage.foldername(name))[1]);

-- Create owner-scoped DELETE policy for authenticated users
CREATE POLICY "Users can delete own farm images storage"
ON storage.objects FOR DELETE
TO authenticated
USING (bucket_id = 'farm-images' AND auth.uid()::text = (storage.foldername(name))[1]);
