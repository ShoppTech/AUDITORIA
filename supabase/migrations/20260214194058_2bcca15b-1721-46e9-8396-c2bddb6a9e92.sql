
ALTER TABLE public.technician_financials
  ADD COLUMN desconto_estoque numeric DEFAULT 0,
  ADD COLUMN reincidencia numeric DEFAULT 0,
  ADD COLUMN desconto_sem_atend numeric DEFAULT 0;
