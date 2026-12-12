(function () {
  'use strict';

  function $(id) { return document.getElementById(id); }

  function setLabel(id, label) {
    var node = $(id);
    if (!node) return;
    node.setAttribute('aria-label', label);
    node.setAttribute('title', label);
  }

  function escapeHtml(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function readStore(key, fallback) {
    try {
      var value = localStorage.getItem(key);
      return value === null ? fallback : value;
    } catch (error) {
      return fallback;
    }
  }

  function writeStore(key, value) {
    try { localStorage.setItem(key, value); }
    catch (error) { /* file:// may block storage */ }
  }

  function getInitialLang() {
    return readStore('9y-lang', 'en') === 'zh' ? 'zh' : 'en';
  }

  function getInitialTheme() {
    return readStore('9y-theme', 'dark') === 'light' ? 'light' : 'dark';
  }

  function applyTheme(theme) {
    document.documentElement.dataset.theme = theme;
  }

  function themeToggleLabel(lang, theme) {
    var goingToLight = theme !== 'light';
    return lang === 'zh'
      ? (goingToLight ? '切換至淺色模式' : '切換至深色模式')
      : (goingToLight ? 'Switch to light mode' : 'Switch to dark mode');
  }

  function updateThemeButton(lang, theme) {
    setLabel('themeToggle', themeToggleLabel(lang, theme));
  }

  window.SiteCommon = {
    $: $,
    setLabel: setLabel,
    escapeHtml: escapeHtml,
    readStore: readStore,
    writeStore: writeStore,
    getInitialLang: getInitialLang,
    getInitialTheme: getInitialTheme,
    applyTheme: applyTheme,
    updateThemeButton: updateThemeButton
  };

  var toTop = $('backToTop');
  if (toTop) {
    var syncToTop = function () {
      toTop.classList.toggle('is-visible', window.scrollY > 600);
    };
    window.addEventListener('scroll', syncToTop, { passive: true });
    syncToTop();
  }
})();