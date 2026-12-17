# Changelog

Mudanças significativas do sistema de gestão financeira da rede A2.
Formato baseado em [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/), agrupado por data de publicação.

Seções usadas: **Adicionado**, **Alterado**, **Corrigido**, **Segurança**, **Removido**.
Quando houver migração de banco, ela aparece em **Banco de dados**. O painel de publicação
(`deploy/painel/abrir-painel.cmd`) aplica sozinho as que faltam;
o comando `psql` de cada uma fica para aplicar à mão, se precisar.

Ao publicar, a seção **[Não publicado]** recebe a data da publicação (o painel faz isso sozinho
quando a opção "Registrar a publicação no CHANGELOG" está marcada).

## [Não publicado]

## 2026-12-17

### Alterado
- **Checklist de vistoria:** o editor de perguntas saiu da tela de Vistoria de suítes e virou uma tela própria no grupo **Sistema** (só o diretor). Editar uma pergunta não apaga mais as marcações de uma vistoria em andamento: o checklist passa a usar a lista nova na próxima vez que a Vistoria é aberta. As perguntas passaram a ser **salvas no banco** (antes ficavam só no navegador e voltavam ao padrão ao recarregar a página); "Excluir" agora desativa a pergunta, e o histórico de vistorias continua mostrando o texto dela. O editor ganhou **abas por categoria** (Garagem, Banheiro, Suíte, Consumo) e uma aba **Vistoria rápida** com as perguntas do início de plantão; dentro de cada categoria dá para **reordenar arrastando** pela alça (mouse ou toque; no teclado, setas com a alça em foco), e a vistoria de suítes segue essa ordem.
- **Formulário de vistoria de suítes:** ficou mais curto de preencher. Tudo começa como OK e o inspetor só toca em **Problema** nos itens com defeito (antes eram dois botões por pergunta). Cada área (Garagem, Banheiro, Suíte, Consumo) tem o botão **Confirmar área**, que fecha a área e abre a próxima; o topo mostra "N de 4 áreas confirmadas" e quantos problemas foram marcados, e o **Salvar** só libera com todas as áreas confirmadas (a vistoria rápida tem uma área só). O que está sendo preenchido vira **rascunho guardado no aparelho**, por unidade e por 24 horas: ao recarregar a página ou trocar de unidade e voltar, a vistoria continua de onde parou (as fotos não entram no rascunho). Mudar as perguntas no Sistema durante uma vistoria não perde mais as marcações.
- **Tela de Vistoria de suítes mais enxuta e interativa:** em vez de uma página longa, a tela tem três abas com indicador deslizante: **Registrar** (o formulário), **Com problema** (histórico) e **Análise** (só diretor e gerente). Os seis cartões de KPI viraram uma faixa de uma linha, e os rankings (categorias, suítes e itens) ficam lado a lado em barras clicáveis: tocar numa barra abre o histórico já filtrado por aquele problema, com um chip para remover o filtro. O histórico virou uma lista de linhas compactas (suíte, quando, resumo dos problemas, quantidade) que abre o diálogo de detalhes, com "Mostrar mais" no fim; ele agora segue o filtro "Período do painel" como o resto da tela. A análise ganhou sub-abas (Onde mais falha · Recorrentes · Últimas). Animações curtas e só com propósito (troca de aba, crescimento das barras, resposta ao toque), desligadas para quem usa "reduzir movimento".
- **Manutenção de terceiros e Consumo do plantão no mesmo padrão da Vistoria:** cada tela passou a ter abas com indicador deslizante: **Registrar**, a lista (**Chamados** / **Registros**, com contador) e **Análise** (só quem pode ver os dashboards). Os cartões de KPI viraram uma faixa de uma linha e os rankings viraram barras clicáveis: tocar numa barra (serviço, suíte ou produto) abre a lista já filtrada, com um chip para remover o filtro. As listas viraram linhas compactas que abrem o diálogo de detalhes, com "Mostrar mais" no fim (no Consumo, saiu o "Ver todos" e o aviso de rodapé), e agora seguem o filtro "Período do painel". Os chamados de manutenção feitos de madrugada passam a contar no plantão do dia anterior (08h às 08h), como no resto do sistema; antes um chamado feito depois da meia-noite ficava fora do período e sumia da lista. Abas, sub-abas, filtro e barras são um componente só, usado pelas três telas.
- **Produtos vencidos e Funcionários no mesmo padrão:** **Produtos vencidos** ganhou abas (**Registrar**, **Registros** com contagem e **Análise**), faixa de números no lugar dos cartões grandes, rankings de produto e de motivo em barras clicáveis que filtram a lista (com chip para remover o filtro), linhas compactas que abrem os detalhes e "Mostrar mais". Em **Funcionários** saíram os três avisos empilhados acima das abas: a troca em andamento virou uma linha fina sob o título, as próximas trocas foram para a aba **Trocas**, e a aba **Faltas** ganhou a faixa de números (o "sem justificativa" é um botão que filtra), "Quem mais faltou" clicável, contador vermelho na aba quando há falta sem justificativa e navegação por setas entre as abas. A lista de faltas agora segue o período do painel. Registros feitos na madrugada (antes das 08h) aparecem no período corrente. Por baixo, o componente de abas/filtros foi para o núcleo (`core/telas.js` e `styles.css`) e é compartilhado pelas cinco telas.
- **Produtos (catálogo) e RevPAR no mesmo padrão:** **Produtos** ganhou as abas **Catálogo** e **Categorias**, faixa de números (ativos, inativos, categorias), linhas compactas que abrem os detalhes e "Mostrar mais" no lugar da paginação; na aba Categorias, as barras de produtos por categoria filtram o catálogo com um toque. **RevPAR** foi dividido em **Registrar** (configuração das suítes e preenchimento do período), **Períodos** (com contagem) e **Análise** (faixa com RevPAR, TrevPAR, ticket médio e usos, a tabela por categoria e o comparativo entre unidades).
- **Formulário de vistoria mais fácil de usar (principalmente no celular):** a linha inteira do item é o botão (48px de altura; OK por padrão, um toque marca problema, outro desmarca), com ícone de estado e a descrição do problema abrindo suavemente logo abaixo. O andamento ficou fixo no topo, com um chip por área (✓ ao confirmar, contador vermelho de problemas) que leva até a área, e a barra de **Salvar** fica sempre visível no rodapé com o resumo ("2 de 4 áreas · 1 problema"). Salvar com algo faltando agora leva até o que falta (campo da suíte, primeira área pendente ou foto) em vez de ficar desabilitado sem explicação. O turno já vem sugerido pela hora, o bloco de fotos só aparece quando há problema marcado (com selo "obrigatório") e marcar de novo um item de uma área já confirmada reabre a confirmação.
- **Dialog da exclusão registrada mais claro:** o título agora é o que foi apagado (antes era só o tipo), com o tipo no alto como contexto; quem excluiu, quando (com "hoje", "ontem" ou "há N dias"), unidade e quantas outras exclusões a pessoa tem. Quando há outras, o botão **Ver as N de <pessoa>** fecha o dialog e filtra o histórico por ela.
- **Histórico de exclusões com busca e filtros:** busca (sem diferenciar acentos) no que foi apagado, quem apagou, tipo e unidade; filtros por período (hoje, 7 ou 30 dias), tipo, pessoa e unidade, cada lista montada com o que existe no histórico; contagem "N de M exclusões", botão **Limpar filtros** e **Mostrar mais** (25 por vez). Os cartões grandes viraram a faixa de números das outras telas.
- **Telas do Sistema sem a barra de unidade, data e período:** Checklist de vistoria, Unidades e Histórico de exclusões não dependem desses filtros e deixaram de mostrá-los (Usuários e Primeiros passos já tinham saído). No **Checklist de vistoria** o formulário de pergunta cabe numa linha (pergunta, categoria e salvar), então a lista aparece sem rolar; no celular a coluna "Vistoria rápida" vira um selo sob o nome e os botões Editar/Excluir deixam de ficar cortados.
- **Dialog de visualização do usuário mais claro:** as abas liberadas, as unidades e os setores de comprovantes aparecem como etiquetas que quebram de linha (com a contagem, ex.: "7 de 19", ou "Todas as abas"), e as permissões financeiras listam as quatro com ✓ (liberada) ou – (não liberada), em vez de um texto separado por vírgulas. O dialog ganhou o botão **Editar usuário**. O mesmo dialog aceita agora listas de etiquetas, listas de itens e uma ação principal para outras telas.
- **Usuários e acessos em duas visões:** a lista e o formulário deixaram de dividir a mesma tela. A lista fica sozinha, com busca por nome/usuário, filtro por nível com contagem, linhas compactas (avatar, nível, unidades, abas/dashboards/permissões) e editar/excluir por ícone (visíveis ao passar o cursor; sempre visíveis no celular). **Adicionar** e **Editar** abrem só o formulário, com botão "Usuários" para voltar, nível de acesso em cartões, contagem "3 de 19" nas seções, "Marcar todas / Limpar", comprovantes e permissões recolhidos e barra de salvar fixa no rodapé. Ao salvar, volta para a lista e destaca a linha.
- **Lançar movimento — gerente e diretor veem os lançamentos de todos:** a lista dos últimos 7 dias deixou de mostrar só o que a própria pessoa lançou. O gerente vê os da sua unidade e o diretor os de todas, com as colunas **Unidade** (quando há mais de uma) e **Lançado por**; a lista rola dentro do painel com o cabeçalho fixo. Funcionário continua vendo só os seus.
- **Painel — "Movimento por dia" com rolagem:** a tabela agora rola dentro do painel (mesma altura máxima dos "Alertas de despesas") e o cabeçalho fica fixo, em vez de esticar a tela em períodos longos.
- **Vistoria só começa depois de informar a suíte:** o checklist fica travado (esmaecido, com o aviso "Informe o número ou nome da suíte para liberar o checklist") até o campo da suíte ser preenchido, e trava de novo se o campo for apagado.
- **Busca de produto no Consumo do plantão e em Produtos vencidos:** a lista nativa do navegador (escura e solta ao lado do campo) foi trocada por uma lista própria logo abaixo do campo, com nome, categoria e preço, filtro sem acento, setas/Enter/Esc e clique.
- **Banco de dados:** `database/migracoes/2026-12-17-checklist-vistoria-ativo.sql` (coluna `ativo`) e `2026-12-17-checklist-vistoria-ordem.sql` (coluna `ordem`) no catálogo de perguntas.
- **Visual das demais telas:** Painel, Extrato, Despesas, Boletos, Vistoria e as outras telas passaram a seguir a mesma linguagem da Finanças: números grandes no lugar dos blocos escuros, réguas finas no lugar de cartões e sombras, tabelas só com linhas, botões que respondem ao toque. Nenhuma função mudou; vale também no tema escuro. No celular, o filtro "Período do painel" deixou de ultrapassar a largura da tela. Funcionários também perdeu as caixas, contagens (vistorias, chamados) usam um número menor que os valores em reais, e as abas da Finanças rolam na horizontal no celular em vez de quebrar a linha. Nas tabelas, valores e botões de ação (Editar/Excluir) não quebram mais de linha, e o formulário de compra conjunta mostra unidade e valor lado a lado.
- **Menu:** a barra lateral ficou mais curta. Extrato do dia, Comprovantes, Compras parceladas, Boletos e Pix, Despesas, Boletos administrativo e Notas fiscais deixaram o menu e passaram a ser abertas de dentro de **Finanças** (seção "Mais em Finanças" no Resumo). Nada foi removido: as telas e os links antigos continuam funcionando, o menu mantém "Finanças" marcado enquanto uma delas está aberta e o topo mostra "‹ Finanças" para voltar. Quem não tem acesso à Finanças continua vendo essas telas no menu. "Lançar movimento" foi para o grupo **Dia a dia** (antes "Operação"), e o grupo "Caixa" deixou de existir.

### Corrigido
- **"Período do painel" nas telas por unidade:** o filtro aparecia em todas as telas, mas os indicadores de Consumo do plantão, Vistoria, Manutenção, Produtos vencidos e da faixa de Funcionários ficavam fixos nos últimos 30 dias. Agora seguem o período escolhido (dia, 7 dias, 30 dias ou datas personalizadas) e o subtítulo mostra qual é. O PDF do consumo também. Os alertas de prioridade continuam olhando 30 dias, por serem regra de detecção.
- **Consumo do plantão enxuto:** a tela ficava muito longa. Os três indicadores agora ficam lado a lado, o ranking de produtos mostra os 5 primeiros em duas colunas e com a quantidade, o turno foi para a mesma linha de produto e quantidade, a lista de itens a registrar rola ao passar de 4 itens e a tabela mostra os 8 registros mais recentes ("Ver todos" mostra o resto). Cada linha mostra no máximo 3 itens (+N) e abre o diálogo com a lista completa. "Registrado por" aparecia como código em consumo do plantão, manutenção e produtos vencidos; agora mostra o nome.
- **Campos de valor e quantidade:** o navegador deixava digitar "-", "+", "e" e repetir sinais ("1--0000000") mesmo com mínimo zero. Agora todos os campos numéricos do sistema só aceitam dígitos e um separador decimal (ponto ou vírgula), no máximo 2 casas nos valores em reais e nenhuma nas quantidades inteiras (parcelas, unidades…), com teto de R$ 10.000.000 (o mesmo do servidor). Colar texto sujo ("R$ -1.234,56") vira um número limpo (1234.56), girar a rodinha do mouse não altera mais o valor do campo e o celular abre o teclado numérico. A regra vale também para campos criados por JavaScript (novo arquivo core/entradas.js).

### Adicionado
- **Finanças — aba Evolução (dia a dia, mês a mês):** nova aba em Finanças com um seletor de mês (‹ ›, "Este mês"). Mostra o resultado do mês (e a variação contra o mês anterior, nos mesmos dias quando o mês ainda está em andamento), o gráfico do **resultado acumulado** com o mês anterior tracejado para comparar, o gráfico de **barras do resultado de cada dia** (com melhor e pior dia) e a tabela **dia a dia** com entradas, saídas do caixa, despesas pagas fora do caixa, resultado e acumulado, mais o total. O seletor **Acumulado** alterna entre zerar a cada mês (com o mês anterior tracejado para comparar) e **continuar entre os meses**: o gráfico vira o saldo acumulado desde o início, começando no saldo com que o mês abriu, e a coluna Acumulado da tabela segue a mesma escolha. Segue a escolha de unidades de Finanças (uma, várias ou todas).
- **Finanças — paginação, ordenação e ajustes de layout:** a tabela de **Movimentos** ganhou paginação (25, 50 ou 100 por página, com "26–50 de 226" e botões de página; qualquer filtro volta para a página 1) no lugar do limite de 200 linhas. Os títulos das tabelas de Movimentos, Compras e Dia a dia (Evolução) ordenam ao clicar (clique de novo para inverter; seta mostra a coluna ativa). A tabela de **Compras** registradas foi reorganizada (colunas com largura definida, situação em selo colorido, valores em destaque) e o número grande do resultado encolhe para caber na largura em vez de quebrar linha.
- **Dialog de visualização nas tabelas:** clicar (ou Enter) numa linha das tabelas de registros abre um diálogo com todos os dados daquele item, inclusive os que não cabem na tabela (quem registrou, quando, código do boleto, itens da vistoria, foto ampliável etc.). Vale para lançamentos (Extrato, Finanças › Movimentos, comprovantes, parcelas, notas rateadas), fechamentos de turno, boletos, despesas, notas fiscais, boletos administrativos, produtos vencidos, produtos do catálogo, RevPAR, vistorias, chamados de manutenção, consumo do plantão, usuários, histórico de exclusões e, em Funcionários, a equipe, as faltas e as trocas de plantão. Botões e miniaturas dentro da linha continuam com a ação deles. Código em `core/detalhes.js`.
- **Várias unidades de uma vez:** no **Painel**, na **Rede**, no **Relatório** e nas abas Resumo, A pagar e Movimentos da **Finanças**, o seletor "Unidade" virou "Unidades", com uma lista de caixas de seleção ("Todas" e "Só uma"; sempre fica pelo menos uma marcada). Os valores somam as unidades escolhidas; na Finanças a agenda e os movimentos mostram a unidade em cada linha. Na Rede, só as unidades marcadas entram na comparação (começa com todas); o Relatório também começa com todas e, com um subconjunto, passa a se chamar "Saldo das unidades" e lista as unidades escolhidas no texto copiado e na versão para impressão (indicadores, saldo por unidade, faltas, trocas, vencidos, vistorias, RevPAR e alertas respeitam a escolha) e a opção especial "Todas as unidades" do seletor antigo deixou de existir. Painel e Finanças compartilham a escolha. As telas por unidade (lançar, extrato, compras, fechamento de turno etc.) continuam com o seletor simples; "Novo lançamento" pede uma única unidade, e "Adicionar conta" ganhou o campo Unidade. Quem tem acesso a uma unidade só continua vendo o seletor simples.
- **Finanças › A pagar › Adicionar conta:** botão "+ Adicionar conta" no Resumo e na aba A pagar (gerente e diretor, em uma unidade). Abre um diálogo para cadastrar um **boleto/Pix** (com código de barras e Pix copia e cola) ou uma **despesa** (com competência), com tipo, valor, vencimento e foto opcional. A conta aparece na agenda na hora, sem sair da Finanças. Usa as mesmas regras e rotas das telas Boletos e Pix e Despesas.
- **Finanças › Resumo financeiro** (nova tela, primeira etapa do módulo Finanças): mostra, para a unidade e o período escolhidos, o **Caixa** (entradas − saídas do dia a dia) e o **Resultado** (caixa − despesas pagas fora do caixa, como folha, FGTS, energia e impostos), com variação contra o período anterior. Reúne em uma agenda única o que falta pagar (boletos, Pix e despesas), separado em vencido, próximos 7 dias e depois, e mostra para onde foi o caixa por categoria. O diretor também vê os boletos da central ainda não lançados nas unidades. A regra de caixa não mudou: pagar uma despesa continua sem lançar saída no caixa. Gerente e diretor que já acessam telas financeiras passam a ver a tela sem remarcar as abas.
- **Finanças:** o item do menu agora se chama "Finanças" e fica no grupo Visão geral. A tela ganhou duas abas, **Resumo** e **A pagar** (lista completa de boletos, Pix e despesas pendentes, com filtro por vencimento e por tipo). Links diretos: `#/financas` e `#/financas?aba=pagar`.
- **Primeiros passos** (Sistema, só diretor): checklist na ordem recomendada para deixar o sistema pronto — unidades, usuários e acessos, suítes, tipos de despesa, produtos, equipe e primeiro lançamento. Cada passo se confirma sozinho pelos cadastros existentes, mostra o detalhe (ex.: "4 de 6 unidades configuradas"), destaca o próximo passo e leva direto à tela certa. Um sistema sem nenhuma unidade abre direto nessa tela.
- **Finanças › Fechamento (de turno):** conferência do dinheiro em caixa. A tela mostra o esperado (fundo de caixa + entradas em dinheiro − saídas que não foram Pix) do turno e da data escolhidos; a pessoa informa o dinheiro contado e o sistema registra a diferença (faltou, sobrou ou bateu) com quem fechou e quando. O esperado é calculado no servidor. Fechar não lança nada no caixa. Só gerente e diretor fecham (gerente, até 5 dias para trás); o diretor pode reabrir, e a reabertura fica no histórico de exclusões. Se houver lançamentos feitos depois do fechamento, a tela avisa. Nova tabela `fechamentos_turno` (migração `2026-12-17-fechamentos-turno.sql`).
- **Menu:** o item que se chamava "Fechamento" passou a se chamar **Compras parceladas**, que é o que ele sempre fez.
- **Novo lançamento (gaveta):** botão "Novo lançamento" no cabeçalho, disponível em qualquer tela para quem tem a aba Lançar movimento. Abre o mesmo formulário de Lançar em um painel lateral (mesmas regras de data, foto e permissões), mantém a tela de trás e fica aberto para lançar em sequência; Esc ou o fundo fecham. Em "Rede", com "Todas as unidades", pede para escolher uma unidade antes.
- **Finanças › Compras:** nova aba com um ponto de entrada para cada tipo de compra (compra parcelada, nota fiscal da rede, nota rateada, boleto de compra conjunta e boleto avulso), mostrando só os que o usuário pode registrar. Cada um abre o formulário já existente na gaveta lateral, sem perder a tela de trás. A aba também mostra as compras parceladas em andamento e uma lista única das compras recentes da unidade. As telas antigas continuam disponíveis por enquanto. A gaveta ao fechar atualiza a tela que estava por trás.
- **Finanças › Movimentos:** nova aba com todos os lançamentos do período e da unidade escolhidos, com filtro por tipo, categoria e busca na descrição, totais de entradas e saídas, foto do comprovante e Editar/Excluir (conforme as permissões do usuário).
- **Finanças › A pagar:** clicar em uma conta da agenda abre um único diálogo de pagamento (boleto, Pix ou despesa), com valor, vencimento, unidade, cópia do código de barras/Pix e "Marcar como pago". Boleto pergunta como foi pago (Pix ou dinheiro) e lança a saída no caixa do plantão, como já fazia; despesa só registra o pagamento e passa a contar no Resultado. Só gerente e diretor confirmam o pagamento; os demais apenas consultam.

### Alterado
- **Lançar:** funcionário e inspetor agora podem lançar entradas e saídas com até 5 dias de atraso (escolhem a data na barra superior, nunca no futuro). O servidor recusa datas fora dessa janela. Lançamentos fora do plantão em andamento ficam marcados como "data alterada" no extrato. Gerente e diretor seguem como antes. Em Lançar movimento, a data agora fica dentro do formulário ("Data do lançamento"), não mais na barra superior.
- **Fechamento:** o gerente só consegue lançar a "Data do pagamento" de uma parcela nos últimos 5 dias (contando a partir do plantão em andamento) e nunca no futuro. O campo de data já bloqueia fora da janela e o servidor recusa (`POST /lancamentos`, categoria `parcelado`). Diretor continua sem limite.

## 2026-12-16

### Alterado
- A publicação passa a ser feita só pelo painel. O `deploy/atualizar-servidor.ps1` virou um atalho que abre o painel.

### Adicionado
- **Publicação:** ao final da atualização, o servidor confere o backup diário: garante o serviço do cron ativo, agenda o `backup.sh` às 03:00 se não estiver agendado e avisa se o último backup diário tiver mais de 1 dia. O painel de publicação mostra essa conferência como uma etapa própria ("Backup diário (cron)"), em âmbar quando houver aviso.
- **Funcionários:** a aba Equipe mostra os **aniversariantes** de hoje e dos próximos 7 dias (nome, quando e idade que completam).
- **Funcionários, nova organização:** a tela virou três abas (**Equipe**, **Faltas**, **Trocas de plantão**) com contagem em cada uma, métricas resumidas no topo e busca na equipe. Registrar falta e registrar troca agora abrem dialogs, como adicionar/editar funcionário. Estados vazios explicam o próximo passo (faltas e trocas pedem equipe cadastrada; troca pede ao menos duas pessoas) e quem não é gerente/diretor não vê os botões que não pode usar.
- **Funcionários:** campo opcional **Data de nascimento** no dialog.
- **Funcionários:** dá para **editar** nome, cargo, telefone, CPF e admissão (nova rota `PUT /funcionarios/:id`).
  Adicionar e editar agora acontecem no mesmo dialog, aberto pelo botão **Adicionar funcionário** ou por **Editar** na linha.
- `backend/seed-teste.js`: cria funcionários, faltas e trocas de plantão fictícios para testes em
  desenvolvimento (`node seed-teste.js`; `--limpar` remove só o que ele criou). Recusa rodar em produção. Também cria, a cada execução, uma troca de plantão em andamento e uma próxima para o turno atual.

### Banco de dados
- `database/migracoes/2026-12-16-funcionarios-nascimento.sql`: coluna `data_nascimento` em `funcionarios`.

## 2026-12-05

### Alterado
- A aba **Impostos e Energia** virou **Despesas**. Marcar uma despesa como paga agora só registra
  o pagamento: **não gera saída no caixa** nem entra no fechamento do plantão. (Antes, as contas
  dessa aba lançavam a saída no caixa do plantão em andamento.) As já pagas continuam como estavam.

### Segurança
- A aba **Unidades** some para o diretor e as rotas de criar/renomear/desativar unidade passam a
  exigir o papel `superadmin` (ainda a ser criado). Por ora ninguém altera unidades pelo sistema.

### Banco de dados
- `database/migracoes/2026-12-05-despesas.sql` — libera os novos tipos de despesa.
- `database/migracoes/2026-12-06-tipos-despesa.sql` — cria a tabela `tipos_despesa` (semeada com os 15
  tipos atuais) e troca o `CHECK` de `contas_fixas.tipo` por chave estrangeira. Rode depois da de 12-05.

### Adicionado
- O diretor gerencia os **tipos de despesa** na própria aba Despesas: adicionar, renomear, desativar
  (some do formulário, mas as despesas antigas mantêm o tipo) e excluir (só se nunca foi usado).
- Tipos de despesa: Sindicato, Folha de pagamento, Folha de vale, Web Flash, Control-In,
  CSA Equatorial, Sistema de folha, FGTS, Boletos pagos e Pagamentos no Pix (além dos antigos:
  imposto, energia, água, internet e outras).
- Painel de publicação: opção **Registrar a publicação no CHANGELOG**. No fim de uma publicação
  bem-sucedida, a seção [Não publicado] recebe a data do dia, vira um commit e, se marcado, vai
  para o GitHub (push).

## 2026-11-13

### Adicionado
- Cadastro de boleto na tela **Lançar movimento** (Saída → "Boleto (cadastrar)"), com tipo
  (Fornecedor, Energia, Água, Internet, Imposto, Aluguel, Outro), vencimento, código de barras,
  Pix copia e cola e foto. Só gerente e diretor.
- Opção **"Pago agora"** no cadastro do boleto: a saída entra no caixa do plantão e do turno em
  andamento (em dinheiro, diminui o caixa físico).
- Coluna **Tipo** na lista de boletos e tipo também na compra conjunta.
- **Período personalizado** no "Período do painel": opção com data inicial e data final. Vale
  para Comparativo da rede, Painel e Comprovantes.
- **"Todas as unidades"** no seletor de unidade do Comparativo da rede (padrão da tela). Escolher
  uma unidade mostra só ela; a opção existe apenas nessa tela.
- Script de atualização do servidor (`deploy/atualizar-servidor.ps1` + `deploy/atualizar.sh`): build,
  envio, backup do banco, migrações pendentes, reinício do serviço e volta automática para a versão
  anterior se o sistema não subir. As migrações aplicadas ficam registradas em `migracoes_aplicadas`.
- **Painel de publicação** (`deploy/painel/abrir-painel.cmd`): página local com senha do SSH, pasta do
  projeto, verificação do servidor (versão, serviço, migrações pendentes), progresso por etapa e registro.
  Permite escolher as pastas de um dist já pronto e baixa uma cópia do backup do banco para uma pasta
  configurável.

### Alterado
- Tela **Boletos e Pix** passa a ter só a lista, o "Marcar como pago" e a compra conjunta; o
  cadastro simples foi para Lançar movimento (há um botão que leva direto ao formulário).
- Funcionário e inspetor veem apenas os **últimos 7 dias** (plantão atual + 6 anteriores). A lista
  "Seus lançamentos dos últimos 7 dias" substitui "os 10 últimos", e a API aplica o mesmo limite.
- Vistoria e consumo do plantão sem data informada usam a **data do plantão** (de madrugada, o dia
  em que o plantão da noite começou).
- A saída gerada ao pagar um boleto passa a registrar o tipo na descrição
  (ex.: "Dinheiro — Boleto Energia: conta de outubro").
- Em desenvolvimento (`npm run dev` / `npm start`) o servidor entrega sempre o front-end do
  código-fonte; `frontend/dist` só é usado em produção (`dist/server.js` ou `NODE_ENV=production`).
  Antes, um `dist` antigo esquecido escondia as mudanças do front.

### Corrigido
- Lançamento feito de madrugada no plantão da noite não aparece mais como "data alterada".
- Funcionário com a tela aberta desde o plantão anterior não consegue mais lançar na data antiga:
  a data é recalculada ao salvar.
- Boleto não pode mais ser pago duas vezes com dois cliques simultâneos (geraria duas saídas no caixa).
- Tela de **categorias de produtos** dava erro (`relation "produtos_categorias" does not exist`):
  a tabela era usada pelo backend mas não existia no `schema.sql` nem em migração.
- Enter no campo de **Nova categoria** de produtos usava um handler inline (`onsubmit`), fora do padrão
  do front-end; passou a usar `data-submit`. Testes do front-end voltaram a passar (21 telas).

### Banco de dados
- `2026-11-12-tipo-boleto.sql` — adiciona a coluna `tipo` em `boletos` (existentes ficam como "outro").
  `psql "<DATABASE_URL>" -f database/migracoes/2026-11-12-tipo-boleto.sql`
- `2026-11-13-produtos-categorias.sql` — cria `produtos_categorias` e já cadastra as categorias
  usadas pelos produtos existentes.
  `psql "<DATABASE_URL>" -f database/migracoes/2026-11-13-produtos-categorias.sql`
- Tabela `migracoes_aplicadas` — controle das migrações já aplicadas. Criada sozinha pelo
  `deploy/atualizar.sh` na primeira publicação (e pelo `schema.sql` em instalação nova).

## 2026-10-05

### Adicionado
- Cadastro de produtos com categorias.
- Unidades podem ser desativadas pela tela **Unidades** (somem dos seletores, mas os registros
  antigos continuam com o nome).
- Design system documentado em `docs/design-system`.

### Alterado
- Formulário de usuários reorganizado.
- Datas e fuso: plantão da noite (20h–08h) conta no dia em que começou; "hoje" calculado em
  `America/Belem`, não em UTC.
- Instaladores aceitam pacote só com `dist` e empacotam o seed.

### Corrigido
- Logo duplicada no login no tema claro.
- Botão "Salvar usuário" no tema escuro.

### Banco de dados
- `2026-10-02-unidades-ativas.sql` — coluna `ativa` em `unidades`.
- `2026-10-02-fotos-e-boletos.sql` — links de foto passam a ser relativos (`/uploads/...`) e
  boletos já pagos marcados como Pix.

## 2026-10-02

### Adicionado
- Novo layout com menu lateral recolhível, menu do usuário e identidade visual.
- Indicadores (KPIs) nas telas.

### Corrigido
- Operações em várias etapas (pagar boleto/conta, compra conjunta, vistoria, usuários) agora são
  transações atômicas.
- Parâmetros de consulta validados; upload de foto assíncrono.

## 2026-10-01

### Adicionado
- Primeira versão do sistema de gestão financeira da rede de motéis.
- Build com esbuild (front-end e back-end minificados) e documentação de publicação
  (`deploy/BUILD.md`).
- Testes automatizados, incluindo testes de arquitetura do front-end.

### Alterado
- Front-end dividido em núcleo (`core/`) e módulos por domínio (`modulos/`).

### Segurança
- Texto digitado por usuários escapado nos templates HTML, inclusive categorias de suíte no RevPAR.
