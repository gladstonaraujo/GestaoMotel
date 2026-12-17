const express = require('express');
const db = require('../db');
const crypto = require('crypto');
const { autenticar, exigirUnidade, exigirPapel } = require('../middleware/auth');
const { texto } = require('../utils/validar');
const { dataDoPlantao } = require('../utils/data');

const router = express.Router();
router.use(autenticar);

router.get('/', exigirUnidade, async (req, res) => {
  const { rows: vistorias } = await db.query(
    `SELECT v.*, u.nome AS feito_por_nome
     FROM vistorias v
     LEFT JOIN usuarios u ON u.id = v.feito_por
     WHERE v.unidade_id=$1
     ORDER BY v.data DESC, v.registrado_em DESC`,
    [req.query.unidade_id]
  );
  for (const v of vistorias) {
    const { rows: itens } = await db.query('SELECT * FROM vistoria_itens WHERE vistoria_id=$1', [v.id]);
    const { rows: fotos } = await db.query('SELECT foto_url FROM vistoria_fotos WHERE vistoria_id=$1', [v.id]);
    v.itens = itens;
    v.fotos = fotos.map(f => f.foto_url);
  }
  res.json(vistorias);
});

// Catálogo de perguntas do checklist. Vem tudo, inclusive as removidas (ativo=false), porque o
// histórico de vistorias ainda precisa do texto delas.
router.get('/catalogo-itens', async (req, res) => {
  const { rows } = await db.query('SELECT * FROM itens_vistoria_catalogo ORDER BY categoria, ordem, nome');
  res.json(rows);
});

const CATEGORIAS = ['garagem', 'banheiro', 'quarto', 'consumo'];

function lerItem(body) {
  const nome = (body.nome || '').trim();
  if (!nome || !texto(nome, 200)) return { erro: 'Escreva o texto da pergunta (até 200 caracteres).' };
  if (!CATEGORIAS.includes(body.categoria)) return { erro: 'Categoria inválida.' };
  return { nome, categoria: body.categoria, naRapida: body.na_rapida === true };
}

router.post('/catalogo-itens', exigirPapel('admin'), async (req, res) => {
  const item = lerItem(req.body);
  if (item.erro) return res.status(400).json({ erro: item.erro });
  const { rows } = await db.query(
    `INSERT INTO itens_vistoria_catalogo (id, categoria, nome, na_rapida, ordem)
     VALUES ($1,$2,$3,$4,(SELECT COALESCE(MAX(ordem),0)+1 FROM itens_vistoria_catalogo WHERE categoria=$2)) RETURNING *`,
    ['iv_' + crypto.randomBytes(6).toString('hex'), item.categoria, item.nome, item.naRapida]
  );
  res.status(201).json(rows[0]);
});

// Nova ordem de uma lista de perguntas: ids na sequência desejada (posição = índice + 1).
// Declarada antes de /:id para "ordem" não ser tomado como id.
router.put('/catalogo-itens/ordem', exigirPapel('admin'), async (req, res) => {
  const { ids } = req.body;
  if (!Array.isArray(ids) || !ids.length || ids.length > 200 || !ids.every(i => typeof i === 'string')) {
    return res.status(400).json({ erro: 'Informe a lista de perguntas na ordem desejada.' });
  }
  const client = await db.pool.connect();
  try {
    await client.query('BEGIN');
    for (let i = 0; i < ids.length; i++) {
      await client.query('UPDATE itens_vistoria_catalogo SET ordem=$2 WHERE id=$1', [ids[i], i + 1]);
    }
    await client.query('COMMIT');
    res.json({ ok: true });
  } catch (e) {
    await client.query('ROLLBACK');
    throw e;
  } finally {
    client.release();
  }
});

router.put('/catalogo-itens/:id', exigirPapel('admin'), async (req, res) => {
  const item = lerItem(req.body);
  if (item.erro) return res.status(400).json({ erro: item.erro });
  const { rows } = await db.query(
    `UPDATE itens_vistoria_catalogo SET nome=$3, na_rapida=$4,
       ordem = CASE WHEN categoria=$2 THEN ordem
                    ELSE (SELECT COALESCE(MAX(ordem),0)+1 FROM itens_vistoria_catalogo WHERE categoria=$2) END,
       categoria=$2
     WHERE id=$1 RETURNING *`,
    [req.params.id, item.categoria, item.nome, item.naRapida]
  );
  if (!rows.length) return res.status(404).json({ erro: 'Pergunta não encontrada.' });
  res.json(rows[0]);
});

// "Remover" = desativar: vistorias antigas continuam apontando para a pergunta
router.delete('/catalogo-itens/:id', exigirPapel('admin'), async (req, res) => {
  const { rows } = await db.query(
    'UPDATE itens_vistoria_catalogo SET ativo=false, na_rapida=false WHERE id=$1 RETURNING *',
    [req.params.id]
  );
  if (!rows.length) return res.status(404).json({ erro: 'Pergunta não encontrada.' });
  res.json(rows[0]);
});

router.post('/', exigirUnidade, async (req, res) => {
  const { unidade_id, suite, data, turno, tipo_vistoria, observacao_geral, itens, fotos_url } = req.body;
  if (!suite || !Array.isArray(itens) || itens.length === 0) {
    return res.status(400).json({ erro: 'Informe a suíte e o checklist.' });
  }
  const temProblema = itens.some(i => i.status === 'problema');
  const podeAnexarFoto = ['gerente', 'admin'].includes(req.usuario.papel);
  if (temProblema && podeAnexarFoto && (!fotos_url || fotos_url.length === 0)) {
    return res.status(400).json({ erro: 'Anexe ao menos uma foto — obrigatório quando há item marcado como problema.' });
  }

  const client = await db.pool.connect();
  try {
    await client.query('BEGIN');
    const { rows } = await client.query(
      `INSERT INTO vistorias (unidade_id, suite, data, turno, tipo_vistoria, observacao_geral, feito_por)
       VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *`,
      [unidade_id, suite, data || dataDoPlantao(), turno, tipo_vistoria || 'completa', observacao_geral || null, req.usuario.id]
    );
    const vistoriaId = rows[0].id;
    for (const item of itens) {
      await client.query(
        'INSERT INTO vistoria_itens (vistoria_id, item_id, status, observacao) VALUES ($1,$2,$3,$4)',
        [vistoriaId, item.id, item.status, item.observacao || null]
      );
    }
    for (const url of fotos_url || []) {
      await client.query('INSERT INTO vistoria_fotos (vistoria_id, foto_url) VALUES ($1,$2)', [vistoriaId, url]);
    }
    await client.query('COMMIT');
    res.status(201).json(rows[0]);
  } catch (e) {
    await client.query('ROLLBACK');
    throw e;
  } finally {
    client.release();
  }
});

module.exports = router;
