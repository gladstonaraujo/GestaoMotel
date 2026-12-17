/* =========== COMPONENTES DAS TELAS (abas, sub-abas e filtro por clique) ===========
 * Usados por Vistoria, Manutenção, Consumo do plantão, Produtos vencidos e Funcionários. Convenção de ids: tl-<tela>-abas,
 * tl-<tela>-aba-<aba>, tl-<tela>-painel-<aba>, tl-<tela>-seg, tl-<tela>-sub-<sub>,
 * tl-<tela>-filtro e tl-<tela>-mais. Motion (referência: Emil Kowalski): o indicador desliza por
 * transform, a troca de aba é um fade curto, as barras crescem uma vez; tudo respeita reduced-motion. */
function estadoTela(tela){
  const ui=AppEstado.ui;
  const todas=ui.telas || (ui.telas={});
  return todas[tela] || (todas[tela]={ aba:null, sub:null, filtro:null, limite:12 });
}

function abasDisponiveisTela(tela){
  return [...document.querySelectorAll(`#tl-${tela}-abas .tl-aba:not(.oculto)`)].map(b=>b.dataset.aba);
}

// a primeira posição do indicador não anima (ele não deve "voar" desde o zero)
function posicionarIndicadorTela(tela){
  const barra=document.getElementById(`tl-${tela}-abas`);
  const ind=barra && barra.querySelector('.tl-ind');
  const ativa=barra && barra.querySelector('.tl-aba[aria-selected="true"]');
  if(!ind || !ativa || !ativa.offsetWidth) return;
  ind.style.setProperty('--x',ativa.offsetLeft+'px');
  ind.style.setProperty('--w',ativa.offsetWidth+'px');
  requestAnimationFrame(()=>ind.classList.add('pronto'));
}

function mudarAbaTela(tela, aba){
  const disponiveis=abasDisponiveisTela(tela);
  if(!disponiveis.includes(aba)) aba=disponiveis[0];
  const estado=estadoTela(tela);
  estado.aba=aba;
  document.querySelectorAll(`#tl-${tela}-abas .tl-aba`).forEach(botao=>{
    const ativa=botao.dataset.aba===aba;
    botao.setAttribute('aria-selected',ativa);
    botao.tabIndex=ativa?0:-1;
    document.getElementById(`tl-${tela}-painel-${botao.dataset.aba}`)?.classList.toggle('oculto',!ativa);
  });
  posicionarIndicadorTela(tela);
  if(!estado.observador && typeof ResizeObserver!=='undefined'){
    estado.observador=new ResizeObserver(()=>posicionarIndicadorTela(tela));
    estado.observador.observe(document.getElementById(`tl-${tela}-abas`));
  }
}

function mudarSubTela(tela, sub){
  const botoes=[...document.querySelectorAll(`#tl-${tela}-seg .tl-seg-btn`)];
  if(!botoes.length) return;
  if(!botoes.some(b=>b.dataset.sub===sub)) sub=botoes[0].dataset.sub;
  estadoTela(tela).sub=sub;
  botoes.forEach(botao=>{
    const ativa=botao.dataset.sub===sub;
    botao.setAttribute('aria-selected',ativa);
    document.getElementById(`tl-${tela}-sub-${botao.dataset.sub}`)?.classList.toggle('oculto',!ativa);
  });
}

// cada tela registra como redesenha a sua lista e qual aba a mostra
const LISTAS_DAS_TELAS={};
function registrarListaDaTela(tela, aba, desenhar){ LISTAS_DAS_TELAS[tela]={aba, desenhar}; }

// clicar numa barra/alerta da análise filtra a lista da tela e leva até ela
function filtrarTela(tela, tipo, valor){
  const estado=estadoTela(tela);
  estado.filtro={tipo, valor};
  estado.limite=12;
  LISTAS_DAS_TELAS[tela].desenhar();
  mudarAbaTela(tela, LISTAS_DAS_TELAS[tela].aba);
}
function limparFiltroTela(tela){
  const estado=estadoTela(tela);
  estado.filtro=null;
  estado.limite=12;
  LISTAS_DAS_TELAS[tela].desenhar();
}
function mostrarMaisTela(tela){
  estadoTela(tela).limite+=12;
  LISTAS_DAS_TELAS[tela].desenhar();
}

// chip "filtro ativo ×" e botão "Mostrar mais" de uma lista
function desenharControlesDaLista(tela, rotuloFiltro, total){
  const filtro=document.getElementById(`tl-${tela}-filtro`);
  if(filtro){
    filtro.classList.toggle('oculto', !rotuloFiltro);
    filtro.innerHTML = rotuloFiltro
      ? `<span class="tl-chip">${esc(rotuloFiltro)}<button type="button" aria-label="Remover filtro" data-click="limparFiltroTela('${escArg(tela)}')">×</button></span>` : '';
  }
  const mais=document.getElementById(`tl-${tela}-mais`);
  if(mais) mais.classList.toggle('oculto', total<=estadoTela(tela).limite);
}

// faixa de números (substitui os cartões de KPI)
function statTelaHTML(valor, rotulo, classe=''){
  return `<div class="tl-stat ${classe}"><strong class="num">${valor}</strong><span>${rotulo}</span></div>`;
}

// barras clicáveis: o clique filtra a lista da tela
function barraFiltroHTML(tela, tipo, chave, nome, valor, maior, i, classe=''){
  return `<button type="button" class="tl-barra ${classe}" style="--p:${Math.max(4,Math.round(valor/maior*100))}%;--i:${i}" title="Ver só os registros deste item"
      data-click="filtrarTela('${escArg(tela)}','${escArg(tipo)}','${escArg(String(chave))}')">
    <span class="tl-barra-nome">${esc(nome)}</span>
    <span class="tl-barra-n num">${valor}</span>
    <span class="tl-barra-trilho"><span class="tl-barra-preenche"></span></span>
  </button>`;
}
function rankingFiltroHTML(tela, linhas, tipo, vazio, classe=''){
  if(!linhas.length) return `<div class="vazio">${vazio}</div>`;
  const maior=linhas[0].valor;
  return linhas.map((l,i)=>barraFiltroHTML(tela, tipo, l.chave, l.nome, l.valor, maior, i, classe)).join('');
}

// setas, Home e End navegam entre as abas (padrão WAI-ARIA); só quem tem foco numa aba é afetado
if(!window.__abasTelasPreparadas){
  window.__abasTelasPreparadas=true;
  document.addEventListener('keydown',e=>{
    const barra=e.target.closest?.('.tl-abas');
    if(!barra || !e.target.classList.contains('tl-aba')) return;
    const tela=barra.id.replace(/^tl-/,'').replace(/-abas$/,'');
    const abas=abasDisponiveisTela(tela), i=abas.indexOf(estadoTela(tela).aba);
    const destino={ArrowRight:(i+1)%abas.length,ArrowLeft:(i+abas.length-1)%abas.length,Home:0,End:abas.length-1}[e.key];
    if(destino===undefined || i<0) return;
    e.preventDefault();
    mudarAbaTela(tela, abas[destino]);
    document.getElementById(`tl-${tela}-aba-${abas[destino]}`)?.focus();
  });
}

// registros feitos na madrugada (calendário já virou, o plantão ainda não) também contam no período corrente
function noPeriodoOuMadrugada(valor){
  if(noPeriodoDoPainel(valor)) return true;
  if(periodoPersonalizado()) return false;
  const dia=String(valor||'').slice(0,10);
  return dia>dataAtual() && dia<=hoje();
}

/* Combo de produtos com busca (substitui o datalist nativo, que abre uma lista escura e solta no navegador).
 * campoPreco: 'precoVenda' (consumo) ou 'precoCusto' (produtos vencidos), mostrado ao lado da categoria. */
function prepararComboProdutos(inputId, campoPreco){
  const input=document.getElementById(inputId);
  if(!input) return;
  input.dataset.campoPreco=campoPreco;
  if(input.dataset.combo) return;
  input.dataset.combo='1';
  input.setAttribute('role','combobox');
  input.setAttribute('aria-autocomplete','list');
  input.setAttribute('aria-expanded','false');
  const lista=document.createElement('ul');
  lista.className='combo-lista oculto';
  lista.id=inputId+'-opcoes';
  lista.setAttribute('role','listbox');
  input.setAttribute('aria-controls',lista.id);
  input.parentElement.appendChild(lista);
  let itens=[], ativo=-1;

  const fechar=()=>{ lista.classList.add('oculto'); input.setAttribute('aria-expanded','false'); ativo=-1; };
  const marcar=i=>{
    ativo=i;
    [...lista.children].forEach((li,k)=>li.classList.toggle('ativo',k===i));
    lista.children[i]?.scrollIntoView({block:'nearest'});
  };
  const escolher=p=>{
    input.value=p.nome;
    fechar();
    input.dispatchEvent(new Event('input',{bubbles:true}));
  };
  const abrir=()=>{
    const semAc=t=>String(t||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
    const termo=semAc(input.value).trim();
    itens=(AppEstado.dados.produtos||[]).filter(p=>p.ativo && (!termo || semAc(p.nome+' '+(p.categoria||'')).includes(termo))).slice(0,40);
    lista.replaceChildren();
    if(!itens.length){ fechar(); return; }
    const campo=input.dataset.campoPreco;
    itens.forEach(p=>{
      const li=document.createElement('li');
      li.setAttribute('role','option');
      const nome=document.createElement('strong'); nome.textContent=p.nome;
      const apoio=document.createElement('small');
      apoio.textContent=(p.categoria||'Geral')+(p[campo]>0?' · '+fmt(p[campo]):'');
      li.append(nome,apoio);
      li.addEventListener('pointerdown',e=>{ e.preventDefault(); escolher(p); });
      lista.appendChild(li);
    });
    lista.classList.remove('oculto');
    input.setAttribute('aria-expanded','true');
    ativo=-1;
  };
  input.addEventListener('focus',abrir);
  input.addEventListener('input',abrir);
  input.addEventListener('blur',fechar);
  input.addEventListener('keydown',e=>{
    const aberta=!lista.classList.contains('oculto');
    if(e.key==='ArrowDown' || e.key==='ArrowUp'){
      if(!aberta) abrir();
      if(!itens.length) return;
      e.preventDefault();
      marcar(e.key==='ArrowDown' ? (ativo+1)%itens.length : (ativo-1+itens.length)%itens.length);
    }else if(e.key==='Enter' && aberta && ativo>=0){
      e.preventDefault(); escolher(itens[ativo]);
    }else if(e.key==='Escape' && aberta){
      e.stopPropagation(); fechar();
    }
  });
}
