const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const frontend = path.resolve(__dirname, '../../frontend');
const janela = {};
vm.runInNewContext(fs.readFileSync(path.join(frontend, 'core/modulos.js'), 'utf8'), { window: janela, location: { hash: '' } });
const { grupos, telas, arquivoDaTela, paiDaTela } = janela.AppModulos;
const index = fs.readFileSync(path.join(frontend, 'index.html'), 'utf8');
const botoesDoMenu = [...index.matchAll(/<button\b[^>]*\bid="aba-([^"]+)"/g)].map(m => m[1]);

test('toda tela do catálogo está em exatamente um grupo e tem módulo de arquivos', () => {
  for (const id of Object.keys(telas)) {
    const donos = grupos.filter(g => g.telas.includes(id));
    assert.equal(donos.length, 1, `tela ${id} está em ${donos.length} grupos`);
    assert.ok(arquivoDaTela(id), `tela ${id} sem módulo de arquivos`);
  }
  for (const grupo of grupos) for (const id of grupo.telas) assert.ok(telas[id], `grupo ${grupo.id} cita tela inexistente ${id}`);
});

test('o menu lateral tem um botão para cada tela, e só para elas', () => {
  assert.deepEqual([...botoesDoMenu].sort(), Object.keys(telas).sort());
});

test('telas reunidas por outra têm uma mãe válida e seu botão é marcado como filho', () => {
  for (const [filha, mae] of Object.entries(paiDaTela)) {
    assert.ok(telas[filha] && telas[mae], `${filha} -> ${mae}`);
    assert.equal(paiDaTela[mae], undefined, `${mae} não pode ser filha de outra tela`);
    assert.match(index, new RegExp(`<button data-filho-de="${mae}" id="aba-${filha}"`), `botão de ${filha} sem data-filho-de`);
  }
});
