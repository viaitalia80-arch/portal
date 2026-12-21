/* Via Italia – light / dark theme. Load in <head> before the stylesheet so the page never flashes.
 * By default the site follows the device setting. The ☾/☀ button overrides it; choosing the
 * same theme as the device again goes back to following the device. */
(function () {
  'use strict';
  var root = document.documentElement, KEY = 'vi-theme';
  var mq = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
  function saved() { try { return localStorage.getItem(KEY); } catch (e) { return null; } }
  function system() { return mq && mq.matches ? 'dark' : 'light'; }
  function current() { var s = saved(); return s === 'dark' || s === 'light' ? s : system(); }

  var MOON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>';
  var SUN = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4.5"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>';
  var btn = null;

  function paintButton() {
    if (!btn) return;
    var dark = current() === 'dark';
    var ar = root.lang === 'ar';
    btn.innerHTML = dark ? SUN : MOON;
    var label = dark ? (ar ? 'الوضع الفاتح' : 'Light mode') : (ar ? 'الوضع الداكن' : 'Dark mode');
    btn.setAttribute('aria-label', label);
    btn.title = label;
  }
  function apply() {
    root.setAttribute('data-theme', current());
    paintButton();
  }
  function toggle() {
    var next = current() === 'dark' ? 'light' : 'dark';
    try { if (next === system()) localStorage.removeItem(KEY); else localStorage.setItem(KEY, next); } catch (e) { /* private mode */ }
    apply();
  }

  apply();
  if (mq) {
    if (mq.addEventListener) mq.addEventListener('change', apply); else if (mq.addListener) mq.addListener(apply);
  }
  window.addEventListener('storage', function (e) { if (e.key === KEY) apply(); });

  function prefsBox() {
    var box = document.querySelector('.prefs');
    if (box) return box;
    box = document.createElement('div');
    box.className = 'prefs';
    box.setAttribute('translate', 'no');
    var nav = document.querySelector('.site-nav');
    if (nav) nav.appendChild(box);
    else { box.classList.add('floating'); document.body.appendChild(box); }
    return box;
  }
  document.addEventListener('DOMContentLoaded', function () {
    btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'pref-btn theme';
    btn.onclick = toggle;
    prefsBox().appendChild(btn);
    paintButton();
  });

  window.VITheme = { toggle: toggle, current: current, prefsBox: prefsBox, repaint: paintButton };
})();
