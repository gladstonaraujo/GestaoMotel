-- Migração 2026-12-05 — "Impostos e Energia" vira "Despesas": novos tipos (sindicato, folha de
-- pagamento, folha de vale, Web Flash, Control-In, CSA Equatorial, sistema de folha, FGTS,
-- boletos pagos, pagamentos no Pix). As contas já cadastradas não mudam.
-- Pode rodar mais de uma vez.
--   psql "<DATABASE_URL>" -f database/migracoes/2026-12-05-despesas.sql
ALTER TABLE contas_fixas DROP CONSTRAINT IF EXISTS contas_fixas_tipo_check;
ALTER TABLE contas_fixas ADD CONSTRAINT contas_fixas_tipo_check CHECK (tipo IN (
  'imposto','energia','agua','internet','outra',
  'sindicato','folha_pagamento','folha_vale','web_flash','control_in',
  'csa_equatorial','sistema_folha','fgts','boleto_pago','pix'
));
