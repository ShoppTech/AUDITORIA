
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
