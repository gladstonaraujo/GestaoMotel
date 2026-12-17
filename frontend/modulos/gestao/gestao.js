/* Módulo Gestão
 * Pessoas, estoque de perdas e indicadores RevPAR/TrevPAR.
 */

/* =========== FUNCIONÁRIOS E AppEstado.dados.faltas =========== */
function nomeCargo(c){
  return {recepcao:'Recepção', caixa_volante:'Operador(a) de caixa volante', cozinha:'Cozinha',
    camareira:'Camareira', fiscal_apoio:'Fiscal de apoio', lavanderia:'Lavanderia',
    manutencao:'Manutenção', gerente:'Gerente', outro:'Outro'}[c] || c;
}

let funcionarioEmEdicaoId=null;
let salvandoFuncionario=false;
let destaqueNovoFunc=null; // id do registro recém-salvo, para a linha aparecer destacada

function abrirDialogFuncionario(id){
  const f = id ? AppEstado.dados.funcionarios.find(x=>x.id===id) : null;
  funcionarioEmEdicaoId = f ? f.id : null;
  document.getElementById('titulo-modal-funcionario').textContent = f ? 'Editar funcionário' : 'Adicionar funcionário';
  document.getElementById('btn-salvar-funcionario').textContent = f ? 'Salvar alterações' : 'Adicionar';
  document.getElementById('ff-nome').value = f ? f.nome : '';
  document.getElementById('ff-cargo').value = f ? f.cargo : 'recepcao';
  document.getElementById('ff-telefone').value = f ? (f.telefone||'') : '';
  document.getElementById('ff-documento').value = f ? (f.documento||'') : '';
  document.getElementById('ff-nascimento').value = f && f.dataNascimento ? String(f.dataNascimento).slice(0,10) : '';
  document.getElementById('ff-admissao').value = f && f.dataAdmissao ? String(f.dataAdmissao).slice(0,10) : '';
  document.getElementById('msg-funcionario').textContent='';
  const modal=document.getElementById('modal-funcionario');
  modal.classList.remove('saindo','oculto');
  document.addEventListener('keydown',teclaDialogFuncionario);
  // sem foco automático em tela de toque: o teclado virtual cobriria os campos
  if(window.matchMedia('(pointer:fine)').matches) setTimeout(()=>document.getElementById('ff-nome')?.focus(),50);
}

function editarFuncionario(id){ abrirDialogFuncionario(id); }

function fecharDialogFuncionario(){
  const modal=document.getElementById('modal-funcionario');
  if(!modal || modal.classList.contains('oculto')) return;
  document.removeEventListener('keydown',teclaDialogFuncionario);
  modal.classList.add('saindo');
  setTimeout(()=>modal.classList.add('oculto'),150);
}

function teclaDialogFuncionario(e){
  if(e.key==='Escape') fecharDialogFuncionario();
}

async function salvarFuncionario(){
  if(salvandoFuncionario) return;
  const nome=document.getElementById('ff-nome').value.trim();
  const cargo=document.getElementById('ff-cargo').value;
  const telefone=document.getElementById('ff-telefone').value.trim();
  const documento=document.getElementById('ff-documento').value.trim();
  const dataAdmissao=document.getElementById('ff-admissao').value;
  const dataNascimento=document.getElementById('ff-nascimento').value;
  const msg=document.getElementById('msg-funcionario');
  const botao=document.getElementById('btn-salvar-funcionario');

  if(!nome){
    msg.textContent='Informe o nome do funcionário.';
    document.getElementById('ff-nome').focus();
    return;
  }

  const editando=funcionarioEmEdicaoId;
  const corpo={ nome, cargo, telefone: telefone||null, documento: documento||null, data_admissao: dataAdmissao||null, data_nascimento: dataNascimento||null };
  salvandoFuncionario=true; botao.disabled=true; msg.textContent='';
  try{
    if(editando){
      const r=await api('/funcionarios/'+encodeURIComponent(editando), { method:'PUT', body: JSON.stringify(corpo) });
      destaqueNovoFunc=r&&r.id;
    }else{
      const r=await api('/funcionarios', { method:'POST', body: JSON.stringify({ ...corpo, unidade_id: unidadeAtual() }) });
      destaqueNovoFunc=r&&r.id;
    }
    await recarregarFuncionarios();
  }catch(e){
    msg.textContent=e.message;
    return;
  }finally{
    salvandoFuncionario=false; botao.disabled=false;
  }
  fecharDialogFuncionario();
  desenharFuncionarios();
}

async function excluirFuncionario(id){
  const f=AppEstado.dados.funcionarios.find(x=>x.id===id);
  if(!f) return;
  if(!await confirmarAcao(`Remover "${f.nome}" da lista de funcionários? O histórico de faltas dela continua registrado.`)) return;
  try{
    await api('/funcionarios/'+id, { method:'DELETE' });
  }catch(e){
    avisar(e.message);
    return;
  }
  registrarExclusao('Funcionário', `${f.nome} — ${nomeCargo(f.cargo)}`, f.unidade);
  await recarregarFuncionarios();
  desenharFuncionarios();
}

function montarSelectFaltaFuncionario(){
  const un=unidadeAtual();
  const sel=document.getElementById('ffalta-funcionario');
  if(!sel) return;
  const daUnidade=AppEstado.dados.funcionarios.filter(f=>f.unidade===un);
  sel.innerHTML = daUnidade.length
    ? daUnidade.map(f=>`<option value="${f.id}">${esc(f.nome)}</option>`).join('')
    : '<option value="">Cadastre um funcionário primeiro</option>';
}

function prevejaFotoAtestado(input){
  const arquivos=[...(input.files||[])];
  arquivos.forEach(arq=>{
    if(!arq.type.startsWith('image/')) return;
    const leitor = new FileReader();
    leitor.onload = e => {
      AppEstado.ui.fotosPendentesAtestado.push({dataUrl:e.target.result, nome:arq.name});
      renderizarFotosPendentesAtestado();
    };
    leitor.readAsDataURL(arq);
  });
  input.value='';
}
function removerFotoAtestado(idx){
  AppEstado.ui.fotosPendentesAtestado.splice(idx,1);
  renderizarFotosPendentesAtestado();
}
function renderizarFotosPendentesAtestado(){
  document.getElementById('fotos-pendentes-atestado').innerHTML = AppEstado.ui.fotosPendentesAtestado.map((f,i)=>
    `<div class="foto-anexada"><img src="${esc(f.dataUrl)}" alt=""><button type="button" data-click="removerFotoAtestado(${i})">×</button></div>`
  ).join('');
  document.getElementById('previa-foto-atestado-vazia').classList.toggle('oculto', AppEstado.ui.fotosPendentesAtestado.length>0);
}
function atualizarRotuloAtestado(){
  const justificada=document.getElementById('ffalta-justificada').checked;
  document.getElementById('lbl-atestado').textContent = justificada
    ? 'Anexar atestado ou comprovante (obrigatório pra falta justificada)'
    : 'Anexar atestado ou comprovante (opcional)';
}

function abrirDialogFalta(){
  montarSelectFaltaFuncionario();
  document.getElementById('ffalta-data').value=hoje();
  document.getElementById('ffalta-motivo').value='';
  document.getElementById('ffalta-justificada').checked=false;
  AppEstado.ui.fotosPendentesAtestado=[];
  renderizarFotosPendentesAtestado();
  atualizarRotuloAtestado();
  document.getElementById('msg-falta').textContent='';
  abrirModalFunc('modal-falta',teclaDialogFalta,'ffalta-motivo');
}
function fecharDialogFalta(){ fecharModalFunc('modal-falta',teclaDialogFalta); }
function teclaDialogFalta(e){ if(e.key==='Escape') fecharDialogFalta(); }

async function salvarFalta(){
  if(salvandoFuncionario) return;
  const funcionarioId=document.getElementById('ffalta-funcionario').value;
  const data=document.getElementById('ffalta-data').value || hoje();
  const motivo=document.getElementById('ffalta-motivo').value.trim();
  const justificada=document.getElementById('ffalta-justificada').checked;
  const msg=document.getElementById('msg-falta');
  const botao=document.getElementById('btn-salvar-falta');

  if(!funcionarioId){ msg.textContent='Cadastre e escolha um funcionário primeiro.'; return; }
  if(!motivo){ msg.textContent='Descreva o motivo da falta.'; document.getElementById('ffalta-motivo').focus(); return; }
  if(justificada && AppEstado.ui.fotosPendentesAtestado.length===0){
    msg.textContent='Anexe o atestado ou comprovante: é obrigatório para falta justificada.';
    return;
  }

  salvandoFuncionario=true; botao.disabled=true; msg.textContent='';
  try{
    const criada = await api('/faltas', { method:'POST', body: JSON.stringify({
      unidade_id: unidadeAtual(), funcionario_id: funcionarioId, data, motivo, justificada,
      fotos_url: await Promise.all(AppEstado.ui.fotosPendentesAtestado.map(f=>enviarFoto(f.dataUrl)))
    }) });
    destaqueNovoFunc = criada && criada.id;
    await recarregarFaltas();
  }catch(e){
    msg.textContent=e.message;
    return;
  }finally{
    salvandoFuncionario=false; botao.disabled=false;
  }
  AppEstado.ui.fotosPendentesAtestado=[];
  fecharDialogFalta();
  desenharFuncionarios();
}

async function excluirFalta(i){
  const fa=AppEstado.dados.faltas[i];
  if(!fa) return;
  if(!await confirmarAcao('Excluir esse registro de falta?')) return;
  try{
    await api('/faltas/'+fa.id, { method:'DELETE' });
  }catch(e){
    avisar(e.message);
    return;
  }
  const func=AppEstado.dados.funcionarios.find(x=>x.id===fa.funcionarioId);
  registrarExclusao('Falta', `${func?func.nome:'(removido)'} — ${fa.motivo} (${dataBr(fa.data)})`, fa.unidade);
  await recarregarFaltas();
  desenharFuncionarios();
}

/* ---------- helpers visuais da tela ---------- */
const MESES_CURTOS=['jan','fev','mar','abr','mai','jun','jul','ago','set','out','nov','dez'];
const ICONES_FUNC={
  editar:'<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 013 3L7 19l-4 1 1-4z"/>',
  excluir:'<path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14"/>',
  equipe:'<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0113 0M16 4.6a3.5 3.5 0 010 6.8M21.5 20a6.5 6.5 0 00-4-6"/>',
  bolo:'<path d="M4 20h16v-6a2 2 0 00-2-2H6a2 2 0 00-2 2zM4 16c2 0 2 1.5 4 1.5S10 16 12 16s2 1.5 4 1.5S18 16 20 16M12 12V8M12 3.5c1 1.2 1 2 0 2.8-1-.8-1-1.6 0-2.8z"/>',
  falta:'<rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4M9.5 14.5l5 3.5M14.5 14.5l-5 3.5"/>',
  troca:'<path d="M7 4L3 8l4 4M3 8h14M17 20l4-4-4-4M21 16H7"/>'
};
function svgFunc(nome){ return `<svg viewBox="0 0 24 24" aria-hidden="true">${ICONES_FUNC[nome]}</svg>`; }
function botaoAcaoFunc(acao,id,rotulo,icone,perigo){
  return `<button type="button" class="func-acao${perigo?' perigo':''}" data-click="${acao}('${escArg(id)}')" title="${rotulo}" aria-label="${rotulo}">${svgFunc(icone)}</button>`;
}
function iniciaisNome(nome){
  const p=String(nome||'?').trim().split(/\s+/).filter(Boolean);
  return ((p[0]||'?')[0]+(p.length>1?p[p.length-1][0]:'')).toUpperCase();
}
function tomAvatar(nome){
  let h=0; for(const c of String(nome)) h=(h*31+c.charCodeAt(0))%5;
  return h;
}
function semAcentos(t){ return String(t||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase(); }
function blocoData(iso){
  const [a,m,d]=String(iso).slice(0,10).split('-');
  return `<span class="func-data"><strong class="num">${d}</strong><small>${MESES_CURTOS[Number(m)-1]||''}</small></span>`;
}
function estadoVazioFunc({icone,titulo,texto,acao,rotuloAcao}){
  return `<div class="func-vazio">
    <span class="func-vazio-icone">${svgFunc(icone)}</span>
    <h4>${titulo}</h4><p>${texto}</p>
    ${acao?`<button type="button" class="btn-salvar" data-click="${acao}">${rotuloAcao}</button>`:''}
  </div>`;
}
const podeGerirEquipe = () => !!usuario && (usuario.papel==='admin' || usuario.papel==='gerente');

/* ---------- modal genérico (abrir/fechar com saída animada) ---------- */
function abrirModalFunc(id,teclaFn,focoId){
  const modal=document.getElementById(id);
  modal.classList.remove('saindo','oculto');
  document.addEventListener('keydown',teclaFn);
  // sem foco automático em tela de toque: o teclado virtual cobriria os campos
  if(focoId && window.matchMedia('(pointer:fine)').matches) setTimeout(()=>document.getElementById(focoId)?.focus(),50);
}
function fecharModalFunc(id,teclaFn){
  const modal=document.getElementById(id);
  if(!modal || modal.classList.contains('oculto')) return;
  document.removeEventListener('keydown',teclaFn);
  modal.classList.add('saindo');
  setTimeout(()=>modal.classList.add('oculto'),150);
}

/* ---------- abas (componente compartilhado: core/telas.js) ---------- */
function mudarAbaFuncionarios(nome){ mudarAbaTela('funcionarios', nome); }
registrarListaDaTela('funcionarios','faltas',()=>desenharFuncionarios());

function passaFiltroFalta(fa){
  const f=estadoTela('funcionarios').filtro;
  if(!f) return true;
  if(f.tipo==='pessoa') return fa.funcionarioId===f.valor;
  if(f.tipo==='semjust') return !fa.justificada;
  return true;
}
function rotuloFiltroFalta(f){
  if(f.tipo==='semjust') return 'Sem justificativa';
  const func=AppEstado.dados.funcionarios.find(x=>x.id===f.valor);
  return func ? func.nome : '(removido)';
}

/* ---------- métricas ---------- */
/* Aniversariantes de hoje e dos próximos 7 dias (aparece só na aba Equipe) */
function desenharAniversariantes(){
  const caixa=document.getElementById('func-aniv');
  if(!caixa) return;
  const un=unidadeAtual();
  const [ay,am,ad]=hoje().split('-').map(Number);
  const hojeUtc=Date.UTC(ay,am-1,ad);
  const itens=[];
  AppEstado.dados.funcionarios.filter(f=>f.unidade===un && f.dataNascimento).forEach(f=>{
    const [ny,nm,nd]=String(f.dataNascimento).slice(0,10).split('-').map(Number);
    let ano=ay, prox=Date.UTC(ano,nm-1,nd);
    if(prox<hojeUtc){ ano=ay+1; prox=Date.UTC(ano,nm-1,nd); }
    const dias=Math.round((prox-hojeUtc)/86400000);
    if(dias<=7) itens.push({f,dias,idade:ano-ny,dm:`${String(nd).padStart(2,'0')}/${String(nm).padStart(2,'0')}`});
  });
  itens.sort((a,b)=>a.dias-b.dias);
  caixa.classList.toggle('oculto',!itens.length);
  if(!itens.length){ caixa.innerHTML=''; return; }
  const quando=i=>i.dias===0?'hoje':i.dias===1?'amanhã':`${i.dm} · em ${i.dias} dias`;
  caixa.innerHTML=`<div class="func-aniv-titulo">${svgFunc('bolo')}<strong>Aniversariantes</strong><small>hoje e próximos 7 dias</small></div>
    <ul>${itens.slice(0,6).map(i=>{ const tom=tomAvatar(i.f.nome); return `<li class="${i.dias===0?'hoje':''}">
      <span class="func-avatar tom-${tom}" aria-hidden="true">${esc(iniciaisNome(i.f.nome))}</span>
      <span class="func-id"><strong>${esc(i.f.nome)}</strong><small>${quando(i)} · ${i.idade} anos</small></span></li>`; }).join('')}</ul>
    ${itens.length>6?`<p class="func-troca-mais">+${itens.length-6} ${itens.length-6===1?'outro aniversariante':'outros aniversariantes'}</p>`:''}`;
}

/* Trocas de plantão em andamento (o plantão da troca é o de agora) ou próximas (até 3 dias) */
function desenharTrocasAtivas(){
  const caixa=document.getElementById('func-trocas-ativas');
  if(!caixa) return;
  const un=unidadeAtual();
  const plantao=dataDoPlantao(), turno=turnoAtual();
  const limite=deslocarData(plantao,3);
  const nomeFunc=id=>{ const f=AppEstado.dados.funcionarios.find(x=>x.id===id); return f?f.nome:'(removido)'; };
  const rotuloDia=d=>d===hoje()?'hoje':d===deslocarData(hoje(),1)?'amanhã':dataBr(d);

  const itens=[];
  AppEstado.dados.trocas.filter(t=>t.unidade===un).forEach(t=>{
    // a troca vale nas duas datas, sempre no mesmo turno
    const datas=[t.data1,t.data2].map(d=>String(d).slice(0,10));
    const agora=datas.includes(plantao) && t.turno===turno;
    const futuras=datas.filter(d=>d>plantao || (d===plantao && turno==='dia' && t.turno==='noite')).filter(d=>d<=limite).sort();
    if(agora) itens.push({agora:true,ordem:plantao,t,dia:plantao});
    else if(futuras.length) itens.push({agora:false,ordem:futuras[0],t,dia:futuras[0]});
  });
  itens.sort((a,b)=> a.agora!==b.agora ? (a.agora?-1:1) : (a.ordem<b.ordem?-1:1));

  const agora=itens.filter(i=>i.agora), proximas=itens.filter(i=>!i.agora);
  const linhaAgora=document.getElementById('func-trocas-agora');
  if(linhaAgora){
    linhaAgora.classList.toggle('oculto',!agora.length);
    linhaAgora.innerHTML = agora.slice(0,2).map(({t})=>`
      <button type="button" class="func-agora-item" data-click="mudarAbaTela('funcionarios','trocas')">
        <i class="func-ponto" aria-hidden="true"></i>
        <span><strong>Troca em andamento:</strong> ${esc(nomeFunc(t.funcionario1Id))} ⇄ ${esc(nomeFunc(t.funcionario2Id))} · plantão da ${t.turno==='dia'?'dia':'noite'}</span>
      </button>`).join('') + (agora.length>2?`<small>+${agora.length-2} em andamento</small>`:'');
  }
  caixa.classList.toggle('oculto',!proximas.length);
  if(!proximas.length){ caixa.innerHTML=''; return; }
  caixa.innerHTML = proximas.slice(0,3).map(({t,dia})=>`
    <div class="func-troca-ativa">
      <span class="func-troca-estado">Próxima</span>
      <span class="func-troca-texto"><strong>${esc(nomeFunc(t.funcionario1Id))} ⇄ ${esc(nomeFunc(t.funcionario2Id))}</strong>
        <small>plantão da ${t.turno==='dia'?'dia (08h–20h)':'noite (20h–08h)'} · ${rotuloDia(dia)}</small></span>
    </div>`).join('') + (proximas.length>3?`<p class="func-troca-mais">+${proximas.length-3} ${proximas.length-3===1?'outra troca próxima':'outras trocas próximas'}</p>`:'');
}

function desenharDashboardFuncionarios(){
  const faixa=document.getElementById('func-faixa');
  if(!faixa || !usuario) return;
  const podeVer = podeVerDashboardsUsuario(usuario);
  document.getElementById('lateral-faltas')?.classList.toggle('oculto', !podeVer);
  faixa.classList.toggle('oculto', !podeVer);
  if(!podeVer) return;

  const un=unidadeAtual();
  const faltasPeriodo=AppEstado.dados.faltas.filter(f=>f.unidade===un && noPeriodoOuMadrugada(f.data));
  const naoJustificadas=faltasPeriodo.filter(f=>!f.justificada).length;
  const trocasPeriodo=AppEstado.dados.trocas.filter(t=>t.unidade===un && noPeriodoDoPainel(t.registradoEm));
  const filtroAtivo=estadoTela('funcionarios').filtro;
  faixa.innerHTML =
      statTelaHTML(faltasPeriodo.length, faltasPeriodo.length===1?'falta no período':'faltas no período')
    + `<button type="button" class="tl-stat-botao${filtroAtivo?.tipo==='semjust'?' ativo':''}" ${naoJustificadas?`title="Ver só as faltas sem justificativa" data-click="filtrarTela('funcionarios','semjust','1')"`:'disabled'}>${statTelaHTML(naoJustificadas,'sem justificativa', naoJustificadas?'ruim':'bom')}</button>`
    + statTelaHTML(trocasPeriodo.length, trocasPeriodo.length===1?'troca no período':'trocas no período');
  document.getElementById('n-func-faltas')?.classList.toggle('alerta', naoJustificadas>0);

  const contagemPorPessoa={};
  faltasPeriodo.forEach(f=>{
    const func=AppEstado.dados.funcionarios.find(x=>x.id===f.funcionarioId);
    const r=contagemPorPessoa[f.funcionarioId] || (contagemPorPessoa[f.funcionarioId]={chave:f.funcionarioId, nome:func?func.nome:'(removido)', valor:0});
    r.valor++;
  });
  const ranking=Object.values(contagemPorPessoa).sort((a,b)=>b.valor-a.valor).slice(0,6);
  document.getElementById('ranking-faltas-funcionarios').innerHTML =
    rankingFiltroHTML('funcionarios', ranking, 'pessoa', 'Nenhuma falta no período.', 'neutra');
}

function contagemAba(id,n){
  const el=document.getElementById('n-func-'+id);
  if(el) el.textContent = n ? n : '';
}

/* ---------- equipe e faltas ---------- */
function desenharFuncionarios(){
  desenharTrocasAtivas();
  desenharAniversariantes();
  desenharDashboardFuncionarios();
  const un=unidadeAtual();
  document.getElementById('eyebrow-funcionarios').textContent='Pessoas · '+nomeUnidade(un);
  montarSelectFaltaFuncionario();

  const gerir=podeGerirEquipe();
  const desde=diaMenos(29);
  const equipeTotal=AppEstado.dados.funcionarios.filter(f=>f.unidade===un);
  const termo=semAcentos(document.getElementById('busca-equipe')?.value||'').trim();
  const equipe=termo ? equipeTotal.filter(f=>semAcentos(f.nome+' '+nomeCargo(f.cargo)).includes(termo)) : equipeTotal;
  const faltasUnidade=AppEstado.dados.faltas.filter(fa=>fa.unidade===un);
  const trocasUnidade=AppEstado.dados.trocas.filter(t=>t.unidade===un);

  contagemAba('equipe',equipeTotal.length);
  contagemAba('faltas',faltasUnidade.filter(f=>noPeriodoOuMadrugada(f.data)).length);
  contagemAba('trocas',trocasUnidade.length);
  document.querySelectorAll('#tl-funcionarios-painel-equipe .btn-salvar').forEach(b=>b.classList.toggle('oculto',!gerir));
  document.querySelector('#tl-funcionarios-painel-equipe .func-busca').classList.toggle('oculto',equipeTotal.length===0);

  const lista=document.getElementById('tab-funcionarios');
  if(!equipeTotal.length){
    lista.innerHTML=estadoVazioFunc({icone:'equipe',titulo:'Comece cadastrando a equipe',
      texto:'Faltas e trocas de plantão precisam de funcionários cadastrados. Adicione o primeiro para liberar as outras abas.',
      acao:gerir?'abrirDialogFuncionario()':'',rotuloAcao:'Adicionar funcionário'});
  }else if(!equipe.length){
    lista.innerHTML=estadoVazioFunc({icone:'equipe',titulo:'Nenhum resultado',texto:'Ninguém corresponde a essa busca. Tente outro nome ou cargo.'});
  }else{
    lista.innerHTML = `<div class="func-linha func-cab" aria-hidden="true"><span></span><span>Nome</span><span>Telefone</span><span>Admissão</span><span class="n">Faltas · 30 dias</span><span></span></div>`
    + equipe.map(f=>{
      const qtd=faltasUnidade.filter(fa=>fa.funcionarioId===f.id && fa.data>=desde).length;
      const tom=tomAvatar(f.nome); // número de 0 a 4, nunca texto livre
      return `<div class="func-linha${f.id===destaqueNovoFunc?' novo':''} linha-detalhe" tabindex="0" data-click="abrirDetalhe('funcionario', '${escArg(f.id)}')">
        <span class="func-avatar tom-${tom}" aria-hidden="true">${esc(iniciaisNome(f.nome))}</span>
        <span class="func-id"><strong>${esc(f.nome)}</strong><small>${esc(nomeCargo(f.cargo))}</small></span>
        <span class="func-tel">${esc(f.telefone||'—')}</span>
        <span class="func-adm">${f.dataAdmissao?dataBr(f.dataAdmissao):'—'}</span>
        <span class="n func-faltas-n"><span class="func-pilula${qtd?' alerta':''} num">${qtd}</span></span>
        <span class="func-acoes">${gerir?botaoAcaoFunc('editarFuncionario',f.id,'Editar','editar')+botaoAcaoFunc('excluirFuncionario',f.id,'Excluir','excluir',true):''}</span>
      </div>`;
    }).join('');
  }

  // faltas
  const semEquipe=equipeTotal.length===0;
  document.getElementById('btn-nova-falta').classList.toggle('oculto',semEquipe);
  const estadoF=estadoTela('funcionarios');
  const faltasPeriodo=AppEstado.dados.faltas.map((fa,i)=>({...fa,indiceReal:i}))
    .filter(fa=>fa.unidade===un && noPeriodoOuMadrugada(fa.data)).sort((a,b)=>a.data<b.data?1:-1);
  const faltas=faltasPeriodo.filter(passaFiltroFalta);
  document.getElementById('sub-faltas').textContent = semEquipe ? 'Registro de ausências, com atestado quando houver.'
    : `${nomeUnidade(un)} · ${rotuloPeriodoDoPainel()} · ${faltas.length} ${faltas.length===1?'falta':'faltas'}`;
  desenharControlesDaLista('funcionarios', estadoF.filtro?rotuloFiltroFalta(estadoF.filtro):'', faltas.length);
  document.getElementById('tab-faltas').innerHTML = semEquipe
    ? estadoVazioFunc({icone:'falta',titulo:'Cadastre a equipe primeiro',texto:'Para registrar uma falta é preciso ter o funcionário cadastrado.',acao:"mudarAbaFuncionarios('equipe')",rotuloAcao:'Ir para a equipe'})
    : faltas.length ? faltas.slice(0,estadoF.limite).map(fa=>{
      const f=AppEstado.dados.funcionarios.find(x=>x.id===fa.funcionarioId);
      const legenda=`Atestado · ${f?f.nome:''} · ${dataBr(fa.data)}`;
      const fotos=(fa.fotos||[]).map(u=>`<img class="miniatura-tab" src="${esc(u)}" alt="Atestado" data-click="abrirLightbox('${escArg(u)}','${escArg(legenda)}')">`).join('');
      return `<div class="func-linha func-linha-evento${fa.id===destaqueNovoFunc?' novo':''} linha-detalhe" tabindex="0" data-click="abrirDetalhe('falta', '${escArg(fa.id)}')">
        ${blocoData(fa.data)}
        <span class="func-id"><strong>${esc(f?f.nome:'(removido)')}</strong><small>${esc(fa.motivo)}</small></span>
        <span class="func-fotos-linha">${fotos}</span>
        <span class="selo-status ${fa.justificada?'pago':'atrasado'}">${fa.justificada?'Justificada':'Sem justificativa'}</span>
        <span class="func-acoes"><button type="button" class="func-acao perigo" data-click="excluirFalta(${fa.indiceReal})" title="Excluir" aria-label="Excluir falta">${svgFunc('excluir')}</button></span>
      </div>`;
    }).join('')
    : estadoF.filtro ? estadoVazioFunc({icone:'falta',titulo:'Nenhuma falta com esse filtro',texto:'Remova o filtro para ver as outras faltas do período.'})
    : estadoVazioFunc({icone:'falta',titulo:'Nenhuma falta no período',texto:'Quando alguém faltar, registre aqui para acompanhar o histórico.',acao:'abrirDialogFalta()',rotuloAcao:'Registrar falta'});

  destaqueNovoFunc=null;
  mudarAbaTela('funcionarios', estadoTela('funcionarios').aba||'equipe');
}

/* =========== TROCA DE PLANTÃO =========== */
let fotoPendenteTroca = null;

function montarSelectsFuncionariosTroca(){
  const un=unidadeAtual();
  const equipe=AppEstado.dados.funcionarios.filter(f=>f.unidade===un);
  const opcoes = equipe.length
    ? equipe.map(f=>`<option value="${f.id}">${esc(f.nome)}</option>`).join('')
    : '<option value="">Cadastre funcionários na aba Funcionários</option>';
  const s1=document.getElementById('ft-funcionario1');
  const s2=document.getElementById('ft-funcionario2');
  if(s1) s1.innerHTML=opcoes;
  if(s2) s2.innerHTML=opcoes;
}

function prevejaFotoTroca(input){
  const arq = input.files && input.files[0];
  if(!arq) return;
  if(!arq.type.startsWith('image/')){
    avisar('Escolha um arquivo de imagem (foto do documento).');
    input.value='';
    return;
  }
  const leitor = new FileReader();
  leitor.onload = e => {
    fotoPendenteTroca = {dataUrl:e.target.result, nome:arq.name};
    document.getElementById('previa-foto-troca-img').src = fotoPendenteTroca.dataUrl;
    document.getElementById('previa-foto-troca-nome').textContent = arq.name;
    document.getElementById('previa-foto-troca').classList.remove('oculto');
    document.getElementById('previa-foto-troca-vazia').classList.add('oculto');
  };
  leitor.readAsDataURL(arq);
}
function removerFotoTroca(){
  fotoPendenteTroca = null;
  document.getElementById('ft-foto').value='';
  document.getElementById('previa-foto-troca').classList.add('oculto');
  document.getElementById('previa-foto-troca-vazia').classList.remove('oculto');
}

function abrirDialogTroca(){
  if(!podeGerirEquipe()) return;
  montarSelectsFuncionariosTroca();
  const s2=document.getElementById('ft-funcionario2');
  if(s2.options.length>1) s2.selectedIndex=1; // já sugere duas pessoas diferentes
  document.querySelector('input[name="ft-turno"][value="dia"]').checked=true;
  document.getElementById('ft-data1').value='';
  document.getElementById('ft-data2').value='';
  document.getElementById('ft-motivo').value='';
  removerFotoTroca();
  document.getElementById('msg-troca').textContent='';
  abrirModalFunc('modal-troca',teclaDialogTroca,'ft-funcionario1');
}
function fecharDialogTroca(){ fecharModalFunc('modal-troca',teclaDialogTroca); }
function teclaDialogTroca(e){ if(e.key==='Escape') fecharDialogTroca(); }

async function registrarTroca(){
  if(salvandoFuncionario) return;
  const msg=document.getElementById('msg-troca');
  const botao=document.getElementById('btn-salvar-troca');
  if(!podeGerirEquipe()){ msg.textContent='Só gerente e diretor podem lançar troca de plantão.'; return; }

  const turno=document.querySelector('input[name="ft-turno"]:checked').value;
  const funcionario1Id=document.getElementById('ft-funcionario1').value;
  const data1=document.getElementById('ft-data1').value;
  const funcionario2Id=document.getElementById('ft-funcionario2').value;
  const data2=document.getElementById('ft-data2').value;
  const motivo=document.getElementById('ft-motivo').value.trim();

  if(!funcionario1Id || !funcionario2Id){ msg.textContent='Escolha os dois funcionários envolvidos na troca.'; return; }
  if(funcionario1Id===funcionario2Id){ msg.textContent='Escolha dois funcionários diferentes.'; return; }
  if(!data1 || !data2){ msg.textContent='Preencha a data do plantão dos dois funcionários.'; return; }
  if(!motivo){ msg.textContent='Descreva o motivo: é obrigatório para lançar a troca.'; document.getElementById('ft-motivo').focus(); return; }

  salvandoFuncionario=true; botao.disabled=true; msg.textContent='';
  try{
    const fotoUrl = fotoPendenteTroca ? await enviarFoto(fotoPendenteTroca.dataUrl) : null;
    const criada = await api('/trocas', { method:'POST', body: JSON.stringify({
      unidade_id: unidadeAtual(), turno, funcionario1_id: funcionario1Id, data1,
      funcionario2_id: funcionario2Id, data2, motivo, foto_url: fotoUrl
    }) });
    destaqueNovoFunc = criada && criada.id;
    await recarregarTrocas();
  }catch(e){
    msg.textContent=e.message;
    return;
  }finally{
    salvandoFuncionario=false; botao.disabled=false;
  }
  fecharDialogTroca();
  desenharFuncionarios();
  desenharTrocas();
}

async function excluirTroca(id){
  if(!await confirmarAcao('Excluir esse registro de troca?')) return;
  const t=AppEstado.dados.trocas.find(x=>x.id===id);
  if(!t) return;
  try{
    await api('/trocas/'+id, { method:'DELETE' });
  }catch(e){
    avisar(e.message);
    return;
  }
  const f1=AppEstado.dados.funcionarios.find(x=>x.id===t.funcionario1Id), f2=AppEstado.dados.funcionarios.find(x=>x.id===t.funcionario2Id);
  registrarExclusao('Troca de plantão', `${f1?f1.nome:'—'} x ${f2?f2.nome:'—'} (${t.turno==='dia'?'Dia':'Noite'})`, t.unidade);
  await recarregarTrocas();
  desenharTrocas();
}

function desenharTrocas(){
  montarSelectsFuncionariosTroca();
  const un=unidadeAtual();
  const nomeFunc = id => { const f=AppEstado.dados.funcionarios.find(x=>x.id===id); return f?f.nome:'(removido)'; };
  const gerir=podeGerirEquipe();
  const equipe=AppEstado.dados.funcionarios.filter(f=>f.unidade===un);

  document.getElementById('btn-nova-troca').classList.toggle('oculto',!gerir || equipe.length<2);
  document.getElementById('txt-trocas').textContent = gerir
    ? 'Troca entre dois funcionários, dia por dia ou noite por noite.'
    : 'Só gerente e diretor registram trocas de plantão. Aqui você acompanha o histórico.';

  const lista=AppEstado.dados.trocas.filter(t=>t.unidade===un)
    .slice().sort((a,b)=> a.registradoEm<b.registradoEm?1:-1);

  document.getElementById('tab-trocas').innerHTML = equipe.length<2
    ? estadoVazioFunc({icone:'troca',titulo:'Uma troca precisa de duas pessoas',texto:'Cadastre pelo menos dois funcionários nesta unidade para registrar trocas de plantão.',acao:"mudarAbaFuncionarios('equipe')",rotuloAcao:'Ir para a equipe'})
    : lista.length ? lista.map(t=>{
      const legenda=`Troca · ${nomeFunc(t.funcionario1Id)} x ${nomeFunc(t.funcionario2Id)}`;
      return `<div class="func-linha func-linha-troca${t.id===destaqueNovoFunc?' novo':''} linha-detalhe" tabindex="0" data-click="abrirDetalhe('troca', '${escArg(t.id)}')">
        <span class="selo ${t.turno}">${t.turno==='dia'?'Dia':'Noite'}</span>
        <span class="func-id func-par">
          <strong>${esc(nomeFunc(t.funcionario1Id))} <span class="func-seta" aria-label="troca com">⇄</span> ${esc(nomeFunc(t.funcionario2Id))}</strong>
          <small>${dataBr(t.data1)} · ${dataBr(t.data2)} — ${esc(t.motivo)}</small>
        </span>
        <span class="func-fotos-linha">${t.foto?`<img class="miniatura-tab" src="${esc(t.foto)}" alt="Documento" data-click="abrirLightbox('${escArg(t.foto)}','${escArg(legenda)}')">`:''}</span>
        <span class="func-tel">por ${esc(t.criadoPor||'—')}</span>
        <span class="func-acoes">${gerir?botaoAcaoFunc('excluirTroca',t.id,'Excluir','excluir',true):''}</span>
      </div>`;
    }).join('')
    : estadoVazioFunc({icone:'troca',titulo:'Nenhuma troca registrada',texto:'As trocas de plantão lançadas nesta unidade aparecem aqui.',acao:gerir?'abrirDialogTroca()':'',rotuloAcao:'Registrar troca'});

  destaqueNovoFunc=null;
}

/* =========== PRODUTOS VENCIDOS =========== */
function prevejaFotoVencido(input){
  const arq = input.files && input.files[0];
  if(!arq) return;
  if(!arq.type.startsWith('image/')){
    avisar('Escolha um arquivo de imagem.');
    input.value='';
    return;
  }
  const leitor = new FileReader();
  leitor.onload = e => {
    AppEstado.ui.fotoPendenteVencido = {dataUrl:e.target.result, nome:arq.name};
    document.getElementById('previa-foto-vencido-img').src = AppEstado.ui.fotoPendenteVencido.dataUrl;
    document.getElementById('previa-foto-vencido-nome').textContent = arq.name;
    document.getElementById('previa-foto-vencido').classList.remove('oculto');
    document.getElementById('previa-foto-vencido-vazia').classList.add('oculto');
  };
  leitor.readAsDataURL(arq);
}
function removerFotoVencido(){
  AppEstado.ui.fotoPendenteVencido = null;
  document.getElementById('fv-foto-vencido').value='';
  document.getElementById('previa-foto-vencido').classList.add('oculto');
  document.getElementById('previa-foto-vencido-vazia').classList.remove('oculto');
}

async function salvarProdutoVencido(){
  const produto=document.getElementById('fv-produto').value.trim();
  const motivoTipo=document.getElementById('fv-motivo-tipo').value;
  const quantidade=parseInt(document.getElementById('fv-quantidade').value,10)||1;
  const validade=document.getElementById('fv-validade').value;
  const prejuizo=parseFloat(document.getElementById('fv-prejuizo').value)||0;
  const msg=document.getElementById('msg-vencido');

  if(!produto){
    msg.style.color='var(--saida)';
    msg.textContent='Informe o nome do produto.';
    return;
  }

  try{
    const fotoUrl = AppEstado.ui.fotoPendenteVencido ? await enviarFoto(AppEstado.ui.fotoPendenteVencido.dataUrl) : null;
    await api('/produtos-vencidos', { method:'POST', body: JSON.stringify({
      unidade_id: unidadeAtual(), produto, motivo_tipo: motivoTipo, quantidade,
      validade: validade||null, prejuizo,
      foto_url: fotoUrl
    }) });
    await recarregarProdutosVencidos();
  }catch(e){
    msg.style.color='var(--saida)';
    msg.textContent=e.message;
    return;
  }

  document.getElementById('fv-produto').value='';
  document.getElementById('fv-quantidade').value='1';
  document.getElementById('fv-validade').value='';
  document.getElementById('fv-prejuizo').value='';
  removerFotoVencido();
  msg.style.color='var(--entrada)';
  msg.textContent='Produto registrado.';
  setTimeout(()=>{ msg.textContent=''; },4000);
  desenharProdutosVencidos();
}

async function excluirProdutoVencido(id){
  if(!await confirmarAcao('Excluir esse registro?')) return;
  const p=AppEstado.dados.produtosVencidos.find(x=>x.id===id);
  if(!p) return;
  try{
    await api('/produtos-vencidos/'+id, { method:'DELETE' });
  }catch(e){
    avisar(e.message);
    return;
  }
  registrarExclusao('Produto vencido', `${p.produto} — ${nomeMotivoVencido(p.motivoTipo)} (qtd ${p.quantidade})`, p.unidade);
  await recarregarProdutosVencidos();
  desenharProdutosVencidos();
}

function passaFiltroVencido(p){
  const f=estadoTela('vencidos').filtro;
  if(!f) return true;
  if(f.tipo==='produto') return p.produto===f.valor;
  if(f.tipo==='motivo') return p.motivoTipo===f.valor;
  return true;
}
function rotuloFiltroVencido(f){
  return f.tipo==='motivo' ? nomeMotivoVencido(f.valor) : f.valor;
}
function vencidosDoPeriodo(){
  const un=unidadeAtual();
  return AppEstado.dados.produtosVencidos.filter(p=>p.unidade===un && noPeriodoOuMadrugada(p.registradoEm))
    .slice().sort((a,b)=> a.registradoEm<b.registradoEm?1:-1);
}

function desenharDashboardVencidos(){
  const painel=document.getElementById('grade-stats-vencidos');
  if(!painel || !usuario) return;
  const podeVer = podeVerDashboardsUsuario(usuario);
  document.getElementById('tl-vencidos-aba-analise').classList.toggle('oculto', !podeVer);
  if(!podeVer) return;

  const un=unidadeAtual();
  const lista=vencidosDoPeriodo();
  const totalItens=lista.reduce((s,p)=>s+p.quantidade,0);
  const totalPrejuizo=lista.reduce((s,p)=>s+p.prejuizo,0);
  const porVencido=lista.filter(p=>p.motivoTipo==='vencido').length;
  const porAvariado=lista.filter(p=>p.motivoTipo==='avariado').length;
  const porPerdido=lista.filter(p=>p.motivoTipo==='perdido').length;

  document.getElementById('sub-dashboard-vencidos').textContent = `${nomeUnidade(un)} · ${rotuloPeriodoDoPainel()}`;
  painel.innerHTML =
      statTelaHTML(fmt(totalPrejuizo),'prejuízo estimado', totalPrejuizo>0?'ruim':'bom')
    + statTelaHTML(totalItens,'itens perdidos', totalItens>0?'ruim':'bom')
    + statTelaHTML(porVencido,'por vencimento')
    + statTelaHTML(porAvariado+porPerdido,`${porAvariado} avariados · ${porPerdido} perdidos`);

  const porProduto={};
  lista.forEach(p=>{
    const r=porProduto[p.produto] || (porProduto[p.produto]={chave:p.produto, nome:p.produto, valor:0});
    r.valor+=p.quantidade;
  });
  const ordenar=(a,b)=>b.valor-a.valor;
  document.getElementById('ranking-produtos-vencidos').innerHTML = rankingFiltroHTML('vencidos',
    Object.values(porProduto).sort(ordenar).slice(0,6), 'produto', 'Nenhum produto no período.', 'neutra');
  const motivos=['vencido','avariado','perdido'].map(m=>({chave:m, nome:nomeMotivoVencido(m), valor:lista.filter(p=>p.motivoTipo===m).length}))
    .filter(m=>m.valor).sort(ordenar);
  document.getElementById('ranking-motivos-vencidos').innerHTML = rankingFiltroHTML('vencidos', motivos, 'motivo', 'Nenhuma ocorrência no período.', 'neutra');
}

function desenharListaVencidos(){
  const estado=estadoTela('vencidos');
  const todas=vencidosDoPeriodo();
  const lista=todas.filter(passaFiltroVencido);
  document.getElementById('ven-n-registros').textContent = todas.length || '';
  document.getElementById('sub-vencidos').textContent =
    `${nomeUnidade(unidadeAtual())} · ${rotuloPeriodoDoPainel()} · ${lista.length} ${lista.length===1?'registro':'registros'}`;
  document.getElementById('lista-vencidos').innerHTML = lista.length ? lista.slice(0,estado.limite).map(p=>{
    const legenda=`${p.produto} · ${nomeMotivoVencido(p.motivoTipo)} · qtd ${p.quantidade}`;
    const foto=p.foto?`<img class="miniatura-tab" src="${esc(p.foto)}" alt="Produto" data-click="abrirLightbox('${escArg(p.foto)}','${escArg(legenda)}')">`:'';
    return `<div class="ven-linha linha-detalhe" tabindex="0" role="button" data-click="abrirDetalhe('produtoVencido', '${escArg(p.id)}')">
      <span class="ven-linha-data">${dataBr(p.registradoEm)}</span>
      <span class="ven-linha-produto">${esc(p.produto)}</span>
      <span class="selo-status ${p.motivoTipo}">${nomeMotivoVencido(p.motivoTipo)}</span>
      <span class="ven-linha-qtd num">${p.quantidade} un.</span>
      <span class="ven-linha-valor num">${p.prejuizo?fmt(p.prejuizo):'—'}</span>
      <span class="ven-linha-fim">${foto}<button class="btn-mini" data-click="excluirProdutoVencido('${escArg(p.id)}')">Excluir</button></span>
    </div>`;
  }).join('')
    : `<div class="vazio">${estado.filtro?'Nenhum registro com esse filtro no período.':'Nenhum produto vencido registrado nesta unidade no período.'}</div>`;
  desenharControlesDaLista('vencidos', estado.filtro?rotuloFiltroVencido(estado.filtro):'', lista.length);
}

function desenharProdutosVencidos(){
  desenharDashboardVencidos();
  desenharListaVencidos();
  prepararComboProdutos('fv-produto','precoCusto');
  mudarAbaTela('vencidos', estadoTela('vencidos').aba||'registrar');
}
registrarListaDaTela('vencidos','registros',()=>desenharListaVencidos());

/* =========== CATÁLOGO DE PRODUTOS =========== */
function popularSelectCategoriasFormProduto(categoriaSelecionada = ''){
  const sel = document.getElementById('fp-categoria');
  if(!sel) return;
  const listaCats = (AppEstado.dados.categoriasProdutos || []).map(c => c.nome);
  // Se houver alguma categoria existente em produtos que não está na tabela, inclui também
  (AppEstado.dados.produtos || []).forEach(p => {
    if(p.categoria && !listaCats.includes(p.categoria)) listaCats.push(p.categoria);
  });
  listaCats.sort();

  sel.innerHTML = '<option value="">Selecione uma categoria...</option>' +
    listaCats.map(c => `<option value="${escArg(c)}">${esc(c)}</option>`).join('');

  if(categoriaSelecionada && listaCats.includes(categoriaSelecionada)){
    sel.value = categoriaSelecionada;
  } else if(categoriaSelecionada){
    sel.innerHTML += `<option value="${escArg(categoriaSelecionada)}">${esc(categoriaSelecionada)}</option>`;
    sel.value = categoriaSelecionada;
  } else {
    sel.value = '';
  }
}

function abrirDialogNovoProduto(){
  limparFormProduto();
  popularSelectCategoriasFormProduto('');
  const modal = document.getElementById('modal-produto');
  modal?.classList.remove('oculto');
  setTimeout(() => document.getElementById('fp-nome')?.focus(), 50);
}

function fecharDialogProduto(){
  document.getElementById('modal-produto')?.classList.add('oculto');
  limparFormProduto();
}

function limparFormProduto(){
  document.getElementById('fp-id').value = '';
  document.getElementById('fp-nome').value = '';
  document.getElementById('fp-categoria').value = '';
  document.getElementById('fp-preco-custo').value = '';
  document.getElementById('fp-preco-venda').value = '';
  document.getElementById('fp-ativo').value = 'true';
  document.getElementById('titulo-form-produto').textContent = 'Adicionar novo produto';
  document.getElementById('btn-salvar-produto').textContent = 'Salvar produto';
  document.getElementById('msg-produto').textContent = '';
}

function editarProdutoCatalogo(id){
  const p = (AppEstado.dados.produtos||[]).find(x => x.id === id);
  if(!p) return;
  document.getElementById('fp-id').value = p.id;
  document.getElementById('fp-nome').value = p.nome;
  popularSelectCategoriasFormProduto(p.categoria || '');
  document.getElementById('fp-preco-custo').value = p.precoCusto ? p.precoCusto.toFixed(2) : '';
  document.getElementById('fp-preco-venda').value = p.precoVenda ? p.precoVenda.toFixed(2) : '';
  document.getElementById('fp-ativo').value = p.ativo ? 'true' : 'false';

  document.getElementById('titulo-form-produto').textContent = 'Editar produto: ' + p.nome;
  document.getElementById('btn-salvar-produto').textContent = 'Atualizar produto';
  document.getElementById('msg-produto').textContent = '';

  const modal = document.getElementById('modal-produto');
  modal?.classList.remove('oculto');
  setTimeout(() => document.getElementById('fp-nome')?.focus(), 50);
}

/* ================= GERENCIADOR DE CATEGORIAS ================= */
function abrirDialogCategoriasProdutos(){
  cancelarEdicaoCategoriaProduto();
  desenharTabelaCategoriasModal();
  document.getElementById('modal-categorias-produtos')?.classList.remove('oculto');
  setTimeout(() => document.getElementById('fc-nome')?.focus(), 50);
}

function fecharDialogCategoriasProdutos(){
  document.getElementById('modal-categorias-produtos')?.classList.add('oculto');
  cancelarEdicaoCategoriaProduto();
  popularSelectCategoriasFormProduto(document.getElementById('fp-categoria')?.value);
  desenharProdutosCatalogo();
}

function cancelarEdicaoCategoriaProduto(){
  document.getElementById('fc-id').value = '';
  document.getElementById('fc-nome').value = '';
  document.getElementById('btn-salvar-categoria').textContent = 'Adicionar';
  document.getElementById('btn-cancelar-edicao-cat')?.classList.add('oculto');
  document.getElementById('msg-categoria').textContent = '';
}

function desenharTabelaCategoriasModal(){
  const tbody = document.getElementById('tab-categorias-produtos');
  if(!tbody) return;
  const lista = AppEstado.dados.categoriasProdutos || [];

  if(!lista.length){
    tbody.innerHTML = '<tr><td colspan="3" class="vazio">Nenhuma categoria cadastrada. Adicione acima.</td></tr>';
    return;
  }

  tbody.innerHTML = lista.map(c => {
    const qtdProds = c.total_produtos || 0;
    const podeExcluir = qtdProds === 0;
    return `<tr>
      <td><strong>${esc(c.nome)}</strong></td>
      <td class="n">${qtdProds} produto(s)</td>
      <td class="n">
        <button type="button" class="btn-mini" data-click="editarCategoriaProdutoCatalogo('${escArg(c.id)}', '${escArg(c.nome)}')">Editar</button>
        ${podeExcluir
          ? `<button type="button" class="btn-mini" data-click="excluirCategoriaProdutoCatalogo('${escArg(c.id)}', '${escArg(c.nome)}')">Excluir</button>`
          : `<span class="tracinho" title="Não pode excluir: possui produtos vinculados">—</span>`
        }
      </td>
    </tr>`;
  }).join('');
}

function editarCategoriaProdutoCatalogo(id, nome){
  document.getElementById('fc-id').value = id;
  const inpNome = document.getElementById('fc-nome');
  inpNome.value = nome;
  inpNome.focus();
  document.getElementById('btn-salvar-categoria').textContent = 'Salvar alteração';
  document.getElementById('btn-cancelar-edicao-cat')?.classList.remove('oculto');
  document.getElementById('msg-categoria').textContent = '';
}

async function salvarCategoriaProduto(){
  const id = document.getElementById('fc-id').value;
  const nome = document.getElementById('fc-nome').value.trim();
  const msg = document.getElementById('msg-categoria');

  if(!nome){
    msg.style.color = 'var(--saida)';
    msg.textContent = 'Informe o nome da categoria.';
    return;
  }

  try{
    if(id){
      await api('/produtos/categorias/'+id, {
        method: 'PUT',
        body: JSON.stringify({ nome })
      });
      msg.style.color = 'var(--entrada)';
      msg.textContent = 'Categoria atualizada com sucesso!';
    } else {
      await api('/produtos/categorias', {
        method: 'POST',
        body: JSON.stringify({ nome })
      });
      msg.style.color = 'var(--entrada)';
      msg.textContent = 'Categoria adicionada com sucesso!';
    }
    await recarregarCategoriasProdutos();
    await recarregarProdutos();
    desenharTabelaCategoriasModal();
    popularSelectCategoriasFormProduto(document.getElementById('fp-categoria')?.value);
    cancelarEdicaoCategoriaProduto();
    setTimeout(() => { if(msg) msg.textContent = ''; }, 3000);
  }catch(e){
    msg.style.color = 'var(--saida)';
    msg.textContent = e.message;
  }
}

async function excluirCategoriaProdutoCatalogo(id, nome){
  const confirma = await confirmar(`Deseja realmente excluir a categoria "${nome}"?`);
  if(!confirma) return;
  try{
    await api('/produtos/categorias/'+id, { method: 'DELETE' });
    await recarregarCategoriasProdutos();
    desenharTabelaCategoriasModal();
    popularSelectCategoriasFormProduto(document.getElementById('fp-categoria')?.value);
  }catch(e){
    avisar(e.message);
  }
}

async function alternarStatusProduto(id, novoStatus){
  try{
    await api('/produtos/'+id, {
      method: 'PUT',
      body: JSON.stringify({ ativo: novoStatus })
    });
    await recarregarProdutos();
    desenharProdutosCatalogo();
  }catch(e){
    avisar(e.message);
  }
}

async function salvarProdutoCatalogo(){
  const id = document.getElementById('fp-id').value;
  const nome = document.getElementById('fp-nome').value.trim();
  const categoria = document.getElementById('fp-categoria').value.trim() || 'Geral';
  const precoCusto = parseFloat(document.getElementById('fp-preco-custo').value) || 0;
  const precoVenda = parseFloat(document.getElementById('fp-preco-venda').value) || 0;
  const ativo = document.getElementById('fp-ativo').value === 'true';
  const msg = document.getElementById('msg-produto');

  if(!nome){
    msg.style.color = 'var(--saida)';
    msg.textContent = 'Informe o nome do produto.';
    return;
  }

  try{
    if(id){
      await api('/produtos/'+id, {
        method: 'PUT',
        body: JSON.stringify({ nome, categoria, preco_custo: precoCusto, preco_venda: precoVenda, ativo })
      });
      msg.style.color = 'var(--entrada)';
      msg.textContent = 'Produto atualizado com sucesso!';
    } else {
      await api('/produtos', {
        method: 'POST',
        body: JSON.stringify({ nome, categoria, preco_custo: precoCusto, preco_venda: precoVenda })
      });
      msg.style.color = 'var(--entrada)';
      msg.textContent = 'Produto cadastrado com sucesso!';
    }
    await recarregarProdutos();
    desenharProdutosCatalogo();
    setTimeout(() => {
      fecharDialogProduto();
    }, 600);
  }catch(e){
    msg.style.color = 'var(--saida)';
    msg.textContent = e.message;
  }
}

function filtrarProdutosCatalogo(){
  estadoTela('produtos').limite=12;
  desenharProdutosCatalogo();
}

function limparFiltrosProdutosCatalogo(){
  const elBusca = document.getElementById('filtro-prod-busca');
  const elStatus = document.getElementById('filtro-prod-status');
  const elCat = document.getElementById('filtro-prod-categoria');
  if(elBusca) elBusca.value = '';
  if(elStatus) elStatus.value = 'ativo';
  if(elCat) elCat.value = 'todas';
  filtrarProdutosCatalogo();
}

function atualizarSelectCategoriasProdutos(categorias, selecionada){
  const elCat = document.getElementById('filtro-prod-categoria');
  if(!elCat) return;
  const valorAtual = selecionada !== undefined ? selecionada : elCat.value;
  elCat.innerHTML = '<option value="todas">Todas as categorias</option>' +
    categorias.map(c => `<option value="${escArg(c)}">${esc(c)}</option>`).join('');
  if(categorias.includes(valorAtual) || valorAtual === 'todas'){
    elCat.value = valorAtual;
  } else {
    elCat.value = 'todas';
  }
}

registrarListaDaTela('produtos','catalogo',()=>desenharProdutosCatalogo());

function desenharProdutosCatalogo(){
  const estado=estadoTela('produtos');
  const listaCompleta = AppEstado.dados.produtos || [];
  const lista = document.getElementById('lista-produtos-catalogo');
  if(!lista) return;

  // Atualiza opções do combo de categoria (tabela de categorias + produtos)
  const catsCadastradas = (AppEstado.dados.categoriasProdutos || []).map(c => c.nome);
  const categoriasUnicas = Array.from(new Set([
    ...catsCadastradas,
    ...listaCompleta.map(p => (p.categoria || 'Geral').trim()).filter(Boolean)
  ])).sort();
  atualizarSelectCategoriasProdutos(categoriasUnicas);
  // clique numa barra da aba Categorias: vira o filtro de categoria do catálogo
  if(estado.filtro?.tipo==='categoria'){
    const sel=document.getElementById('filtro-prod-categoria');
    if(sel && categoriasUnicas.includes(estado.filtro.valor)) sel.value=estado.filtro.valor;
    const st=document.getElementById('filtro-prod-status'); if(st) st.value='ativo';
    estado.filtro=null;
  }

  // Parâmetros de filtro e busca
  const termoBusca = (document.getElementById('filtro-prod-busca')?.value || '').trim().toLowerCase();
  const filtroStatus = document.getElementById('filtro-prod-status')?.value || 'ativo';
  const filtroCategoria = document.getElementById('filtro-prod-categoria')?.value || 'todas';

  const listaFiltrada = listaCompleta.filter(p => {
    if(filtroStatus === 'ativo' && !p.ativo) return false;
    if(filtroStatus === 'inativo' && p.ativo) return false;
    if(filtroCategoria !== 'todas' && (p.categoria || 'Geral') !== filtroCategoria) return false;
    if(termoBusca){
      const texto = `${p.nome || ''} ${p.categoria || ''}`.toLowerCase();
      if(!texto.includes(termoBusca)) return false;
    }
    return true;
  });

  const ativos = listaCompleta.filter(p => p.ativo).length;
  document.getElementById('prod-n-catalogo').textContent = ativos || '';
  document.getElementById('grade-stats-produtos').innerHTML =
      statTelaHTML(ativos,'produtos ativos')
    + statTelaHTML(listaCompleta.length-ativos,'inativos')
    + statTelaHTML(categoriasUnicas.length,'categorias');
  document.getElementById('contagem-produtos-cadastrados').textContent =
    `${listaFiltrada.length} ${listaFiltrada.length===1?'produto':'produtos'}${listaFiltrada.length!==listaCompleta.length?' de '+listaCompleta.length:''}`;

  // aba Categorias: produtos ativos por categoria
  const porCategoria={};
  listaCompleta.filter(p=>p.ativo).forEach(p=>{
    const c=(p.categoria||'Geral').trim();
    const r=porCategoria[c] || (porCategoria[c]={chave:c, nome:c, valor:0});
    r.valor++;
  });
  document.getElementById('ranking-categorias-produtos').innerHTML = rankingFiltroHTML('produtos',
    Object.values(porCategoria).sort((a,b)=>b.valor-a.valor), 'categoria', 'Nenhum produto ativo cadastrado.', 'neutra');

  const maisEl = document.getElementById('tl-produtos-mais');
  if(!listaFiltrada.length){
    lista.innerHTML = `<div class="vazio">${listaCompleta.length === 0 ? 'Nenhum produto cadastrado no catálogo.' : 'Nenhum produto encontrado com os filtros selecionados.'}</div>`;
    maisEl?.classList.add('oculto');
    mudarAbaTela('produtos', estado.aba||'catalogo');
    return;
  }
  lista.innerHTML = listaFiltrada.slice(0,estado.limite).map(p => `
    <div class="prd-linha linha-detalhe${p.ativo?'':' inativo'}" tabindex="0" role="button" data-click="abrirDetalhe('produto', '${escArg(p.id)}')">
      <span class="prd-linha-nome">${esc(p.nome)}</span>
      <span class="selo neutro">${esc(p.categoria||'Geral')}</span>
      <span class="prd-linha-preco num"><small>custo</small> ${p.precoCusto > 0 ? fmt(p.precoCusto) : '—'}</span>
      <span class="prd-linha-preco num"><small>venda</small> ${p.precoVenda > 0 ? fmt(p.precoVenda) : '—'}</span>
      <span class="selo-status ${p.ativo ? 'pago' : 'atrasado'}">${p.ativo ? 'Ativo' : 'Inativo'}</span>
      <span class="prd-linha-fim">
        <button class="btn-mini" data-click="editarProdutoCatalogo('${escArg(p.id)}')">Editar</button>
        <button class="btn-mini" data-click="alternarStatusProduto('${escArg(p.id)}', ${!p.ativo})">${p.ativo ? 'Inativar' : 'Ativar'}</button>
      </span>
    </div>`).join('');
  maisEl?.classList.toggle('oculto', listaFiltrada.length<=estado.limite);
  mudarAbaTela('produtos', estado.aba||'catalogo');
}

/* =========== CONFIGURAÇÃO DE SUÍTES =========== */
function totalSuitesUnidade(un){
  return AppEstado.dados.suitesConfig.filter(s=>s.unidade===un).reduce((s,c)=>s+c.quantidade,0);
}

async function salvarCategoriaSuite(){
  const categoria=document.getElementById('rs-categoria').value.trim();
  const quantidade=parseInt(document.getElementById('rs-quantidade').value,10);
  const msg=document.getElementById('msg-config-suites');

  if(usuario.papel!=='admin'){
    msg.style.color='var(--saida)';
    msg.textContent='Só o diretor adiciona ou edita categorias de suíte.';
    return;
  }
  if(!categoria || !quantidade || quantidade<=0){
    msg.style.color='var(--saida)';
    msg.textContent='Informe a categoria e uma quantidade maior que zero.';
    return;
  }

  try{
    await api('/revpar/suites', { method:'POST', body: JSON.stringify({
      unidade_id: unidadeAtual(), categoria, quantidade
    }) });
    await recarregarSuitesConfig();
  }catch(e){
    msg.style.color='var(--saida)';
    msg.textContent=e.message;
    return;
  }
  document.getElementById('rs-categoria').value='';
  document.getElementById('rs-quantidade').value='';
  msg.style.color='var(--entrada)';
  msg.textContent='Categoria adicionada.';
  setTimeout(()=>{ msg.textContent=''; },3500);
  desenharConfigSuites();
}

async function excluirCategoriaSuite(id){
  if(usuario.papel!=='admin'){ avisar('Só o diretor pode remover categorias de suíte.'); return; }
  if(!await confirmarAcao('Remover essa categoria de suíte?')) return;
  const s=AppEstado.dados.suitesConfig.find(x=>x.id===id);
  if(!s) return;
  try{
    await api('/revpar/suites/'+id, { method:'DELETE' });
  }catch(e){
    avisar(e.message);
    return;
  }
  registrarExclusao('Categoria de suíte', `${s.categoria} (${s.quantidade} suíte(s))`, s.unidade);
  await recarregarSuitesConfig();
  desenharConfigSuites();
}

function desenharConfigSuites(){
  const un=unidadeAtual();
  const podeEditar = usuario.papel==='admin';
  document.getElementById('bloco-editar-suites').classList.toggle('oculto', !podeEditar);
  document.getElementById('aviso-suites-somente-diretor').classList.toggle('oculto', podeEditar);

  const lista=AppEstado.dados.suitesConfig.filter(s=>s.unidade===un);
  document.getElementById('tab-config-suites').innerHTML = lista.length ? lista.map(s=>`
    <tr>
      <td>${esc(s.categoria)}</td>
      <td class="n num">${s.quantidade}</td>
      <td class="n">${podeEditar?`<button class="btn-mini" data-click="excluirCategoriaSuite('${escArg(s.id)}')">Excluir</button>`:'—'}</td>
    </tr>`).join('') : '<tr><td colspan="3" class="vazio">Nenhuma categoria cadastrada ainda.</td></tr>';

  const total=totalSuitesUnidade(un);
  document.getElementById('total-suites-unidade').textContent=total;
  montarLinhasCategoriaRevpar();
}

/* =========== REVPAR E TREVPAR (por categoria de suíte) =========== */
function montarLinhasCategoriaRevpar(){
  const un=unidadeAtual();
  const categorias=AppEstado.dados.suitesConfig.filter(s=>s.unidade===un);
  const cont=document.getElementById('linhas-categoria-revpar');
  if(!cont) return;
  cont.innerHTML = categorias.length ? categorias.map(c=>`
    <div class="form-linha" data-categoria-id="${c.id}">
      <div class="u-coluna-dupla">
        <label>${esc(c.categoria)} (${c.quantidade} suíte${c.quantidade>1?'s':''})</label>
      </div>
      <div>
        <input type="number" class="rp-cat-usos" data-id="${c.id}" min="0" step="1" placeholder="qt. de usos">
      </div>
      <div>
        <input type="number" class="rp-cat-faturado" data-id="${c.id}" min="0" step="0.01" placeholder="faturado R$">
      </div>
    </div>`).join('')
    : '<div class="vazio">Cadastre categorias de suíte no bloco acima primeiro.</div>';
}

async function salvarRevpar(){
  const inicio=document.getElementById('rp-inicio').value;
  const fim=document.getElementById('rp-fim').value;
  const receitaExtra=parseFloat(document.getElementById('rp-receita-extra').value)||0;
  const msg=document.getElementById('msg-revpar');
  const un=unidadeAtual();

  if(!inicio || !fim){
    msg.style.color='var(--saida)';
    msg.textContent='Preencha o início e o fim do período.';
    return;
  }
  if(fim<inicio){
    msg.style.color='var(--saida)';
    msg.textContent='O fim do período não pode ser antes do início.';
    return;
  }
  const categorias=AppEstado.dados.suitesConfig.filter(s=>s.unidade===un);
  if(!categorias.length){
    msg.style.color='var(--saida)';
    msg.textContent='Cadastre ao menos uma categoria de suíte antes de preencher o período.';
    return;
  }

  const dias=diasEntre(inicio,fim)+1;
  const porCategoria=categorias.map(c=>{
    const usos=parseInt((document.querySelector(`.rp-cat-usos[data-id="${c.id}"]`)||{}).value,10)||0;
    const faturado=parseFloat((document.querySelector(`.rp-cat-faturado[data-id="${c.id}"]`)||{}).value)||0;
    return {
      categoria:c.categoria, quantidade:c.quantidade, usos, faturado,
      ocupacaoMedia: (c.quantidade>0 && dias>0) ? usos/(c.quantidade*dias) : 0,
      ticketMedio: usos>0 ? faturado/usos : 0,
      revpar: calcularRevpar(faturado, c.quantidade, dias)
    };
  });

  if(porCategoria.every(c=>c.usos===0 && c.faturado===0)){
    msg.style.color='var(--saida)';
    msg.textContent='Preencha os usos e o faturado de pelo menos uma categoria.';
    return;
  }

  const quantidadeTotal=porCategoria.reduce((s,c)=>s+c.quantidade,0);
  const usosTotal=porCategoria.reduce((s,c)=>s+c.usos,0);
  const faturadoTotal=porCategoria.reduce((s,c)=>s+c.faturado,0);
  const revparGeral=calcularRevpar(faturadoTotal, quantidadeTotal, dias);
  const trevpar=calcularRevpar(faturadoTotal+receitaExtra, quantidadeTotal, dias);

  try{
    await api('/revpar', { method:'POST', body: JSON.stringify({
      unidade_id: un, inicio, fim, receita_extra: receitaExtra,
      porCategoria: porCategoria.map(c=>({categoria:c.categoria, quantidade:c.quantidade, usos:c.usos, faturado:c.faturado}))
    }) });
    await recarregarRevpar();
  }catch(e){
    msg.style.color='var(--saida)';
    msg.textContent=e.message;
    return;
  }

  document.getElementById('rp-inicio').value='';
  document.getElementById('rp-fim').value='';
  document.getElementById('rp-receita-extra').value='';
  montarLinhasCategoriaRevpar();
  msg.style.color='var(--entrada)';
  msg.textContent=`Calculado: RevPAR geral ${fmt(revparGeral)} · TrevPAR ${fmt(trevpar)}.`;
  setTimeout(()=>{ msg.textContent=''; },6000);
  desenharRevpar();
}

async function excluirRevpar(id){
  if(!await confirmarAcao('Excluir esse registro?')) return;
  const r=AppEstado.dados.revparRegistros.find(x=>x.id===id);
  if(!r) return;
  try{
    await api('/revpar/'+id, { method:'DELETE' });
  }catch(e){
    avisar(e.message);
    return;
  }
  registrarExclusao('RevPAR', `Período ${dataBr(r.inicio)} a ${dataBr(r.fim)}`, r.unidade);
  await recarregarRevpar();
  desenharRevpar();
}

function linhaAnaliseRevparHTML(c){
  return `<tr>
    <td>${esc(c.categoria)} (${c.quantidade})</td>
    <td class="n num">${c.usos}</td>
    <td class="n num">${c.ocupacaoMedia.toFixed(2)}</td>
    <td class="n num">${fmt(c.faturado)}</td>
    <td class="n num">${fmt(c.ticketMedio)}</td>
    <td class="n neutro-forte num">${fmt(c.revpar)}</td>
  </tr>`;
}

function desenharAnaliseRevpar(){
  const un=unidadeAtual();
  const registros=AppEstado.dados.revparRegistros.filter(r=>r.unidade===un).slice().sort((a,b)=> a.registradoEm<b.registradoEm?1:-1);
  const ultimo=registros[0];
  const tab=document.getElementById('tab-analise-revpar');
  if(!tab) return;

  const faixa=document.getElementById('grade-stats-revpar');
  if(faixa) faixa.innerHTML = ultimo
    ? statTelaHTML(fmt(ultimo.revparGeral),'RevPAR')
      + statTelaHTML(fmt(ultimo.trevpar),'TrevPAR')
      + statTelaHTML(fmt(ultimo.ticketMedioGeral),'ticket médio')
      + statTelaHTML(ultimo.usosTotal,'usos no período')
    : '';
  if(!ultimo){
    document.getElementById('sub-analise-revpar').textContent = nomeUnidade(un)+' · nenhum período registrado ainda.';
    tab.innerHTML='<tr><td colspan="6" class="vazio">Preencha um período acima pra ver a análise por categoria.</td></tr>';
    return;
  }

  document.getElementById('sub-analise-revpar').textContent =
    `${nomeUnidade(un)} · ${dataBr(ultimo.inicio)} a ${dataBr(ultimo.fim)} (${ultimo.dias} dia${ultimo.dias>1?'s':''})`;

  const linhaTotal=`<tr>
    <td class="neutro-forte">Total (${ultimo.quantidadeTotal})</td>
    <td class="n neutro-forte num">${ultimo.usosTotal}</td>
    <td class="n neutro-forte num">${ultimo.ocupacaoMediaGeral.toFixed(2)}</td>
    <td class="n neutro-forte num">${fmt(ultimo.faturadoTotal)}</td>
    <td class="n neutro-forte num">${fmt(ultimo.ticketMedioGeral)}</td>
    <td class="n neutro-forte num">${fmt(ultimo.revparGeral)}</td>
  </tr>`;
  tab.innerHTML = ultimo.porCategoria.map(linhaAnaliseRevparHTML).join('') + linhaTotal;
}

function desenharComparativoRevpar(){
  const painel=document.getElementById('painel-comparativo-revpar');
  if(!painel || !usuario) return;
  const podeVer = podeVerDashboardsUsuario(usuario);
  const ids=unidadesDoUsuario();
  painel.classList.toggle('oculto', !podeVer || ids.length<2);
  if(!podeVer || ids.length<2) return;

  const maisRecentePorUnidade = ids.map(id=>{
    const registros=AppEstado.dados.revparRegistros.filter(r=>r.unidade===id).sort((a,b)=> a.registradoEm<b.registradoEm?1:-1);
    return registros[0] ? {...registros[0], unidadeId:id} : null;
  }).filter(Boolean);

  document.getElementById('sub-comparativo-revpar').textContent =
    maisRecentePorUnidade.length ? 'Último período registrado de cada unidade' : 'Nenhuma unidade com RevPAR registrado ainda';

  document.getElementById('tab-comparativo-revpar').innerHTML = maisRecentePorUnidade.length
    ? maisRecentePorUnidade.sort((a,b)=>b.revparGeral-a.revparGeral).map(r=>`
      <tr>
        <td>${nomeUnidade(r.unidadeId)}</td>
        <td class="n num">${r.quantidadeTotal}</td>
        <td class="n num">${fmt(r.faturadoTotal)}</td>
        <td class="n num">${fmt(r.faturadoTotal+(r.receitaExtra||0))}</td>
        <td class="n num">${fmt(r.ticketMedioGeral)}</td>
        <td class="n neutro-forte num">${fmt(r.revparGeral)}</td>
        <td class="n neutro-forte num">${fmt(r.trevpar)}</td>
      </tr>`).join('')
    : '<tr><td colspan="7" class="vazio">Sem dados ainda.</td></tr>';

  const dadosRevpar=maisRecentePorUnidade.map(r=>({nome:nomeUnidade(r.unidadeId), valor:r.revparGeral}));
  const dadosTrevpar=maisRecentePorUnidade.map(r=>({nome:nomeUnidade(r.unidadeId), valor:r.trevpar}));
  const maiorRevpar=Math.max(...dadosRevpar.map(d=>d.valor),1);
  const maiorTrevpar=Math.max(...dadosTrevpar.map(d=>d.valor),1);
  document.getElementById('graf-revpar').innerHTML = dadosRevpar.length ? barras(dadosRevpar,maiorRevpar,'e') : '<div class="vazio">Sem dados.</div>';
  document.getElementById('graf-trevpar').innerHTML = dadosTrevpar.length ? barras(dadosTrevpar,maiorTrevpar,'e') : '<div class="vazio">Sem dados.</div>';

  const dadosUsos=maisRecentePorUnidade.map(r=>({nome:nomeUnidade(r.unidadeId), valor:r.usosTotal}))
    .sort((a,b)=>b.valor-a.valor);
  const dadosTicket=maisRecentePorUnidade.map(r=>({nome:nomeUnidade(r.unidadeId), valor:r.ticketMedioGeral}))
    .sort((a,b)=>b.valor-a.valor);
  const dadosFaturamento=maisRecentePorUnidade.map(r=>({nome:nomeUnidade(r.unidadeId), valor:r.faturadoTotal}))
    .sort((a,b)=>b.valor-a.valor);
  const maiorUsos=Math.max(...dadosUsos.map(d=>d.valor),1);
  const maiorTicket=Math.max(...dadosTicket.map(d=>d.valor),1);
  const maiorFaturamento=Math.max(...dadosFaturamento.map(d=>d.valor),1);
  document.getElementById('graf-ranking-usos-revpar').innerHTML = dadosUsos.length ? barras(dadosUsos,maiorUsos,'e',false) : '<div class="vazio">Sem dados.</div>';
  document.getElementById('graf-ranking-ticket-revpar').innerHTML = dadosTicket.length ? barras(dadosTicket,maiorTicket,'e') : '<div class="vazio">Sem dados.</div>';
  document.getElementById('graf-ranking-faturamento-revpar').innerHTML = dadosFaturamento.length ? barras(dadosFaturamento,maiorFaturamento,'e') : '<div class="vazio">Sem dados.</div>';
}

function desenharRevpar(){
  desenharConfigSuites();
  montarLinhasCategoriaRevpar();
  desenharAnaliseRevpar();
  desenharComparativoRevpar();
  const un=unidadeAtual();
  document.getElementById('titulo-revpar').textContent='Períodos registrados — '+nomeUnidade(un);
  const lista=AppEstado.dados.revparRegistros.filter(r=>r.unidade===un).slice().sort((a,b)=> a.registradoEm<b.registradoEm?1:-1);
  document.getElementById('rev-n-periodos').textContent=lista.length||'';
  document.getElementById('tab-revpar').innerHTML = lista.length ? lista.map(r=>`
    <tr class="linha-detalhe" tabindex="0" data-click="abrirDetalhe('revpar', '${escArg(r.id)}')">
      <td>${dataBr(r.inicio)} a ${dataBr(r.fim)}</td>
      <td class="n num">${r.quantidadeTotal}</td>
      <td class="n num">${fmt(r.faturadoTotal)}</td>
      <td class="n neutro-forte num">${fmt(r.revparGeral)}</td>
      <td class="n neutro-forte num">${fmt(r.trevpar)}</td>
      <td class="n"><button class="btn-mini" data-click="excluirRevpar('${escArg(r.id)}')">Excluir</button></td>
    </tr>`).join('') : '<tr><td colspan="6" class="vazio">Nenhum período registrado ainda.</td></tr>';
  mudarAbaTela('revpar', estadoTela('revpar').aba||'registrar');
}

/* =========== VISUALIZAÇÃO (dialog de detalhes) =========== */
registrarDetalhe('produtoVencido', id=>{
  const p=AppEstado.dados.produtosVencidos.find(x=>x.id===id);
  if(!p) return null;
  return {
    tipo:nomeMotivoVencido(p.motivoTipo), titulo:p.produto, destaque:p.prejuizo ? fmt(p.prejuizo) : '', tomDestaque:'vermelho',
    campos:[
      {r:'Unidade', v:nomeUnidade(p.unidade)},
      {r:'Motivo', v:nomeMotivoVencido(p.motivoTipo)},
      {r:'Quantidade', v:String(p.quantidade)},
      {r:'Validade', v:p.validade ? dataBr(String(p.validade).slice(0,10)) : '—'},
      {r:'Prejuízo', v:p.prejuizo ? fmt(p.prejuizo) : '—'},
      {r:'Registrado em', v:dataBr(String(p.registradoEm).slice(0,10))},
      {r:'Registrado por', v:p.criadoPor||'—'}
    ],
    foto:p.foto, rotuloFoto:'Foto do produto', legenda:`${p.produto} · ${nomeMotivoVencido(p.motivoTipo)} · qtd ${p.quantidade}`
  };
});

registrarDetalhe('produto', id=>{
  const p=(AppEstado.dados.produtos||[]).find(x=>x.id===id);
  if(!p) return null;
  const margem=p.precoCusto>0 && p.precoVenda>0 ? `${fmt(p.precoVenda-p.precoCusto)} (${Math.round((p.precoVenda-p.precoCusto)/p.precoCusto*100)}% sobre o custo)` : '';
  return {
    tipo:'Produto do catálogo', titulo:p.nome,
    campos:[
      {r:'Categoria', v:p.categoria||'Geral'},
      {r:'Situação', v:p.ativo?'Ativo':'Inativo', tom:p.ativo?'verde':'vermelho'},
      {r:'Preço de custo', v:p.precoCusto>0 ? fmt(p.precoCusto) : '—'},
      {r:'Preço de venda', v:p.precoVenda>0 ? fmt(p.precoVenda) : '—'},
      {r:'Margem por unidade', v:margem, largo:true},
      {r:'Cadastrado em', v:p.criadoEm ? dataBr(String(p.criadoEm).slice(0,10)) : ''}
    ]
  };
});

registrarDetalhe('revpar', id=>{
  const r=AppEstado.dados.revparRegistros.find(x=>x.id===id);
  if(!r) return null;
  return {
    tipo:'RevPAR / TrevPAR', titulo:`${dataBr(r.inicio)} a ${dataBr(r.fim)}`, destaque:fmt(r.revparGeral),
    campos:[
      {r:'Unidade', v:nomeUnidade(r.unidade)},
      {r:'Período', v:`${r.dias} dia(s)`},
      {r:'Suítes', v:String(r.quantidadeTotal)},
      {r:'Usos', v:String(r.usosTotal)},
      {r:'Faturado em diárias', v:fmt(r.faturadoTotal)},
      {r:'Receita extra', v:fmt(r.receitaExtra)},
      {r:'Ocupação média', v:`${(r.ocupacaoMediaGeral*100).toFixed(1).replace('.',',')}%`},
      {r:'Ticket médio', v:fmt(r.ticketMedioGeral)},
      {r:'RevPAR geral', v:fmt(r.revparGeral)},
      {r:'TrevPAR', v:fmt(r.trevpar)},
      ...r.porCategoria.map(c=>({r:c.categoria, v:`${c.quantidade} suíte(s) · ${c.usos} uso(s) · ${fmt(c.faturado)} · RevPAR ${fmt(c.revpar)}`, largo:true})),
      {r:'Registrado por', v:r.criadoPor||'—'}
    ]
  };
});

registrarDetalhe('funcionario', id=>{
  const f=AppEstado.dados.funcionarios.find(x=>x.id===id);
  if(!f) return null;
  const desde=diaMenos(29);
  const faltas=AppEstado.dados.faltas.filter(x=>x.funcionarioId===f.id);
  const trocas=AppEstado.dados.trocas.filter(t=>t.funcionario1Id===f.id || t.funcionario2Id===f.id);
  let idade='';
  if(f.dataNascimento){
    const n=String(f.dataNascimento).slice(0,10), h=hoje();
    const anos=Number(h.slice(0,4))-Number(n.slice(0,4)) - (h.slice(5)<n.slice(5)?1:0);
    idade=`${dataBr(n)} (${anos} anos)`;
  }
  return {
    tipo:'Funcionário', titulo:f.nome, avatar:f.nome,
    campos:[
      {r:'Cargo', v:nomeCargo(f.cargo)},
      {r:'Unidade', v:nomeUnidade(f.unidade)},
      {r:'Telefone', v:f.telefone||'—'},
      {r:'CPF', v:f.documento||'—'},
      {r:'Nascimento', v:idade||'—'},
      {r:'Admissão', v:f.dataAdmissao ? dataBr(String(f.dataAdmissao).slice(0,10)) : '—'},
      {r:'Faltas (30 dias)', v:String(faltas.filter(x=>x.data>=desde).length)},
      {r:'Faltas (total)', v:String(faltas.length)},
      {r:'Trocas de plantão', v:String(trocas.length)},
      {r:'Cadastrado por', v:f.criadoPor||'—'}
    ]
  };
});

registrarDetalhe('falta', id=>{
  const fa=AppEstado.dados.faltas.find(x=>x.id===id);
  if(!fa) return null;
  const f=AppEstado.dados.funcionarios.find(x=>x.id===fa.funcionarioId);
  const fotos=fa.fotos||[];
  return {
    tipo:'Falta', titulo:f?f.nome:'(funcionário removido)',
    campos:[
      {r:'Data da falta', v:dataBr(fa.data)},
      {r:'Unidade', v:nomeUnidade(fa.unidade)},
      {r:'Situação', v:fa.justificada?'Justificada':'Sem justificativa', tom:fa.justificada?'verde':'vermelho'},
      {r:'Cargo', v:f?nomeCargo(f.cargo):''},
      {r:'Motivo', v:fa.motivo, largo:true},
      {r:'Atestados anexados', v:fotos.length>1 ? `${fotos.length} (mostrando o primeiro; os demais abrem na lista)` : ''},
      {r:'Registrada por', v:fa.criadoPor||'—'},
      {r:'Registrada em', v:dataHoraBr(fa.registradoEm)}
    ],
    foto:fotos[0]||'', rotuloFoto:'Atestado', legenda:`Atestado · ${f?f.nome:''} · ${dataBr(fa.data)}`
  };
});

registrarDetalhe('troca', id=>{
  const t=AppEstado.dados.trocas.find(x=>x.id===id);
  if(!t) return null;
  const nome=i=>{ const f=AppEstado.dados.funcionarios.find(x=>x.id===i); return f?f.nome:'(removido)'; };
  return {
    tipo:'Troca de plantão', titulo:`${nome(t.funcionario1Id)} ⇄ ${nome(t.funcionario2Id)}`,
    campos:[
      {r:'Turno', v:nomeTurno(t.turno)},
      {r:'Unidade', v:nomeUnidade(t.unidade)},
      {r:`Plantão de ${nome(t.funcionario1Id)}`, v:dataBr(t.data1)},
      {r:`Plantão de ${nome(t.funcionario2Id)}`, v:dataBr(t.data2)},
      {r:'Motivo', v:t.motivo, largo:true},
      {r:'Registrada por', v:t.criadoPor||'—'},
      {r:'Registrada em', v:dataHoraBr(t.registradoEm)}
    ],
    foto:t.foto, rotuloFoto:'Documento', legenda:`Troca · ${nome(t.funcionario1Id)} x ${nome(t.funcionario2Id)}`
  };
});
