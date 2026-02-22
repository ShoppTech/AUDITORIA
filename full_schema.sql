
-- Create role enum
CREATE TYPE public.app_role AS ENUM ('admin', 'tecnico');

-- Create profiles table
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL UNIQUE,
  full_name TEXT NOT NULL,
  tecnico_nome TEXT, -- matches the "Técnico" column in spreadsheets
  email TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Create user_roles table
CREATE TABLE public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  role app_role NOT NULL DEFAULT 'tecnico',
  UNIQUE (user_id, role)
);

-- Enable RLS
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

-- Security definer function to check roles
CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role app_role)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = _user_id AND role = _role
  )
$$;

-- Profiles policies
CREATE POLICY "Admins can view all profiles"
  ON public.profiles FOR SELECT
  USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Users can view own profile"
  ON public.profiles FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Admins can insert profiles"
  ON public.profiles FOR INSERT
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can update profiles"
  ON public.profiles FOR UPDATE
  USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Users can update own profile"
  ON public.profiles FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Admins can delete profiles"
  ON public.profiles FOR DELETE
  USING (public.has_role(auth.uid(), 'admin'));

-- User roles policies
CREATE POLICY "Admins can view all roles"
  ON public.user_roles FOR SELECT
  USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Users can view own role"
  ON public.user_roles FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Admins can manage roles"
  ON public.user_roles FOR INSERT
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can update roles"
  ON public.user_roles FOR UPDATE
  USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can delete roles"
  ON public.user_roles FOR DELETE
  USING (public.has_role(auth.uid(), 'admin'));

-- Trigger to auto-create profile on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (user_id, full_name, email)
  VALUES (NEW.id, COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.email), NEW.email);
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

-- Updated_at trigger
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

CREATE TRIGGER update_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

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

CREATE TABLE public.technician_financials (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  tecnico_nome TEXT NOT NULL,
  data TEXT NOT NULL,
  premiacao NUMERIC DEFAULT 0,
  convocado NUMERIC DEFAULT 0,
  divergencia_estoque NUMERIC DEFAULT 0,
  reincidencia_desconto NUMERIC DEFAULT 0,
  cliente_sem_atend NUMERIC DEFAULT 0,
  saldo_a_pagar NUMERIC DEFAULT 0,
  obs TEXT DEFAULT '',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.technician_financials ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own technician financials"
ON public.technician_financials FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own technician financials"
ON public.technician_financials FOR INSERT
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own technician financials"
ON public.technician_financials FOR UPDATE
USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own technician financials"
ON public.technician_financials FOR DELETE
USING (auth.uid() = user_id);

CREATE POLICY "Admins can view all technician financials"
ON public.technician_financials FOR SELECT
USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins can insert technician financials"
ON public.technician_financials FOR INSERT
WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins can update technician financials"
ON public.technician_financials FOR UPDATE
USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins can delete technician financials"
ON public.technician_financials FOR DELETE
USING (has_role(auth.uid(), 'admin'::app_role));

ALTER TABLE public.technician_financials
  ADD COLUMN desconto_estoque numeric DEFAULT 0,
  ADD COLUMN reincidencia numeric DEFAULT 0,
  ADD COLUMN desconto_sem_atend numeric DEFAULT 0;

-- Add CHECK constraints for financial numeric fields
ALTER TABLE public.technician_financials
ADD CONSTRAINT positive_amounts CHECK (
  (premiacao IS NULL OR premiacao >= 0) AND
  (convocado IS NULL OR convocado >= 0) AND
  (divergencia_estoque IS NULL OR divergencia_estoque >= 0) AND
  (reincidencia IS NULL OR reincidencia >= 0) AND
  (desconto_estoque IS NULL OR (desconto_estoque >= 0 AND desconto_estoque <= 100)) AND
  (reincidencia_desconto IS NULL OR (reincidencia_desconto >= 0 AND reincidencia_desconto <= 100)) AND
  (cliente_sem_atend IS NULL OR (cliente_sem_atend >= 0 AND cliente_sem_atend <= 100)) AND
  (desconto_sem_atend IS NULL OR desconto_sem_atend >= 0) AND
  (saldo_a_pagar IS NULL OR saldo_a_pagar >= 0)
);

-- Add upper bound for financial amounts
ALTER TABLE public.technician_financials
ADD CONSTRAINT reasonable_amounts CHECK (
  (premiacao IS NULL OR premiacao < 1000000) AND
  (convocado IS NULL OR convocado < 1000000) AND
  (divergencia_estoque IS NULL OR divergencia_estoque < 1000000) AND
  (reincidencia IS NULL OR reincidencia < 1000000) AND
  (desconto_sem_atend IS NULL OR desconto_sem_atend < 1000000) AND
  (saldo_a_pagar IS NULL OR saldo_a_pagar < 1000000)
);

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

-- Allow technicians to view financial records matching their tecnico_nome from their profile
CREATE POLICY "Technicians can view own financials by name"
ON public.technician_financials
FOR SELECT
USING (
  tecnico_nome = (
    SELECT p.tecnico_nome FROM public.profiles p WHERE p.user_id = auth.uid()
  )
);

-- Table for presentation items (media, text, etc.)
CREATE TABLE public.presentation_items (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  title TEXT NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('image', 'video', 'audio', 'text')),
  content TEXT, -- text content or storage path
  file_url TEXT, -- public URL for media
  display_order INTEGER NOT NULL DEFAULT 0,
  duration_seconds INTEGER NOT NULL DEFAULT 10,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  user_id UUID NOT NULL
);

-- Enable RLS
ALTER TABLE public.presentation_items ENABLE ROW LEVEL SECURITY;

-- Admins full access
CREATE POLICY "Admins can do everything on presentation_items"
  ON public.presentation_items FOR ALL
  USING (has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

-- Public read for active items (for the public TV screen)
CREATE POLICY "Anyone can view active presentation items"
  ON public.presentation_items FOR SELECT
  USING (is_active = true);

-- Timestamp trigger
CREATE TRIGGER update_presentation_items_updated_at
  BEFORE UPDATE ON public.presentation_items
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Storage bucket for presentation media
INSERT INTO storage.buckets (id, name, public) VALUES ('presentation-media', 'presentation-media', true);

-- Storage policies
CREATE POLICY "Anyone can view presentation media"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'presentation-media');

CREATE POLICY "Admins can upload presentation media"
  ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'presentation-media' AND has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins can update presentation media"
  ON storage.objects FOR UPDATE
  USING (bucket_id = 'presentation-media' AND has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins can delete presentation media"
  ON storage.objects FOR DELETE
  USING (bucket_id = 'presentation-media' AND has_role(auth.uid(), 'admin'::app_role));

-- Enable realtime for live updates on TVs
ALTER PUBLICATION supabase_realtime ADD TABLE public.presentation_items;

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
-- Tabela simples para tipos de O.S. com categoria
CREATE TABLE IF NOT EXISTS public.os_types (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  category TEXT DEFAULT 'nao_classificado',
  created_at TIMESTAMPTZ DEFAULT now()
);

-- RLS
ALTER TABLE public.os_types ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Todos podem ler os_types"
  ON public.os_types FOR SELECT TO authenticated USING (true);

CREATE POLICY "Admins podem inserir os_types"
  ON public.os_types FOR INSERT TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role = 'admin'));

CREATE POLICY "Admins podem atualizar os_types"
  ON public.os_types FOR UPDATE TO authenticated
  USING (EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role = 'admin'));

CREATE POLICY "Admins podem deletar os_types"
  ON public.os_types FOR DELETE TO authenticated
  USING (EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role = 'admin'));
