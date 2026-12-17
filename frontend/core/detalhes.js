/* Dialog de visualização: abre os dados completos de uma linha de tabela.
   Cada módulo registra, para o seu tipo de registro, uma função que devolve
   {tipo, titulo, destaque, tomDestaque, campos:[{r, v, tom}], foto, legenda}. A linha da tabela só precisa de
   class="linha-detalhe" e data-click="abrirDetalhe('tipo', id)"; botões e miniaturas dentro da linha continuam
   com a ação própria, porque a ação declarada mais perto do clique é a que vale. */
const DESCRITORES_DETALHE = {};
let detalheFoco = null;
let detalheSaida = null;
const UUID_DETALHE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function iniciaisDetalhe(nome){
  const p=String(nome||'?').trim().split(/\s+/).filter(Boolean);
  return ((p[0]||'?')[0]+(p.length>1?p[p.length-1][0]:'')).toUpperCase();
}
function tomDetalhe(nome){ // 0 a 4, nunca texto livre
  let h=0; for(const c of String(nome)) h=(h*31+c.charCodeAt(0))%5;
  return h;
}

function registrarDetalhe(tipo, descritor){
  DESCRITORES_DETALHE[tipo] = descritor;
}

function dataHoraBr(valor){
  if(!valor) return '—';
  const texto = String(valor);
  if(!/T\d\d:\d\d/.test(texto)) return dataBr(texto.slice(0,10));
  const d = new Date(texto);
  if(Number.isNaN(d.getTime())) return dataBr(texto.slice(0,10));
  const partes = Object.fromEntries(new Intl.DateTimeFormat('pt-BR',{
    timeZone:FUSO_HORARIO, day:'2-digit', month:'2-digit', year:'numeric', hour:'2-digit', minute:'2-digit', hourCycle:'h23'
  }).formatToParts(d).map(p=>[p.type,p.value]));
  return `${partes.day}/${partes.month}/${partes.year} às ${partes.hour}:${partes.minute}`;
}

function nomeTurno(t){ return t==='dia' ? 'Dia' : t==='noite' ? 'Noite' : '—'; }

function abrirDetalhe(tipo, id){
  const descritor = DESCRITORES_DETALHE[tipo];
  const dados = descritor ? descritor(id) : null;
  if(!dados){ avisar('Não foi possível abrir este registro. Atualize a tela e tente de novo.'); return; }

  document.getElementById('detalhe-tipo').textContent = dados.tipo || '';
  document.getElementById('detalhe-titulo').textContent = dados.titulo || 'Detalhes';

  const avatar = document.getElementById('detalhe-avatar');
  avatar.classList.toggle('oculto', !dados.avatar);
  if(dados.avatar){
    avatar.textContent = iniciaisDetalhe(dados.avatar);
    avatar.className = 'detalhe-avatar tom-' + tomDetalhe(dados.avatar);
  }

  const destaque = document.getElementById('detalhe-destaque');
  destaque.textContent = dados.destaque || '';
  destaque.className = 'detalhe-destaque num' + (dados.destaque ? '' : ' oculto') + (dados.tomDestaque ? ' '+dados.tomDestaque : '');

  const lista = document.getElementById('detalhe-campos');
  lista.textContent = '';
  for(const campo of (dados.campos||[])){
    const estruturado = Array.isArray(campo.chips) || Array.isArray(campo.itens);
    if(!estruturado && (campo.v===undefined || campo.v===null || campo.v==='' || UUID_DETALHE.test(String(campo.v)))) continue; // ids internos não dizem nada ao usuário
    const grupo = document.createElement('div');
    if(campo.largo || estruturado) grupo.className = 'largo';
    const rotulo = document.createElement('dt');
    rotulo.textContent = campo.r;
    if(campo.resumo){
      const resumo = document.createElement('span');
      resumo.className = 'detalhe-resumo';
      resumo.textContent = campo.resumo;
      rotulo.appendChild(resumo);
    }
    const valor = document.createElement('dd');
    if(Array.isArray(campo.chips)){
      // lista curta de nomes: etiquetas que quebram de linha, em vez de um texto separado por vírgulas
      valor.className = 'detalhe-lista detalhe-chips';
      if(campo.chips.length) campo.chips.forEach(t=>{ const c=document.createElement('span'); c.className='detalhe-chip'; c.textContent=t; valor.appendChild(c); });
      else { const c=document.createElement('span'); c.className='detalhe-vazio'; c.textContent=campo.vazio||'Nenhum'; valor.appendChild(c); }
    }else if(Array.isArray(campo.itens)){
      // tudo o que existe, com o que está liberado marcado e o resto apagado
      valor.className = 'detalhe-lista';
      const ul = document.createElement('ul');
      ul.className = 'detalhe-itens';
      campo.itens.forEach(i=>{
        const li=document.createElement('li');
        li.className='detalhe-item'+(i.on?' on':'');
        const marca=document.createElement('span');
        marca.className='detalhe-marca'; marca.setAttribute('aria-hidden','true');
        marca.textContent=i.on?'✓':'–';
        const texto=document.createElement('span');
        texto.textContent=i.t;
        const estado=document.createElement('span');
        estado.className='detalhe-sr'; estado.textContent=i.on?' (liberado)':' (não liberado)';
        li.append(marca,texto,estado);
        ul.appendChild(li);
      });
      valor.appendChild(ul);
    }else{
      valor.textContent = campo.v;
      if(campo.tom) valor.className = 'pilula ' + campo.tom;
    }
    grupo.append(rotulo, valor);
    lista.appendChild(grupo);
  }

  // ação principal opcional (ex.: "Editar usuário"); a ação é declarativa e passa pela mesma lista permitida
  const acao = document.getElementById('detalhe-acao');
  acao.classList.toggle('oculto', !dados.acao);
  if(dados.acao){
    acao.textContent = dados.acaoRotulo || 'Abrir';
    acao.setAttribute('data-click', dados.acao);
  }else{
    acao.removeAttribute('data-click');
  }

  const foto = document.getElementById('detalhe-foto');
  foto.textContent = '';
  foto.classList.toggle('oculto', !dados.foto);
  if(dados.foto && urlPermitida(dados.foto)){
    const rotulo = document.createElement('p');
    rotulo.className = 'detalhe-foto-rotulo';
    rotulo.textContent = dados.rotuloFoto || 'Foto anexada';
    const img = document.createElement('img');
    img.src = dados.foto;
    img.alt = dados.rotuloFoto || 'Foto anexada';
    img.addEventListener('click', ()=>abrirLightbox(dados.foto, dados.legenda || dados.titulo));
    foto.append(rotulo, img);
  }

  const modal = document.getElementById('modal-detalhe');
  clearTimeout(detalheSaida);
  modal.classList.remove('saindo');
  if(modal.classList.contains('oculto')){
    detalheFoco = document.activeElement;
    modal.classList.remove('oculto');
    document.addEventListener('keydown', teclaDetalhe, true);
  }
  modal.querySelector('.dialogo-detalhe').scrollTop = 0;
  document.getElementById('detalhe-fechar').focus({preventScroll:true});
}

function fecharDetalhe(){
  const modal = document.getElementById('modal-detalhe');
  if(modal.classList.contains('oculto') || modal.classList.contains('saindo')) return;
  // a saída é mais curta que a entrada: quem fecha já decidiu, não precisa esperar
  modal.classList.add('saindo');
  detalheSaida = setTimeout(()=>{ modal.classList.add('oculto'); modal.classList.remove('saindo'); }, 140);
  document.removeEventListener('keydown', teclaDetalhe, true);
  if(detalheFoco?.isConnected) detalheFoco.focus({preventScroll:true});
  detalheFoco = null;
}

function teclaDetalhe(e){
  if(document.getElementById('lightbox').classList.contains('aberto')) return; // Esc fecha só a foto
  if(e.key==='Escape'){ e.stopPropagation(); fecharDetalhe(); return; }
  if(e.key==='Tab'){
    const itens = [...document.querySelectorAll('#modal-detalhe button')].filter(el=>el.offsetParent!==null);
    if(!itens.length) return;
    const primeiro = itens[0], ultimo = itens[itens.length-1];
    if(e.shiftKey && document.activeElement===primeiro){ e.preventDefault(); ultimo.focus(); }
    else if(!e.shiftKey && document.activeElement===ultimo){ e.preventDefault(); primeiro.focus(); }
  }
}

// teclado: Enter ou espaço numa linha em foco abre o registro (botões dentro da linha seguem com a ação deles)
if(typeof document!=='undefined'){
  document.addEventListener('keydown', e=>{
    if((e.key!=='Enter' && e.key!==' ') || !e.target.classList?.contains('linha-detalhe')) return;
    e.preventDefault();
    e.target.click();
  });
}

/* ---------- Lançamento do caixa (Caixa e Finanças usam o mesmo) ---------- */
registrarDetalhe('lancamento', i=>{
  const l = AppEstado.dados.lancamentos[i];
  if(!l) return null;
  const entrada = l.tipo==='entrada';
  const campos = [
    {r:'Data do plantão', v:dataBr(l.data)},
    {r:'Turno', v:nomeTurno(l.turno)},
    {r:'Unidade', v:nomeUnidade(l.unidade)},
    {r:'Categoria', v:nomeCategoria(l.categoria)},
    {r:'Lançado por', v:l.por==='sistema' ? 'Sistema' : l.por},
    {r:'Descrição', v:l.obs || 'Sem descrição', largo:true}
  ];
  if(l.formaPagamentoSaida) campos.push({r:'Forma de pagamento', v:l.formaPagamentoSaida==='pix' ? 'Pix' : l.formaPagamentoSaida==='dinheiro' ? 'Dinheiro' : l.formaPagamentoSaida});
  if(l.rateio) campos.push({r:'Nota rateada', v:`Valor total da nota: ${fmt(l.rateio.valorTotal)}. Só a parte desta unidade entrou no caixa.`, largo:true});
  if(l.compraParcelada) campos.push({r:'Parcela', v:`${l.compraParcelada.parcelaAtual} de ${l.compraParcelada.totalParcelas}`});
  if(l.dataAlterada) campos.push({r:'Data alterada', v:`Registrado em ${dataBr(l.registradoEm)} para o dia ${dataBr(l.data)}`, largo:true});
  if(l.criadoEm) campos.push({r:'Registrado em', v:dataHoraBr(l.criadoEm)});
  if(l.editadoPor) campos.push({r:'Valor editado por', v:`${l.editadoPor}${l.editadoEm?' · '+dataHoraBr(l.editadoEm):''}`, largo:true});
  return {
    tipo: entrada ? 'Entrada' : 'Saída',
    titulo: nomeCategoria(l.categoria),
    destaque: (entrada ? '' : '−') + fmt(l.valor),
    tomDestaque: entrada ? 'verde' : 'vermelho',
    campos, foto:l.foto, rotuloFoto:'Comprovante',
    legenda:`${nomeCategoria(l.categoria)} · ${dataBr(l.data)} · ${fmt(l.valor)}`
  };
});

if(typeof module!=='undefined') module.exports={dataHoraBr};
