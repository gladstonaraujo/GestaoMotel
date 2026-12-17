/* Gaveta lateral: leva um formulário que já existe em outra tela para dentro de um painel, a partir
   de qualquer lugar do sistema. Não há formulário duplicado: o elemento é movido para a gaveta
   enquanto ela está aberta e devolvido ao lugar de origem quando fecha, então regras de data,
   permissão, foto e validação continuam sendo as das funções de salvar de cada módulo. */
const GAVETA_MS = 280;
let gavetaAberta = false;
let gavetaAbrindo = false;
let gavetaConteudo = null;   // {elemento, pai, proximo}: de onde o formulário veio
let gavetaFoco = null;

function usuarioEhGestor(){
  return !!usuario && (usuario.papel==='admin' || usuario.papel==='gerente');
}

function podeAbrirNovoLancamento(){
  return !!usuario && abasDoUsuario(usuario).includes('lancar');
}

function abrirGaveta({titulo, contexto, elemento, focoId, aoAbrir}){
  if(gavetaAberta || !elemento) return false;
  devolverConteudoDaGaveta(); // se o anterior ainda estava saindo
  gavetaConteudo = {elemento, pai:elemento.parentNode, proximo:elemento.nextSibling};
  document.getElementById('gaveta-lancamento-corpo').appendChild(elemento);

  gavetaFoco = document.activeElement;
  gavetaAberta = true;
  document.getElementById('gaveta-titulo').textContent = titulo;
  document.getElementById('gaveta-contexto').textContent = contexto || '';
  document.getElementById('gaveta-lancamento-corpo').scrollTop = 0;
  aoAbrir?.();

  const gaveta = document.getElementById('gaveta-lancamento');
  gaveta.setAttribute('aria-hidden','false');
  document.body.classList.add('gaveta-aberta');
  // dois quadros: o painel precisa existir fora da tela antes de a transição começar
  requestAnimationFrame(()=>requestAnimationFrame(()=>gaveta.classList.add('aberta')));
  document.addEventListener('keydown', teclaGaveta);
  setTimeout(()=>{
    if(!gavetaAberta) return;
    const alvo = (focoId && window.matchMedia('(pointer:fine)').matches && document.getElementById(focoId)) || document.querySelector('.gaveta-painel');
    alvo?.focus({preventScroll:true});
  }, GAVETA_MS);
  return true;
}

function devolverConteudoDaGaveta(){
  if(gavetaAberta || !gavetaConteudo) return;
  const {elemento, pai, proximo} = gavetaConteudo;
  if(pai.isConnected) pai.insertBefore(elemento, proximo && proximo.parentNode===pai ? proximo : null);
  gavetaConteudo = null;
}

async function abrirNovoLancamento(opcoes){
  if(gavetaAberta || gavetaAbrindo || !podeAbrirNovoLancamento()) return;
  if(typeof telaAceitaVariasUnidades==='function' && telaAceitaVariasUnidades() && unidadesMulti().length>1){
    avisar('Escolha uma única unidade na barra superior para lançar.');
    return;
  }
  gavetaAbrindo = true;
  try{
    await carregarModuloDaTela('lancar');
    await carregarDadosDaTela('lancar');
  }finally{
    gavetaAbrindo = false;
  }
  if(!usuario) return;
  const extras = opcoes && typeof opcoes==='object' ? opcoes : {};
  const unidade = nomeUnidade(unidadeAtual());
  abrirGaveta({
    titulo: extras.titulo || 'Novo lançamento',
    contexto: extras.contexto || (usuarioEhGestor() ? `${unidade} · escolha a data no formulário` : `${unidade} · plantão de ${dataBr(dataDoPlantao())}`),
    elemento: document.querySelector('.form-lanc-caixa'),
    focoId: 'f-valor',
    aoAbrir: ()=>{
      desenharLancar();
      document.getElementById('msg-lanc').textContent = '';
      extras.aoAbrir?.();
    }
  });
}

function fecharNovoLancamento(imediato){
  if(!gavetaAberta) return;
  gavetaAberta = false;
  const gaveta = document.getElementById('gaveta-lancamento');
  gaveta.classList.remove('aberta');
  gaveta.setAttribute('aria-hidden','true');
  document.body.classList.remove('gaveta-aberta');
  document.removeEventListener('keydown', teclaGaveta);
  if(imediato===true) devolverConteudoDaGaveta();
  else{
    setTimeout(devolverConteudoDaGaveta, GAVETA_MS);
    // o que foi salvo na gaveta pode não ter atualizado a tela de trás (cada formulário redesenha à sua maneira)
    if(usuario) desenhar();
  }
  if(gavetaFoco?.isConnected) gavetaFoco.focus({preventScroll:true});
  gavetaFoco = null;
}

function teclaGaveta(e){
  if(e.key==='Escape') fecharNovoLancamento();
  // mantém o foco dentro da gaveta enquanto ela está aberta
  if(e.key==='Tab'){
    const itens = [...document.querySelectorAll('.gaveta-painel button:not([disabled]), .gaveta-painel input:not([disabled]):not([type=file]), .gaveta-painel select:not([disabled]), .gaveta-painel textarea:not([disabled])')]
      .filter(el=>el.offsetParent!==null);
    if(!itens.length) return;
    const primeiro = itens[0], ultimo = itens[itens.length-1];
    if(e.shiftKey && document.activeElement===primeiro){ e.preventDefault(); ultimo.focus(); }
    else if(!e.shiftKey && document.activeElement===ultimo){ e.preventDefault(); primeiro.focus(); }
  }
}
