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

### Alterado
- **Visual das demais telas:** Painel, Extrato, Despesas, Boletos, Vistoria e as outras telas passaram a seguir a mesma linguagem da Finanças: números grandes no lugar dos blocos escuros, réguas finas no lugar de cartões e sombras, tabelas só com linhas, botões que respondem ao toque. Nenhuma função mudou; vale também no tema escuro. No celular, o filtro "Período do painel" deixou de ultrapassar a largura da tela. Funcionários também perdeu as caixas, contagens (vistorias, chamados) usam um número menor que os valores em reais, e as abas da Finanças rolam na horizontal no celular em vez de quebrar a linha. Nas tabelas, valores e botões de ação (Editar/Excluir) não quebram mais de linha, e o formulário de compra conjunta mostra unidade e valor lado a lado.
- **Menu:** a barra lateral ficou mais curta. Extrato do dia, Comprovantes, Compras parceladas, Boletos e Pix, Despesas, Boletos administrativo e Notas fiscais deixaram o menu e passaram a ser abertas de dentro de **Finanças** (seção "Mais em Finanças" no Resumo). Nada foi removido: as telas e os links antigos continuam funcionando, o menu mantém "Finanças" marcado enquanto uma delas está aberta e o topo mostra "‹ Finanças" para voltar. Quem não tem acesso à Finanças continua vendo essas telas no menu. "Lançar movimento" foi para o grupo **Dia a dia** (antes "Operação"), e o grupo "Caixa" deixou de existir.

### Corrigido
- **Campos de valor e quantidade:** o navegador deixava digitar "-", "+", "e" e repetir sinais ("1--0000000") mesmo com mínimo zero. Agora todos os campos numéricos do sistema só aceitam dígitos e um separador decimal (ponto ou vírgula), no máximo 2 casas nos valores em reais e nenhuma nas quantidades inteiras (parcelas, unidades…), com teto de R$ 10.000.000 (o mesmo do servidor). Colar texto sujo ("R$ -1.234,56") vira um número limpo (1234.56), girar a rodinha do mouse não altera mais o valor do campo e o celular abre o teclado numérico. A regra vale também para campos criados por JavaScript (novo arquivo core/entradas.js).

### Adicionado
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
