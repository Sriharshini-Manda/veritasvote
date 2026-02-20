-- storage.sql

-- 1. Create storage bucket: candidate-photos
INSERT INTO storage.buckets (id, name, public)
VALUES ('candidate-photos', 'candidate-photos', true)
ON CONFLICT (id) DO NOTHING;

-- 2. Create storage bucket: election-banners
INSERT INTO storage.buckets (id, name, public)
VALUES ('election-banners', 'election-banners', true)
ON CONFLICT (id) DO NOTHING;

-- 3. Set up storage policies for candidate-photos

-- Allow public read access to candidate-photos
CREATE POLICY "Public Access to Candidate Photos"
ON storage.objects FOR SELECT
USING ( bucket_id = 'candidate-photos' );

-- Allow authenticated users to upload candidate photos
CREATE POLICY "Authenticated Users Can Upload Candidate Photos"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK ( bucket_id = 'candidate-photos' );

-- Allow authenticated users to update their own candidate photos (optional but good practice)
-- Note: This simplistic policy follows the prompt's "authenticated write" requirement.
-- Real-world apps might restrict this to specific roles (e.g. admin or the candidate themselves).
CREATE POLICY "Authenticated Users Can Update Candidate Photos"
ON storage.objects FOR UPDATE
TO authenticated
USING ( bucket_id = 'candidate-photos' );

-- Allow authenticated users to delete candidate photos
CREATE POLICY "Authenticated Users Can Delete Candidate Photos"
ON storage.objects FOR DELETE
TO authenticated
USING ( bucket_id = 'candidate-photos' );


-- 4. Set up storage policies for election-banners

-- Allow public read access to election-banners
CREATE POLICY "Public Access to Election Banners"
ON storage.objects FOR SELECT
USING ( bucket_id = 'election-banners' );

-- Allow authenticated users to upload election banners
CREATE POLICY "Authenticated Users Can Upload Election Banners"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK ( bucket_id = 'election-banners' );

-- Allow authenticated users to update election banners
CREATE POLICY "Authenticated Users Can Update Election Banners"
ON storage.objects FOR UPDATE
TO authenticated
USING ( bucket_id = 'election-banners' );

-- Allow authenticated users to delete election banners
CREATE POLICY "Authenticated Users Can Delete Election Banners"
ON storage.objects FOR DELETE
TO authenticated
USING ( bucket_id = 'election-banners' );
