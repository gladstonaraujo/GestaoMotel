-- Migração 2026-12-16 — data de nascimento do funcionário (opcional).
-- Pode rodar mais de uma vez.
--   psql "<DATABASE_URL>" -f database/migracoes/2026-12-16-funcionarios-nascimento.sql
ALTER TABLE funcionarios ADD COLUMN IF NOT EXISTS data_nascimento DATE;
