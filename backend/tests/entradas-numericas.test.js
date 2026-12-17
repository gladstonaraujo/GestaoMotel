const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { normalizarNumeroTexto, campoAceitaSomenteInteiro } = require(path.resolve(__dirname, '../../frontend/core/entradas.js'));

test('números digitados ou colados perdem sinais e letras', () => {
  assert.equal(normalizarNumeroTexto('1--0000000'), '10000000');
  assert.equal(normalizarNumeroTexto('-50'), '50');
  assert.equal(normalizarNumeroTexto('1e5'), '15');
  assert.equal(normalizarNumeroTexto('R$ 12,5'), '12.5');
  assert.equal(normalizarNumeroTexto('abc'), '');
  assert.equal(normalizarNumeroTexto(null), '');
});

test('separadores de milhar e decimal são entendidos nos dois formatos', () => {
  assert.equal(normalizarNumeroTexto('1.234,56'), '1234.56');
  assert.equal(normalizarNumeroTexto('1,234.56'), '1234.56');
  assert.equal(normalizarNumeroTexto('1.234'), '1234');
  assert.equal(normalizarNumeroTexto('12,34'), '12.34');
});

test('no máximo duas casas decimais e nenhuma em campos inteiros', () => {
  assert.equal(normalizarNumeroTexto('10,9876'), '10.98');
  assert.equal(normalizarNumeroTexto('3,7', true), '3');
  assert.equal(normalizarNumeroTexto('007'), '7');
});

test('campo com step inteiro só aceita inteiros', () => {
  const fake = passo => ({ getAttribute: () => passo });
  assert.equal(campoAceitaSomenteInteiro(fake('1')), true);
  assert.equal(campoAceitaSomenteInteiro(fake('0.01')), false);
  assert.equal(campoAceitaSomenteInteiro(fake(null)), false);
  assert.equal(campoAceitaSomenteInteiro(fake('any')), false);
});
