-- Migração 2026-12-17 — ordem das perguntas do checklist de vistoria (o diretor reordena no Sistema).
-- A ordem inicial segue a ordem em que as perguntas foram cadastradas, dentro de cada categoria.
-- Só preenche quando ainda não há ordem definida; pode rodar mais de uma vez.
--   psql "<DATABASE_URL>" -f database/migracoes/2026-12-17-checklist-vistoria-ordem.sql
ALTER TABLE itens_vistoria_catalogo ADD COLUMN IF NOT EXISTS ordem INT NOT NULL DEFAULT 0;

UPDATE itens_vistoria_catalogo c SET ordem = r.n
FROM (SELECT id, row_number() OVER (PARTITION BY categoria ORDER BY ctid) AS n FROM itens_vistoria_catalogo) r
WHERE c.id = r.id
  AND NOT EXISTS (SELECT 1 FROM itens_vistoria_catalogo WHERE ordem <> 0);
