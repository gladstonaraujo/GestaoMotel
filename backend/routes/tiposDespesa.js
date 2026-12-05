const express = require('express');
const db = require('../db');
const { autenticar, exigirPapel } = require('../middleware/auth');
const { texto } = require('../utils/validar');
const { registrarExclusao } = require('./historicoExclusoes');

const router = express.Router();
router.use(autenticar);

// "Folha de vale" -> "folha_de_vale": id curto e estável, gerado do nome
function gerarId(nome) {
  return nome.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
    .replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 40);
}

// Todos os perfis que lançam despesa precisam da lista. Vêm também os desativados (o diretor reativa;
// o formulário de nova despesa filtra só os ativos).
router.get('/', async (req, res) => {
  const { rows } = await db.query('SELECT id, nome, ativo FROM tipos_despesa ORDER BY nome');
  res.json(rows);
});

router.post('/', exigirPapel('admin'), async (req, res) => {
  const nome = String(req.body.nome || '').trim();
  if (!nome || !texto(nome, 60)) return res.status(400).json({ erro: 'Informe o nome do tipo (até 60 caracteres).' });
  const base = gerarId(nome);
  if (!base) return res.status(400).json({ erro: 'O nome precisa ter pelo menos uma letra ou número.' });

  const { rows: existentes } = await db.query('SELECT id, nome FROM tipos_despesa');
  if (existentes.some(t => t.nome.toLowerCase() === nome.toLowerCase())) {
    return res.status(409).json({ erro: 'Já existe um tipo com esse nome.' });
  }
  const ids = new Set(existentes.map(t => t.id));
  let id = base;
  for (let n = 2; ids.has(id); n++) id = `${base}_${n}`;

  const { rows } = await db.query('INSERT INTO tipos_despesa (id, nome) VALUES ($1,$2) RETURNING id, nome, ativo', [id, nome]);
  res.status(201).json(rows[0]);
});

// Renomear e/ou ativar/desativar. O nome muda também nas despesas antigas (elas guardam só o id).
router.put('/:id', exigirPapel('admin'), async (req, res) => {
  const { nome, ativo } = req.body;
  const campos = [];
  const valores = [];
  if (nome !== undefined) {
    const limpo = String(nome).trim();
    if (!limpo || !texto(limpo, 60)) return res.status(400).json({ erro: 'Informe o nome do tipo (até 60 caracteres).' });
    const { rows: igual } = await db.query('SELECT 1 FROM tipos_despesa WHERE lower(nome)=lower($1) AND id<>$2', [limpo, req.params.id]);
    if (igual.length) return res.status(409).json({ erro: 'Já existe um tipo com esse nome.' });
    valores.push(limpo); campos.push(`nome=$${valores.length}`);
  }
  if (typeof ativo === 'boolean') { valores.push(ativo); campos.push(`ativo=$${valores.length}`); }
  if (!campos.length) return res.status(400).json({ erro: 'Nada para alterar.' });
  valores.push(req.params.id);
  const { rows } = await db.query(`UPDATE tipos_despesa SET ${campos.join(', ')} WHERE id=$${valores.length} RETURNING id, nome, ativo`, valores);
  if (!rows[0]) return res.status(404).json({ erro: 'Tipo não encontrado.' });
  res.json(rows[0]);
});

// Só apaga de vez um tipo que nunca foi usado; se já tem despesa, o caminho é desativar.
router.delete('/:id', exigirPapel('admin'), async (req, res) => {
  const { rows: tipo } = await db.query('SELECT id, nome FROM tipos_despesa WHERE id=$1', [req.params.id]);
  if (!tipo[0]) return res.status(404).json({ erro: 'Tipo não encontrado.' });
  const { rows: uso } = await db.query('SELECT 1 FROM contas_fixas WHERE tipo=$1 LIMIT 1', [req.params.id]);
  if (uso.length) {
    return res.status(409).json({ erro: 'Esse tipo já tem despesas lançadas. Desative em vez de excluir.' });
  }
  await db.query('DELETE FROM tipos_despesa WHERE id=$1', [req.params.id]);
  await registrarExclusao({ tipo: 'Tipo de despesa', descricao: tipo[0].nome, excluido_por: req.usuario.id });
  res.json({ ok: true });
});

module.exports = router;
