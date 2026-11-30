(function () {
  var storageKey = 'painel-pv-tema';
  var savedTheme = '';
  var prefersDark = window.matchMedia &&
    window.matchMedia('(prefers-color-scheme: dark)').matches;
  var theme = prefersDark ? 'dark' : 'light';

  try {
    savedTheme = window.localStorage.getItem(storageKey) || '';
  } catch (error) {
    console.warn('Não foi possível ler a preferência de tema salva.', error);
  }

  if (savedTheme === 'light' || savedTheme === 'dark') {
    theme = savedTheme;
  }

  function atualizarBotoes() {
    document.querySelectorAll('[data-theme-toggle]').forEach(function (button) {
      button.setAttribute('aria-pressed', String(theme === 'dark'));
      button.setAttribute(
        'title',
        theme === 'dark' ? 'Alternar para tema claro' : 'Alternar para tema escuro'
      );
    });
  }

  function aplicarTema(novoTema) {
    theme = novoTema;
    document.documentElement.setAttribute('data-theme', theme);
    atualizarBotoes();

    try {
      window.localStorage.setItem(storageKey, theme);
    } catch (error) {
      console.warn('Não foi possível salvar a preferência de tema.', error);
    }
  }

  document.documentElement.setAttribute('data-theme', theme);
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', atualizarBotoes, { once: true });
  } else {
    atualizarBotoes();
  }

  document.addEventListener('click', function (event) {
    var target = event.target;
    var button = target && target.closest ? target.closest('[data-theme-toggle]') : null;
    if (!button) { return; }
    aplicarTema(theme === 'dark' ? 'light' : 'dark');
  });
})();
