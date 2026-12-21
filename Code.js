/**
 * Via Italia – Client Portal backend (Google Apps Script).
 *
 * Storage:  one Google Sheet (tabs below) + one private Drive folder per client.
 * Transport: the website POSTs JSON as text/plain to the web-app URL and gets JSON back.
 *
 * Paste this file into Code.gs of a NEW Apps Script project, then follow README.md.
 * The same file also runs inside the browser preview (assets/gas-mock.js).
 */

var APP = {
  VERSION: '2.2.0',
  TABS: {
    clients: 'App Clients',
    docs: 'App Documents',
    payments: 'App Payments',
    notes: 'App Notes',
    settings: 'App Settings'
  },
  MIME: ['application/pdf', 'image/jpeg', 'image/png'],
  MAX_FILE_BYTES: 10 * 1024 * 1024,
  CHUNK_BYTES: 1024 * 1024,
  SESSION_SECONDS: 21600,           // 6 h (CacheService maximum)
  LOGIN_FAILS: 5,                   // per 15 minutes per username
  ID_START: 1000
};

var COLS = {
  clients: ['id', 'created', 'updated', 'submittedAt', 'status', 'paymentStatus', 'services', 'package',
    'totalEur', 'paidEur', 'fullName', 'dateOfBirth', 'gender', 'nationality', 'city', 'email', 'whatsapp',
    'phone', 'qualification', 'institution', 'major', 'graduationYear', 'gpa', 'militaryStatus',
    'languageCert', 'languageScore', 'targetLevel', 'targetProgram', 'targetUniversities', 'intake',
    'reason', 'policyAcceptedAt', 'quoteRate', 'quoteEgp', 'duplicateOf', 'source', 'folderId', 'tokenHash',
    'totalEgp', 'paidEgp', 'username', 'passSalt', 'passHash', 'docsLater', 'payMethod',
    'timeline', 'lang', 'lastReminder', 'pendingNotice'],
  docs: ['id', 'clientId', 'type', 'fileName', 'mime', 'size', 'fileId', 'uploaded', 'uploadedBy',
    'status', 'note', 'reviewedAt', 'reviewedBy', 'amount'],
  payments: ['id', 'clientId', 'date', 'amount', 'currency', 'rate', 'feePct', 'eurAmount', 'method',
    'receiptFileId', 'receiptName', 'note', 'created', 'createdBy', 'updated', 'egpAmount', 'proofDocId'],
  notes: ['id', 'clientId', 'created', 'author', 'text'],
  settings: ['key', 'value', 'updated', 'updatedBy']
};

var SERVICES = {
  university: { name: 'University Admission', ar: 'القبول الجامعي' },
  scholarship: { name: 'Scholarship Admission', ar: 'المنح الدراسية' },
  visa: { name: 'Visa Service & Assistance in Italy', ar: 'خدمة التأشيرة والمساعدة في إيطاليا' }
};

var DOC_TYPES = [
  { key: 'id_front', ar: 'بطاقة الرقم القومي – الوجه الأمامي', name: 'National ID – front', required: false, idDoc: true, hint: 'A clear photo or scan of the front of your national ID card.' },
  { key: 'id_back', ar: 'بطاقة الرقم القومي – الوجه الخلفي', name: 'National ID – back', required: false, idDoc: true, hint: 'A clear photo or scan of the back of your national ID card.' },
  { key: 'passport', ar: 'جواز السفر (صفحة الصورة)', name: 'Passport (photo page)', required: true, hint: 'Valid for at least 15 months after your intake date.' },
  { key: 'graduation', ar: 'شهادة التخرج', name: 'Graduation certificate', required: true, hint: 'Or an expected-graduation letter if you have not graduated yet.' },
  { key: 'transcripts', ar: 'كشوف الدرجات مختومة', name: 'Stamped transcripts', required: true, hint: 'All years, stamped by your university. One PDF with every page.' },
  { key: 'english', ar: 'شهادة إجادة الإنجليزية / خطاب لغة الدراسة (MOI)', name: 'English proficiency / MOI letter', required: true, hint: 'IELTS, TOEFL, Duolingo, or a Medium of Instruction letter from your university.' },
  { key: 'cv', ar: 'السيرة الذاتية', name: 'CV', required: true, hint: 'Europass format preferred, in English.' },
  { key: 'photo', ar: 'صورة شخصية', name: 'Personal photo', required: false, hint: 'Passport style, white background.' },
  { key: 'motivation', ar: 'خطاب الدوافع', name: 'Motivation letter', required: false, hint: 'We can help you write it if you do not have one.' },
  { key: 'recommendation', ar: 'خطابات التوصية', name: 'Recommendation letters', required: false, hint: 'From professors or employers, signed.', multiple: true },
  { key: 'military', ar: 'شهادة الموقف من التجنيد', name: 'Military status certificate', required: false, maleRequired: true, hint: 'Required for male applicants.' },
  { key: 'other', ar: 'مستندات أخرى', name: 'Other documents', required: false, hint: 'Anything else you think helps your application.', multiple: true },
  { key: 'payment', ar: 'صورة تحويل إنستاباي', name: 'InstaPay payment screenshot', required: false, payment: true, multiple: true, hint: 'The confirmation screen of your InstaPay transfer.' }
];

var STATUSES = ['Draft', 'Pending Review', 'Documents Missing', 'In Progress', 'Submitted', 'Visa Approved', 'Visa Rejected', 'Withdrawn'];
var DOC_STATUSES = ['Pending', 'Approved', 'Re-upload requested'];
var METHODS = ['InstaPay', 'Bank Transfer', 'Cash'];

// Progress steps the client sees in their account. "service" limits a step to clients who bought it.
var STAGES = [
  { key: 'received', name: 'Application received', ar: 'تم استلام الطلب' },
  { key: 'docsChecked', name: 'Documents checked', ar: 'تمت مراجعة المستندات' },
  { key: 'applied', name: 'Applied to universities', ar: 'تم التقديم للجامعات', service: 'university' },
  { key: 'accepted', name: 'Admission letter received', ar: 'تم استلام خطاب القبول', service: 'university' },
  { key: 'scholarshipApplied', name: 'Scholarship application submitted', ar: 'تم تقديم طلب المنحة', service: 'scholarship' },
  { key: 'scholarshipGranted', name: 'Scholarship granted', ar: 'تم الحصول على المنحة', service: 'scholarship' },
  { key: 'visaAppointment', name: 'Visa appointment booked', ar: 'تم حجز موعد التأشيرة', service: 'visa' },
  { key: 'visaGranted', name: 'Visa granted', ar: 'تم منح التأشيرة', service: 'visa' }
];

var CLIENT_FIELDS = {
  fullName: 120, dateOfBirth: 10, gender: 10, nationality: 60, city: 80, email: 120, whatsapp: 20, phone: 20,
  qualification: 80, institution: 160, major: 160, graduationYear: 4, gpa: 30, militaryStatus: 60,
  languageCert: 60, languageScore: 40, targetLevel: 40, targetProgram: 200, targetUniversities: 400,
  intake: 40, reason: 2000
};
var REQUIRED_FIELDS = ['fullName', 'email', 'whatsapp', 'dateOfBirth', 'gender', 'qualification', 'targetLevel'];

var PRICE_KEYS = {
  university: ['priceUniversity', 'priceUniversityEgp'],
  scholarship: ['priceScholarship', 'priceScholarshipEgp'],
  visa: ['priceVisa', 'priceVisaEgp'],
  package: ['pricePackage', 'pricePackageEgp']
};

var DEFAULT_SETTINGS = {
  priceUniversity: '500',
  priceScholarship: '500',
  priceVisa: '500',
  pricePackage: '1300',
  priceUniversityEgp: '32000',
  priceScholarshipEgp: '32000',
  priceVisaEgp: '32000',
  pricePackageEgp: '77000',
  instapayUrl: 'https://ipn.eg/S/fadytop/instapay/1y6DCZ',
  whatsappNumber: '',
  siteUrl: 'https://viaitalia80-arch.github.io/portal/',
  emailNotifications: 'on',
  autoReminders: 'on',
  policyText: [
    'DRAFT – replace this text with your own policy before going live.',
    '',
    '1. Fees. Each service costs EUR 500, paid as EGP 32,000. The Complete Package costs EUR 1,300, paid as EGP 77,000. These EGP amounts are fixed.',
    '2. How to pay. Pay with InstaPay using the link on our website, then upload a screenshot of the payment confirmation in your application. We contact you once we have confirmed the payment.',
    '3. Receipts. Keep your InstaPay confirmation; we record every payment in your file.',
    '4. Refunds. Fees cover our consulting work and are not linked to the final decision of a university, scholarship body or embassy. Paid fees are non-refundable once work on your file has started, except where Via Italia cannot provide the service.',
    '5. Third-party costs. University application fees, visa fees, translations, legalisations and courier costs are not included unless written otherwise.',
    '6. Your documents. You confirm that every document you upload is genuine. False documents end the service without refund.'
  ].join('\n')
};

var ACTIONS = {
  // public
  config: config_,
  start: start_,
  upload: upload_,
  removeDoc: removeDoc_,
  submit: submit_,
  resume: resume_,
  clientLogin: clientLogin_,
  clientLogout: clientLogout_,
  clientResetRequest: clientResetRequest_,
  clientResetPassword: clientResetPassword_,
  // admin
  adminStatus: adminStatus_,
  adminBootstrap: adminBootstrap_,
  adminLogin: adminLogin_,
  adminLogout: adminLogout_,
  adminList: adminList_,
  adminGet: adminGet_,
  adminUpdate: adminUpdate_,
  adminDoc: adminDoc_,
  adminFile: adminFile_,
  adminNote: adminNote_,
  adminDeleteNote: adminDeleteNote_,
  adminPayment: adminPayment_,
  adminDeletePayment: adminDeletePayment_,
  adminReceipt: adminReceipt_,
  adminSettings: adminSettings_,
  adminNewLink: adminNewLink_,
  adminClientPassword: adminClientPassword_,
  adminPassword: adminPassword_,
  adminAddUser: adminAddUser_,
  adminTimeline: adminTimeline_,
  adminDeleteClient: adminDeleteClient_,
  adminReport: adminReport_,
  adminAutomation: adminAutomation_,
  adminRunTask: adminRunTask_
};

/* ───────────────────────── HTTP ───────────────────────── */

function doGet() {
  return json_({ ok: true, data: { name: 'Via Italia API', version: APP.VERSION } });
}

function doPost(e) {
  var req;
  try {
    req = JSON.parse(e && e.postData && e.postData.contents || '{}');
  } catch (err) {
    return json_({ ok: false, error: 'Bad request.' });
  }
  try {
    var fn = ACTIONS[req.action];
    if (!fn) throw userError_('Unknown action.');
    return json_({ ok: true, data: fn(req) });
  } catch (err) {
    if (!(err && err.userMessage)) console.error(err && err.stack || err);
    return json_({
      ok: false,
      error: err && err.userMessage || 'Something went wrong on our side. Please try again.',
      code: err && err.code || ''
    });
  }
}

function json_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

function userError_(msg, code) {
  var e = new Error(msg);
  e.userMessage = msg;
  e.code = code || '';
  return e;
}

/* ───────────────────────── Setup (run once from the editor) ───────────────────────── */

function setup() {
  var props = PropertiesService.getScriptProperties();
  var ssId = props.getProperty('SPREADSHEET_ID');
  var ss = ssId ? SpreadsheetApp.openById(ssId) : SpreadsheetApp.create('Via Italia – Client Portal Database');
  props.setProperty('SPREADSHEET_ID', ss.getId());

  Object.keys(APP.TABS).forEach(function (key) {
    var name = APP.TABS[key];
    var sh = ss.getSheetByName(name) || ss.insertSheet(name);
    var cols = COLS[key];
    if (sh.getMaxColumns() < cols.length) sh.insertColumnsAfter(sh.getMaxColumns(), cols.length - sh.getMaxColumns());
    sh.getRange(1, 1, sh.getMaxRows(), cols.length).setNumberFormat('@');
    sh.getRange(1, 1, 1, cols.length).setValues([cols]).setFontWeight('bold').setBackground('#e8f0ea');
    sh.setFrozenRows(1);
  });

  var existing = settingsRaw_();
  Object.keys(DEFAULT_SETTINGS).forEach(function (k) {
    if (!(k in existing)) insert_('settings', { key: k, value: DEFAULT_SETTINGS[k], updated: now_(), updatedBy: 'setup' });
  });

  if (!props.getProperty('ROOT_FOLDER_ID')) {
    var root = DriveApp.createFolder('Via Italia – Client Files (private)');
    props.setProperty('ROOT_FOLDER_ID', root.getId());
    props.setProperty('TMP_FOLDER_ID', root.createFolder('_uploads in progress').getId());
  }
  if (!props.getProperty('CLIENT_SEQ')) props.setProperty('CLIENT_SEQ', String(APP.ID_START));

  var msg = 'Database: ' + ss.getUrl();
  if (!Object.keys(admins_()).length) {
    var code = String(100000 + Math.floor(Math.random() * 900000));
    props.setProperty('SETUP_CODE', code);
    msg += '\nAdmin setup code: ' + code + '  (enter it on admin.html to create your admin login)';
  }
  Logger.log(msg);
  return msg;
}

/* ───────────────────────── Public API ───────────────────────── */

function config_() {
  var s = settings_();
  return {
    prices: prices_(s),
    pricesEgp: pricesEgp_(s),
    services: Object.keys(SERVICES).map(function (k) { return { key: k, name: SERVICES[k].name }; }),
    instapayUrl: s.instapayUrl,
    whatsappNumber: s.whatsappNumber,
    siteUrl: s.siteUrl,
    emailNotifications: s.emailNotifications !== 'off',
    autoReminders: s.autoReminders !== 'off',
    stages: STAGES,
    policyText: s.policyText,
    docTypes: DOC_TYPES,
    limits: { maxFileBytes: APP.MAX_FILE_BYTES, chunkBytes: APP.CHUNK_BYTES, mime: APP.MIME }
  };
}

function start_(req) {
  var fields = cleanFields_(req.fields, ['fullName', 'email', 'whatsapp']);
  var services = cleanServices_(req.services);
  var account = req.account ? cleanAccount_(req.account) : null;
  return withLock_(function () {
    var q = quote_(services, settings_());
    if (req.csession || (req.id && req.token)) {
      var c = clientAuth_(req);
      var patch = shallowCopy_(fields);
      patch.services = q.services.join(',');
      patch.package = q.isPackage ? 'complete' : '';
      if (c.status === 'Draft') { patch.totalEur = String(q.totalEur); patch.totalEgp = String(q.totalEgp); }
      if (account && !c.passHash) setAccount_(patch, account, c.id);
      if (req.lang) patch.lang = cleanLang_(req.lang);
      patch.updated = now_();
      update_('clients', c.id, patch);
      return { id: c.id, token: req.token || '', csession: req.csession || '', username: patch.username || c.username };
    }
    if (!account) throw userError_('Please choose a username and password for your account.');
    var token = newToken_();
    var row = shallowCopy_(fields);
    row.id = nextClientId_();
    row.created = row.updated = now_();
    row.status = 'Draft';
    row.paymentStatus = 'Unpaid';
    row.services = q.services.join(',');
    row.package = q.isPackage ? 'complete' : '';
    row.totalEur = String(q.totalEur);
    row.totalEgp = String(q.totalEgp);
    row.paidEur = '0';
    row.paidEgp = '0';
    row.source = 'Website';
    row.lang = cleanLang_(req.lang);
    row.tokenHash = hash_(token);
    setAccount_(row, account, '');
    row.duplicateOf = findDuplicate_(row);
    insert_('clients', row);
    return { id: row.id, token: token, username: row.username };
  });
}

function upload_(req) {
  var c = clientAuth_(req);
  var type = docType_(req.docType);
  var amount = 0;
  if (type.payment) {
    amount = Math.round(num_(req.amount));
    if (!(amount > 0 && amount < 10000000)) throw userError_('Enter the amount you paid in EGP.');
  }
  return receiveChunk_(req, function (blob) {
    return withLock_(function () {
      var doc = addDoc_(clientAuth_(req), type, blob, 'client', amount ? String(amount) : '');
      autoStatus_(c.id);
      return publicDoc_(doc);
    });
  });
}

function removeDoc_(req) {
  var c = clientAuth_(req);
  return withLock_(function () {
    var d = find_('docs', req.docId);
    if (!d || d.clientId !== c.id) throw userError_('Document not found.');
    if (d.status === 'Approved') throw userError_('This document was already approved. Contact us to change it.');
    update_('docs', d.id, { status: 'Removed' });
    trashFile_(d.fileId);
    autoStatus_(c.id);
    return { removed: d.id };
  });
}

function submit_(req) {
  if (req.policyAccepted !== true) throw userError_('Please accept the Payment & Refund Policy.');
  var fields = cleanFields_(req.fields, REQUIRED_FIELDS);
  var services = cleanServices_(req.services);
  return withLock_(function () {
    var c = clientAuth_(req);
    var q = quote_(services, settings_());
    var docs = docsFor_(c.id);
    var have = haveDocs_(docs);
    var euro = req.payMethod === 'euro';
    if (!euro && !have.payment) throw userError_('Please upload the screenshot of your InstaPay payment.');
    var later = req.docsLater === true;
    if (later && !(have.id_front && have.id_back)) throw userError_('Please upload the front and the back of your national ID.');
    var patch = shallowCopy_(fields);
    patch.services = q.services.join(',');
    patch.package = q.isPackage ? 'complete' : '';
    if (c.status === 'Draft') { patch.totalEur = String(q.totalEur); patch.totalEgp = String(q.totalEgp); patch.quoteEgp = String(q.totalEgp); }
    patch.docsLater = later ? 'yes' : '';
    patch.payMethod = euro ? 'euro' : 'instapay';
    if (req.lang) patch.lang = cleanLang_(req.lang);
    patch.policyAcceptedAt = now_();
    patch.submittedAt = c.submittedAt || now_();
    patch.updated = now_();
    update_('clients', c.id, patch);
    var merged = shallowCopy_(c);
    Object.keys(patch).forEach(function (k) { merged[k] = patch[k]; });
    var missing = missingDocs_(merged, docs);
    var status = c.status;
    if (['Draft', 'Documents Missing', 'Pending Review'].indexOf(c.status) >= 0) {
      status = missing.length ? 'Documents Missing' : 'Pending Review';
      update_('clients', c.id, { status: status });
    }
    return { id: c.id, status: status, missing: missing, username: c.username };
  });
}

function resume_(req) {
  var c = clientAuth_(req);
  var out = {};
  Object.keys(CLIENT_FIELDS).forEach(function (k) { out[k] = c[k]; });
  var docs = docsFor_(c.id);
  return {
    id: c.id,
    status: c.status,
    services: splitList_(c.services),
    totalEur: num_(c.totalEur),
    totalEgp: totalEgp_(c),
    paidEgp: num_(c.paidEgp),
    paymentStatus: c.paymentStatus,
    username: c.username,
    hasAccount: !!c.passHash,
    docsLater: c.docsLater === 'yes',
    payMethod: c.payMethod || '',
    fields: out,
    policyAcceptedAt: c.policyAcceptedAt,
    timeline: timeline_(c),
    docs: docs.filter(isActiveDoc_).map(publicDoc_),
    missing: missingDocs_(c, docs)
  };
}

function clientLogin_(req) {
  var u = cleanUsername_(req.username);
  var cache = CacheService.getScriptCache();
  var failKey = 'cfail_' + hash_(u).slice(0, 20);
  var fails = Number(cache.get(failKey) || 0);
  if (fails >= APP.LOGIN_FAILS) throw userError_('Too many attempts. Please wait 15 minutes and try again.');
  var pw = String(req.password || '');
  var hit = u && rows_('clients').filter(function (c) {
    return c.passHash && (c.username === u || String(c.email).toLowerCase() === u) && hashPassword_(pw, c.passSalt) === c.passHash;
  })[0];
  if (!hit) {
    cache.put(failKey, String(fails + 1), 900);
    throw userError_('Wrong username or password.');
  }
  cache.remove(failKey);
  var token = newToken_();
  cache.put('csess_' + hash_(token), hit.id, APP.SESSION_SECONDS);
  return { id: hit.id, csession: token, username: hit.username, name: hit.fullName };
}

function clientLogout_(req) {
  if (req.csession) CacheService.getScriptCache().remove('csess_' + hash_(String(req.csession)));
  return { ok: true };
}

/* ───────────────────────── Admin API ───────────────────────── */

function adminStatus_() {
  return { needsSetup: !Object.keys(admins_()).length };
}

function adminBootstrap_(req) {
  return withLock_(function () {
    var props = PropertiesService.getScriptProperties();
    if (Object.keys(admins_()).length) throw userError_('An admin account already exists. Please sign in.');
    var code = props.getProperty('SETUP_CODE');
    if (!code || String(req.setupCode || '').trim() !== code) throw userError_('Wrong setup code. Run setup() again in Apps Script to get a new one.');
    createAdmin_(req.username, req.name, req.password);
    props.deleteProperty('SETUP_CODE');
    return adminLogin_({ username: req.username, password: req.password });
  });
}

function adminLogin_(req) {
  var u = cleanUsername_(req.username);
  var cache = CacheService.getScriptCache();
  var failKey = 'fail_' + hash_(u).slice(0, 20);
  var fails = Number(cache.get(failKey) || 0);
  if (fails >= APP.LOGIN_FAILS) throw userError_('Too many attempts. Please wait 15 minutes and try again.');
  var a = admins_()[u];
  if (!a || hashPassword_(String(req.password || ''), a.salt) !== a.hash) {
    cache.put(failKey, String(fails + 1), 900);
    throw userError_('Wrong username or password.');
  }
  cache.remove(failKey);
  var token = newToken_();
  cache.put('sess_' + hash_(token), u, APP.SESSION_SECONDS);
  return { session: token, username: u, name: a.name || u };
}

function adminLogout_(req) {
  if (req.session) CacheService.getScriptCache().remove('sess_' + hash_(String(req.session)));
  return { ok: true };
}

function adminList_(req) {
  requireAdmin_(req);
  var docs = rows_('docs');
  var byClient = {};
  docs.forEach(function (d) { (byClient[d.clientId] = byClient[d.clientId] || []).push(d); });
  var notes = rows_('notes');
  var noteCount = {};
  notes.forEach(function (n) { noteCount[n.clientId] = (noteCount[n.clientId] || 0) + 1; });
  return {
    clients: rows_('clients').map(function (c) {
      var ds = byClient[c.id] || [];
      var active = ds.filter(isActiveDoc_);
      var missing = missingDocs_(c, ds);
      var proofs = active.filter(function (d) { return d.type === 'payment'; });
      return {
        id: c.id, created: c.created, updated: c.updated, submittedAt: c.submittedAt, status: c.status,
        paymentStatus: c.paymentStatus, services: splitList_(c.services), package: c.package,
        totalEur: num_(c.totalEur), paidEur: num_(c.paidEur), totalEgp: totalEgp_(c), paidEgp: num_(c.paidEgp),
        fullName: c.fullName, email: c.email, username: c.username, docsLater: c.docsLater === 'yes', payMethod: c.payMethod || '',
        whatsapp: c.whatsapp, city: c.city, targetLevel: c.targetLevel, intake: c.intake,
        duplicateOf: c.duplicateOf,
        proofs: {
          total: proofs.length,
          toCheck: proofs.filter(function (d) { return d.status === 'Pending'; }).length,
          claimedEgp: proofs.reduce(function (s, d) { return s + num_(d.amount); }, 0)
        },
        docs: {
          uploaded: active.filter(function (d) { return d.type !== 'payment'; }).length,
          missing: missing.length,
          pending: active.filter(function (d) { return d.status === 'Pending' && d.type !== 'payment'; }).length,
          reupload: active.filter(function (d) { return d.status === 'Re-upload requested'; }).length
        },
        notes: noteCount[c.id] || 0
      };
    }).reverse(),
    statuses: STATUSES,
    docStatuses: DOC_STATUSES,
    methods: METHODS
  };
}

function adminGet_(req) {
  requireAdmin_(req);
  return clientBundle_(req.clientId);
}

function adminUpdate_(req) {
  var who = requireAdmin_(req);
  return withLock_(function () {
    var c = mustClient_(req.clientId);
    var p = req.patch || {};
    var patch = {};
    var fieldPatch = {};
    Object.keys(CLIENT_FIELDS).forEach(function (k) { if (k in p) fieldPatch[k] = p[k]; });
    if (Object.keys(fieldPatch).length) {
      var cleaned = cleanFields_(fieldPatch, []);
      Object.keys(cleaned).forEach(function (k) { patch[k] = cleaned[k]; });
    }
    if ('status' in p) {
      if (STATUSES.indexOf(p.status) < 0) throw userError_('Unknown status.');
      patch.status = p.status;
    }
    if ('services' in p) {
      var q = quote_(cleanServices_(p.services), settings_());
      patch.services = q.services.join(',');
      patch.package = q.isPackage ? 'complete' : '';
    }
    if ('totalEgp' in p) {
      var t = Math.round(num_(p.totalEgp));
      if (!(t >= 0 && t < 10000000)) throw userError_('Total fee must be a number in EGP.');
      patch.totalEgp = String(t);
    }
    patch.updated = now_();
    update_('clients', c.id, patch);
    recalcPayments_(c.id);
    if (p.status) addNoteRow_(c.id, who, 'Status changed to "' + p.status + '".');
    return clientBundle_(c.id);
  });
}

function adminDoc_(req) {
  var who = requireAdmin_(req);
  return withLock_(function () {
    var d = find_('docs', req.docId);
    if (!d) throw userError_('Document not found.');
    var patch = {};
    if ('status' in req) {
      if (DOC_STATUSES.indexOf(req.status) < 0) throw userError_('Unknown document status.');
      patch.status = req.status;
      patch.reviewedAt = now_();
      patch.reviewedBy = who;
    }
    if ('note' in req) patch.note = clip_(req.note, 1000);
    update_('docs', d.id, patch);
    autoStatus_(d.clientId);
    var notice = null;
    if ('status' in req && req.status !== d.status) {
      var c = mustClient_(d.clientId);
      if (req.status === 'Approved' && d.type !== 'payment') notice = queueApproval_(c, d.type);
      else if (req.status === 'Re-upload requested') {
        notice = notify_(c, d.type === 'payment' ? 'paymentRejected' : 'reupload', { doc: d.type, note: patch.note != null ? patch.note : d.note }, who);
      }
    }
    var bundle = clientBundle_(d.clientId);
    bundle.notice = notice;
    return bundle;
  });
}

function adminFile_(req) {
  requireAdmin_(req);
  var id = String(req.fileId || '');
  var known = rows_('docs').some(function (d) { return d.fileId === id; }) ||
    rows_('payments').some(function (p) { return p.receiptFileId === id; });
  if (!id || !known) throw userError_('File not found.');
  var file = DriveApp.getFileById(id);
  if (file.getSize() > 15 * 1024 * 1024) throw userError_('This file is too large to preview. Open it in Google Drive.');
  var blob = file.getBlob();
  return { name: file.getName(), mime: blob.getContentType(), data: Utilities.base64Encode(blob.getBytes()), driveUrl: 'https://drive.google.com/file/d/' + id + '/view' };
}

function adminNote_(req) {
  var who = requireAdmin_(req);
  var text = clip_(req.text, 4000).trim();
  if (!text) throw userError_('Write a note first.');
  return withLock_(function () {
    mustClient_(req.clientId);
    addNoteRow_(req.clientId, who, text);
    return clientBundle_(req.clientId);
  });
}

function adminDeleteNote_(req) {
  requireAdmin_(req);
  return withLock_(function () {
    var n = find_('notes', req.noteId);
    if (!n) throw userError_('Note not found.');
    deleteRow_('notes', n);
    return clientBundle_(n.clientId);
  });
}

function adminPayment_(req) {
  var who = requireAdmin_(req);
  var p = req.payment || {};
  var amount = num_(p.amount);
  if (!(amount > 0 && amount < 10000000)) throw userError_('Enter the amount paid.');
  var currency = p.currency === 'EUR' ? 'EUR' : 'EGP';
  var rate = num_(p.rate);
  if (currency === 'EUR' && !(rate > 1 && rate < 1000)) throw userError_('Enter how many EGP one euro was worth for this payment.');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(p.date || ''))) throw userError_('Enter the payment date.');
  if (METHODS.indexOf(p.method) < 0) throw userError_('Choose the payment method.');
  var egp = currency === 'EGP' ? amount : amount * rate;
  return withLock_(function () {
    var c = mustClient_(req.clientId);
    var row = {
      clientId: c.id, date: p.date, amount: String(round2_(amount)), currency: currency,
      rate: currency === 'EUR' ? rate.toFixed(4) : '', feePct: '', eurAmount: currency === 'EUR' ? String(round2_(amount)) : '',
      egpAmount: String(round2_(egp)), method: p.method, note: clip_(p.note, 500), updated: now_()
    };
    var proof = null;
    if (p.proofDocId) {
      proof = find_('docs', p.proofDocId);
      if (!proof || proof.clientId !== c.id || proof.type !== 'payment') throw userError_('Payment screenshot not found.');
      row.proofDocId = proof.id;
      row.receiptFileId = proof.fileId;
      row.receiptName = proof.fileName;
    }
    var id = p.id;
    if (id) {
      var old = find_('payments', id);
      if (!old || old.clientId !== c.id) throw userError_('Payment not found.');
      update_('payments', id, row);
    } else {
      id = shortId_('P');
      row.id = id;
      row.created = now_();
      row.createdBy = who;
      insert_('payments', row);
    }
    if (proof) updateRow_('docs', proof, { status: 'Approved', reviewedAt: now_(), reviewedBy: who });
    recalcPayments_(c.id);
    var notice = null;
    if (!p.id) {
      var fresh = mustClient_(c.id);
      notice = notify_(fresh, 'payment', { amount: currency === 'EUR' ? fmtEur_(amount) : fmtEgp_(amount), paid: fmtEgp_(num_(fresh.paidEgp)), total: fmtEgp_(totalEgp_(fresh)), balance: Math.max(0, totalEgp_(fresh) - num_(fresh.paidEgp)) }, who);
    }
    var bundle = clientBundle_(c.id);
    bundle.savedPaymentId = id;
    bundle.notice = notice;
    return bundle;
  });
}

function adminDeletePayment_(req) {
  requireAdmin_(req);
  return withLock_(function () {
    var p = find_('payments', req.paymentId);
    if (!p) throw userError_('Payment not found.');
    deleteRow_('payments', p);
    releaseReceipt_(p);
    recalcPayments_(p.clientId);
    return clientBundle_(p.clientId);
  });
}

function adminReceipt_(req) {
  requireAdmin_(req);
  var p = find_('payments', req.paymentId);
  if (!p) throw userError_('Payment not found.');
  return receiveChunk_(req, function (blob) {
    return withLock_(function () {
      var c = mustClient_(p.clientId);
      var file = clientFolder_(c).createFile(blob).setName('Receipt ' + p.date + ' – ' + safeName_(blob.getName()));
      var cur = find_('payments', p.id);
      releaseReceipt_(cur);
      update_('payments', p.id, { receiptFileId: file.getId(), receiptName: safeName_(blob.getName()), proofDocId: '', updated: now_() });
      return clientBundle_(c.id);
    });
  });
}

// A receipt that is the client's own screenshot stays in Documents; only staff-uploaded receipts are trashed.
function releaseReceipt_(p) {
  if (!p) return;
  if (p.proofDocId) {
    var d = find_('docs', p.proofDocId);
    if (d && d.status === 'Approved') updateRow_('docs', d, { status: 'Pending', reviewedAt: '', reviewedBy: '' });
  } else {
    trashFile_(p.receiptFileId);
  }
}

function adminSettings_(req) {
  var who = requireAdmin_(req);
  var p = req.patch || {};
  var clean = {};
  Object.keys(PRICE_KEYS).forEach(function (svc) {
    PRICE_KEYS[svc].forEach(function (k, i) {
      if (!(k in p)) return;
      var v = Math.round(num_(p[k]));
      if (!(v > 0 && v < (i ? 10000000 : 100000))) throw userError_('Prices must be whole numbers in ' + (i ? 'EGP' : 'EUR') + '.');
      clean[k] = String(v);
    });
  });
  if ('instapayUrl' in p) {
    var url = String(p.instapayUrl || '').trim();
    if (url && !/^https:\/\/[^\s"'<>]+$/.test(url)) throw userError_('The InstaPay link must start with https://');
    clean.instapayUrl = url;
  }
  if ('policyText' in p) clean.policyText = clip_(p.policyText, 20000);
  if ('whatsappNumber' in p) clean.whatsappNumber = p.whatsappNumber ? normalizePhone_(p.whatsappNumber) : '';
  if ('siteUrl' in p) {
    var site = String(p.siteUrl || '').trim();
    if (!/^https:\/\/[^\s"'<>]+$/.test(site)) throw userError_('The website address must start with https://');
    clean.siteUrl = /\/$/.test(site) ? site : site + '/';
  }
  if ('emailNotifications' in p) clean.emailNotifications = p.emailNotifications ? 'on' : 'off';
  if ('autoReminders' in p) clean.autoReminders = p.autoReminders ? 'on' : 'off';
  return withLock_(function () {
    var rows = rows_('settings');
    Object.keys(clean).forEach(function (k) {
      var row = rows.filter(function (r) { return r.key === k; })[0];
      if (row) updateRow_('settings', row, { value: clean[k], updated: now_(), updatedBy: who });
      else insert_('settings', { key: k, value: clean[k], updated: now_(), updatedBy: who });
    });
    return config_();
  });
}

function adminNewLink_(req) {
  var who = requireAdmin_(req);
  return withLock_(function () {
    var c = mustClient_(req.clientId);
    var token = newToken_();
    update_('clients', c.id, { tokenHash: hash_(token), updated: now_() });
    addNoteRow_(c.id, who, 'New upload link created (older links no longer work).');
    return { id: c.id, token: token };
  });
}

function adminClientPassword_(req) {
  var who = requireAdmin_(req);
  return withLock_(function () {
    var c = mustClient_(req.clientId);
    var username = c.username;
    if (!username) {
      username = cleanUsername_(c.email || c.id);
      if (usernameTaken_(username, c.id)) username = c.id.toLowerCase();
    }
    var password = 'VI-' + newToken_().slice(0, 8);
    var salt = newToken_().slice(0, 16);
    update_('clients', c.id, { username: username, passSalt: salt, passHash: hashPassword_(password, salt), updated: now_() });
    addNoteRow_(c.id, who, 'Client password reset (temporary password given to the client).');
    return { username: username, password: password };
  });
}

function adminPassword_(req) {
  var who = requireAdmin_(req);
  return withLock_(function () {
    var all = admins_();
    var a = all[who];
    if (!a || hashPassword_(String(req.current || ''), a.salt) !== a.hash) throw userError_('Your current password is wrong.');
    checkPassword_(req.next);
    a.salt = newToken_().slice(0, 16);
    a.hash = hashPassword_(String(req.next), a.salt);
    saveAdmins_(all);
    return { ok: true };
  });
}

function adminAddUser_(req) {
  requireAdmin_(req);
  return withLock_(function () {
    createAdmin_(req.username, req.name, req.password);
    return { users: Object.keys(admins_()) };
  });
}

/* ───────────────────────── Domain helpers ───────────────────────── */

function clientBundle_(clientId) {
  var c = mustClient_(clientId);
  var docs = docsFor_(c.id);
  var client = shallowCopy_(c);
  delete client.tokenHash;
  delete client.passHash;
  delete client.passSalt;
  delete client._row;
  client.hasAccount = !!c.passHash;
  client.services = splitList_(c.services);
  client.totalEur = num_(c.totalEur);
  client.paidEur = num_(c.paidEur);
  client.totalEgp = totalEgp_(c);
  client.paidEgp = num_(c.paidEgp);
  client.timeline = timeline_(c);
  delete client.pendingNotice;
  return {
    client: client,
    docs: docs.map(function (d) { var o = shallowCopy_(d); delete o._row; o.size = num_(d.size); o.amount = num_(d.amount); return o; }),
    missing: missingDocs_(c, docs),
    payments: rows_('payments').filter(function (p) { return p.clientId === c.id; }).map(function (p) {
      var o = shallowCopy_(p); delete o._row;
      ['amount', 'rate', 'feePct', 'eurAmount'].forEach(function (k) { o[k] = num_(p[k]); });
      o.egpAmount = paymentEgp_(p);
      return o;
    }).sort(function (a, b) { return a.date < b.date ? -1 : 1; }),
    notes: rows_('notes').filter(function (n) { return n.clientId === c.id; }).map(function (n) {
      var o = shallowCopy_(n); delete o._row; return o;
    }).reverse(),
    duplicates: rows_('clients').filter(function (o) {
      return o.id !== c.id && (o.duplicateOf === c.id || c.duplicateOf === o.id);
    }).map(function (o) { return { id: o.id, fullName: o.fullName, status: o.status }; })
  };
}

function quote_(services, s) {
  var p = prices_(s), e = pricesEgp_(s);
  var list = Object.keys(SERVICES).filter(function (k) { return services.indexOf(k) >= 0; });
  var sum = function (prices) { return list.reduce(function (t, k) { return t + prices[k]; }, 0); };
  var isPackage = list.length === Object.keys(SERVICES).length;
  return {
    services: list, isPackage: isPackage,
    separateEur: sum(p), totalEur: isPackage ? p.package : sum(p),
    separateEgp: sum(e), totalEgp: isPackage ? e.package : sum(e)
  };
}

function prices_(s) {
  var out = {};
  Object.keys(PRICE_KEYS).forEach(function (k) { out[k] = num_(s[PRICE_KEYS[k][0]]); });
  return out;
}

function pricesEgp_(s) {
  var out = {};
  Object.keys(PRICE_KEYS).forEach(function (k) { out[k] = num_(s[PRICE_KEYS[k][1]]); });
  return out;
}

// Clients created before EGP pricing have no totalEgp yet: use the list price of their services.
function totalEgp_(c) {
  if (String(c.totalEgp || '') !== '') return num_(c.totalEgp);
  return quote_(splitList_(c.services), settings_()).totalEgp;
}

function paymentEgp_(p) {
  if (String(p.egpAmount || '') !== '') return num_(p.egpAmount);
  if (p.currency === 'EGP') return num_(p.amount);
  return num_(p.amount) * (num_(p.rate) || 64);
}

function haveDocs_(docs) {
  var have = {};
  docs.filter(isActiveDoc_).forEach(function (d) { if (d.status !== 'Re-upload requested') have[d.type] = true; });
  return have;
}

function missingDocs_(c, docs) {
  var have = haveDocs_(docs);
  return DOC_TYPES.filter(function (t) {
    return (t.required || (t.maleRequired && c.gender === 'Male') || (t.idDoc && c.docsLater === 'yes')) && !have[t.key];
  }).map(function (t) { return t.key; });
}

function autoStatus_(clientId) {
  var c = find_('clients', clientId);
  if (!c || ['Pending Review', 'Documents Missing'].indexOf(c.status) < 0) return;
  var status = missingDocs_(c, docsFor_(clientId)).length ? 'Documents Missing' : 'Pending Review';
  if (status !== c.status) update_('clients', clientId, { status: status, updated: now_() });
}

function recalcPayments_(clientId) {
  var c = find_('clients', clientId);
  var paid = rows_('payments').filter(function (p) { return p.clientId === clientId; })
    .reduce(function (s, p) { return s + paymentEgp_(p); }, 0);
  paid = round2_(paid);
  var total = totalEgp_(c);
  var status = paid <= 0 ? 'Unpaid' : (paid + 1 >= total ? 'Paid in Full' : 'Partial');
  update_('clients', clientId, { paidEgp: String(paid), totalEgp: String(total), paymentStatus: status });
}

function addDoc_(c, type, blob, by, amount) {
  var name = safeName_(blob.getName());
  var file = clientFolder_(c).createFile(blob).setName(type.name + ' – ' + name);
  if (!type.multiple) {
    docsFor_(c.id).forEach(function (d) {
      if (d.type === type.key && isActiveDoc_(d)) updateRow_('docs', d, { status: 'Replaced' });
    });
  }
  var row = {
    id: shortId_('D'), clientId: c.id, type: type.key, fileName: name, mime: blob.getContentType(),
    size: String(blob.getBytes().length), fileId: file.getId(), uploaded: now_(), uploadedBy: by,
    status: 'Pending', note: '', reviewedAt: '', reviewedBy: '', amount: amount || ''
  };
  insert_('docs', row);
  update_('clients', c.id, { updated: now_() });
  return row;
}

function publicDoc_(d) {
  return { id: d.id, type: d.type, fileName: d.fileName, size: num_(d.size), status: d.status, note: d.note, uploaded: d.uploaded, amount: num_(d.amount) };
}

function isActiveDoc_(d) {
  return d.status !== 'Replaced' && d.status !== 'Removed';
}

function docsFor_(clientId) {
  return rows_('docs').filter(function (d) { return d.clientId === clientId; });
}

function docType_(key) {
  var t = DOC_TYPES.filter(function (x) { return x.key === key; })[0];
  if (!t) throw userError_('Unknown document type.');
  return t;
}

function clientFolder_(c) {
  if (c.folderId) {
    try { return DriveApp.getFolderById(c.folderId); } catch (e) { /* recreate below */ }
  }
  var root = DriveApp.getFolderById(prop_('ROOT_FOLDER_ID'));
  var folder = root.createFolder(c.id + ' – ' + (c.fullName || 'Client'));
  update_('clients', c.id, { folderId: folder.getId() });
  c.folderId = folder.getId();
  return folder;
}

function trashFile_(fileId) {
  if (!fileId) return;
  try { DriveApp.getFileById(fileId).setTrashed(true); } catch (e) { /* already gone */ }
}

function receiveChunk_(req, onComplete) {
  var name = safeName_(req.fileName);
  var mime = String(req.mime || '');
  var size = Number(req.size);
  var index = Number(req.index);
  var total = Number(req.total);
  var uploadId = String(req.uploadId || '');
  var chunk = Number(req.chunkBytes) || APP.CHUNK_BYTES;
  if (!(chunk >= 65536 && chunk <= APP.CHUNK_BYTES)) throw userError_('Bad upload chunk size.');
  if (APP.MIME.indexOf(mime) < 0) throw userError_('Only PDF, JPG and PNG files are accepted.');
  if (!(size > 0)) throw userError_('This file is empty.');
  if (size > APP.MAX_FILE_BYTES) throw userError_('Files must be 10 MB or smaller.');
  if (!/^[A-Za-z0-9]{8,40}$/.test(uploadId)) throw userError_('Bad upload id.');
  if (total !== Math.ceil(size / chunk) || !(index >= 0 && index < total) || index % 1) throw userError_('Bad upload chunk.');
  var bytes = Utilities.base64Decode(String(req.data || ''));
  if (bytes.length > chunk) throw userError_('Upload chunk too large.');
  if (index === 0) checkMagic_(bytes, mime);

  if (total === 1) {
    if (bytes.length !== size) throw userError_('The upload was incomplete. Please try again.');
    return { done: true, result: onComplete(Utilities.newBlob(bytes, mime, name)) };
  }

  var tmp = DriveApp.getFolderById(prop_('TMP_FOLDER_ID'));
  var partName = uploadId + '.' + ('000' + index).slice(-3);
  var dupes = tmp.getFilesByName(partName);
  while (dupes.hasNext()) dupes.next().setTrashed(true);
  tmp.createFile(Utilities.newBlob(bytes, 'application/octet-stream', partName));
  if (index < total - 1) return { done: false, received: index + 1 };

  var all = [];
  var parts = [];
  for (var i = 0; i < total; i++) {
    var it = tmp.getFilesByName(uploadId + '.' + ('000' + i).slice(-3));
    if (!it.hasNext()) throw userError_('The upload was incomplete. Please try again.');
    var f = it.next();
    parts.push(f);
    all = all.concat(f.getBlob().getBytes());
  }
  parts.forEach(function (f) { f.setTrashed(true); });
  if (all.length !== size) throw userError_('The upload was incomplete. Please try again.');
  return { done: true, result: onComplete(Utilities.newBlob(all, mime, name)) };
}

function checkMagic_(b, mime) {
  var ok = mime === 'application/pdf' ? (b[0] === 0x25 && b[1] === 0x50 && b[2] === 0x44 && b[3] === 0x46)
    : mime === 'image/png' ? ((b[0] & 255) === 0x89 && b[1] === 0x50 && b[2] === 0x4E && b[3] === 0x47)
      : ((b[0] & 255) === 0xFF && (b[1] & 255) === 0xD8);
  if (!ok) throw userError_('This file does not look like a real ' + (mime === 'application/pdf' ? 'PDF' : mime === 'image/png' ? 'PNG' : 'JPG') + '. Please export it again.');
}

function findDuplicate_(row) {
  var email = String(row.email || '').toLowerCase();
  var wa = row.whatsapp;
  var hit = rows_('clients').filter(function (c) {
    return (email && String(c.email).toLowerCase() === email) || (wa && c.whatsapp === wa);
  })[0];
  return hit ? (hit.duplicateOf || hit.id) : '';
}

function cleanFields_(input, required) {
  input = input || {};
  var out = {};
  Object.keys(CLIENT_FIELDS).forEach(function (k) {
    if (!(k in input)) return;
    var v = clip_(input[k], CLIENT_FIELDS[k]).trim();
    if (k === 'email') v = v.toLowerCase();
    if ((k === 'whatsapp' || k === 'phone') && v) v = normalizePhone_(v);
    out[k] = v;
  });
  required.forEach(function (k) {
    if (!out[k]) throw userError_('Please fill in: ' + labelFor_(k) + '.');
  });
  if (out.email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(out.email)) throw userError_('Please check your email address.');
  if (out.dateOfBirth && !/^\d{4}-\d{2}-\d{2}$/.test(out.dateOfBirth)) throw userError_('Please check your date of birth.');
  if (out.gender && ['Male', 'Female'].indexOf(out.gender) < 0) throw userError_('Please choose your gender.');
  return out;
}

function labelFor_(k) {
  return { fullName: 'full name', email: 'email', whatsapp: 'WhatsApp number', dateOfBirth: 'date of birth', gender: 'gender', qualification: 'latest qualification', targetLevel: 'study level' }[k] || k;
}

function normalizePhone_(v) {
  var d = String(v).replace(/[^\d+]/g, '');
  if (d.indexOf('+') === 0) d = d.slice(1);
  else if (d.indexOf('00') === 0) d = d.slice(2);
  else if (/^0\d{10}$/.test(d)) d = '20' + d.slice(1);      // Egyptian mobile 01xxxxxxxxx
  d = d.replace(/\D/g, '');
  if (d.length < 8 || d.length > 15) throw userError_('Please check the phone number (include the country code).');
  return d;
}

function cleanServices_(list) {
  var out = (Array.isArray(list) ? list : splitList_(list)).filter(function (k) { return SERVICES[k]; });
  if (!out.length) throw userError_('Please choose at least one service.');
  return out;
}

/* ───────────────────────── Client accounts ───────────────────────── */

function cleanAccount_(a) {
  var u = cleanUsername_(a.username);
  if (!/^[a-z0-9._@-]{3,60}$/.test(u)) throw userError_('Username: 3 or more letters or numbers (dots, dashes and @ are fine, no spaces).');
  var pw = String(a.password || '');
  if (pw.length < 8) throw userError_('Use a password of at least 8 characters.');
  return { username: u, password: pw };
}

function usernameTaken_(u, exceptId) {
  return rows_('clients').some(function (c) { return c.id !== exceptId && c.username === u; });
}

function setAccount_(target, account, clientId) {
  if (usernameTaken_(account.username, clientId)) throw userError_('This username is already taken. Choose another one, or sign in to your account.');
  target.username = account.username;
  target.passSalt = newToken_().slice(0, 16);
  target.passHash = hashPassword_(account.password, target.passSalt);
}

// A client is identified by a sign-in session (csession) or by a personal link (id + token).
function clientAuth_(req) {
  if (req.csession) {
    var id = CacheService.getScriptCache().get('csess_' + hash_(String(req.csession)));
    var c = id && find_('clients', id);
    if (!c) throw userError_('Your session ended. Please sign in again.', 'LOGIN');
    return c;
  }
  return authClient_(req.id, req.token);
}

/* ───────────────────────── Admin auth helpers ───────────────────────── */

function requireAdmin_(req) {
  var t = String(req.session || '');
  var u = t && CacheService.getScriptCache().get('sess_' + hash_(t));
  if (!u || !admins_()[u]) throw userError_('Please sign in again.', 'AUTH');
  return u;
}

function admins_() {
  try { return JSON.parse(prop_('ADMINS') || '{}'); } catch (e) { return {}; }
}

function saveAdmins_(all) {
  PropertiesService.getScriptProperties().setProperty('ADMINS', JSON.stringify(all));
}

function createAdmin_(username, name, password) {
  var u = cleanUsername_(username);
  if (!/^[a-z0-9._-]{3,30}$/.test(u)) throw userError_('Username: 3–30 letters, numbers, dots or dashes.');
  checkPassword_(password);
  var all = admins_();
  if (all[u]) throw userError_('This username already exists.');
  var salt = newToken_().slice(0, 16);
  all[u] = { name: clip_(name || u, 60), salt: salt, hash: hashPassword_(String(password), salt), created: now_() };
  saveAdmins_(all);
}

function checkPassword_(p) {
  p = String(p || '');
  if (p.length < 10) throw userError_('Use a password of at least 10 characters.');
}

function cleanUsername_(u) {
  return String(u || '').trim().toLowerCase();
}

function hashPassword_(password, salt) {
  var h = salt + ':' + password;
  for (var i = 0; i < 300; i++) h = hash_(salt + h);
  return h;
}

/* ───────────────────────── Sheet + utility helpers ───────────────────────── */

function ss_() {
  var id = prop_('SPREADSHEET_ID');
  if (!id) throw new Error('Run setup() first.');
  return SpreadsheetApp.openById(id);
}

var CHECKED_TABS_ = {};
function sheet_(key) {
  var sh = ss_().getSheetByName(APP.TABS[key]);
  if (!sh) throw new Error('Missing tab ' + APP.TABS[key] + '. Run setup().');
  if (!CHECKED_TABS_[key]) {
    // Newer versions add columns at the end; make sure the tab has them (with headers).
    var cols = COLS[key];
    var max = sh.getMaxColumns();
    if (max < cols.length) sh.insertColumnsAfter(max, cols.length - max);
    var head = sh.getRange(1, 1, 1, cols.length);
    if (String(head.getValues()[0][cols.length - 1]) !== cols[cols.length - 1]) {
      head.setValues([cols]).setFontWeight('bold').setBackground('#e8f0ea');
    }
    CHECKED_TABS_[key] = true;
  }
  return sh;
}

function rows_(key) {
  var sh = sheet_(key);
  var last = sh.getLastRow();
  if (last < 2) return [];
  var cols = COLS[key];
  return sh.getRange(2, 1, last - 1, cols.length).getDisplayValues().map(function (r, i) {
    var o = { _row: i + 2 };
    cols.forEach(function (c, j) { o[c] = String(r[j]).replace(/^'/, ''); });
    return o;
  }).filter(function (o) { return o[cols[0]] !== ''; });
}

function find_(key, id) {
  if (!id) return null;
  return rows_(key).filter(function (r) { return r.id === String(id); })[0] || null;
}

function mustClient_(id) {
  var c = find_('clients', id);
  if (!c) throw userError_('Client not found.');
  return c;
}

function authClient_(id, token) {
  var c = find_('clients', id);
  if (!c || !token || c.tokenHash !== hash_(String(token))) {
    throw userError_('This application link is no longer valid. Please contact Via Italia for a new link.', 'LINK');
  }
  return c;
}

function insert_(key, obj) {
  var sh = sheet_(key);
  var cols = COLS[key];
  var r = sh.getLastRow() + 1;
  sh.getRange(r, 1, 1, cols.length).setNumberFormat('@').setValues([cols.map(function (c) { return cell_(obj[c]); })]);
}

function update_(key, id, patch) {
  var row = find_(key, id);
  if (!row) throw new Error('Row not found: ' + key + ' ' + id);
  updateRow_(key, row, patch);
}

function updateRow_(key, row, patch) {
  var cols = COLS[key];
  var vals = cols.map(function (c) { return cell_(c in patch ? patch[c] : row[c]); });
  sheet_(key).getRange(row._row, 1, 1, cols.length).setNumberFormat('@').setValues([vals]);
}

function deleteRow_(key, row) {
  sheet_(key).deleteRow(row._row);
}

function settingsRaw_() {
  var out = {};
  try { rows_('settings').forEach(function (r) { out[r.key] = r.value; }); } catch (e) { /* before setup */ }
  return out;
}

function settings_() {
  var s = shallowCopy_(DEFAULT_SETTINGS);
  var raw = settingsRaw_();
  Object.keys(raw).forEach(function (k) { s[k] = raw[k]; });
  // The first draft policy talked about exchange rates; if it was never edited, show the new draft.
  if (/^DRAFT – replace/.test(s.policyText) && /exchange rate on the day you pay/.test(s.policyText)) s.policyText = DEFAULT_SETTINGS.policyText;
  return s;
}

function addNoteRow_(clientId, author, text) {
  insert_('notes', { id: shortId_('N'), clientId: clientId, created: now_(), author: author, text: text });
}

function withLock_(fn) {
  var lock = LockService.getScriptLock();
  lock.waitLock(25000);
  try { return fn(); } finally { lock.releaseLock(); }
}

function nextClientId_() {
  var props = PropertiesService.getScriptProperties();
  var n = Number(props.getProperty('CLIENT_SEQ') || APP.ID_START) + 1;
  props.setProperty('CLIENT_SEQ', String(n));
  return 'VI-' + n;
}

function prop_(k) {
  return PropertiesService.getScriptProperties().getProperty(k);
}

function cell_(v) {
  var s = v == null ? '' : String(v);
  return /^[=+\-@]/.test(s) ? "'" + s : s;
}

function hash_(s) {
  return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, s, Utilities.Charset.UTF_8)
    .map(function (b) { return ('0' + (b & 255).toString(16)).slice(-2); }).join('');
}

function newToken_() {
  return (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, '');
}

function shortId_(prefix) {
  return prefix + Utilities.getUuid().replace(/-/g, '').slice(0, 10);
}

function now_() {
  return new Date().toISOString();
}

function num_(v) {
  var n = Number(String(v == null ? '' : v).replace(/,/g, ''));
  return isFinite(n) ? n : 0;
}

function round2_(n) {
  return Math.round(n * 100) / 100;
}

function clip_(v, max) {
  return String(v == null ? '' : v).slice(0, max);
}

function safeName_(n) {
  var s = String(n || 'file').split(/[\\/]/).pop().replace(/[\u0000-\u001f<>:"|?*]/g, '').trim();
  return (s || 'file').slice(0, 120);
}

function splitList_(s) {
  return String(s || '').split(',').map(function (x) { return x.trim(); }).filter(String);
}

function shallowCopy_(o) {
  var r = {};
  Object.keys(o || {}).forEach(function (k) { r[k] = o[k]; });
  return r;
}

/* ───────────────────────── v2.2: progress timeline ───────────────────────── */

function stagesFor_(c) {
  var svcs = splitList_(c.services);
  return STAGES.filter(function (st) { return !st.service || svcs.indexOf(st.service) >= 0; });
}

function timelineDates_(c) {
  try { return JSON.parse(c.timeline || '{}') || {}; } catch (e) { return {}; }
}

function timeline_(c) {
  var dates = timelineDates_(c);
  return stagesFor_(c).map(function (st) {
    var done = st.key === 'received' ? (c.status !== 'Draft' ? (dates.received || c.submittedAt || '') : '') : (dates[st.key] || '');
    return { key: st.key, name: st.name, ar: st.ar, done: done };
  });
}

function adminTimeline_(req) {
  var who = requireAdmin_(req);
  return withLock_(function () {
    var c = mustClient_(req.clientId);
    var st = STAGES.filter(function (x) { return x.key === req.key; })[0];
    if (!st || st.key === 'received') throw userError_('Unknown step.');
    var dates = timelineDates_(c);
    var notice = null;
    if (req.done) {
      var day = /^\d{4}-\d{2}-\d{2}$/.test(String(req.date || '')) ? req.date : now_().slice(0, 10);
      var isNew = !dates[st.key];
      dates[st.key] = day;
      update_('clients', c.id, { timeline: JSON.stringify(dates), updated: now_() });
      addNoteRow_(c.id, who, 'Progress: "' + st.name + '" marked done.');
      if (isNew) notice = notify_(mustClient_(c.id), 'stage', { stage: st.key }, who);
    } else {
      delete dates[st.key];
      update_('clients', c.id, { timeline: JSON.stringify(dates), updated: now_() });
      addNoteRow_(c.id, who, 'Progress: "' + st.name + '" unticked.');
    }
    var bundle = clientBundle_(c.id);
    bundle.notice = notice;
    return bundle;
  });
}

/* ───────────────────────── v2.2: emails to clients ───────────────────────── */

function cleanLang_(v) { return v === 'ar' ? 'ar' : 'en'; }

function fmtEgp_(n) { return 'EGP ' + String(Math.round(num_(n))).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
function fmtEur_(n) {
  var v = round2_(num_(n));
  var whole = String(Math.floor(v)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  var cents = Math.round((v - Math.floor(v)) * 100);
  return '€' + whole + (cents ? '.' + ('0' + cents).slice(-2) : '');
}

function docName_(key, lang) {
  var t = DOC_TYPES.filter(function (x) { return x.key === key; })[0];
  return t ? (lang === 'ar' ? t.ar : t.name) : key;
}
function stageName_(key, lang) {
  var st = STAGES.filter(function (x) { return x.key === key; })[0];
  return st ? (lang === 'ar' ? st.ar : st.name) : key;
}

// Each message: subject + lines. The same text is offered to staff as a WhatsApp message.
var MAIL = {
  en: {
    hello: function (n) { return 'Hello ' + n + ','; },
    sign: 'Via Italia – Study & visa consulting',
    open: 'Open my account',
    contact: function (wa) { return 'Questions? WhatsApp us: +' + wa; },
    payment: function (d) {
      return ['Payment received – Via Italia', ['We received your payment of ' + d.amount + '. Thank you!',
        'Paid so far: ' + d.paid + ' of ' + d.total + '.',
        d.balance > 1 ? 'Remaining balance: ' + fmtEgp_(d.balance) + '.' : 'Your fee is now paid in full.']];
    },
    paymentRejected: function (d) {
      return ['We could not confirm your payment – Via Italia', ['We could not confirm the InstaPay payment in your screenshot.',
        d.note ? 'Note from Via Italia: ' + d.note : '', 'Please sign in to your account and upload the correct payment screenshot.']];
    },
    reupload: function (d) {
      return ['Please upload a new ' + docName_(d.doc, 'en') + ' – Via Italia', ['Please upload a new copy of: ' + docName_(d.doc, 'en') + '.',
        d.note ? 'What to fix: ' + d.note : '', 'Sign in to your account to upload it.']];
    },
    approved: function (d) {
      return ['Documents approved – Via Italia', ['We checked and approved these documents:', d.docs.map(function (k) { return '• ' + docName_(k, 'en'); }).join('\n')]];
    },
    stage: function (d) {
      return ['Your application moved forward – Via Italia', ['Good news: ' + stageName_(d.stage, 'en') + ' ✓', 'You can follow every step in your account.']];
    },
    reminder: function (d) {
      var l = ['This is a friendly reminder about your Via Italia application ' + d.id + '.'];
      if (d.due) l.push('Your payment of ' + d.due + ' is still open. Pay with InstaPay' + (d.instapay ? ' (' + d.instapay + ')' : '') + ', then upload the screenshot in your account. Prefer to pay in euros? Reply to this email or message us.');
      if (d.missing && d.missing.length) l.push('We still need these documents:\n' + d.missing.map(function (k) { return '• ' + docName_(k, 'en'); }).join('\n'));
      return ['Reminder about your application – Via Italia', l];
    },
    reset: function (d) {
      return ['Reset your Via Italia password', ['To choose a new password, open this link. It works for 1 hour:', d.link,
        'Your username: ' + d.username, 'If you did not ask for this, you can ignore this email.']];
    }
  },
  ar: {
    hello: function (n) { return 'أهلاً ' + n + '،'; },
    sign: 'Via Italia – استشارات الدراسة والتأشيرة',
    open: 'افتح حسابي',
    contact: function (wa) { return 'لديك سؤال؟ راسلنا على واتساب: ‎+' + wa; },
    payment: function (d) {
      return ['تم استلام دفعتك – Via Italia', ['استلمنا دفعتك بقيمة ' + d.amount + '. شكراً لك!',
        'المدفوع حتى الآن: ' + d.paid + ' من ' + d.total + '.',
        d.balance > 1 ? 'المبلغ المتبقي: ' + fmtEgp_(d.balance) + '.' : 'تم سداد الرسوم بالكامل.']];
    },
    paymentRejected: function (d) {
      return ['لم نتمكن من تأكيد دفعتك – Via Italia', ['لم نتمكن من تأكيد التحويل عبر إنستاباي الموجود في الصورة.',
        d.note ? 'ملاحظة من Via Italia: ' + d.note : '', 'يرجى تسجيل الدخول إلى حسابك ورفع صورة التحويل الصحيحة.']];
    },
    reupload: function (d) {
      return ['يرجى رفع نسخة جديدة من ' + docName_(d.doc, 'ar') + ' – Via Italia', ['يرجى رفع نسخة جديدة من: ' + docName_(d.doc, 'ar') + '.',
        d.note ? 'المطلوب تعديله: ' + d.note : '', 'سجّل الدخول إلى حسابك لرفعها.']];
    },
    approved: function (d) {
      return ['تم قبول مستنداتك – Via Italia', ['راجعنا هذه المستندات وتم قبولها:', d.docs.map(function (k) { return '• ' + docName_(k, 'ar'); }).join('\n')]];
    },
    stage: function (d) {
      return ['تقدّم جديد في طلبك – Via Italia', ['خبر سار: ' + stageName_(d.stage, 'ar') + ' ✓', 'يمكنك متابعة كل خطوة من حسابك.']];
    },
    reminder: function (d) {
      var l = ['هذا تذكير بخصوص طلبك لدى Via Italia رقم ' + d.id + '.'];
      if (d.due) l.push('ما زالت دفعتك بقيمة ' + d.due + ' مستحقة. ادفع عبر إنستاباي' + (d.instapay ? ' (' + d.instapay + ')' : '') + '، ثم ارفع صورة التحويل في حسابك. تفضّل الدفع باليورو؟ رد على هذه الرسالة أو راسلنا.');
      if (d.missing && d.missing.length) l.push('ما زلنا نحتاج هذه المستندات:\n' + d.missing.map(function (k) { return '• ' + docName_(k, 'ar'); }).join('\n'));
      return ['تذكير بخصوص طلبك – Via Italia', l];
    },
    reset: function (d) {
      return ['إعادة تعيين كلمة المرور – Via Italia', ['لاختيار كلمة مرور جديدة، افتح هذا الرابط. صالح لمدة ساعة واحدة:', d.link,
        'اسم المستخدم الخاص بك: ' + d.username, 'إذا لم تطلب ذلك، يمكنك تجاهل هذه الرسالة.']];
    }
  }
};

function message_(c, kind, data) {
  var lang = cleanLang_(c.lang);
  var M = MAIL[lang];
  var s = settings_();
  var built = M[kind](data);
  var lines = [M.hello((c.fullName || '').split(' ')[0] || c.id)].concat(built[1].filter(String));
  return { lang: lang, subject: built[0] + (kind === 'reset' ? '' : ' (' + c.id + ')'), lines: lines, account: s.siteUrl + 'account.html', whatsapp: s.whatsappNumber, M: M };
}

function mailHtml_(m) {
  var dir = m.lang === 'ar' ? 'rtl' : 'ltr';
  var esc = function (t) { return String(t).replace(/[&<>"]/g, function (ch) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]; }); };
  return '<div dir="' + dir + '" style="font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.6;color:#15221b;max-width:560px">' +
    '<div style="height:4px;background:linear-gradient(90deg,#0c8a4b 0 33%,#ffffff 33% 66%,#c41e3a 66%)"></div>' +
    '<p style="font-size:18px;font-weight:bold;color:#0c5a39;margin:16px 0">Via Italia</p>' +
    m.lines.map(function (l) { return '<p style="margin:0 0 12px">' + esc(l).replace(/\n/g, '<br>').replace(/(https:\/\/\S+)/g, '<a href="$1">$1</a>') + '</p>'; }).join('') +
    '<p style="margin:20px 0"><a href="' + esc(m.account) + '" style="background:#0c5a39;color:#ffffff;text-decoration:none;padding:10px 18px;border-radius:8px;display:inline-block">' + esc(m.M.open) + '</a></p>' +
    (m.whatsapp ? '<p style="margin:0 0 6px;color:#627168">' + esc(m.M.contact(m.whatsapp)) + '</p>' : '') +
    '<p style="margin:0;color:#627168;font-size:13px">' + esc(m.M.sign) + '</p></div>';
}

function mailText_(m) {
  return m.lines.join('\n\n') + '\n\n' + m.M.open + ': ' + m.account + (m.whatsapp ? '\n' + m.M.contact(m.whatsapp) : '') + '\n\n' + m.M.sign;
}

// Sends one email if notifications are on. Returns 'sent', 'off', 'no-email' or 'failed'.
function sendMail_(c, m, force) {
  if (!force && settings_().emailNotifications === 'off') return 'off';
  if (!c.email) return 'no-email';
  try {
    MailApp.sendEmail({ to: c.email, subject: m.subject, body: mailText_(m), htmlBody: mailHtml_(m), name: 'Via Italia' });
    return 'sent';
  } catch (e) {
    console.error('Email to ' + c.id + ' failed: ' + (e && e.message));
    return 'failed';
  }
}

// Emails the client and returns what staff see: the email result plus the same text for WhatsApp.
function notify_(c, kind, data, who) {
  var m = message_(c, kind, data);
  var result = sendMail_(c, m);
  if (result === 'sent') addNoteRow_(c.id, who || 'system', 'Email sent: ' + m.subject);
  if (result === 'failed') addNoteRow_(c.id, who || 'system', 'Email could not be sent: ' + m.subject);
  return { email: result, to: c.email, subject: m.subject, whatsapp: c.whatsapp, text: m.lines.join('\n') + '\n' + m.account };
}

// Approvals are grouped: one email lists every document approved in the last few minutes.
function queueApproval_(c, docType) {
  var list = splitList_(c.pendingNotice);
  if (list.indexOf(docType) < 0) list.push(docType);
  update_('clients', c.id, { pendingNotice: list.join(',') });
  var m = message_(c, 'approved', { docs: [docType] });
  var off = settings_().emailNotifications === 'off';
  return { email: off ? 'off' : (c.email ? 'queued' : 'no-email'), to: c.email, subject: m.subject, whatsapp: c.whatsapp, text: m.lines.join('\n') + '\n' + m.account };
}

// Runs every 10 minutes (installTriggers) – sends the grouped approval emails.
function sendQueuedEmails() {
  var sent = 0;
  withLock_(function () {
    var docs = rows_('docs');
    rows_('clients').forEach(function (c) {
      if (!c.pendingNotice) return;
      var keys = splitList_(c.pendingNotice).filter(function (k) {
        return docs.some(function (d) { return d.clientId === c.id && d.type === k && d.status === 'Approved'; });
      });
      updateRow_('clients', c, { pendingNotice: '' });
      if (!keys.length) return;
      var m = message_(c, 'approved', { docs: keys });
      var r = sendMail_(c, m);
      if (r === 'sent') { sent++; addNoteRow_(c.id, 'system', 'Email sent: ' + m.subject); }
    });
  });
  return sent;
}

/* ───────────────────────── v2.2: password reset by email ───────────────────────── */

function clientResetRequest_(req) {
  var u = cleanUsername_(req.identifier);
  if (!u) throw userError_('Enter your username or email.');
  var cache = CacheService.getScriptCache();
  var key = 'rreq_' + hash_(u).slice(0, 20);
  var n = Number(cache.get(key) || 0);
  if (n >= 3) throw userError_('Too many attempts. Please wait 15 minutes and try again.');
  cache.put(key, String(n + 1), 900);
  var hits = rows_('clients').filter(function (c) { return c.email && (c.username === u || String(c.email).toLowerCase() === u); });
  var c = hits.filter(function (x) { return x.passHash; }).pop() || hits.pop();
  if (c) {
    var token = newToken_();
    cache.put('reset_' + hash_(token), c.id, 3600);
    if (req.lang) c.lang = cleanLang_(req.lang);
    var username = c.username || String(c.email).toLowerCase();
    var m = message_(c, 'reset', { link: settings_().siteUrl + 'account.html?reset=' + token, username: username });
    if (sendMail_(c, m, true) === 'sent') withLock_(function () { addNoteRow_(c.id, 'system', 'Password reset email sent.'); });
  }
  // Same answer whether or not the account exists.
  return { sent: true };
}

function clientResetPassword_(req) {
  var cache = CacheService.getScriptCache();
  var key = 'reset_' + hash_(String(req.token || ''));
  var id = req.token && cache.get(key);
  if (!id) throw userError_('This reset link has expired or was already used. Please ask for a new one.');
  var pw = String(req.password || '');
  if (pw.length < 8) throw userError_('Use a password of at least 8 characters.');
  return withLock_(function () {
    var c = mustClient_(id);
    var username = c.username;
    if (!username) {
      username = cleanUsername_(c.email || c.id);
      if (usernameTaken_(username, c.id)) username = c.id.toLowerCase();
    }
    var salt = newToken_().slice(0, 16);
    update_('clients', c.id, { username: username, passSalt: salt, passHash: hashPassword_(pw, salt), updated: now_() });
    cache.remove(key);
    addNoteRow_(c.id, 'system', 'Client chose a new password (reset by email).');
    var session = newToken_();
    cache.put('csess_' + hash_(session), c.id, APP.SESSION_SECONDS);
    return { id: c.id, csession: session, username: username };
  });
}

/* ───────────────────────── v2.2: weekly reminders ───────────────────────── */

var REMINDER_SKIP_ = ['Draft', 'Withdrawn', 'Visa Approved', 'Visa Rejected'];

// Who would get a reminder today, and why. Used by the weekly job and the dashboard.
function reminderList_() {
  var docs = rows_('docs');
  var byClient = {};
  docs.forEach(function (d) { (byClient[d.clientId] = byClient[d.clientId] || []).push(d); });
  var now = Date.now();
  return rows_('clients').map(function (c) {
    if (REMINDER_SKIP_.indexOf(c.status) >= 0 || !c.submittedAt) return null;
    var days = (now - new Date(c.submittedAt).getTime()) / 86400000;
    var balance = totalEgp_(c) - num_(c.paidEgp);
    var unpaid = c.payMethod !== 'euro' && c.paymentStatus !== 'Paid in Full' && balance > 1 && days >= 7;
    var missing = days >= 3 ? missingDocs_(c, byClient[c.id] || []) : [];
    if (!unpaid && !missing.length) return null;
    return { c: c, due: unpaid ? fmtEgp_(balance) : '', missing: missing };
  }).filter(Boolean);
}

// Runs every Monday (installTriggers). Each client gets at most one reminder a week.
function sendReminders(force) {
  var s = settings_();
  if (s.autoReminders === 'off' && force !== true) return 0;
  var sent = 0;
  var week = 6 * 86400000;
  reminderList_().forEach(function (r) {
    if (sent >= 80) return;  // stay well inside Gmail's daily limit
    var c = r.c;
    if (c.lastReminder && Date.now() - new Date(c.lastReminder).getTime() < week) return;
    var m = message_(c, 'reminder', { id: c.id, due: r.due, instapay: s.instapayUrl, missing: r.missing });
    if (sendMail_(c, m, true) === 'sent') {
      sent++;
      withLock_(function () {
        update_('clients', c.id, { lastReminder: now_() });
        addNoteRow_(c.id, 'system', 'Reminder email sent' + (r.due ? ' (payment open: ' + r.due + ')' : '') + (r.missing.length ? ' (' + r.missing.length + ' documents missing)' : '') + '.');
      });
    }
  });
  PropertiesService.getScriptProperties().setProperty('LAST_REMINDERS', now_() + '|' + sent);
  return sent;
}

/* ───────────────────────── v2.2: weekly backup ───────────────────────── */

// Runs every Sunday (installTriggers). Keeps the 12 newest copies of the database.
function weeklyBackup() {
  var props = PropertiesService.getScriptProperties();
  var folder = null;
  if (props.getProperty('BACKUP_FOLDER_ID')) {
    try { folder = DriveApp.getFolderById(props.getProperty('BACKUP_FOLDER_ID')); } catch (e) { folder = null; }
  }
  if (!folder) {
    folder = DriveApp.getFolderById(prop_('ROOT_FOLDER_ID')).createFolder('_database backups');
    props.setProperty('BACKUP_FOLDER_ID', folder.getId());
  }
  var name = 'Via Italia database backup ' + now_().slice(0, 10);
  DriveApp.getFileById(prop_('SPREADSHEET_ID')).makeCopy(name, folder);
  var files = [];
  var it = folder.getFiles();
  while (it.hasNext()) files.push(it.next());
  files.sort(function (a, b) { return b.getDateCreated().getTime() - a.getDateCreated().getTime(); });
  files.slice(12).forEach(function (f) { f.setTrashed(true); });
  props.setProperty('LAST_BACKUP', now_() + '|' + name);
  return name;
}

/* ───────────────────────── v2.2: automation (run installTriggers once from the editor) ───────────────────────── */

var JOBS_ = ['sendQueuedEmails', 'sendReminders', 'weeklyBackup'];

function installTriggers() {
  ScriptApp.getProjectTriggers().forEach(function (t) {
    if (JOBS_.indexOf(t.getHandlerFunction()) >= 0) ScriptApp.deleteTrigger(t);
  });
  ScriptApp.newTrigger('sendQueuedEmails').timeBased().everyMinutes(10).create();
  ScriptApp.newTrigger('sendReminders').timeBased().onWeekDay(ScriptApp.WeekDay.MONDAY).atHour(10).create();
  ScriptApp.newTrigger('weeklyBackup').timeBased().onWeekDay(ScriptApp.WeekDay.SUNDAY).atHour(3).create();
  var msg = 'Automatic jobs installed: grouped emails every 10 minutes, reminders on Mondays, backups on Sundays.';
  Logger.log(msg);
  return msg;
}

function adminAutomation_(req) {
  requireAdmin_(req);
  var jobs = [];
  try { jobs = ScriptApp.getProjectTriggers().map(function (t) { return t.getHandlerFunction(); }); } catch (e) { jobs = []; }
  var lb = String(prop_('LAST_BACKUP') || '').split('|');
  var lr = String(prop_('LAST_REMINDERS') || '').split('|');
  var folderId = prop_('BACKUP_FOLDER_ID');
  var quota = null;
  try { quota = MailApp.getRemainingDailyQuota(); } catch (e) { quota = null; }
  return {
    jobs: JOBS_.map(function (j) { return { name: j, active: jobs.indexOf(j) >= 0 }; }),
    lastBackup: lb[0] || '', lastBackupName: lb[1] || '',
    backupFolderUrl: folderId ? 'https://drive.google.com/drive/folders/' + folderId : '',
    lastReminders: lr[0] || '', lastRemindersSent: lr[1] || '',
    reminderPreview: reminderList_().filter(function (r) { return !r.c.lastReminder || Date.now() - new Date(r.c.lastReminder).getTime() >= 6 * 86400000; }).map(function (r) { return { id: r.c.id, name: r.c.fullName, due: r.due, missing: r.missing.length, lastReminder: r.c.lastReminder }; }),
    emailQuota: quota
  };
}

function adminRunTask_(req) {
  var who = requireAdmin_(req);
  if (req.task === 'backup') return { done: weeklyBackup(), by: who };
  if (req.task === 'reminders') return { done: sendReminders(true), by: who };
  if (req.task === 'emails') return { done: sendQueuedEmails(), by: who };
  throw userError_('Unknown task.');
}

/* ───────────────────────── v2.2: delete a client, monthly report ───────────────────────── */

function adminDeleteClient_(req) {
  var who = requireAdmin_(req);
  if (String(req.confirm || '').trim().toUpperCase() !== String(req.clientId || '').toUpperCase()) throw userError_('Type the client number to confirm.');
  return withLock_(function () {
    var c = mustClient_(req.clientId);
    ['docs', 'payments', 'notes'].forEach(function (key) {
      rows_(key).filter(function (r) { return r.clientId === c.id; })
        .sort(function (a, b) { return b._row - a._row; })
        .forEach(function (r) { deleteRow_(key, r); });
    });
    deleteRow_('clients', find_('clients', c.id));
    if (c.folderId) { try { DriveApp.getFolderById(c.folderId).setTrashed(true); } catch (e) { /* already gone */ } }
    console.log('Client ' + c.id + ' deleted by ' + who);
    return { deleted: c.id };
  });
}

function adminReport_(req) {
  requireAdmin_(req);
  return {
    clients: rows_('clients').filter(function (c) { return c.status !== 'Draft'; }).map(function (c) {
      return { id: c.id, submittedAt: c.submittedAt || c.created, services: splitList_(c.services), package: c.package, payMethod: c.payMethod || '', status: c.status, totalEgp: totalEgp_(c) };
    }),
    payments: rows_('payments').map(function (p) {
      return { clientId: p.clientId, date: p.date, currency: p.currency, amount: num_(p.amount), egpAmount: paymentEgp_(p), method: p.method };
    })
  };
}
