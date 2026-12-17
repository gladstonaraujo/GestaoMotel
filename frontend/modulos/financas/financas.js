/* Finanças — visão consolidada. Só lê dados já carregados pelo núcleo (api.js). */

const FIN_JANELA_SEMANA = 7;

// O servidor grava o pagamento de despesa com a data do calendário, mas o período da tela segue o
// plantão (de madrugada, o plantão em andamento ainda é o do dia anterior). Se o período termina
// no plantão em andamento, o pagamento feito agora também conta — senão o Resultado não reagiria.
function despesasPagasNoPeriodo(unidade, datas){
  const inicio = datas[0];
  let fim = datas[datas.length-1];
  if(fim===dataDoPlantao() && hoje()>fim) fim = hoje();
  return AppEstado.dados.contasFixas.filter(c => {
    if(!emUnidades(c.unidade,unidade) || c.status!=='pago' || !c.dataPagamento) return false;
    const pago = String(c.dataPagamento).slice(0,10);
    return pago>=inicio && pago<=fim;
  });
}

function resumoFinanceiroDoPeriodo(unidade, datas){
  const caixa = indicadoresDoPeriodo(unidade, datas);
  const despesas = somar(despesasPagasNoPeriodo(unidade, datas));
  return {
    entradas: caixa.entradas, saidas: caixa.saidas, caixa: caixa.saldo,
    despesas, resultado: caixa.saldo - despesas
  };
}

// Tudo que ainda falta pagar na unidade, de qualquer origem, em uma lista só.
function itensAPagar(unidade){
  const d = AppEstado.dados;
  const boletos = d.boletos.filter(b => emUnidades(b.unidade,unidade) && b.status==='pendente').map(b => ({
    chave:'b'+b.id, id:b.id, tipo:'boleto', origem:'Boleto/Pix', descricao:b.descricao, valor:b.valor, vencimento:b.vencimento, destino:'boletos', unidade:b.unidade, codigo:b.pixCopiaCola||b.codigoBarras||'', rotuloCodigo:b.pixCopiaCola?'Código Pix':'Código de barras'
  }));
  const contas = d.contasFixas.filter(c => emUnidades(c.unidade,unidade) && c.status==='pendente').map(c => ({
    chave:'c'+c.id, id:c.id, tipo:'despesa', origem:nomeTipoConta(c.tipo), descricao:c.descricao, valor:c.valor, vencimento:c.vencimento, destino:'impostos', unidade:c.unidade, codigo:'', rotuloCodigo:''
  }));
  return [...boletos, ...contas].sort((a,b) => a.vencimento<b.vencimento ? -1 : a.vencimento>b.vencimento ? 1 : 0);
}

function faixasDeVencimento(itens){
  const hojeStr = hoje(), limite = deslocarData(hojeStr, FIN_JANELA_SEMANA);
  const faixas = [
    {id:'vencido', nome:'Vencido', itens:[]},
    {id:'semana', nome:'Próximos 7 dias', itens:[]},
    {id:'depois', nome:'Depois', itens:[]}
  ];
  for(const item of itens){
    (item.vencimento<hojeStr ? faixas[0] : item.vencimento<=limite ? faixas[1] : faixas[2]).itens.push(item);
  }
  return faixas;
}

function diasParaVencer(vencimento){
  const dias = Math.round((new Date(vencimento+'T12:00:00') - new Date(hoje()+'T12:00:00')) / 86400000);
  if(dias<0) return `há ${-dias} ${dias===-1?'dia':'dias'}`;
  if(dias===0) return 'hoje';
  if(dias===1) return 'amanhã';
  return `em ${dias} dias`;
}

function linhaRazaoFinanceira(rotulo, valor, {sinal='', forte=false, classe=''}={}){
  return `<div class="fin-razao-linha${forte?' forte':''}">
    <dt>${sinal?`<span class="fin-sinal" aria-hidden="true">${sinal}</span>`:''}${rotulo}</dt>
    <dd class="num ${classe}">${fmt(valor)}</dd>
  </div>`;
}

// O número grande encolhe até caber na largura da coluna (valores de sete dígitos não quebram linha).
function ajustarNumeraisFinancas(){
  document.querySelectorAll('#tela-financas .fin-numeral').forEach(el=>{
    if(!el.clientWidth) return;
    el.style.fontSize='';
    let tamanho=parseFloat(getComputedStyle(el).fontSize);
    while(el.scrollWidth>el.clientWidth+1 && tamanho>18){
      tamanho-=2;
      el.style.fontSize=tamanho+'px';
    }
  });
}
window.addEventListener('resize',()=>ajustarNumeraisFinancas());

function desenharFinancas(){
  aplicarAbaFinancas();
  desenharAtalhosFinancas();
  const podeAdicionar=usuarioEhGestor();
  document.querySelectorAll('#tela-financas .btn-nova-conta').forEach(b=>b.classList.toggle('oculto',!podeAdicionar));
  const unidade = unidadesMulti();
  const datas = listaDatas();
  const atual = resumoFinanceiroDoPeriodo(unidade, datas);
  const anterior = resumoFinanceiroDoPeriodo(unidade, datas.map(d => deslocarData(d, -datas.length)));

  const periodo = datas.length>1 ? `${dataBr(datas[0])} a ${dataBr(datas[datas.length-1])}` : dataBr(datas[0]);
  document.getElementById('fin-contexto').textContent = `${rotuloUnidades(unidade)} · ${periodo}`;

  const resultado = document.getElementById('fin-resultado');
  resultado.textContent = fmt(atual.resultado);
  resultado.classList.toggle('negativo', atual.resultado<0);
  document.getElementById('fin-variacao').innerHTML =
    variacaoKpi(atual.resultado, anterior.resultado, true) + (anterior.resultado!==0 ? '<span class="fin-apoio">contra o período anterior</span>' : '');

  document.getElementById('fin-razao').innerHTML =
    linhaRazaoFinanceira('Entradas', atual.entradas, {classe:'verde'}) +
    linhaRazaoFinanceira('Saídas do caixa', atual.saidas, {sinal:'−', classe:'vermelho'}) +
    linhaRazaoFinanceira('Caixa', atual.caixa, {forte:true, classe:atual.caixa<0?'vermelho':''}) +
    linhaRazaoFinanceira('Despesas pagas fora do caixa', atual.despesas, {sinal:'−', classe:'vermelho'}) +
    linhaRazaoFinanceira('Resultado', atual.resultado, {forte:true, classe:atual.resultado<0?'vermelho':''});

  desenharAPagarFinancas(unidade);
  desenharSaidasFinancas(unidade, datas);
  desenharAPagarCompleto();
  desenharEvolucaoFinancas();
  desenharMovimentosFinancas();
  desenharComprasFinancas();
  desenharFechamentoDeTurno();
  ajustarNumeraisFinancas();
}

function desenharAPagarFinancas(unidade){
  const itens = itensAPagar(unidade);
  const faixas = faixasDeVencimento(itens);
  document.getElementById('fin-pagar-total').textContent =
    itens.length ? `${itens.length} ${itens.length===1?'conta':'contas'} · ${fmt(somar(itens))}` : '';

  document.getElementById('fin-faixas').innerHTML = faixas.map(f => `
    <div class="fin-faixa ${f.id}${f.itens.length?'':' vazia'}">
      <span class="fin-faixa-nome">${f.nome}</span>
      <strong class="num">${fmt(somar(f.itens))}</strong>
      <small>${f.itens.length} ${f.itens.length===1?'conta':'contas'}</small>
    </div>`).join('');

  const proximos = itens.slice(0, 6);
  document.getElementById('fin-agenda').innerHTML = proximos.length
    ? proximos.map(linhaDaAgenda).join('')
    : '<li class="fin-vazio">Nada a pagar. Boletos e despesas pendentes aparecem aqui.</li>';

  // boletos da central que o diretor ainda não distribuiu para as unidades
  const central = usuario.papel==='admin' ? AppEstado.dados.boletosAdmin.filter(b => b.status!=='lancado_completo') : [];
  const aviso = document.getElementById('fin-central');
  aviso.classList.toggle('oculto', !central.length);
  if(central.length){
    aviso.innerHTML = `<button class="fin-link" data-click="abrir('boletos-admin')">${central.length} ${central.length===1?'boleto da central':'boletos da central'} ainda sem lançar em todas as unidades · ${fmt(somar(central))}</button>`;
  }
}

function desenharSaidasFinancas(unidade, datas){
  const saidas = filtrar({unidade, datas}).filter(l => l.tipo==='saida');
  const total = somar(saidas);
  const porCategoria = SAIDAS
    .map(c => ({nome:c.nome, valor:somar(saidas.filter(l => l.categoria===c.id))}))
    .filter(c => c.valor>0)
    .sort((a,b) => b.valor-a.valor)
    .slice(0, 6);
  document.getElementById('fin-saidas-total').textContent = total>0 ? fmt(total) : '';
  document.getElementById('fin-saidas').innerHTML = barras(porCategoria, porCategoria[0]?.valor || 0, 's');
}

/* ---------- Fluxo único de pagamento ---------- */
let pagamentoEmAndamento=null;

function pagamentoPodeConfirmar(){
  return usuario.papel==='admin' || usuario.papel==='gerente';
}

function abrirPagamento(chave){
  const item=itensAPagar(unidadesMulti()).find(i=>i.chave===chave);
  if(!item) return;
  pagamentoEmAndamento=item;
  const atrasado=item.vencimento<hoje();
  document.getElementById('pag-origem').textContent=item.origem;
  document.getElementById('pag-titulo').textContent=item.descricao;
  document.getElementById('pag-valor').textContent=fmt(item.valor);
  document.getElementById('pag-fatos').innerHTML=
    `<div><dt>Vencimento</dt><dd class="${atrasado?'atrasado':''}">${dataBr(item.vencimento)} · ${diasParaVencer(item.vencimento)}</dd></div>
     <div><dt>Unidade</dt><dd>${esc(nomeUnidade(item.unidade))}</dd></div>`;
  const ehBoleto=item.tipo==='boleto';
  document.getElementById('pag-forma-bloco').classList.toggle('oculto', !ehBoleto||!pagamentoPodeConfirmar());
  document.getElementById('pag-forma').value='pix';
  document.getElementById('pag-efeito').textContent=ehBoleto
    ? 'Ao confirmar, a saída entra no caixa do plantão em andamento.'
    : 'Despesa não entra no caixa do dia: o pagamento passa a contar no Resultado do período.';
  document.getElementById('pag-copiar').classList.toggle('oculto', !item.codigo);
  document.getElementById('pag-confirmar').classList.toggle('oculto', !pagamentoPodeConfirmar());
  document.getElementById('pag-confirmar').disabled=false;
  document.getElementById('pag-erro').textContent='';
  const modal=document.getElementById('modal-pagar');
  modal.classList.remove('saindo','oculto');
  document.addEventListener('keydown',teclaPagamento);
  setTimeout(()=>document.getElementById(pagamentoPodeConfirmar()?'pag-confirmar':'pag-copiar')?.focus(),50);
}

function fecharPagamento(){
  const modal=document.getElementById('modal-pagar');
  if(!modal || modal.classList.contains('oculto')) return;
  document.removeEventListener('keydown',teclaPagamento);
  modal.classList.add('saindo');
  setTimeout(()=>{ modal.classList.add('oculto'); pagamentoEmAndamento=null; },150);
}

function teclaPagamento(e){ if(e.key==='Escape') fecharPagamento(); }

function irParaOrigemPagamento(){
  const destino=pagamentoEmAndamento?.destino;
  fecharPagamento();
  if(destino) abrir(destino);
}

async function copiarCodigoPagamento(){
  const item=pagamentoEmAndamento;
  if(!item?.codigo) return;
  const botao=document.getElementById('pag-copiar');
  try{
    await navigator.clipboard.writeText(item.codigo);
    botao.textContent=item.rotuloCodigo+' copiado';
  }catch(e){
    await pedirValor('Copie manualmente:', item.codigo);
  }
  setTimeout(()=>{ botao.textContent='Copiar código'; },2000);
}

async function confirmarPagamento(){
  const item=pagamentoEmAndamento;
  if(!item || !pagamentoPodeConfirmar()) return;
  const botao=document.getElementById('pag-confirmar');
  const erro=document.getElementById('pag-erro');
  botao.disabled=true;
  erro.textContent='';
  try{
    if(item.tipo==='boleto'){
      await api('/boletos/'+item.id+'/marcar-pago',{method:'POST',body:JSON.stringify({forma_pagamento:document.getElementById('pag-forma').value})});
      await Promise.all([recarregarBoletos(),recarregarLancamentos()]);
    }else{
      await api('/contas-fixas/'+item.id+'/marcar-pago',{method:'POST',body:JSON.stringify({})});
      await recarregarContasFixas();
    }
  }catch(e){
    erro.textContent=e.message;
    botao.disabled=false;
    return;
  }
  fecharPagamento();
  desenharFinancas();
  const aviso=document.getElementById('fin-aviso');
  aviso.textContent=`Pago: ${item.descricao} · ${fmt(item.valor)}`;
  setTimeout(()=>{ if(aviso.textContent.startsWith('Pago:')) aviso.textContent=''; },6000);
}

/* ---------- Evolução: dia a dia, mês a mês ---------- */
const diasNoMesFin = mes => { const [a,m]=mes.split('-').map(Number); return new Date(a,m,0).getDate(); };
function deslocarMesFin(mes,n){
  const [a,m]=mes.split('-').map(Number), d=new Date(a,m-1+n,1);
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`;
}
function nomeDoMesFin(mes){
  const [a,m]=mes.split('-').map(Number);
  return new Date(a,m-1,1).toLocaleDateString('pt-BR',{month:'long',year:'numeric'});
}

// Um registro por dia do mês, de 1 até `ate`: entradas, saídas do caixa, despesas pagas fora do
// caixa (pela data do pagamento), resultado do dia e resultado acumulado.
function serieDiariaDoMes(unidade, mes, ate, inicial=0){
  const ent={}, sai={}, fora={};
  const somarEm=(mapa,dia,valor)=>{ mapa[dia]=(mapa[dia]||0)+valor; };
  for(const l of AppEstado.dados.lancamentos){
    if(!l.data.startsWith(mes) || !emUnidades(l.unidade,unidade)) continue;
    somarEm(l.tipo==='entrada' ? ent : sai, l.data, l.valor);
  }
  for(const c of AppEstado.dados.contasFixas){
    if(c.status!=='pago' || !c.dataPagamento || !emUnidades(c.unidade,unidade)) continue;
    const dia=String(c.dataPagamento).slice(0,10);
    if(dia.startsWith(mes)) somarEm(fora,dia,c.valor);
  }
  let acum=inicial;
  return Array.from({length:ate},(_,i)=>{
    const dia=`${mes}-${String(i+1).padStart(2,'0')}`;
    const e=ent[dia]||0, s=sai[dia]||0, f=fora[dia]||0;
    const resultado=e-s-f;
    acum+=resultado;
    return {n:i+1, dia, e, s, f, resultado, acum, movimento:(e||s||f)!==0};
  });
}

// Resultado de tudo que veio antes do mês (entradas − saídas − despesas fora do caixa).
function saldoAnteriorAoMes(unidade, mes){
  const limite=mes+'-01';
  let saldo=0;
  for(const l of AppEstado.dados.lancamentos){
    if(l.data>=limite || !emUnidades(l.unidade,unidade)) continue;
    saldo+=l.tipo==='entrada' ? l.valor : -l.valor;
  }
  for(const c of AppEstado.dados.contasFixas){
    if(c.status!=='pago' || !c.dataPagamento || !emUnidades(c.unidade,unidade)) continue;
    if(String(c.dataPagamento).slice(0,10)<limite) saldo-=c.valor;
  }
  return saldo;
}

function diasVisiveisDoMes(mes){
  const mesHoje=hoje().slice(0,7);
  if(mes<mesHoje) return diasNoMesFin(mes);
  return mes===mesHoje ? parseInt(hoje().slice(8,10),10) : 0;
}

function eixoY(min,max,altura,mT,mB){
  const area=altura-mT-mB;
  return v => mT + area - ((v-min)/((max-min)||1))*area;
}

function graficoAcumuladoEvolucao(atual, anterior, diasNoMes, incluirZero=true){
  const W=760, H=250, mE=70, mD=26, mT=30, mB=30;
  const valores=[...(incluirZero?[0]:[]), ...atual.map(d=>d.acum), ...anterior.map(d=>d.acum)];
  const min=Math.min(...valores), max=Math.max(...valores);
  const y=eixoY(min,max,H,mT,mB);
  const base=H-mB;
  const x=n => mE + ((n-1)/((diasNoMes-1)||1))*(W-mE-mD);
  const pts=lista => lista.map(d=>`${x(d.n).toFixed(1)},${y(d.acum).toFixed(1)}`);
  const marcas=[1,8,15,22,diasNoMes].filter((n,i,a)=>a.indexOf(n)===i && n<=diasNoMes);
  const eixoValores=[...new Set([max,...(incluirZero?[0]:[]),min])];
  const ultimo=atual[atual.length-1];
  const fds=dia=>[0,6].includes(new Date(dia+'T12:00:00').getDay());
  const area=atual.length>1
    ? `M${x(atual[0].n).toFixed(1)},${base} L${pts(atual).join(' L')} L${x(ultimo.n).toFixed(1)},${base} Z` : '';
  const larguraDia=(W-mE-mD)/((diasNoMes-1)||1);
  const rotuloX=Math.min(W-mD-4,Math.max(mE+30,x(ultimo.n)));
  return `<svg viewBox="0 0 ${W} ${H}" class="fin-ev-svg fin-ev-acum-svg" role="img" aria-label="Resultado acumulado dia a dia">
    <defs>
      <linearGradient id="fin-ev-grad-area" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--acento)" stop-opacity=".28"/><stop offset="1" stop-color="var(--acento)" stop-opacity="0"/></linearGradient>
    </defs>
    ${atual.filter(d=>fds(d.dia)).map(d=>`<rect x="${(x(d.n)-larguraDia/2).toFixed(1)}" y="${mT-10}" width="${larguraDia.toFixed(1)}" height="${base-mT+10}" class="fin-ev-fds-faixa"/>`).join('')}
    ${eixoValores.map(v=>`<line x1="${mE}" y1="${y(v).toFixed(1)}" x2="${W-mD}" y2="${y(v).toFixed(1)}" class="${v===0?'fin-ev-zero-linha':'fin-ev-grade'}"/>
    <text x="${mE-8}" y="${(y(v)+4).toFixed(1)}" text-anchor="end" class="fin-ev-texto">${fmt(v)}</text>`).join('')}
    ${marcas.map(n=>`<text x="${x(n).toFixed(1)}" y="${H-9}" text-anchor="middle" class="fin-ev-texto">${n}</text>`).join('')}
    ${anterior.length>1 ? `<polyline points="${pts(anterior).join(' ')}" class="fin-ev-linha anterior"/>` : ''}
    ${area ? `<path d="${area}" fill="url(#fin-ev-grad-area)"/>` : ''}
    ${atual.length>1 ? `<polyline points="${pts(atual).join(' ')}" class="fin-ev-linha"/>` : ''}
    ${atual.map(d=>`<g class="fin-ev-ponto-grupo">
      <rect x="${(x(d.n)-larguraDia/2).toFixed(1)}" y="${mT-10}" width="${larguraDia.toFixed(1)}" height="${base-mT+10}" class="fin-ev-faixa"/>
      <line x1="${x(d.n).toFixed(1)}" y1="${y(d.acum).toFixed(1)}" x2="${x(d.n).toFixed(1)}" y2="${base}" class="fin-ev-guia"/>
      <circle cx="${x(d.n).toFixed(1)}" cy="${y(d.acum).toFixed(1)}" r="3" class="fin-ev-ponto"/>
      <text x="${Math.min(W-mD-40,Math.max(mE+40,x(d.n))).toFixed(1)}" y="${(y(d.acum)-12).toFixed(1)}" text-anchor="middle" class="fin-ev-valor-ponto">Dia ${d.n}: ${fmt(d.acum)}</text>
      <title>Dia ${d.n}: ${fmt(d.acum)} acumulado</title>
    </g>`).join('')}
    ${ultimo ? `<circle cx="${x(ultimo.n).toFixed(1)}" cy="${y(ultimo.acum).toFixed(1)}" r="9" class="fin-ev-halo"/>
    <circle cx="${x(ultimo.n).toFixed(1)}" cy="${y(ultimo.acum).toFixed(1)}" r="5" class="fin-ev-ponto-final"/>
    <text x="${rotuloX.toFixed(1)}" y="${(y(ultimo.acum)-16).toFixed(1)}" text-anchor="middle" class="fin-ev-final">${fmt(ultimo.acum)}</text>` : ''}
  </svg>`;
}

function graficoBarrasEvolucao(atual, diasNoMes){
  const W=760, H=230, mE=70, mD=14, mT=26, mB=30;
  const comMov=atual.filter(d=>d.movimento);
  const valores=[0, ...atual.map(d=>d.resultado)];
  const min=Math.min(...valores), max=Math.max(...valores);
  const y=eixoY(min,max,H,mT,mB), y0=y(0);
  const passo=(W-mE-mD)/diasNoMes, largura=Math.max(4,passo*0.7);
  const x=n => mE + (n-1)*passo + (passo-largura)/2;
  const media=comMov.length ? comMov.reduce((t,d)=>t+d.resultado,0)/comMov.length : 0;
  const melhor=comMov.reduce((a,d)=>!a||d.resultado>a.resultado?d:a,null);
  const pior=comMov.reduce((a,d)=>!a||d.resultado<a.resultado?d:a,null);
  const ultimo=atual[atual.length-1];
  const marcas=[1,8,15,22,diasNoMes].filter((n,i,a)=>a.indexOf(n)===i && n<=diasNoMes);
  const fds=dia=>[0,6].includes(new Date(dia+'T12:00:00').getDay());
  const barra=d=>{
    const yv=y(d.resultado), neg=d.resultado<0;
    const h=Math.max(2,Math.abs(yv-y0)), r=Math.min(5,largura/2,h);
    const x0=x(d.n), x1=x0+largura;
    const caminho = neg
      ? `M${x0.toFixed(1)},${y0.toFixed(1)} H${x1.toFixed(1)} V${(y0+h-r).toFixed(1)} Q${x1.toFixed(1)},${(y0+h).toFixed(1)} ${(x1-r).toFixed(1)},${(y0+h).toFixed(1)} H${(x0+r).toFixed(1)} Q${x0.toFixed(1)},${(y0+h).toFixed(1)} ${x0.toFixed(1)},${(y0+h-r).toFixed(1)} Z`
      : `M${x0.toFixed(1)},${y0.toFixed(1)} V${(y0-h+r).toFixed(1)} Q${x0.toFixed(1)},${(y0-h).toFixed(1)} ${(x0+r).toFixed(1)},${(y0-h).toFixed(1)} H${(x1-r).toFixed(1)} Q${x1.toFixed(1)},${(y0-h).toFixed(1)} ${x1.toFixed(1)},${(y0-h+r).toFixed(1)} V${y0.toFixed(1)} Z`;
    const destaque=d===melhor ? ' melhor' : d===pior && comMov.length>1 ? ' pior' : '';
    const hoje_=d===ultimo && d.dia===hoje() ? ' hoje' : '';
    const cx=x0+largura/2;
    const ty=neg ? y0+h+14 : y0-h-7;
    const rotulo=`<text x="${Math.min(W-mD-30,Math.max(mE+30,cx)).toFixed(1)}" y="${Math.max(12,ty).toFixed(1)}" text-anchor="middle" class="fin-ev-valor${destaque?' fixo':''}${neg?' neg':''}">${fmt(d.resultado)}</text>`;
    return `<g class="fin-ev-col${destaque}${hoje_}${d.movimento?'':' vazia'}">
      <rect x="${(mE+(d.n-1)*passo).toFixed(1)}" y="${mT-10}" width="${passo.toFixed(1)}" height="${H-mT-mB+10}" class="fin-ev-faixa"/>
      ${d.movimento ? `<path d="${caminho}" class="fin-ev-barra ${neg?'neg':'pos'}"/>${rotulo}` : ''}
      <title>Dia ${d.n}: ${fmt(d.resultado)}</title>
    </g>`;
  };
  return `<svg viewBox="0 0 ${W} ${H}" class="fin-ev-svg fin-ev-barras" role="img" aria-label="Resultado de cada dia">
    <defs>
      <linearGradient id="fin-ev-grad-pos" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--entrada)"/><stop offset="1" stop-color="var(--entrada)" stop-opacity=".55"/></linearGradient>
      <linearGradient id="fin-ev-grad-neg" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="var(--saida)"/><stop offset="1" stop-color="var(--saida)" stop-opacity=".55"/></linearGradient>
    </defs>
    ${atual.filter(d=>fds(d.dia)).map(d=>`<rect x="${(mE+(d.n-1)*passo).toFixed(1)}" y="${mT-10}" width="${passo.toFixed(1)}" height="${H-mT-mB+10}" class="fin-ev-fds-faixa"/>`).join('')}
    <line x1="${mE}" y1="${y0.toFixed(1)}" x2="${W-mD}" y2="${y0.toFixed(1)}" class="fin-ev-zero-linha"/>
    <text x="${mE-8}" y="${(y(max)+4).toFixed(1)}" text-anchor="end" class="fin-ev-texto">${fmt(max)}</text>
    ${min<0 ? `<text x="${mE-8}" y="${(y(min)+4).toFixed(1)}" text-anchor="end" class="fin-ev-texto">${fmt(min)}</text>` : `<text x="${mE-8}" y="${(y0+4).toFixed(1)}" text-anchor="end" class="fin-ev-texto">R$ 0,00</text>`}
    ${atual.map(barra).join('')}
    ${comMov.length>1 ? `<line x1="${mE}" y1="${y(media).toFixed(1)}" x2="${W-mD}" y2="${y(media).toFixed(1)}" class="fin-ev-media"/>
    <text x="${W-mD}" y="${(y(media)-5).toFixed(1)}" text-anchor="end" class="fin-ev-media-texto">média ${fmt(media)}</text>` : ''}
    ${marcas.map(n=>`<text x="${(x(n)+largura/2).toFixed(1)}" y="${H-9}" text-anchor="middle" class="fin-ev-texto">${n}</text>`).join('')}
  </svg>`;
}

function mudarMesEvolucao(delta){
  const input=document.getElementById('fin-ev-mes');
  const mesHoje=hoje().slice(0,7);
  const base=/^\d{4}-\d{2}$/.test(input.value) ? input.value : mesHoje;
  const novo = delta===0 ? mesHoje : deslocarMesFin(base,delta);
  if(novo>mesHoje) return;
  input.value=novo;
  desenharEvolucaoFinancas();
}

function desenharEvolucaoFinancas(){
  const input=document.getElementById('fin-ev-mes');
  if(!input) return;
  const mesHoje=hoje().slice(0,7);
  input.max=mesHoje;
  if(/^\d{4}-\d{2}$/.test(input.value)) AppEstado.ui.mesEvolucao=input.value>mesHoje ? mesHoje : input.value;
  const mes=AppEstado.ui.mesEvolucao || mesHoje;
  input.value=mes;
  document.getElementById('fin-ev-proximo').disabled = mes>=mesHoje;

  const unidade=unidadesMulti();
  const n=diasVisiveisDoMes(mes);
  const continuo=document.getElementById('fin-ev-modo').value==='continuo';
  const inicial=continuo ? saldoAnteriorAoMes(unidade,mes) : 0;
  const dias=serieDiariaDoMes(unidade,mes,n,inicial);
  const mesAnterior=deslocarMesFin(mes,-1);
  const anterior=serieDiariaDoMes(unidade,mesAnterior,diasNoMesFin(mesAnterior));
  const anteriorMesmoPonto=anterior.slice(0,Math.min(n,anterior.length));

  if(AppEstado.ui.abaFinancas==='evolucao')
    document.getElementById('fin-contexto').textContent=`${rotuloUnidades(unidade)} · ${nomeDoMesFin(mes)}`;

  document.getElementById('fin-t-ev-acum').textContent = continuo ? 'Saldo acumulado desde o início' : 'Resultado acumulado no mês';
  document.getElementById('fin-ev-explica').textContent = continuo
    ? 'Soma tudo que já aconteceu, sem zerar a cada mês: começa no saldo com que o mês abriu e sobe ou desce a cada dia.'
    : 'Cada ponto soma o resultado do dia 1 até aquele dia. O último ponto é o resultado do mês. Começa em zero todo mês.';
  const soma=campo=>dias.reduce((t,d)=>t+d[campo],0);
  const total={e:soma('e'), s:soma('s'), f:soma('f'), resultado:soma('resultado')};
  const totalAnterior=anteriorMesmoPonto.reduce((t,d)=>t+d.resultado,0);
  const parcial=mes===mesHoje;

  document.getElementById('fin-ev-rotulo').textContent=parcial ? `Resultado de ${nomeDoMesFin(mes)} até hoje` : `Resultado de ${nomeDoMesFin(mes)}`;
  const resultado=document.getElementById('fin-ev-resultado');
  resultado.textContent=fmt(total.resultado);
  resultado.classList.toggle('negativo',total.resultado<0);
  document.getElementById('fin-ev-variacao').innerHTML = variacaoKpi(total.resultado,totalAnterior,true) +
    (totalAnterior!==0 ? `<span class="fin-apoio">contra ${parcial?'os mesmos '+anteriorMesmoPonto.length+' dias de ':''}${nomeDoMesFin(mesAnterior)}</span>` : '');
  document.getElementById('fin-ev-razao').innerHTML =
    linhaRazaoFinanceira('Entradas', total.e, {classe:'verde'}) +
    linhaRazaoFinanceira('Saídas do caixa', total.s, {sinal:'−', classe:'vermelho'}) +
    linhaRazaoFinanceira('Despesas pagas fora do caixa', total.f, {sinal:'−', classe:'vermelho'}) +
    linhaRazaoFinanceira('Resultado', total.resultado, {forte:true, classe:total.resultado<0?'vermelho':''}) +
    linhaRazaoFinanceira('Média por dia', n ? total.resultado/n : 0);

  const comMovimento=dias.filter(d=>d.movimento);
  const diasNoMes=diasNoMesFin(mes);
  const graficoAcum=document.getElementById('fin-ev-grafico-acum');
  const graficoDia=document.getElementById('fin-ev-grafico-dia');
  if(!comMovimento.length){
    graficoAcum.innerHTML=graficoDia.innerHTML='<div class="vazio">Nada lançado neste mês.</div>';
    document.getElementById('fin-ev-legenda').innerHTML='';
    document.getElementById('fin-ev-destaques').textContent='';
  } else {
    const anteriorComDados=!continuo && anterior.some(d=>d.movimento);
    graficoAcum.innerHTML=graficoAcumuladoEvolucao(dias,anteriorComDados?anterior:[],diasNoMes,!continuo);
    graficoDia.innerHTML=graficoBarrasEvolucao(dias,diasNoMes);
    document.getElementById('fin-ev-legenda').innerHTML = continuo
      ? `<span class="fin-ev-chave">Começou o mês com ${fmt(inicial)}</span>`
      : `<span class="fin-ev-chave"><i class="atual"></i>${nomeDoMesFin(mes)}</span>${anteriorComDados?`<span class="fin-ev-chave"><i class="anterior"></i>${nomeDoMesFin(mesAnterior)}</span>`:''}`;
    const melhor=comMovimento.reduce((a,d)=>d.resultado>a.resultado?d:a);
    const pior=comMovimento.reduce((a,d)=>d.resultado<a.resultado?d:a);
    document.getElementById('fin-ev-destaques').textContent=
      `Melhor: dia ${melhor.n} (${fmt(melhor.resultado)}) · Pior: dia ${pior.n} (${fmt(pior.resultado)})`;
  }

  const diaSemana=dia=>new Date(dia+'T12:00:00').toLocaleDateString('pt-BR',{weekday:'short'}).replace('.','');
  const cor=v=>v<0?' vermelho':'';
  const maiorResultado=Math.max(1,...dias.map(d=>Math.abs(d.resultado)));
  const fimDeSemana=dia=>[0,6].includes(new Date(dia+'T12:00:00').getDay());
  marcarOrdemFin('evo');
  const linhasEvo=ordenarFin(dias,'evo',{dia:d=>d.n,e:d=>d.e,s:d=>d.s,f:d=>d.f,resultado:d=>d.resultado,acum:d=>d.acum},(a,b)=>a.n-b.n);
  document.getElementById('fin-ev-tabela').innerHTML=linhasEvo.map(d=>{
    const largura=Math.round(Math.abs(d.resultado)/maiorResultado*100);
    return `
    <tr class="${d.movimento?'':'fin-ev-sem-movimento'}${fimDeSemana(d.dia)?' fin-ev-fds':''}">
      <td class="fin-ev-dia"><b>${dataBr(d.dia).slice(0,5)}</b><small class="fin-ev-semana">${diaSemana(d.dia)}</small></td>
      <td class="n num fin-ev-ent">${d.e?fmt(d.e):'<span class="fin-ev-nada">—</span>'}</td>
      <td class="n num fin-ev-sai">${d.s?fmt(d.s):'<span class="fin-ev-nada">—</span>'}</td>
      <td class="n num fin-ev-fora">${d.f?fmt(d.f):'<span class="fin-ev-nada">—</span>'}</td>
      <td class="n num fin-ev-res${cor(d.resultado)}">${d.movimento?`<span class="fin-ev-fundo ${d.resultado<0?'neg':'pos'}" style="width:${largura}%"></span><b>${fmt(d.resultado)}</b>`:'—'}</td>
      <td class="n num fin-ev-acum${cor(d.acum)}">${fmt(d.acum)}</td>
    </tr>`;}).join('') || '<tr><td colspan="6" class="vazio">Nada para mostrar neste mês.</td></tr>';
  document.getElementById('fin-ev-total').innerHTML=dias.length ? `
    <tr><th>Total</th><th class="n num">${fmt(total.e)}</th><th class="n num">${fmt(total.s)}</th><th class="n num">${fmt(total.f)}</th>
    <th class="n num${cor(total.resultado)}">${fmt(total.resultado)}</th><th class="n num${cor(dias[dias.length-1].acum)}">${fmt(dias[dias.length-1].acum)}</th></tr>` : '';
  ajustarNumeraisFinancas();
}

/* ---------- Abas internas e lista completa ---------- */
const ABAS_FINANCAS=['resumo','evolucao','pagar','movimentos','compras','turno'];

function abaFinancasDaRota(){
  const consulta=new URLSearchParams(location.hash.split('?')[1]||'');
  return ABAS_FINANCAS.includes(consulta.get('aba')) ? consulta.get('aba') : 'resumo';
}

function aplicarAbaFinancas(){
  const nome=AppEstado.ui.abaFinancas || abaFinancasDaRota();
  AppEstado.ui.abaFinancas=nome;
  for(const n of ABAS_FINANCAS){
    const aba=document.getElementById('fin-aba-'+n);
    aba.setAttribute('aria-selected',String(n===nome));
    aba.tabIndex=n===nome?0:-1;
    document.getElementById('fin-painel-'+n).classList.toggle('oculto',n!==nome);
  }
  // o período só vale para o Resumo; a lista de contas a pagar mostra tudo que está em aberto
  document.getElementById('fin-contexto').classList.toggle('oculto',nome==='pagar' || nome==='turno');
}

function mudarAbaFinancas(nome){
  if(!ABAS_FINANCAS.includes(nome)) return;
  AppEstado.ui.abaFinancas=nome;
  history.replaceState(null,'',nome==='resumo' ? '#/financas' : '#/financas?aba='+nome);
  aplicarAbaFinancas();
  atualizarSeletorDeUnidades();
  ajustarNumeraisFinancas();
}

function linhaDaAgenda(i){
  const atrasado = i.vencimento < hoje();
  return `<li>
    <button class="fin-agenda-item" data-click="abrirPagamento('${escArg(i.chave)}')" aria-haspopup="dialog">
      <span class="fin-agenda-data${atrasado?' atrasado':''}"><b>${dataBr(i.vencimento).slice(0,5)}</b><small>${diasParaVencer(i.vencimento)}</small></span>
      <span class="fin-agenda-desc"><b>${esc(i.descricao)}</b><small>${esc(i.origem)}${unidadesMulti().length>1?' · '+esc(nomeUnidade(i.unidade)):''}</small></span>
      <span class="fin-agenda-valor num">${fmt(i.valor)}</span>
    </button>
  </li>`;
}

function desenharAPagarCompleto(){
  const faixa=document.getElementById('fin-f-faixa').value;
  const tipo=document.getElementById('fin-f-tipo').value;
  let itens=itensAPagar(unidadesMulti());
  if(tipo) itens=itens.filter(i=>i.tipo===tipo);
  if(faixa) itens=faixasDeVencimento(itens).find(f=>f.id===faixa).itens;
  document.getElementById('fin-pagar-completo-total').textContent=
    itens.length ? `${itens.length} ${itens.length===1?'conta':'contas'} · ${fmt(somar(itens))}` : '';
  document.getElementById('fin-agenda-completa').innerHTML = itens.length
    ? itens.map(linhaDaAgenda).join('')
    : '<li class="fin-vazio">Nenhuma conta com esses filtros.</li>';
}

/* ---------- Movimentos do período ---------- */
/* ---------- Ordenação pelos títulos das tabelas ---------- */
const ORDEM_FIN_PADRAO={mov:{col:'data',dir:'desc'}, compras:{col:'data',dir:'desc'}, evo:{col:'dia',dir:'asc'}};
const ORDEM_FIN_COLUNAS_TEXTO=new Set(['turno','categoria','descricao','por','tipo','situacao']);
function ordemFin(tabela){
  const guardadas=AppEstado.ui.ordemFin || (AppEstado.ui.ordemFin={});
  return guardadas[tabela] || (guardadas[tabela]={...ORDEM_FIN_PADRAO[tabela]});
}
function ordenarFin(lista, tabela, extratores, desempate){
  const {col,dir}=ordemFin(tabela), pega=extratores[col] || extratores[ORDEM_FIN_PADRAO[tabela].col], sinal=dir==='asc'?1:-1;
  return [...lista].sort((a,b)=>{
    const x=pega(a), y=pega(b);
    const c = typeof x==='number' && typeof y==='number' ? x-y : String(x).localeCompare(String(y),'pt-BR',{numeric:true,sensitivity:'base'});
    return c*sinal || desempate(a,b);
  });
}
function marcarOrdemFin(tabela){
  const {col,dir}=ordemFin(tabela);
  document.querySelectorAll(`[data-tabela-fin="${tabela}"] thead th[data-col]`).forEach(th=>{
    th.setAttribute('aria-sort', th.dataset.col===col ? (dir==='asc'?'ascending':'descending') : 'none');
  });
}
function ordenarFinancas(tabela, col){
  if(!ORDEM_FIN_PADRAO[tabela]) return;
  const atual=ordemFin(tabela);
  AppEstado.ui.ordemFin[tabela] = atual.col===col
    ? {col, dir:atual.dir==='asc'?'desc':'asc'}
    : {col, dir:ORDEM_FIN_COLUNAS_TEXTO.has(col) || (tabela==='evo' && col==='dia') ? 'asc' : 'desc'};
  if(tabela==='mov'){ AppEstado.ui.paginaMovimentos=1; desenharMovimentosFinancas(); }
  else if(tabela==='compras') desenharComprasFinancas();
  else desenharEvolucaoFinancas();
}

// Paginação da tabela de movimentos: a página volta para a 1ª quando muda qualquer filtro.
let assinaturaMovimentos='';
function irParaPaginaMovimentos(n){
  AppEstado.ui.paginaMovimentos=Math.max(1,Math.floor(Number(n))||1);
  desenharMovimentosFinancas();
  document.getElementById('fin-mov-resumo').scrollIntoView({block:'nearest',behavior:'smooth'});
}
function mudarItensPorPaginaMovimentos(){
  AppEstado.ui.paginaMovimentos=1;
  desenharMovimentosFinancas();
}
function botoesDePagina(atual,total){
  const mostrar=new Set([1,total,atual-1,atual,atual+1]);
  const numeros=[...mostrar].filter(n=>n>=1&&n<=total).sort((a,b)=>a-b);
  const itens=[];
  numeros.forEach((n,i)=>{
    if(i>0 && n-numeros[i-1]>1) itens.push('<span class="fin-pag-reticencias" aria-hidden="true">…</span>');
    itens.push(`<button type="button" class="fin-pag-num${n===atual?' atual':''}" data-click="irParaPaginaMovimentos(${n})" ${n===atual?'aria-current="page"':''} aria-label="Página ${n}">${n}</button>`);
  });
  return `<button type="button" class="fin-pag-seta" data-click="irParaPaginaMovimentos(${atual-1})" ${atual<=1?'disabled':''} aria-label="Página anterior">‹</button>
    ${itens.join('')}
    <button type="button" class="fin-pag-seta" data-click="irParaPaginaMovimentos(${atual+1})" ${atual>=total?'disabled':''} aria-label="Próxima página">›</button>`;
}

function prepararFiltroCategoriaMovimentos(){
  const campo=document.getElementById('fin-m-categoria');
  if(campo.options.length) return;
  campo.innerHTML='<option value="">Todas</option>'
    + '<optgroup label="Entradas">'+ENTRADAS.map(c=>`<option value="${c.id}">${esc(c.nome)}</option>`).join('')+'</optgroup>'
    + '<optgroup label="Saídas">'+SAIDAS.map(c=>`<option value="${c.id}">${esc(c.nome)}</option>`).join('')+'</optgroup>';
}

function desenharMovimentosFinancas(){
  prepararFiltroCategoriaMovimentos();
  const unidade=unidadesMulti(), datas=listaDatas();
  const tipo=document.getElementById('fin-m-tipo').value;
  const categoria=document.getElementById('fin-m-categoria').value;
  const busca=document.getElementById('fin-m-busca').value.trim().toLowerCase();

  const movs=filtrar({unidade,datas})
    .filter(l=>(!tipo||l.tipo===tipo) && (!categoria||l.categoria===categoria) && (!busca||(l.obs||'').toLowerCase().includes(busca)))
;
  const movsOrdenados=ordenarFin(movs,'mov',{
    data:l=>l.data, turno:l=>l.turno, categoria:l=>nomeCategoria(l.categoria), descricao:l=>l.obs||'',
    por:l=>l.por==='sistema'?'':(l.por||''), valor:l=>l.tipo==='saida'?-l.valor:l.valor
  },(a,b)=>String(b.criadoEm||'').localeCompare(String(a.criadoEm||'')));
  marcarOrdemFin('mov');

  const entradas=somar(movs.filter(l=>l.tipo==='entrada')), saidas=somar(movs.filter(l=>l.tipo==='saida'));
  document.getElementById('fin-mov-resumo').innerHTML = movs.length
    ? `<strong>${movs.length}</strong> ${movs.length===1?'lançamento':'lançamentos'} · entradas <span class="num verde">${fmt(entradas)}</span> · saídas <span class="num vermelho">${fmt(saidas)}</span>`
    : '';

  const porPagina=parseInt(document.getElementById('fin-mov-por-pagina').value,10)||25;
  const assinatura=[unidade.join(),datas[0],datas[datas.length-1],tipo,categoria,busca].join('|');
  if(assinatura!==assinaturaMovimentos){ assinaturaMovimentos=assinatura; AppEstado.ui.paginaMovimentos=1; }
  const totalPaginas=Math.max(1,Math.ceil(movs.length/porPagina));
  const pagina=Math.min(AppEstado.ui.paginaMovimentos||1,totalPaginas);
  AppEstado.ui.paginaMovimentos=pagina;
  const inicio=(pagina-1)*porPagina;
  const visiveis=movsOrdenados.slice(inicio,inicio+porPagina);

  const podeApagar=temPermissaoFinanceira(usuario,'excluir_lancamentos');
  const podeEditar=temPermissaoFinanceira(usuario,'editar_valores');
  document.getElementById('fin-mov-tabela').innerHTML = movs.length ? visiveis.map(l=>{
    const i=AppEstado.dados.lancamentos.indexOf(l);
    const legenda=`${nomeCategoria(l.categoria)} · ${dataBr(l.data)} · ${fmt(l.valor)}`;
    const alterada=l.dataAlterada ? `<span class="aviso-editado" title="Registrado em ${dataBr(l.registradoEm)}">data alterada</span>` : '';
    const rateio=l.rateio ? `<div class="sub-boleto">Parte de uma nota rateada de ${fmt(l.rateio.valorTotal)}.</div>` : '';
    return `<tr class="linha-detalhe" tabindex="0" data-click="abrirDetalhe('lancamento', ${i})">
      <td>${dataBr(l.data).slice(0,5)}</td>
      <td><span class="selo ${l.turno}">${l.turno==='dia'?'Dia':'Noite'}</span></td>
      <td>${esc(nomeCategoria(l.categoria))}</td>
      <td>${esc(l.obs||'—')}${unidade.length>1?`<div class="sub-boleto">${esc(nomeUnidade(l.unidade))}</div>`:''}${rateio}</td>
      <td>${esc(l.por==='sistema'?'—':l.por)}${alterada}</td>
      <td>${l.foto?`<img class="miniatura-tab" src="${esc(l.foto)}" alt="Comprovante" data-click="abrirLightbox('${escArg(l.foto)}','${escArg(legenda)}')">`:'<span class="tracinho">—</span>'}</td>
      <td class="n num ${l.tipo==='entrada'?'verde':'vermelho'}">${l.tipo==='saida'?'−':''}${fmt(l.valor)}</td>
      <td class="n">${podeEditar?`<button class="btn-mini" data-click="editarValorLancamento(${i})">Editar</button>`:''}${podeApagar?` <button class="btn-mini" data-click="apagar(${i})">Excluir</button>`:''}${!podeEditar&&!podeApagar?'—':''}</td>
    </tr>`;
  }).join('') : '<tr><td colspan="8" class="vazio">Nenhum lançamento com esses filtros neste período. Use "Novo lançamento" para registrar.</td></tr>';

  const paginacao=document.getElementById('fin-mov-paginacao');
  paginacao.classList.toggle('oculto',!movs.length);
  document.getElementById('fin-mov-pag-info').textContent=movs.length ? `${inicio+1}–${inicio+visiveis.length} de ${movs.length}` : '';
  document.getElementById('fin-mov-pag-botoes').innerHTML=totalPaginas>1 ? botoesDePagina(pagina,totalPaginas) : '';
}

/* ---------- Compras: um ponto de entrada para cada tipo de compra ---------- */
function tiposDeCompraDisponiveis(){
  const abas=abasDoUsuario(usuario);
  const gestor=usuarioEhGestor();
  const podeLancar=abas.includes('lancar');
  return [
    {id:'parcelada', nome:'Compra parcelada', desc:'Lance a parcela paga. Ela também entra como saída do caixa.', pode:gestor && abas.includes('fechamento')},
    {id:'nota', nome:'Nota fiscal da rede', desc:'Divide o valor da nota entre as unidades que você escolher.', pode:usuario.papel==='admin'},
    {id:'rateada', nome:'Nota rateada', desc:'Registra só a parte desta unidade em uma nota dividida.', pode:usuario.papel==='gerente' && podeLancar},
    {id:'conjunta', nome:'Boleto de compra conjunta', desc:'Um boleto dividido entre unidades, que aparece em A pagar.', pode:gestor && abas.includes('boletos')},
    {id:'boleto', nome:'Boleto avulso', desc:'Cadastre um boleto para esta unidade, a pagar ou já pago.', pode:gestor && podeLancar}
  ].filter(tipo=>tipo.pode);
}

function desenharTiposDeCompra(){
  const tipos=tiposDeCompraDisponiveis();
  document.getElementById('fin-compras-tipos').innerHTML = tipos.length
    ? tipos.map(t=>`<button class="fin-tipo" data-click="abrirCompra('${t.id}')" aria-haspopup="dialog"><span>${esc(t.nome)}</span><small>${esc(t.desc)}</small></button>`).join('')
    : '<p class="fin-vazio">Seu acesso não inclui o registro de compras.</p>';
}

async function abrirCompra(tipo){
  if(!tiposDeCompraDisponiveis().some(t=>t.id===tipo)) return;
  const unidade=nomeUnidade(unidadeAtual());
  if(unidadeAtual()===TODAS_UNIDADES){ avisar('Escolha uma unidade na barra superior.'); return; }

  if(tipo==='boleto' || tipo==='rateada'){
    const boleto=tipo==='boleto';
    return abrirNovoLancamento({
      titulo: boleto ? 'Cadastrar boleto' : 'Nota rateada',
      contexto: boleto ? `${unidade} · fica em "A pagar" até ser pago` : `${unidade} · só a parte desta unidade entra no caixa`,
      aoAbrir: ()=>{
        mudarTipo('saida');
        document.getElementById('f-modo-despesa').value = boleto ? 'boleto' : 'rateada';
        mudarModoDespesa();
      }
    });
  }

  const formularios={
    parcelada:{titulo:'Compra parcelada', contexto:`${unidade} · a parcela paga entra como saída do caixa`, seletor:'#tela-fechamento .form-lanc', foco:'fp-descricao',
      aoAbrir:()=>{ limitarDataFechamento(); ajustarParcelaAtual(); document.getElementById('msg-parcela').textContent=''; }},
    nota:{titulo:'Nota fiscal da rede', contexto:'O valor é dividido entre as unidades marcadas', seletor:'#tela-notas-fiscais .form-lanc', foco:'fnf-descricao',
      aoAbrir:()=>{ montarUnidadesNotaFiscal(); document.getElementById('msg-nota-fiscal').textContent=''; }},
    conjunta:{titulo:'Boleto de compra conjunta', contexto:'Um boleto por unidade, todos ligados à mesma compra', seletor:'#tela-boletos .form-lanc', foco:'fb-descricao',
      aoAbrir:()=>{ montarFormCompraConjunta(); document.getElementById('msg-boleto').textContent=''; }}
  }[tipo];
  abrirGaveta({titulo:formularios.titulo, contexto:formularios.contexto, elemento:document.querySelector(formularios.seletor), focoId:formularios.foco, aoAbrir:formularios.aoAbrir});
}

function comprasRegistradas(unidade){
  const d=AppEstado.dados;
  const doCaixa=d.lancamentos.filter(l=>l.unidade===unidade).flatMap(l=>{
    if(l.categoria==='parcelado' && l.compraParcelada)
      return [{tipo:'Parcelada', descricao:`${l.compraParcelada.descricao} · parcela ${l.compraParcelada.parcelaAtual}/${l.compraParcelada.totalParcelas}`, data:l.data, rotuloData:dataBr(l.data), valor:l.valor, situacao:'Lançada'}];
    if(l.categoria==='notas_fiscais')
      return [{tipo:'Nota fiscal', descricao:l.obs||'—', data:l.data, rotuloData:dataBr(l.data), valor:l.valor, situacao:'Lançada'}];
    if(l.rateio)
      return [{tipo:'Nota rateada', descricao:l.obs||'—', data:l.data, rotuloData:dataBr(l.data), valor:l.valor, situacao:'Lançada'}];
    return [];
  });
  const conjuntas=d.boletos.filter(b=>b.unidade===unidade && b.compraConjuntaId).map(b=>({
    tipo:'Compra conjunta', descricao:b.descricao, data:b.vencimento, rotuloData:'vence '+dataBr(b.vencimento).slice(0,5), valor:b.valor,
    situacao:b.status==='pago'?'Pago':'A pagar'
  }));
  return [...doCaixa,...conjuntas].sort((a,b)=>a.data<b.data?1:a.data>b.data?-1:0);
}

function desenharComprasFinancas(){
  desenharTiposDeCompra();
  const unidade=unidadeAtual();

  // reaproveita os cartões de progresso que o Caixa já monta para as parceladas
  desenharFechamento();
  const progresso=document.getElementById('lista-compras-parceladas').innerHTML;
  document.getElementById('fin-compras-andamento').innerHTML=progresso;

  const lista=ordenarFin(comprasRegistradas(unidade),'compras',{
    tipo:c=>c.tipo, descricao:c=>c.descricao, data:c=>c.data, valor:c=>c.valor, situacao:c=>c.situacao
  },(a,b)=>a.data<b.data?1:a.data>b.data?-1:0);
  marcarOrdemFin('compras');
  document.getElementById('fin-compras-contagem').textContent = lista.length>15 ? 'mostrando as 15 mais recentes' : '';
  document.getElementById('fin-compras-tabela').innerHTML = lista.length
    ? lista.slice(0,15).map(c=>`<tr>
        <td><span class="fin-etiqueta">${esc(c.tipo)}</span></td>
        <td class="fin-compra-desc" title="${esc(c.descricao)}">${esc(c.descricao)}</td>
        <td class="fin-compra-data">${esc(c.rotuloData)}</td>
        <td class="n num fin-compra-valor${c.situacao==='Pago'?' pago':''}">${fmt(c.valor)}</td>
        <td class="n"><span class="fin-situacao ${c.situacao==='A pagar'?'pendente':'ok'}">${esc(c.situacao)}</span></td>
      </tr>`).join('')
    : '<tr><td colspan="5" class="vazio">Nenhuma compra registrada para esta unidade ainda.</td></tr>';
}

/* ---------- Fechamento de turno: conferência do dinheiro em caixa ---------- */
function dinheiroDoTurno(unidade, data, turno){
  const movs=filtrar({unidade, datas:[data]}).filter(l=>l.turno===turno);
  const entradas=movs.filter(l=>l.tipo==='entrada'), saidas=movs.filter(l=>l.tipo==='saida');
  const saidasDinheiro=somarSaidasEmDinheiro(saidas);
  return {
    entradasDinheiro: somar(entradas.filter(l=>l.categoria==='dinheiro')),
    saidasDinheiro,
    cartoes: somar(entradas.filter(l=>l.categoria==='debito' || l.categoria==='credito')),
    pix: somar(entradas.filter(l=>l.categoria==='pix')),
    saidasPix: somar(saidas) - saidasDinheiro
  };
}

function turnoAindaNaoComecou(data, turno){
  return data>dataDoPlantao() || (data===dataDoPlantao() && turno==='noite' && turnoAtual()==='dia');
}

function textoDiferenca(diferenca){
  const d=Math.round(diferenca*100)/100;
  if(d===0) return {classe:'bateu', texto:'O caixa bateu'};
  return d<0 ? {classe:'faltou', texto:`Faltaram ${fmt(-d)}`} : {classe:'sobrou', texto:`Sobraram ${fmt(d)}`};
}

function fechamentoDoTurno(unidade, data, turno){
  return AppEstado.dados.fechamentosTurno.find(f=>f.unidade===unidade && f.data===data && f.turno===turno);
}

function desenharFechamentoDeTurno(){
  const campoTurno=document.getElementById('fin-t-turno');
  if(!AppEstado.ui.turnoFechamentoIniciado){ campoTurno.value=turnoAtual(); AppEstado.ui.turnoFechamentoIniciado=true; }
  const unidade=unidadeAtual(), data=dataAtual(), turno=campoTurno.value;

  // trocou de unidade, data ou turno: a conferência começa em branco
  const chave=`${unidade}|${data}|${turno}`;
  if(AppEstado.ui.chaveFechamento!==chave){
    AppEstado.ui.chaveFechamento=chave;
    for(const id of ['fin-t-contado','fin-t-fundo','fin-t-obs']) document.getElementById(id).value='';
    document.getElementById('fin-turno-msg').textContent='';
  }
  document.getElementById('fin-turno-contexto').textContent=`${nomeUnidade(unidade)} · plantão de ${dataBr(data)} · troque a data na barra superior`;

  const fechado=fechamentoDoTurno(unidade,data,turno);
  const indisponivel=!!AppEstado.ui.fechamentosIndisponivel;
  const futuro=!indisponivel && turnoAindaNaoComecou(data,turno);
  const aviso=document.getElementById('fin-turno-aviso');
  aviso.classList.toggle('oculto',!futuro && !indisponivel);
  aviso.textContent = indisponivel
    ? 'O fechamento de turno não está disponível agora: o servidor não conseguiu consultar os fechamentos. Se acabou de atualizar o sistema, confira se a migração 2026-12-17-fechamentos-turno.sql foi aplicada no banco.'
    : futuro ? 'Esse turno ainda não começou, então não há o que fechar.' : '';
  document.getElementById('fin-turno-form').classList.toggle('oculto', !!fechado || futuro || indisponivel);
  document.getElementById('fin-turno-fechado').classList.toggle('oculto', !fechado);

  if(fechado) desenharTurnoFechado(fechado, unidade, data, turno);
  else atualizarConferenciaTurno();

  const historico=AppEstado.dados.fechamentosTurno.filter(f=>f.unidade===unidade)
    .sort((a,b)=> a.data!==b.data ? (a.data<b.data?1:-1) : (a.turno<b.turno?1:-1)).slice(0,10);
  document.getElementById('fin-turno-historico').innerHTML = historico.length ? historico.map(f=>{
    const dif=textoDiferenca(f.diferenca);
    return `<tr class="linha-detalhe" tabindex="0" data-click="abrirDetalhe('fechamentoTurno', '${escArg(f.id)}')">
      <td>${dataBr(f.data)}</td>
      <td><span class="selo ${f.turno}">${f.turno==='dia'?'Dia':'Noite'}</span></td>
      <td class="n num">${fmt(f.esperado)}</td>
      <td class="n num">${fmt(f.contado)}</td>
      <td class="n num fin-dif ${dif.classe}">${f.diferenca>0?'+':''}${fmt(f.diferenca)}</td>
      <td>${esc(f.por||'—')}</td>
    </tr>`;
  }).join('') : '<tr><td colspan="6" class="vazio">Nenhum turno fechado nesta unidade ainda.</td></tr>';
}

// Números do turno em aberto, recalculados a cada tecla (contado e fundo mudam o esperado e a diferença).
function atualizarConferenciaTurno(){
  const unidade=unidadeAtual(), data=dataAtual(), turno=document.getElementById('fin-t-turno').value;
  if(fechamentoDoTurno(unidade,data,turno)) return;
  const d=dinheiroDoTurno(unidade,data,turno);
  const fundo=parseFloat(document.getElementById('fin-t-fundo').value)||0;
  const contadoTexto=document.getElementById('fin-t-contado').value;
  const esperado=fundo+d.entradasDinheiro-d.saidasDinheiro;

  document.getElementById('fin-turno-rotulo').textContent='Esperado em caixa';
  document.getElementById('fin-turno-esperado').textContent=fmt(esperado);
  document.getElementById('fin-turno-razao').innerHTML=
    linhaRazaoFinanceira('Fundo de caixa', fundo) +
    linhaRazaoFinanceira('Entradas em dinheiro', d.entradasDinheiro, {sinal:'+', classe:'verde'}) +
    linhaRazaoFinanceira('Saídas em dinheiro', d.saidasDinheiro, {sinal:'−', classe:'vermelho'}) +
    linhaRazaoFinanceira('Esperado em caixa', esperado, {forte:true}) +
    linhaRazaoFinanceira('Cartões a receber', d.cartoes) +
    linhaRazaoFinanceira('Entradas por Pix', d.pix);

  const status=document.getElementById('fin-turno-status');
  if(contadoTexto===''){ status.innerHTML='<span class="fin-apoio">Conte o dinheiro e informe abaixo para ver a diferença.</span>'; return; }
  const dif=textoDiferenca((parseFloat(contadoTexto)||0)-esperado);
  status.innerHTML=`<span class="fin-dif ${dif.classe}">${dif.texto}</span>`;
}

function desenharTurnoFechado(f, unidade, data, turno){
  const dif=textoDiferenca(f.diferenca);
  document.getElementById('fin-turno-rotulo').textContent='Esperado em caixa';
  document.getElementById('fin-turno-esperado').textContent=fmt(f.esperado);
  document.getElementById('fin-turno-status').innerHTML=`<span class="fin-dif ${dif.classe}">${dif.texto}</span><span class="fin-apoio">contado ${fmt(f.contado)}</span>`;
  const d=dinheiroDoTurno(unidade,data,turno);
  document.getElementById('fin-turno-razao').innerHTML=
    linhaRazaoFinanceira('Fundo de caixa', f.fundo) +
    linhaRazaoFinanceira('Entradas em dinheiro', f.entradasDinheiro, {sinal:'+', classe:'verde'}) +
    linhaRazaoFinanceira('Saídas em dinheiro', f.saidasDinheiro, {sinal:'−', classe:'vermelho'}) +
    linhaRazaoFinanceira('Esperado em caixa', f.esperado, {forte:true}) +
    linhaRazaoFinanceira('Contado', f.contado, {forte:true});

  // lançamentos criados depois de fechar mudam o esperado sem refazer a conferência
  const depois=filtrar({unidade,datas:[data]}).filter(l=>l.turno===turno && l.criadoEm && l.criadoEm>f.criadoEm).length;
  const mudou=Math.abs((f.fundo+d.entradasDinheiro-d.saidasDinheiro)-f.esperado)>0.004;
  const quando=f.criadoEm ? new Date(f.criadoEm).toLocaleString('pt-BR',{dateStyle:'short',timeStyle:'short'}) : '';
  const reabrir=usuario.papel==='admin' ? `<button type="button" class="btn-cancelar" data-click="reabrirTurno('${escArg(f.id)}')">Reabrir turno</button>` : '';
  document.getElementById('fin-turno-fechado').innerHTML=`
    <h3>Turno fechado</h3>
    <p>Fechado por <strong>${esc(f.por||'—')}</strong> em ${esc(quando)}.${f.obs?` Observação: ${esc(f.obs)}`:''}</p>
    ${depois||mudou ? `<p class="fin-turno-alerta">Há ${depois||'novos'} lançamento(s) feito(s) depois do fechamento, e o esperado em caixa hoje seria ${fmt(f.fundo+d.entradasDinheiro-d.saidasDinheiro)}. ${usuario.papel==='admin'?'Reabra o turno para refazer a conferência.':'Peça ao diretor para reabrir o turno, se precisar refazer a conferência.'}</p>` : ''}
    ${reabrir}`;
}

async function fecharTurno(){
  const unidade=unidadeAtual(), data=dataAtual(), turno=document.getElementById('fin-t-turno').value;
  const msg=document.getElementById('fin-turno-msg');
  const botao=document.getElementById('fin-turno-fechar');
  const contadoTexto=document.getElementById('fin-t-contado').value;
  msg.className='fin-msg';
  if(contadoTexto===''){ msg.classList.add('erro'); msg.textContent='Informe o dinheiro contado.'; return; }

  const d=dinheiroDoTurno(unidade,data,turno);
  const fundo=parseFloat(document.getElementById('fin-t-fundo').value)||0;
  const dif=textoDiferenca((parseFloat(contadoTexto)||0)-(fundo+d.entradasDinheiro-d.saidasDinheiro));
  if(dif.classe!=='bateu' && !await confirmarAcao(`${dif.texto}. Fechar o turno mesmo assim? Depois de fechado, só o diretor consegue reabrir.`)) return;

  botao.disabled=true;
  try{
    await api('/fechamentos-turno',{method:'POST',body:JSON.stringify({
      unidade_id:unidade, data, turno,
      contado:parseFloat(contadoTexto), fundo_caixa:fundo,
      observacao:document.getElementById('fin-t-obs').value.trim()
    })});
    await recarregarFechamentosTurno();
  }catch(e){
    msg.classList.add('erro');
    msg.textContent=e.message;
    botao.disabled=false;
    return;
  }
  botao.disabled=false;
  desenharFechamentoDeTurno();
}

async function reabrirTurno(id){
  if(usuario.papel!=='admin') return;
  if(!await confirmarAcao('Reabrir este turno? O fechamento será apagado (fica no histórico de exclusões) e a conferência precisa ser refeita.')) return;
  try{
    await api('/fechamentos-turno/'+encodeURIComponent(id),{method:'DELETE'});
    await recarregarFechamentosTurno();
  }catch(e){
    avisar(e.message);
    return;
  }
  AppEstado.ui.chaveFechamento='';
  desenharFechamentoDeTurno();
}

/* ---------- Telas que a Finanças reúne ---------- */
const TELAS_DA_FINANCAS=[
  {id:'impostos', desc:'Folha, FGTS, energia e impostos: cadastro, pagamento e tipos.'},
  {id:'boletos', desc:'Lista completa, código para copiar e exclusão.'},
  {id:'boletos-admin', desc:'Cadastro central e lançamento nas unidades.'},
  {id:'notas-fiscais', desc:'Notas lançadas e o rateio por unidade.'},
  {id:'extrato', desc:'Entradas, saídas e turnos de um dia.'},
  {id:'comprovantes', desc:'Fotos de notas e comprovantes, por setor.'},
  {id:'fechamento', desc:'Parcelas lançadas e o que falta pagar.'}
];

function desenharAtalhosFinancas(){
  const disponiveis=TELAS_DA_FINANCAS.filter(t=>podeAbrirTela(t.id));
  document.getElementById('fin-mais').classList.toggle('oculto', !disponiveis.length);
  document.getElementById('fin-mais-lista').innerHTML=disponiveis.map(t=>
    `<button class="fin-atalho" data-click="abrir('${t.id}')"><span>${esc(AppModulos.telas[t.id].nome)}</span><small>${esc(t.desc)}</small></button>`).join('');
}

/* ---------- Adicionar conta a pagar ---------- */
// Boleto/Pix e despesa são criados pelas mesmas rotas das telas de origem (/boletos e /contas-fixas).
let modoNovaConta='boleto';
let fotoNovaConta=null;

function abrirNovaConta(modo){
  if(!usuarioEhGestor()) return;
  ['conta-descricao','conta-valor','conta-vencimento','conta-competencia','conta-codigo','conta-pix'].forEach(id=>{ document.getElementById(id).value=''; });
  removerFotoConta();
  document.getElementById('conta-erro').textContent='';
  const selUnidade=document.getElementById('conta-unidade-sel');
  selUnidade.innerHTML=unidadesDoUsuario().map(id=>`<option value="${esc(id)}">${esc(nomeUnidade(id))}</option>`).join('');
  selUnidade.value=unidadeAtual();
  document.getElementById('conta-salvar').disabled=false;
  mudarModoConta(modo==='despesa'?'despesa':'boleto');
  const modal=document.getElementById('modal-conta');
  modal.classList.remove('saindo','oculto');
  document.addEventListener('keydown',teclaNovaConta);
  setTimeout(()=>document.getElementById('conta-descricao').focus(),50);
}

function teclaNovaConta(e){ if(e.key==='Escape') fecharNovaConta(); }

function fecharNovaConta(){
  const modal=document.getElementById('modal-conta');
  if(!modal || modal.classList.contains('oculto')) return;
  document.removeEventListener('keydown',teclaNovaConta);
  modal.classList.add('saindo');
  setTimeout(()=>{ modal.classList.add('oculto'); modal.classList.remove('saindo'); },150);
}

function mudarModoConta(modo){
  modoNovaConta=modo;
  const ehBoleto=modo==='boleto';
  document.getElementById('conta-modo-boleto').className=ehBoleto?'on-e':'';
  document.getElementById('conta-modo-despesa').className=ehBoleto?'':'on-e';
  document.getElementById('conta-dica').textContent=ehBoleto
    ? 'Ao pagar, a saída entra no caixa do plantão em andamento.'
    : 'Folha, FGTS, energia, impostos… Ao pagar, não entra no caixa do dia: conta só no Resultado.';
  document.getElementById('conta-bloco-competencia').classList.toggle('oculto',ehBoleto);
  document.getElementById('conta-bloco-codigo').classList.toggle('oculto',!ehBoleto);
  document.getElementById('conta-bloco-pix').classList.toggle('oculto',!ehBoleto);
  const tipos=ehBoleto
    ? TIPOS_BOLETO.map(t=>({id:t.id,nome:t.nome}))
    : AppEstado.dados.tiposDespesa.filter(t=>t.ativo).map(t=>({id:t.id,nome:t.nome}));
  document.getElementById('conta-tipo').innerHTML=tipos.map(t=>`<option value="${esc(t.id)}">${esc(t.nome)}</option>`).join('');
  document.getElementById('conta-erro').textContent='';
}

function anexarFotoConta(input){
  const arq=input.files && input.files[0];
  if(!arq) return;
  const leitor=new FileReader();
  leitor.onload=e=>{
    fotoNovaConta={dataUrl:e.target.result, nome:arq.name};
    document.getElementById('conta-foto-nome').textContent=arq.name;
    document.getElementById('conta-foto-remover').classList.remove('oculto');
  };
  leitor.readAsDataURL(arq);
}

function removerFotoConta(){
  fotoNovaConta=null;
  const input=document.getElementById('conta-foto');
  if(input) input.value='';
  document.getElementById('conta-foto-nome').textContent='Nenhuma foto anexada';
  document.getElementById('conta-foto-remover').classList.add('oculto');
}

async function salvarNovaConta(){
  const erro=document.getElementById('conta-erro');
  const descricao=document.getElementById('conta-descricao').value.trim();
  const valor=parseFloat(document.getElementById('conta-valor').value);
  const vencimento=document.getElementById('conta-vencimento').value;
  const tipo=document.getElementById('conta-tipo').value;
  if(!descricao || !valor || valor<=0 || !vencimento || !tipo){
    erro.textContent='Preencha descrição, tipo, valor e vencimento.';
    return;
  }
  const botao=document.getElementById('conta-salvar');
  botao.disabled=true;
  try{
    const foto=fotoNovaConta ? await enviarFoto(fotoNovaConta.dataUrl) : null;
    if(modoNovaConta==='boleto'){
      await api('/boletos',{method:'POST',body:JSON.stringify({
        unidade_id:document.getElementById('conta-unidade-sel').value, descricao, valor, vencimento, tipo, foto_url:foto,
        codigo_barras:document.getElementById('conta-codigo').value.trim()||null,
        pix_copia_cola:document.getElementById('conta-pix').value.trim()||null
      })});
      await recarregarBoletos();
    }else{
      const competencia=document.getElementById('conta-competencia').value;
      await api('/contas-fixas',{method:'POST',body:JSON.stringify({
        unidade_id:document.getElementById('conta-unidade-sel').value, tipo, competencia:competencia?competencia+'-01':null, descricao, valor, vencimento, foto_url:foto
      })});
      await recarregarContasFixas();
    }
  }catch(e){
    erro.textContent=e.message;
    botao.disabled=false;
    return;
  }
  fecharNovaConta();
  desenharFinancas();
}

/* =========== VISUALIZAÇÃO (dialog de detalhes) =========== */
registrarDetalhe('fechamentoTurno', id=>{
  const f=AppEstado.dados.fechamentosTurno.find(x=>x.id===id);
  if(!f) return null;
  const dif=textoDiferenca(f.diferenca);
  return {
    tipo:'Fechamento de turno',
    titulo:`${dataBr(f.data)} · Turno ${nomeTurno(f.turno)}`,
    destaque:`${f.diferenca>0?'+':''}${fmt(f.diferenca)}`,
    tomDestaque:dif.classe==='faltou'?'vermelho':dif.classe==='bateu'?'verde':'',
    campos:[
      {r:'Unidade', v:nomeUnidade(f.unidade)},
      {r:'Resultado', v:dif.texto},
      {r:'Fundo de caixa', v:fmt(f.fundo)},
      {r:'Entradas em dinheiro', v:fmt(f.entradasDinheiro)},
      {r:'Saídas em dinheiro', v:fmt(f.saidasDinheiro)},
      {r:'Esperado', v:fmt(f.esperado)},
      {r:'Contado', v:fmt(f.contado)},
      {r:'Fechado por', v:f.por||'—'},
      {r:'Fechado em', v:dataHoraBr(f.criadoEm)},
      {r:'Observação', v:f.obs, largo:true}
    ]
  };
});
