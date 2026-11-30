/*
 * Comportamentos da navegação lateral:
 * busca por número, alternância do menu, fechamento em telas pequenas e rolagem.
 */
$(function () {

  // Abre ou fecha a sidebar ao acionar o botão hamburger.
  $('#hamburger').on('click', function (e) {
    e.preventDefault();
    $('#sidebar').toggleClass('active');
  });

  // Exibe ou recolhe a busca por número do caso.
  $('#toggleBuscaCaso').on('click', function () {
    var $input = $('#buscaCasoSidebar');
    var abrir = $input.prop('hidden');
    $input.prop('hidden', !abrir);
    $(this).attr('aria-expanded', abrir);

    if (abrir) {
      $input.trigger('focus');
    } else {
      $input.val('').trigger('input');
    }
  });

  // Filtra os links da sidebar pelo número e abre o único resultado com Enter.
  $(document).on('input', '#buscaCasoSidebar', function () {
    var termo = String($(this).val() || '').replace(/\D/g, '');
    var $links = $('#sidebarVersions a[href^="#versao-"]');
    var encontrados = 0;

    $links.each(function () {
      var numeroCaso = $(this).text().replace(/\D/g, '');
      var corresponde = !termo || numeroCaso.indexOf(termo) !== -1;
      $(this).closest('li').prop('hidden', !corresponde);
      if (corresponde) { encontrados += 1; }
    });

    $('#sidebarSearchEmpty').prop('hidden', !termo || encontrados > 0);
  });

  $(document).on('keydown', '#buscaCasoSidebar', function (e) {
    if (e.key !== 'Enter') { return; }

    var $linksVisiveis = $('#sidebarVersions a[href^="#versao-"]').filter(function () {
      return !$(this).closest('li').prop('hidden');
    });
    if ($linksVisiveis.length === 1) {
      e.preventDefault();
      $linksVisiveis.first().trigger('click');
    }
  });

  // Em telas pequenas, fecha o menu após escolher um caso ou uma versão.
  $(document).on('click', '#sidebarVersions a', function () {
    if ($(window).width() < 768) {
      $('#sidebar').removeClass('active');
    }
  });

  // Faz rolagem suave até o registro associado ao link clicado.
  $(document).on('click', 'a[href^="#versao-"]', function (e) {
    e.preventDefault();

    var $link = $(this);
    // O fragmento do link corresponde ao id criado durante a renderização.
    var id = $link.attr('href').substring(1);
    var $item = $('#' + id);
    // Se a busca textual ocultou o cartão, adcasos.js restaura os casos antes de navegar.
    if (!$item.length) { return; }

    $item.find('.caso-cabecalho').attr('aria-expanded', 'true');
    $item.find('.versao-corpo').prop('hidden', false);

    $('#sidebarVersions a.sidebar-link').removeClass('active');
    $link.addClass('active');

    $('html, body').stop(true).animate({ scrollTop: $item.offset().top - 80 }, 350);
  });

  // Intercepta o link de topo para rolar suavemente até o início do conteúdo.
  $(document).on('click', 'a[href="#content"]', function (e) {
    e.preventDefault();
    $('html, body').stop(true).animate({ scrollTop: 0 }, 350);
  });

});
