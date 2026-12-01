/*
 * Página de casos.
 *
 * Lê o modelo do parâmetro `modelo` da URL e carrega o arquivo correspondente
 * em resources/data. Os arquivos fornecem registros em `casos`.
 *
 * Exemplo: painel.html?modelo=analises-defeito
 */
var LINHAS_PRODUTO = ['Alarmes', 'Sensores', 'Guardian'];
var linhasProdutoSelecionadas = [];
var ordenacaoCasos = 'novos';
var criticidadeSelecionada = '';
// Identificador validado recebido na URL.
var MODELO = modeloDaUrl();
var CASOS_URL = 'resources/data/' + MODELO + '.json';
var casosData = null;

// Aguarda a página estar pronta antes de validar a URL e solicitar os dados.
$(document).ready(function () {
  if (!MODELO) {
    window.location.replace('index.html');   // sem modelo: volta para a seleção
    return;
  }
  carregarCasos();
});

/**
 * Lê e valida o parâmetro de modelo para evitar nomes de arquivo inesperados.
 * @returns {string} Slug válido ou string vazia quando o parâmetro é inválido.
 */
function modeloDaUrl() {
  var m = new URLSearchParams(window.location.search).get('modelo') || '';
  m = m.toLowerCase().trim();
  return /^[a-z0-9-]+$/.test(m) ? m : '';
}

/**
 * Carrega os dados do modelo e inicia a renderização da página.
 * Em caso de falha, apresenta uma mensagem orientando sobre o arquivo e o servidor.
 */
function carregarCasos() {
  $.getJSON(CASOS_URL)
    .done(function (data) {
      if (!data || !Array.isArray(data.casos)) {
        $('#casosContent').html(
          '<div class="alert alert-danger">O arquivo de dados não contém uma lista válida de casos.</div>'
        );
        return;
      }
      casosData = data;
      var registros = data.casos;
      atribuirIds(registros);
      renderCabecalho(data);
      renderSidebar(registros);
      renderVersoes(registros);
      bindBusca();
      bindFiltrosLinhaProduto();
      bindFiltroCasos();
    })
    .fail(function () {
      $('#casosContent').html(
        '<div class="alert alert-danger">Não foi possível carregar o arquivo <b>' + esc(CASOS_URL) +
        '</b>. Verifique se ele existe, se o JSON está válido (vírgulas e aspas) e se a página está ' +
        'sendo servida por um servidor web (use o <code>iniciar.bat</code> / <code>iniciar.sh</code>). ' +
        '<a href="index.html">Escolher outro modelo</a></div>'
      );
    });
}

/**
 * Preenche o título do produto, a data de atualização e o título da guia.
 * @param {Object} data Dados gerais do arquivo JSON do modelo.
 */
function renderCabecalho(data) {
  $('#headerTitulo').text('Casos Salesforce');
  $('#headerProduto').text(data.produto || '');
  $('#headerData').text('Atualizado em ' + (data.atualizadoEm || ''));
  document.title = 'Painel PV';
}

/**
 * Cria os links dos casos e atualiza o contador da sidebar.
 * @param {Array<Object>} versoes Registros já preparados com identificadores.
 */
function renderSidebar(versoes) {
  var $ul = $('#sidebarVersions').empty();
  $('#contadorCasos').text(versoes.length);

  ordenarVersoes(versoes).forEach(function (v) {
    var $li = $('<li>');
    var $a = $('<a>', { 'class': 'sidebar-link', href: '#versao-' + v._id });
    $a.append(document.createTextNode('Caso ' + (v.caso || '')));
    $ul.append($li.append($a));
  });

  $ul.append(
    '<li id="sidebarSearchEmpty" class="sidebar-search-empty" role="status" hidden>Nenhum caso encontrado.</li>'
  );
  $ul.append(
    '<li><a class="sidebar-link" href="#content"><i class="fas fa-arrow-up me-2"></i>Voltar ao topo</a></li>'
  );
  $('#buscaCasoSidebar').trigger('input');
}

/** Retorna os registros correspondentes às linhas de produto selecionadas. */
function filtrarPorLinhaProduto(versoes) {
  if (!linhasProdutoSelecionadas.length) { return versoes; }
  return versoes.filter(function (versao) {
    var linhas = linhasDeProdutoDoRegistro(versao);
    // Mantém casos sem linha identificada visíveis para que o aviso seja percebido.
    if (!linhas.length) { return true; }
    return linhasProdutoSelecionadas.some(function (linha) {
      return linhas.indexOf(linha) !== -1;
    });
  });
}

/** Retorna os casos que correspondem à criticidade selecionada. */
function filtrarPorCriticidade(versoes) {
  if (!criticidadeSelecionada) { return versoes; }
  return versoes.filter(function (versao) {
    return normalizar(versao.criticidade || '') === criticidadeSelecionada;
  });
}

/** Retorna somente as linhas de produto reconhecidas no registro. */
function linhasDeProdutoDoRegistro(versao) {
  var linhas = Array.isArray(versao.linhaProduto) ? versao.linhaProduto : [versao.linhaProduto];
  return linhas.filter(function (linha) {
    return LINHAS_PRODUTO.indexOf(linha) !== -1;
  });
}

/**
 * Renderiza os casos informados conforme a ordenação selecionada.
 * @param {Array<Object>} versoes Registros a serem exibidos.
 */
function renderVersoes(versoes) {
  var $c = $('#casosContent').empty();

  if (!versoes || !versoes.length) {
    $c.html('<div class="alert alert-warning">Nenhum caso encontrado com os filtros selecionados.</div>');
    return;
  }

  ordenarVersoes(versoes).forEach(function (v) {
    var id = v._id;
    var classeCriticidade = classeDaCriticidade(v.criticidade);
    var produtoDefinido = linhasDeProdutoDoRegistro(v).length > 0;
    var classeDataLimite = dataLimiteEmAte15Dias(
      v.dataLimite,
      casosData && casosData.atualizadoEm
    ) ? ' data-limite-proxima' : '';
    var resumoHtml = renderResumoTexto(v.resumo);

    var html =
      '<article class="versao-item" id="versao-' + id + '">' +
        '<h2 class="versao-titulo caso-titulo">' +
          '<button type="button" class="caso-cabecalho" aria-expanded="false" ' +
                  'aria-controls="corpo-caso-' + id + '">' +
            '<span class="caso-identificacao">' +
              '<span>CASO - ' + esc(v.caso || 'XXXXXXX') + '</span>' +
              (v.assunto ? '<span class="caso-assunto">' + esc(v.assunto) + '</span>' : '') +
            '</span>' +
            '<span class="version-badge ' + classeCriticidade + '">' +
              esc((v.criticidade || 'Criticidade').toUpperCase()) +
            '</span>' +
            '<i class="fas fa-chevron-down caso-indicador" aria-hidden="true"></i>' +
          '</button>' +
        '</h2>' +
        '<div class="versao-corpo" id="corpo-caso-' + id + '" hidden>' +
          (!produtoDefinido
            ? '<div class="alert alert-warning">O produto do registro não está definido.</div>'
            : '') +
            '<div class="caso-periodo">' +
              '<p class="text-muted"><i>Data de Abertura: ' + esc(v.dataAbertura || '') + '</i></p>' +
              '<p class="text-muted' + classeDataLimite + '"><i>Data Limite: ' + esc(v.dataLimite || '') + '</i></p>' +
            '</div>' +
          '<h5 class="caso-resumo-titulo">Resumo</h5>' +
          resumoHtml +
        '</div>' +
      '</article>';

    $c.append(html);
  });
}

/** Exibe o resumo dos casos como texto corrido, sem marcadores. */
function renderResumoTexto(resumo) {
  if (!resumo || (Array.isArray(resumo) && !resumo.length)) { return ''; }
  if (typeof resumo === 'string') {
    resumo = [resumo];
  }
  if (!Array.isArray(resumo) || !resumo.every(function (item) { return typeof item === 'string'; })) {
    return '';
  }
  return '<p class="caso-resumo-texto">' + esc(resumo.join(' ')) + '</p>';
}

// Permite expandir ou recolher o resumo pelo cabeçalho do card.
$(document).on('click', '.caso-cabecalho', function () {
  var $cabecalho = $(this);
  var expandido = $cabecalho.attr('aria-expanded') !== 'true';
  $cabecalho.attr('aria-expanded', expandido);
  $('#' + $cabecalho.attr('aria-controls')).prop('hidden', !expandido);
});

/**
 * Informa se a data limite está a até 15 dias da data de atualização.
 * Datas vencidas também retornam true; datas inválidas não recebem destaque.
 * @param {string} dataLimite Data limite no formato DD/MM/AAAA.
 * @param {string} dataAtualizacao Data de atualização no formato DD/MM/AAAA.
 * @returns {boolean} Se o prazo deve receber destaque visual.
 */
function dataLimiteEmAte15Dias(dataLimite, dataAtualizacao) {
  var limite = parseData(dataLimite);
  var atualizacao = parseData(dataAtualizacao);

  if (isNaN(limite.getTime()) || isNaN(atualizacao.getTime())) {
    return false;
  }

  var limiteUtc = Date.UTC(limite.getFullYear(), limite.getMonth(), limite.getDate());
  var atualizacaoUtc = Date.UTC(
    atualizacao.getFullYear(),
    atualizacao.getMonth(),
    atualizacao.getDate()
  );
  var diasRestantes = (limiteUtc - atualizacaoUtc) / 86400000;

  return diasRestantes <= 15;
}

/**
 * Converte a criticidade em uma classe CSS, ignorando diferenças de acentuação.
 * @param {string} criticidade Nível de criticidade informado no JSON.
 * @returns {string} Classe de cor correspondente ou string vazia.
 */
function classeDaCriticidade(criticidade) {
  var valor = String(criticidade || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

  switch (valor) {
    case 'baixa': return 'criticidade-baixa';
    case 'media': return 'criticidade-media';
    case 'alta': return 'criticidade-alta';
    case 'muito alta': return 'criticidade-muito-alta';
    default: return '';
  }
}

/** Conecta o campo de busca textual, quando presente, ao filtro dos casos. */
function bindBusca() {
  $('#buscaInput').on('input', function () {
    filtrarVersoes($(this).val().toLowerCase().trim());
  });
}

/** Conecta as caixas de seleção dos filtros por linha de produto. */
function bindFiltrosLinhaProduto() {
  if (!casosData) { return; }

  var $filtros = $('#filtrosLinhaProduto').prop('hidden', false);
  $('#toggleFiltrosLinhaProduto').on('click', function () {
    var abrir = $(this).attr('aria-expanded') !== 'true';
    $(this)
      .attr('aria-expanded', String(abrir))
      .attr('aria-label', abrir ? 'Ocultar opções de filtro' : 'Mostrar opções de filtro');
    $filtros.toggleClass('filtros-abertos', abrir);
  });

  $filtros.on('click', 'button[data-linha-produto]', function () {
    var $button = $(this);
    $button.attr('aria-pressed', $button.attr('aria-pressed') !== 'true');
    linhasProdutoSelecionadas = $filtros.find('button[aria-pressed="true"]').map(function () {
      return this.dataset.linhaProduto;
    }).get().filter(function (linha) {
      return LINHAS_PRODUTO.indexOf(linha) !== -1;
    });

    var registros = casosData.casos;
    renderSidebar(filtrarPorCriticidade(filtrarPorLinhaProduto(registros)));
    var termoBusca = String($('#buscaInput').val() || '').toLowerCase().trim();
    filtrarVersoes(termoBusca);
  });
}

/** Conecta o seletor de ordenação e filtro por criticidade dos casos. */
function bindFiltroCasos() {
  if (!casosData) { return; }

  $('#filtroCasos').on('change', function () {
    var valor = $(this).val();
    if (!valor) {
      ordenacaoCasos = 'novos';
      criticidadeSelecionada = '';
    } else if (
      valor === 'novos' ||
      valor === 'prazo' ||
      valor === 'abertura-crescente' ||
      valor === 'abertura-decrescente'
    ) {
      ordenacaoCasos = valor;
      criticidadeSelecionada = '';
    } else {
      ordenacaoCasos = 'novos';
      criticidadeSelecionada = normalizar(String(valor).replace('criticidade-', ''));
    }
    $('#limparFiltroCasos').prop('hidden', !valor);

    var registros = filtrarPorCriticidade(
      filtrarPorLinhaProduto(casosData.casos)
    );
    renderSidebar(registros);
    var termoBusca = String($('#buscaInput').val() || '').toLowerCase().trim();
    filtrarVersoes(termoBusca);
  });

  $('#limparFiltroCasos').on('click', function () {
    $('#filtroCasos').val('').trigger('change');
  });

  $('#filtrosLinhaProduto').prop('hidden', false);
}

/**
 * Filtra os registros pesquisando nos campos principais e textos aninhados.
 * @param {string} termo Texto digitado pelo usuário.
 */
function filtrarVersoes(termo) {
  var versoes = (casosData && casosData.casos) || [];
  versoes = filtrarPorCriticidade(filtrarPorLinhaProduto(versoes));

  if (!termo) {
    renderVersoes(versoes);
    return;
  }

  var t = normalizar(termo);
  var filtradas = versoes.filter(function (v) {
    var texto = [
      v.caso, v.assunto, v.criticidade, v.dataAbertura, v.dataLimite
    ].concat(textosDe(v.resumo)).join(' ');
    return normalizar(texto).indexOf(t) !== -1;
  });

  if (!filtradas.length) {
    $('#casosContent').html(
      termo
        ? '<div class="alert alert-warning">Nenhum resultado encontrado para: <b>' + esc(termo) + '</b></div>'
        : '<div class="alert alert-warning">Nenhum caso encontrado com os filtros selecionados.</div>'
    );
    return;
  }
  renderVersoes(filtradas);   // o sidebar NÃO é filtrado
}

// Se a busca textual ocultou o cartão, restaura os casos antes de navegar pelo sidebar.
$(document).on('click', '#sidebarVersions a[href^="#versao-"]', function () {
  var id = $(this).attr('href').substring(1);
  if ($('#' + id).length || !casosData) { return; }
  $('#buscaInput').val('');
  filtrarVersoes('');
  $(this).trigger('click');
});

/** Converte uma data DD/MM/AAAA em Date local para ordenação e comparação. */
function parseData(str) {
  var p = String(str).split('/');
  return new Date(p[2], p[1] - 1, p[0]);
}

/** Retorna uma cópia dos registros ordenada do mais recente para o mais antigo. */
function ordenarVersoes(versoes) {
  return versoes.slice().sort(function (a, b) {
    if (ordenacaoCasos === 'prazo') {
      var prazoA = timestampData(a.dataLimite);
      var prazoB = timestampData(b.dataLimite);
      if (prazoA === null && prazoB !== null) { return 1; }
      if (prazoA !== null && prazoB === null) { return -1; }
      if (prazoA !== null && prazoB !== null && prazoA !== prazoB) {
        return prazoA - prazoB;
      }
    }
    if (ordenacaoCasos === 'abertura-crescente' || ordenacaoCasos === 'abertura-decrescente') {
      var aberturaA = timestampData(a.dataAbertura);
      var aberturaB = timestampData(b.dataAbertura);
      if (aberturaA === null && aberturaB !== null) { return 1; }
      if (aberturaA !== null && aberturaB === null) { return -1; }
      if (aberturaA !== null && aberturaB !== null && aberturaA !== aberturaB) {
        return ordenacaoCasos === 'abertura-crescente'
          ? aberturaA - aberturaB
          : aberturaB - aberturaA;
      }
    }
    return parseData(b.dataAbertura) - parseData(a.dataAbertura);
  });
}

/** Retorna o timestamp de uma data DD/MM/AAAA ou null quando ela for inválida. */
function timestampData(str) {
  var data = parseData(str);
  return isNaN(data.getTime()) ? null : data.getTime();
}

/** Gera um fragmento seguro para usar como ID HTML ou âncora. */
function slug(versao) {
  return String(versao).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'v';
}

/**
 * Atribui IDs únicos aos registros, acrescentando sufixos em caso de duplicidade.
 * @param {Array<Object>} versoes Registros que receberão a propriedade _id.
 */
function atribuirIds(versoes) {
  var usados = {};
  ordenarVersoes(versoes).forEach(function (v) {
    var base = slug(v.caso);
    usados[base] = (usados[base] || 0) + 1;
    v._id = usados[base] > 1 ? base + '-' + usados[base] : base;
  });
}

/** Escapa texto antes de inseri-lo em uma string HTML. */
function esc(s) {
  return $('<div>').text(s == null ? '' : String(s)).html();
}

/** Remove acentos e converte texto para facilitar buscas sem distinção de caixa. */
function normalizar(s) {
  return String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
}

/** Extrai textos de itens e subitens para que todos possam ser pesquisados. */
function textosDe(itens) {
  var out = [];
  (itens || []).forEach(function (it) {
    if (typeof it === 'string') { out.push(it); return; }
    out.push(it.texto || '');
    if (it.obs) { out.push(it.obs); }
    if (it.nota) { out.push(it.nota); }
    out = out.concat(textosDe(it.subitens));
  });
  return out;
}
