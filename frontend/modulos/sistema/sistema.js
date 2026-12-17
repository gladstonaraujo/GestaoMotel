/* Módulo Sistema
 * Usuários, papéis, permissões e histórico de exclusões.
 */

/* =========== USUÁRIOS E ACESSOS (só admin) =========== */
function montarCheckboxesUnidades(marcadas){
  const marcado = id => (marcadas==='todas' || (Array.isArray(marcadas)&&marcadas.includes(id))) ? 'checked' : '';
  document.getElementById('fu-unidades').innerHTML = UNIDADES.map(u=>
    `<label><input type="checkbox" value="${u.id}" ${marcado(u.id)}> ${esc(u.nome)}</label>`
  ).join('');
}

function montarCheckboxesAbas(marcadas){
  document.getElementById('fu-abas').innerHTML = TABS_DISPONIVEIS.map(t=>
    `<label><input type="checkbox" value="${t.id}" ${marcadas.includes(t.id)?'checked':''}> ${esc(t.nome)}</label>`
  ).join('');
}

function montarCheckboxesSetoresComprovantes(marcadas){
  document.getElementById('fu-setores-comprovantes').innerHTML = SETORES_COMPROVANTES.map(s=>
    `<label><input type="checkbox" class="chk-setor-comp" value="${s.id}" ${marcadas.includes(s.id)?'checked':''}> ${esc(s.nome)}</label>`
  ).join('');
}

function montarCheckboxesPermissoesFinanceiras(marcadas){
  document.getElementById('fu-permissoes-financeiras').innerHTML = PERMISSOES_FINANCEIRAS.map(p=>
    `<label><input type="checkbox" class="chk-permissao-fin" value="${p.id}" ${marcadas.includes(p.id)?'checked':''}> ${esc(p.nome)}</label>`
  ).join('');
}

function usarAbasPadrao(){
  const papel=document.getElementById('fu-papel').value;
  montarCheckboxesAbas(abasPadraoPorPapel(papel));
}

function mudarPapelForm(){
  const papel=document.getElementById('fu-papel').value;
  const bloco=document.getElementById('bloco-unidades-form');
  if(papel==='admin'){
    bloco.classList.add('oculto');
  }else{
    bloco.classList.remove('oculto');
  }
}

function limparFormUsuario(){
  document.getElementById('fu-login-original').value='';
  document.getElementById('fu-nome').value='';
  document.getElementById('fu-login').value='';
  document.getElementById('fu-senha').value='';
  document.getElementById('fu-senha').placeholder='defina uma senha';
  document.getElementById('fu-papel').value='funcionario';
  montarCheckboxesUnidades([]);
  montarCheckboxesAbas(abasPadraoPorPapel('funcionario'));
  montarCheckboxesSetoresComprovantes(setoresComprovantesPadraoPorPapel('funcionario'));
  document.getElementById('fu-escopo-comprovantes').value=escopoComprovantesPadraoPorPapel('funcionario');
  montarCheckboxesPermissoesFinanceiras([]);
  document.getElementById('fu-ve-dashboards').checked=false;
  mudarPapelForm();
  document.getElementById('titulo-form-usuario').textContent='Adicionar usuário';
  document.getElementById('btn-cancelar-usuario').classList.add('oculto');
  document.getElementById('msg-usuario').textContent='';
}

function editarUsuario(login){
  const u=AppEstado.dados.usuarios.find(x=>x.login===login);
  if(!u) return;
  document.getElementById('fu-login-original').value=u.id;
  document.getElementById('fu-nome').value=u.nome;
  document.getElementById('fu-login').value=u.login;
  document.getElementById('fu-senha').value='';
  document.getElementById('fu-senha').placeholder='deixe em branco para manter a senha atual';
  document.getElementById('fu-papel').value=u.papel;
  montarCheckboxesUnidades(u.unidades);
  montarCheckboxesAbas(abasDoUsuario(u));
  montarCheckboxesSetoresComprovantes(setoresComprovantesDoUsuario(u));
  document.getElementById('fu-escopo-comprovantes').value=escopoComprovantesDoUsuario(u);
  montarCheckboxesPermissoesFinanceiras(permissoesFinanceirasDoUsuario(u));
  document.getElementById('fu-ve-dashboards').checked=podeVerDashboardsUsuario(u);
  mudarPapelForm();
  document.getElementById('titulo-form-usuario').textContent='Editar usuário — '+u.nome;
  document.getElementById('btn-cancelar-usuario').classList.remove('oculto');
  document.getElementById('msg-usuario').textContent='';
  document.getElementById('tela-usuarios').scrollIntoView({behavior:'smooth',block:'end'});
}

async function excluirUsuario(login){
  if(login===usuario.login){
    avisar('Você não pode excluir o usuário com que está logado agora.');
    return;
  }
  const u=AppEstado.dados.usuarios.find(x=>x.login===login);
  if(!u) return;
  if(!await confirmarAcao(`Excluir o acesso de ${u.nome} (${u.login})?`)) return;
  try{
    await api('/usuarios/'+u.id, { method:'DELETE' });
  }catch(e){
    avisar(e.message);
    return;
  }
  registrarExclusao('Usuário', `${u.nome} (${u.login}) — ${rotuloPapel(u.papel)}`, null);
  await recarregarUsuarios();
  desenharUsuarios();
}

/* =========== CHECKLIST DE VISTORIA — gerenciar perguntas (só diretor) =========== */
function limparFormItemVistoria(){
  const aba=abaChecklistAtual();
  document.getElementById('giv-id-original').value='';
  document.getElementById('giv-nome').value='';
  document.getElementById('giv-categoria').value = aba==='rapida' ? 'garagem' : aba;
  document.getElementById('giv-rapida').checked = aba==='rapida';
  document.getElementById('btn-cancelar-item-vistoria').classList.add('oculto');
  document.getElementById('titulo-form-item-vistoria').textContent='Adicionar pergunta';
  document.getElementById('msg-item-vistoria').textContent='';
}

// aba aberta do editor: uma categoria ou 'rapida' (só as perguntas da vistoria rápida)
function abaChecklistAtual(){
  const aba=AppEstado.ui.abaChecklist;
  return aba==='rapida' || CATEGORIAS_VISTORIA.some(c=>c.id===aba) ? aba : CATEGORIAS_VISTORIA[0].id;
}

function mudarAbaChecklist(aba){
  AppEstado.ui.abaChecklist=aba;
  if(!document.getElementById('giv-id-original').value) limparFormItemVistoria();
  desenharGerenciarItensVistoria();
}

// grava a nova sequência das perguntas de uma categoria e redesenha (também restaura a lista se falhar)
async function salvarOrdemChecklist(ids, idFoco){
  try{
    await api('/vistorias/catalogo-itens/ordem', { method:'PUT', body:JSON.stringify({ ids }) });
    await recarregarCatalogoVistoria();
  }catch(e){
    avisar(e.message);
  }
  desenharGerenciarItensVistoria();
  if(idFoco) [...document.querySelectorAll('.chk-alca')].find(a=>a.dataset.id===idFoco)?.focus();
}

// teclado: seta para cima/baixo com a alça em foco
function moverItemVistoria(id, sentido){
  const it=AppEstado.dados.itensVistoria.find(i=>i.id===id);
  if(!it) return;
  const ids=AppEstado.dados.itensVistoria.filter(i=>i.ativo!==false && i.categoria===it.categoria).map(i=>i.id);
  const de=ids.indexOf(id), para=de+sentido;
  if(de<0 || para<0 || para>=ids.length) return;
  ids.splice(para,0,ids.splice(de,1)[0]);
  return salvarOrdemChecklist(ids, id);
}

/* arrastar para reordenar: pointer events (mouse e toque) numa alça por linha.
 * Feedback: uma cópia da linha acompanha o ponteiro, a linha de origem vira o "espaço" de destino
 * (tracejado) e as demais deslizam para abrir lugar. */
let arrasteChecklist=null;

function criarFantasmaChecklist(linha, y){
  const caixa=linha.getBoundingClientRect();
  const fantasma=document.createElement('div');
  fantasma.className='chk-fantasma';
  fantasma.style.width=caixa.width+'px';
  fantasma.style.left=caixa.left+'px';
  fantasma.innerHTML='<span class="chk-fantasma-alca">⠿</span><span class="chk-fantasma-nome"></span>';
  fantasma.querySelector('.chk-fantasma-nome').textContent=linha.children[1].textContent.trim();
  document.body.appendChild(fantasma);
  return { fantasma, deslocamento:y-caixa.top, altura:caixa.height };
}

function moverFantasmaChecklist(y){
  const { fantasma, deslocamento }=arrasteChecklist;
  fantasma.style.top=(y-deslocamento)+'px';
}

// troca a linha de lugar e anima as vizinhas (FLIP) para não "pularem"
function posicionarLinhaChecklist(linha, alvo){
  const tbody=linha.parentNode;
  const antes=new Map([...tbody.children].map(r=>[r,r.getBoundingClientRect().top]));
  if(alvo) tbody.insertBefore(linha, alvo); else tbody.appendChild(linha);
  [...tbody.children].forEach(r=>{
    if(r===linha) return;
    const delta=antes.get(r)-r.getBoundingClientRect().top;
    if(!delta) return;
    r.style.transition='none';
    r.style.transform=`translateY(${delta}px)`;
    requestAnimationFrame(()=>{
      r.style.transition='transform .16s cubic-bezier(.23,1,.32,1)';
      r.style.transform='';
    });
  });
}

document.addEventListener('pointerdown', e=>{
  const alca=e.target.closest?.('.chk-alca');
  if(!alca || e.button>0) return;
  const linha=alca.closest('tr');
  e.preventDefault();
  alca.setPointerCapture(e.pointerId);
  linha.classList.add('arrastando');
  document.body.classList.add('arrastando-checklist');
  arrasteChecklist={ linha, alca, antes:[...linha.parentNode.children].map(r=>r.dataset.id), ...criarFantasmaChecklist(linha, e.clientY) };
  moverFantasmaChecklist(e.clientY);
});
document.addEventListener('pointermove', e=>{
  if(!arrasteChecklist) return;
  moverFantasmaChecklist(e.clientY);
  const { linha }=arrasteChecklist;
  const irmas=[...linha.parentNode.children].filter(r=>r!==linha);
  const alvo=irmas.find(r=>{ const caixa=r.getBoundingClientRect(); return e.clientY<caixa.top+caixa.height/2; });
  const posicaoAtual=linha.nextElementSibling;
  if((alvo||null)!==posicaoAtual) posicionarLinhaChecklist(linha, alvo||null);
});
function terminarArrasteChecklist(){
  if(!arrasteChecklist) return;
  const { linha, antes, fantasma }=arrasteChecklist;
  arrasteChecklist=null;
  fantasma.remove();
  linha.classList.remove('arrastando');
  document.body.classList.remove('arrastando-checklist');
  const depois=[...linha.parentNode.children].map(r=>r.dataset.id);
  // sem idFoco: depois de um arrasto o foco não volta à alça (senão aparece o anel de foco)
  if(depois.join()!==antes.join()) salvarOrdemChecklist(depois);
}
document.addEventListener('pointerup', terminarArrasteChecklist);
document.addEventListener('pointercancel', terminarArrasteChecklist);
document.addEventListener('keydown', e=>{
  const alca=e.target.closest?.('.chk-alca');
  if(!alca || (e.key!=='ArrowUp' && e.key!=='ArrowDown')) return;
  e.preventDefault();
  moverItemVistoria(alca.dataset.id, e.key==='ArrowUp'?-1:1);
});

function editarItemVistoria(id){
  const it=AppEstado.dados.itensVistoria.find(i=>i.id===id);
  if(!it) return;
  document.getElementById('giv-id-original').value=it.id;
  document.getElementById('giv-nome').value=it.nome;
  document.getElementById('giv-categoria').value=it.categoria;
  document.getElementById('giv-rapida').checked=AppEstado.dados.itensVistoriaRapida.includes(it.id);
  document.getElementById('btn-cancelar-item-vistoria').classList.remove('oculto');
  document.getElementById('titulo-form-item-vistoria').textContent='Editar pergunta';
  document.getElementById('giv-nome').focus();
  document.getElementById('msg-item-vistoria').textContent='';
}

async function excluirItemVistoria(id){
  if(!await confirmarAcao('Remover essa pergunta do checklist? Vistorias já feitas continuam guardando a resposta antiga.')) return;
  const it=AppEstado.dados.itensVistoria.find(i=>i.id===id);
  try{
    await api('/vistorias/catalogo-itens/'+encodeURIComponent(id), { method:'DELETE' });
    await recarregarCatalogoVistoria();
  }catch(e){
    avisar(e.message);
    return;
  }
  registrarExclusao('Pergunta do checklist de vistoria', it?it.nome:id, null);
  desenharGerenciarItensVistoria();
}

async function salvarItemVistoria(){
  const idOriginal=document.getElementById('giv-id-original').value;
  const nome=document.getElementById('giv-nome').value.trim();
  const categoria=document.getElementById('giv-categoria').value;
  const naRapida=document.getElementById('giv-rapida').checked;
  const msg=document.getElementById('msg-item-vistoria');

  if(!nome){
    msg.style.color='var(--saida)';
    msg.textContent='Escreva o texto da pergunta.';
    return;
  }

  try{
    const corpo=JSON.stringify({ nome, categoria, na_rapida:naRapida });
    if(idOriginal) await api('/vistorias/catalogo-itens/'+encodeURIComponent(idOriginal), { method:'PUT', body:corpo });
    else await api('/vistorias/catalogo-itens', { method:'POST', body:corpo });
    await recarregarCatalogoVistoria();
  }catch(e){
    msg.style.color='var(--saida)';
    msg.textContent=e.message;
    return;
  }

  msg.style.color='var(--entrada)';
  msg.textContent = idOriginal ? 'Pergunta atualizada.' : 'Pergunta adicionada.';
  limparFormItemVistoria();
  setTimeout(()=>{ msg.textContent=''; },4000);
  desenharGerenciarItensVistoria();
}

function desenharGerenciarItensVistoria(){
  if(!usuario || usuario.papel!=='admin') return;

  const ativos=AppEstado.dados.itensVistoria.filter(i=>i.ativo!==false);
  const rapidas=ativos.filter(i=>AppEstado.dados.itensVistoriaRapida.includes(i.id));
  const aba=abaChecklistAtual();

  const abas=CATEGORIAS_VISTORIA.map(c=>({id:c.id, nome:c.nome, n:ativos.filter(i=>i.categoria===c.id).length}))
    .concat([{id:'rapida', nome:'Vistoria rápida', n:rapidas.length}]);
  document.getElementById('chk-abas').innerHTML=abas.map(a=>
    `<button type="button" role="tab" class="chk-aba" aria-selected="${a.id===aba}" data-click="mudarAbaChecklist('${escArg(a.id)}')">${esc(a.nome)} <span class="chk-aba-n">${a.n}</span></button>`
  ).join('');

  const naRapida=aba==='rapida';
  const lista=naRapida ? rapidas : ativos.filter(i=>i.categoria===aba);
  document.getElementById('chk-dica').textContent = naRapida
    ? 'Perguntas que aparecem na vistoria rápida de início de plantão, de todas as categorias. Para tirar ou pôr uma pergunta aqui, edite-a em sua categoria.'
    : 'A ordem abaixo é a ordem do formulário de vistoria. Arraste pela alça ⠿ para mudar a posição (no teclado, use as setas com a alça em foco).';
  document.getElementById('chk-cabecalho').innerHTML = naRapida
    ? '<tr><th>Categoria</th><th>Pergunta</th><th class="n">Ação</th></tr>'
    : '<tr><th class="chk-ordem">Ordem</th><th>Pergunta</th><th class="n">Vistoria rápida</th><th class="n">Ação</th></tr>';

  const colunas=naRapida?3:4;
  document.getElementById('tab-itens-vistoria').innerHTML = lista.length ? lista.map((it,i)=>{
    const acoes=`<button class="btn-mini" data-click="editarItemVistoria('${escArg(it.id)}')">Editar</button>
        <button class="btn-mini" data-click="excluirItemVistoria('${escArg(it.id)}')">Excluir</button>`;
    if(naRapida){
      const cat=CATEGORIAS_VISTORIA.find(c=>c.id===it.categoria);
      return `<tr><td>${esc(cat?cat.nome:it.categoria)}</td><td>${esc(it.nome)}</td><td class="n">${acoes}</td></tr>`;
    }
    return `<tr data-id="${esc(it.id)}">
      <td class="chk-ordem"><button type="button" class="chk-alca" data-id="${esc(it.id)}" aria-label="Arrastar para reordenar (ou use as setas do teclado)" title="Arraste para reordenar">⠿</button></td>
      <td>${esc(it.nome)}</td>
      <td class="n">${AppEstado.dados.itensVistoriaRapida.includes(it.id)?'Sim':'—'}</td>
      <td class="n">${acoes}</td>
    </tr>`;
  }).join('') : `<tr><td colspan="${colunas}" class="vazio">Nenhuma pergunta nesta aba.</td></tr>`;

  if(!document.getElementById('giv-id-original').value) limparFormItemVistoria();
}

/* =========== UNIDADES (só admin) =========== */
function desenharUnidades(){
  if(usuario.papel!=='admin') return;
  document.getElementById('tab-unidades').innerHTML = UNIDADES_TODAS.map(u=>`
    <tr>
      <td>${esc(u.nome)}</td>
      <td>${u.ativa?'<span class="selo dia">Ativa</span>':'<span class="selo noite">Desativada</span>'}</td>
      <td class="n">
        <button class="btn-mini" data-click="renomearUnidade('${escArg(u.id)}')">Renomear</button>
        <button class="btn-mini" data-click="alternarUnidadeAtiva('${escArg(u.id)}')">${u.ativa?'Desativar':'Reativar'}</button>
      </td>
    </tr>`).join('') || '<tr><td colspan="3" class="vazio">Nenhuma unidade cadastrada.</td></tr>';
}

// recarrega a lista e redesenha tudo que depende dela (seletor do topo, menu, checkboxes de usuários)
async function atualizarAposMudarUnidades(){
  await carregarUnidades();
  atualizarCabecalho();
  montarCheckboxesUnidades([]);
  window.montarUnidadesNotaFiscal?.(); // lista de rateio das notas fiscais (módulo Financeiro)
  desenhar();
}

async function salvarUnidade(){
  const campo=document.getElementById('fun-nome');
  const msg=document.getElementById('msg-unidade');
  const nome=campo.value.trim();
  if(!nome){ msg.style.color='var(--saida)'; msg.textContent='Informe o nome da unidade.'; return; }
  try{
    await api('/unidades', { method:'POST', body: JSON.stringify({ nome }) });
  }catch(e){
    msg.style.color='var(--saida)'; msg.textContent=e.message; return;
  }
  campo.value='';
  msg.style.color='var(--entrada)'; msg.textContent=`Unidade "${nome}" adicionada.`;
  setTimeout(()=>{ msg.textContent=''; },5000);
  await atualizarAposMudarUnidades();
}

async function renomearUnidade(id){
  const u=UNIDADES_TODAS.find(x=>x.id===id);
  if(!u) return;
  const nome=await pedirValor('Novo nome da unidade:', u.nome);
  if(nome===null || !nome.trim() || nome.trim()===u.nome) return;
  try{
    await api('/unidades/'+encodeURIComponent(id), { method:'PUT', body: JSON.stringify({ nome: nome.trim() }) });
  }catch(e){ avisar(e.message); return; }
  await atualizarAposMudarUnidades();
}

async function alternarUnidadeAtiva(id){
  const u=UNIDADES_TODAS.find(x=>x.id===id);
  if(!u) return;
  const desativar=u.ativa;
  if(desativar && !await confirmarAcao(`Desativar "${u.nome}"? Ela some dos seletores e ninguém consegue lançar nela, mas o histórico fica guardado e dá pra reativar depois.`)) return;
  try{
    await api('/unidades/'+encodeURIComponent(id), { method:'PUT', body: JSON.stringify({ ativa: !desativar }) });
  }catch(e){ avisar(e.message); return; }
  await atualizarAposMudarUnidades();
}

function desenharHistoricoExclusoes(){
  const cont=document.getElementById('tab-historico-exclusoes');
  if(!cont || usuario.papel!=='admin') return;

  const lista=AppEstado.dados.historicoExclusoes.slice().sort((a,b)=> a.horaCompleta<b.horaCompleta?1:-1);
  const desde=diaMenos(29);
  const noPeriodo=lista.filter(h=>h.quando>=desde);
  const porPessoa={};
  noPeriodo.forEach(h=> porPessoa[h.excluidoPor]=(porPessoa[h.excluidoPor]||0)+1);
  const pessoaMaisAtiva=Object.entries(porPessoa).sort((a,b)=>b[1]-a[1])[0];

  document.getElementById('grade-stats-exclusoes').innerHTML = [
    cartaoKpi({
      rotulo:'Exclusões registradas (total)',
      valor:String(lista.length),
      destaque:true,
      apoio:`${noPeriodo.length} ocorrência(s) nos últimos 30 dias`
    }),
    cartaoKpi({
      rotulo:'Últimos 30 dias',
      valor:String(noPeriodo.length),
      classeValor:noPeriodo.length > 0 ? 'negativo' : 'positivo',
      apoio:noPeriodo.length > 0 ? 'ações de exclusão recentes' : 'nenhuma exclusão recente'
    }),
    cartaoKpi({
      rotulo:'Usuário com mais registros',
      valor:pessoaMaisAtiva ? pessoaMaisAtiva[0] : '—',
      apoio:pessoaMaisAtiva ? `${pessoaMaisAtiva[1]} exclusão(ões) no período recente` : 'sem registros recentes'
    })
  ].join('');

  cont.innerHTML = lista.length ? lista.map(h=>`
    <tr class="linha-detalhe" tabindex="0" data-click="abrirDetalhe('exclusao', '${escArg(h.id)}')">
      <td>${dataBr(h.quando)}</td>
      <td>${esc(h.excluidoPor)}</td>
      <td>${esc(h.tipo)}</td>
      <td>${esc(h.descricao)}</td>
      <td>${esc(h.unidade?nomeUnidade(h.unidade):'—')}</td>
    </tr>`).join('') : '<tr><td colspan="5" class="vazio">Nenhuma exclusão registrada ainda.</td></tr>';
}

async function salvarUsuario(){
  const idOriginal=document.getElementById('fu-login-original').value;
  const nome=document.getElementById('fu-nome').value.trim();
  const login=document.getElementById('fu-login').value.trim().toLowerCase();
  const senha=document.getElementById('fu-senha').value;
  const papel=document.getElementById('fu-papel').value;
  const marcadas=[...document.querySelectorAll('#fu-unidades input:checked')].map(c=>c.value);
  const abasMarcadas=[...document.querySelectorAll('#fu-abas input:checked')].map(c=>c.value);
  const setoresComprovantesMarcados=[...document.querySelectorAll('.chk-setor-comp:checked')].map(c=>c.value);
  const escopoComprovantesEscolhido=document.getElementById('fu-escopo-comprovantes').value;
  const permissoesFinanceirasMarcadas=[...document.querySelectorAll('.chk-permissao-fin:checked')].map(c=>c.value);
  const podeVerDashboards=document.getElementById('fu-ve-dashboards').checked;
  const msg=document.getElementById('msg-usuario');

  if(!nome || !login || (!idOriginal && !senha)){
    msg.style.color='var(--saida)';
    msg.textContent='Preencha nome, usuário e senha.';
    return;
  }
  if(papel!=='admin' && marcadas.length===0){
    msg.style.color='var(--saida)';
    msg.textContent='Marque pelo menos uma unidade para este nível de acesso.';
    return;
  }
  if(abasMarcadas.length===0){
    msg.style.color='var(--saida)';
    msg.textContent='Marque pelo menos uma aba visível pra esse usuário.';
    return;
  }

  const payload={
    nome, login, papel, todas_unidades: papel==='admin',
    unidades: papel==='admin' ? [] : marcadas,
    abas: abasMarcadas,
    pode_ver_dashboards: podeVerDashboards,
    escopo_comprovantes: escopoComprovantesEscolhido,
    secoes_comprovantes: setoresComprovantesMarcados,
    permissoes_financeiras: permissoesFinanceirasMarcadas,
  };
  if(senha) payload.senha=senha;

  try{
    if(idOriginal){
      await api('/usuarios/'+idOriginal, { method:'PUT', body: JSON.stringify(payload) });
    }else{
      await api('/usuarios', { method:'POST', body: JSON.stringify(payload) });
    }
    await recarregarUsuarios();
  }catch(e){
    msg.style.color='var(--saida)';
    msg.textContent=e.message;
    return;
  }

  if(idOriginal && usuario.id===idOriginal){
    // editou o próprio usuário logado — atualiza os dados usados na tela agora mesmo
    // (o token continua com as permissões antigas até o próximo login)
    const atualizado=AppEstado.dados.usuarios.find(u=>u.id===idOriginal);
    if(atualizado) usuario=atualizado;
  }

  msg.style.color='var(--entrada)';
  msg.textContent=(idOriginal?'Usuário atualizado: ':'Usuário criado: ')+nome+'.';
  limparFormUsuario();
  desenharUsuarios();
  atualizarCabecalho();
}

function desenharUsuarios(){
  document.getElementById('tab-usuarios').innerHTML = AppEstado.dados.usuarios.map(u=>{
    const unidadesTxt = u.unidades==='todas' ? 'Todas as unidades' : u.unidades.map(nomeUnidade).join(', ');
    const voceTxt = u.login===usuario.login ? '<span class="voce-selo">(você)</span>' : '';
    const minhasAbas=abasDoUsuario(u);
    const nomesAbas=minhasAbas.map(id=>{
      const t=TABS_DISPONIVEIS.find(x=>x.id===id);
      return t?t.nome:id;
    });
    const abasTxt = `<span title="${nomesAbas.join(', ')}">${minhasAbas.length} aba(s)</span>`;
    const dashTxt = podeVerDashboardsUsuario(u)
      ? '<span class="selo-status pago">Vê</span>'
      : '<span class="selo-status atrasado">Não vê</span>';
    const minhasPermissoesFin=permissoesFinanceirasDoUsuario(u);
    const nomesPermissoesFin=minhasPermissoesFin.map(id=>{
      const p=PERMISSOES_FINANCEIRAS.find(x=>x.id===id);
      return p?p.nome:id;
    });
    const finTxt = minhasPermissoesFin.length
      ? `<span class="selo-status pago" title="${nomesPermissoesFin.join(', ')}">${minhasPermissoesFin.length} permissão(ões)</span>`
      : '<span class="selo-status atrasado">Nenhuma</span>';
    return `<tr class="linha-detalhe" tabindex="0" data-click="abrirDetalhe('usuario', '${escArg(u.login)}')">
      <td>${esc(u.nome)}${voceTxt}</td>
      <td>${esc(u.login)}</td>
      <td><span class="selo-papel ${u.papel}">${rotuloPapel(u.papel)}</span></td>
      <td>${unidadesTxt}</td>
      <td>${abasTxt}</td>
      <td class="n">${dashTxt}</td>
      <td class="n">${finTxt}</td>
      <td class="n">
        <button class="btn-mini" data-click="editarUsuario('${escArg(u.login)}')">Editar</button>
        ${u.login!==usuario.login?` <button class="btn-mini" data-click="excluirUsuario('${escArg(u.login)}')">Excluir</button>`:''}
      </td>
    </tr>`;
  }).join('');
}

/* =========== PRIMEIROS PASSOS (só admin) =========== */
// Cada passo se verifica pelos dados que já existem; a ordem segue a dependência entre eles
// (não dá para lançar sem unidade, nem escalar sem usuário...). `acao` é o nome da ação declarativa.
function passosDeConfiguracao(){
  const d=AppEstado.dados;
  const unidades=UNIDADES.length;
  const comSuites=UNIDADES.filter(u=>d.suitesConfig.some(s=>s.unidade===u.id)).length;
  const comEquipe=UNIDADES.filter(u=>d.funcionarios.some(f=>f.unidade===u.id)).length;
  const usuariosExtras=d.usuarios.filter(u=>u.papel!=='admin').length;
  const tiposAtivos=d.tiposDespesa.filter(t=>t.ativo).length;
  const produtosAtivos=d.produtos.filter(p=>p.ativo).length;
  const plural=(n,um,varios)=>`${n} ${n===1?um:varios}`;

  return [
    {titulo:'Unidades da rede', porque:'Tudo no sistema pertence a uma unidade: caixa, boletos, equipe e suítes.',
     feito:unidades>0, detalhe:unidades ? plural(unidades,'unidade ativa','unidades ativas') : 'Nenhuma unidade cadastrada.',
     acao:'unidades', rotulo:'Abrir Unidades'},
    {titulo:'Usuários e acessos', porque:'Gerentes, funcionários e inspetores só entram nas unidades e telas que você liberar.',
     feito:usuariosExtras>0, detalhe:usuariosExtras ? plural(usuariosExtras,'usuário cadastrado','usuários cadastrados')+' além de você' : 'Só você tem acesso por enquanto.',
     acao:'usuarios', rotulo:'Cadastrar usuários'},
    {titulo:'Suítes de cada unidade', porque:'Dão a base do RevPAR e da ocupação: quantas suítes cada unidade tem, por categoria.',
     feito:unidades>0 && comSuites===unidades, detalhe:`${comSuites} de ${unidades} unidades configuradas`,
     acao:'revpar', rotulo:'Configurar suítes'},
    {titulo:'Tipos de despesa', porque:'Folha, FGTS, energia, impostos… A tela Despesas só aceita tipos que existam aqui.',
     feito:tiposAtivos>0, detalhe:tiposAtivos ? plural(tiposAtivos,'tipo ativo','tipos ativos') : 'Nenhum tipo ativo.',
     acao:'impostos', rotulo:'Gerenciar tipos'},
    {titulo:'Catálogo de produtos', porque:'O consumo do plantão e o controle de vencidos usam esta lista.',
     feito:produtosAtivos>0, detalhe:produtosAtivos ? plural(produtosAtivos,'produto ativo','produtos ativos') : 'Nenhum produto cadastrado.',
     acao:'produtos', rotulo:'Cadastrar produtos'},
    {titulo:'Equipe de cada unidade', porque:'Faltas, trocas de plantão e aniversários dependem da equipe cadastrada.',
     feito:unidades>0 && comEquipe===unidades, detalhe:`${comEquipe} de ${unidades} unidades com equipe`,
     acao:'funcionarios', rotulo:'Cadastrar equipe'},
    {titulo:'Primeiro lançamento no caixa', porque:'Com o caixa rodando, o Painel e as Finanças passam a mostrar resultado.',
     feito:d.lancamentos.length>0, detalhe:d.lancamentos.length ? plural(d.lancamentos.length,'lançamento registrado','lançamentos registrados') : 'Nada lançado ainda.',
     acao:'novo-lancamento', rotulo:'Fazer um lançamento'}
  ];
}

function desenharConfiguracao(){
  const passos=passosDeConfiguracao();
  const concluidos=passos.filter(p=>p.feito).length;
  const proximo=passos.findIndex(p=>!p.feito);
  document.getElementById('cfg-contagem').textContent=`${concluidos}/${passos.length}`;
  document.getElementById('cfg-legenda').textContent = concluidos===passos.length ? 'tudo pronto' : 'passos concluídos';
  document.getElementById('cfg-preenche').style.width=Math.round(concluidos/passos.length*100)+'%';

  document.getElementById('cfg-passos').innerHTML=passos.map((p,i)=>{
    const ehProximo=i===proximo;
    const estado=p.feito ? 'feito' : ehProximo ? 'proximo' : 'pendente';
    const comando = p.acao==='novo-lancamento' ? 'abrirNovoLancamento()' : `abrir('${p.acao}')`;
    const podeAbrir = p.acao==='novo-lancamento' ? podeAbrirNovoLancamento() : podeAbrirTela(p.acao);
    const botao = podeAbrir
      ? `<button type="button" class="${ehProximo?'btn-salvar':'btn-cancelar'}" data-click="${comando}">${p.feito?'Rever':esc(p.rotulo)}</button>`
      : '<span class="cfg-sem-acesso">Gerenciado pelo suporte</span>';
    return `<li class="cfg-passo ${estado}">
      <span class="cfg-marca" aria-hidden="true">${p.feito?'<svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>':i+1}</span>
      <div class="cfg-texto">
        <h3>${esc(p.titulo)}${ehProximo?'<span class="cfg-etiqueta">Próximo passo</span>':''}</h3>
        <p>${esc(p.porque)}</p>
        <small class="cfg-detalhe">${esc(p.detalhe)}</small>
      </div>
      <div class="cfg-acao">${botao}</div>
    </li>`;
  }).join('');
}

/* =========== VISUALIZAÇÃO (dialog de detalhes) =========== */
registrarDetalhe('usuario', login=>{
  const u=AppEstado.dados.usuarios.find(x=>x.login===login);
  if(!u) return null;
  const abas=abasDoUsuario(u).map(id=>(TABS_DISPONIVEIS.find(t=>t.id===id)||{}).nome||id);
  const perms=permissoesFinanceirasDoUsuario(u).map(id=>(PERMISSOES_FINANCEIRAS.find(p=>p.id===id)||{}).nome||id);
  return {
    tipo:'Usuário', titulo:u.nome, avatar:u.nome,
    campos:[
      {r:'Usuário', v:u.login},
      {r:'Nível', v:rotuloPapel(u.papel)},
      {r:'Unidades', v:u.unidades==='todas' ? 'Todas as unidades' : u.unidades.map(nomeUnidade).join(', '), largo:true},
      {r:'Dashboards', v:podeVerDashboardsUsuario(u)?'Vê':'Não vê', tom:podeVerDashboardsUsuario(u)?'verde':'vermelho'},
      {r:'Abas liberadas', v:abas.join(', ')||'Nenhuma', largo:true},
      {r:'Permissões financeiras', v:perms.join(', ')||'Nenhuma', largo:true}
    ]
  };
});

registrarDetalhe('exclusao', id=>{
  const h=AppEstado.dados.historicoExclusoes.find(x=>x.id===id);
  if(!h) return null;
  return {
    tipo:'Exclusão registrada', titulo:h.tipo,
    campos:[
      {r:'O que era', v:h.descricao, largo:true},
      {r:'Unidade', v:h.unidade?nomeUnidade(h.unidade):'—'},
      {r:'Quem excluiu', v:h.excluidoPor},
      {r:'Quando', v:dataHoraBr(h.horaCompleta||h.quando)}
    ]
  };
});
