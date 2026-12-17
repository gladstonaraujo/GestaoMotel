const express = require('express');
const db = require('../db');
const { autenticar, exigirUnidade, exigirPapel, exigirAcessoAoRegistro } = require('../middleware/auth');
const { registrarExclusao } = require('./historicoExclusoes');
const { dataDoPlantao, turnoAtual, deslocarData } = require('../utils/data');

const router = express.Router();
router.use(autenticar);

const DIAS_MAX_FECHAMENTO_GERENTE = 5;
const arredondar = n => Math.round(n * 100) / 100;

// Valida data/turno/valores do corpo. Devolve { erro } ou os campos já normalizados.
function validarFechamento(corpo, usuario, agora = new Date()) {
  const { data, turno, contado, fundo_caixa, observacao } = corpo || {};
  if (typeof data !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(data)) return { erro: 'Informe a data do plantão.' };
  if (!['dia', 'noite'].includes(turno)) return { erro: 'Informe o turno (dia ou noite).' };
  const contadoNum = Number(contado);
  if (contado === '' || contado == null || !Number.isFinite(contadoNum) || contadoNum < 0 || contadoNum > 1e9) {
    return { erro: 'Informe o dinheiro contado (zero ou mais).' };
  }
  const fundoNum = fundo_caixa === '' || fundo_caixa == null ? 0 : Number(fundo_caixa);
  if (!Number.isFinite(fundoNum) || fundoNum < 0 || fundoNum > 1e9) return { erro: 'O fundo de caixa precisa ser zero ou mais.' };

  const plantao = dataDoPlantao(agora);
  if (data > plantao) return { erro: 'Não dá para fechar um plantão que ainda não começou.' };
  // o turno da noite de hoje só começa às 20h; antes disso ele ainda é futuro
  if (data === plantao && turno === 'noite' && turnoAtual(agora) === 'dia') {
    return { erro: 'O turno da noite ainda não começou.' };
  }
  if (usuario.papel === 'gerente' && data < deslocarData(plantao, -DIAS_MAX_FECHAMENTO_GERENTE)) {
    return { erro: `Gerente só fecha turnos dos últimos ${DIAS_MAX_FECHAMENTO_GERENTE} dias.` };
  }
  const obs = typeof observacao === 'string' ? observacao.trim().slice(0, 500) : '';
  return { data, turno, contado: arredondar(contadoNum), fundo: arredondar(fundoNum), observacao: obs || null };
}

router.get('/', exigirUnidade, exigirPapel('gerente', 'admin'), async (req, res) => {
  const { rows } = await db.query(
    `SELECT f.*, u.nome AS fechado_por_nome
       FROM fechamentos_turno f LEFT JOIN usuarios u ON u.id = f.fechado_por
      WHERE f.unidade_id = $1
      ORDER BY f.data DESC, f.turno DESC LIMIT 60`,
    [req.query.unidade_id]
  );
  res.json(rows);
});

// O esperado em caixa é calculado aqui, a partir dos lançamentos, e não vem da tela.
router.post('/', exigirUnidade, exigirPapel('gerente', 'admin'), async (req, res) => {
  const v = validarFechamento(req.body, req.usuario);
  if (v.erro) return res.status(400).json({ erro: v.erro });
  const unidadeId = req.body.unidade_id;

  const { rows: [soma] } = await db.query(
    `SELECT
        COALESCE(SUM(valor) FILTER (WHERE tipo = 'entrada' AND categoria_id = 'dinheiro'), 0) AS entradas,
        COALESCE(SUM(valor) FILTER (WHERE tipo = 'saida' AND forma_pagamento_saida IS DISTINCT FROM 'pix'), 0) AS saidas
       FROM lancamentos WHERE unidade_id = $1 AND data = $2 AND turno = $3`,
    [unidadeId, v.data, v.turno]
  );
  const entradas = arredondar(parseFloat(soma.entradas));
  const saidas = arredondar(parseFloat(soma.saidas));
  const esperado = arredondar(v.fundo + entradas - saidas);
  const diferenca = arredondar(v.contado - esperado);

  const { rows } = await db.query(
    `INSERT INTO fechamentos_turno
       (unidade_id, data, turno, fundo_caixa, entradas_dinheiro, saidas_dinheiro, esperado, contado, diferenca, observacao, fechado_por)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)
     ON CONFLICT (unidade_id, data, turno) DO NOTHING
     RETURNING *`,
    [unidadeId, v.data, v.turno, v.fundo, entradas, saidas, esperado, v.contado, diferenca, v.observacao, req.usuario.id]
  );
  if (!rows[0]) return res.status(409).json({ erro: 'Esse turno já foi fechado. Peça ao diretor para reabrir, se precisar corrigir.' });
  res.status(201).json(rows[0]);
});

// Reabrir (excluir o fechamento) é só do diretor e fica no histórico de exclusões.
router.delete('/:id', exigirPapel('admin'), exigirAcessoAoRegistro('fechamentos_turno'), async (req, res) => {
  const { rows } = await db.query('DELETE FROM fechamentos_turno WHERE id = $1 RETURNING *', [req.params.id]);
  const f = rows[0];
  if (f) {
    await registrarExclusao({
      tipo: 'Fechamento de turno',
      descricao: `${f.data} · turno ${f.turno} · contado R$ ${f.contado}, esperado R$ ${f.esperado}`,
      unidade_id: f.unidade_id, excluido_por: req.usuario.id,
    });
  }
  res.json({ ok: true });
});

module.exports = router;
module.exports.validarFechamento = validarFechamento;
