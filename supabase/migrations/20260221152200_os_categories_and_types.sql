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
