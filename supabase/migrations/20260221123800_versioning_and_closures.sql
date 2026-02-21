
-- Add version tracking and active flag to uploads
ALTER TABLE public.uploads ADD COLUMN version INTEGER NOT NULL DEFAULT 1;
ALTER TABLE public.uploads ADD COLUMN is_active BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE public.uploads ADD COLUMN status TEXT NOT NULL DEFAULT 'processed' CHECK (status IN ('processing', 'processed', 'error'));

-- Set the most recent upload of each type as active (one-time migration)
UPDATE public.uploads u
SET is_active = true
WHERE u.created_at = (
  SELECT MAX(u2.created_at)
  FROM public.uploads u2
  WHERE u2.type = u.type AND u2.user_id = u.user_id
);

-- Set version numbers based on chronological order per type per user
WITH numbered AS (
  SELECT id, ROW_NUMBER() OVER (PARTITION BY user_id, type ORDER BY created_at ASC) AS rn
  FROM public.uploads
)
UPDATE public.uploads
SET version = numbered.rn
FROM numbered
WHERE public.uploads.id = numbered.id;

-- Table for period closures (fechamento de período personalizado)
CREATE TABLE public.monthly_closures (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('auditoria', 'reincidencia')),
  date_from DATE NOT NULL,
  date_to DATE NOT NULL,
  label TEXT NOT NULL,
  closed_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  closed_by_name TEXT NOT NULL,
  upload_id UUID REFERENCES public.uploads(id),
  snapshot_row_count INTEGER NOT NULL DEFAULT 0,
  notes TEXT,
  CONSTRAINT valid_date_range CHECK (date_to >= date_from)
);

-- Indexes
CREATE INDEX idx_monthly_closures_type ON public.monthly_closures(type);
CREATE INDEX idx_monthly_closures_dates ON public.monthly_closures(date_from, date_to);
CREATE INDEX idx_uploads_is_active ON public.uploads(is_active) WHERE is_active = true;
CREATE INDEX idx_uploads_version ON public.uploads(type, user_id, version);

-- Enable RLS on monthly_closures
ALTER TABLE public.monthly_closures ENABLE ROW LEVEL SECURITY;

-- RLS policies for monthly_closures
CREATE POLICY "Admins can do everything on monthly_closures"
  ON public.monthly_closures FOR ALL
  USING (has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Users can view monthly closures"
  ON public.monthly_closures FOR SELECT
  USING (auth.uid() = user_id);

-- Admins can update uploads (for setting is_active)
CREATE POLICY "Admins can update all uploads"
  ON public.uploads FOR ALL
  USING (has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

-- Users can update own uploads
CREATE POLICY "Users can update own uploads"
  ON public.uploads FOR UPDATE
  USING (auth.uid() = user_id);
