(function () {
  try {
    var pref = localStorage.getItem('km_theme');
    var systemDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    if (pref === 'dark' || ((pref === null || pref === 'system') && systemDark)) {
      document.documentElement.classList.add('dark');
    }
    var lang = localStorage.getItem('km_lang');
    if (lang && /^[a-z]{2,3}$/.test(lang)) document.documentElement.lang = lang;
  } catch {
    /* storage unavailable: fall back to system theme handled by React */
  }
})();
