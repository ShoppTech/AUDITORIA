
-- Allow technicians to view financial records matching their tecnico_nome from their profile
CREATE POLICY "Technicians can view own financials by name"
ON public.technician_financials
FOR SELECT
USING (
  tecnico_nome = (
    SELECT p.tecnico_nome FROM public.profiles p WHERE p.user_id = auth.uid()
  )
);
