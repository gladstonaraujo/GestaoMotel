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

const PAPEIS_USUARIO=[
  {id:'funcionario', nome:'Funcionário',        desc:'Lança, não exclui'},
  {id:'inspetor',    nome:'Vistoria de suítes', desc:'Só a aba de vistoria'},
  {id:'gerente',     nome:'Gerente',            desc:'Lança e exclui nas unidades dele'},
  {id:'admin',       nome:'Administrador geral',desc:'Vê todas as unidades'}
];

// o <select> escondido guarda o valor; os cartões só o mostram e o mudam
function mudarPapelForm(){
  const papel=document.getElementById('fu-papel').value;
  document.getElementById('bloco-unidades-form').classList.toggle('oculto', papel==='admin');
  document.getElementById('fu-papeis').innerHTML = PAPEIS_USUARIO.map(p=>
    `<button type="button" class="fu-papel-opcao" aria-pressed="${p.id===papel}" data-click="escolherPapelUsuario('${escArg(p.id)}')">
       <strong>${esc(p.nome)}</strong><small>${esc(p.desc)}</small>
     </button>`).join('');
  atualizarContagensUsuarioForm();
}

// o botão "Editar usuário" do dialog de visualização: fecha o dialog e abre o formulário
function editarUsuarioDoDetalhe(login){
  fecharDetalhe();
  editarUsuario(login);
}

function escolherPapelUsuario(papel){
  document.getElementById('fu-papel').value=papel;
  mudarPapelForm();
}

function marcarTodosUsuarioForm(idGrupo, marcar){
  document.querySelectorAll(`#${idGrupo} input[type=checkbox]`).forEach(c=>{ c.checked=marcar; });
  atualizarContagensUsuarioForm();
}

// "3 de 19" ao lado de cada seção: dá pra conferir o formulário sem rolar
function atualizarContagensUsuarioForm(){
  const conta=(id,total)=>{
    const n=document.querySelectorAll(`#${id} input:checked`).length;
    return `${n} de ${total}`;
  };
  const poe=(id,txt)=>{ const el=document.getElementById(id); if(el) el.textContent=txt; };
  poe('fu-conta-unidades', conta('fu-unidades', UNIDADES.length));
  poe('fu-conta-abas', conta('fu-abas', TABS_DISPONIVEIS.length));
  const setores=document.querySelectorAll('#fu-setores-comprovantes input:checked').length;
  const perms=document.querySelectorAll('#fu-permissoes-financeiras input:checked').length;
  const dash=document.getElementById('fu-ve-dashboards').checked;
  const partes=[];
  if(setores) partes.push(setores+(setores===1?' setor':' setores'));
  if(perms) partes.push(perms+(perms===1?' permissão':' permissões'));
  if(dash) partes.push('dashboards');
  poe('fu-conta-avancado', partes.join(' · ') || 'nada marcado');
}

// duas visões na mesma tela: a lista ou o formulário, nunca as duas juntas
function mostrarVisaoUsuarios(qual){
  document.getElementById('usr-lista').classList.toggle('oculto', qual!=='lista');
  document.getElementById('usr-form').classList.toggle('oculto', qual!=='form');
  window.scrollTo({top:0, behavior:'instant'});
}

function novoUsuario(){
  limparFormUsuario();
  document.getElementById('msg-usuarios-lista').textContent='';
  mostrarVisaoUsuarios('form');
  document.getElementById('fu-nome').focus({preventScroll:true});
}

function cancelarFormUsuario(){
  limparFormUsuario();
  mostrarVisaoUsuarios('lista');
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
  document.getElementById('sub-form-usuario').textContent='Defina quem é a pessoa, o que ela pode abrir e em quais unidades.';
  document.getElementById('msg-usuario').textContent='';
  document.querySelector('.fu-avancado')?.removeAttribute('open');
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
  document.getElementById('titulo-form-usuario').textContent='Editar '+u.nome;
  document.getElementById('sub-form-usuario').textContent='Usuário: '+u.login+' · deixe a senha em branco para manter a atual.';
  document.getElementById('msg-usuario').textContent='';
  document.getElementById('msg-usuarios-lista').textContent='';
  mostrarVisaoUsuarios('form');
  document.getElementById('fu-nome').focus({preventScroll:true});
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
    : '<tr><th class="chk-ordem">Ordem</th><th>Pergunta</th><th class="n chk-col-rapida">Vistoria rápida</th><th class="n">Ação</th></tr>';

  const colunas=naRapida?3:4;
  document.getElementById('tab-itens-vistoria').innerHTML = lista.length ? lista.map((it,i)=>{
    const acoes=`<button class="btn-mini" data-click="editarItemVistoria('${escArg(it.id)}')">Editar</button>
        <button class="btn-mini" data-click="excluirItemVistoria('${escArg(it.id)}')">Excluir</button>`;
    if(naRapida){
      const cat=CATEGORIAS_VISTORIA.find(c=>c.id===it.categoria);
      return `<tr><td>${esc(cat?cat.nome:it.categoria)}</td><td>${esc(it.nome)}</td><td class="n">${acoes}</td></tr>`;
    }
    const naVistoriaRapida=AppEstado.dados.itensVistoriaRapida.includes(it.id);
    return `<tr data-id="${esc(it.id)}">
      <td class="chk-ordem"><button type="button" class="chk-alca" data-id="${esc(it.id)}" aria-label="Arrastar para reordenar (ou use as setas do teclado)" title="Arraste para reordenar">⠿</button></td>
      <td>${esc(it.nome)}${naVistoriaRapida?'<small class="chk-rapida-selo">Vistoria rápida</small>':''}</td>
      <td class="n chk-col-rapida">${naVistoriaRapida?'Sim':'—'}</td>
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

  const lista=AppEstado.dados.historicoExclusoes;
  const desde=diaMenos(29);
  const noPeriodo=lista.filter(h=>h.quando>=desde);
  const porPessoa={};
  noPeriodo.forEach(h=> porPessoa[h.excluidoPor]=(porPessoa[h.excluidoPor]||0)+1);
  const pessoaMaisAtiva=Object.entries(porPessoa).sort((a,b)=>b[1]-a[1])[0];

  document.getElementById('grade-stats-exclusoes').innerHTML = [
    statTelaHTML(lista.length, 'exclusões registradas'),
    statTelaHTML(noPeriodo.length, 'nos últimos 30 dias', noPeriodo.length ? 'ruim' : 'bom'),
    pessoaMaisAtiva ? statTelaHTML(pessoaMaisAtiva[1], 'de '+esc(pessoaMaisAtiva[0])+' · quem mais apagou') : ''
  ].join('');

  prepararFiltrosExclusoes();
  listarExclusoes();
}

// as listas de tipo, pessoa e unidade vêm do que existe no histórico; a escolha atual é mantida
function prepararFiltrosExclusoes(){
  const lista=AppEstado.dados.historicoExclusoes;
  const unicos=campo=>[...new Set(lista.map(campo).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'pt-BR'));
  const opcoes=(id, todos, itens)=>{
    const sel=document.getElementById(id);
    const atual=sel.value;
    sel.innerHTML=`<option value="">${esc(todos)}</option>` + itens.map(([valor,nome])=>`<option value="${esc(valor)}">${esc(nome)}</option>`).join('');
    sel.value = itens.some(([valor])=>valor===atual) ? atual : '';
  };
  opcoes('he-tipo','Todos os tipos', unicos(h=>h.tipo).map(t=>[t,t]));
  opcoes('he-quem','Todas as pessoas', unicos(h=>h.excluidoPor).map(p=>[p,p]));
  const unidades=unicos(h=>h.unidade).map(id=>[id,nomeUnidade(id)]).sort((a,b)=>a[1].localeCompare(b[1],'pt-BR'));
  opcoes('he-unidade','Todas as unidades', unidades);
}

function semAcExclusao(t){ return String(t||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase(); }

function filtrosExclusoesAtivos(){
  return !!(document.getElementById('he-busca').value.trim() || document.getElementById('he-periodo').value!=='todos'
    || document.getElementById('he-tipo').value || document.getElementById('he-quem').value || document.getElementById('he-unidade').value);
}

function filtrarExclusoes(){
  estadoTela('exclusoes').limite=25;
  listarExclusoes();
}

// do dialog de uma exclusão: mostra só as dessa pessoa
function filtrarExclusoesPorPessoa(nome){
  fecharDetalhe();
  limparFiltrosExclusoes();
  const sel=document.getElementById('he-quem');
  if(![...sel.options].some(o=>o.value===nome)) return;
  sel.value=nome;
  filtrarExclusoes();
}

function limparFiltrosExclusoes(){
  document.getElementById('he-busca').value='';
  document.getElementById('he-periodo').value='todos';
  ['he-tipo','he-quem','he-unidade'].forEach(id=>{ document.getElementById(id).value=''; });
  filtrarExclusoes();
}

function mostrarMaisExclusoes(){
  estadoTela('exclusoes').limite+=25;
  listarExclusoes();
}

function listarExclusoes(){
  const todas=AppEstado.dados.historicoExclusoes.slice().sort((a,b)=> a.horaCompleta<b.horaCompleta?1:-1);
  const termo=semAcExclusao(document.getElementById('he-busca').value).trim();
  const dias=document.getElementById('he-periodo').value;
  const tipo=document.getElementById('he-tipo').value;
  const quem=document.getElementById('he-quem').value;
  const unidade=document.getElementById('he-unidade').value;
  const desde = dias==='todos' ? null : diaMenos(Number(dias)-1);

  const filtradas=todas.filter(h=>(!desde || h.quando>=desde) && (!tipo || h.tipo===tipo) && (!quem || h.excluidoPor===quem)
    && (!unidade || h.unidade===unidade)
    && (!termo || semAcExclusao(`${h.descricao} ${h.tipo} ${h.excluidoPor} ${h.unidade?nomeUnidade(h.unidade):''}`).includes(termo)));

  const estado=estadoTela('exclusoes');
  if(!estado.limite) estado.limite=25;
  const visiveis=filtradas.slice(0,estado.limite);
  const ativos=filtrosExclusoesAtivos();

  document.getElementById('he-limpar').classList.toggle('oculto', !ativos);
  document.getElementById('he-contagem').textContent = todas.length
    ? (ativos ? `${filtradas.length} de ${todas.length} exclusões` : `${todas.length} exclusões`) : '';
  document.getElementById('he-mais').classList.toggle('oculto', filtradas.length<=estado.limite);

  document.getElementById('tab-historico-exclusoes').innerHTML = visiveis.length ? visiveis.map(h=>`
    <tr class="linha-detalhe" tabindex="0" data-click="abrirDetalhe('exclusao', '${escArg(h.id)}')">
      <td>${dataBr(h.quando)}</td>
      <td>${esc(h.excluidoPor)}</td>
      <td>${esc(h.tipo)}</td>
      <td>${esc(h.descricao)}</td>
      <td>${esc(h.unidade?nomeUnidade(h.unidade):'—')}</td>
    </tr>`).join('')
    : `<tr><td colspan="5" class="vazio">${todas.length ? 'Nenhuma exclusão com esses filtros.' : 'Nenhuma exclusão registrada ainda.'}</td></tr>`;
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

  limparFormUsuario();
  AppEstado.ui.usuarioNovo=login;
  document.getElementById('usr-busca').value='';
  estadoTela('usuarios').papel='todos';
  mostrarVisaoUsuarios('lista');
  const aviso=document.getElementById('msg-usuarios-lista');
  aviso.textContent=(idOriginal?'Usuário atualizado: ':'Usuário criado: ')+nome+'.';
  desenharUsuarios();
  atualizarCabecalho();
  document.querySelector('.usr-linha.novo')?.scrollIntoView({block:'nearest'});
}

const ICONES_USR={
  editar:'<path d="M4 20h4L19 9l-4-4L4 16v4z"/><path d="M13.5 6.5l4 4"/>',
  excluir:'<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>'
};
function botaoAcaoUsuario(acao, login, rotulo, icone, perigo){
  return `<button type="button" class="usr-acao${perigo?' perigo':''}" data-click="${acao}('${escArg(login)}')" title="${rotulo}" aria-label="${rotulo}"><svg viewBox="0 0 24 24" aria-hidden="true">${ICONES_USR[icone]}</svg></button>`;
}
function iniciaisUsuario(nome){
  const p=String(nome||'?').trim().split(/\s+/).filter(Boolean);
  return ((p[0]||'?')[0]+(p.length>1?p[p.length-1][0]:'')).toUpperCase();
}
function tomUsuario(nome){ let h=0; for(const c of String(nome)) h=(h*31+c.charCodeAt(0))%5; return h; }
function semAcUsuario(t){ return String(t||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase(); }

function filtrarUsuariosPapel(papel){
  estadoTela('usuarios').papel=papel;
  desenharUsuarios();
}

function desenharUsuarios(){
  const todos=AppEstado.dados.usuarios;
  const estado=estadoTela('usuarios');
  const papelAtivo=estado.papel||'todos';
  const termo=semAcUsuario(document.getElementById('usr-busca')?.value||'').trim();
  const contagem=papel=>papel==='todos' ? todos.length : todos.filter(u=>u.papel===papel).length;

  // filtro por nível: só aparecem os níveis que existem, cada um com a sua contagem
  const niveis=[{id:'todos',nome:'Todos'}, ...PAPEIS_USUARIO.map(p=>({id:p.id,nome:p.nome})).filter(p=>contagem(p.id)>0)];
  document.getElementById('usr-niveis').innerHTML = niveis.map(n=>
    `<button type="button" class="tl-seg-btn" aria-selected="${n.id===papelAtivo}" data-click="filtrarUsuariosPapel('${escArg(n.id)}')">${esc(n.nome)} <span class="usr-n">${contagem(n.id)}</span></button>`
  ).join('');

  const lista=todos.filter(u=>(papelAtivo==='todos'||u.papel===papelAtivo)
    && (!termo || semAcUsuario(u.nome).includes(termo) || semAcUsuario(u.login).includes(termo)));

  document.getElementById('tab-usuarios').innerHTML = lista.length ? lista.map(u=>{
    const unidadesTxt = u.unidades==='todas' ? 'Todas as unidades'
      : u.unidades.length===1 ? nomeUnidade(u.unidades[0])
      : u.unidades.length+' unidades';
    const unidadesTitulo = u.unidades==='todas' ? '' : u.unidades.map(nomeUnidade).join(', ');
    const minhasAbas=abasDoUsuario(u);
    const nomesAbas=minhasAbas.map(id=>(TABS_DISPONIVEIS.find(x=>x.id===id)||{}).nome||id).join(', ');
    const perms=permissoesFinanceirasDoUsuario(u);
    const pilulas=[`<span class="usr-pilula" title="${esc(nomesAbas)}">${minhasAbas.length} ${minhasAbas.length===1?'aba':'abas'}</span>`];
    if(podeVerDashboardsUsuario(u)) pilulas.push('<span class="usr-pilula ok">Dashboards</span>');
    if(perms.length) pilulas.push(`<span class="usr-pilula ok" title="${esc(perms.map(id=>(PERMISSOES_FINANCEIRAS.find(p=>p.id===id)||{}).nome||id).join(', '))}">${perms.length} perm. financeira${perms.length>1?'s':''}</span>`);
    const eu=u.login===usuario.login;
    const tom=tomUsuario(u.nome);
    const botoesAcao=botaoAcaoUsuario('editarUsuario',u.login,'Editar','editar') + (eu?'':botaoAcaoUsuario('excluirUsuario',u.login,'Excluir','excluir',true));
    const classeNova=u.login===AppEstado.ui.usuarioNovo ? ' novo' : '';
    return `<div class="usr-linha linha-detalhe${classeNova}" tabindex="0" data-click="abrirDetalhe('usuario', '${escArg(u.login)}')">
      <span class="usr-avatar tom-${tom}" aria-hidden="true">${esc(iniciaisUsuario(u.nome))}</span>
      <span class="usr-id"><strong>${esc(u.nome)}${eu?'<span class="voce-selo">(você)</span>':''}</strong><small>${esc(u.login)}</small></span>
      <span class="usr-papel"><span class="selo-papel ${u.papel}">${rotuloPapel(u.papel)}</span></span>
      <span class="usr-unid" ${unidadesTitulo?`title="${esc(unidadesTitulo)}"`:''}>${esc(unidadesTxt)}</span>
      <span class="usr-meta">${pilulas.join('')}</span>
      <span class="usr-acoes">${botoesAcao}</span>
    </div>`;
  }).join('')
  : `<div class="usr-vazio"><strong>${termo?'Ninguém encontrado':'Nenhum usuário neste nível'}</strong><span>${termo?'Confira a grafia ou limpe a busca.':'Escolha outro nível acima.'}</span></div>`;
  AppEstado.ui.usuarioNovo=null;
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
  const liberadas=permissoesFinanceirasDoUsuario(u);
  const setores=setoresComprovantesDoUsuario(u).map(id=>(SETORES_COMPROVANTES.find(x=>x.id===id)||{}).nome||id);
  const todasAbas=abas.length===TABS_DISPONIVEIS.length;
  const unidadesChips = u.unidades==='todas' ? ['Todas as unidades'] : u.unidades.map(nomeUnidade);
  const loginArg = escArg(u.login);
  return {
    tipo:'Usuário', titulo:u.nome, avatar:u.nome,
    acao:`editarUsuarioDoDetalhe('${loginArg}')`, acaoRotulo:'Editar usuário',
    campos:[
      {r:'Usuário', v:u.login},
      {r:'Nível', v:rotuloPapel(u.papel)},
      {r:'Unidades', chips:unidadesChips, resumo:u.unidades==='todas'||unidadesChips.length<2?'':String(unidadesChips.length)},
      {r:'Abas liberadas', chips:todasAbas?['Todas as abas']:abas, resumo:`${abas.length} de ${TABS_DISPONIVEIS.length}`, vazio:'Nenhuma aba liberada'},
      {r:'Permissões financeiras', itens:PERMISSOES_FINANCEIRAS.map(p=>({t:p.nome, on:liberadas.includes(p.id)})), resumo:`${liberadas.length} de ${PERMISSOES_FINANCEIRAS.length}`},
      {r:'Dashboards', v:podeVerDashboardsUsuario(u)?'Vê':'Não vê', tom:podeVerDashboardsUsuario(u)?'verde':'vermelho'},
      {r:'Setores de comprovantes', chips:setores, vazio:'Nenhum setor'}
    ]
  };
});

registrarDetalhe('exclusao', id=>{
  const h=AppEstado.dados.historicoExclusoes.find(x=>x.id===id);
  if(!h) return null;
  const dias=diasEntre(h.quando, hoje());
  const relativo = dias<=0 ? 'hoje' : dias===1 ? 'ontem' : `há ${dias} dias`;
  const outras=AppEstado.dados.historicoExclusoes.filter(x=>x.excluidoPor===h.excluidoPor && x.id!==h.id).length;
  const quemArg=escArg(h.excluidoPor);
  return {
    // o título é o que foi apagado; o tipo vai no alto, como contexto
    tipo:`Exclusão registrada · ${h.tipo}`, titulo:h.descricao,
    campos:[
      {r:'Quem excluiu', v:h.excluidoPor},
      {r:'Quando', v:`${dataHoraBr(h.horaCompleta||h.quando)} · ${relativo}`},
      {r:'Unidade', v:h.unidade?nomeUnidade(h.unidade):'Sem unidade'},
      {r:'Outras desta pessoa', v:outras ? `${outras} no histórico` : 'Nenhuma'}
    ],
    ...(outras ? {acao:`filtrarExclusoesPorPessoa('${quemArg}')`, acaoRotulo:`Ver as ${outras+1} de ${h.excluidoPor}`} : {})
  };
});
