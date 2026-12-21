/*
 * Preview-only stand-ins for the Google services the backend uses
 * (SpreadsheetApp, DriveApp, CacheService, …). They let backend/Code.js run
 * unchanged inside the browser, storing everything in localStorage.
 * Never loaded when VI_CONFIG.API_URL is set.
 */
(function () {
  'use strict';

  function sha256Bytes(bytes) {
    var K = [0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
      0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
      0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
      0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
      0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
      0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
      0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
      0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2];
    var H = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];
    var l = bytes.length;
    var withPad = ((l + 9 + 63) >> 6) << 6;
    var m = new Uint8Array(withPad);
    m.set(bytes);
    m[l] = 0x80;
    var bits = l * 8;
    m[withPad - 4] = bits >>> 24; m[withPad - 3] = bits >>> 16; m[withPad - 2] = bits >>> 8; m[withPad - 1] = bits;
    m[withPad - 5] = Math.floor(l / 0x20000000) & 255;
    var w = new Int32Array(64);
    for (var off = 0; off < withPad; off += 64) {
      for (var i = 0; i < 16; i++) w[i] = (m[off + i * 4] << 24) | (m[off + i * 4 + 1] << 16) | (m[off + i * 4 + 2] << 8) | m[off + i * 4 + 3];
      for (i = 16; i < 64; i++) {
        var a = w[i - 15], b = w[i - 2];
        var s0 = ((a >>> 7) | (a << 25)) ^ ((a >>> 18) | (a << 14)) ^ (a >>> 3);
        var s1 = ((b >>> 17) | (b << 15)) ^ ((b >>> 19) | (b << 13)) ^ (b >>> 10);
        w[i] = (w[i - 16] + s0 + w[i - 7] + s1) | 0;
      }
      var A = H[0], B = H[1], C = H[2], D = H[3], E = H[4], F = H[5], G = H[6], Hh = H[7];
      for (i = 0; i < 64; i++) {
        var S1 = ((E >>> 6) | (E << 26)) ^ ((E >>> 11) | (E << 21)) ^ ((E >>> 25) | (E << 7));
        var ch = (E & F) ^ (~E & G);
        var t1 = (Hh + S1 + ch + K[i] + w[i]) | 0;
        var S0 = ((A >>> 2) | (A << 30)) ^ ((A >>> 13) | (A << 19)) ^ ((A >>> 22) | (A << 10));
        var maj = (A & B) ^ (A & C) ^ (B & C);
        var t2 = (S0 + maj) | 0;
        Hh = G; G = F; F = E; E = (D + t1) | 0; D = C; C = B; B = A; A = (t1 + t2) | 0;
      }
      H[0] = (H[0] + A) | 0; H[1] = (H[1] + B) | 0; H[2] = (H[2] + C) | 0; H[3] = (H[3] + D) | 0;
      H[4] = (H[4] + E) | 0; H[5] = (H[5] + F) | 0; H[6] = (H[6] + G) | 0; H[7] = (H[7] + Hh) | 0;
    }
    var out = [];
    H.forEach(function (h) { out.push(h >>> 24 & 255, h >>> 16 & 255, h >>> 8 & 255, h & 255); });
    return out;
  }

  function signed(arr) {
    var out = new Array(arr.length);
    for (var i = 0; i < arr.length; i++) out[i] = arr[i] > 127 ? arr[i] - 256 : arr[i];
    return out;
  }
  function b64ToBytes(s) {
    var bin = atob(s);
    var out = new Array(bin.length);
    for (var i = 0; i < bin.length; i++) { var c = bin.charCodeAt(i); out[i] = c > 127 ? c - 256 : c; }
    return out;
  }
  function bytesToB64(bytes) {
    var parts = [];
    for (var i = 0; i < bytes.length; i += 0x8000) {
      var slice = bytes.slice(i, i + 0x8000).map(function (b) { return b & 255; });
      parts.push(String.fromCharCode.apply(null, slice));
    }
    return btoa(parts.join(''));
  }
  function utf8(s) { return Array.prototype.slice.call(new TextEncoder().encode(s)); }

  function createEnv(storeKey) {
    var db;
    try { db = JSON.parse(localStorage.getItem(storeKey) || 'null'); } catch (e) { db = null; }
    db = db || { props: {}, books: {}, drive: {}, cache: {}, seq: 1 };
    var saveTimer = null;

    function persist() {
      clearTimeout(saveTimer);
      saveTimer = setTimeout(function () {
        try { localStorage.setItem(storeKey, JSON.stringify(db)); }
        catch (e) {
          // Storage full: keep large files only in memory for this visit.
          var slim = JSON.parse(JSON.stringify(db));
          Object.keys(slim.drive).forEach(function (id) {
            var f = slim.drive[id];
            if (f.data && f.data.length > 150000) { f.data = null; f.lost = true; }
          });
          try { localStorage.setItem(storeKey, JSON.stringify(slim)); } catch (e2) { /* give up quietly */ }
        }
      }, 60);
    }
    function uid() { db.seq++; return 'm' + Date.now().toString(36) + db.seq.toString(36) + Math.random().toString(36).slice(2, 8); }

    /* ── Spreadsheet ── */
    function Range(book, sheetName, r, c, nr, nc) {
      var rows = function () { return book.sheets[sheetName]; };
      this.getDisplayValues = function () {
        var out = [];
        for (var i = 0; i < nr; i++) {
          var row = rows()[r - 1 + i] || [];
          var o = [];
          for (var j = 0; j < nc; j++) {
            var v = row[c - 1 + j];
            o.push(v == null ? '' : String(v).replace(/^'/, ''));
          }
          out.push(o);
        }
        return out;
      };
      this.getValues = this.getDisplayValues;
      this.setValues = function (vals) {
        var data = rows();
        for (var i = 0; i < nr; i++) {
          while (data.length < r + i) data.push([]);
          for (var j = 0; j < nc; j++) data[r - 1 + i][c - 1 + j] = vals[i][j] == null ? '' : String(vals[i][j]);
        }
        persist();
        return this;
      };
      this.setNumberFormat = function () { return this; };
      this.setFontWeight = function () { return this; };
      this.setBackground = function () { return this; };
    }
    function Sheet(book, name) {
      this.getName = function () { return name; };
      this.getLastRow = function () {
        var d = book.sheets[name];
        for (var i = d.length; i > 0; i--) if ((d[i - 1] || []).some(function (v) { return v !== '' && v != null; })) return i;
        return 0;
      };
      this.getMaxRows = function () { return Math.max(1000, book.sheets[name].length); };
      this.getRange = function (r, c, nr, nc) { return new Range(book, name, r, c, nr || 1, nc || 1); };
      this.setFrozenRows = function () { return this; };
      this.getMaxColumns = function () { return 1000; };
      this.insertColumnsAfter = function () { return this; };
      this.deleteRow = function (r) { book.sheets[name].splice(r - 1, 1); persist(); };
    }
    function Spreadsheet(id) {
      var book = db.books[id];
      this.getId = function () { return id; };
      this.getUrl = function () { return '(preview database ' + id + ')'; };
      this.getSheetByName = function (n) { return book.sheets[n] ? new Sheet(book, n) : null; };
      this.insertSheet = function (n) { book.sheets[n] = []; persist(); return new Sheet(book, n); };
    }
    var SpreadsheetApp = {
      create: function (name) { var id = uid(); db.books[id] = { name: name, sheets: {} }; persist(); return new Spreadsheet(id); },
      openById: function (id) { if (!db.books[id]) throw new Error('No spreadsheet ' + id); return new Spreadsheet(id); }
    };

    /* ── Drive ── */
    function Blob(bytes, mime, name) {
      this.getBytes = function () { return bytes.slice(); };
      this.getContentType = function () { return mime; };
      this.getName = function () { return name; };
      this.setName = function (n) { name = n; return this; };
    }
    function iter(list) {
      var i = 0;
      return { hasNext: function () { return i < list.length; }, next: function () { return list[i++]; } };
    }
    function File(id) {
      var f = function () { return db.drive[id]; };
      this.getId = function () { return id; };
      this.getName = function () { return f().name; };
      this.setName = function (n) { f().name = n; persist(); return this; };
      this.getSize = function () { return f().size; };
      this.getMimeType = function () { return f().mime; };
      this.setTrashed = function (t) { f().trashed = !!t; if (t) f().data = null; persist(); return this; };
      this.getDateCreated = function () { return new Date(f().created || Date.now()); };
      this.makeCopy = function (n, folder) {
        var nid = uid();
        db.drive[nid] = Object.assign({}, f(), { name: n, parent: folder.getId(), created: new Date().toISOString() });
        persist();
        return new File(nid);
      };
      this.getBlob = function () {
        if (!f().data) throw new Error('This preview file is no longer stored in your browser.');
        return new Blob(b64ToBytes(f().data), f().mime, f().name);
      };
    }
    function Folder(id) {
      this.getId = function () { return id; };
      this.getName = function () { return db.drive[id].name; };
      this.createFolder = function (n) { var nid = uid(); db.drive[nid] = { folder: true, name: n, parent: id }; persist(); return new Folder(nid); };
      this.createFile = function (blob) {
        var nid = uid();
        var bytes = blob.getBytes();
        db.drive[nid] = { name: blob.getName(), mime: blob.getContentType(), size: bytes.length, data: bytesToB64(bytes), parent: id, created: new Date().toISOString() };
        persist();
        return new File(nid);
      };
      this.setTrashed = function (t) { db.drive[id].trashed = !!t; persist(); return this; };
      this.getFiles = function () {
        return iter(Object.keys(db.drive).filter(function (k) {
          var f = db.drive[k];
          return !f.folder && !f.trashed && f.parent === id;
        }).map(function (k) { return new File(k); }));
      };
      this.getFilesByName = function (n) {
        return iter(Object.keys(db.drive).filter(function (k) {
          var f = db.drive[k];
          return !f.folder && !f.trashed && f.parent === id && f.name === n;
        }).map(function (k) { return new File(k); }));
      };
    }
    var DriveApp = {
      createFolder: function (n) { var id = uid(); db.drive[id] = { folder: true, name: n, parent: null }; persist(); return new Folder(id); },
      getFolderById: function (id) { if (!db.drive[id] || !db.drive[id].folder) throw new Error('No folder'); return new Folder(id); },
      getFileById: function (id) {
        // The database spreadsheet is a Drive file too (used by the weekly backup).
        if (db.books[id] && !db.drive[id]) { db.drive[id] = { name: db.books[id].name, mime: 'application/vnd.google-apps.spreadsheet', size: 0, data: null, parent: null, created: new Date().toISOString() }; }
        if (!db.drive[id] || db.drive[id].folder) throw new Error('No file');
        return new File(id);
      }
    };

    /* ── Small services ── */
    var Utilities = {
      DigestAlgorithm: { SHA_256: 'SHA_256' },
      Charset: { UTF_8: 'UTF_8' },
      computeDigest: function (alg, s) { return signed(sha256Bytes(typeof s === 'string' ? utf8(s) : s.map(function (b) { return b & 255; }))); },
      base64Decode: function (s) { return b64ToBytes(s); },
      base64Encode: function (bytes) { return bytesToB64(bytes); },
      newBlob: function (bytes, mime, name) { return new Blob(bytes, mime, name); },
      getUuid: function () { return crypto.randomUUID ? crypto.randomUUID() : (uid() + uid()).slice(0, 36); }
    };
    var cache = {
      get: function (k) { var e = db.cache[k]; if (!e) return null; if (e.exp < Date.now()) { delete db.cache[k]; persist(); return null; } return e.v; },
      put: function (k, v, sec) { db.cache[k] = { v: String(v), exp: Date.now() + (sec || 600) * 1000 }; persist(); },
      remove: function (k) { delete db.cache[k]; persist(); }
    };
    var props = {
      getProperty: function (k) { return k in db.props ? db.props[k] : null; },
      setProperty: function (k, v) { db.props[k] = String(v); persist(); return props; },
      deleteProperty: function (k) { delete db.props[k]; persist(); return props; }
    };
    var services = {
      SpreadsheetApp: SpreadsheetApp,
      DriveApp: DriveApp,
      Utilities: Utilities,
      CacheService: { getScriptCache: function () { return cache; } },
      PropertiesService: { getScriptProperties: function () { return props; } },
      LockService: { getScriptLock: function () { return { waitLock: function () {}, releaseLock: function () {} }; } },
      ContentService: {
        MimeType: { JSON: 'JSON' },
        createTextOutput: function (s) { return { setMimeType: function () { return this; }, getContent: function () { return s; } }; }
      },
      Logger: { log: function (m) { console.info('[backend]', m); } },
      // Preview: emails are not sent, they are kept in the browser (window.VIPreviewMail) and logged.
      MailApp: {
        sendEmail: function (o) {
          db.mail = db.mail || [];
          db.mail.push({ to: o.to, subject: o.subject, body: o.body, at: new Date().toISOString() });
          persist();
          console.info('[preview email] to ' + o.to + ': ' + o.subject + '\n' + o.body);
        },
        getRemainingDailyQuota: function () { return 100 - (db.mail || []).length % 100; }
      },
      ScriptApp: {
        WeekDay: { MONDAY: 'MONDAY', SUNDAY: 'SUNDAY' },
        getProjectTriggers: function () { return (db.triggers || []).map(function (h) { return { getHandlerFunction: function () { return h; } }; }); },
        deleteTrigger: function (t) { db.triggers = (db.triggers || []).filter(function (h) { return h !== t.getHandlerFunction(); }); persist(); },
        newTrigger: function (h) {
          var b = { timeBased: function () { return b; }, everyMinutes: function () { return b; }, onWeekDay: function () { return b; }, atHour: function () { return b; },
            create: function () { db.triggers = (db.triggers || []).concat(h); persist(); } };
          return b;
        }
      },
      console: console
    };
    return { services: services, db: db, persist: persist, flush: function () { clearTimeout(saveTimer); try { localStorage.setItem(storeKey, JSON.stringify(db)); } catch (e) { persist(); } } };
  }

  /** Loads backend/Code.js into an isolated scope wired to the stand-in services. */
  function loadBackend(code, env) {
    var names = Object.keys(env.services);
    var exportsList = ['doPost', 'setup', 'COLS', 'APP', 'sendQueuedEmails', 'sendReminders', 'weeklyBackup', 'installTriggers'];
    var factory = new Function(names.join(','), code + '\n;return {' + exportsList.map(function (n) { return n + ':' + n; }).join(',') + '};');
    return factory.apply(null, names.map(function (n) { return env.services[n]; }));
  }

  window.GasMock = { createEnv: createEnv, loadBackend: loadBackend, bytesToB64: bytesToB64 };
})();
