// Runs before first paint so a chosen theme or text size doesn't flash. Classic script on purpose.
(function () {
  var dark = matchMedia('(prefers-color-scheme: dark)');
  var chosen = {};
  try {
    chosen = JSON.parse(localStorage.getItem('prayer.state.v2') || localStorage.getItem('prayer.state')).settings || {};
  } catch (e) { /* nothing stored, or not allowed to look */ }
  window.applyLook = function (settings) {
    if (settings) chosen = settings;
    var theme = chosen.theme === 'light' || chosen.theme === 'dark' ? chosen.theme : dark.matches ? 'dark' : 'light';
    document.documentElement.dataset.theme = theme;
    document.documentElement.dataset.size = chosen.textSize || 0;
    document.querySelector('meta[name=theme-color]').content = theme === 'dark' ? '#171513' : '#f6f4ef';
  };
  window.applyLook();
  dark.addEventListener('change', function () { window.applyLook(); });
})();
