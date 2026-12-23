(function () {
  try {
    var saved = window.localStorage.getItem('briefli_theme_v1');
    if (saved === 'dark' || saved === 'light') {
      document.documentElement.dataset.theme = saved;
      return;
    }
  } catch (e) {
    // ignore storage access errors
  }
  if (
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-color-scheme: dark)').matches
  ) {
    document.documentElement.dataset.theme = 'dark';
  } else {
    document.documentElement.dataset.theme = 'light';
  }
})();
