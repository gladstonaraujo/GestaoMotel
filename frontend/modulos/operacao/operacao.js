/* Módulo Operação
 * Vistorias de suítes, manutenção de terceiros e consumo do plantão.
 */

/* =========== VISTORIA DE SUÍTES =========== */
/* Estado do formulário (fonte da verdade da tela): resposta de cada pergunta e áreas já confirmadas.
 * Tudo começa "OK"; o inspetor só marca as exceções e confirma cada área. */
function estadoVistoria(){
  return AppEstado.ui.vistoriaForm || (AppEstado.ui.vistoriaForm={ itens:{}, confirmadas:[] });
}
function respostaVistoria(id){
  return estadoVistoria().itens[id] || {status:'ok', obs:''};
}

function linhaChecklistHTML(it){
  const r=respostaVistoria(it.id);
  const problema=r.status==='problema';
  // a linha inteira é o alvo do toque (48px): OK por padrão, um toque marca problema, outro desmarca
  return `<div class="linha-checklist${problema?' com-problema':''}" data-item="${esc(it.id)}" data-status="${r.status}">
    <button type="button" class="topo-item" aria-pressed="${problema}" data-click="marcarItemVistoria('${escArg(it.id)}','${escArg(problema?'ok':'problema')}')">
      <span class="vst-marca" aria-hidden="true"></span>
      <span class="nome-item">${esc(it.nome)}</span>
      <span class="vst-estado">${problema?'Problema':'OK'}</span>
    </button>
    <div class="detalhe-problema"${problema?'':' inert'}><div>
      <input type="text" value="${esc(r.obs)}" data-input="registrarObsItemVistoria('${escArg(it.id)}',this)" placeholder="O que houve? (ex.: mancha no lençol, controle sem pilha)" aria-label="Descrição do problema: ${esc(it.nome)}">
    </div></div>
  </div>`;
}

/* Grupos do formulário: uma área por categoria (vistoria completa) ou uma só (rápida). */
function gruposVistoriaAtuais(){
  const ativos=AppEstado.dados.itensVistoria.filter(it=>it.ativo!==false);
  if(modoVistoriaAtual()==='rapida'){
    return [{ id:'rapida', nome:'Início de plantão', itens:ativos.filter(it=>AppEstado.dados.itensVistoriaRapida.includes(it.id)) }];
  }
  return CATEGORIAS_VISTORIA.map(cat=>({ id:cat.id, nome:cat.nome, itens:ativos.filter(it=>it.categoria===cat.id) }))
    .filter(g=>g.itens.length);
}

function modoVistoriaAtual(){
  return (usuario && usuario.papel==='funcionario') ? 'rapida' : 'completa';
}

function montarChecklistVistoria(){
  const cont=document.getElementById('checklist-vistoria');
  if(!cont) return;
  const modo = modoVistoriaAtual();
  const estado=estadoVistoria();

  const aviso=document.getElementById('aviso-tipo-vistoria');
  const grupos=gruposVistoriaAtuais();
  if(aviso){
    const total=grupos.reduce((n,g)=>n+g.itens.length,0);
    aviso.textContent = modo==='rapida'
      ? `Vistoria rápida de início de plantão — ${total} itens essenciais.`
      : `${total} itens em ${grupos.length} áreas. Tudo começa como OK: toque só no que tiver problema e confirme cada área.`;
  }

  // confirmações de áreas que não existem mais (pergunta removida/categoria vazia) não contam
  estado.confirmadas=estado.confirmadas.filter(id=>grupos.some(g=>g.id===id));
  const primeiraPendente=grupos.find(g=>!estado.confirmadas.includes(g.id));

  cont.innerHTML = '<nav class="vistoria-progresso" id="vistoria-progresso" aria-label="Áreas da vistoria"></nav>' + grupos.map(g=>{
    const aberto = primeiraPendente ? g.id===primeiraPendente.id : false;
    return `<div class="grupo-checklist" data-grupo="${esc(g.id)}">
      <button type="button" class="titulo-grupo-checklist" aria-expanded="${aberto}" data-click="alternarGrupoChecklist('${escArg(g.id)}')">
        <span>${esc(g.nome)}</span>
        <span class="situacao-grupo"></span>
      </button>
      <div class="corpo-grupo-checklist${aberto?'':' oculto'}" id="corpo-grupo-${esc(g.id)}">
        ${g.itens.map(linhaChecklistHTML).join('')}
        <div class="rodape-grupo-checklist">
          <button type="button" class="btn-confirmar-area" data-click="confirmarAreaVistoria('${escArg(g.id)}')"></button>
        </div>
      </div>
    </div>`;
  }).join('');
  atualizarProgressoVistoria();
}

function alternarGrupoChecklist(grupoId){
  const corpo=document.getElementById('corpo-grupo-'+grupoId);
  if(!corpo) return;
  corpo.classList.toggle('oculto');
  corpo.parentNode.querySelector('.titulo-grupo-checklist').setAttribute('aria-expanded', !corpo.classList.contains('oculto'));
}

function marcarItemVistoria(itemId, status){
  const linha=document.querySelector(`.linha-checklist[data-item="${CSS.escape(itemId)}"]`);
  if(!linha) return;
  const resposta=estadoVistoria().itens[itemId] || (estadoVistoria().itens[itemId]={status:'ok', obs:''});
  resposta.status=status;
  const problema=status==='problema';
  linha.dataset.status=status;
  linha.classList.toggle('com-problema', problema);
  const botao=linha.querySelector('.topo-item');
  botao.setAttribute('aria-pressed', problema);
  botao.dataset.click=`marcarItemVistoria('${escArg(itemId)}','${problema?'ok':'problema'}')`;
  linha.querySelector('.vst-estado').textContent = problema ? 'Problema' : 'OK';
  const detalhe=linha.querySelector('.detalhe-problema');
  detalhe.inert=!problema;
  if(problema) setTimeout(()=>detalhe.querySelector('input').focus({preventScroll:false}), 30);
  // marcar de novo uma área já confirmada a reabre: a confirmação vale para o que foi visto
  const grupo=linha.closest('.grupo-checklist');
  const estado=estadoVistoria();
  if(grupo && estado.confirmadas.includes(grupo.dataset.grupo)) estado.confirmadas=estado.confirmadas.filter(id=>id!==grupo.dataset.grupo);
  atualizarProgressoVistoria();
  agendarRascunhoVistoria();
}

function registrarObsItemVistoria(itemId, input){
  const resposta=estadoVistoria().itens[itemId] || (estadoVistoria().itens[itemId]={status:'problema', obs:''});
  resposta.obs=input.value;
  agendarRascunhoVistoria();
}

// abre uma área (fechando nenhuma outra: o inspetor pode comparar) e leva até ela
function abrirAreaVistoria(grupoId, rolar=true){
  const corpo=document.getElementById('corpo-grupo-'+grupoId);
  if(!corpo) return;
  corpo.classList.remove('oculto');
  corpo.parentNode.querySelector('.titulo-grupo-checklist').setAttribute('aria-expanded','true');
  if(rolar) corpo.parentNode.scrollIntoView({behavior:'smooth', block:'start'});
}
function irParaAreaVistoria(grupoId){ abrirAreaVistoria(grupoId); }

// "Confirmar área": o inspetor declara que olhou tudo ali. Fecha a área e abre a próxima pendente.
function confirmarAreaVistoria(grupoId){
  const estado=estadoVistoria();
  if(!estado.confirmadas.includes(grupoId)) estado.confirmadas.push(grupoId);
  const grupos=gruposVistoriaAtuais();
  const corpo=document.getElementById('corpo-grupo-'+grupoId);
  if(corpo){ corpo.classList.add('oculto'); corpo.parentNode.querySelector('.titulo-grupo-checklist').setAttribute('aria-expanded','false'); }
  const proxima=grupos.find(g=>!estado.confirmadas.includes(g.id));
  if(proxima) abrirAreaVistoria(proxima.id);
  else document.getElementById('btn-salvar-vistoria')?.scrollIntoView({behavior:'smooth', block:'center'});
  atualizarProgressoVistoria();
  agendarRascunhoVistoria();
}

// resumo no topo, situação de cada área e liberação do botão Salvar
function atualizarProgressoVistoria(){
  const estado=estadoVistoria();
  const grupos=gruposVistoriaAtuais();
  let totalProblemas=0;
  grupos.forEach(g=>{
    const problemas=g.itens.filter(it=>respostaVistoria(it.id).status==='problema').length;
    totalProblemas+=problemas;
    const confirmada=estado.confirmadas.includes(g.id);
    const bloco=document.querySelector(`.grupo-checklist[data-grupo="${CSS.escape(g.id)}"]`);
    if(!bloco) return;
    bloco.classList.toggle('confirmada', confirmada);
    const situacao=bloco.querySelector('.situacao-grupo');
    situacao.className='situacao-grupo'+(confirmada?' ok':'')+(problemas?' com-problema':'');
    situacao.textContent = (confirmada?'✓ Confirmada':'Pendente') + (problemas?` · ${problemas} problema${problemas>1?'s':''}`:'');
    const botao=bloco.querySelector('.btn-confirmar-area');
    botao.disabled=confirmada;
    botao.textContent = confirmada ? 'Área confirmada ✓'
      : problemas ? `Confirmar ${g.nome} (${problemas} problema${problemas>1?'s':''})` : `Tudo certo em ${g.nome} — confirmar`;
  });

  const confirmadas=grupos.filter(g=>estado.confirmadas.includes(g.id)).length;
  const pendentes=grupos.filter(g=>!estado.confirmadas.includes(g.id));
  const pct=grupos.length?Math.round(confirmadas/grupos.length*100):0;
  const progresso=document.getElementById('vistoria-progresso');
  if(progresso){
    // chips só quando há mais de uma área; cada chip leva até a área
    const chips = grupos.length>1 ? '<div class="vst-chips">'+grupos.map(g=>{
      const ok=estado.confirmadas.includes(g.id);
      const probs=g.itens.filter(it=>respostaVistoria(it.id).status==='problema').length;
      return `<button type="button" class="vst-chip${ok?' ok':''}${probs?' com-problema':''}" data-click="irParaAreaVistoria('${escArg(g.id)}')">
        <i class="vst-chip-marca" aria-hidden="true">${ok?'✓':''}</i><span>${esc(g.nome)}</span>${probs?`<b>${probs}</b>`:''}</button>`;
    }).join('')+'</div>' : '';
    progresso.innerHTML = chips + `<div class="vistoria-trilho"><div class="vistoria-preenche" style="width:${pct}%"></div></div>`;
  }
  atualizarBloqueioVistoria();
  const salvar=document.getElementById('btn-salvar-vistoria');
  const dica=document.getElementById('aviso-confirmar-vistoria');
  if(salvar) salvar.classList.toggle('pronto', pendentes.length===0);
  if(dica){
    const partes=[`<strong>${confirmadas} de ${grupos.length}</strong> ${grupos.length>1?'áreas confirmadas':'área confirmada'}`];
    if(totalProblemas) partes.push(`<span class="txt-problema">${totalProblemas} problema${totalProblemas>1?'s':''}</span>`);
    dica.innerHTML=partes.join(' · ');
  }
  // fotos só entram em cena quando há problema marcado (e quem pode anexar)
  const blocoFoto=document.getElementById('bloco-foto-vistoria');
  if(blocoFoto && usuario){
    const pode=usuario.papel==='admin' || usuario.papel==='gerente';
    blocoFoto.classList.toggle('oculto', !(pode && totalProblemas>0));
  }
}

/* =========== RASCUNHO (guardado neste aparelho, por unidade) =========== */
const VALIDADE_RASCUNHO_VISTORIA_MS = 24*60*60*1000;
let temporizadorRascunhoVistoria=null;

function chaveRascunhoVistoria(){
  // a unidade do formulário (não a do seletor, que pode ter acabado de mudar)
  return `vistoria-rascunho:${usuario?usuario.id:''}:${AppEstado.ui.vistoriaUnidade||unidadeAtual()}`;
}

// o checklist só libera depois de informar a suíte: a vistoria é sempre "de uma suíte"
function atualizarBloqueioVistoria(){
  const cont=document.getElementById('checklist-vistoria');
  const campo=document.getElementById('fv-suite');
  if(!cont || !campo) return;
  const bloqueado=!campo.value.trim();
  cont.inert=bloqueado;
  cont.classList.toggle('bloqueado', bloqueado);
  document.getElementById('aviso-suite-vistoria')?.classList.toggle('oculto', !bloqueado);
}

function agendarRascunhoVistoria(){
  atualizarBloqueioVistoria();
  // qualquer ajuste do inspetor apaga um aviso de erro que já foi atendido (o de sucesso fica)
  const aviso=document.getElementById('msg-vistoria');
  if(aviso && aviso.style.color==='var(--saida)') aviso.textContent='';
  clearTimeout(temporizadorRascunhoVistoria);
  temporizadorRascunhoVistoria=setTimeout(salvarRascunhoVistoria, 400);
}

function salvarRascunhoVistoria(){
  if(!usuario) return;
  const estado=estadoVistoria();
  const suite=document.getElementById('fv-suite').value;
  const obs=document.getElementById('fv-obs').value;
  const houveMarcas=estado.confirmadas.length || Object.values(estado.itens).some(r=>r.status==='problema');
  try{
    if(!suite.trim() && !obs.trim() && !houveMarcas){ localStorage.removeItem(chaveRascunhoVistoria()); return; }
    localStorage.setItem(chaveRascunhoVistoria(), JSON.stringify({
      modo:modoVistoriaAtual(), suite, turno:document.getElementById('fv-turno').value, obs,
      itens:estado.itens, confirmadas:estado.confirmadas, salvoEm:Date.now()
    }));
  }catch(e){ /* armazenamento cheio ou bloqueado: o formulário segue funcionando sem rascunho */ }
}

// carrega o rascunho da unidade atual para o estado e para os campos; devolve true se havia um
function restaurarRascunhoVistoria(){
  AppEstado.ui.vistoriaForm={ itens:{}, confirmadas:[] };
  const aviso=document.getElementById('aviso-rascunho-vistoria');
  if(aviso) aviso.classList.add('oculto');
  let rascunho=null;
  try{ rascunho=JSON.parse(localStorage.getItem(chaveRascunhoVistoria())||'null'); }catch(e){ rascunho=null; }
  if(!rascunho || rascunho.modo!==modoVistoriaAtual() || Date.now()-rascunho.salvoEm>VALIDADE_RASCUNHO_VISTORIA_MS){
    const turno=document.getElementById('fv-turno');
    if(turno) turno.value=turnoAtual();   // sugere o turno de agora; a pessoa só troca se precisar
    return false;
  }
  AppEstado.ui.vistoriaForm={ itens:rascunho.itens||{}, confirmadas:rascunho.confirmadas||[] };
  document.getElementById('fv-suite').value=rascunho.suite||'';
  document.getElementById('fv-turno').value=rascunho.turno||'dia';
  document.getElementById('fv-obs').value=rascunho.obs||'';
  if(aviso){
    const hora=new Date(rascunho.salvoEm).toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'});
    document.getElementById('texto-rascunho-vistoria').textContent=
      `Rascunho recuperado${rascunho.suite?` (suíte ${rascunho.suite})`:''}, salvo às ${hora}. As fotos não são guardadas no rascunho.`;
    aviso.classList.remove('oculto');
  }
  return true;
}

function descartarRascunhoVistoria(){
  try{ localStorage.removeItem(chaveRascunhoVistoria()); }catch(e){}
  document.getElementById('fv-suite').value='';
  document.getElementById('fv-obs').value='';
  AppEstado.ui.vistoriaForm={ itens:{}, confirmadas:[] };
  document.getElementById('aviso-rascunho-vistoria').classList.add('oculto');
  montarChecklistVistoria();
}

function prevejaFotoVistoria(input){
  const arquivos=[...(input.files||[])];
  arquivos.forEach(arq=>{
    if(!arq.type.startsWith('image/')) return;
    const leitor=new FileReader();
    leitor.onload = e=>{
      AppEstado.ui.fotosPendentesVistoria.push({dataUrl:e.target.result, nome:arq.name});
      renderizarFotosPendentesVistoria();
    };
    leitor.readAsDataURL(arq);
  });
  input.value='';
}
function removerFotoVistoria(idx){
  AppEstado.ui.fotosPendentesVistoria.splice(idx,1);
  renderizarFotosPendentesVistoria();
}
function renderizarFotosPendentesVistoria(){
  document.getElementById('fotos-pendentes-vistoria').innerHTML = AppEstado.ui.fotosPendentesVistoria.map((f,i)=>
    `<div class="foto-anexada"><img src="${esc(f.dataUrl)}" alt=""><button type="button" data-click="removerFotoVistoria(${i})">×</button></div>`
  ).join('');
  document.getElementById('vistoria-fotos-vazia').classList.toggle('oculto', AppEstado.ui.fotosPendentesVistoria.length>0);
}

async function salvarVistoria(){
  const suite=document.getElementById('fv-suite').value.trim();
  const turno=document.getElementById('fv-turno').value;
  const observacaoGeral=document.getElementById('fv-obs').value.trim();
  const msg=document.getElementById('msg-vistoria');

  if(!suite){
    msg.style.color='var(--saida)';
    msg.textContent='Informe o número ou nome da suíte.';
    const campo=document.getElementById('fv-suite');
    campo.scrollIntoView({behavior:'smooth', block:'center'});
    campo.focus({preventScroll:true});
    return;
  }

  const pendentes=gruposVistoriaAtuais().filter(g=>!estadoVistoria().confirmadas.includes(g.id));
  if(pendentes.length){
    // em vez de só reclamar, leva a pessoa até a primeira área que falta
    msg.style.color='var(--saida)';
    msg.textContent='Falta confirmar: '+pendentes.map(g=>g.nome).join(', ')+'.';
    abrirAreaVistoria(pendentes[0].id);
    return;
  }

  const tipoVistoria = modoVistoriaAtual();
  const itens = [...document.querySelectorAll('#checklist-vistoria .linha-checklist')].map(linha=>{
    const id=linha.dataset.item;
    const def=AppEstado.dados.itensVistoria.find(it=>it.id===id);
    const status=linha.dataset.status||'ok';
    const obs = status==='problema' ? linha.querySelector('.detalhe-problema input').value.trim() : '';
    return {id, nome:def?def.nome:id, status, obs};
  });

  const problemas=itens.filter(i=>i.status==='problema');
  const podeAnexarFoto = usuario.papel==='admin' || usuario.papel==='gerente';
  if(problemas.length && podeAnexarFoto && AppEstado.ui.fotosPendentesVistoria.length===0){
    msg.style.color='var(--saida)';
    msg.textContent='Foto obrigatória: anexe ao menos uma foto, já que foi marcado "Problema" em '+problemas.length+' item(ns).';
    document.getElementById('bloco-foto-vistoria').scrollIntoView({behavior:'smooth', block:'center'});
    return;
  }

  try{
    await api('/vistorias', { method:'POST', body: JSON.stringify({
      unidade_id: unidadeAtual(), suite, data: dataAtual(), turno, tipo_vistoria: tipoVistoria,
      observacao_geral: observacaoGeral || null,
      itens: itens.map(i=>({id:i.id, status:i.status, observacao:i.obs||null})),
      fotos_url: await Promise.all(AppEstado.ui.fotosPendentesVistoria.map(f=>enviarFoto(f.dataUrl)))
    }) });
    await recarregarVistorias();
  }catch(e){
    msg.style.color='var(--saida)';
    msg.textContent=e.message;
    return;
  }

  clearTimeout(temporizadorRascunhoVistoria);
  try{ localStorage.removeItem(chaveRascunhoVistoria()); }catch(e){}
  document.getElementById('fv-suite').value='';
  document.getElementById('fv-obs').value='';
  document.getElementById('aviso-rascunho-vistoria').classList.add('oculto');
  AppEstado.ui.vistoriaForm={ itens:{}, confirmadas:[] };
  AppEstado.ui.fotosPendentesVistoria=[];
  renderizarFotosPendentesVistoria();
  montarChecklistVistoria();
  window.scrollTo({top:0, behavior:'smooth'});
  msg.style.color='var(--entrada)';
  msg.textContent = problemas.length
    ? `Vistoria da suíte ${suite} salva com ${problemas.length} problema(s) sinalizado(s).`
    : `Vistoria da suíte ${suite} salva — tudo certo.`;
  setTimeout(()=>{ msg.textContent=''; },5000);
  desenharVistorias();
}

function desenharDashboardFuncionarioVistoria(){
  const painel=document.getElementById('painel-dashboard-funcionario-vistoria');
  const podeVer = usuario.papel==='gerente';
  if(painel) painel.classList.toggle('oculto', !podeVer);
  if(!podeVer) return;

  const un=unidadeAtual();
  const lista=AppEstado.dados.vistorias.filter(v=>v.unidade===un && noPeriodoDoPainel(v.data));

  document.getElementById('sub-dashboard-funcionario-vistoria').textContent =
    `${nomeUnidade(un)} · ${rotuloPeriodoDoPainel()}, por quem fez a vistoria`;

  const porPessoa={};
  lista.forEach(v=>{
    const p=porPessoa[v.feitoPor] || (porPessoa[v.feitoPor]={total:0, comProblema:0, ultima:v.data});
    p.total++;
    if(v.itens.some(i=>i.status==='problema')) p.comProblema++;
    if(v.data>p.ultima) p.ultima=v.data;
  });

  const linhas=Object.entries(porPessoa).sort((a,b)=>b[1].total-a[1].total);
  document.getElementById('tab-dashboard-funcionario-vistoria').innerHTML = linhas.length
    ? linhas.map(([nome,p])=>`
      <tr>
        <td>${esc(nome)}</td>
        <td class="n num">${p.total}</td>
        <td class="n verde num">${p.total-p.comProblema}</td>
        <td class="n vermelho num">${p.comProblema}</td>
        <td class="n">${dataBr(p.ultima)}</td>
      </tr>`).join('')
    : '<tr><td colspan="5" class="vazio">Nenhuma vistoria registrada nesta unidade no período.</td></tr>';
}

/* registra as listas filtráveis desta tela (usado pelas barras clicáveis e pelo chip de filtro) */
registrarListaDaTela('vistoria','historico',()=>desenharHistoricoVistorias());
registrarListaDaTela('manutencao','chamados',()=>desenharListaManutencao());
registrarListaDaTela('consumo','registros',()=>desenharListaConsumo());

/* =========== TELA DE VISTORIA: análise e histórico =========== */
function abasVistoriaDisponiveis(){
  return usuario && (usuario.papel==='admin' || usuario.papel==='gerente');   // quem vê a aba Análise
}

function categoriaDoItemVistoria(itemId){
  const def=AppEstado.dados.itensVistoria.find(it=>it.id===itemId);
  return def ? def.categoria : null;
}
function nomeDoItemVistoria(itemId, padrao){
  const def=AppEstado.dados.itensVistoria.find(it=>it.id===itemId);
  return def ? def.nome : (padrao||itemId);
}

function desenharDashboardVistoria(){
  desenharDashboardFuncionarioVistoria();
  const painel=document.getElementById('painel-dashboard-vistoria');
  const podeVer = usuario.papel==='admin';
  if(painel) painel.classList.toggle('oculto', !podeVer);
  if(!podeVer) return;

  const un=unidadeAtual();
  const lista=AppEstado.dados.vistorias.filter(v=>v.unidade===un && noPeriodoDoPainel(v.data));
  const total=lista.length;
  const comProblema=lista.filter(v=>v.itens.some(i=>i.status==='problema')).length;
  const pctOk = total ? Math.round(((total-comProblema)/total)*100)+'%' : '—';
  const suitesDistintas = new Set(lista.map(v=>v.suite)).size;
  const totalFotos = lista.reduce((n,v)=>n+(v.fotos?v.fotos.length:0),0);
  const rapidas = lista.filter(v=>v.tipoVistoria==='rapida').length;

  document.getElementById('sub-dashboard-vistoria').textContent = `${nomeUnidade(un)} · ${rotuloPeriodoDoPainel()}`;
  document.getElementById('grade-stats-vistoria').innerHTML =
      statTelaHTML(total,'vistorias')
    + statTelaHTML(pctOk,'sem problema', total&&!comProblema?'bom':'')
    + statTelaHTML(comProblema,'com problema', comProblema?'ruim':'')
    + statTelaHTML(suitesDistintas,'suítes')
    + statTelaHTML(rapidas,'rápidas','mudo')
    + statTelaHTML(totalFotos,totalFotos===1?'foto':'fotos','mudo');

  const porItem={}, porCategoria={}, porSuite={};
  lista.forEach(v=>v.itens.filter(i=>i.status==='problema').forEach(i=>{
    const item=porItem[i.id] || (porItem[i.id]={chave:i.id, nome:nomeDoItemVistoria(i.id,i.nome), valor:0});
    item.valor++;
    const cat=categoriaDoItemVistoria(i.id);
    if(cat) porCategoria[cat]=(porCategoria[cat]||0)+1;
    porSuite[v.suite]=(porSuite[v.suite]||0)+1;
  }));
  const ordenar=(a,b)=>b.valor-a.valor;
  document.getElementById('ranking-problemas-vistoria').innerHTML = rankingFiltroHTML('vistoria',
    Object.values(porItem).sort(ordenar).slice(0,5), 'item', 'Nenhum problema no período.');
  document.getElementById('ranking-categoria-vistoria').innerHTML = rankingFiltroHTML('vistoria',
    CATEGORIAS_VISTORIA.map(c=>({chave:c.id, nome:c.nome, valor:porCategoria[c.id]||0})).filter(c=>c.valor>0).sort(ordenar),
    'categoria', 'Nenhum problema no período.');
  document.getElementById('ranking-suites-vistoria').innerHTML = rankingFiltroHTML('vistoria',
    Object.entries(porSuite).map(([suite,valor])=>({chave:suite, nome:'Suíte '+suite, valor})).sort(ordenar).slice(0,5),
    'suite', 'Nenhuma suíte com problema.');

  const ultimas = lista.filter(v=>v.itens.some(i=>i.status==='problema'))
    .slice().sort((a,b)=> a.data<b.data?1:-1).slice(0,8);
  document.getElementById('tab-ultimas-problemas-vistoria').innerHTML = ultimas.length
    ? ultimas.map(v=>{
        const qtd=v.itens.filter(i=>i.status==='problema').length;
        return `<tr class="linha-detalhe" tabindex="0" data-click="abrirDetalhe('vistoria', '${escArg(v.id)}')">
          <td>${dataBr(v.data)}</td>
          <td>${esc(v.suite)}</td>
          <td><span class="selo ${v.turno}">${v.turno==='dia'?'Dia':'Noite'}</span></td>
          <td>${esc(v.feitoPor)}</td>
          <td>${v.tipoVistoria==='rapida'?'Rápida':'Completa'}</td>
          <td class="n vermelho num">${qtd}</td>
        </tr>`;
      }).join('')
    : '<tr><td colspan="6" class="vazio">Nenhuma vistoria com problema no período.</td></tr>';

  const alertas=calcularAlertasVistoria(un);
  document.getElementById('vst-n-recorrentes').textContent = alertas.length || '';
  document.getElementById('vst-n-analise').textContent = alertas.length || '';
  document.getElementById('alertas-prioridade-vistoria').innerHTML = alertas.length
    ? alertas.map(a=>`<button type="button" class="tl-alerta" title="Ver as vistorias desta suíte" data-click="filtrarTela('vistoria','suite','${escArg(String(a.suite))}')">
        <span class="selo-alerta atipico">Prioridade</span>
        <span class="tl-alerta-txt"><strong>${esc(a.item)} — Suíte ${esc(a.suite)}</strong><small>${esc(a.motivo)}</small></span>
      </button>`).join('')
    : '<div class="vazio">Nenhum problema recorrente no momento.</div>';

  mudarSubTela('vistoria', estadoTela('vistoria').sub||'rankings');
}

function atualizarVisibilidadeFotoVistoria(){
  if(!usuario) return;
  const pode = usuario.papel==='admin' || usuario.papel==='gerente';
  if(!pode){
    AppEstado.ui.fotosPendentesVistoria=[];
    renderizarFotosPendentesVistoria();
  }
  atualizarProgressoVistoria();
}

function calcularAlertasVistoria(un){
  const desde=diaMenos(29);
  const comProblema=AppEstado.dados.vistorias.filter(v=>v.unidade===un && v.data>=desde && v.itens.some(i=>i.status==='problema'));
  const grupos={};
  comProblema.forEach(v=>{
    v.itens.filter(i=>i.status==='problema').forEach(i=>{
      const chave=i.id+'|'+v.suite;
      (grupos[chave]=grupos[chave]||[]).push({data:v.data, obs:i.obs, nome:i.nome, suite:v.suite});
    });
  });
  const alertas=[];
  Object.values(grupos).forEach(g=>{
    if(g.length>=2){
      alertas.push({
        item:g[0].nome, suite:g[0].suite, quantidade:g.length,
        motivo:`"${g[0].nome}" reportado como problema na suíte ${g[0].suite}, ${g.length} vezes nos últimos 30 dias — recomenda-se manutenção com prioridade.`
      });
    }
  });
  return alertas.sort((a,b)=>b.quantidade-a.quantidade);
}

function passaFiltroVistoria(v){
  const f=estadoTela('vistoria').filtro;
  if(!f) return true;
  const problemas=v.itens.filter(i=>i.status==='problema');
  if(f.tipo==='suite') return String(v.suite)===f.valor;
  if(f.tipo==='item') return problemas.some(i=>i.id===f.valor);
  if(f.tipo==='categoria') return problemas.some(i=>categoriaDoItemVistoria(i.id)===f.valor);
  return true;
}
function rotuloFiltroVistoria(f){
  if(f.tipo==='suite') return 'Suíte '+f.valor;
  if(f.tipo==='item') return nomeDoItemVistoria(f.valor);
  const cat=CATEGORIAS_VISTORIA.find(c=>c.id===f.valor);
  return cat ? cat.nome : f.valor;
}

function desenharHistoricoVistorias(){
  const un=unidadeAtual();
  const todas=AppEstado.dados.vistorias
    .filter(v=>v.unidade===un && noPeriodoDoPainel(v.data) && v.itens.some(i=>i.status==='problema'))
    .slice().sort((a,b)=> a.data<b.data?1:a.data>b.data?-1:0);
  const estado=estadoTela('vistoria');
  const lista=todas.filter(passaFiltroVistoria);

  document.getElementById('vst-n-historico').textContent = todas.length || '';
  document.getElementById('sub-vistorias').textContent =
    `${nomeUnidade(un)} · ${rotuloPeriodoDoPainel()} · ${lista.length} ${lista.length===1?'vistoria':'vistorias'} com problema`;

  document.getElementById('lista-vistorias').innerHTML = lista.length ? lista.slice(0,estado.limite).map(v=>{
    const problemas=v.itens.filter(i=>i.status==='problema');
    const resumo=problemas.slice(0,2).map(p=>p.nome).join(' · ')+(problemas.length>2?` +${problemas.length-2}`:'');
    const fotos=v.fotos&&v.fotos.length ? `<span class="vst-linha-fotos">${v.fotos.length} ${v.fotos.length===1?'foto':'fotos'}</span>` : '';
    return `<div class="vst-linha linha-detalhe" tabindex="0" role="button" data-click="abrirDetalhe('vistoria', '${escArg(v.id)}')">
      <span class="vst-linha-suite">Suíte ${esc(v.suite)}</span>
      <span class="vst-linha-quando">${dataBr(v.data)} · ${v.turno==='dia'?'Dia':'Noite'}${v.tipoVistoria==='rapida'?' · rápida':''} · ${esc(v.feitoPor)}</span>
      <span class="vst-linha-problemas">${esc(resumo)}</span>
      <span class="vst-linha-fim">${fotos}<span class="selo-status atrasado">${problemas.length}</span></span>
    </div>`;
  }).join('') : `<div class="vazio">${estado.filtro?'Nenhuma vistoria com esse filtro no período.':'Nenhuma vistoria com problema no período.'}</div>`;
  desenharControlesDaLista('vistoria', estado.filtro?rotuloFiltroVistoria(estado.filtro):'', lista.length);
}

function desenharVistorias(){
  atualizarVisibilidadeFotoVistoria();
  desenharDashboardVistoria();
  const unidade=unidadeAtual();
  if(AppEstado.ui.vistoriaUnidade!==unidade){
    // primeira abertura ou troca de unidade: guarda o que estava sendo preenchido e carrega o rascunho da nova
    if(AppEstado.ui.vistoriaUnidade) salvarRascunhoVistoria();
    AppEstado.ui.vistoriaUnidade=unidade;
    estadoTela('vistoria').filtro=null;
    restaurarRascunhoVistoria();
    AppEstado.ui.checklistVistoriaDesatualizado=false;
    montarChecklistVistoria();
  }else if(AppEstado.ui.checklistVistoriaDesatualizado){
    // o diretor mudou as perguntas no Sistema: remonta a lista; as marcações ficam no estado e voltam
    AppEstado.ui.checklistVistoriaDesatualizado=false;
    montarChecklistVistoria();
  }
  desenharHistoricoVistorias();
  document.getElementById('tl-vistoria-aba-analise').classList.toggle('oculto', !abasVistoriaDisponiveis());
  mudarAbaTela('vistoria', estadoTela('vistoria').aba||'registrar');
}

/* =========== MANUTENÇÃO DE TERCEIROS =========== */
function nomeServicoManutencao(s){
  return {maquina_lavar:'Máquina de lavar', maquina_secar:'Máquina de secar', maquina_passar:'Máquina de passar',
    camera:'Câmera', banheira:'Banheira', ar_condicionado:'Ar condicionado', internet:'Internet', outros:'Outros'}[s] || s;
}

async function salvarManutencao(){
  const servico=document.getElementById('fm-servico').value;
  const suite=document.getElementById('fm-suite').value.trim();
  const especificacao=document.getElementById('fm-especificacao').value.trim();
  const prestador=document.getElementById('fm-prestador').value.trim();
  const msg=document.getElementById('msg-manutencao');

  if(!especificacao || !prestador){
    msg.style.color='var(--saida)';
    msg.textContent='Preencha a especificação do serviço e o prestador.';
    return;
  }

  try{
    await api('/manutencao', { method:'POST', body: JSON.stringify({
      unidade_id: unidadeAtual(), servico, especificacao, prestador, suite: suite||null
    }) });
    await recarregarManutencoes();
  }catch(e){
    msg.style.color='var(--saida)';
    msg.textContent=e.message;
    return;
  }

  document.getElementById('fm-suite').value='';
  document.getElementById('fm-especificacao').value='';
  document.getElementById('fm-prestador').value='';
  msg.style.color='var(--entrada)';
  msg.textContent='Chamado registrado.';
  setTimeout(()=>{ msg.textContent=''; },4000);
  desenharManutencao();
}

async function excluirManutencao(id){
  if(!await confirmarAcao('Excluir esse chamado?')) return;
  const m=AppEstado.dados.manutencoes.find(x=>x.id===id);
  if(!m) return;
  try{
    await api('/manutencao/'+id, { method:'DELETE' });
  }catch(e){
    avisar(e.message);
    return;
  }
  registrarExclusao('Manutenção de terceiros', `${nomeServicoManutencao(m.servico)} — ${m.especificacao}${m.suite?' (suíte '+m.suite+')':''}`, m.unidade);
  await recarregarManutencoes();
  desenharManutencao();
}

// critério de alerta: mesmo serviço na mesma unidade — 2+ vezes em 30 dias (com ou sem suíte igual, mas destaca se a suíte bater também)
function calcularAlertasManutencao(un){
  const desde=diaMenos(29);
  const lista=AppEstado.dados.manutencoes.filter(m=>m.unidade===un && m.registradoEm>=desde);
  const grupos={};
  lista.forEach(m=>{
    const chave=m.servico+'|'+(m.suite||'sem-suite');
    (grupos[chave]=grupos[chave]||[]).push(m);
  });
  const alertas=[];
  Object.values(grupos).forEach(g=>{
    if(g.length>=2){
      alertas.push({
        servico:g[0].servico, suite:g[0].suite, quantidade:g.length,
        motivo:`${nomeServicoManutencao(g[0].servico)}${g[0].suite?' na suíte '+g[0].suite:''} chamado ${g.length} vezes nos últimos 30 dias — recomenda-se manutenção com prioridade.`
      });
    }
  });
  return alertas.sort((a,b)=>b.quantidade-a.quantidade);
}

// Dia do plantão (08h às 08h, horário de Belém) de um carimbo de hora: um chamado feito de madrugada
// pertence ao plantão do dia anterior, como no servidor — assim ele cai no período do painel.
const formatadorDiaPlantao=new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Belem'});
function diaDoPlantaoDe(carimbo){
  const t=new Date(carimbo);
  if(isNaN(t)) return String(carimbo||'').slice(0,10);
  return formatadorDiaPlantao.format(new Date(t.getTime()-8*60*60*1000));
}

function passaFiltroManutencao(m){
  const f=estadoTela('manutencao').filtro;
  if(!f) return true;
  if(f.tipo==='servico') return m.servico===f.valor;
  if(f.tipo==='suite') return String(m.suite||'')===f.valor;
  return true;
}
function rotuloFiltroManutencao(f){
  return f.tipo==='suite' ? 'Suíte '+f.valor : nomeServicoManutencao(f.valor);
}

function desenharDashboardManutencao(){
  const painel=document.getElementById('painel-dashboard-manutencao');
  if(!painel || !usuario) return;
  const podeVer = podeVerDashboardsUsuario(usuario);
  painel.classList.toggle('oculto', !podeVer);
  document.getElementById('tl-manutencao-aba-analise').classList.toggle('oculto', !podeVer);
  if(!podeVer) return;

  const un=unidadeAtual();
  const lista=AppEstado.dados.manutencoes.filter(m=>m.unidade===un && noPeriodoDoPainel(diaDoPlantaoDe(m.registradoEm)));
  const suitesDistintas=new Set(lista.filter(m=>m.suite).map(m=>m.suite)).size;
  const alertas=calcularAlertasManutencao(un);

  document.getElementById('sub-dashboard-manutencao').textContent = `${nomeUnidade(un)} · ${rotuloPeriodoDoPainel()}`;
  document.getElementById('grade-stats-manutencao').innerHTML =
      statTelaHTML(lista.length,'chamados')
    + statTelaHTML(suitesDistintas,'suítes atendidas')
    + statTelaHTML(alertas.length,'alertas de prioridade', alertas.length?'ruim':'bom');

  const porServico={}, porSuite={};
  lista.forEach(m=>{
    const s=porServico[m.servico] || (porServico[m.servico]={chave:m.servico, nome:nomeServicoManutencao(m.servico), valor:0});
    s.valor++;
    if(m.suite) porSuite[m.suite]=(porSuite[m.suite]||0)+1;
  });
  const ordenar=(a,b)=>b.valor-a.valor;
  document.getElementById('ranking-servico-manutencao').innerHTML = rankingFiltroHTML('manutencao',
    Object.values(porServico).sort(ordenar).slice(0,6), 'servico', 'Nenhum chamado no período.', 'neutra');
  document.getElementById('ranking-suite-manutencao').innerHTML = rankingFiltroHTML('manutencao',
    Object.entries(porSuite).map(([suite,valor])=>({chave:suite, nome:'Suíte '+suite, valor})).sort(ordenar).slice(0,6),
    'suite', 'Nenhum chamado em suíte no período.', 'neutra');

  document.getElementById('man-n-recorrentes').textContent = alertas.length || '';
  document.getElementById('man-n-analise').textContent = alertas.length || '';
  document.getElementById('alertas-manutencao').innerHTML = alertas.length
    ? alertas.map(a=>`<button type="button" class="tl-alerta" title="Ver os chamados deste serviço" data-click="filtrarTela('manutencao','servico','${escArg(a.servico)}')">
        <span class="selo-alerta atipico">Prioridade</span>
        <span class="tl-alerta-txt"><strong>${esc(nomeServicoManutencao(a.servico))}${esc(a.suite?' — Suíte '+a.suite:'')}</strong><small>${esc(a.motivo)}</small></span>
      </button>`).join('')
    : '<div class="vazio">Nenhum alerta de prioridade no momento.</div>';

  mudarSubTela('manutencao', estadoTela('manutencao').sub||'rankings');
}

function desenharListaManutencao(){
  const un=unidadeAtual();
  const estado=estadoTela('manutencao');
  const todas=AppEstado.dados.manutencoes.filter(m=>m.unidade===un && noPeriodoDoPainel(diaDoPlantaoDe(m.registradoEm)))
    .slice().sort((a,b)=> a.registradoEm<b.registradoEm?1:-1);
  const lista=todas.filter(passaFiltroManutencao);

  document.getElementById('man-n-chamados').textContent = todas.length || '';
  document.getElementById('sub-manutencao').textContent =
    `${nomeUnidade(un)} · ${rotuloPeriodoDoPainel()} · ${lista.length} ${lista.length===1?'chamado':'chamados'}`;
  document.getElementById('lista-manutencao').innerHTML = lista.length ? lista.slice(0,estado.limite).map(m=>{
    const suiteTxt=m.suite?'Suíte '+m.suite:'';
    return `<div class="man-linha linha-detalhe" tabindex="0" role="button" data-click="abrirDetalhe('manutencao', '${escArg(m.id)}')">
      <span class="man-linha-data">${dataBr(diaDoPlantaoDe(m.registradoEm))}</span>
      <span class="man-linha-servico">${esc(nomeServicoManutencao(m.servico))}</span>
      <span class="man-linha-desc">${esc(m.especificacao)} · ${esc(m.prestador)}</span>
      <span class="man-linha-suite">${esc(suiteTxt)}</span>
      <button class="btn-mini" data-click="excluirManutencao('${escArg(m.id)}')">Excluir</button>
    </div>`;
  }).join('')
    : `<div class="vazio">${estado.filtro?'Nenhum chamado com esse filtro no período.':'Nenhum chamado registrado nesta unidade no período.'}</div>`;
  desenharControlesDaLista('manutencao', estado.filtro?rotuloFiltroManutencao(estado.filtro):'', lista.length);
}

function desenharManutencao(){
  desenharDashboardManutencao();
  desenharListaManutencao();
  mudarAbaTela('manutencao', estadoTela('manutencao').aba||'registrar');
}

/* =========== CONSUMO DO PLANTÃO =========== */
function ajustarQtdConsumo(delta){
  const campo=document.getElementById('fcp-quantidade');
  const atual=parseInt(campo.value,10)||1;
  campo.value=Math.max(1, atual+delta);
}

function adicionarItemConsumoPlantao(){
  const produto=document.getElementById('fcp-produto').value.trim();
  const quantidade=parseInt(document.getElementById('fcp-quantidade').value,10);
  const msg=document.getElementById('msg-consumo-plantao');

  if(!produto || !quantidade || quantidade<=0){
    msg.style.color='var(--saida)';
    msg.textContent='Informe o produto e uma quantidade maior que zero.';
    return;
  }
  AppEstado.ui.itensConsumoPendente.push({produto, quantidade});
  document.getElementById('fcp-produto').value='';
  document.getElementById('fcp-quantidade').value='1';
  document.getElementById('fcp-produto').focus();
  msg.textContent='';
  renderizarItensConsumoPendente();
}

function removerItemConsumoPendente(idx){
  AppEstado.ui.itensConsumoPendente.splice(idx,1);
  renderizarItensConsumoPendente();
}

function renderizarItensConsumoPendente(){
  const container = document.getElementById('lista-itens-consumo-pendente');
  if(!container) return;
  const lista = AppEstado.ui.itensConsumoPendente || [];
  container.innerHTML = lista.map((it,i)=>`
    <div class="item-pendente">
      <div class="item-info">
        <span class="item-tag-qtd">${it.quantidade}x</span>
        <strong>${esc(it.produto)}</strong>
      </div>
      <button type="button" data-click="removerItemConsumoPendente(${i})" title="Remover item">Remover</button>
    </div>`).join('');
}

async function salvarConsumoPlantao(){
  const turno=document.getElementById('fcp-turno').value;
  const msg=document.getElementById('msg-consumo-plantao');

  if(!AppEstado.ui.itensConsumoPendente.length){
    msg.style.color='var(--saida)';
    msg.textContent='Adicione pelo menos um item antes de salvar.';
    return;
  }

  try{
    await api('/consumo-plantao', { method:'POST', body: JSON.stringify({
      unidade_id: unidadeAtual(), turno, data: dataAtual(), itens: AppEstado.ui.itensConsumoPendente
    }) });
    await recarregarConsumosPlantao();
  }catch(e){
    msg.style.color='var(--saida)';
    msg.textContent=e.message;
    return;
  }

  AppEstado.ui.itensConsumoPendente=[];
  renderizarItensConsumoPendente();
  msg.style.color='var(--entrada)';
  msg.textContent='Registro do plantão salvo.';
  setTimeout(()=>{ msg.textContent=''; },4000);
  desenharConsumoPlantao();
}

async function excluirConsumoPlantao(id){
  if(!await confirmarAcao('Excluir esse registro?')) return;
  const c=AppEstado.dados.consumosPlantao.find(x=>x.id===id);
  if(!c) return;
  try{
    await api('/consumo-plantao/'+id, { method:'DELETE' });
  }catch(e){
    avisar(e.message);
    return;
  }
  registrarExclusao('Consumo do plantão', `${dataBr(c.data)} — ${c.itens.map(it=>`${it.quantidade}x ${it.produto}`).join(', ')}`, c.unidade);
  await recarregarConsumosPlantao();
  desenharConsumoPlantao();
}

function passaFiltroConsumo(c){
  const f=estadoTela('consumo').filtro;
  if(!f) return true;
  if(f.tipo==='produto') return c.itens.some(it=>it.produto===f.valor);
  return true;
}

function desenharDashboardConsumoPlantao(){
  const painel=document.getElementById('painel-dashboard-consumo-plantao');
  if(!painel || !usuario) return;
  const podeVer = podeVerDashboardsUsuario(usuario);
  painel.classList.toggle('oculto', !podeVer);
  document.getElementById('tl-consumo-aba-analise').classList.toggle('oculto', !podeVer);
  if(!podeVer) return;

  const un=unidadeAtual();
  const lista=AppEstado.dados.consumosPlantao.filter(c=>c.unidade===un && noPeriodoDoPainel(c.data));
  const totalItens=lista.reduce((s,c)=>s+c.itens.reduce((s2,it)=>s2+it.quantidade,0),0);
  const plantoesDia=lista.filter(c=>c.turno==='dia').length;
  const plantoesNoite=lista.filter(c=>c.turno==='noite').length;
  const media=lista.length ? (totalItens/lista.length).toFixed(1) : '0';

  document.getElementById('sub-dashboard-consumo-plantao').textContent = `${nomeUnidade(un)} · ${rotuloPeriodoDoPainel()}`;
  document.getElementById('grade-stats-consumo-plantao').innerHTML =
      statTelaHTML(totalItens,'itens consumidos')
    + statTelaHTML(lista.length,'plantões')
    + statTelaHTML(media,'itens por plantão')
    + statTelaHTML(plantoesDia,'de dia','mudo')
    + statTelaHTML(plantoesNoite,'de noite','mudo');

  const porProduto={};
  lista.forEach(c=> c.itens.forEach(it=>{
    const p=porProduto[it.produto] || (porProduto[it.produto]={chave:it.produto, nome:it.produto, valor:0});
    p.valor+=it.quantidade;
  }));
  document.getElementById('ranking-consumo-plantao').innerHTML = rankingFiltroHTML('consumo',
    Object.values(porProduto).sort((a,b)=>b.valor-a.valor).slice(0,8), 'produto', 'Nenhum consumo registrado no período.', 'neutra');
}

function desenharListaConsumo(){
  const un=unidadeAtual();
  const estado=estadoTela('consumo');
  const todas=AppEstado.dados.consumosPlantao.filter(c=>c.unidade===un && noPeriodoDoPainel(c.data))
    .slice().sort((a,b)=> a.registradoEm<b.registradoEm?1:-1);
  const lista=todas.filter(passaFiltroConsumo);

  document.getElementById('con-n-registros').textContent = todas.length || '';
  document.getElementById('sub-consumo-plantao').textContent =
    `${nomeUnidade(un)} · ${rotuloPeriodoDoPainel()} · ${lista.length} ${lista.length===1?'registro':'registros'}`;
  // o diálogo de cada linha traz a lista completa de itens
  document.getElementById('lista-consumo-plantao').innerHTML = lista.length ? lista.slice(0,estado.limite).map(c=>{
    const itensTxt=c.itens.slice(0,3).map(it=>`${it.quantidade}x ${esc(it.produto)}`).join(', ');
    const resto=c.itens.length-3;
    return `<div class="con-linha linha-detalhe" tabindex="0" role="button" data-click="abrirDetalhe('consumoPlantao', '${escArg(c.id)}')">
      <span class="con-linha-data">${dataBr(c.data)}</span>
      <span class="selo ${c.turno}">${c.turno==='dia'?'Dia':'Noite'}</span>
      <span class="con-linha-itens">${itensTxt}${resto>0?`<span class="itens-resumo-mais">+${resto}</span>`:''}</span>
      <span class="con-linha-por">${esc(c.criadoPor)}</span>
      <button class="btn-mini" data-click="excluirConsumoPlantao('${escArg(c.id)}')">Excluir</button>
    </div>`;
  }).join('') : `<div class="vazio">${estado.filtro?'Nenhum registro com esse produto no período.':'Nenhum consumo registrado nesta unidade no período.'}</div>`;
  desenharControlesDaLista('consumo', estado.filtro?estado.filtro.valor:'', lista.length);
}

function desenharConsumoPlantao(){
  desenharDashboardConsumoPlantao();
  prepararComboProdutos('fcp-produto','precoVenda');
  desenharListaConsumo();
  mudarAbaTela('consumo', estadoTela('consumo').aba||'registrar');
}

/* =========== VISUALIZAÇÃO (dialog de detalhes) =========== */
registrarDetalhe('vistoria', id=>{
  const v=AppEstado.dados.vistorias.find(x=>x.id===id);
  if(!v) return null;
  const problemas=v.itens.filter(i=>i.status==='problema');
  const campos=[
    {r:'Unidade', v:nomeUnidade(v.unidade)},
    {r:'Data', v:dataBr(v.data)},
    {r:'Turno', v:nomeTurno(v.turno)},
    {r:'Tipo', v:v.tipoVistoria==='rapida'?'Rápida':'Completa'},
    {r:'Feita por', v:v.feitoPor||'—'},
    {r:'Itens verificados', v:`${v.itens.length} (${problemas.length} com problema)`},
    {r:'Observação geral', v:v.observacaoGeral, largo:true},
    ...problemas.map(i=>({r:i.nome, v:i.obs||'Com problema', tom:'vermelho', largo:true}))
  ];
  return {tipo:'Vistoria', titulo:`Suíte ${v.suite}`, campos, foto:(v.fotos&&v.fotos[0])||'', rotuloFoto:'Foto da vistoria',
    legenda:`Suíte ${v.suite} · ${dataBr(v.data)}`};
});

registrarDetalhe('manutencao', id=>{
  const m=AppEstado.dados.manutencoes.find(x=>x.id===id);
  if(!m) return null;
  return {
    tipo:'Chamado de manutenção', titulo:nomeServicoManutencao(m.servico),
    campos:[
      {r:'Unidade', v:nomeUnidade(m.unidade)},
      {r:'Serviço', v:nomeServicoManutencao(m.servico)},
      {r:'Suíte', v:m.suite||'—'},
      {r:'Prestador', v:m.prestador||'—'},
      {r:'Especificação', v:m.especificacao, largo:true},
      {r:'Registrado em', v:dataBr(diaDoPlantaoDe(m.registradoEm))},
      {r:'Registrado por', v:m.criadoPor||'—'}
    ]
  };
});

registrarDetalhe('consumoPlantao', id=>{
  const c=AppEstado.dados.consumosPlantao.find(x=>x.id===id);
  if(!c) return null;
  const total=c.itens.reduce((s,it)=>s+(Number(it.quantidade)||0),0);
  return {
    tipo:'Consumo do plantão', titulo:`${dataBr(c.data)} · Turno ${nomeTurno(c.turno)}`,
    campos:[
      {r:'Unidade', v:nomeUnidade(c.unidade)},
      {r:'Registrado por', v:c.criadoPor||'—'},
      {r:'Total de itens', v:String(total)},
      ...c.itens.map(it=>({r:it.produto, v:`${it.quantidade}x`}))
    ]
  };
});
