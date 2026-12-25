/* Via Italia – Admin dashboard */
(function () {
  'use strict';
  var esc = VI.esc;
  var app = document.getElementById('app');
  var SKEY = 'vi-admin-session';

  var S = { auth: null, config: null, list: null, meta: null, bundle: null, filters: { q: '', status: '', pay: '', svc: '', sort: 'updated' } };
  try { S.auth = JSON.parse(sessionStorage.getItem(SKEY) || 'null'); } catch (e) { S.auth = null; }

  var STATUS_COLOR = {
    'Draft': 'gray', 'Pending Review': 'blue', 'Documents Missing': 'amber', 'In Progress': 'violet',
    'Submitted': 'violet', 'Visa Approved': 'green', 'Visa Rejected': 'red', 'Withdrawn': 'gray'
  };
  var PAY_COLOR = { 'Unpaid': 'red', 'Partial': 'amber', 'Paid in Full': 'green' };
  var DOC_COLOR = { 'Pending': 'blue', 'Approved': 'green', 'Re-upload requested': 'amber', 'Replaced': 'gray', 'Removed': 'gray' };
  var FIELD_LABELS = {
    fullName: 'Full name', dateOfBirth: 'Date of birth', gender: 'Gender', nationality: 'Nationality', city: 'City',
    email: 'Email', whatsapp: 'WhatsApp', phone: 'Other phone', qualification: 'Latest qualification', institution: 'School / university',
    major: 'Major', graduationYear: 'Graduation year', gpa: 'GPA / grade', militaryStatus: 'Military status',
    languageCert: 'English certificate', languageScore: 'Score', targetLevel: 'Study level', targetProgram: 'Target programme',
    targetUniversities: 'Target universities', intake: 'Preferred intake', reason: 'Why Italy'
  };
  var GROUPS = {
    personal: ['fullName', 'dateOfBirth', 'gender', 'nationality', 'city', 'email', 'whatsapp', 'phone'],
    academic: ['qualification', 'institution', 'major', 'graduationYear', 'gpa', 'militaryStatus', 'languageCert', 'languageScore', 'targetLevel', 'targetProgram', 'targetUniversities', 'intake', 'reason']
  };

  function chip(text, color) { return '<span class="chip ' + (color || 'gray') + '">' + esc(text) + '</span>'; }
  function svcNames(keys) {
    if (!S.config) return keys.join(', ');
    if (keys.length === S.config.services.length) return 'Complete Package';
    return S.config.services.filter(function (s) { return keys.indexOf(s.key) >= 0; }).map(function (s) { return s.name.replace(' & Assistance in Italy', ''); }).join(' + ');
  }
  function age(dob) { if (!dob) return ''; var a = Math.floor((Date.now() - new Date(dob).getTime()) / 31557600000); return isFinite(a) ? a : ''; }

  async function call(action, payload) {
    try {
      var res = await VI.api(action, Object.assign({ session: S.auth && S.auth.session }, payload || {}));
      if (res && res.notice && res.client) S.notice = Object.assign({ clientId: res.client.id }, res.notice);
      return res;
    } catch (err) {
      if (err.code === 'AUTH') { signOut(true); }
      throw err;
    }
  }

  /* ───────── Login ───────── */
  async function showLogin(msg) {
    var status = { needsSetup: false };
    try { status = await VI.api('adminStatus'); } catch (e) { /* show login anyway */ }
    var setup = status.needsSetup;
    app.innerHTML = '<div class="login-wrap"><form class="card login-card" id="loginForm">' +
      '<a class="brand" href="index.html"><span class="brand-logo" role="img" aria-label="Via Italia"></span><span class="brand-tag">Admin</span></a>' +
      '<h1 style="font-size:1.5rem">' + (setup ? 'Create your admin account' : 'Sign in') + '</h1>' +
      '<p class="muted small">' + (setup ? 'Enter the setup code shown in Apps Script after running setup().' : 'Staff only. Client data is confidential.') + '</p>' +
      (msg ? '<div class="callout warn" style="margin-bottom:14px">' + esc(msg) + '</div>' : '') +
      '<div class="stack">' +
      (setup ? '<div class="field"><label for="sc">Setup code</label><input id="sc" name="setupCode" inputmode="numeric" autocomplete="one-time-code" required></div>' +
        '<div class="field"><label for="nm">Your name</label><input id="nm" name="name" autocomplete="name" required></div>' : '') +
      '<div class="field"><label for="un">Username</label><input id="un" name="username" autocomplete="username" autocapitalize="none" required></div>' +
      '<div class="field"><label for="pw">Password</label><input id="pw" name="password" type="password" autocomplete="' + (setup ? 'new-password' : 'current-password') + '" required>' +
      (setup ? '<span class="hint">At least 10 characters.</span>' : '') + '</div>' +
      '<button class="btn primary block lg" type="submit">' + (setup ? 'Create account' : 'Sign in') + '</button></div>' +
      (VI.DEMO && !setup ? '<div class="callout info small" style="margin-top:16px"><b>Preview login</b><br>Username <code>admin</code> · Password <code>ViaItalia-demo</code><br><button type="button" class="link-btn small" id="fillDemo">Fill in for me</button></div>' : '') +
      '</form></div>';
    var form = document.getElementById('loginForm');
    var fill = document.getElementById('fillDemo');
    if (fill) fill.onclick = function () { form.username.value = 'admin'; form.password.value = 'ViaItalia-demo'; };
    form.onsubmit = async function (e) {
      e.preventDefault();
      var btn = form.querySelector('[type=submit]');
      btn.disabled = true;
      try {
        var res = setup ? await VI.api('adminBootstrap', { setupCode: form.setupCode.value, name: form.name.value, username: form.username.value, password: form.password.value })
          : await VI.api('adminLogin', { username: form.username.value, password: form.password.value });
        S.auth = res;
        sessionStorage.setItem(SKEY, JSON.stringify(res));
        start();
      } catch (err) {
        VI.toast(err.message, 'error');
        btn.disabled = false;
      }
    };
    (form.querySelector('input') || {}).focus && form.querySelector('input').focus();
  }

  function signOut(expired) {
    if (S.auth && !expired) VI.api('adminLogout', { session: S.auth.session }).catch(function () {});
    S.auth = null;
    S.list = null;
    sessionStorage.removeItem(SKEY);
    location.hash = '';
    showLogin(expired ? 'Your session ended. Please sign in again.' : '');
  }

  /* ───────── Shell ───────── */
  function shell() {
    app.innerHTML = '<div class="admin-shell">' +
      '<aside class="admin-side" id="side">' +
      '<a class="brand" href="#clients"><span class="brand-logo" role="img" aria-label="Via Italia"></span><span class="brand-tag">Admin</span></a>' +
      '<a class="side-link" data-nav="clients" href="#clients">👥 Clients <span class="count" id="navCount"></span></a>' +
      '<a class="side-link" data-nav="meetings" href="#meetings">📅 Consultations <span class="count hidden" id="navMeet"></span></a>' +
      '<a class="side-link" data-nav="reports" href="#reports">📊 Reports</a>' +
      '<a class="side-link" data-nav="settings" href="#settings">⚙️ Settings</a>' +
      '<a class="side-link" href="index.html" target="_blank" rel="noopener">↗ View website</a>' +
      '<div class="side-foot">Signed in as<b>' + esc(S.auth.name || S.auth.username) + '</b><button class="link-btn small" id="signOut" style="color:#d5e2ec">Sign out</button></div>' +
      '</aside>' +
      '<div class="admin-main"><div class="admin-top"><button class="icon-btn menu-btn" id="menuBtn" aria-label="Menu">☰</button><h1 id="pageTitle"></h1><span class="spacer"></span></div>' +
      '<div class="admin-content" id="view"></div></div></div>';
    VI.demoBanner();
    document.getElementById('signOut').onclick = function () { signOut(false); };
    document.getElementById('menuBtn').onclick = function () { document.getElementById('side').classList.toggle('open'); };
    document.getElementById('side').addEventListener('click', function (e) { if (e.target.closest('a')) document.getElementById('side').classList.remove('open'); });
  }

  function setTitle(t, nav) {
    document.getElementById('pageTitle').textContent = t;
    document.querySelectorAll('[data-nav]').forEach(function (a) { a.classList.toggle('on', a.getAttribute('data-nav') === nav); });
    document.title = t + ' – Via Italia Admin';
  }

  async function start() {
    shell();
    try {
      S.config = await VI.api('config');
    } catch (e) { VI.toast(e.message, 'error'); }
    route();
    if (!/^#meetings/.test(location.hash)) call('adminMeetings').then(paintMeetCount).catch(function () { /* shown on the page itself */ });
  }

  window.addEventListener('hashchange', function () { if (S.auth) route(); });

  function route() {
    var h = location.hash.replace(/^#/, '').split('/');
    if (h[0] === 'client' && h[1]) return showClient(decodeURIComponent(h[1]), h[2] || 'overview');
    if (h[0] === 'settings') return showSettings();
    if (h[0] === 'reports') return showReports();
    if (h[0] === 'meetings') return showMeetings();
    return showClients();
  }

  /* ───────── Clients list ───────── */
  async function loadList(force) {
    if (!S.list || force) {
      var res = await call('adminList');
      S.list = res.clients;
      S.meta = res;
    }
    var n = S.list.filter(function (c) { return c.status !== 'Draft'; }).length;
    var el = document.getElementById('navCount');
    if (el) el.textContent = n;
    return S.list;
  }

  async function showClients() {
    setTitle('Clients', 'clients');
    var view = document.getElementById('view');
    view.innerHTML = '<div class="kpis">' + '<div class="card kpi skeleton" style="height:76px"></div>'.repeat(6) + '</div><div class="card skeleton" style="height:400px"></div>';
    try { await loadList(true); } catch (e) { view.innerHTML = '<div class="card card-pad">' + esc(e.message) + '</div>'; return; }
    var list = S.list;
    var active = list.filter(function (c) { return c.status !== 'Draft' && c.status !== 'Withdrawn'; });
    var outstanding = active.reduce(function (s, c) { return s + Math.max(0, c.totalEgp - c.paidEgp); }, 0);
    var kpi = function (v, l, f) { return '<button class="card kpi" data-kpi=\'' + JSON.stringify(f) + '\'><div class="v num">' + v + '</div><div class="l">' + l + '</div></button>'; };
    var F = S.filters;
    view.innerHTML = '<div class="kpis">' +
      kpi(list.filter(function (c) { return c.status !== 'Draft'; }).length, 'Applications', { status: '' }) +
      kpi(list.filter(function (c) { return c.status === 'Pending Review'; }).length, 'Pending review', { status: 'Pending Review' }) +
      kpi(list.filter(function (c) { return c.status === 'Documents Missing'; }).length, 'Documents missing', { status: 'Documents Missing' }) +
      kpi(list.filter(function (c) { return c.proofs.toCheck > 0; }).length, 'Payments to confirm', { pay: 'proof' }) +
      kpi(list.filter(function (c) { return c.status !== 'Draft' && c.payMethod === 'euro' && c.paymentStatus !== 'Paid in Full'; }).length, 'To contact: pays in €', { pay: 'euro' }) +
      kpi(list.filter(isLate).length, 'Unpaid after 7 days', { pay: 'late' }) +
      kpi(list.filter(function (c) { return c.paymentStatus === 'Paid in Full'; }).length, 'Paid in full', { pay: 'Paid in Full' }) +
      kpi(VI.fmtEGP(outstanding), 'Outstanding balance', { pay: 'open' }) +
      '</div><div class="card"><div class="filters">' +
      '<div class="search"><label class="sr-only" for="fq">Search clients</label><input type="search" id="fq" placeholder="Search name, email, phone or VI-number" value="' + esc(F.q) + '"></div>' +
      '<select id="fs" aria-label="Status"><option value="">All statuses</option>' + S.meta.statuses.map(function (s) { return '<option' + (F.status === s ? ' selected' : '') + '>' + s + '</option>'; }).join('') + '</select>' +
      '<select id="fp" aria-label="Payment"><option value="">All payments</option>' + ['Unpaid', 'Partial', 'Paid in Full'].map(function (s) { return '<option' + (F.pay === s ? ' selected' : '') + '>' + s + '</option>'; }).join('') + '<option value="open"' + (F.pay === 'open' ? ' selected' : '') + '>Balance remaining</option><option value="proof"' + (F.pay === 'proof' ? ' selected' : '') + '>InstaPay screenshot to confirm</option><option value="euro"' + (F.pay === 'euro' ? ' selected' : '') + '>Wants to pay in euros</option><option value="late"' + (F.pay === 'late' ? ' selected' : '') + '>Unpaid after 7 days</option></select>' +
      '<select id="fv" aria-label="Service"><option value="">All services</option><option value="package"' + (F.svc === 'package' ? ' selected' : '') + '>Complete Package</option>' + S.config.services.map(function (s) { return '<option value="' + s.key + '"' + (F.svc === s.key ? ' selected' : '') + '>' + esc(s.name) + '</option>'; }).join('') + '</select>' +
      '<select id="fo" aria-label="Sort"><option value="updated">Recently updated</option><option value="created"' + (F.sort === 'created' ? ' selected' : '') + '>Newest first</option><option value="name"' + (F.sort === 'name' ? ' selected' : '') + '>Name A–Z</option><option value="balance"' + (F.sort === 'balance' ? ' selected' : '') + '>Highest balance</option></select>' +
      '</div><div class="table-wrap"><table class="data cards"><thead><tr><th>Client</th><th>Service</th><th>Application</th><th>Payment</th><th>Documents</th><th>Updated</th></tr></thead><tbody id="rows"></tbody></table></div>' +
      '<div class="tiny muted" style="padding:10px 14px" id="countLine"></div></div>';
    view.querySelectorAll('[data-kpi]').forEach(function (b) {
      b.onclick = function () { var f = JSON.parse(b.getAttribute('data-kpi')); S.filters.status = f.status || ''; S.filters.pay = f.pay || ''; showClients(); };
    });
    var bind = function (id, key, ev) { document.getElementById(id).addEventListener(ev || 'change', function (e) { S.filters[key] = e.target.value; renderRows(); }); };
    bind('fq', 'q', 'input'); bind('fs', 'status'); bind('fp', 'pay'); bind('fv', 'svc'); bind('fo', 'sort');
    renderRows();
  }

  // Policy section 3.1: the fee is due within 7 days of the order.
  function isLate(c) {
    if (['Draft', 'Withdrawn', 'Visa Approved', 'Visa Rejected'].indexOf(c.status) >= 0 || !c.submittedAt) return false;
    return c.paymentStatus !== 'Paid in Full' && c.totalEgp - c.paidEgp > 1 && Date.now() - new Date(c.submittedAt).getTime() >= 7 * 86400000;
  }

  function norm(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); }

  function renderRows() {
    var F = S.filters;
    var q = norm(F.q).trim();
    var digits = q.replace(/\D/g, '');
    var rows = S.list.filter(function (c) {
      if (F.status && c.status !== F.status) return false;
      if (!F.status && c.status === 'Draft' && !q) return false;
      if (F.pay === 'open') { if (!(c.totalEgp - c.paidEgp > 1 && c.status !== 'Draft')) return false; }
      else if (F.pay === 'proof') { if (!c.proofs.toCheck) return false; }
      else if (F.pay === 'euro') { if (c.payMethod !== 'euro') return false; }
      else if (F.pay === 'late') { if (!isLate(c)) return false; }
      else if (F.pay && c.paymentStatus !== F.pay) return false;
      if (F.svc === 'package' && c.package !== 'complete') return false;
      if (F.svc && F.svc !== 'package' && (c.services.indexOf(F.svc) < 0 || c.package === 'complete')) return false;
      if (q) {
        var hay = norm([c.fullName, c.email, c.id, c.city, c.username].join(' '));
        if (hay.indexOf(q) < 0 && !(digits.length >= 4 && String(c.whatsapp).indexOf(digits.replace(/^0/, '')) >= 0)) return false;
      }
      return true;
    });
    var sorters = {
      updated: function (a, b) { return a.updated < b.updated ? 1 : -1; },
      created: function (a, b) { return a.created < b.created ? 1 : -1; },
      name: function (a, b) { return a.fullName.localeCompare(b.fullName); },
      balance: function (a, b) { return (b.totalEgp - b.paidEgp) - (a.totalEgp - a.paidEgp); }
    };
    rows.sort(sorters[F.sort] || sorters.updated);
    var tb = document.getElementById('rows');
    if (!rows.length) { tb.innerHTML = '<tr><td colspan="6"><div class="empty">No clients match these filters.</div></td></tr>'; }
    else tb.innerHTML = rows.map(function (c) {
      var bal = Math.max(0, c.totalEgp - c.paidEgp);
      var docs = c.status === 'Draft' ? '<span class="muted small">Not submitted</span>' :
        (c.docsLater && c.docs.missing ? '<span class="chip gray plain">Uploading later</span> ' : '') +
        (c.docs.missing ? '<span class="chip amber plain">' + c.docs.missing + ' missing</span> ' : '') +
        (c.docs.pending ? '<span class="chip blue plain">' + c.docs.pending + ' to review</span>' : '') +
        (!c.docs.missing && !c.docs.pending ? '<span class="chip green plain">Complete</span>' : '');
      return '<tr data-id="' + esc(c.id) + '" tabindex="0">' +
        '<td class="who"><b>' + esc(c.fullName) + (c.duplicateOf ? ' <span class="chip plain amber" title="Same email or WhatsApp as ' + esc(c.duplicateOf) + '">Possible duplicate</span>' : '') + '</b><span>' + esc(c.id) + ' · ' + esc(c.email) + '</span></td>' +
        '<td data-hide-sm>' + esc(svcNames(c.services)) + '</td>' +
        '<td>' + chip(c.status, STATUS_COLOR[c.status]) + '</td>' +
        '<td>' + chip(c.paymentStatus, PAY_COLOR[c.paymentStatus]) + (c.proofs.toCheck ? ' <span class="chip blue plain">Screenshot to confirm</span>' : '') + (c.payMethod === 'euro' && c.paymentStatus !== 'Paid in Full' ? ' <span class="chip amber plain">Pays in € – contact</span>' : '') +
        (bal > 1 && c.paymentStatus !== 'Unpaid' ? '<div class="tiny muted num" style="margin-top:3px">' + VI.fmtEGP(bal) + ' left</div>' : '') + '</td>' +
        '<td data-hide-sm>' + docs + '</td>' +
        '<td data-hide-sm class="muted small nowrap">' + VI.fmtAgo(c.updated) + '</td></tr>';
    }).join('');
    document.getElementById('countLine').textContent = rows.length + ' of ' + S.list.length + ' clients' + (!F.status ? ' · unfinished drafts are hidden (filter by "Draft" to see them)' : '');
    tb.querySelectorAll('tr[data-id]').forEach(function (tr) {
      var open = function () { location.hash = 'client/' + encodeURIComponent(tr.getAttribute('data-id')); };
      tr.onclick = open;
      tr.onkeydown = function (e) { if (e.key === 'Enter') open(); };
    });
  }

  /* ───────── Client profile ───────── */
  async function showClient(id, tab) {
    setTitle('Client ' + id, 'clients');
    var view = document.getElementById('view');
    if (!S.meta) { try { await loadList(); } catch (e) { /* shown below */ } }
    if (!S.bundle || S.bundle.client.id !== id) {
      view.innerHTML = '<div class="card skeleton" style="height:140px;margin-bottom:16px"></div><div class="card skeleton" style="height:360px"></div>';
      try { S.bundle = await call('adminGet', { clientId: id }); }
      catch (e) { view.innerHTML = '<div class="card card-pad">' + esc(e.message) + ' <a href="#clients">Back to clients</a></div>'; return; }
    }
    renderClient(tab);
  }

  function renderClient(tab) {
    var b = S.bundle, c = b.client;
    setTitle(c.fullName || c.id, 'clients');
    var view = document.getElementById('view');
    var activeDocs = b.docs.filter(function (d) { return d.status !== 'Replaced' && d.status !== 'Removed'; });
    var toReview = activeDocs.filter(function (d) { return d.status === 'Pending' && d.type !== 'payment'; }).length;
    var proofsToCheck = activeDocs.filter(function (d) { return d.status === 'Pending' && d.type === 'payment'; }).length;
    var bal = Math.max(0, c.totalEgp - c.paidEgp);
    var wa = c.whatsapp ? VI.waLink(c.whatsapp, 'Hello ' + (c.fullName || '').split(' ')[0] + ', this is Via Italia about your application ' + c.id + '.') : '';
    view.innerHTML = '<a href="#clients" class="small" style="display:inline-block;margin-bottom:12px">← All clients</a>' +
      '<div class="card profile-head"><div>' +
      '<h2>' + esc(c.fullName) + '</h2>' +
      '<div class="meta"><span class="ref">' + esc(c.id) + '</span><span>' + esc(svcNames(c.services)) + '</span>' +
      (c.dateOfBirth ? '<span>' + age(c.dateOfBirth) + ' yrs · ' + esc(c.gender) + '</span>' : '') + (c.city ? '<span>' + esc(c.city) + '</span>' : '') +
      '<span>Applied ' + VI.fmtDate(c.submittedAt || c.created) + '</span></div>' +
      '<div class="row" style="margin-top:12px">' + chip(c.status, STATUS_COLOR[c.status]) + chip(c.paymentStatus + (bal > 1 ? ' · ' + VI.fmtEGP(bal) + ' left' : ''), PAY_COLOR[c.paymentStatus]) +
      (c.payMethod === 'euro' && c.paymentStatus !== 'Paid in Full' ? '<a href="#client/' + esc(c.id) + '/payments" class="chip amber">Wants to pay in euros – contact them</a>' : '') +
      (proofsToCheck ? '<a href="#client/' + esc(c.id) + '/payments" class="chip blue">' + proofsToCheck + ' InstaPay screenshot' + (proofsToCheck > 1 ? 's' : '') + ' to confirm</a>' : '') +
      (b.missing.length ? chip(b.missing.length + ' required document' + (b.missing.length > 1 ? 's' : '') + ' missing', 'amber') : '') +
      (b.duplicates.length ? '<span class="chip amber plain">Possible duplicate of ' + b.duplicates.map(function (d) { return '<a href="#client/' + esc(d.id) + '">' + esc(d.id) + '</a>'; }).join(', ') + '</span>' : '') + '</div>' +
      '</div><div class="side">' +
      '<div class="field" style="min-width:220px"><label for="stSel">Application status</label><select id="stSel">' + S.meta.statuses.map(function (s) { return '<option' + (s === c.status ? ' selected' : '') + '>' + s + '</option>'; }).join('') + '</select></div>' +
      '<div class="row">' + (wa ? '<a class="btn wa sm" target="_blank" rel="noopener" href="' + esc(wa) + '">WhatsApp</a>' : '') +
      '<a class="btn ghost sm" href="mailto:' + esc(c.email) + '">Email</a><button class="btn ghost sm" id="linkBtn">Upload link</button></div></div></div>' +
      '<div class="tabs" role="tablist">' +
      [['overview', 'Overview', ''], ['documents', 'Documents', toReview ? '<span class="c warn">' + toReview + '</span>' : (b.missing.length ? '<span class="c warn">!</span>' : '')], ['payments', 'Payments', proofsToCheck ? '<span class="c warn">' + proofsToCheck + '</span>' : '<span class="c">' + b.payments.length + '</span>'], ['notes', 'Notes', '<span class="c">' + b.notes.length + '</span>']]
        .map(function (t) { return '<button role="tab" data-tab="' + t[0] + '" class="' + (tab === t[0] ? 'on' : '') + '">' + t[1] + t[2] + '</button>'; }).join('') +
      '</div>' + noticeHtml(c) + '<div id="tabBody"></div>';
    var nx = document.getElementById('noticeX');
    if (nx) nx.onclick = function () { S.notice = null; document.getElementById('notice').remove(); };
    view.querySelectorAll('[data-tab]').forEach(function (t) {
      t.onclick = function () { history.replaceState(null, '', '#client/' + encodeURIComponent(c.id) + '/' + t.getAttribute('data-tab')); renderClient(t.getAttribute('data-tab')); };
    });
    document.getElementById('stSel').onchange = async function (e) {
      try { S.bundle = await call('adminUpdate', { clientId: c.id, patch: { status: e.target.value } }); VI.toast('Status updated.', 'ok'); renderClient(tab); }
      catch (err) { VI.toast(err.message, 'error'); e.target.value = c.status; }
    };
    document.getElementById('linkBtn').onclick = function () { uploadLinkModal(); };
    var body = document.getElementById('tabBody');
    ({ overview: tabOverview, documents: tabDocuments, payments: tabPayments, notes: tabNotes }[tab] || tabOverview)(body);
  }

  /* After an action: what the client was told by email, plus the same message for WhatsApp. */
  function noticeHtml(c) {
    var n = S.notice;
    if (!n || n.clientId !== c.id) return '';
    var line = {
      sent: '✉️ Email sent to ' + esc(n.to) + ': “' + esc(n.subject) + '”',
      queued: '✉️ The client gets one email listing the documents you approve (sent within 10 minutes).',
      off: 'Emails to clients are turned off in Settings.',
      'no-email': 'This client has no email address, so no email was sent.',
      failed: '⚠️ The email could not be sent. Tell the client on WhatsApp instead.'
    }[n.email] || '';
    return '<div class="callout ' + (n.email === 'failed' ? 'warn' : 'info') + ' notice-bar" id="notice"><span>' + line + '</span><span class="spacer"></span>' +
      (n.whatsapp ? '<a class="btn wa sm" target="_blank" rel="noopener" href="' + esc(VI.waLink(n.whatsapp, n.text)) + '">Also send on WhatsApp</a>' : '') +
      '<button class="icon-btn" id="noticeX" aria-label="Dismiss" title="Dismiss">✕</button></div>';
  }

  function kv(keys) {
    var c = S.bundle.client;
    return '<dl class="kv">' + keys.filter(function (k) { return !(k === 'militaryStatus' && c.gender !== 'Male'); }).map(function (k) {
      var v = c[k];
      if (k === 'whatsapp' && v) v = '+' + v;
      if (k === 'dateOfBirth' && v) v = VI.fmtDate(v) + ' (' + age(v) + ' years)';
      return '<dt>' + esc(FIELD_LABELS[k]) + '</dt><dd>' + (v ? esc(v) : '<span class="muted">—</span>') + '</dd>';
    }).join('') + '</dl>';
  }

  function tabOverview(body) {
    var c = S.bundle.client;
    var q = VI.quote(c.services, S.config);
    body.innerHTML = '<div class="two-col"><div class="stack">' +
      '<div class="card"><div class="card-head"><h3>Personal &amp; contact</h3><span class="spacer"></span><button class="btn ghost sm" data-edit="personal">Edit</button></div>' + kv(GROUPS.personal) + '</div>' +
      '<div class="card"><div class="card-head"><h3>Application</h3><span class="spacer"></span><button class="btn ghost sm" id="editSvc">Edit services</button></div><dl class="kv">' +
      '<dt>Services</dt><dd>' + esc(S.config.services.filter(function (s) { return c.services.indexOf(s.key) >= 0; }).map(function (s) { return s.name; }).join(', ')) + (c.package ? ' ' + chip('Complete Package', 'green') : '') + '</dd>' +
      '<dt>Total fee</dt><dd class="num"><b>' + VI.fmtEGP(c.totalEgp) + '</b> <span class="muted small">(' + VI.fmtEUR(q.totalEur) + ')</span>' + (Math.abs(q.totalEgp - c.totalEgp) > 1 ? ' <span class="muted small">· list price ' + VI.fmtEGP(q.totalEgp) + '</span>' : '') + '</dd>' +
      '<dt>Paid (confirmed)</dt><dd class="num">' + VI.fmtEGP(c.paidEgp) + ' · ' + esc(c.paymentStatus) + '</dd>' +
      '<dt>Payment method</dt><dd>' + (c.payMethod === 'euro' ? '<b>Euros (' + VI.fmtEUR(c.totalEur || q.totalEur) + ')</b> – contact the client with the euro payment details' : c.payMethod === 'instapay' ? 'InstaPay (EGP)' : '<span class="muted">—</span>') + '</dd>' +
      '<dt>Documents</dt><dd>' + (c.docsLater === 'yes' ? 'Uploading later from their account (ID front &amp; back required now)' : 'Uploaded with the application') + '</dd>' +
      '<dt>Policy accepted</dt><dd>' + (c.policyAcceptedAt ? VI.fmtDate(c.policyAcceptedAt, true) : '<span class="chip amber plain">Not yet</span>') + '</dd>' +
      '<dt>Created</dt><dd>' + VI.fmtDate(c.created, true) + ' · ' + esc(c.source || '') + '</dd>' +
      '<dt>Last update</dt><dd>' + VI.fmtDate(c.updated, true) + '</dd></dl></div>' +
      '<div class="card"><div class="card-head"><h3>Client account</h3><span class="spacer"></span><button class="btn ghost sm" id="resetPw">' + (c.hasAccount ? 'Reset password' : 'Create login') + '</button></div><dl class="kv">' +
      '<dt>Username</dt><dd>' + (c.username ? '<b>' + esc(c.username) + '</b>' : '<span class="muted">No account yet</span>') + '</dd>' +
      '<dt>Sign-in page</dt><dd><a href="account.html" target="_blank" rel="noopener">account.html</a></dd></dl></div>' +
      '</div><div class="stack">' + progressCard(c) + '<div class="card"><div class="card-head"><h3>Academic background &amp; goals</h3><span class="spacer"></span><button class="btn ghost sm" data-edit="academic">Edit</button></div>' + kv(GROUPS.academic) + '</div>' +
      '<div class="card"><div class="card-head"><h3>Latest notes</h3><span class="spacer"></span><a class="small" href="#client/' + esc(c.id) + '/notes">All notes</a></div>' +
      (S.bundle.notes.slice(0, 3).map(noteHtml).join('') || '<div class="empty small">No notes yet.</div>') + '</div></div></div>' +
      '<div class="row-end" style="margin-top:22px"><button class="btn danger sm" id="delClient">Delete this client…</button></div>';
    body.querySelectorAll('[data-edit]').forEach(function (btn) { btn.onclick = function () { editFields(btn.getAttribute('data-edit')); }; });
    bindNoteDelete(body);
    document.getElementById('editSvc').onclick = editServices;
    document.getElementById('resetPw').onclick = resetClientPassword;
    document.getElementById('delClient').onclick = deleteClient;
    bindProgress(body);
  }

  /* Progress steps the client sees in their account */
  function progressCard(c) {
    var steps = c.timeline || [];
    if (!steps.length) return '';
    var draft = c.status === 'Draft';
    return '<div class="card"><div class="card-head"><h3>Progress (the client sees this)</h3></div><div class="card-pad progress-steps">' +
      (draft ? '<p class="small muted" style="margin:0 0 8px">The client has not submitted yet.</p>' : '') +
      steps.map(function (st) {
        var auto = st.key === 'received';
        return '<label class="check' + (auto ? ' auto' : '') + '"><input type="checkbox" data-step="' + st.key + '"' + (st.done ? ' checked' : '') + (auto || draft ? ' disabled' : '') + '>' +
          '<span>' + esc(st.name) + (st.done ? ' <span class="muted small">· ' + VI.fmtDate(st.done) + '</span>' : '') + (auto ? ' <span class="tiny muted">(automatic)</span>' : '') + '</span></label>';
      }).join('') +
      '<p class="tiny muted" style="margin:8px 0 0">Ticking a step emails the client and shows it in their account.</p></div></div>';
  }
  function bindProgress(body) {
    body.querySelectorAll('[data-step]').forEach(function (cb) {
      cb.onchange = async function () {
        var c = S.bundle.client;
        cb.disabled = true;
        try {
          S.bundle = await call('adminTimeline', { clientId: c.id, key: cb.getAttribute('data-step'), done: cb.checked });
          S.list = null;
          VI.toast(cb.checked ? 'Step marked done.' : 'Step unticked.', 'ok');
          renderClient('overview');
        } catch (err) { VI.toast(err.message, 'error'); cb.checked = !cb.checked; cb.disabled = false; }
      };
    });
  }

  function deleteClient() {
    var c = S.bundle.client;
    var body = document.createElement('div');
    body.className = 'stack';
    body.innerHTML = '<div class="callout warn"><b>This permanently deletes ' + esc(c.fullName || c.id) + ' (' + esc(c.id) + ')</b>: their row in the database, all document and payment records and notes. Their Drive folder goes to the Drive trash (recoverable there for 30 days). This cannot be undone here.</div>' +
      '<div class="field"><label for="delId">Type <b>' + esc(c.id) + '</b> to confirm</label><input id="delId" autocomplete="off"></div>';
    var foot = document.createElement('div');
    foot.className = 'row-end';
    foot.innerHTML = '<button class="btn ghost" data-x>Cancel</button><button class="btn danger" data-s>Delete permanently</button>';
    var d = VI.modal({ title: 'Delete client', body: body, footer: foot });
    foot.querySelector('[data-x]').onclick = function () { d.close(); };
    foot.querySelector('[data-s]').onclick = async function (e) {
      e.target.disabled = true;
      try {
        await call('adminDeleteClient', { clientId: c.id, confirm: body.querySelector('#delId').value });
        d.close();
        S.bundle = null; S.list = null; S.notice = null;
        VI.toast(c.id + ' deleted.', 'ok');
        location.hash = 'clients';
      } catch (err) { VI.toast(err.message, 'error'); e.target.disabled = false; }
    };
  }

  function resetClientPassword() {
    var c = S.bundle.client;
    if (!confirm((c.hasAccount ? 'Create a new temporary password for ' : 'Create a login for ') + c.fullName + '? Their old password stops working.')) return;
    call('adminClientPassword', { clientId: c.id }).then(async function (r) {
      var base = location.href.replace(/admin\.html.*$/, '');
      var text = 'Hello ' + (c.fullName || '').split(' ')[0] + ', here are your Via Italia account details.\nSign in: ' + base + 'account.html\nUsername: ' + r.username + '\nTemporary password: ' + r.password;
      var body = document.createElement('div');
      body.className = 'stack';
      body.innerHTML = '<p>Send these details to the client. The password is shown only once.</p>' +
        '<dl class="kv"><dt>Username</dt><dd><b>' + esc(r.username) + '</b></dd><dt>Password</dt><dd><code>' + esc(r.password) + '</code></dd></dl>' +
        '<div class="row">' + (c.whatsapp ? '<a class="btn wa" target="_blank" rel="noopener" href="' + esc(VI.waLink(c.whatsapp, text)) + '">Send on WhatsApp</a>' : '') +
        '<button class="btn ghost" type="button" id="cpw">Copy message</button></div>';
      VI.modal({ title: 'New login for ' + c.fullName, body: body });
      body.querySelector('#cpw').onclick = function () { navigator.clipboard.writeText(text).then(function () { VI.toast('Copied.', 'ok'); }); };
      S.bundle = await call('adminGet', { clientId: c.id });
    }).catch(function (err) { VI.toast(err.message, 'error'); });
  }

  function editFields(group) {
    var c = S.bundle.client;
    var form = document.createElement('form');
    form.className = 'grid-2';
    form.innerHTML = GROUPS[group].map(function (k) {
      var v = c[k] || '';
      var input = k === 'reason' || k === 'targetUniversities' ? '<textarea name="' + k + '">' + esc(v) + '</textarea>' :
        k === 'gender' ? '<select name="gender"><option value="">—</option><option' + (v === 'Male' ? ' selected' : '') + '>Male</option><option' + (v === 'Female' ? ' selected' : '') + '>Female</option></select>' :
          '<input name="' + k + '" type="' + (k === 'dateOfBirth' ? 'date' : k === 'email' ? 'email' : 'text') + '" value="' + esc(k === 'whatsapp' && v ? '+' + v : v) + '">';
      return '<div class="field' + (k === 'reason' || k === 'targetUniversities' || k === 'fullName' ? ' span-2' : '') + '"><label>' + esc(FIELD_LABELS[k]) + '</label>' + input + '</div>';
    }).join('');
    var foot = document.createElement('div');
    foot.className = 'row-end';
    foot.innerHTML = '<button class="btn ghost" data-x>Cancel</button><button class="btn primary" data-s>Save changes</button>';
    var d = VI.modal({ title: 'Edit ' + (group === 'personal' ? 'personal & contact details' : 'academic background'), body: form, footer: foot, wide: true });
    foot.querySelector('[data-x]').onclick = function () { d.close(); };
    foot.querySelector('[data-s]').onclick = async function () {
      var patch = {};
      GROUPS[group].forEach(function (k) {
        var el = form.elements[k];
        if (!el) return;
        var orig = k === 'whatsapp' && c[k] ? '+' + c[k] : (c[k] || '');
        if (el.value !== orig) patch[k] = el.value;
      });
      if (!Object.keys(patch).length) { d.close(); return; }
      try { S.bundle = await call('adminUpdate', { clientId: c.id, patch: patch }); S.list = null; VI.toast('Saved.', 'ok'); d.close(); renderClient('overview'); }
      catch (err) { VI.toast(err.message, 'error'); }
    };
  }

  function editServices() {
    var c = S.bundle.client;
    var form = document.createElement('div');
    form.className = 'stack';
    form.innerHTML = '<div class="svc-pick">' + S.config.services.map(function (s) {
      return '<label class="svc-option"><input type="checkbox" value="' + s.key + '"' + (c.services.indexOf(s.key) >= 0 ? ' checked' : '') + '><span class="t">' + esc(s.name) + '</span><span class="p num">' + VI.fmtEGP(S.config.pricesEgp[s.key]) + '</span></label>';
    }).join('') + '</div>' +
      '<div class="field"><label for="tf">Total fee (EGP)</label><input id="tf" type="number" min="0" step="1" value="' + c.totalEgp + '"><span class="hint" id="tfHint"></span></div>';
    var foot = document.createElement('div');
    foot.className = 'row-end';
    foot.innerHTML = '<button class="btn ghost" data-x>Cancel</button><button class="btn primary" data-s>Save</button>';
    var d = VI.modal({ title: 'Services & total fee', body: form, footer: foot });
    var tf = form.querySelector('#tf');
    function sel() { return Array.prototype.map.call(form.querySelectorAll('input[type=checkbox]:checked'), function (x) { return x.value; }); }
    function hint() {
      var q = VI.quote(sel(), S.config);
      form.querySelector('#tfHint').innerHTML = 'List price for this selection: <b>' + VI.fmtEGP(q.totalEgp) + '</b>' + (q.isPackage ? ' (Complete Package)' : '') + ' · <button type="button" class="link-btn small" id="useList">Use list price</button>. Set a different amount for a discount.';
      form.querySelector('#useList').onclick = function () { tf.value = q.totalEgp; };
    }
    form.querySelectorAll('input[type=checkbox]').forEach(function (cb) { cb.onchange = hint; });
    hint();
    foot.querySelector('[data-x]').onclick = function () { d.close(); };
    foot.querySelector('[data-s]').onclick = async function () {
      if (!sel().length) return VI.toast('Choose at least one service.', 'error');
      try { S.bundle = await call('adminUpdate', { clientId: c.id, patch: { services: sel(), totalEgp: tf.value } }); S.list = null; VI.toast('Saved.', 'ok'); d.close(); renderClient('overview'); }
      catch (err) { VI.toast(err.message, 'error'); }
    };
  }

  async function uploadLinkModal(prefill) {
    var c = S.bundle.client;
    var body = document.createElement('div');
    body.className = 'stack';
    body.innerHTML = '<p>Creates a new personal link the client can use to add or replace documents. <b>Older links stop working.</b></p>' +
      '<div class="field"><label for="msg">WhatsApp message</label><textarea id="msg" rows="5">' + esc(prefill || ('Hello ' + (c.fullName || '').split(' ')[0] + ', please upload your remaining documents for your Via Italia application ' + c.id + ' here:')) + '</textarea></div>' +
      '<div id="linkOut"></div>';
    var foot = document.createElement('div');
    foot.className = 'row-end';
    foot.innerHTML = '<button class="btn ghost" data-x>Close</button><button class="btn primary" data-g>Create link</button>';
    var d = VI.modal({ title: 'Send an upload link', body: body, footer: foot });
    foot.querySelector('[data-x]').onclick = function () { d.close(); };
    foot.querySelector('[data-g]').onclick = async function (e) {
      e.target.disabled = true;
      try {
        var r = await call('adminNewLink', { clientId: c.id });
        var base = location.href.replace(/admin\.html.*$/, '');
        var link = base + 'apply.html?resume=' + encodeURIComponent(r.id) + '.' + encodeURIComponent(r.token);
        var text = body.querySelector('#msg').value + '\n' + link;
        body.querySelector('#linkOut').innerHTML = '<div class="field"><label>Link</label><input type="text" readonly value="' + esc(link) + '"></div>' +
          '<div class="row" style="margin-top:12px">' + (c.whatsapp ? '<a class="btn wa" target="_blank" rel="noopener" href="' + esc(VI.waLink(c.whatsapp, text)) + '">Open WhatsApp with this message</a>' : '') +
          '<button class="btn ghost" type="button" id="cp">Copy message</button></div>';
        body.querySelector('#cp').onclick = function () { navigator.clipboard.writeText(text).then(function () { VI.toast('Copied.', 'ok'); }); };
        e.target.textContent = 'Link created';
        S.bundle = await call('adminGet', { clientId: c.id });
      } catch (err) { VI.toast(err.message, 'error'); e.target.disabled = false; }
    };
  }

  /* Documents */
  function docIcon(mime) {
    if (!mime) return '<div class="doc-ico none"></div>';
    return mime === 'application/pdf' ? '<div class="doc-ico pdf">PDF</div>' : '<div class="doc-ico img">' + (mime === 'image/png' ? 'PNG' : 'JPG') + '</div>';
  }

  function tabDocuments(body) {
    var b = S.bundle, c = b.client;
    var types = S.config.docTypes;
    var html = '<div class="card">';
    var shown = 0;
    types.forEach(function (t) {
      if (t.payment) return;
      var all = b.docs.filter(function (d) { return d.type === t.key; });
      var active = all.filter(function (d) { return d.status !== 'Replaced' && d.status !== 'Removed'; });
      var old = all.filter(function (d) { return d.status === 'Replaced'; });
      var required = t.required || (t.maleRequired && c.gender === 'Male') || (t.idDoc && c.docsLater === 'yes');
      if (!active.length && !required && !old.length) return;
      shown++;
      if (!active.length) {
        html += '<div class="doc-row">' + docIcon('') + '<div><div class="title">' + esc(t.name) + ' ' + (required ? chip('Missing', 'amber') : chip('Not uploaded', 'gray')) + '</div><div class="sub">' + esc(t.hint || '') + '</div>' + historyHtml(old) + '</div>' +
          '<div class="acts">' + (c.whatsapp && required ? '<button class="btn soft sm" data-ask="' + t.key + '">Ask client</button>' : '') + '</div></div>';
      }
      active.forEach(function (d) {
        html += '<div class="doc-row">' + docIcon(d.mime) + '<div><div class="title">' + esc(t.name) + ' ' + chip(d.status, DOC_COLOR[d.status]) + (required ? '' : ' <span class="tiny muted">optional</span>') + '</div>' +
          '<div class="sub">' + esc(d.fileName) + ' · ' + VI.fmtSize(d.size) + ' · uploaded ' + VI.fmtDate(d.uploaded, true) + (d.uploadedBy === 'client' ? ' by client' : '') +
          (d.reviewedAt ? ' · reviewed ' + VI.fmtDate(d.reviewedAt) + (d.reviewedBy ? ' by ' + esc(d.reviewedBy) : '') : '') + '</div>' +
          '<label class="sr-only" for="n_' + d.id + '">Note for ' + esc(t.name) + '</label><textarea id="n_' + d.id + '" data-note="' + d.id + '" rows="1" placeholder="Quick note about this document…">' + esc(d.note) + '</textarea>' +
          historyHtml(old) + '</div>' +
          '<div class="acts"><button class="btn ghost sm" data-view="' + esc(d.fileId) + '" data-name="' + esc(d.fileName) + '">Preview</button>' +
          '<button class="btn ghost sm" data-dl="' + esc(d.fileId) + '" data-name="' + esc(d.fileName) + '">Download</button>' +
          (d.status !== 'Approved' ? '<button class="btn soft sm" data-approve="' + d.id + '">Approve</button>' : '<button class="btn ghost sm" data-pending="' + d.id + '">Undo approval</button>') +
          (d.status !== 'Re-upload requested' ? '<button class="btn danger sm" data-reup="' + d.id + '" data-tname="' + esc(t.name) + '">Request re-upload</button>' : '') + '</div></div>';
      });
    });
    html += (shown ? '' : '<div class="empty">No documents yet.</div>') + '</div>';
    body.innerHTML = (c.docsLater === 'yes' ? '<div class="callout info" style="margin-bottom:12px">This client chose to upload their documents later from their account.</div>' : '') +
      '<div class="row" style="margin-bottom:12px"><span class="muted small">' + b.docs.filter(function (d) { return d.type !== 'payment' && d.status !== 'Replaced' && d.status !== 'Removed'; }).length + ' files · notes save automatically</span><span class="spacer"></span>' +
      (b.missing.length ? '<button class="btn soft sm" id="askMissing">Send upload link for missing documents</button>' : '') + '</div>' + html;
    var ask = document.getElementById('askMissing');
    if (ask) ask.onclick = function () { askFor(b.missing); };
    body.querySelectorAll('[data-ask]').forEach(function (x) { x.onclick = function () { askFor([x.getAttribute('data-ask')]); }; });
    body.querySelectorAll('[data-view]').forEach(function (x) { x.onclick = function () { previewFile(x.getAttribute('data-view'), x.getAttribute('data-name')); }; });
    body.querySelectorAll('[data-dl]').forEach(function (x) { x.onclick = function () { downloadFile(x.getAttribute('data-dl'), x.getAttribute('data-name'), x); }; });
    body.querySelectorAll('[data-approve]').forEach(function (x) { x.onclick = function () { docUpdate(x.getAttribute('data-approve'), { status: 'Approved' }, 'Approved.'); }; });
    body.querySelectorAll('[data-pending]').forEach(function (x) { x.onclick = function () { docUpdate(x.getAttribute('data-pending'), { status: 'Pending' }, 'Back to pending.'); }; });
    body.querySelectorAll('[data-reup]').forEach(function (x) { x.onclick = function () { reupload(x.getAttribute('data-reup'), x.getAttribute('data-tname')); }; });
    body.querySelectorAll('[data-note]').forEach(function (ta) {
      var orig = ta.value;
      ta.addEventListener('blur', async function () {
        if (ta.value === orig) return;
        try { S.bundle = await call('adminDoc', { docId: ta.getAttribute('data-note'), note: ta.value }); orig = ta.value; VI.toast('Note saved.', 'ok'); }
        catch (err) { VI.toast(err.message, 'error'); }
      });
    });
  }

  function historyHtml(old) {
    if (!old.length) return '';
    return '<details class="history"><summary>' + old.length + ' earlier version' + (old.length > 1 ? 's' : '') + '</summary>' + old.map(function (d) {
      return '<div>' + esc(d.fileName) + ' · ' + VI.fmtDate(d.uploaded) + ' · <button class="link-btn tiny" data-view="' + esc(d.fileId) + '" data-name="' + esc(d.fileName) + '">preview</button></div>';
    }).join('') + '</details>';
  }

  function askFor(keys) {
    var c = S.bundle.client;
    var names = S.config.docTypes.filter(function (t) { return keys.indexOf(t.key) >= 0; }).map(function (t) { return '• ' + t.name; }).join('\n');
    uploadLinkModal('Hello ' + (c.fullName || '').split(' ')[0] + ', to continue your Via Italia application ' + c.id + ' we still need:\n' + names + '\n\nPlease upload them here:');
  }

  async function docUpdate(docId, patch, msg) {
    try { S.bundle = await call('adminDoc', Object.assign({ docId: docId }, patch)); S.list = null; VI.toast(msg, 'ok'); renderClient('documents'); }
    catch (err) { VI.toast(err.message, 'error'); }
  }

  function reupload(docId, tname) {
    var body = document.createElement('div');
    body.innerHTML = '<div class="field"><label for="why">What should the client fix?</label><textarea id="why" rows="3" placeholder="For example: the page is cut off, please scan all pages in one PDF."></textarea><span class="hint">The client gets this note by email and sees it in their account.</span></div>';
    var foot = document.createElement('div');
    foot.className = 'row-end';
    foot.innerHTML = '<button class="btn ghost" data-x>Cancel</button><button class="btn danger" data-s>Request re-upload</button>';
    var d = VI.modal({ title: 'Request a new ' + tname, body: body, footer: foot });
    body.querySelector('#why').focus();
    foot.querySelector('[data-x]').onclick = function () { d.close(); };
    foot.querySelector('[data-s]').onclick = async function () {
      var why = body.querySelector('#why').value.trim();
      if (!why) return VI.toast('Write a short note for the client.', 'error');
      try {
        S.bundle = await call('adminDoc', { docId: docId, status: 'Re-upload requested', note: why });
        S.list = null;
        d.close();
        renderClient('documents');
      } catch (err) { VI.toast(err.message, 'error'); }
    };
  }

  async function fetchFile(fileId) {
    var f = await call('adminFile', { fileId: fileId });
    var bin = atob(f.data);
    var arr = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
    return { blob: new Blob([arr], { type: f.mime }), name: f.name, mime: f.mime, driveUrl: f.driveUrl };
  }

  async function previewFile(fileId, name) {
    var body = document.createElement('div');
    body.innerHTML = '<div class="skeleton" style="height:60vh"></div>';
    var foot = document.createElement('div');
    foot.className = 'row-end';
    var d = VI.modal({ title: name, body: body, footer: foot, wide: true, onClose: function () { if (url) URL.revokeObjectURL(url); } });
    var url = null;
    try {
      var f = await fetchFile(fileId);
      url = URL.createObjectURL(f.blob);
      body.innerHTML = f.mime === 'application/pdf' ? '<iframe class="preview-frame" title="' + esc(name) + '" src="' + url + '"></iframe>' : '<img class="preview-img" alt="' + esc(name) + '" src="' + url + '">';
      foot.innerHTML = (VI.DEMO ? '' : '<a class="btn ghost" target="_blank" rel="noopener" href="' + esc(f.driveUrl) + '">Open in Google Drive</a>') + '<a class="btn primary" download="' + esc(name) + '" href="' + url + '">Download</a>';
    } catch (err) {
      body.innerHTML = '<div class="callout warn">' + esc(err.message) + '</div>';
    }
  }

  async function downloadFile(fileId, name, btn) {
    btn.disabled = true;
    try {
      var f = await fetchFile(fileId);
      var url = URL.createObjectURL(f.blob);
      var a = document.createElement('a');
      a.href = url; a.download = name;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
    } catch (err) { VI.toast(err.message, 'error'); }
    btn.disabled = false;
  }

  /* Payments */
  function tabPayments(body) {
    var b = S.bundle, c = b.client;
    var bal = c.totalEgp - c.paidEgp;
    var pct = c.totalEgp ? Math.min(100, c.paidEgp / c.totalEgp * 100) : 0;
    var proofs = b.docs.filter(function (d) { return d.type === 'payment' && d.status !== 'Replaced' && d.status !== 'Removed'; });
    var PROOF = { 'Pending': ['To confirm', 'blue'], 'Approved': ['Confirmed', 'green'], 'Re-upload requested': ['Not received', 'red'] };
    body.innerHTML = '<div class="ledger-tiles">' +
      '<div class="card"><div class="s">Total fee</div><div class="v num">' + VI.fmtEGP(c.totalEgp) + '</div><div class="s">' + esc(svcNames(c.services)) + ' · <button class="link-btn tiny" id="editFee">change</button></div></div>' +
      '<div class="card"><div class="s">Paid (confirmed)</div><div class="v num" style="color:var(--green)">' + VI.fmtEGP(c.paidEgp) + '</div><div class="s">' + b.payments.length + ' payment' + (b.payments.length === 1 ? '' : 's') + '</div></div>' +
      '<div class="card"><div class="s">Remaining balance</div><div class="v num" style="color:' + (bal > 1 ? 'var(--red)' : 'var(--green)') + '">' + VI.fmtEGP(Math.max(0, bal)) + '</div><div class="s">' +
      (bal > 1 ? 'Still to pay' : bal < -1 ? 'Overpaid by ' + VI.fmtEGP(-bal) : 'Settled') + '</div></div></div>' +
      '<div class="bar" aria-label="Paid ' + Math.round(pct) + '%"><i style="width:' + pct + '%"></i></div>' +
      (c.payMethod === 'euro' && bal > 1 ? '<div class="callout warn" style="margin-bottom:16px"><b>This client chose to pay in euros (' + VI.fmtEUR(c.totalEur) + ').</b> Contact them with the euro payment details, then record the payment below with “Add payment” (currency EUR).' + (c.whatsapp ? ' <a class="btn wa sm" target="_blank" rel="noopener" href="' + esc(VI.waLink(c.whatsapp, 'Hello ' + (c.fullName || '').split(' ')[0] + ', this is Via Italia. You chose to pay in euros for your application ' + c.id + '. Here are the payment details: ')) + '">Message on WhatsApp</a>' : '') + '</div>' : '') +
      '<div class="card" style="margin-bottom:16px"><div class="card-head"><h3>InstaPay screenshots from the client</h3></div>' +
      (proofs.length ? proofs.map(function (d) {
        var st = PROOF[d.status] || [d.status, 'gray'];
        return '<div class="doc-row">' + docIcon(d.mime) + '<div><div class="title">' + (d.amount ? '<b class="num">' + VI.fmtEGP(d.amount) + '</b> ' : '') + chip(st[0], st[1]) + '</div>' +
          '<div class="sub">' + esc(d.fileName) + ' · uploaded ' + VI.fmtDate(d.uploaded, true) + (d.reviewedBy && d.status !== 'Pending' ? ' · ' + esc(d.reviewedBy) : '') + '</div>' +
          (d.note ? '<div class="sub">Note: ' + esc(d.note) + '</div>' : '') + '</div>' +
          '<div class="acts"><button class="btn ghost sm" data-view="' + esc(d.fileId) + '" data-name="' + esc(d.fileName) + '">View</button>' +
          (d.status === 'Pending' ? '<button class="btn primary sm" data-confirm="' + d.id + '">Confirm &amp; record</button><button class="btn danger sm" data-reject="' + d.id + '">Not received</button>' : '') +
          '</div></div>';
      }).join('') : '<div class="empty">No payment screenshots uploaded yet.</div>') + '</div>' +
      '<div class="card"><div class="card-head"><h3>Payments recorded</h3><span class="spacer"></span><button class="btn primary sm" id="addPay">+ Add payment</button></div>' +
      (b.payments.length ? '<div class="table-wrap"><table class="data"><thead><tr><th>Date</th><th>Amount</th><th>Credited</th><th>Method</th><th>Receipt</th><th>Note</th><th></th></tr></thead><tbody>' +
        b.payments.map(function (p) {
          return '<tr style="cursor:default"><td class="nowrap">' + VI.fmtDate(p.date) + '</td>' +
            '<td class="num nowrap"><b>' + (p.currency === 'EUR' ? VI.fmtEUR(p.amount) + '</b><br><span class="muted small">1 EUR = ' + VI.fmtRate(p.rate) + ' EGP</span>' : VI.fmtEGP(p.amount) + '</b>') + '</td>' +
            '<td class="num nowrap">' + VI.fmtEGP(p.egpAmount) + '</td>' +
            '<td>' + esc(p.method) + '</td>' +
            '<td>' + (p.receiptFileId ? '<button class="link-btn small" data-view="' + esc(p.receiptFileId) + '" data-name="' + esc(p.receiptName) + '">' + (p.proofDocId ? 'Screenshot' : 'View') + '</button>' : '<button class="link-btn small" data-rc="' + p.id + '">Upload</button>') + '</td>' +
            '<td class="small" style="max-width:220px">' + esc(p.note) + '</td>' +
            '<td class="nowrap"><button class="icon-btn" title="Edit" aria-label="Edit payment" data-ep="' + p.id + '">✎</button><button class="icon-btn" title="Delete" aria-label="Delete payment" data-dp="' + p.id + '">🗑</button></td></tr>';
        }).join('') + '</tbody></table></div>' : '<div class="empty">No payments recorded yet.</div>') +
      '</div><p class="tiny muted" style="margin-top:10px">Confirming a screenshot records it as an InstaPay payment. Payments in EUR are credited in EGP at the rate you enter.</p>' +
      refundCard(b);
    bindRefund(b);
    document.getElementById('addPay').onclick = function () { paymentModal(null); };
    document.getElementById('editFee').onclick = editServices;
    body.querySelectorAll('[data-ep]').forEach(function (x) { x.onclick = function () { paymentModal(b.payments.filter(function (p) { return p.id === x.getAttribute('data-ep'); })[0]); }; });
    body.querySelectorAll('[data-dp]').forEach(function (x) {
      x.onclick = async function () {
        var p = b.payments.filter(function (y) { return y.id === x.getAttribute('data-dp'); })[0];
        if (!confirm(p && p.proofDocId ? 'Delete this payment? The client\'s screenshot stays and goes back to "To confirm".' : 'Delete this payment and its receipt? This cannot be undone.')) return;
        try { S.bundle = await call('adminDeletePayment', { paymentId: x.getAttribute('data-dp') }); S.list = null; VI.toast('Payment deleted.', 'ok'); renderClient('payments'); }
        catch (err) { VI.toast(err.message, 'error'); }
      };
    });
    body.querySelectorAll('[data-confirm]').forEach(function (x) {
      x.onclick = function () {
        var d = proofs.filter(function (y) { return y.id === x.getAttribute('data-confirm'); })[0];
        paymentModal({ date: String(d.uploaded || '').slice(0, 10) || VI.today(), currency: 'EGP', amount: d.amount || '', method: 'InstaPay', note: 'InstaPay (client screenshot)', proofDocId: d.id });
      };
    });
    body.querySelectorAll('[data-reject]').forEach(function (x) {
      x.onclick = async function () {
        var why = prompt('Why was this payment not received? The client sees this note.', 'We could not find this payment. Please check and upload the correct screenshot.');
        if (why == null) return;
        try { S.bundle = await call('adminDoc', { docId: x.getAttribute('data-reject'), status: 'Re-upload requested', note: why }); S.list = null; renderClient('payments'); }
        catch (err) { VI.toast(err.message, 'error'); }
      };
    });
    body.querySelectorAll('[data-view]').forEach(function (x) { x.onclick = function () { previewFile(x.getAttribute('data-view'), x.getAttribute('data-name')); }; });
    body.querySelectorAll('[data-rc]').forEach(function (x) { x.onclick = function () { receiptPicker(x.getAttribute('data-rc')); }; });
  }

  /* Refund calculator – figures from the Payment & Refund Policy (sections 1.2, 6 and 9). */
  var REFUND = {
    university: { fee: [100, 6400], base: [400, 25600] },
    scholarship: { fee: [100, 6400], base: [400, 25600] },
    visa: { fee: [250, 16000], base: [250, 16000] },
    package: { fee: [300, 18000], base: [1000, 59000] }
  };
  var SCENARIOS = [
    { k: 'cancel14', label: 'Client cancels within 14 days of payment', pct: 1, all: true, sec: '9.1' },
    { k: 'cancel30', label: 'Client cancels from day 15 to day 30', pct: 0.25, all: true, sec: '9.2' },
    { k: 'cancelLate', label: 'Client cancels after 30 days', pct: 0, all: true, sec: '9.3' },
    { k: 'noAcceptance', label: 'No university acceptance letter obtained', pct: 1, svc: 'university', sec: '6.1' },
    { k: 'noScholarship', label: 'Guaranteed scholarship not obtained', pct: 1, svc: 'scholarship', sec: '6.2' },
    { k: 'visaRejected', label: 'Visa rejected, all instructions followed (same-day notice)', pct: 0.5, svc: 'visa', sec: '6.3' },
    { k: 'visaFault', label: 'Visa rejected because instructions were not followed', pct: 0, svc: 'visa', sec: '7.1' }
  ];
  function refundParts(c, sc) {
    var pkg = c.package === 'complete' || c.services.length === S.config.services.length;
    var keys = pkg ? ['package'] : c.services.filter(function (k) { return sc.all || k === sc.svc; });
    var sum = function (what, i) { return keys.reduce(function (s, k) { return s + REFUND[k][what][i]; }, 0); };
    return { base: [sum('base', 0), sum('base', 1)], fee: [sum('fee', 0), sum('fee', 1)] };
  }
  function refundCard(b) {
    var c = b.client;
    var list = SCENARIOS.filter(function (sc) { return sc.all || c.services.indexOf(sc.svc) >= 0; });
    var first = b.payments.map(function (p) { return p.date; }).sort()[0];
    var days = first ? Math.floor((Date.now() - new Date(first + 'T12:00:00').getTime()) / 86400000) : null;
    var guess = days == null ? 'cancel14' : days <= 14 ? 'cancel14' : days <= 30 ? 'cancel30' : 'cancelLate';
    return '<div class="card" style="margin-top:16px"><div class="card-head"><h3>Refund calculator</h3></div><div class="card-pad stack">' +
      '<div class="field"><label for="rfSc">Situation</label><select id="rfSc">' + list.map(function (sc) { return '<option value="' + sc.k + '"' + (sc.k === guess ? ' selected' : '') + '>' + esc(sc.label) + ' (policy ' + sc.sec + ')</option>'; }).join('') + '</select>' +
      '<span class="hint">' + (first ? 'First payment on ' + VI.fmtDate(first) + ' – ' + days + ' day' + (days === 1 ? '' : 's') + ' ago.' : 'No payment recorded yet.') + '</span></div>' +
      '<div id="rfOut"></div></div></div>';
  }
  function bindRefund(b) {
    var sel = document.getElementById('rfSc');
    if (!sel) return;
    var c = b.client;
    var eur = b.payments.filter(function (p) { return p.currency === 'EUR'; }).length;
    var egp = b.payments.length - eur;
    function upd() {
      var sc = SCENARIOS.filter(function (x) { return x.k === sel.value; })[0];
      var r = refundParts(c, sc);
      var amt = [r.base[0] * sc.pct, r.base[1] * sc.pct];
      var paidFull = c.paymentStatus === 'Paid in Full';
      var cur = eur && !egp ? 'EUR' : egp && !eur ? 'EGP' : b.payments.length ? 'mixed' : '';
      // Never more than the client actually paid.
      var paidEur = b.payments.filter(function (p) { return p.currency === 'EUR'; }).reduce(function (s, p) { return s + Number(p.amount || 0); }, 0);
      var capped = cur === 'EUR' ? amt[0] > paidEur : amt[1] > c.paidEgp;
      if (capped) {
        var ratio = cur === 'EUR' ? (amt[0] ? paidEur / amt[0] : 0) : (amt[1] ? c.paidEgp / amt[1] : 0);
        amt = [Math.round(amt[0] * ratio * 100) / 100, Math.round(amt[1] * ratio)];
      }
      var main = cur === 'EUR' ? VI.fmtEUR(amt[0], amt[0] % 1 ? 2 : 0) : VI.fmtEGP(amt[1]);
      var other = cur === 'EUR' ? VI.fmtEGP(amt[1]) : VI.fmtEUR(amt[0], amt[0] % 1 ? 2 : 0);
      document.getElementById('rfOut').innerHTML =
        '<div class="ledger-tiles" style="margin:0">' +
        '<div class="card"><div class="s">Refund (' + Math.round(sc.pct * 100) + '% of the refundable base)</div><div class="v num" style="color:var(--green)">' + main + '</div><div class="s num">= ' + other + '</div></div>' +
        '<div class="card"><div class="s">Refundable base</div><div class="v num">' + (cur === 'EUR' ? VI.fmtEUR(r.base[0]) : VI.fmtEGP(r.base[1])) + '</div><div class="s">' + esc(svcNames(c.services)) + '</div></div>' +
        '<div class="card"><div class="s">Management fee kept</div><div class="v num">' + (cur === 'EUR' ? VI.fmtEUR(r.fee[0]) : VI.fmtEGP(r.fee[1])) + '</div><div class="s">Never refunded (1.5)</div></div></div>' +
        (capped && sc.pct ? '<div class="callout info" style="margin-top:12px">Limited to what the client has paid so far (' + (cur === 'EUR' ? VI.fmtEUR(paidEur) : VI.fmtEGP(c.paidEgp)) + ').</div>' : '') +
        (sc.k === 'cancel14' && !paidFull ? '<div class="callout warn" style="margin-top:12px">Section 9.1 applies only when the total fee was paid in full. This client has paid ' + VI.fmtEGP(c.paidEgp) + ' of ' + VI.fmtEGP(c.totalEgp) + '.</div>' : '') +
        (sc.k === 'visaRejected' ? '<div class="callout info" style="margin-top:12px">Needed (6.4, 8.1): the official rejection notice, proof that all instructions were followed, and notice on the same day.</div>' : '') +
        '<p class="tiny muted" style="margin:10px 0 0">Refunds are paid in the currency the client paid' + (cur === 'mixed' ? ' (this client paid in both EGP and EUR – split accordingly)' : cur ? ' (' + cur + ')' : '') + ', using these fixed amounts with no exchange rate. Bank or transfer fees for sending the refund are deducted (8.3). Paid within 60 business days (8.2).</p>';
    }
    sel.onchange = upd;
    upd();
  }

  function receiptPicker(paymentId) {
    var inp = document.createElement('input');
    inp.type = 'file';
    inp.accept = '.pdf,.jpg,.jpeg,.png';
    inp.onchange = function () { if (inp.files[0]) uploadReceipt(paymentId, inp.files[0]); };
    inp.click();
  }

  async function uploadReceipt(paymentId, file, onProgress) {
    try {
      var bundle = await VI.uploadFile('adminReceipt', file, { paymentId: paymentId, session: S.auth.session }, S.config.limits, onProgress);
      S.bundle = bundle;
      VI.toast('Receipt uploaded.', 'ok');
      renderClient('payments');
    } catch (err) {
      if (err.code === 'AUTH') signOut(true); else VI.toast(err.message, 'error');
    }
  }

  function paymentModal(p) {
    var c = S.bundle.client;
    var isNew = !p || !p.id;
    p = p || (c.payMethod === 'euro' ? { date: VI.today(), currency: 'EUR', amount: '', rate: (Number(c.totalEgp) > 0 && Number(c.totalEur) > 0 ? (Math.round(Number(c.totalEgp) / Number(c.totalEur) * 10000) / 10000) : ''), method: 'Bank Transfer', note: 'Paid in euros' } : { date: VI.today(), currency: 'EGP', amount: '', rate: '', method: 'InstaPay', note: '' });
    var form = document.createElement('form');
    form.className = 'grid-2';
    form.innerHTML =
      '<div class="field"><label for="pd" class="req">Payment date</label><input id="pd" name="date" type="date" value="' + esc(p.date) + '" max="' + VI.today() + '" required></div>' +
      '<div class="field"><label class="req">Currency paid</label><div class="seg"><label><input type="radio" name="currency" value="EGP"' + (p.currency !== 'EUR' ? ' checked' : '') + '><span>EGP</span></label><label><input type="radio" name="currency" value="EUR"' + (p.currency === 'EUR' ? ' checked' : '') + '><span>EUR €</span></label></div></div>' +
      '<div class="field"><label for="pa" class="req">Amount</label><div class="input-prefix"><span id="cur">' + (p.currency === 'EUR' ? 'EUR' : 'EGP') + '</span><input id="pa" name="amount" type="number" min="0" step="0.01" value="' + esc(p.amount) + '" required></div></div>' +
      '<div class="field"><label for="pm" class="req">Method</label><select id="pm" name="method">' + S.meta.methods.map(function (m) { return '<option' + (m === p.method ? ' selected' : '') + '>' + m + '</option>'; }).join('') + '</select></div>' +
      '<div class="field eur-only span-all"><label for="pr" class="req">EGP for 1 EUR (used to credit this payment)</label><input id="pr" name="rate" type="number" min="1" step="0.0001" value="' + esc(p.rate || '') + '"></div>' +
      '<div class="span-all callout ok num" id="credit"></div>' +
      '<div class="field span-all"><label for="pn">Note</label><input id="pn" name="note" type="text" maxlength="500" value="' + esc(p.note) + '" placeholder="For example: Installment 1"></div>' +
      (isNew && !p.proofDocId ? '<div class="field span-all"><label for="prc">Receipt (optional)</label><input id="prc" type="file" accept=".pdf,.jpg,.jpeg,.png"><span class="hint">PDF, JPG or PNG. You can also add it later.</span></div>' : '') +
      (p.proofDocId ? '<div class="span-all small muted">The client\'s screenshot is attached as the receipt and marked as confirmed.</div>' : '');
    var foot = document.createElement('div');
    foot.className = 'row-end';
    foot.innerHTML = '<button class="btn ghost" data-x>Cancel</button><button class="btn primary" data-s>' + (isNew ? (p.proofDocId ? 'Confirm payment' : 'Add payment') : 'Save changes') + '</button>';
    var d = VI.modal({ title: (isNew ? (p.proofDocId ? 'Confirm InstaPay payment' : 'Add payment') : 'Edit payment') + ' – ' + c.fullName, body: form, footer: foot, wide: false });
    function upd() {
      var cur = form.querySelector('input[name=currency]:checked').value;
      form.querySelector('#cur').textContent = cur;
      form.querySelectorAll('.eur-only').forEach(function (el) { el.classList.toggle('hidden', cur !== 'EUR'); });
      var amt = Number(form.amount.value) || 0;
      var egp = cur === 'EGP' ? amt : amt * (Number(form.rate.value) || 0);
      var left = c.totalEgp - c.paidEgp + (p.id ? p.egpAmount : 0) - egp;
      form.querySelector('#credit').innerHTML = 'Credited: <b>' + VI.fmtEGP(egp) + '</b> · Balance after this payment: <b>' + VI.fmtEGP(Math.max(0, left)) + '</b>' + (left < -1 ? ' (overpaid by ' + VI.fmtEGP(-left) + ')' : '');
    }
    form.addEventListener('input', upd);
    form.addEventListener('change', upd);
    upd();
    form.onsubmit = function (e) { e.preventDefault(); };
    foot.querySelector('[data-x]').onclick = function () { d.close(); };
    foot.querySelector('[data-s]').onclick = async function (e) {
      var btn = e.target;
      btn.disabled = true;
      var cur = form.querySelector('input[name=currency]:checked').value;
      var payload = { id: p.id, date: form.date.value, currency: cur, amount: form.amount.value, rate: cur === 'EUR' ? form.rate.value : '', method: form.method.value, note: form.note.value, proofDocId: p.proofDocId || '' };
      try {
        var res = await call('adminPayment', { clientId: c.id, payment: payload });
        S.bundle = res;
        S.list = null;
        var file = form.querySelector('#prc') && form.querySelector('#prc').files[0];
        d.close();
        VI.toast(p.proofDocId ? 'Payment confirmed.' : 'Payment saved.', 'ok');
        renderClient('payments');
        if (file) await uploadReceipt(res.savedPaymentId, file);
      } catch (err) { VI.toast(err.message, 'error'); btn.disabled = false; }
    };
  }

  /* Notes */
  function noteHtml(n) {
    return '<div class="note-item"><div class="by"><b>' + esc(n.author) + '</b><span>' + VI.fmtDate(n.created, true) + '</span><span class="spacer"></span><button class="icon-btn" data-dn="' + n.id + '" aria-label="Delete note" title="Delete">✕</button></div><p>' + esc(n.text) + '</p></div>';
  }
  function tabNotes(body) {
    var b = S.bundle;
    body.innerHTML = '<div class="card" style="max-width:860px"><div class="card-pad"><label for="nt">Internal note (only staff can see notes)</label><textarea id="nt" rows="3" style="margin-top:6px" placeholder="Calls, promises, deadlines, anything the team should know…"></textarea><div class="row-end" style="margin-top:10px"><button class="btn primary" id="addNote">Add note</button></div></div>' +
      (b.notes.map(noteHtml).join('') || '<div class="empty">No notes yet.</div>') + '</div>';
    document.getElementById('addNote').onclick = async function () {
      var t = document.getElementById('nt').value.trim();
      if (!t) return;
      try { S.bundle = await call('adminNote', { clientId: b.client.id, text: t }); renderClient('notes'); }
      catch (err) { VI.toast(err.message, 'error'); }
    };
    bindNoteDelete(body);
  }
  function bindNoteDelete(body) {
    body.querySelectorAll('[data-dn]').forEach(function (x) {
      x.onclick = async function () {
        if (!confirm('Delete this note?')) return;
        try { S.bundle = await call('adminDeleteNote', { noteId: x.getAttribute('data-dn') }); renderClient('notes'); }
        catch (err) { VI.toast(err.message, 'error'); }
      };
    });
  }

  /* ───────── Settings ───────── */
  async function showSettings() {
    setTitle('Settings', 'settings');
    var view = document.getElementById('view');
    var cfg = S.config = await VI.api('config');
    view.innerHTML = '<div class="settings-grid">' +
      '<form class="card" id="priceForm"><div class="card-head"><h3>Prices</h3></div><div class="card-pad stack">' +
      '<p class="small muted" style="margin:0">Clients pay the EGP amount. The EUR amount is shown next to it.</p>' +
      '<div class="table-wrap"><table class="data"><thead><tr><th>Service</th><th>EUR</th><th>EGP (what the client pays)</th></tr></thead><tbody>' +
      S.config.services.concat([{ key: 'package', name: 'Complete Package (all three)' }]).map(function (s) {
        var base = 'price' + s.key.charAt(0).toUpperCase() + s.key.slice(1);
        return '<tr style="cursor:default"><td>' + esc(s.name) + '</td><td><input aria-label="' + esc(s.name) + ' in EUR" name="' + base + '" type="number" min="1" step="1" value="' + cfg.prices[s.key] + '" style="max-width:120px"></td>' +
          '<td><input aria-label="' + esc(s.name) + ' in EGP" name="' + base + 'Egp" type="number" min="1" step="1" value="' + cfg.pricesEgp[s.key] + '" style="max-width:160px"></td></tr>';
      }).join('') +
      '<tr style="cursor:default"><td>Consultation (per person)</td><td><input aria-label="Consultation in EUR" name="priceMeeting" type="number" min="1" step="1" value="' + cfg.meeting.eur + '" style="max-width:120px"></td><td><input aria-label="Consultation in EGP" name="priceMeetingEgp" type="number" min="1" step="1" value="' + cfg.meeting.egp + '" style="max-width:160px"></td></tr>' +
      '</tbody></table></div>' +
      '<p class="tiny muted">Two services cost the sum of both. Price changes apply to new applications; existing clients keep their agreed total fee.</p><div class="row-end"><button class="btn primary">Save prices</button></div></div></form>' +
      '<form class="card" id="payForm"><div class="card-head"><h3>InstaPay</h3></div><div class="card-pad stack">' +
      '<div class="field"><label for="ip">InstaPay payment link</label><input id="ip" name="instapayUrl" type="url" value="' + esc(cfg.instapayUrl || '') + '" placeholder="https://ipn.eg/…"><span class="hint">Clients open this link at the Payment step of the form.</span></div>' +
      (cfg.instapayUrl ? '<div><a class="small" href="' + esc(cfg.instapayUrl) + '" target="_blank" rel="noopener">Test the link ↗</a></div>' : '') +
      '<div class="row-end"><button class="btn primary">Save InstaPay link</button></div></div></form>' +
      '<form class="card" id="policyForm"><div class="card-head"><h3>Payment &amp; Refund Policy</h3></div><div class="card-pad stack">' +
      (/^DRAFT/.test(cfg.policyText) ? '<div class="callout warn">This is placeholder text. Replace it with your own policy (and have it checked) before going live.</div>' : '') +
      '<textarea name="policyText" rows="14">' + esc(cfg.policyText) + '</textarea><div class="field"><label for="wn">Via Italia WhatsApp number (shown to clients after they apply)</label><input id="wn" name="whatsappNumber" type="tel" value="' + esc(cfg.whatsappNumber ? '+' + cfg.whatsappNumber : '') + '" placeholder="+20 …"></div>' +
      '<div class="row-end"><button class="btn primary">Save policy &amp; contact</button></div></div></form>' +
      '<form class="card" id="autoForm"><div class="card-head"><h3>Emails &amp; automation</h3></div><div class="card-pad stack">' +
      '<label class="check"><input type="checkbox" name="emailNotifications"' + (cfg.emailNotifications ? ' checked' : '') + '><span><b>Email clients automatically</b><br><span class="small muted">When you record a payment, approve documents (grouped in one email), ask for a re-upload or tick a progress step. Sent from the Via Italia Gmail in the client\'s language.</span></span></label>' +
      '<label class="check"><input type="checkbox" name="autoReminders"' + (cfg.autoReminders ? ' checked' : '') + '><span><b>Weekly reminders</b><br><span class="small muted">Every Monday: clients who haven\'t paid 7 days after applying (not euro payers) and clients still missing documents. At most one email a week per client.</span></span></label>' +
      '<div class="row-end"><button class="btn primary">Save</button></div>' +
      '<div id="autoStatus"><div class="skeleton" style="height:120px"></div></div></div></form>' +
      '<div class="two-col"><form class="card" id="pwForm"><div class="card-head"><h3>Change my password</h3></div><div class="card-pad stack">' +
      '<div class="field"><label for="cp">Current password</label><input id="cp" name="current" type="password" autocomplete="current-password" required></div>' +
      '<div class="field"><label for="np">New password</label><input id="np" name="next" type="password" autocomplete="new-password" minlength="10" required><span class="hint">At least 10 characters.</span></div>' +
      '<div class="row-end"><button class="btn primary">Change password</button></div></div></form>' +
      '<form class="card" id="userForm"><div class="card-head"><h3>Add a staff account</h3></div><div class="card-pad stack">' +
      '<div class="field"><label for="un2">Name</label><input id="un2" name="name" required></div>' +
      '<div class="field"><label for="uu2">Username</label><input id="uu2" name="username" autocapitalize="none" required></div>' +
      '<div class="field"><label for="up2">Temporary password</label><input id="up2" name="password" type="password" autocomplete="new-password" minlength="10" required></div>' +
      '<div class="row-end"><button class="btn primary">Add account</button></div></div></form></div></div>';
    function saver(id, build, msg) {
      document.getElementById(id).onsubmit = async function (e) {
        e.preventDefault();
        var f = e.target, btn = f.querySelector('button.primary');
        btn.disabled = true;
        try {
          var out = await build(f);
          if (out !== false) VI.toast(msg, 'ok');
          if (id === 'pwForm' || id === 'userForm') f.reset();
        } catch (err) { VI.toast(err.message, 'error'); }
        btn.disabled = false;
      };
    }
    saver('payForm', async function (f) {
      S.config = await call('adminSettings', { patch: { instapayUrl: f.instapayUrl.value } });
    }, 'InstaPay link saved.');
    saver('priceForm', async function (f) {
      var patch = {};
      Array.prototype.forEach.call(f.querySelectorAll('input'), function (i) { patch[i.name] = i.value; });
      S.config = await call('adminSettings', { patch: patch });
    }, 'Prices saved.');
    saver('policyForm', async function (f) {
      S.config = await call('adminSettings', { patch: { policyText: f.policyText.value, whatsappNumber: f.whatsappNumber.value } });
    }, 'Policy saved.');
    saver('autoForm', async function (f) {
      S.config = await call('adminSettings', { patch: { emailNotifications: f.emailNotifications.checked, autoReminders: f.autoReminders.checked } });
    }, 'Saved.');
    loadAutomation();
    saver('pwForm', async function (f) { await call('adminPassword', { current: f.current.value, next: f.next.value }); }, 'Password changed.');
    saver('userForm', async function (f) { await call('adminAddUser', { name: f.name.value, username: f.username.value, password: f.password.value }); }, 'Staff account added.');
  }

  async function loadAutomation() {
    var box = document.getElementById('autoStatus');
    if (!box) return;
    try {
      var a = await call('adminAutomation', {});
      var on = a.jobs.every(function (j) { return j.active; });
      var JOB = { sendQueuedEmails: 'Grouped approval emails (every 10 min)', sendReminders: 'Reminders (Mondays)', weeklyBackup: 'Database backup (Sundays)' };
      box.innerHTML = (on ? '' : '<div class="callout warn" style="margin-bottom:10px">The automatic jobs are not switched on yet. Open the Apps Script editor, choose <b>installTriggers</b> and press Run once.</div>') +
        '<dl class="kv">' + a.jobs.map(function (j) { return '<dt>' + esc(JOB[j.name] || j.name) + '</dt><dd>' + chip(j.active ? 'On' : 'Off', j.active ? 'green' : 'gray') + '</dd>'; }).join('') +
        '<dt>Last backup</dt><dd>' + (a.lastBackup ? VI.fmtDate(a.lastBackup, true) + (a.backupFolderUrl && !VI.DEMO ? ' · <a href="' + esc(a.backupFolderUrl) + '" target="_blank" rel="noopener">open folder ↗</a>' : '') : 'none yet') + '</dd>' +
        '<dt>Last reminders</dt><dd>' + (a.lastReminders ? VI.fmtDate(a.lastReminders, true) + ' · ' + a.lastRemindersSent + ' sent' : 'none yet') + '</dd>' +
        '<dt>Would get a reminder now</dt><dd>' + (a.reminderPreview.length ? a.reminderPreview.map(function (r) { return '<a href="#client/' + esc(r.id) + '">' + esc(r.id) + '</a>'; }).join(', ') : 'nobody') + '</dd>' +
        (a.emailQuota != null ? '<dt>Emails left today</dt><dd>' + a.emailQuota + '</dd>' : '') + '</dl>' +
        '<div class="row" style="margin-top:10px"><button type="button" class="btn ghost sm" id="runBackup">Back up now</button><button type="button" class="btn ghost sm" id="runRem">Send reminders now</button></div>';
      document.getElementById('runBackup').onclick = function (e) { runTask('backup', e.target, 'Backup saved.'); };
      document.getElementById('runRem').onclick = function (e) {
        if (!confirm('Email a reminder now to ' + a.reminderPreview.length + ' client(s)? Clients reminded in the last 7 days are skipped.')) return;
        runTask('reminders', e.target, 'Reminders sent.');
      };
    } catch (err) { box.innerHTML = '<div class="callout warn">' + esc(err.message) + '</div>'; }
  }
  async function runTask(task, btn, msg) {
    btn.disabled = true;
    try {
      var r = await call('adminRunTask', { task: task });
      VI.toast(msg + (typeof r.done === 'number' ? ' (' + r.done + ')' : ''), 'ok');
      loadAutomation();
    } catch (err) { VI.toast(err.message, 'error'); btn.disabled = false; }
  }

  /* ───────── Consultations ───────── */
  var MEET_CHIP = { Pending: ['Payment to check', 'blue'], Approved: ['Confirmed', 'green'], Rejected: ['Refused', 'red'], Cancelled: ['Cancelled', 'gray'] };

  function paintMeetCount(data) {
    var n = data.meetings.filter(function (m) { return m.status === 'Pending'; }).length;
    var el = document.getElementById('navMeet');
    if (el) { el.textContent = n; el.classList.toggle('hidden', !n); }
    return data;
  }

  function meetWhen(iso) {
    var f = function (zone, o) { return new Intl.DateTimeFormat('en-GB', Object.assign({ timeZone: zone }, o)).format(new Date(iso)); };
    var t = { hour: '2-digit', minute: '2-digit' };
    return f('Europe/Rome', { weekday: 'long', day: 'numeric', month: 'long' }) + ' · ' + f('Europe/Rome', t) + ' Italy, ' + f('Africa/Cairo', t) + ' Egypt';
  }

  async function showMeetings() {
    setTitle('Consultations', 'meetings');
    var view = document.getElementById('view');
    view.innerHTML = '<div class="card skeleton" style="height:300px"></div>';
    try { renderMeetings(await call('adminMeetings')); }
    catch (err) { view.innerHTML = '<div class="callout warn">' + esc(err.message) + '</div>'; }
  }

  function renderMeetings(data) {
    paintMeetCount(data);
    var view = document.getElementById('view');
    var over = function (m) { return new Date(m.start).getTime() + 3600000 < Date.now(); };
    var open = data.meetings.filter(function (m) { return m.status === 'Pending' || (m.status === 'Approved' && !over(m)); });
    var past = data.meetings.filter(function (m) { return open.indexOf(m) < 0; }).sort(function (a, b) { return a.start < b.start ? 1 : -1; });
    function row(m) {
      var c = MEET_CHIP[m.status] || [m.status, 'gray'];
      return '<div class="meet-row" data-meeting="' + esc(m.id) + '"><div><b>' + esc(m.fullName) + '</b> ' + chip(c[0], c[1]) +
        (m.amount !== m.priceEgp ? ' <span class="chip plain amber">Entered ' + VI.fmtEGP(m.amount) + ', price ' + VI.fmtEGP(m.priceEgp) + '</span>' : ' <span class="small muted num">' + VI.fmtEGP(m.amount) + '</span>') +
        '<p class="small muted">' + esc(m.email) + ' · +' + esc(m.whatsapp) + ' · booked ' + VI.fmtAgo(m.created) + (m.reviewedBy ? ' · ' + esc(c[0].toLowerCase()) + ' by ' + esc(m.reviewedBy) : '') + '</p>' +
        (m.topic ? '<p class="small"><b>Wants to ask:</b> ' + esc(m.topic) + '</p>' : '') + (m.note ? '<p class="small"><b>Your note:</b> ' + esc(m.note) + '</p>' : '') + '</div>' +
        '<div class="meet-actions"><button class="btn ghost sm" data-act="see">View screenshot</button>' +
        (m.status === 'Pending' ? '<button class="btn primary sm" data-act="Approved">Approve</button><button class="btn danger sm" data-act="Rejected">Refuse</button>' : '') +
        (m.status !== 'Pending' ? '<a class="btn ghost sm" target="_blank" rel="noopener" href="' + esc(VI.waLink(m.whatsapp, m.text)) + '">WhatsApp</a>' : '') +
        (m.status === 'Approved' && !over(m) ? '<button class="btn danger sm" data-act="Cancelled">Cancel</button>' : '') + '</div></div>';
    }
    var days = {};
    open.forEach(function (m) { (days[m.day] = days[m.day] || []).push(m); });
    view.innerHTML = (open.length ? '' : '<div class="card empty">No consultations booked yet. New bookings appear here with their payment screenshot.</div>') +
      Object.keys(days).sort().map(function (d) {
        var list = days[d].sort(function (a, b) { return a.status === b.status ? (a.created < b.created ? -1 : 1) : a.status === 'Pending' ? -1 : 1; });
        var meet = list.filter(function (m) { return m.meet; })[0];
        return '<div class="card meet-day"><div class="card-head"><h3>' + esc(meetWhen(list[0].start)) + '</h3><span class="spacer"></span><span class="small muted nowrap">' + list.length + ' of ' + data.max + ' places</span>' +
          (meet && /^https:/.test(meet.meet) ? '<a class="btn soft sm" target="_blank" rel="noopener" href="' + esc(meet.meet) + '">Open Meet ↗</a>' : '') + '</div>' + list.map(row).join('') + '</div>';
      }).join('') +
      (past.length ? '<details class="card" style="margin-top:18px"><summary class="card-pad" style="cursor:pointer;font-weight:600">Past, refused and cancelled (' + past.length + ')</summary>' + past.map(function (m) { return '<div class="small muted" style="padding:12px 20px 0">' + esc(meetWhen(m.start)) + '</div>' + row(m); }).join('') + '</details>' : '');
    view.querySelectorAll('[data-act]').forEach(function (b) {
      b.onclick = function () {
        var id = b.closest('[data-meeting]').getAttribute('data-meeting'), act = b.getAttribute('data-act');
        var m = data.meetings.filter(function (x) { return x.id === id; })[0];
        if (act === 'see') return previewFile(m.fileId, m.fileName);
        if (act === 'Approved') return review(m, act, '', b);
        askMeetingNote(m, act);
      };
    });
  }

  function askMeetingNote(m, act) {
    var body = document.createElement('div');
    body.innerHTML = '<p>' + (act === 'Rejected' ? 'The place becomes free again and ' : 'They are removed from the meeting and ') + esc(m.fullName) + ' gets an email.</p>' +
      '<div class="field"><label for="mnote">Note for the client (optional)</label><textarea id="mnote" rows="3"></textarea></div>';
    var foot = document.createElement('div');
    foot.className = 'row-end';
    foot.innerHTML = '<button class="btn danger">' + (act === 'Rejected' ? 'Refuse booking' : 'Cancel booking') + '</button>';
    var d = VI.modal({ title: act === 'Rejected' ? 'Refuse this payment?' : 'Cancel this booking?', body: body, footer: foot });
    foot.firstChild.onclick = async function (e) { if (await review(m, act, body.querySelector('#mnote').value, e.target)) d.close(); };
  }

  async function review(m, status, note, btn) {
    btn.disabled = true;
    try {
      var r = await call('adminMeetingReview', { meetingId: m.id, status: status, note: note });
      var done = { Approved: 'Approved.', Rejected: 'Booking refused.', Cancelled: 'Booking cancelled.' }[status];
      VI.toast(done + (r.email === 'sent' ? ' Email sent.' : ' The email was not sent: use the WhatsApp button.'), r.email === 'sent' ? 'ok' : 'error');
      renderMeetings(r);
      return true;
    } catch (err) { VI.toast(err.message, 'error'); btn.disabled = false; return false; }
  }

  /* ───────── Reports ───────── */
  async function showReports() {
    setTitle('Reports', 'reports');
    var view = document.getElementById('view');
    view.innerHTML = '<div class="skeleton" style="height:300px"></div>';
    if (!S.config) S.config = await VI.api('config');
    var data;
    try { data = await call('adminReport', {}); }
    catch (err) { view.innerHTML = '<div class="callout warn">' + esc(err.message) + '</div>'; return; }
    var byId = {};
    data.clients.forEach(function (c) { byId[c.id] = c; });
    var month = S.reportMonth || VI.today().slice(0, 7);
    function svcOf(c) {
      if (!c) return [['other', 1]];
      if (c.package === 'complete' || c.services.length === S.config.services.length) return [['package', 1]];
      var total = c.services.reduce(function (s, k) { return s + (S.config.pricesEgp[k] || 0); }, 0) || 1;
      return c.services.map(function (k) { return [k, (S.config.pricesEgp[k] || 0) / total]; });
    }
    var NAMES = { package: 'Complete Package', other: 'Other' };
    S.config.services.forEach(function (s) { NAMES[s.key] = s.name; });
    function stats(m) {
      var apps = data.clients.filter(function (c) { return String(c.submittedAt || '').slice(0, 7) === m; });
      var pays = data.payments.filter(function (p) { return String(p.date || '').slice(0, 7) === m; });
      var income = {};
      pays.forEach(function (p) { svcOf(byId[p.clientId]).forEach(function (x) { income[x[0]] = (income[x[0]] || 0) + p.egpAmount * x[1]; }); });
      var appsBy = {};
      apps.forEach(function (c) { svcOf(c).forEach(function (x) { appsBy[x[0]] = (appsBy[x[0]] || 0) + 1; }); });
      var eur = pays.filter(function (p) { return p.currency === 'EUR'; });
      var insta = pays.filter(function (p) { return p.currency !== 'EUR' && p.method === 'InstaPay'; });
      var otherEgp = pays.filter(function (p) { return p.currency !== 'EUR' && p.method !== 'InstaPay'; });
      var sum = function (l, k) { return l.reduce(function (s, p) { return s + (p[k] || 0); }, 0); };
      return { apps: apps, appsBy: appsBy, pays: pays, income: income, total: sum(pays, 'egpAmount'),
        eur: { n: eur.length, eur: sum(eur, 'amount'), egp: sum(eur, 'egpAmount') }, insta: { n: insta.length, egp: sum(insta, 'egpAmount') }, otherEgp: { n: otherEgp.length, egp: sum(otherEgp, 'egpAmount') },
        euroChosen: apps.filter(function (c) { return c.payMethod === 'euro'; }).length };
    }
    function render() {
      var st = stats(month);
      var keys = S.config.services.map(function (s) { return s.key; }).concat(['package', 'other']);
      var months = [];
      var d = new Date(month + '-01T12:00:00');
      for (var i = 11; i >= 0; i--) { var x = new Date(d.getFullYear(), d.getMonth() - i, 15); months.push(x.getFullYear() + '-' + ('0' + (x.getMonth() + 1)).slice(-2)); }
      var hist = months.map(function (m) { var s2 = stats(m); return { m: m, apps: s2.apps.length, total: s2.total }; });
      var maxT = Math.max.apply(null, hist.map(function (h) { return h.total; }).concat([1]));
      var label = function (m) { return new Date(m + '-15T12:00:00').toLocaleDateString('en-GB', { month: 'short', year: 'numeric' }); };
      view.innerHTML = '<div class="row" style="margin-bottom:16px"><label for="rm" class="small muted">Month</label><input id="rm" type="month" value="' + month + '" style="max-width:200px"><span class="spacer"></span><button class="btn ghost sm" id="rCsv">Download CSV</button></div>' +
        '<div class="kpis">' +
        '<div class="card kpi" style="cursor:default"><div class="v">' + st.apps.length + '</div><div class="l">New applications</div></div>' +
        '<div class="card kpi" style="cursor:default"><div class="v num">' + VI.fmtEGP(st.total) + '</div><div class="l">Income (' + st.pays.length + ' payment' + (st.pays.length === 1 ? '' : 's') + ')</div></div>' +
        '<div class="card kpi" style="cursor:default"><div class="v num">' + VI.fmtEGP(st.insta.egp) + '</div><div class="l">InstaPay · ' + st.insta.n + '</div></div>' +
        '<div class="card kpi" style="cursor:default"><div class="v num">' + VI.fmtEUR(st.eur.eur) + '</div><div class="l">Paid in euros · ' + st.eur.n + '</div></div></div>' +
        '<div class="two-col" style="margin-top:16px"><div class="card"><div class="card-head"><h3>By service</h3></div><div class="table-wrap"><table class="data"><thead><tr><th>Service</th><th>Applications</th><th>Income (EGP)</th></tr></thead><tbody>' +
        keys.filter(function (k) { return st.appsBy[k] || st.income[k]; }).map(function (k) {
          return '<tr style="cursor:default"><td>' + esc(NAMES[k]) + '</td><td class="num">' + (st.appsBy[k] || 0) + '</td><td class="num">' + VI.fmtEGP(st.income[k] || 0) + '</td></tr>';
        }).join('') + '</tbody></table></div>' +
        (st.apps.length || st.pays.length ? '' : '<div class="empty">Nothing in this month.</div>') +
        '<p class="tiny muted" style="margin:10px 14px">Clients with two services are split by list price. Euro payments count at the rate entered when they were recorded.</p></div>' +
        '<div class="card"><div class="card-head"><h3>How clients paid</h3></div><div class="card-pad"><dl class="kv report-pay">' +
        '<dt>InstaPay</dt><dd class="num">' + st.insta.n + ' · ' + VI.fmtEGP(st.insta.egp) + '</dd>' +
        '<dt>Euros</dt><dd class="num">' + st.eur.n + ' · ' + VI.fmtEUR(st.eur.eur) + ' (' + VI.fmtEGP(st.eur.egp) + ')</dd>' +
        '<dt>Other EGP (bank, cash)</dt><dd class="num">' + st.otherEgp.n + ' · ' + VI.fmtEGP(st.otherEgp.egp) + '</dd>' +
        '<dt>New clients who chose euros</dt><dd>' + st.euroChosen + ' of ' + st.apps.length + '</dd></dl></div></div></div>' +
        '<div class="card" style="margin-top:16px"><div class="card-head"><h3>Last 12 months</h3></div><div class="card-pad"><div class="month-bars">' +
        hist.map(function (h) {
          return '<button type="button" class="mb' + (h.m === month ? ' on' : '') + '" data-m="' + h.m + '" title="' + label(h.m) + ': ' + VI.fmtEGP(h.total) + ', ' + h.apps + ' applications"><span class="bar-v" style="height:' + Math.max(2, Math.round(h.total / maxT * 100)) + '%"></span><span class="ml">' + label(h.m).split(' ')[0] + '</span><span class="ma">' + h.apps + '</span></button>';
        }).join('') + '</div><p class="tiny muted" style="margin:8px 0 0">Bar height = income. Number under each month = new applications. Click a month to open it.</p></div></div>';
      document.getElementById('rm').onchange = function (e) { if (e.target.value) { month = S.reportMonth = e.target.value; render(); } };
      view.querySelectorAll('[data-m]').forEach(function (b) { b.onclick = function () { month = S.reportMonth = b.getAttribute('data-m'); render(); }; });
      document.getElementById('rCsv').onclick = function () {
        var rows = [['Date', 'Client', 'Service', 'Currency', 'Amount', 'Credited EGP', 'Method']].concat(st.pays.map(function (p) {
          var c = byId[p.clientId];
          return [p.date, p.clientId, svcOf(c).map(function (x) { return NAMES[x[0]]; }).join(' + '), p.currency, p.amount, Math.round(p.egpAmount), p.method];
        }));
        var csv = rows.map(function (r) { return r.map(function (v) { v = String(v == null ? '' : v); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }).join(','); }).join('\n');
        var a = document.createElement('a');
        a.href = URL.createObjectURL(new Blob(['\ufeff' + csv], { type: 'text/csv' }));
        a.download = 'via-italia-payments-' + month + '.csv';
        document.body.appendChild(a); a.click(); a.remove();
      };
    }
    render();
  }

  /* ───────── Boot ───────── */
  if (S.auth) start(); else showLogin();
})();
