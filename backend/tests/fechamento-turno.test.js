const test = require('node:test');
const assert = require('node:assert/strict');
const { validarFechamento } = require('../routes/fechamentosTurno');

// 17/12/2026 12h em Belém (UTC-3): plantão de 17/12, turno do dia em andamento
const AGORA_DIA = new Date('2026-12-17T15:00:00Z');
// 17/12/2026 02h em Belém: ainda é o plantão da noite que começou em 16/12
const AGORA_MADRUGADA = new Date('2026-12-17T05:00:00Z');
const gerente = { papel: 'gerente' };
const admin = { papel: 'admin' };

test('fechamento: aceita o turno em andamento e normaliza os valores', () => {
  const v = validarFechamento({ data: '2026-12-17', turno: 'dia', contado: '100.555', observacao: '  ok  ' }, gerente, AGORA_DIA);
  assert.equal(v.erro, undefined);
  assert.equal(v.contado, 100.56);
  assert.equal(v.fundo, 0);
  assert.equal(v.observacao, 'ok');
});

test('fechamento: não fecha plantão futuro nem a noite de hoje antes das 20h', () => {
  assert.match(validarFechamento({ data: '2026-12-18', turno: 'dia', contado: 1 }, admin, AGORA_DIA).erro, /ainda não começou/);
  assert.match(validarFechamento({ data: '2026-12-17', turno: 'noite', contado: 1 }, admin, AGORA_DIA).erro, /noite ainda não começou/);
});

test('fechamento: de madrugada a noite do plantão em andamento (dia anterior) pode ser fechada', () => {
  const v = validarFechamento({ data: '2026-12-16', turno: 'noite', contado: 50 }, gerente, AGORA_MADRUGADA);
  assert.equal(v.erro, undefined);
});

test('fechamento: gerente tem janela de 5 dias, diretor não', () => {
  const antigo = { data: '2026-12-10', turno: 'dia', contado: 0 };
  assert.match(validarFechamento(antigo, gerente, AGORA_DIA).erro, /5 dias/);
  assert.equal(validarFechamento(antigo, admin, AGORA_DIA).erro, undefined);
});

test('fechamento: rejeita valores inválidos', () => {
  for (const contado of ['', null, 'abc', -1, Infinity]) {
    assert.ok(validarFechamento({ data: '2026-12-17', turno: 'dia', contado }, gerente, AGORA_DIA).erro, `contado=${contado}`);
  }
  assert.ok(validarFechamento({ data: '2026-12-17', turno: 'dia', contado: 1, fundo_caixa: -5 }, gerente, AGORA_DIA).erro);
  assert.ok(validarFechamento({ data: '17/12/2026', turno: 'dia', contado: 1 }, gerente, AGORA_DIA).erro);
  assert.ok(validarFechamento({ data: '2026-12-17', turno: 'tarde', contado: 1 }, gerente, AGORA_DIA).erro);
});
