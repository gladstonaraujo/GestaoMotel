-- Migração 2026-12-17 — fechamento de turno (conferência do dinheiro em caixa).
-- Pode rodar mais de uma vez.
--   psql "<DATABASE_URL>" -f database/migracoes/2026-12-17-fechamentos-turno.sql
CREATE TABLE IF NOT EXISTS fechamentos_turno (
  id                 UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  unidade_id         TEXT NOT NULL REFERENCES unidades(id),
  data               DATE NOT NULL,                       -- data do plantão
  turno              TEXT NOT NULL CHECK (turno IN ('dia','noite')),
  fundo_caixa        NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (fundo_caixa >= 0),
  entradas_dinheiro  NUMERIC(12,2) NOT NULL,              -- calculado no servidor a partir dos lançamentos
  saidas_dinheiro    NUMERIC(12,2) NOT NULL,              -- saídas que não foram Pix (idem)
  esperado           NUMERIC(12,2) NOT NULL,              -- fundo + entradas em dinheiro − saídas em dinheiro
  contado            NUMERIC(12,2) NOT NULL CHECK (contado >= 0),
  diferenca          NUMERIC(12,2) NOT NULL,              -- contado − esperado (negativo = faltou)
  observacao         TEXT,
  fechado_por        UUID REFERENCES usuarios(id),
  criado_em          TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (unidade_id, data, turno)
);
CREATE INDEX IF NOT EXISTS idx_fechamentos_turno_unidade ON fechamentos_turno (unidade_id, data DESC);
