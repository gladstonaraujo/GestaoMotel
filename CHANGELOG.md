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
