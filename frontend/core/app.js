/* =========== LOGIN =========== */
async function entrar(){
  const l=document.getElementById('in-login').value.trim().toLowerCase();
  const s=document.getElementById('in-senha').value;
  const erro=document.getElementById('erro-login');
  const botao=document.querySelector('#tela-login .btn-principal');

  if(!l || !s){
    erro.textContent='Preencha usuário e senha.';
    erro.classList.remove('oculto');
    return;
  }
  erro.classList.add('oculto');
  if(botao){ botao.disabled=true; botao.textContent='Entrando...'; }
  try{
    const dados = await api('/auth/login', { method:'POST', body: JSON.stringify({ login:l, senha:s }) });
    localStorage.setItem('token', dados.token);
    localStorage.setItem('usuario', JSON.stringify(dados.usuario));
    usuario = normalizarUsuarioApi(dados.usuario);
    await iniciarApp();
  }catch(e){
    erro.textContent = e.message;
    erro.classList.remove('oculto');
  }finally{
    if(botao){ botao.disabled=false; botao.textContent='Entrar'; }
  }
}
document.getElementById('in-senha').addEventListener('keydown',e=>{ if(e.key==='Enter') entrar(); });

function sair(motivo){
  window.fecharNovoLancamento?.(true);
  alternarMenuUsuario(false);
  usuario=null;
  localStorage.removeItem('token');
  localStorage.removeItem('usuario');
  document.getElementById('app').style.display='none';
  document.getElementById('tela-login').style.display='grid';
  document.getElementById('in-senha').value='';
  document.getElementById('caixa-erro-visivel')?.remove();
  const erroLogin=document.getElementById('erro-login');
  if(erroLogin){
    if(motivo){
      erroLogin.textContent=motivo;
      erroLogin.classList.remove('oculto');
    }else{
      erroLogin.classList.add('oculto');
      erroLogin.textContent='';
    }
  }
}

// se já tinha uma sessão salva (login anterior), pula a tela de login direto
function restaurarSessao(){
  const token = localStorage.getItem('token');
  const usuarioSalvo = localStorage.getItem('usuario');
  if(!token || !usuarioSalvo) return;
  try{
    usuario = normalizarUsuarioApi(JSON.parse(usuarioSalvo));
    iniciarApp();
  }catch(e){
    localStorage.removeItem('token');
    localStorage.removeItem('usuario');
  }
}

async function iniciarApp(){
  try{
    await carregarUnidades();
  }catch(e){
    if(usuario) sair(e.message);
    return;
  }
  document.getElementById('tela-login').style.display='none';
  document.getElementById('app').style.display='block';
  atualizarCabecalho();
  aplicarMenuRecolhido(lerPreferenciaDoMenu());
  document.getElementById('sel-data').value=dataDoPlantao();
  const ordemPreferida = ['painel','financas','lancar','consumo-plantao','vistoria','extrato','comprovantes','boletos','fechamento','impostos','funcionarios','vencidos','produtos','revpar','manutencao','boletos-admin','notas-fiscais','relatorio','rede'];
  const primeiraAba = ordemPreferida.find(t=>abasDoUsuario(usuario).includes(t)) || 'vistoria';
  const rotaSolicitada=AppModulos.rotaAtual();
  const semUnidades = usuario.papel==='admin' && !UNIDADES.length;
  abrir(semUnidades ? 'configuracao' : (podeAbrirTela(rotaSolicitada) ? rotaSolicitada : primeiraAba));
}

function atualizarCabecalho(){
  document.getElementById('nome-usuario').textContent=usuario.nome;

  const ids=unidadesDoUsuario();
  const escopo = usuario.unidades==='todas' ? 'todas as unidades'
    : ids.length>1 ? ids.map(nomeUnidade).join(', ') : nomeUnidade(ids[0]);
  document.getElementById('papel-usuario').textContent=rotuloPapel(usuario.papel)+' · '+escopo;

  // Menu do usuário: avatar com iniciais e dados do acesso
  const iniciais=usuario.nome.split(/\s+/).filter(Boolean).map(p=>p[0]).filter((_,i,v)=>i===0||i===v.length-1).join('').toUpperCase();
  document.getElementById('avatar-usuario').textContent=iniciais;
  document.getElementById('avatar-usuario-grande').textContent=iniciais;
  document.getElementById('dd-nome').textContent=usuario.nome;
  document.getElementById('dd-login').textContent=usuario.login ? '@'+usuario.login : '';
  document.getElementById('dd-papel').textContent=rotuloPapel(usuario.papel);
  document.getElementById('dd-unidades').textContent=escopo;

  const sel=document.getElementById('sel-unidade');
  const selecaoAnterior=sel.value;
  sel.innerHTML=ids.map(id=>`<option value="${id}">${nomeUnidade(id)}</option>`).join('');
  sel.disabled = ids.length===1;
  if(ids.includes(selecaoAnterior)) sel.value=selecaoAnterior;

  const minhasAbas = abasDoUsuario(usuario);
  const temAba = id => minhasAbas.includes(id);

  document.getElementById('aba-painel').classList.toggle('oculto', !temAba('painel'));
  document.getElementById('aba-financas').classList.toggle('oculto', !temAba('financas'));
  document.getElementById('btn-novo-lancamento').classList.toggle('oculto', !temAba('lancar') || telaAtual==='lancar');
  document.getElementById('aba-lancar').classList.toggle('oculto', !temAba('lancar'));
  document.getElementById('aba-consumo-plantao').classList.toggle('oculto', !temAba('consumo-plantao'));
  document.getElementById('aba-vistoria').classList.toggle('oculto', !temAba('vistoria'));
  document.getElementById('aba-extrato').classList.toggle('oculto', !temAba('extrato'));
  document.getElementById('aba-comprovantes').classList.toggle('oculto', !temAba('comprovantes'));
  document.getElementById('aba-boletos').classList.toggle('oculto', !temAba('boletos'));
  document.getElementById('aba-fechamento').classList.toggle('oculto', !temAba('fechamento'));
  document.getElementById('aba-impostos').classList.toggle('oculto', !temAba('impostos'));
  document.getElementById('aba-funcionarios').classList.toggle('oculto', !temAba('funcionarios'));
  document.getElementById('aba-vencidos').classList.toggle('oculto', !temAba('vencidos'));
  document.getElementById('aba-produtos').classList.toggle('oculto', !temAba('produtos'));
  document.getElementById('aba-revpar').classList.toggle('oculto', !temAba('revpar'));
  document.getElementById('aba-manutencao').classList.toggle('oculto', !temAba('manutencao'));
  document.getElementById('aba-boletos-admin').classList.toggle('oculto', !temAba('boletos-admin'));
  document.getElementById('aba-notas-fiscais').classList.toggle('oculto', !temAba('notas-fiscais'));
  document.getElementById('aba-relatorio').classList.toggle('oculto', !temAba('relatorio'));
  // comparativo da rede: além de estar marcada, só faz sentido com mais de uma unidade
  document.getElementById('aba-rede').classList.toggle('oculto', !temAba('rede') || ids.length<2);
  // gestão de usuários: sempre exclusiva do administrador geral, não é configurável por aba
  document.getElementById('aba-usuarios').classList.toggle('oculto', usuario.papel!=='admin');
  document.getElementById('aba-configuracao').classList.toggle('oculto', usuario.papel!=='admin');
  document.getElementById('aba-checklist-vistoria').classList.toggle('oculto', usuario.papel!=='admin');
  document.getElementById('aba-historico-exclusoes').classList.toggle('oculto', usuario.papel!=='admin');
  // gestão de unidades: só o superadmin (papel a ser criado); o diretor não vê a aba
  document.getElementById('aba-unidades').classList.toggle('oculto', usuario.papel!=='superadmin');
  // as telas que a Finanças reúne só somem do menu para quem tem a Finanças; para os demais continuam lá
  document.querySelectorAll('nav.abas [data-filho-de]').forEach(botao=>botao.classList.toggle('menu-filho', podeAbrirTela(botao.dataset.filhoDe)));
  atualizarGruposDoMenu();

  // data: só gerente e diretor podem escolher outra data; funcionário e inspetor ficam presos ao
  // dia do plantão em andamento (de madrugada, o plantão da noite ainda é do dia anterior)
  // Funcionário e inspetor podem voltar até 5 dias (lançamento atrasado), nunca avançar.
  const podeEditarData = usuario.papel==='admin' || usuario.papel==='gerente';
  const campoData=document.getElementById('sel-data');
  campoData.disabled = false;
  campoData.classList.remove('sel-data-travada');
  if(podeEditarData){ campoData.removeAttribute('min'); campoData.removeAttribute('max'); }
  else {
    campoData.min=deslocarData(dataDoPlantao(), -DIAS_MAX_ATRASO);
    campoData.max=dataDoPlantao();
    if(campoData.value<campoData.min || campoData.value>campoData.max) campoData.value=dataDoPlantao();
  }
  document.getElementById('aviso-data-travada').classList.toggle('oculto', podeEditarData);
  // Esta função pertence ao módulo Caixa, que pode ainda não ter sido carregado.
  window.atualizarVisibilidadeModoDespesa?.();
  ajustarSeletorUnidadeParaTela(telaAtual);
}

// "Todas as unidades" só existe no Comparativo da rede. Nas outras telas o seletor precisa ter
// sempre uma unidade de verdade (lançamento, extrato etc. são por unidade), então a opção é
// tirada ao sair e o seletor volta para a unidade em que estava antes.
const DIAS_MAX_ATRASO=5;
const TODAS_UNIDADES='__todas__';
function ajustarSeletorUnidadeParaTela(){
  const sel=document.getElementById('sel-unidade');
  if(!sel) return;
  const ids=unidadesDoUsuario();
  if(!ids.includes(sel.value)) sel.value=ids[0]||'';
  sel.disabled = ids.length===1;
}

/* =========== VÁRIAS UNIDADES ===========
   Painel, Rede, Relatório e as abas de consulta da Finanças trabalham com um conjunto de unidades. As demais telas
   (lançar, extrato, compras, fechamento de turno…) seguem com uma unidade só, a do seletor simples.
   Painel e Finanças compartilham a escolha ("geral"); Rede e Relatório guardam a sua (começam com todas). */
const emUnidades=(id,un)=>Array.isArray(un) ? un.includes(id) : id===un;
const ABAS_FINANCAS_DE_UMA_UNIDADE=['compras','turno'];

function telaAceitaVariasUnidades(){
  if(!usuario || unidadesDoUsuario().length<2) return false;
  if(telaAtual==='painel' || TELAS_COM_TODAS_POR_PADRAO.includes(telaAtual)) return true;
  if(telaAtual==='financas'){
    const aba=AppEstado.ui.abaFinancas || (typeof abaFinancasDaRota==='function' ? abaFinancasDaRota() : 'resumo');
    return !ABAS_FINANCAS_DE_UMA_UNIDADE.includes(aba);
  }
  return false;
}

// Rede e Relatório guardam a própria escolha e começam com todas as unidades; Painel e Finanças compartilham a deles
const TELAS_COM_TODAS_POR_PADRAO=['rede','relatorio'];
const chaveDasUnidades=()=>TELAS_COM_TODAS_POR_PADRAO.includes(telaAtual) ? telaAtual : 'geral';

// Sempre uma lista com pelo menos uma unidade, na ordem do cadastro.
function unidadesMulti(){
  const validas=unidadesDoUsuario();
  const guardadas=((AppEstado.ui.unidadesMulti||{})[chaveDasUnidades()]||[]).filter(id=>validas.includes(id));
  if(guardadas.length) return validas.filter(id=>guardadas.includes(id));
  if(chaveDasUnidades()!=='geral') return validas.slice();
  const atual=unidadeAtual();
  return validas.includes(atual) ? [atual] : validas.slice(0,1);
}

function guardarUnidadesMulti(ids){
  const chave=chaveDasUnidades();
  AppEstado.ui.unidadesMulti={...(AppEstado.ui.unidadesMulti||{}), [chave]:ids};
  // a unidade "de trabalho" (formulários, compras, fechamento) acompanha a primeira escolhida
  if(chave==='geral') document.getElementById('sel-unidade').value=ids[0];
}

function rotuloUnidades(un){
  const ids=Array.isArray(un) ? un : [un];
  if(ids.length===1) return nomeUnidade(ids[0]);
  return ids.length===unidadesDoUsuario().length ? 'Todas as unidades' : ids.length+' unidades';
}

// o seletor simples mudou: a escolha de várias passa a ser só essa unidade
function aoMudarUnidade(){
  const v=unidadeAtual();
  if(unidadesDoUsuario().includes(v)) AppEstado.ui.unidadesMulti={...(AppEstado.ui.unidadesMulti||{}), geral:[v]};
  desenhar();
}

function atualizarSeletorDeUnidades(){
  const multi=telaAceitaVariasUnidades();
  document.getElementById('sel-unidade').closest('.filtro').classList.toggle('oculto',multi);
  document.getElementById('filtro-unidades-multi').classList.toggle('oculto',!multi);
  if(!multi){ fecharListaUnidades(); return; }
  const todas=unidadesDoUsuario(), escolhidas=unidadesMulti();
  document.getElementById('txt-unidades-multi').textContent =
    escolhidas.length===todas.length ? `Todas as unidades (${todas.length})`
    : escolhidas.length===1 ? nomeUnidade(escolhidas[0]) : `${escolhidas.length} de ${todas.length} unidades`;
  const lista=document.getElementById('lista-unidades-multi');
  const assinatura=todas.join('|');
  if(lista.dataset.montada!==assinatura){
    lista.innerHTML=`<div class="multi-acoes">
        <button type="button" class="btn-mini" data-click="marcarTodasUnidades()">Todas</button>
        <button type="button" class="btn-mini" data-click="manterUmaUnidade()">Só uma</button>
      </div>`
      + todas.map(id=>`<label class="multi-item"><input type="checkbox" value="${esc(id)}" data-change="alternarUnidadeMulti('${escArg(id)}')"><span>${esc(nomeUnidade(id))}</span></label>`).join('');
    lista.dataset.montada=assinatura;
  }
  // atualiza as caixas no lugar (sem recriar), para não perder o foco do teclado
  lista.querySelectorAll('input[type=checkbox]').forEach(c=>{
    c.checked=escolhidas.includes(c.value);
    c.disabled=escolhidas.length===1 && c.checked; // sempre fica pelo menos uma unidade
  });
}

function alternarListaUnidades(){
  const lista=document.getElementById('lista-unidades-multi');
  const abrir=lista.classList.contains('oculto');
  lista.classList.toggle('oculto',!abrir);
  document.getElementById('btn-unidades-multi').setAttribute('aria-expanded',String(abrir));
  if(abrir) lista.querySelector('input:not(:disabled)')?.focus();
}
function fecharListaUnidades(){
  const lista=document.getElementById('lista-unidades-multi');
  if(!lista || lista.classList.contains('oculto')) return;
  lista.classList.add('oculto');
  document.getElementById('btn-unidades-multi').setAttribute('aria-expanded','false');
}
function aplicarUnidadesMulti(ids){
  if(!ids.length) return;
  guardarUnidadesMulti(ids);
  atualizarSeletorDeUnidades();
  desenhar();
}
function alternarUnidadeMulti(id){
  const todas=unidadesDoUsuario(), atuais=unidadesMulti();
  aplicarUnidadesMulti(todas.filter(x => x===id ? !atuais.includes(id) : atuais.includes(x)));
}
function marcarTodasUnidades(){ aplicarUnidadesMulti(unidadesDoUsuario()); }
function manterUmaUnidade(){ aplicarUnidadesMulti(unidadesMulti().slice(0,1)); }
document.addEventListener('click',ev=>{ if(!ev.target.closest('.multi-unidades')) fecharListaUnidades(); });
document.addEventListener('keydown',ev=>{ if(ev.key==='Escape') fecharListaUnidades(); });

/* =========== NAVEGAÇÃO =========== */
let telaAtual='';

// Menu lateral. No computador ele recolhe (só ícones) e expande; no celular/tablet é uma gaveta.
// Sem argumento, alterna; com true/false, força a gaveta (o recolhimento do computador não é afetado).
const MENU_DESKTOP=window.matchMedia('(min-width:1025px)');

function lerPreferenciaDoMenu(){
  try{ return localStorage.getItem('menuRecolhido')==='1'; }catch(e){ return false; }
}

function aplicarMenuRecolhido(recolhido){
  document.body.classList.toggle('menu-recolhido', recolhido);
  // Com o menu só em ícones, o nome da tela vira dica ao passar o mouse.
  document.querySelectorAll('nav.abas .lista-menu button').forEach(botao=>{
    const nome=botao.querySelector('span')?.textContent.trim()||'';
    if(recolhido) botao.title=nome; else botao.removeAttribute('title');
  });
  const botao=document.querySelector('.btn-recolher');
  if(botao){
    botao.setAttribute('aria-expanded', String(!recolhido));
    botao.setAttribute('aria-label', recolhido ? 'Expandir menu' : 'Recolher menu');
  }
}

function alternarMenu(forcar){
  if(typeof forcar==='boolean'){
    if(!MENU_DESKTOP.matches){
      document.body.classList.toggle('menu-aberto', forcar);
      document.querySelector('.btn-menu')?.setAttribute('aria-expanded', String(forcar));
    }
    return;
  }
  if(MENU_DESKTOP.matches){
    const recolher=!document.body.classList.contains('menu-recolhido');
    aplicarMenuRecolhido(recolher);
    try{ localStorage.setItem('menuRecolhido', recolher?'1':'0'); }catch(e){}
    return;
  }
  const aberto=!document.body.classList.contains('menu-aberto');
  document.body.classList.toggle('menu-aberto', aberto);
  document.querySelector('.btn-menu')?.setAttribute('aria-expanded', String(aberto));
}

// Menu do usuário (avatar no cabeçalho). Fecha ao clicar fora, ao apertar Esc e ao sair.
function alternarMenuUsuario(abrirMenu){
  const caixa=document.getElementById('dropdown-usuario');
  const botao=document.getElementById('btn-usuario');
  if(!caixa||!botao) return;
  const abrir=typeof abrirMenu==='boolean' ? abrirMenu : caixa.classList.contains('oculto');
  caixa.classList.toggle('oculto', !abrir);
  botao.setAttribute('aria-expanded', String(abrir));
}
document.addEventListener('click',ev=>{
  if(!ev.target.closest?.('#menu-usuario')) alternarMenuUsuario(false);
});
document.addEventListener('keydown',ev=>{
  if(ev.key==='Escape'){
    const aberto=!document.getElementById('dropdown-usuario')?.classList.contains('oculto');
    alternarMenuUsuario(false);
    if(aberto) document.getElementById('btn-usuario')?.focus();
  }
});

function atualizarGruposDoMenu(){
  document.querySelectorAll('nav.abas .grupo-menu').forEach(rotulo=>{
    let proximo=rotulo.nextElementSibling;
    let temItemVisivel=false;
    while(proximo && !proximo.classList.contains('grupo-menu')){
      if(proximo.tagName==='BUTTON' && !proximo.classList.contains('oculto') && !proximo.classList.contains('menu-filho')) temItemVisivel=true;
      proximo=proximo.nextElementSibling;
    }
    rotulo.classList.toggle('oculto', !temItemVisivel);
  });
}

function podeAbrirTela(tela){
  if(!usuario || !AppModulos.telas[tela]) return false;
  if(tela==='unidades') return usuario.papel==='superadmin';
  if(tela==='usuarios' || tela==='checklist-vistoria' || tela==='historico-exclusoes' || tela==='configuracao') return usuario.papel==='admin';
  if(tela==='rede' && unidadesDoUsuario().length<2) return false;
  return abasDoUsuario(usuario).includes(tela);
}

function carregadorDeDados(nome){
  return {
    lancamentos: recarregarLancamentos,
    boletos: recarregarBoletos,
    boletosAdmin: recarregarBoletosAdmin,
    contasFixas: recarregarContasFixas,
    fechamentosTurno: recarregarFechamentosTurno,
    notasFiscais: recarregarNotasFiscais,
    funcionarios: recarregarFuncionarios,
    faltas: recarregarFaltas,
    trocas: recarregarTrocas,
    vistorias: recarregarVistorias,
    catalogoVistoria: recarregarCatalogoVistoria,
    produtosVencidos: recarregarProdutosVencidos,
    produtos: recarregarProdutos,
    suites: recarregarSuitesConfig,
    revpar: recarregarRevpar,
    manutencoes: recarregarManutencoes,
    consumoPlantao: recarregarConsumosPlantao,
    usuarios: recarregarUsuarios,
    historicoExclusoes: recarregarHistoricoExclusoes
  }[nome];
}

function nomesDeDadosDaTela(tela){
  const porTela={
    financas:['lancamentos','boletos','contasFixas','boletosAdmin','notasFiscais','fechamentosTurno'],
    painel:['lancamentos'], lancar:['lancamentos'], extrato:['lancamentos'],
    comprovantes:['lancamentos','boletos','boletosAdmin','contasFixas'],
    fechamento:['lancamentos'], rede:['lancamentos'],
    boletos:['boletos'], impostos:['contasFixas'],
    'boletos-admin':['boletosAdmin'], 'notas-fiscais':['notasFiscais'],
    vistoria:['vistorias'], 'checklist-vistoria':['catalogoVistoria'], manutencao:['manutencoes'], 'consumo-plantao':['consumoPlantao','produtos'],
    funcionarios:['funcionarios','faltas','trocas'], vencidos:['produtosVencidos','produtos'],
    produtos:['produtos'],
    revpar:['suites','revpar'], usuarios:['usuarios'], configuracao:['usuarios','suites','produtos','funcionarios','contasFixas','lancamentos'],
    'historico-exclusoes':['historicoExclusoes']
  };
  return tela==='relatorio'
    ? ['lancamentos','boletos','boletosAdmin','contasFixas','notasFiscais','funcionarios','faltas','trocas','vistorias','produtosVencidos','produtos','suites','revpar','manutencoes','consumoPlantao','usuarios','historicoExclusoes']
    : (porTela[tela]||[]);
}

function cacheDeCarregamento(){
  if(!AppEstado.cacheDeDados){
    AppEstado.cacheDeDados={carregados:new Set(),ativos:new Map()};
  }
  return AppEstado.cacheDeDados;
}

async function carregarConjuntoDeDados(nome){
  const cache=cacheDeCarregamento();
  if(cache.carregados.has(nome)) return;
  if(cache.ativos.has(nome)) return cache.ativos.get(nome);
  const carregador=carregadorDeDados(nome);
  if(typeof carregador!=='function') throw new Error(`Carregador de dados ${nome} não encontrado.`);
  const promessa=Promise.resolve(carregador())
    .then(()=>cache.carregados.add(nome))
    .finally(()=>cache.ativos.delete(nome));
  cache.ativos.set(nome,promessa);
  return promessa;
}

async function carregarDadosDaTela(tela){
  await Promise.all(nomesDeDadosDaTela(tela).map(carregarConjuntoDeDados));
}

async function abrir(tela){
  if(!podeAbrirTela(tela)) return;
  window.fecharNovoLancamento?.(true);
  await carregarModuloDaTela(tela);
  telaAtual=tela;
  Object.keys(AppModulos.telas).forEach(t=>{
    document.getElementById('tela-'+t)?.classList.toggle('oculto', t!==tela);
    document.getElementById('aba-'+t)?.classList.toggle('ativa', t===tela);
  });
  const grupo=AppModulos.grupoDaTela(tela);
  document.body.dataset.modulo=grupo ? grupo.id : '';
  document.body.dataset.tela=tela;
  document.getElementById('titulo-tela').textContent=AppModulos.telas[tela].nome;
  document.getElementById('btn-novo-lancamento').classList.toggle('oculto', !abasDoUsuario(usuario).includes('lancar') || tela==='lancar');
  // aba aberta dentro de outra (ex.: Despesas dentro de Finanças): a mãe fica marcada no menu e a trilha vira um "voltar"
  const pai=AppModulos.paiDaTela[tela];
  const trilha=document.getElementById('trilha-tela');
  if(pai && podeAbrirTela(pai)){
    document.getElementById('aba-'+pai)?.classList.add('ativa');
    trilha.innerHTML=`<button type="button" class="trilha-voltar" data-click="abrir('${pai}')">‹ ${esc(AppModulos.telas[pai].nome)}</button>`;
  }else{
    trilha.textContent=grupo ? grupo.nome : '';
  }
  ajustarSeletorUnidadeParaTela(tela);
  // em "Lançar" a data fica dentro do formulário, não na barra superior
  document.getElementById('sel-data').closest('.filtro').classList.toggle('oculto', tela==='lancar');
  document.getElementById('aviso-data-travada').classList.toggle('oculto', true);
  alternarMenu(false);
  window.scrollTo({top:0});
  if(AppModulos.rotaAtual()!==tela) history.pushState(null, '', '#/'+tela);
  const secao=document.getElementById('tela-'+tela);
  secao?.setAttribute('aria-busy','true');
  try{
    await carregarDadosDaTela(tela);
  }finally{
    secao?.removeAttribute('aria-busy');
  }
  if(!usuario) return;
  desenhar();
}

window.addEventListener('hashchange', ()=>{
  const rota=AppModulos.rotaAtual();
  if(!usuario || rota===telaAtual) return;
  if(podeAbrirTela(rota)) abrir(rota);
  else if(telaAtual) history.replaceState(null, '', '#/'+telaAtual);
});

/* =========== FILTROS =========== */
function unidadeAtual(){ return document.getElementById('sel-unidade').value; }
function dataAtual(){ return document.getElementById('sel-data').value || hoje(); }
const periodoPersonalizado = () => document.getElementById('sel-periodo').value==='custom';
function diasPeriodo(){
  return periodoPersonalizado() ? listaDatas().length : parseInt(document.getElementById('sel-periodo').value,10);
}

// Datas do período do painel, da mais antiga para a mais nova. No modo personalizado vale o
// intervalo "Data inicial"–"Data final" (invertido, se a pessoa digitar ao contrário).
function listaDatas(){
  if(periodoPersonalizado()){
    let de=document.getElementById('sel-periodo-de').value || dataAtual();
    let ate=document.getElementById('sel-periodo-ate').value || dataAtual();
    if(de>ate) [de,ate]=[ate,de];
    const out=[];
    // limite de ~2 anos, pra uma data digitada errada (ex.: ano 0202) não travar a tela
    for(let d=de; d<=ate && out.length<732; d=deslocarData(d,1)) out.push(d);
    return out;
  }
  const n=parseInt(document.getElementById('sel-periodo').value,10), fim=dataAtual(), out=[];
  const d=new Date(fim+'T12:00:00');
  for(let i=0;i<n;i++){ out.push(new Date(d).toISOString().slice(0,10)); d.setDate(d.getDate()-1); }
  return out.reverse();
}

// Mostra/esconde as datas do período personalizado. Ao entrar nele, as datas começam com o
// período que estava na tela (ex.: os últimos 7 dias), pra pessoa só ajustar.
function mudarPeriodoPainel(){
  const custom=periodoPersonalizado();
  const de=document.getElementById('sel-periodo-de'), ate=document.getElementById('sel-periodo-ate');
  if(custom && !de.value && !ate.value){
    const anterior=AppEstado.ui.ultimoPeriodoPainel || 7;
    ate.value=dataAtual();
    de.value=deslocarData(dataAtual(), -(anterior-1));
  }
  if(!custom) AppEstado.ui.ultimoPeriodoPainel=parseInt(document.getElementById('sel-periodo').value,10);
  document.getElementById('bloco-periodo-de').classList.toggle('oculto', !custom);
  document.getElementById('bloco-periodo-ate').classList.toggle('oculto', !custom);
  desenhar();
}

// Recorte do combo "Período do painel" para os dashboards das telas por unidade (consumo, vistoria,
// manutenção, vencidos, equipe): aceita data (YYYY-MM-DD) ou carimbo de hora e compara só o dia.
function noPeriodoDoPainel(valor){
  const datas=listaDatas();
  const dia=String(valor||'').slice(0,10);
  return datas.length>0 && dia>=datas[0] && dia<=datas[datas.length-1];
}
function rotuloPeriodoDoPainel(){
  const datas=listaDatas();
  if(!datas.length) return '';
  if(datas.length===1) return dataBr(datas[0]);
  return periodoPersonalizado() || datas.length!==parseInt(document.getElementById('sel-periodo').value,10)
    ? `${dataBr(datas[0])} a ${dataBr(datas[datas.length-1])}`
    : `últimos ${datas.length} dias`;
}

function filtrar({unidade,datas}){
  return AppEstado.dados.lancamentos.filter(l =>
    (!unidade || emUnidades(l.unidade,unidade)) && (!datas || datas.includes(l.data))
  );
}
const somar = arr => arr.reduce((s,l)=>s+l.valor,0);
// só conta como saída de dinheiro físico quando NÃO foi marcado como Pix/transferência
// (lançamentos antigos sem esse campo continuam contando como dinheiro, pra não mudar retroativamente)
const somarSaidasEmDinheiro = arr => arr.filter(l=>l.formaPagamentoSaida!=='pix').reduce((s,l)=>s+l.valor,0);

/* =========== DESENHO =========== */
function desenhar(){
  if(!usuario) return;
  atualizarSeletorDeUnidades();
  for(const nome of AppModulos.telas[telaAtual]?.desenhar||[]){
    if(nome==='desenharAlertas' && usuario.papel!=='admin') continue;
    window[nome]?.();
  }
}

// desenha um gráfico de linha simples em SVG: pontos reais (linha cheia) + projeção (linha tracejada)
