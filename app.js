/* Via Italia – shared helpers for every page (API client, exchange rate, formatting, UI). */
(function () {
  'use strict';
  var CFG = window.VI_CONFIG || {};
  var DEMO = !CFG.API_URL;
  var DEMO_KEY = 'via-italia-preview-v1';
  var base = document.currentScript ? document.currentScript.src.replace(/assets\/app\.js.*$/, '') : '';

  /* ── API ── */
  var demoReady = null;
  var demoStale = false;

  function loadScript(src) {
    return new Promise(function (resolve, reject) {
      var s = document.createElement('script');
      s.src = src;
      s.onload = resolve;
      s.onerror = function () { reject(new Error('Could not load ' + src)); };
      document.head.appendChild(s);
    });
  }

  function demoBackend() {
    if (demoReady && !demoStale) return demoReady;
    demoStale = false;
    demoReady = (async function () {
      if (!window.GasMock) await loadScript(base + 'assets/gas-mock.js');
      var code = await (await fetch(base + 'backend/Code.js', { cache: 'no-cache' })).text();
      var env = window.GasMock.createEnv(DEMO_KEY);
      var backend = window.GasMock.loadBackend(code, env);
      var call = function (action, payload) {
        var body = Object.assign({ action: action }, payload || {});
        var res = JSON.parse(backend.doPost({ postData: { contents: JSON.stringify(body) } }).getContent());
        if (!res.ok) { var e = new Error(res.error); e.code = res.code; throw e; }
        return res.data;
      };
      if (!env.services.PropertiesService.getScriptProperties().getProperty('SPREADSHEET_ID')) {
        backend.setup();
        if (!window.VISeed) await loadScript(base + 'assets/demo-seed.js');
        await window.VISeed.run(call, env, backend);
        env.flush();
      }
      return { call: call, env: env };
    })();
    return demoReady;
  }
  window.addEventListener('storage', function (e) { if (e.key === DEMO_KEY) demoStale = true; });

  function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }

  async function api(action, payload) {
    if (DEMO) {
      var be = await demoBackend();
      await wait(action === 'upload' || action === 'adminReceipt' ? 180 : 120);
      return be.call(action, payload);
    }
    var res;
    try {
      var r = await fetch(CFG.API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify(Object.assign({ action: action }, payload || {})),
        credentials: 'omit',
        redirect: 'follow'
      });
      res = await r.json();
    } catch (err) {
      var ne = new Error('Could not reach the server. Check your connection and try again.');
      ne.network = true;
      throw ne;
    }
    if (!res.ok) { var e = new Error(res.error); e.code = res.code; throw e; }
    return res.data;
  }

  function resetDemo() {
    try { localStorage.removeItem(DEMO_KEY); } catch (e) { /* ignore */ }
    try { sessionStorage.clear(); localStorage.removeItem('vi-application'); localStorage.removeItem('vi-application-draft'); } catch (e) { /* ignore */ }
    location.reload();
  }

  /* ── Chunked file upload with progress ── */
  function blobToBase64(blob) {
    return new Promise(function (resolve, reject) {
      var fr = new FileReader();
      fr.onload = function () { resolve(String(fr.result).split(',')[1] || ''); };
      fr.onerror = function () { reject(new Error('Could not read the file.')); };
      fr.readAsDataURL(blob);
    });
  }
  async function uploadFile(action, file, extra, limits, onProgress) {
    var chunkBytes = limits.chunkBytes;
    var mime = file.type === 'image/jpg' ? 'image/jpeg' : file.type;
    if (limits.mime.indexOf(mime) < 0) throw new Error('Only PDF, JPG and PNG files are accepted.');
    if (file.size > limits.maxFileBytes) throw new Error('This file is ' + fmtSize(file.size) + '. Files must be ' + fmtSize(limits.maxFileBytes) + ' or smaller.');
    if (!file.size) throw new Error('This file is empty.');
    // Preview mode uses small chunks so the progress bar is visible.
    if (DEMO) chunkBytes = Math.min(chunkBytes, 96 * 1024);
    var total = Math.ceil(file.size / chunkBytes);
    var uploadId = 'u' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
    var result = null;
    onProgress && onProgress(0.02);
    for (var i = 0; i < total; i++) {
      var data = await blobToBase64(file.slice(i * chunkBytes, (i + 1) * chunkBytes));
      var payload = Object.assign({}, extra, {
        uploadId: uploadId, fileName: file.name, mime: mime, size: file.size, index: i, total: total, data: data,
        chunkBytes: chunkBytes
      });
      var tries = 0, res;
      for (;;) {
        try { res = await api(action, payload); break; }
        catch (err) { if (!err.network || ++tries >= 3) throw err; await wait(800 * tries); }
      }
      onProgress && onProgress((i + 1) / total);
      if (res.done) result = res.result;
    }
    return result;
  }

  /* ── Exchange rate ── */
  var ratePromise = null;
  function getRate(config) {
    if (ratePromise) return ratePromise;
    ratePromise = (async function () {
      var fee = Number(config.feePct) || 0;
      var manual = { base: Number(config.fallbackRate), source: 'manual', updatedAt: config.rateUpdatedAt || '' };
      var picked = manual;
      if (config.rateMode !== 'manual') {
        try {
          var cached = JSON.parse(sessionStorage.getItem('vi-rate') || 'null');
          if (cached && Date.now() - cached.at < 3600 * 1000) picked = cached.rate;
          else {
            var ctrl = new AbortController();
            var t = setTimeout(function () { ctrl.abort(); }, 6000);
            var r = await fetch(CFG.RATE_API, { signal: ctrl.signal, credentials: 'omit' });
            clearTimeout(t);
            var j = await r.json();
            var egp = j && j.rates && Number(j.rates.EGP);
            if (egp > 1) {
              picked = { base: egp, source: 'live', updatedAt: j.time_last_update_utc ? new Date(j.time_last_update_utc).toISOString() : new Date().toISOString() };
              try { sessionStorage.setItem('vi-rate', JSON.stringify({ at: Date.now(), rate: picked })); } catch (e) { /* ignore */ }
            } else picked = Object.assign({}, manual, { source: 'fallback' });
          }
        } catch (err) {
          picked = Object.assign({}, manual, { source: 'fallback' });
        }
      }
      return {
        base: picked.base,
        feePct: fee,
        effective: picked.base * (1 + fee / 100),
        source: picked.source,
        updatedAt: picked.updatedAt
      };
    })();
    return ratePromise;
  }

  function quote(services, config) {
    var p = config.prices;
    var keys = config.services.map(function (s) { return s.key; });
    var list = keys.filter(function (k) { return services.indexOf(k) >= 0; });
    var separate = list.reduce(function (s, k) { return s + p[k]; }, 0);
    var isPackage = list.length === keys.length;
    return { services: list, isPackage: isPackage, separateEur: separate, totalEur: isPackage ? p.package : separate, saving: isPackage ? separate - p.package : 0 };
  }

  /* ── Formatting ── */
  function fmtEUR(n, decimals) {
    return '€' + Number(n || 0).toLocaleString('en-GB', { minimumFractionDigits: decimals || 0, maximumFractionDigits: decimals == null ? 2 : decimals });
  }
  function fmtEGP(n) {
    return 'EGP ' + Math.round(Number(n || 0)).toLocaleString('en-GB');
  }
  function fmtRate(n) {
    return Number(n || 0).toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }
  function fmtDate(iso, withTime) {
    if (!iso) return '—';
    var d = new Date(iso.length === 10 ? iso + 'T12:00:00' : iso);
    if (isNaN(d)) return iso;
    var opts = { day: 'numeric', month: 'short', year: 'numeric' };
    if (withTime) { opts.hour = '2-digit'; opts.minute = '2-digit'; }
    return d.toLocaleString('en-GB', opts);
  }
  function fmtAgo(iso) {
    if (!iso) return '—';
    var s = (Date.now() - new Date(iso).getTime()) / 1000;
    if (s < 60) return 'just now';
    if (s < 3600) return Math.floor(s / 60) + ' min ago';
    if (s < 86400) return Math.floor(s / 3600) + ' h ago';
    if (s < 86400 * 30) return Math.floor(s / 86400) + ' d ago';
    return fmtDate(iso);
  }
  function fmtSize(b) {
    if (b < 1024) return b + ' B';
    if (b < 1024 * 1024) return Math.round(b / 1024) + ' KB';
    return (b / 1024 / 1024).toFixed(1) + ' MB';
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function today() {
    var d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  function waLink(number, text) {
    return 'https://wa.me/' + String(number || '').replace(/\D/g, '') + (text ? '?text=' + encodeURIComponent(text) : '');
  }

  /* ── UI ── */
  function toast(msg, kind) {
    var host = document.getElementById('toasts');
    if (!host) { host = document.createElement('div'); host.id = 'toasts'; host.setAttribute('aria-live', 'polite'); document.body.appendChild(host); }
    var el = document.createElement('div');
    el.className = 'toast ' + (kind || '');
    el.textContent = msg;
    host.appendChild(el);
    setTimeout(function () { el.classList.add('out'); setTimeout(function () { el.remove(); }, 300); }, kind === 'error' ? 6000 : 3200);
  }

  function modal(opts) {
    var d = document.createElement('dialog');
    d.className = 'modal ' + (opts.wide ? 'wide' : '');
    d.innerHTML = '<form method="dialog" class="modal-head"><h2>' + esc(opts.title) + '</h2>' +
      '<button class="icon-btn" value="close" aria-label="Close">✕</button></form>' +
      '<div class="modal-body"></div>' + (opts.footer ? '<div class="modal-foot"></div>' : '');
    var body = d.querySelector('.modal-body');
    if (typeof opts.body === 'string') body.innerHTML = opts.body; else if (opts.body) body.appendChild(opts.body);
    if (opts.footer) {
      var foot = d.querySelector('.modal-foot');
      if (typeof opts.footer === 'string') foot.innerHTML = opts.footer; else foot.appendChild(opts.footer);
    }
    d.addEventListener('close', function () { opts.onClose && opts.onClose(); d.remove(); });
    d.addEventListener('click', function (e) { if (e.target === d) d.close(); });
    document.body.appendChild(d);
    d.showModal();
    return d;
  }

  function showPolicy(config, onAccept) {
    var body = '<div class="policy-text">' + esc(config.policyText).replace(/\n/g, '<br>') + '</div>';
    var foot = document.createElement('div');
    foot.className = 'row-end';
    foot.innerHTML = '<button class="btn ghost" data-close>Close</button>' + (onAccept ? '<button class="btn primary" data-accept>I accept the policy</button>' : '');
    var d = modal({ title: 'Payment & Refund Policy', body: body, footer: foot });
    foot.querySelector('[data-close]').onclick = function () { d.close(); };
    var a = foot.querySelector('[data-accept]');
    if (a) a.onclick = function () { onAccept(); d.close(); };
  }

  function demoBanner() {
    if (!DEMO) return;
    var b = document.createElement('div');
    b.className = 'demo-banner';
    b.innerHTML = '<span><b>Preview mode.</b> Data is demo data stored only in this browser.</span> <button type="button" class="link-btn">Reset demo data</button>';
    b.querySelector('button').onclick = function () { if (confirm('Reset all preview data in this browser?')) resetDemo(); };
    document.body.prepend(b);
  }

  function rateLabel(rate) {
    var src = rate.source === 'live' ? 'Live rate' : rate.source === 'fallback' ? 'Official rate (live rate unavailable)' : 'Official rate';
    return src + (rate.updatedAt ? ' · updated ' + fmtDate(rate.updatedAt, true) : '');
  }

  window.VI = {
    DEMO: DEMO, api: api, uploadFile: uploadFile, getRate: getRate, quote: quote,
    fmtEUR: fmtEUR, fmtEGP: fmtEGP, fmtRate: fmtRate, fmtDate: fmtDate, fmtAgo: fmtAgo, fmtSize: fmtSize,
    esc: esc, today: today, waLink: waLink, toast: toast, modal: modal, showPolicy: showPolicy,
    demoBanner: demoBanner, rateLabel: rateLabel, resetDemo: resetDemo, blobToBase64: blobToBase64,
    config: function () { return api('config'); }
  };
})();
