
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
