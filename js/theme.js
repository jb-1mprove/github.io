// Runs before first paint so a chosen theme doesn't flash. Classic script on purpose.
(function () {
  var dark = matchMedia('(prefers-color-scheme: dark)');
  window.applyTheme = function (choice) {
    if (!choice) {
      try {
        choice = JSON.parse(localStorage.getItem('prayer.state')).settings.theme;
      } catch (e) {
        choice = 'auto';
      }
    }
    var theme = choice === 'auto' ? (dark.matches ? 'dark' : 'light') : choice;
    document.documentElement.dataset.theme = theme;
    document.querySelector('meta[name=theme-color]').content = theme === 'dark' ? '#1e1720' : '#f3eff1';
  };
  window.applyTheme();
  dark.addEventListener('change', function () { window.applyTheme(); });
})();
