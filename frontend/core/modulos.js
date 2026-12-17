(function iniciarCatalogoDeModulos(global) {
  const grupos = [
    { id: 'visao-geral', nome: 'Visão geral', telas: ['painel', 'financas', 'rede', 'relatorio'] },
    { id: 'operacao', nome: 'Dia a dia', telas: ['lancar', 'consumo-plantao', 'vistoria', 'manutencao'] },
    // telas que a Finanças reúne: saem do menu lateral e são abertas de dentro dela (ver paiDaTela)
    { id: 'financeiro', nome: 'Finanças', telas: ['extrato', 'comprovantes', 'fechamento', 'boletos', 'impostos', 'boletos-admin', 'notas-fiscais'] },
    { id: 'pessoas', nome: 'Pessoas', telas: ['funcionarios'] },
    { id: 'estoque', nome: 'Estoque', telas: ['vencidos', 'produtos'] },
    { id: 'desempenho', nome: 'Desempenho', telas: ['revpar'] },
    { id: 'sistema', nome: 'Sistema', telas: ['configuracao', 'usuarios', 'unidades', 'checklist-vistoria', 'historico-exclusoes'] }
  ];

  const telas = {
    financas: { nome: 'Finanças', desenhar: ['desenharFinancas'] },
    painel: { nome: 'Painel', desenhar: ['desenharPainel', 'desenharAlertas'] },
    lancar: { nome: 'Lançar movimento', desenhar: ['desenharLancar'] },
    'consumo-plantao': { nome: 'Consumo do plantão', desenhar: ['desenharConsumoPlantao'] },
    vistoria: { nome: 'Vistoria de suítes', desenhar: ['desenharVistorias'] },
    extrato: { nome: 'Extrato do dia', desenhar: ['desenharExtrato'] },
    comprovantes: { nome: 'Comprovantes', desenhar: ['desenharComprovantes'] },
    boletos: { nome: 'Boletos e Pix', desenhar: ['desenharBoletos'] },
    manutencao: { nome: 'Manutenção de terceiros', desenhar: ['desenharManutencao'] },
    'boletos-admin': { nome: 'Boletos administrativo', desenhar: ['desenharBoletosAdmin'], somenteAdmin: true },
    'notas-fiscais': { nome: 'Notas fiscais', desenhar: ['desenharNotasFiscais'], somenteAdmin: true },
    fechamento: { nome: 'Compras parceladas', desenhar: ['desenharFechamento'] },
    impostos: { nome: 'Despesas', desenhar: ['desenharImpostos'] },
    funcionarios: { nome: 'Funcionários', desenhar: ['desenharFuncionarios', 'desenharTrocas'] },
    vencidos: { nome: 'Produtos vencidos', desenhar: ['desenharProdutosVencidos'] },
    produtos: { nome: 'Cadastro de produtos', desenhar: ['desenharProdutosCatalogo'] },
    revpar: { nome: 'RevPAR', desenhar: ['desenharRevpar'] },
    relatorio: { nome: 'Relatório', desenhar: ['desenharRelatorio'], somenteAdmin: true },
    rede: { nome: 'Comparativo da rede', desenhar: ['desenharRede'] },
    configuracao: { nome: 'Primeiros passos', desenhar: ['desenharConfiguracao'], somenteAdmin: true },
    usuarios: { nome: 'Usuários e acessos', desenhar: ['desenharUsuarios'], somenteAdmin: true },
    unidades: { nome: 'Unidades', desenhar: ['desenharUnidades'], somenteAdmin: true },
    'checklist-vistoria': { nome: 'Checklist de vistoria', desenhar: ['desenharGerenciarItensVistoria'], somenteAdmin: true },
    'historico-exclusoes': { nome: 'Histórico de exclusões', desenhar: ['desenharHistoricoExclusoes'], somenteAdmin: true }
  };

  // tela -> tela "mãe": a mãe fica marcada no menu e a filha mostra um caminho de volta
  const paiDaTela = Object.freeze({
    extrato:'financas', comprovantes:'financas', fechamento:'financas',
    boletos:'financas', impostos:'financas', 'boletos-admin':'financas', 'notas-fiscais':'financas'
  });
  const grupoDaTela = tela => grupos.find(grupo => grupo.telas.includes(tela));
  const arquivosPorTela = Object.freeze({
    painel:'visao-geral', rede:'visao-geral', relatorio:'visao-geral',
    lancar:'caixa', extrato:'caixa', comprovantes:'caixa', fechamento:'caixa',
    'consumo-plantao':'operacao', vistoria:'operacao', manutencao:'operacao',
    financas:'financas',
    boletos:'financeiro', impostos:'financeiro', 'boletos-admin':'financeiro', 'notas-fiscais':'financeiro',
    funcionarios:'gestao', vencidos:'gestao', produtos:'gestao', revpar:'gestao',
    configuracao:'sistema', usuarios:'sistema', unidades:'sistema', 'checklist-vistoria':'sistema', 'historico-exclusoes':'sistema'
  });
  const rotaAtual = () => decodeURIComponent(location.hash.replace(/^#\/?/, '').split('?')[0]);

  const arquivoDaTela = tela => arquivosPorTela[tela];
  global.AppModulos = Object.freeze({ grupos, telas, grupoDaTela, arquivoDaTela, rotaAtual, paiDaTela });
})(window);
