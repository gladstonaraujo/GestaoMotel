-- Migração 2026-12-06 — os tipos de despesa deixam de ser fixos no código e passam a ser
-- cadastrados pelo diretor (adicionar, renomear, desativar). Os 15 tipos atuais são semeados.
-- Pode rodar mais de uma vez.
--   psql "<DATABASE_URL>" -f database/migracoes/2026-12-06-tipos-despesa.sql
CREATE TABLE IF NOT EXISTS tipos_despesa (
  id         TEXT PRIMARY KEY,
  nome       TEXT NOT NULL,
  ativo      BOOLEAN NOT NULL DEFAULT true,
  criado_em  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_tipos_despesa_nome ON tipos_despesa (lower(nome));

INSERT INTO tipos_despesa (id, nome) VALUES
  ('sindicato','Sindicato'), ('folha_pagamento','Folha de pagamento'), ('folha_vale','Folha de vale'),
  ('web_flash','Web Flash'), ('control_in','Control-In'), ('csa_equatorial','CSA Equatorial'),
  ('sistema_folha','Sistema de folha'), ('fgts','FGTS'), ('boleto_pago','Boletos pagos'),
  ('pix','Pagamentos no Pix'), ('imposto','Imposto'), ('energia','Energia elétrica'),
  ('agua','Água'), ('internet','Internet / sistema'), ('outra','Outras despesas')
ON CONFLICT (id) DO NOTHING;

-- a lista de tipos agora vem da tabela: o CHECK fixo sai e entra a chave estrangeira
ALTER TABLE contas_fixas DROP CONSTRAINT IF EXISTS contas_fixas_tipo_check;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'contas_fixas_tipo_fkey') THEN
    ALTER TABLE contas_fixas ADD CONSTRAINT contas_fixas_tipo_fkey FOREIGN KEY (tipo) REFERENCES tipos_despesa(id);
  END IF;
END $$;
