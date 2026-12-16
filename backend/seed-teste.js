// Dados FICTÍCIOS de funcionários (e algumas faltas/trocas de plantão) só para testes em desenvolvimento.
// Idempotente: pode rodar várias vezes sem duplicar. NÃO rode em produção.
// Uso: node seed-teste.js            (cria)
//      node seed-teste.js --limpar   (remove só o que este script criou)
require('dotenv').config();
const db = require('./db');
const { hoje, dataDoPlantao, turnoAtual } = require('./utils/data');

if (process.env.NODE_ENV === 'production') {
  console.error('Recusado: seed-teste.js é só para desenvolvimento.');
  process.exit(1);
}

// marca nos telefones/documentos fictícios — permite limpar sem tocar em dado real
const MARCA_DOC = '000.000.0';
const doc = (n) => `${MARCA_DOC}${String(n).padStart(2, '0')}-00`;

const EQUIPE = [
  ['Maria das Graças Silva', 'gerente'],
  ['João Pedro Almeida', 'recepcao'],
  ['Ana Clara Souza', 'recepcao'],
  ['Carlos Eduardo Lima', 'caixa_volante'],
  ['Fernanda Costa', 'camareira'],
  ['Luciana Ferreira', 'camareira'],
  ['Rosimeire Santos', 'camareira'],
  ['Antônio Carlos Pereira', 'cozinha'],
  ['Paulo Henrique Rocha', 'fiscal_apoio'],
  ['Joana Darc Nascimento', 'lavanderia'],
  ['Raimundo Nonato Barros', 'manutencao'],
  ['Beatriz Monteiro', 'outro'],
];

const UNIDADES = ['jardim', 'pacoval', 'nova', 'santana', 'beirol1', 'beirol2'];

const somaDias = (iso, n) => {
  const d = new Date(iso + 'T12:00:00'); d.setDate(d.getDate() + n);
  return d.toISOString().slice(0, 10);
};
const diasAtras = (n) => {
  const d = new Date(); d.setDate(d.getDate() - n);
  return d.toISOString().slice(0, 10);
};

async function limpar() {
  const ids = (await db.query('SELECT id FROM funcionarios WHERE documento LIKE $1', [`${MARCA_DOC}%`])).rows.map(r => r.id);
  if (!ids.length) return console.log('Nada para limpar.');
  await db.query('DELETE FROM trocas_plantao WHERE funcionario1_id = ANY($1) OR funcionario2_id = ANY($1)', [ids]);
  await db.query('DELETE FROM faltas WHERE funcionario_id = ANY($1)', [ids]); // falta_fotos cai em cascata
  await db.query('DELETE FROM funcionarios WHERE id = ANY($1)', [ids]);
  console.log(`Removidos ${ids.length} funcionários de teste (com suas faltas e trocas).`);
}

async function criar() {
  const { rows: [diretor] } = await db.query("SELECT id FROM usuarios WHERE login='diretor'");
  const criadoPor = diretor ? diretor.id : null;
  let novos = 0;

  for (const [ui, unidade] of UNIDADES.entries()) {
    for (const [i, [nome, cargo]] of EQUIPE.entries()) {
      // espalha a equipe: cada unidade fica com ~8 pessoas, em combinações diferentes
      if ((i + ui) % 3 === 2) continue;
      const documento = doc(ui * 12 + i + 1);
      const { rowCount } = await db.query(
        `INSERT INTO funcionarios (unidade_id, nome, cargo, telefone, documento, data_admissao, criado_por)
         SELECT $1,$2,$3,$4,$5,$6,$7
         WHERE NOT EXISTS (SELECT 1 FROM funcionarios WHERE documento=$5)`,
        [unidade, nome, cargo, `(91) 9${String(8000 + ui * 100 + i).padStart(4, '0')}-${String(1000 + i * 37).slice(-4)}`,
         documento, diasAtras(60 + i * 45 + ui * 10), criadoPor]
      );
      novos += rowCount;
    }
  }
  console.log(`Funcionários de teste criados: ${novos}`);

  // faltas e trocas só nas unidades com funcionários de teste, e só se ainda não existirem
  let faltas = 0, trocas = 0;
  for (const unidade of UNIDADES) {
    const { rows: fs } = await db.query(
      'SELECT id FROM funcionarios WHERE unidade_id=$1 AND documento LIKE $2 ORDER BY nome', [unidade, `${MARCA_DOC}%`]);
    if (fs.length < 4) continue;
    const { rows: [ja] } = await db.query('SELECT 1 FROM faltas WHERE funcionario_id=$1', [fs[0].id]);
    if (ja) continue;

    const motivos = ['Atestado médico', 'Problema familiar', 'Sem aviso', 'Transporte'];
    for (const [k, motivo] of motivos.entries()) {
      await db.query(
        `INSERT INTO faltas (funcionario_id, unidade_id, data, motivo, justificada, criado_por)
         VALUES ($1,$2,$3,$4,false,$5)`, [fs[k].id, unidade, diasAtras(3 + k * 5), motivo, criadoPor]);
      faltas++;
    }
    await db.query(
      `INSERT INTO trocas_plantao (unidade_id, turno, funcionario1_id, data1, funcionario2_id, data2, motivo, criado_por)
       VALUES ($1,'noite',$2,$3,$4,$5,'Consulta médica marcada',$6)`,
      [unidade, fs[1].id, diasAtras(7), fs[2].id, diasAtras(2), criadoPor]);
    trocas++;
  }
  console.log(`Faltas de teste: ${faltas} | Trocas de plantão de teste: ${trocas}`);

  // Datas de nascimento: espalhadas pelo ano, e três aniversariantes relativos a hoje (hoje, em 2 e em 6 dias).
  // Refeitas a cada execução, para sempre haver aniversariantes por perto.
  const [hy, hm, hd] = hoje().split('-').map(Number);
  const aniv = (dias, ano) => { const d = new Date(Date.UTC(hy, hm - 1, hd + dias)); return `${ano}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`; };
  for (const unidade of UNIDADES) {
    const { rows: fs } = await db.query(
      'SELECT id FROM funcionarios WHERE unidade_id=$1 AND documento LIKE $2 ORDER BY nome', [unidade, `${MARCA_DOC}%`]);
    for (const [i, f] of fs.entries()) {
      const nasc = i === 0 ? aniv(0, 1990) : i === 1 ? aniv(2, 1987) : i === 2 ? aniv(6, 1995)
        : aniv(20 + i * 37, 1980 + i); // o resto fica longe da janela de 7 dias
      await db.query('UPDATE funcionarios SET data_nascimento=$1 WHERE id=$2', [nasc, f.id]);
    }
  }
  console.log('Datas de nascimento de teste definidas (3 aniversariantes por unidade nos próximos 7 dias).');

  // Trocas ATIVAS: dependem do relógio, então são refeitas a cada execução.
  // Uma acontecendo agora (plantão e turno atuais) e uma próxima (amanhã, mesmo turno).
  await db.query("DELETE FROM trocas_plantao WHERE motivo LIKE 'Teste ativa:%'");
  const turnoAgora = turnoAtual();
  const plantao = dataDoPlantao(); // de madrugada ainda é a noite de ontem
  let ativas = 0;
  for (const unidade of UNIDADES) {
    const { rows: fs } = await db.query(
      'SELECT id FROM funcionarios WHERE unidade_id=$1 AND documento LIKE $2 ORDER BY nome', [unidade, `${MARCA_DOC}%`]);
    if (fs.length < 6) continue;
    const ins = (t, f1, d1, f2, d2, motivo) => db.query(
      `INSERT INTO trocas_plantao (unidade_id, turno, funcionario1_id, data1, funcionario2_id, data2, motivo, criado_por)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`, [unidade, t, f1, d1, f2, d2, motivo, criadoPor]);
    await ins(turnoAgora, fs[4].id, plantao, fs[5].id, somaDias(plantao, 3), 'Teste ativa: acontecendo agora', );
    await ins(turnoAgora, fs[2].id, somaDias(plantao, 1), fs[3].id, somaDias(plantao, 4), 'Teste ativa: próxima');
    ativas += 2;
  }
  console.log(`Trocas ativas (agora e próxima), turno atual "${turnoAgora}": ${ativas}`);
}

(process.argv.includes('--limpar') ? limpar() : criar())
  .then(() => process.exit(0))
  .catch(e => { console.error(e); process.exit(1); });
