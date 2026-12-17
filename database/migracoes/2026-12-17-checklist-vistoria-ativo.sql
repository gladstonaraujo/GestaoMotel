-- Migração 2026-12-17 — checklist de vistoria editável pelo diretor.
-- "Remover" uma pergunta passa a desativá-la (ativo=false): ela sai do formulário, mas as
-- vistorias já feitas continuam apontando para ela. Pode rodar mais de uma vez.
--   psql "<DATABASE_URL>" -f database/migracoes/2026-12-17-checklist-vistoria-ativo.sql
ALTER TABLE itens_vistoria_catalogo ADD COLUMN IF NOT EXISTS ativo BOOLEAN NOT NULL DEFAULT true;
