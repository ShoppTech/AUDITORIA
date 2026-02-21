
-- Table to track uploads
CREATE TABLE public.uploads (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('auditoria', 'reincidencia')),
  file_name TEXT NOT NULL,
  row_count INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Table to store raw CSV rows as JSONB
CREATE TABLE public.upload_rows (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  upload_id UUID NOT NULL REFERENCES public.uploads(id) ON DELETE CASCADE,
  row_data JSONB NOT NULL
);

-- Indexes
CREATE INDEX idx_uploads_user_id ON public.uploads(user_id);
CREATE INDEX idx_uploads_type ON public.uploads(type);
CREATE INDEX idx_upload_rows_upload_id ON public.upload_rows(upload_id);

-- Enable RLS
ALTER TABLE public.uploads ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.upload_rows ENABLE ROW LEVEL SECURITY;

-- RLS: users see their own uploads
CREATE POLICY "Users can view own uploads" ON public.uploads FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own uploads" ON public.uploads FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can delete own uploads" ON public.uploads FOR DELETE USING (auth.uid() = user_id);

-- RLS: users see rows from their own uploads
CREATE POLICY "Users can view own upload rows" ON public.upload_rows FOR SELECT
  USING (EXISTS (SELECT 1 FROM public.uploads WHERE uploads.id = upload_rows.upload_id AND uploads.user_id = auth.uid()));
CREATE POLICY "Users can insert own upload rows" ON public.upload_rows FOR INSERT
  WITH CHECK (EXISTS (SELECT 1 FROM public.uploads WHERE uploads.id = upload_rows.upload_id AND uploads.user_id = auth.uid()));
CREATE POLICY "Users can delete own upload rows" ON public.upload_rows FOR DELETE
  USING (EXISTS (SELECT 1 FROM public.uploads WHERE uploads.id = upload_rows.upload_id AND uploads.user_id = auth.uid()));

-- Admins can see all
CREATE POLICY "Admins can view all uploads" ON public.uploads FOR SELECT USING (has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins can view all upload rows" ON public.upload_rows FOR SELECT
  USING (EXISTS (SELECT 1 FROM public.uploads WHERE uploads.id = upload_rows.upload_id AND has_role(auth.uid(), 'admin')));
