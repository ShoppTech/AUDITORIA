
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
