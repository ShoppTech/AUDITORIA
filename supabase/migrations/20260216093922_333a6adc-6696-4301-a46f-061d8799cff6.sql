
-- Allow all authenticated users to read uploads (data is filtered by technician name in the app)
CREATE POLICY "All authenticated users can view uploads"
ON public.uploads
FOR SELECT
TO authenticated
USING (true);

-- Allow all authenticated users to read upload rows
CREATE POLICY "All authenticated users can view upload rows"
ON public.upload_rows
FOR SELECT
TO authenticated
USING (true);
