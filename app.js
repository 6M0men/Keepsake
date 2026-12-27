/* Keepsake — plain JS, no framework.
   Two places to keep links:
     local  -> on this phone only (localStorage)
     cloud  -> the "Keepsake" Google Sheet, through the Apps Script web app
   Folders are never hardcoded: they come from the Sheet's Folders tab, or from
   the phone's own folder list in local mode. */
(function () {
  'use strict';

  var CFG = {
    endpoint: 'https://script.google.com/macros/s/AKfycbyLzp1SdEmFlm2uV_69VgX9dJs5juGuM_i0YQIgMTNb3RWHxpCAELZkZVBQ4ywjuAvLvw/exec',
    version: 3
  };

  var LS = {
    key: 'ks.key', api: 'ks.api', cache: 'ks.cache',
    mode: 'ks.mode', lang: 'ks.lang', local: 'ks.local', token: 'ks.token', email: 'ks.email'
  };

  var CATEGORY_SEED = ['Article', 'Video', 'Docs', 'Code', 'Tool', 'Recipe', 'Playlist', 'Idea'];
  var DEFAULT_FOLDERS = ['AI', 'تعلّم وكورسات', 'سايبر وسيرفرات', 'شغل', 'ترفيه'];

  var STR = {
    ar: {
      search: 'ابحث في روابطك', all: 'الكل',
      emptyTitle: 'لسه مفيش حاجة محفوظة', emptySub: 'شارك أي صفحة على Keepsake من أي تطبيق، أو اضغط + والصق لينك',
      nothingHere: 'مفيش حاجة هنا', nothingHereSub: 'جرّب فولدر تاني أو ابحث',
      saveLink: 'احفظ لينك', editLink: 'تعديل اللينك', fetch: 'اقرأ الصفحة', reading: 'بنقرا الصفحة…',
      folder: 'الفولدر', category: 'التصنيف', newFolder: 'فولدر جديد', newCategory: 'تصنيف جديد',
      why: 'ليه حفظته؟', whyPh: 'السبب اللي هتحتاجه بعدين',
      title: 'العنوان', titlePh: 'بنقراه من الصفحة', addNote: '+ ضيف ملاحظة', notes: 'ملاحظات',
      save: 'حفظ', saving: 'بنحفظ…', saved: 'اتحفظ', deleted: 'اتمسح',
      delete: 'امسح', deleteConfirm: 'تمسح اللينك ده من Keepsake؟',
      openLink: 'افتح اللينك', edit: 'تعديل', untitled: 'بدون عنوان',
      settings: 'الإعدادات',
      firstTitle: 'روابطك تتحفظ فين؟', firstSub: 'تقدر تبدأ تحفظ في عشر ثواني.',
      firstNote: 'تقدر تغيّر ده بعدين من زرار الإعدادات.',
      useKey: 'عندي مفتاح', moveAsk: 'تنقل {n} لينك من التلفون للشيت؟', moveDone: 'اتنقلوا للشيت',
      localTitle: 'على التلفون ده', localSub: 'من غير حساب ومن غير أي إعداد. روابطك تفضل على تلفونك.',
      cloudTitle: 'في Google Sheet بتاعي', cloudSub: 'الصق مفتاح مرة واحدة، وروابطك تظهر كمان في شيت.',
      keyLabel: 'المفتاح', keyPh: 'الصق المفتاح',
      keyHelp: 'الصق المفتاح اللي بيطلع من مشروع Apps Script بتاعك. بيتحفظ على التليفون ده بس.',
      connect: 'اتصال', connected: 'اتوصل',
      keyRefused: 'المفتاح اترفض. افتح الإعدادات والصقه تاني.',
      linkFirst: 'الصق لينك الأول.', serverSlow: 'السيرفر اتأخر. جرّب تاني.',
      badReply: 'السيرفر رد بحاجة غريبة. بص على الإعدادات.',
      offline: 'مفيش نت — بنعرض اللي محفوظ على التلفون.',
      export: 'نسخة احتياطية', import: 'استرجاع نسخة', language: 'اللغة',
      mode: 'التخزين', modeLocal: 'على التلفون ده', modeCloud: 'Google Sheet',
      stats: '{n} لينك · {f} فولدر',
      importConfirm: 'نضيف {n} لينك لـ Keepsake؟', importDone: 'اتضافوا', importing: 'بنضيف {n} لينك…',
      importNone: 'مفيش روابط في الملف ده', importBad: 'الملف ده مقروءش',
      saveFailed: 'محصلش حفظ. جرّب تاني.', localNote: 'روابطك محفوظة على التلفون ده لوحده.',
      updated: 'اتحدّث', refresh: 'تحديث',
      tabLinks: 'الروابط', tabFolders: 'الفولدرات', tabSettings: 'الإعدادات',
      foldersTitle: 'الفولدرات', folderEmpty: 'مفيش فولدرات لسه',
      photoBtn: 'صورة من التلفون', photoBusy: 'بنجهّز الصورة…', photoBig: 'الصورة دي مش راضية تتصغّر. جرّب صورة تانية.',
      photoOldApp: 'النسخة دي من التطبيق مش بتفتح صور التلفون. نزّل آخر نسخة من keepsake.apk.',
      movedIn: 'نقلنا {n} لينك من الشيت القديم للشيت الجديد.',
      fellBack: 'بنعرض الشيت القديم لحد ما نصلح ده.',
      savedIn: 'اتحفظ في {f}', savedHere: 'اتحفظ', undo: 'تراجع', undone: 'اتشال',
      googleTitle: 'بحساب Google', googleSub: 'شيت في Drive بتاعك، ومن غير أي مفتاح.',
      signInGoogle: 'سجّل الدخول بجوجل', signedInAs: 'مسجّل بجوجل: {e}', notSignedIn: 'مش مسجّل بجوجل.',
      signInAgain: 'سجّل الدخول من جديد', signOut: 'تسجيل الخروج',
      pickSheetTitle: 'فيه أكتر من شيت Keepsake',
      pickSheetSub: 'اختار اللي التطبيق يستخدمه. مش بنمسح ولا بنغيّر التاني.',
      pickSheetNote: 'لو مش متأكد، اللي فوق هو الأحدث تعديلًا.',
      sheetMeta: '{n} لينك · آخر تعديل {d}', sheetEmpty: 'فاضي',
      stateSignedOut: 'مش مسجّل بجوجل — روابطك مش هتظهر غير لما تسجّل الدخول.',
      stateSignedIn: 'مسجّل بجوجل: {e}',
      refreshing: 'بنجدّد الدخول…',
      connecting: 'بنجهّز الشيت…', signFailed: 'مقدرناش نسجّل الدخول. جرّب تاني.',
      noAccount: 'مفيش حساب Google متسجل على التلفون. ضيفه من إعدادات التلفون ← الحسابات، وبعدين اضغط Google تاني.',
      noPlay: 'التلفون ده مفيهوش Google Play services، أو نسخته قديمة، فمش قادرين نفتح تسجيل الدخول من جوه التطبيق.',
      signCancel: 'اتلغى تسجيل الدخول. اضغط Google لما تكون جاهز.',
      sessionEnded: 'الجلسة خلصت. اضغط Google تاني.',
      sheetReady: 'الشيت جاهز', sheetFail: 'الشيت مش راضي يتفتح. جرّب تاني.'
    },
    en: {
      search: 'Search your links', all: 'All',
      emptyTitle: 'Nothing saved yet', emptySub: 'Share a page to Keepsake from any app, or tap + and paste a link',
      nothingHere: 'Nothing here', nothingHereSub: 'Try another folder or search',
      saveLink: 'Save a link', editLink: 'Edit link', fetch: 'Fetch', reading: 'Reading the page…',
      folder: 'Folder', category: 'Category', newFolder: 'New folder', newCategory: 'New category',
      why: 'Why I saved it', whyPh: "The reason you'll want this later",
      title: 'Title', titlePh: 'Read from the page', addNote: '+ Add a note', notes: 'Notes',
      save: 'Save', saving: 'Saving…', saved: 'Saved', deleted: 'Deleted',
      delete: 'Delete', deleteConfirm: 'Delete this link from Keepsake?',
      openLink: 'Open link', edit: 'Edit', untitled: 'Untitled',
      settings: 'Settings',
      firstTitle: 'Where should your links live?', firstSub: 'You can start saving in ten seconds.',
      firstNote: 'You can change this later from the settings gear.',
      useKey: 'I have a key', moveAsk: 'Move {n} links from this phone into the sheet?', moveDone: 'Moved to the sheet',
      localTitle: 'On this phone', localSub: 'No account, nothing to set up. Your links stay on this phone.',
      cloudTitle: 'In my own Google Sheet', cloudSub: 'Paste a key once, and your links show up in a spreadsheet too.',
      keyLabel: 'Key', keyPh: 'Paste the key',
      keyHelp: 'Paste the key from your Apps Script project. It is kept on this phone only.',
      connect: 'Connect', connected: 'Connected',
      keyRefused: 'That key was refused. Open Settings and paste it again.',
      linkFirst: 'Paste a link first.', serverSlow: 'The server took too long. Try again.',
      badReply: 'The server sent something unexpected. Check Settings.',
      offline: 'Offline — showing the links saved on this phone.',
      export: 'Export backup', import: 'Import backup', language: 'Language',
      mode: 'Storage', modeLocal: 'On this phone', modeCloud: 'Google Sheet',
      stats: '{n} links · {f} folders',
      importConfirm: 'Add {n} links to Keepsake?', importDone: 'Imported', importing: 'Importing {n} links…',
      importNone: 'No links found in that file', importBad: 'That file could not be read',
      saveFailed: 'That did not save. Try again.', localNote: 'Your links are saved on this phone only.',
      updated: 'Updated', refresh: 'Refresh',
      tabLinks: 'Links', tabFolders: 'Folders', tabSettings: 'Settings',
      foldersTitle: 'Folders', folderEmpty: 'No folders yet',
      photoBtn: 'Photo from phone', photoBusy: 'Preparing the photo…', photoBig: 'That photo will not shrink. Try another one.',
      photoOldApp: 'This build of the app cannot open your photos. Install the latest keepsake.apk.',
      movedIn: 'Moved {n} links from the old sheet into the new one.',
      fellBack: 'Showing the old sheet until this is fixed.',
      savedIn: 'Saved to {f}', savedHere: 'Saved', undo: 'Undo', undone: 'Removed',
      googleTitle: 'With a Google account', googleSub: 'A Sheet in your own Drive, no key at all.',
      signInGoogle: 'Sign in with Google', signedInAs: 'Signed in with Google: {e}', notSignedIn: 'Not signed in with Google.',
      signInAgain: 'Sign in again', signOut: 'Sign out',
      pickSheetTitle: 'More than one Keepsake sheet',
      pickSheetSub: 'Pick the one the app should use. The other is left alone, not deleted.',
      pickSheetNote: 'If you are unsure, the newest one is first.',
      sheetMeta: '{n} links · last changed {d}', sheetEmpty: 'empty',
      stateSignedOut: 'Not signed in with Google — your links cannot load until you do.',
      stateSignedIn: 'Signed in with Google: {e}',
      refreshing: 'Refreshing the sign-in…',
      connecting: 'Setting up the sheet…', signFailed: 'Sign-in did not work. Try again.',
      noAccount: 'No Google account is added to this phone. Add one in the phone settings, then tap Google again.',
      noPlay: 'This phone has no Google Play services, or an old copy, so sign-in cannot open inside the app.',
      signCancel: 'Sign-in was cancelled. Tap Google when you are ready.',
      sessionEnded: 'The session ended. Tap Google again.',
      sheetReady: 'Your sheet is ready', sheetFail: 'That sheet would not open. Try again.'
    }
  };

  var lang = 'ar';
  function t(k) { return (STR[lang] && STR[lang][k]) || STR.en[k] || k; }
  function fmt(s, vars) {
    return String(s).replace(/\{(\w+)\}/g, function (m, k) { return vars && vars[k] != null ? vars[k] : m; });
  }

  var state = { items: [], folders: [], folder: 'all', q: '', offline: false, editing: null, viewing: null, shared: '', view: 'home', capture: null, customImage: '' };
  var syncing = false;
  var lastSyncAt = 0;

  function signature() {
    return state.items.map(function (i) {
      return [i.row, i.title || '', i.folder || '', i.category || '', i.image ? 1 : 0, i.why || '', i.notes || ''].join(':');
    }).join('|') + '#' + state.folders.join('|');
  }

  /* ---------- helpers ---------- */
  function $(s) { return document.querySelector(s); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function ls(k, v) {
    try {
      if (v === undefined) return localStorage.getItem(k);
      if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v);
    } catch (e) { /* private mode */ }
    return null;
  }
  function host(u) {
    try { return new URL(u).hostname.replace(/^www\./, ''); } catch (e) { return ''; }
  }
  function favicon(u) {
    var h = host(u);
    return h ? 'https://www.google.com/s2/favicons?domain=' + encodeURIComponent(h) + '&sz=128' : '';
  }
  /* a photo from the phone is already small; only web images get re-sized */
  function coverSrc(it) {
    if (!it || !it.image) return '';
    return /^data:/i.test(it.image) ? it.image : small(it.image);
  }
  function small(img) {
    if (!img || !/^https?:\/\//i.test(img)) return '';
    return 'https://images.weserv.nl/?url=' + encodeURIComponent(img.replace(/^https?:\/\//, '')) +
      '&w=400&fit=cover&output=webp&q=72';
  }
  function hash(s) {
    var h = 0; s = String(s);
    for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
    return h;
  }
  function hue(u) { return 190 + (hash(u) % 95); }
  function ratio(u) { return [1.34, 1.0, 1.16, 0.88][hash(u) % 4]; }
  function toast(msg) {
    var el = $('#toast');
    el.textContent = msg;
    el.hidden = false;
    clearTimeout(el._h);
    el._h = setTimeout(function () { el.hidden = true; }, 2600);
  }
  function banner(msg) {
    var b = $('#banner');
    if (!msg) { b.hidden = true; return; }
    b.textContent = msg;
    b.hidden = false;
  }

  /* ---------- language ---------- */
  function setLang(l, save) {
    lang = l === 'en' ? 'en' : 'ar';
    if (save !== false) ls(LS.lang, lang);
    var html = document.documentElement;
    html.lang = lang;
    html.dir = lang === 'ar' ? 'rtl' : 'ltr';
    document.title = 'Keepsake';
    Array.prototype.forEach.call(document.querySelectorAll('[data-t]'), function (el) {
      el.textContent = t(el.getAttribute('data-t'));
    });
    Array.prototype.forEach.call(document.querySelectorAll('[data-tp]'), function (el) {
      el.setAttribute('placeholder', t(el.getAttribute('data-tp')));
    });
    Array.prototype.forEach.call(document.querySelectorAll('.langbtn'), function (b) {
      b.textContent = lang === 'ar' ? 'EN' : 'ع';
    });
    $('#btnSave').textContent = t('save');
    if (state.items.length || mode()) render();
  }

  /* ---------- storage mode ---------- */
  function mode() { return ls(LS.mode) || ''; }
  function isLocal() { return mode() === 'local'; }
  function isSheet() { return mode() === 'gsheet'; }
  function bridge() { return window.KeepsakeNative || null; }
  function canSignIn() { return !!(bridge() && bridge().google); }

  function localGet() {
    try {
      var d = JSON.parse(ls(LS.local) || 'null');
      if (!d || !Array.isArray(d.items)) d = { items: [], seq: 1, folders: [] };
      if (!Array.isArray(d.folders) || !d.folders.length) d.folders = DEFAULT_FOLDERS.slice();
      if (!d.seq) d.seq = d.items.length + 1;
      return d;
    } catch (e) { return { items: [], seq: 1, folders: DEFAULT_FOLDERS.slice() }; }
  }
  function localPut(d) { ls(LS.local, JSON.stringify(d)); }

  /* ---------- backend ---------- */
  function endpoint() {
    var local = location.hostname === 'localhost' || location.hostname === '127.0.0.1';
    return ls(LS.api) || (local ? '/api' : CFG.endpoint);
  }
  function key() { return ls(LS.key) || ''; }

  function api(action, data) {
    if (isLocal()) return localApi(action, data);
    if (isSheet()) return sheetApi(action, data);
    var body = Object.assign({ k: key(), action: action }, data || {});
    var ctl = new AbortController();
    var timer = setTimeout(function () { ctl.abort(); }, 25000);
    return fetch(endpoint(), {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(body),
      redirect: 'follow',
      signal: ctl.signal
    }).then(function (r) { return r.text(); }).then(function (txt) {
      clearTimeout(timer);
      var j;
      try { j = JSON.parse(txt); } catch (e) { throw new Error(t('badReply')); }
      if (j && j.error) {
        throw new Error(j.error === 'unauthorized' ? t('keyRefused') : String(j.error));
      }
      return j;
    }).catch(function (err) {
      clearTimeout(timer);
      if (err && err.name === 'AbortError') throw new Error(t('serverSlow'));
      throw err;
    });
  }

  /* ---------- the same five actions, straight against Google's own APIs ----------
     Used when the person signed in with Google inside the app: the sheet lives in
     their Drive, the app holds only a short-lived token, and there is no key. */
  var gs = { token: '', sheet: '', email: '', busy: null };
  var SHEET_NAME = 'Keepsake';
  var HEAD = ['Date Added', 'Link', 'Title', 'Folder', 'Category', 'Why I Saved It', 'Image URL', 'Notes'];

  function gfetch(url, opt, retried) {
    opt = opt || {};
    opt.headers = Object.assign({ Authorization: 'Bearer ' + gs.token }, opt.headers || {});
    return fetch(url, opt).then(function (r) {
      return r.text().then(function (txt) {
        var j = {};
        try { j = txt ? JSON.parse(txt) : {}; } catch (e) { j = {}; }
        var msg = (j.error && j.error.message) || ('http ' + r.status);
        var e = new Error(r.status === 401 ? 'token' : msg);
        e.status = r.status;
        e.service = msg;
        /* a stale or under-scoped token shows up as a permission refusal */
        if (r.status === 401 || (r.status === 403 && /permission|credential|scope|denied/i.test(msg))) e.token = true;
        if (!r.ok) throw e;
        return j;
      });
    }).catch(function (err) {
      /* An hour-old token is the ordinary reason a call starts failing.
         Fetch a new one silently and try the same request once more. */
      if (retried || !err.token) throw err;
      return withFreshToken().then(function () {
        return gfetch(url, opt, true);
      }).catch(function (rerr) {
        err.refresh = String((rerr && rerr.message) || rerr);
        throw err;
      });
    });
  }

  function addSheetTab(id, title) {
    return gfetch('https://sheets.googleapis.com/v4/spreadsheets/' + id + ':batchUpdate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ requests: [{ addSheet: { properties: { title: title } } }] })
    });
  }

  /* Adopt a sheet the app already owns, never make a second one by accident. */
  function ensureSheet() {
    if (gs.sheet) return Promise.resolve(gs.sheet);
    if (gs.busy) return gs.busy;
    gs.busy = findOwnedSheets()
      .then(function (found) {
        if (!found.length) return createSheet();
        if (found.length === 1) return found[0].id;
        return chooseSheet(found);
      })
      .then(function (id) {
        gs.sheet = id;
        ls('ks.sheetId', id);
        return prepareSheet(id).then(function () { return id; });
      })
      .then(function (id) { gs.busy = null; return id; })
      .catch(function (err) { gs.busy = null; throw err; });
    return gs.busy;
  }

  /* Only the files this app created: drive.file shows nothing else. */
  function findOwnedSheets() {
    var q = encodeURIComponent("name = '" + SHEET_NAME + "' and mimeType = 'application/vnd.google-apps.spreadsheet' and trashed = false");
    return gfetch('https://www.googleapis.com/drive/v3/files?q=' + q +
      '&orderBy=modifiedTime desc&pageSize=10&fields=files(id,name,modifiedTime)')
      .then(function (j) { return (j.files || []).filter(function (f) { return f && f.id; }); })
      .then(function (files) {
        var stored = ls('ks.sheetId');
        if (stored && files.some(function (f) { return f.id === stored; })) {
          /* the app already knows which one it uses - keep it, ask nothing */
          return files.filter(function (f) { return f.id === stored; });
        }
        if (files.length <= 1) return files;
        return Promise.all(files.map(function (f) {
          return countRows(f.id).then(function (n) { f.count = n; return f; });
        }));
      });
  }

  function countRows(id) {
    return gfetch('https://sheets.googleapis.com/v4/spreadsheets/' + id + '/values/Links!A2:B')
      .then(function (j) { return (j.values || []).filter(function (r) { return r && r[1]; }).length; })
      .catch(function () { return 0; });
  }

  function createSheet() {
    return gfetch('https://www.googleapis.com/drive/v3/files', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: SHEET_NAME, mimeType: 'application/vnd.google-apps.spreadsheet' })
    }).then(function (f) { return f.id; });
  }

  function whenText(iso) {
    if (!iso) return '—';
    try {
      return new Date(iso).toLocaleString(lang === 'ar' ? 'ar-EG' : 'en-GB',
        { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
    } catch (e) { return iso.slice(0, 10); }
  }

  function chooseSheet(list) {
    return new Promise(function (resolve) {
      var box = $('#sheetList');
      box.innerHTML = list.map(function (f, i) {
        var n = f.count ? fmt(t('sheetMeta'), { n: f.count, d: whenText(f.modifiedTime) })
                        : fmt(t('sheetMeta'), { n: 0, d: whenText(f.modifiedTime) });
        return '<button type="button" class="choice" data-i="' + i + '"><b><bdi>' + esc(f.name) +
          '</bdi></b><span><bdi>' + esc(n) + '</bdi></span></button>';
      }).join('');
      box.onclick = function (e) {
        var b = e.target.closest('[data-i]');
        if (!b) return;
        if ($('#pickSheet').open) $('#pickSheet').close();
        resolve(list[Number(b.getAttribute('data-i'))].id);
      };
      if (!$('#pickSheet').open) $('#pickSheet').showModal();
    });
  }

  function prepareSheet(id) {
    return gfetch('https://sheets.googleapis.com/v4/spreadsheets/' + id + '?fields=sheets.properties.title')
      .then(function (info) {
        var have = (info.sheets || []).map(function (s) { return s.properties.title; });
        var work = Promise.resolve();
        if (have.indexOf('Links') < 0) work = work.then(function () { return addSheetTab(id, 'Links'); });
        if (have.indexOf('Folders') < 0) work = work.then(function () { return addSheetTab(id, 'Folders'); });
        return work;
      })
      .then(function () {
        /* never overwrite a header row that is already there */
        return gfetch('https://sheets.googleapis.com/v4/spreadsheets/' + id + '/values/Links!A1:H1')
          .then(function (j) {
            var has = (j.values || []).some(function (r) { return r && r[0]; });
            if (has) return null;
            return gfetch('https://sheets.googleapis.com/v4/spreadsheets/' + id + '/values/Links!A1:H1?valueInputOption=RAW', {
              method: 'PUT',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ values: [HEAD] })
            });
          });
      })
      .then(function () {
        return gfetch('https://sheets.googleapis.com/v4/spreadsheets/' + id + '/values/Folders!A2:A');
      })
      .then(function (j) {
        var rows = (j.values || []).filter(function (r) { return r && r[0]; });
        if (rows.length) return null;
        var values = [['Folder']].concat(DEFAULT_FOLDERS.map(function (f) { return [f]; }));
        return gfetch('https://sheets.googleapis.com/v4/spreadsheets/' + id + '/values/Folders!A1:A?valueInputOption=RAW', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ values: values })
        });
      });
  }

  function sheetRow(row, a) {
    a = a || [];
    return {
      row: row, date: a[0] || '', link: a[1] || '', title: a[2] || '', folder: a[3] || '',
      category: a[4] || '', why: a[5] || '', image: a[6] || '', notes: a[7] || ''
    };
  }
  function sheetValues(it) {
    return [it.date || stamp(), it.link || '', it.title || '', it.folder || '',
      it.category || '', it.why || '', it.image || '', it.notes || ''];
  }
  function rowFromRange(range) {
    var m = String(range || '').match(/![A-Z]+(\d+)/);
    return m ? Number(m[1]) : 0;
  }

  function sheetList() {
    return ensureSheet().then(function (id) {
      return Promise.all([
        gfetch('https://sheets.googleapis.com/v4/spreadsheets/' + id + '/values/Links!A2:H'),
        gfetch('https://sheets.googleapis.com/v4/spreadsheets/' + id + '/values/Folders!A2:A')
      ]);
    }).then(function (both) {
      var rows = both[0].values || [];
      var items = rows.map(function (a, i) { return sheetRow(i + 2, a); })
        .filter(function (it) { return it.link; });
      var folders = (both[1].values || []).map(function (r) { return (r && r[0]) || ''; })
        .filter(Boolean);
      return { items: items, folders: folders };
    });
  }

  function sheetAdd(item) {
    return ensureSheet().then(function (id) {
      var it = Object.assign({}, item, { date: item.date || stamp() });
      return gfetch('https://sheets.googleapis.com/v4/spreadsheets/' + id +
        '/values/Links!A1:H1:append?valueInputOption=RAW&insertDataOption=INSERT_ROWS', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ values: [sheetValues(it)] })
      }).then(function (r) {
        var row = rowFromRange(r.updates && r.updates.updatedRange);
        return { item: Object.assign({}, it, { row: row }) };
      });
    });
  }

  function sheetAddMany(items) {
    var added = [];
    return items.reduce(function (p, item) {
      return p.then(function () { return sheetAdd(item).then(function (j) { added.push(j.item); }); });
    }, Promise.resolve()).then(function () { return { added: added }; });
  }

  function sheetUpdate(row, item) {
    return ensureSheet().then(function (id) {
      var it = Object.assign({}, item, { date: item.date || stamp() });
      return gfetch('https://sheets.googleapis.com/v4/spreadsheets/' + id +
        '/values/Links!A' + row + ':H' + row + '?valueInputOption=RAW', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ values: [sheetValues(it)] })
      }).then(function () { return { item: Object.assign({}, it, { row: row }) }; });
    });
  }

  function sheetDel(row) {
    return ensureSheet().then(function (id) {
      return gfetch('https://sheets.googleapis.com/v4/spreadsheets/' + id +
        '/values/Links!A' + row + ':H' + row + ':clear', { method: 'POST', body: '{}' })
        .then(function () { return { deleted: true }; });
    });
  }

  function sheetMeta(url) {
    var b = bridge();
    if (b && b.meta) {
      try { return Promise.resolve(JSON.parse(b.meta(url))); } catch (e) { return Promise.resolve({}); }
    }
    return Promise.resolve({});
  }

  function sheetApi(action, data) {
    data = data || {};
    var p;
    if (action === 'list') p = sheetList();
    else if (action === 'add') p = sheetAdd(data.item || {});
    else if (action === 'addMany') p = sheetAddMany(data.items || []);
    else if (action === 'update') p = sheetUpdate(Number(data.row), data.item || {});
    else if (action === 'del') p = sheetDel(Number(data.row));
    else if (action === 'meta') p = sheetMeta(data.url);
    else p = Promise.reject(new Error('unknown action'));
    return p.catch(function (err) {
      if (String(err && err.message) === 'token') {
        gs.token = '';
        ls(LS.token, null);
        throw new Error(t('sessionEnded'));
      }
      /* Never strand the person on an empty screen: if the old key store still
         works, go back to it and say why, keeping the real message on record. */
      var detail = (err && err.service) ? err.service : String((err && err.message) || err);
      var stamp = (err && err.status) ? err.status + ' · ' : '';
      ls('ks.lastErr', JSON.stringify({
        at: Date.now(), action: action, status: (err && err.status) || 0,
        msg: detail, refresh: (err && err.refresh) || '', mode: mode()
      }));
      if (key()) {
        /* the old sheet still works, so keep the person's links on screen */
        ls(LS.mode, 'cloud');
        banner(stamp + detail + ' — ' + t('fellBack'));
        return api(action, data);
      }
      throw new Error(stamp + detail);
    });
  }

  /* The wrapper calls this when Google answers. */
  function signError(msg) {
    var box = $('#googleErr');
    if (box) { box.hidden = false; box.textContent = msg; }
    banner(msg);            /* stays on screen after the toast fades */
    toast(msg);
  }

  var tokenWait = null;

  /* Ask the wrapper for a fresh token for the account that already signed in.
     Google's tokens last about an hour, so this runs quietly in the background. */
  function withFreshToken() {
    var b = bridge();
    if (!b || !b.refreshToken) return Promise.reject(new Error('no bridge'));
    return new Promise(function (resolve, reject) {
      tokenWait = { resolve: resolve, reject: reject };
      setTimeout(function () {
        if (tokenWait) { tokenWait.reject(new Error('token timeout')); tokenWait = null; }
      }, 20000);
      try { b.refreshToken(); } catch (e) { tokenWait = null; reject(e); }
    });
  }

  window.ksToken = function (payload) {
    var p = {};
    try { p = JSON.parse(payload); } catch (e) { p = { error: 'bad' }; }
    if (tokenWait) {
      var w = tokenWait; tokenWait = null;
      if (p.token) {
        gs.token = p.token;
        ls(LS.token, p.token);
        if (p.email) { gs.email = p.email; ls(LS.email, p.email); }
        renderGoogleState();
        w.resolve(p.token);
      }
      else w.reject(new Error(p.error || 'no token'));
      return;
    }
    if (p.error === 'no_account') { signError(t('noAccount')); return; }
    if (p.error === 'no_play') { signError(t('noPlay')); return; }
    if (p.error === 'cancelled') { signError(t('signCancel')); return; }
    if (p.error || !p.token) { signError(t('signFailed')); return; }
    if ($('#googleErr')) $('#googleErr').hidden = true;
    gs.token = p.token;
    gs.email = p.email || '';
    gs.sheet = '';
    ls(LS.token, p.token);
    ls(LS.email, gs.email);
    toast(t('connecting'));
    ensureSheet().then(function () {
      return migrateFromKey();
    }).then(function () {
      ls(LS.mode, 'gsheet');
      if ($('#firstrun').open) $('#firstrun').close();
      toast(t('sheetReady'));
      return moveLocalIntoSheet().then(function () { return load(); });
    }).catch(function () { toast(t('sheetFail')); });
  };

  /* links that were kept on the phone before signing in: offer to move them in */
  function moveLocalIntoSheet() {
    var local = localGet();
    var items = (local.items || []).slice();
    if (!items.length) return Promise.resolve();
    if (!confirm(fmt(t('moveAsk'), { n: items.length }))) return Promise.resolve();
    return api('addMany', { items: items }).then(function () {
      localPut({ seq: local.seq, folders: local.folders, items: [] });
      toast(t('moveDone'));
    }).catch(function () { });
  }

  /* His links already exist in the old sheet. A Google-created sheet starts empty,
     and drive.file cannot see the old one, so copy the rows across once. */
  function migrateFromKey() {
    var k = key();
    if (!k) return Promise.resolve();
    return gfetch('https://sheets.googleapis.com/v4/spreadsheets/' + gs.sheet + '/values/Links!A2:H')
      .then(function (j) {
        if ((j.values || []).filter(function (r) { return r && r[1]; }).length) return null;
        return oldRows(k).then(function (rows) {
          if (!rows.length) return null;
          return sheetAddMany(rows).then(function () {
            toast(fmt(t('movedIn'), { n: rows.length }));
          });
        });
      })
      .catch(function () { });
  }

  function oldRows(k) {
    var local = location.hostname === 'localhost' || location.hostname === '127.0.0.1';
    var url = ls(LS.api) || (local ? '/api' : CFG.endpoint);
    return fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ k: k, action: 'list' }),
      redirect: 'follow'
    }).then(function (r) { return r.text(); }).then(function (txt) {
      var j = JSON.parse(txt);
      return (j.items || []).filter(function (it) { return it && it.link; });
    }).catch(function () { return []; });
  }

  /* Exactly two states, everywhere they are shown. */
  function googleState() {
    if (!canSignIn() || !mode() || isLocal() || mode() === 'cloud') return 'none';
    if (isSheet() && (gs.token || gs.email)) return 'in';
    return 'out';
  }

  /* The same two states, written into the empty screen itself. */
  function stateLineHtml() {
    var st = googleState();
    if (st === 'none') return '';
    var txt = st === 'in' ? fmt(t('stateSignedIn'), { e: gs.email || '…' }) : t('stateSignedOut');
    return '<p class="stateLine">' + esc(txt) + '</p>';
  }

  function renderGoogleState() {
    var st = googleState();
    var box = $('#gState');
    if (box) {
      box.hidden = st === 'none';
      $('#gWho').textContent = st === 'in' ? fmt(t('stateSignedIn'), { e: gs.email || '…' }) : t('stateSignedOut');
      $('#btnSignOut').hidden = st !== 'in';
      $('#btnGoogle').hidden = st === 'in';
      $('#btnGoogle').textContent = st === 'in' ? t('signInAgain') : t('signInGoogle');
      $('#btnGoogle').onclick = st === 'in' ? forceSignIn : signInWithGoogle;
    }
    var line = $('#stateLine');
    if (line) {
      var show = st !== 'none' && !state.items.length;
      line.hidden = !show;
      if (show) line.textContent = st === 'in' ? fmt(t('stateSignedIn'), { e: gs.email || '…' }) : t('stateSignedOut');
    }
  }

  function signOutGoogle() {
    ls(LS.token, null); ls(LS.email, null); ls('ks.lastErr', null);
    gs.token = ''; gs.email = ''; gs.sheet = '';
    var b = bridge();
    if (b && b.signOut) { try { b.signOut(); } catch (e) { } }
    ls(LS.mode, 'local');
    if ($('#setup').open) $('#setup').close();
    toast(t('signOut'));
    setTimeout(function () { location.reload(); }, 400);
  }

  /* One tap that throws away the old token and account and asks Google again. */
  function forceSignIn() {
    ls(LS.token, null);
    ls('ks.lastErr', null);
    gs.token = ''; gs.sheet = ''; gs.email = '';
    if ($('#setup').open) $('#setup').close();
    var b = bridge();
    if (!b || !b.google) { toast(t('signFailed')); return; }
    toast(t('connecting'));
    try { b.google(); } catch (e) { toast(t('signFailed')); }
  }

  function signInWithGoogle() {
    var b = bridge();
    if (!b || !b.google) return;
    toast(t('connecting'));
    try { b.google(); } catch (e) { toast(t('signFailed')); }
  }

  function localApi(action, data) {
    return new Promise(function (resolve, reject) {
      var d = localGet();
      data = data || {};
      if (action === 'list') return resolve({ items: d.items, folders: d.folders });
      if (action === 'add') {
        var it = Object.assign({}, data.item);
        it.row = d.seq++;
        it.date = stamp();
        d.items.push(it);
        if (it.folder && d.folders.indexOf(it.folder) < 0) d.folders.push(it.folder);
        localPut(d);
        return resolve({ item: it });
      }
      if (action === 'addMany') {
        (data.items || []).forEach(function (x) {
          var it = Object.assign({}, x);
          it.row = d.seq++;
          it.date = stamp();
          d.items.push(it);
          if (it.folder && d.folders.indexOf(it.folder) < 0) d.folders.push(it.folder);
        });
        localPut(d);
        return resolve({ added: (data.items || []).length });
      }
      if (action === 'update') {
        for (var i = 0; i < d.items.length; i++) {
          if (d.items[i].row === data.row) {
            var next = Object.assign({}, d.items[i], data.item, { row: data.row, date: d.items[i].date });
            d.items[i] = next;
            if (next.folder && d.folders.indexOf(next.folder) < 0) d.folders.push(next.folder);
            localPut(d);
            return resolve({ item: next });
          }
        }
        return reject(new Error('no such row'));
      }
      if (action === 'del') {
        d.items = d.items.filter(function (x) { return x.row !== data.row; });
        localPut(d);
        return resolve({ deleted: true });
      }
      if (action === 'meta') return resolve(metaLocal(data.url));
      reject(new Error('unknown action'));
    });
  }

  function stamp() {
    var d = new Date();
    function p(n) { return (n < 10 ? '0' : '') + n; }
    return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + ' ' + p(d.getHours()) + ':' + p(d.getMinutes());
  }

  /* On the phone the wrapper app reads the page for us (no CORS, no server). */
  function metaLocal(url) {
    var out = { url: url, site: host(url), title: '', image: '', description: '', fetched: false };
    try {
      if (window.KeepsakeNative && window.KeepsakeNative.meta) {
        var raw = window.KeepsakeNative.meta(url);
        if (raw) {
          var m = JSON.parse(raw);
          if (m) {
            out.title = m.title || '';
            out.image = m.image || '';
            out.description = m.description || '';
            out.fetched = !!m.fetched;
          }
        }
      }
    } catch (e) { /* leave it empty */ }
    return out;
  }

  function cacheSave() {
    try { ls(LS.cache, JSON.stringify({ at: Date.now(), items: state.items, folders: state.folders })); } catch (e) {}
  }
  function cacheLoad() {
    try {
      var raw = ls(LS.cache);
      if (!raw) return null;
      var d = JSON.parse(raw);
      if (!Array.isArray(d.items)) return null;
      state.folders = Array.isArray(d.folders) ? d.folders : [];
      return d.items;
    } catch (e) { return null; }
  }

  /* ---------- folders & categories ---------- */
  function folderList() {
    var out = state.folders.slice();
    state.items.forEach(function (it) {
      var f = (it.folder || '').trim();
      if (f && out.indexOf(f) < 0) out.push(f);
    });
    return out;
  }
  function categoryList() {
    var out = CATEGORY_SEED.slice();
    state.items.forEach(function (it) {
      (it.category || '').split(',').forEach(function (c) {
        c = c.trim();
        if (c && out.indexOf(c) < 0) out.push(c);
      });
    });
    return out;
  }

  /* ---------- suggesting a folder and category ---------- */
  var RULES = [
    { f: 'سايبر وسيرفرات', w: ['cybersecurity', 'security', 'cyber', 'hacker', 'hacking', 'hack', 'cve', 'exploit', 'malware', 'phishing', 'vpn', 'firewall', 'linux', 'ubuntu', 'server', 'vps', 'docker', 'kubernetes', 'nginx', 'ssh', 'terminal', 'bash', 'network', 'networking', 'dns', 'hosting', 'github', 'gitlab', 'pentest', 'kali', 'wireshark', 'blue team', 'red team', 'أمن', 'اختراق', 'سيرفر', 'ثغرة', 'شبكات'] },
    { f: 'AI', w: ['artificial intelligence', 'chatgpt', 'openai', 'claude', 'gemini', 'llm', 'gpt', 'prompt', 'midjourney', 'stable diffusion', 'huggingface', 'hugging face', 'machine learning', 'deep learning', 'neural', 'copilot', 'ai', 'ذكاء اصطناعي', 'شات جي بي تي'] },
    { f: 'شغل', w: ['job', 'jobs', 'hiring', 'vacancy', 'career', 'cv', 'resume', 'salary', 'interview', 'freelance', 'upwork', 'fiverr', 'client', 'invoice', 'linkedin', 'internship', 'remote', 'وظيفة', 'شغل', 'راتب', 'انترفيو', 'سيرة ذاتية'] },
    { f: 'تعلّم وكورسات', w: ['course', 'tutorial', 'learn', 'lesson', 'guide', 'docs', 'documentation', 'how to', 'explained', 'crash course', 'udemy', 'coursera', 'lecture', 'roadmap', 'exercise', 'ebook', 'book', 'كورس', 'شرح', 'تعلم', 'درس'] },
    { f: 'ترفيه', w: ['anime', 'movie', 'film', 'series', 'netflix', 'music', 'song', 'album', 'playlist', 'game', 'gaming', 'meme', 'funny', 'clip', 'trailer', 'pubg', 'clash royale', 'clash of clans', 'spotify', 'soundcloud', 'فيلم', 'انمي', 'لعبة', 'اغنية', 'مسلسل'] }
  ];

  function wordHit(hay, w) {
    if (!/^[\x00-\x7F]+$/.test(w)) return hay.indexOf(w) >= 0;
    if (w.length <= 4) {
      var re = new RegExp('(^|[^a-z0-9])' + w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '([^a-z0-9]|$)', 'i');
      return re.test(hay);
    }
    return hay.indexOf(w) >= 0;
  }

  function suggestFolder(text) {
    var best = '', bestScore = 0;
    RULES.forEach(function (r) {
      var score = 0;
      r.w.forEach(function (w) { if (wordHit(text, w)) score += Math.min(w.length, 12); });
      if (score > bestScore) { bestScore = score; best = r.f; }
    });
    return bestScore ? best : '';
  }

  function suggestCategory(text, h) {
    if (/youtube|youtu\.be|vimeo|tiktok|dailymotion/.test(h)) return 'Video';
    if (/github|gitlab|bitbucket|npmjs|pypi/.test(h)) return 'Code';
    if (/^docs\.|developer\.|mdn|devdocs|w3schools|stackoverflow|readthedocs/.test(h)) return 'Docs';
    if (/recipe|cook|food|allrecipes|seriouseats|tasty/.test(h + ' ' + text)) return 'Recipe';
    if (/spotify|soundcloud|music|playlist/.test(h)) return 'Playlist';
    if (/notion|figma|canva|tool|app/.test(h + ' ' + text)) return 'Tool';
    return 'Article';
  }

  /* ---------- list ---------- */
  function load() {
    if (!mode()) { openFirstRun(); return Promise.resolve(); }
    if (!isLocal() && !isSheet() && !key()) { openSetup(); return Promise.resolve(); }
    return api('list').then(function (j) {
      state.items = j.items || [];
      state.folders = j.folders || [];
      state.offline = false;
      cacheSave();
      render();
    }).catch(function (err) {
      var cached = cacheLoad();
      state.items = cached || [];
      state.offline = true;
      render();
      banner((cached ? t('offline') + ' ' : '') + err.message);
    });
  }

  /* Re-read the store and update the list in place.
     Nothing on screen moves unless something actually changed. */
  function refresh(manual) {
    if (!mode()) return Promise.resolve();
    if (!isLocal() && !isSheet() && !key()) return Promise.resolve();
    if (syncing) return Promise.resolve();
    if (!manual && Date.now() - lastSyncAt < 8000) return Promise.resolve();

    syncing = true;
    var btn = $('#btnRefresh');
    if (btn) btn.classList.add('spin');
    var before = signature();
    var y = window.scrollY;

    return api('list').then(function (j) {
      lastSyncAt = Date.now();
      syncing = false;
      if (btn) btn.classList.remove('spin');
      var next = j.items || [];
      state.folders = j.folders || state.folders;
      state.items = next;
      state.offline = false;
      cacheSave();
      banner('');
      if (signature() === before) {
        if (manual) toast(t('updated'));
        return;
      }
      render();
      window.scrollTo(0, y);
      if (manual) toast(t('updated'));
    }).catch(function (err) {
      syncing = false;
      if (btn) btn.classList.remove('spin');
      if (!state.items.length) banner(err.message);
    });
  }

  function filtered() {
    var q = state.q.trim().toLowerCase();
    return state.items.filter(function (it) {
      if (state.folder !== 'all' && (it.folder || '') !== state.folder) return false;
      if (!q) return true;
      return [it.title, it.link, it.folder, it.category, it.why, it.notes]
        .join(' ').toLowerCase().indexOf(q) >= 0;
    }).sort(function (a, b) { return b.row - a.row; });
  }

  function render() {
    var y = window.scrollY;
    renderChips();
    renderGoogleState();
    if (state.view === 'folders') renderFolders();
    var items = filtered();
    var list = $('#list');

    if (!state.items.length) {
      list.innerHTML = '<div class="empty"><p>' + esc(t('emptyTitle')) + '</p><p class="dim">' + esc(t('emptySub')) + '</p>' + stateLineHtml() + '</div>';
      return;
    }
    if (!items.length) {
      list.innerHTML = '<div class="empty"><p>' + esc(t('nothingHere')) + '</p><p class="dim">' + esc(t('nothingHereSub')) + '</p>' + stateLineHtml() + '</div>';
      return;
    }

    var cols = [[], []];
    items.forEach(function (it, i) { cols[i % 2].push(card(it)); });
    list.innerHTML = '<div class="grid">' + cols.map(function (c) {
      return '<div class="col">' + c.join('') + '</div>';
    }).join('') + '</div>';

    Array.prototype.forEach.call(list.querySelectorAll('img.coverImg'), function (img) {
      img.addEventListener('error', function () {
        var full = img.getAttribute('data-full');
        var fb = img.getAttribute('data-fb');
        if (full && img.getAttribute('data-stage') === 'small') {
          img.setAttribute('data-stage', 'full');
          img.src = full;
        } else if (fb && img.src !== fb) {
          img.src = fb;
        }
      });
    });
    if (y) window.scrollTo(0, y);
  }

  function card(it) {
    var f = (it.folder || '').trim();
    var cover = it.image
      ? '<img class="coverImg" alt="" loading="lazy" data-stage="small" src="' + esc(coverSrc(it)) + '"' +
        ' data-full="' + esc(/^data:/i.test(it.image) ? '' : it.image) + '" data-fb="' + esc(favicon(it.link)) + '">'
      : '<span class="tile" style="background:linear-gradient(155deg,hsl(' + hue(it.link) + ' 34% 26%),hsl(' + hue(it.link) + ' 40% 12%))">' +
        '<img class="fav" alt="" loading="lazy" src="' + esc(favicon(it.link)) + '"></span>';
    return '<button class="card" data-row="' + it.row + '">' +
      '<span class="cover" style="aspect-ratio:1/' + ratio(it.link) + '">' + cover +
        (f ? '<em class="pill">' + esc(f) + '</em>' : '') +
      '</span>' +
      '<span class="ctitle">' + esc(it.title || host(it.link) || t('untitled')) + '</span>' +
      '<span class="chost">' + esc(host(it.link)) + '</span>' +
    '</button>';
  }

  function renderChips() {
    var fs = folderList();
    var html = '<button class="chip' + (state.folder === 'all' ? ' on' : '') + '" data-folder="all">' +
      esc(t('all')) + ' <i>' + state.items.length + '</i></button>';
    html += fs.map(function (f) {
      var n = state.items.filter(function (it) { return (it.folder || '') === f; }).length;
      return '<button class="chip' + (state.folder === f ? ' on' : '') + '" data-folder="' + esc(f) + '">' + esc(f) + ' <i>' + n + '</i></button>';
    }).join('');
    $('#chips').innerHTML = html;
  }

  /* ---------- add / edit ---------- */
  function openEdit(item) {
    state.editing = item || null;
    $('#editTitle').textContent = item ? t('editLink') : t('saveLink');
    $('#f_link').value = item ? item.link : '';
    $('#f_title').value = item ? item.title : '';
    $('#f_folder').value = item ? item.folder : (state.folder !== 'all' ? state.folder : '');
    $('#f_category').value = item ? item.category : '';
    $('#f_why').value = item ? item.why : '';
    $('#f_notes').value = item ? item.notes : '';
    $('#f_link').removeAttribute('data-image');
    $('#editErr').hidden = true;

    var hasNotes = !!(item && item.notes);
    $('#notesWrap').hidden = !hasNotes;
    $('#addNote').hidden = hasNotes;
    $('#f_folder').hidden = true;
    $('#f_category').hidden = true;

    if (item && item.link) {
      $('#preview').hidden = false;
      setPreview(item.image || '', item.link);
      $('#p_title').textContent = item.title || host(item.link);
      $('#p_site').textContent = host(item.link);
    } else {
      $('#preview').hidden = true;
      $('#p_img').removeAttribute('src');
      $('#p_title').textContent = t('reading');
    }

    fillSuggestions();
    renderPicks();
    if (!$('#edit').open) $('#edit').showModal();
  }

  function fillSuggestions() {
    $('#folders').innerHTML = folderList().map(function (f) { return '<option value="' + esc(f) + '">'; }).join('');
    $('#categories').innerHTML = categoryList().map(function (c) { return '<option value="' + esc(c) + '">'; }).join('');
  }

  function renderPicks() {
    $('#pickFolder').innerHTML = folderList().map(function (f) {
      return '<button type="button" class="pchip" data-pick="folder" data-val="' + esc(f) + '">' + esc(f) + '</button>';
    }).join('') + '<button type="button" class="pchip new" data-new="folder">+ ' + esc(t('newFolder')) + '</button>';

    $('#pickCategory').innerHTML = categoryList().map(function (c) {
      return '<button type="button" class="pchip" data-pick="category" data-val="' + esc(c) + '">' + esc(c) + '</button>';
    }).join('') + '<button type="button" class="pchip new" data-new="category">+ ' + esc(t('newCategory')) + '</button>';

    markPicks();
  }

  function markPicks() {
    var f = $('#f_folder').value.trim();
    var c = $('#f_category').value.trim();
    Array.prototype.forEach.call(document.querySelectorAll('[data-pick="folder"]'), function (b) {
      b.classList.toggle('on', b.getAttribute('data-val') === f);
    });
    Array.prototype.forEach.call(document.querySelectorAll('[data-pick="category"]'), function (b) {
      b.classList.toggle('on', b.getAttribute('data-val') === c);
    });
  }

  function setPreview(image, link) {
    var img = $('#p_img');
    img.onerror = function () { img.onerror = null; img.src = favicon(link); };
    img.src = /^data:/i.test(image || '') ? image : (image ? small(image) : favicon(link));
  }

  function normalizeUrl(v) {
    v = String(v || '').trim();
    if (!v) return '';
    if (!/^https?:\/\//i.test(v)) v = 'https://' + v;
    try { new URL(v); } catch (e) { return ''; }
    return v;
  }

  function applySuggestion(text, h) {
    if (!$('#f_folder').value.trim()) {
      var f = suggestFolder(text);
      if (f) $('#f_folder').value = f;
    }
    if (!$('#f_category').value.trim()) {
      $('#f_category').value = suggestCategory(text, h);
    }
    markPicks();
  }

  function fetchMeta() {
    var url = normalizeUrl($('#f_link').value);
    if (!url) { $('#editErr').hidden = false; $('#editErr').textContent = t('linkFirst'); return; }
    $('#f_link').value = url;
    $('#preview').hidden = false;
    setPreview('', url);
    $('#p_title').textContent = t('reading');
    $('#p_site').textContent = host(url);

    applySuggestion(url + ' ' + host(url), host(url));

    var btn = $('#btnFetch');
    btn.disabled = true;
    api('meta', { url: url }).then(function (m) {
      if ($('#f_link').value !== url) return;
      if (m.title && !$('#f_title').value.trim()) $('#f_title').value = m.title;
      if (m.image) setPreview(m.image, url);
      $('#p_title').textContent = m.title || host(url);
      $('#p_site').textContent = m.site || host(url);
      $('#f_link').setAttribute('data-image', m.image || '');
      applySuggestion([url, host(url), m.title, m.description].join(' '), host(url));
    }).catch(function () {
      $('#p_title').textContent = host(url);
    }).then(function () {
      btn.disabled = false;
    });
  }

  function save(e) {
    if (e) e.preventDefault();
    var link = normalizeUrl($('#f_link').value);
    if (!link) {
      $('#editErr').hidden = false;
      $('#editErr').textContent = t('linkFirst');
      $('#f_link').focus();
      return;
    }
    var item = {
      link: link,
      title: $('#f_title').value.trim(),
      folder: $('#f_folder').value.trim(),
      category: $('#f_category').value.trim(),
      why: $('#f_why').value.trim(),
      notes: $('#f_notes').value.trim(),
      image: $('#f_link').getAttribute('data-image') || (state.editing && state.editing.image) || ''
    };
    var btn = $('#btnSave');
    btn.disabled = true;
    btn.textContent = t('saving');

    var p = state.editing
      ? api('update', { row: state.editing.row, item: item })
      : api('add', { item: item });

    p.then(function (j) {
      var saved = j.item || Object.assign({ row: Date.now() }, item);
      if (state.editing) {
        var i = state.items.findIndex(function (x) { return x.row === state.editing.row; });
        if (i >= 0) state.items[i] = saved;
      } else {
        state.items.push(saved);
      }
      if (saved.folder && state.folders.indexOf(saved.folder) < 0) state.folders.push(saved.folder);
      cacheSave();
      $('#edit').close();
      render();
      toast(state.editing ? t('saved') : t('saved'));
      state.editing = null;
    }).catch(function (err) {
      $('#editErr').hidden = false;
      $('#editErr').textContent = err.message || t('saveFailed');
    }).then(function () {
      btn.disabled = false;
      btn.textContent = t('save');
    });
  }

  /* ---------- detail ---------- */
  function openDetail(row) {
    var it = state.items.find(function (x) { return x.row === row; });
    if (!it) return;
    state.viewing = it;
    $('#d_title').textContent = it.title || host(it.link) || 'Link';

    var img = $('#d_img'), tile = $('#d_tile');
    if (it.image) {
      img.hidden = false;
      tile.hidden = true;
      img.onerror = function () { img.onerror = null; img.hidden = true; tile.hidden = false; };
      img.src = it.image;
    } else {
      img.hidden = true;
      tile.hidden = false;
      tile.style.background = 'linear-gradient(155deg,hsl(' + hue(it.link) + ' 34% 26%),hsl(' + hue(it.link) + ' 40% 12%))';
      $('#d_fav').src = favicon(it.link);
    }

    var tags = [];
    if (it.folder) tags.push('<em>' + esc(it.folder) + '</em>');
    if (it.category) tags.push('<em class="cat">' + esc(it.category) + '</em>');
    $('#d_tags').innerHTML = tags.join('');
    $('#d_why').textContent = it.why || '';
    $('#d_why').hidden = !it.why;
    $('#d_notes').textContent = it.notes || '';
    $('#d_notes').hidden = !it.notes;
    $('#d_meta').textContent = [host(it.link), it.date].filter(Boolean).join(' · ');
    $('#d_open').href = it.link;
    $('#detail').showModal();
  }

  function del() {
    var it = state.viewing;
    if (!it) return;
    if (!confirm(t('deleteConfirm'))) return;
    api('del', { row: it.row }).then(function () {
      state.items = state.items.filter(function (x) { return x.row !== it.row; });
      cacheSave();
      $('#detail').close();
      render();
      toast(t('deleted'));
    }).catch(function (err) { toast(err.message); });
  }

  /* ---------- first run / settings ---------- */
  function openFirstRun() {
    $('#firstrun').showModal();
  }

  function pickLocal() {
    ls(LS.mode, 'local');
    var d = localGet();
    if (!d.folders.length) d.folders = DEFAULT_FOLDERS.slice();
    localPut(d);
    state.folders = d.folders;
    $('#firstrun').close();
    load().then(function () {
      if (state.shared) openShared(state.shared);
    });
  }

  /* The key is not part of a normal first run. It lives here, behind the gear,
     for the one person who already has a Sheet and a deployment. */
  function openSetup() {
    $('#f_key').value = '';
    $('#s_err').hidden = true;
    $('#keyBox').hidden = true;
    $('#s_mode').textContent = t('mode') + ': ' + (mode() ? (isLocal() ? t('modeLocal') : t('modeCloud')) : '-');
    $('#s_stats').textContent = fmt(t('stats'), { n: state.items.length, f: folderList().length });
    $('#s_endpoint').textContent = isLocal() ? t('localNote') : (key() ? 'Server: ' + endpoint() : '');
    renderGoogleState();
    $('#btnShowKey').hidden = isSheet();
    var last = $('#s_lastErr');
    var rec = null;
    try { rec = JSON.parse(ls('ks.lastErr') || 'null'); } catch (e) { rec = null; }
    if (rec && rec.msg) {
      last.hidden = false;
      last.textContent = 'Last error: ' + rec.action + ' · ' + (rec.status || '?') + ' · ' + rec.msg +
        (rec.refresh ? ' · refresh: ' + rec.refresh : '') + (rec.mode ? ' · mode: ' + rec.mode : '');
    } else {
      last.hidden = true;
    }
    $('#setup').showModal();
  }

  function connect() {
    var v = $('#f_key').value.trim();
    if (!v) { $('#s_err').hidden = false; $('#s_err').textContent = t('linkFirst'); return; }
    var wasLocal = isLocal();
    var localItems = wasLocal ? localGet().items.slice() : [];
    var previousKey = key();

    ls(LS.key, v);
    ls(LS.mode, 'cloud');
    var btn = $('#btnConnect');
    btn.disabled = true;

    api('list').then(function (j) {
      state.items = j.items || [];
      state.folders = j.folders || [];
      state.offline = false;
      cacheSave();
      $('#setup').close();
      render();
      toast(t('connected'));
      banner('');

      if (localItems.length && confirm(fmt(t('moveAsk'), { n: localItems.length }))) {
        return api('addMany', { items: localItems }).then(function () {
          toast(t('moveDone'));
          return load();
        });
      }
    }).catch(function (err) {
      ls(LS.key, previousKey || null);
      ls(LS.mode, wasLocal ? 'local' : 'cloud');
      $('#s_err').hidden = false;
      $('#s_err').textContent = err.message;
    }).then(function () { btn.disabled = false; });
  }

  function exportBackup() {
    var data = { app: 'keepsake', version: CFG.version, exportedAt: new Date().toISOString(), mode: mode(), items: state.items };
    var blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'keepsake-' + new Date().toISOString().slice(0, 10) + '.json';
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
  }

  function importBackup(file) {
    var reader = new FileReader();
    reader.onload = function () {
      var items;
      try { items = normalizeImport(JSON.parse(reader.result)); } catch (e) { toast(t('importBad')); return; }
      if (!items.length) { toast(t('importNone')); return; }
      if (!confirm(fmt(t('importConfirm'), { n: items.length }))) return;
      toast(fmt(t('importing'), { n: items.length }));
      var chunks = [];
      for (var i = 0; i < items.length; i += 100) chunks.push(items.slice(i, i + 100));
      chunks.reduce(function (p, chunk) {
        return p.then(function () { return api('addMany', { items: chunk }); });
      }, Promise.resolve()).then(function () {
        toast(t('importDone'));
        $('#setup').close();
        return load();
      }).catch(function (err) { toast(err.message); });
    };
    reader.readAsText(file);
  }

  function normalizeImport(data) {
    if (Array.isArray(data)) return data.filter(function (x) { return x && x.link; });
    if (data && Array.isArray(data.items)) {
      return data.items.map(function (it) {
        return { link: it.link, title: it.title, folder: it.folder, category: it.category, why: it.why, notes: it.notes, image: it.image };
      }).filter(function (x) { return x.link; });
    }
    if (data && Array.isArray(data.records)) {
      var folders = {};
      data.records.forEach(function (r) { if (r && r.type === 'folder') folders[r.id] = r.title || ''; });
      return data.records.filter(function (r) { return r && r.type === 'item'; }).map(function (r) {
        var d = r.data || {};
        return {
          link: d.url || '', title: r.title || '',
          folder: d.folder ? (folders[d.folder] || '') : '',
          category: (d.tags || []).join(', '),
          why: d.does || '', notes: d.note || '', image: ''
        };
      }).filter(function (x) { return x.link; });
    }
    return [];
  }

  /* ---------- share target ---------- */
  function sharedLink() {
    var p = new URLSearchParams(location.search);
    var raw = [p.get('url'), p.get('text'), p.get('title'), p.get('shared')].filter(Boolean).join(' ');
    if (!raw) return '';
    var m = raw.match(/https?:\/\/[^\s"'<>]+/i);
    return m ? m[0] : '';
  }

  function takeKeyFromUrl() {
    var p = new URLSearchParams(location.search);
    var k = p.get('k');
    if (!k) return;
    ls(LS.key, k);
    ls(LS.mode, 'cloud');
    p.delete('k');
    var qs = p.toString();
    history.replaceState({}, '', location.pathname + (qs ? '?' + qs : ''));
  }

  /* ---------- sheets follow the finger ----------
     Drag the handle down: the sheet follows, springs back if released early,
     and closes if it is let go past a short distance or flicked. */
  function makeDraggable(dlg) {
    var handle = dlg.querySelector('.grab');
    if (!handle) return;
    var startY = 0, dy = 0, dragging = false, startT = 0;

    function reset() {
      dlg.style.transform = '';
      dlg.style.transition = '';
      dlg.style.animation = '';
      dlg.style.willChange = '';
    }

    function down(e) {
      if (!dlg.open) return;
      dragging = true;
      startT = Date.now();
      dy = 0;
      startY = e.touches ? e.touches[0].clientY : e.clientY;
      /* the open animation must not fight the finger */
      dlg.style.animation = 'none';
      dlg.style.transition = 'none';
      dlg.style.willChange = 'transform';
      document.addEventListener('touchmove', move, { passive: false });
      document.addEventListener('mousemove', move);
      document.addEventListener('touchend', up);
      document.addEventListener('mouseup', up);
      document.addEventListener('touchcancel', up);
    }

    function move(e) {
      if (!dragging) return;
      var y = e.touches ? e.touches[0].clientY : e.clientY;
      dy = Math.max(0, y - startY);        /* up never lifts it past its place */
      if (dy > 3 && e.cancelable) e.preventDefault();
      dlg.style.transform = 'translateY(' + dy + 'px)';
    }

    function up() {
      if (!dragging) return;
      dragging = false;
      document.removeEventListener('touchmove', move);
      document.removeEventListener('mousemove', move);
      document.removeEventListener('touchend', up);
      document.removeEventListener('mouseup', up);
      document.removeEventListener('touchcancel', up);
      var flick = (Date.now() - startT) < 300 && dy > 70;
      if (dy > 130 || flick) {
        dlg.style.transition = 'transform .18s ease-out';
        dlg.style.transform = 'translateY(100%)';
        setTimeout(function () { if (dlg.open) dlg.close(); reset(); }, 170);
      } else {
        dlg.style.transition = 'transform .22s cubic-bezier(.2,.85,.25,1)';
        dlg.style.transform = '';
        setTimeout(reset, 240);
      }
    }

    handle.addEventListener('touchstart', down, { passive: true });
    handle.addEventListener('mousedown', down);
    dlg.addEventListener('close', reset);
  }

  /* ---------- views (bottom navigation) ---------- */
  function setView(v) {
    if (v === 'settings') { openSetup(); return; }
    state.view = v;
    $('#viewHome').hidden = v !== 'home';
    $('#viewFolders').hidden = v !== 'folders';
    $('#fab').hidden = v !== 'home';
    Array.prototype.forEach.call(document.querySelectorAll('.tab'), function (b) {
      var on = b.getAttribute('data-view') === v;
      b.classList.toggle('on', on);
      b.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    if (v === 'folders') renderFolders();
    var el = v === 'home' ? $('#viewHome') : $('#viewFolders');
    el.classList.remove('in');
    void el.offsetWidth;
    el.classList.add('in');
    window.scrollTo(0, 0);
  }

  function renderFolders() {
    var fs = folderList();
    var box = $('#folderList');
    if (!fs.length) {
      box.innerHTML = '<div class="empty"><p>' + esc(t('folderEmpty')) + '</p></div>';
      return;
    }
    box.innerHTML = fs.map(function (f) {
      var mine = state.items.filter(function (it) { return (it.folder || '') === f; });
      var cover = mine.filter(function (it) { return it.image; })[0];
      var first = mine[0];
      var icon = cover
        ? '<img alt="" loading="lazy" src="' + esc(coverSrc(cover)) + '">'
        : '<img alt="" loading="lazy" src="' + esc(first ? favicon(first.link) : '') + '">';
      return '<button class="frow" data-folder="' + esc(f) + '">' +
        '<span class="ficon">' + icon + '</span>' +
        '<b>' + esc(f) + '</b><i>' + mine.length + '</i></button>';
    }).join('');
  }

  /* ---------- a photo from the phone instead of the page's own preview ---------- */
  var PHOTO_MAX = 16000;   /* one Sheet cell stays small enough to stay readable */

  function encodePhoto(im, side, q) {
    var sc = Math.min(1, side / Math.max(im.width, im.height));
    var c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(im.width * sc));
    c.height = Math.max(1, Math.round(im.height * sc));
    c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
    return c.toDataURL('image/jpeg', q);
  }

  function photoFrom(file) {
    return new Promise(function (resolve, reject) {
      var fr = new FileReader();
      fr.onerror = function () { reject(new Error(t('photoBig'))); };
      fr.onload = function () {
        var im = new Image();
        im.onerror = function () { reject(new Error(t('photoBig'))); };
        im.onload = function () {
          var side = 420, q = 0.78, url = '';
          for (var i = 0; i < 8; i++) {
            url = encodePhoto(im, side, q);
            if (url.length <= PHOTO_MAX) break;
            side = Math.round(side * 0.82);
            q = Math.max(0.42, q - 0.07);
          }
          if (!url || url.length > PHOTO_MAX) reject(new Error(t('photoBig')));
          else resolve(url);
        };
        im.src = fr.result;
      };
      fr.readAsDataURL(file);
    });
  }

  /* ---------- the sheet a share lands on: already saved, guess on show ---------- */
  function showCapture(it) {
    state.capture = it;
    var img = $('#c_img');
    img.onerror = function () { img.onerror = null; img.src = favicon(it.link); };
    img.src = coverSrc(it) || favicon(it.link);
    $('#c_title').textContent = it.title || host(it.link) || t('untitled');
    $('#c_site').textContent = host(it.link);
    $('#c_line').textContent = it.row
      ? (it.folder ? fmt(t('savedIn'), { f: it.folder }) : t('savedHere'))
      : t('reading');
    $('#c_folders').innerHTML = folderList().map(function (f) {
      return '<button type="button" class="pchip' + ((it.folder || '') === f ? ' on' : '') +
        '" data-cfolder="' + esc(f) + '">' + esc(f) + '</button>';
    }).join('');
    if (!$('#capture').open) $('#capture').showModal();
  }

  function updateCapture(patch) {
    var it = Object.assign({}, state.capture, patch);
    var i = state.items.findIndex(function (x) { return x.row === it.row; });
    if (i >= 0) state.items[i] = it;
    cacheSave(); render(); showCapture(it);
    return api('update', { row: it.row, item: it }).then(function (j) {
      if (j && j.item) {
        var k = state.items.findIndex(function (x) { return x.row === j.item.row; });
        if (k >= 0) state.items[k] = j.item;
        cacheSave(); render(); showCapture(j.item);
      }
    }).catch(function (err) { toast(err.message || t('saveFailed')); });
  }

  function fillMeta(saved) {
    api('meta', { url: saved.link }).then(function (m) {
      if (!state.capture || state.capture.row !== saved.row || state.capture.customPhoto) return;
      var patch = {};
      if (m.title && !saved.title) patch.title = m.title;
      if (m.image && !saved.image) patch.image = m.image;
      if (!saved.folder && m.title) patch.folder = suggestFolder(saved.link + ' ' + host(saved.link) + ' ' + m.title);
      if (!patch.title && !patch.image && !patch.folder) return;
      return updateCapture(patch);
    }).catch(function () { });
  }

  /* Sharing into Keepsake saves it straight away: one tap in the share sheet and it
     is in. The guess (folder, category) stays on screen and can be changed, and the
     page's real title and image land a moment later. */
  function autoSaveShared(url, title) {
    if (!mode()) { state.shared = url; openFirstRun(); return; }
    var h = host(url);
    var words = url + ' ' + h + ' ' + (title || '');
    var item = {
      link: url,
      title: title || '',
      image: '',
      folder: suggestFolder(words),
      category: suggestCategory(words, h),
      why: '',
      notes: ''
    };
    showCapture(item);
    api('add', { item: item }).then(function (j) {
      var saved = j.item || Object.assign({ row: Date.now() }, item);
      state.items.push(saved);
      if (saved.folder && state.folders.indexOf(saved.folder) < 0) state.folders.push(saved.folder);
      cacheSave(); render(); showCapture(saved);
      toast(saved.folder ? fmt(t('savedIn'), { f: saved.folder }) : t('savedHere'));
      fillMeta(saved);
    }).catch(function (err) {
      if ($('#capture').open) $('#capture').close();
      openEdit(item);
      $('#editErr').hidden = false;
      $('#editErr').textContent = err.message || t('saveFailed');
    });
  }

  /* An APK built before the wrapper had a file chooser has no canPickImage,
     and its file input does nothing at all - so say that instead of silence. */
  function openPhotoPicker(which) {
    var b = bridge();
    if (b && !b.canPickImage) { toast(t('photoOldApp')); return; }
    $(which).click();
  }

  function onPhoto(file, where) {
    if (!file) return;
    toast(t('photoBusy'));
    photoFrom(file).then(function (url) {
      if (where === 'capture') {
        if (!state.capture || !state.capture.row) { state.customImage = url; return; }
        state.capture.customPhoto = true;
        updateCapture({ image: url });
      } else {
        state.customImage = url;
        $('#f_link').setAttribute('data-image', url);
        setPreview(url, normalizeUrl($('#f_link').value));
      }
    }).catch(function (err) { toast(err.message || t('photoBig')); });
  }

  /* called by the Android wrapper when a link is shared into the app */
  window.ksShare = function (url, title) {
    state.shared = url;
    if (!mode()) { openFirstRun(); return; }
    autoSaveShared(url, title || '');
  };

  /* ---------- wiring ---------- */
  function onPick(e) {
    var b = e.target.closest('.pchip');
    if (!b) return;
    if (b.hasAttribute('data-new')) {
      var which = b.getAttribute('data-new');
      var input = which === 'folder' ? $('#f_folder') : $('#f_category');
      input.hidden = false;
      input.focus();
      return;
    }
    var field = b.getAttribute('data-pick') === 'folder' ? $('#f_folder') : $('#f_category');
    var val = b.getAttribute('data-val');
    field.value = field.value.trim() === val ? '' : val;
    markPicks();
  }

  function bind() {
    $('#q').addEventListener('input', function (e) { state.q = e.target.value; render(); });

    $('#chips').addEventListener('click', function (e) {
      var b = e.target.closest('.chip');
      if (!b) return;
      state.folder = b.getAttribute('data-folder');
      render();
      window.scrollTo({ top: 0 });
    });

    $('#list').addEventListener('click', function (e) {
      var c = e.target.closest('.card');
      if (c) openDetail(Number(c.getAttribute('data-row')));
    });

    $('#fab').addEventListener('click', function () {
      if (!mode()) { openFirstRun(); return; }
      openEdit(null);
    });
    $('#editForm').addEventListener('submit', save);
    $('#btnFetch').addEventListener('click', fetchMeta);

    $('#addNote').addEventListener('click', function () {
      $('#notesWrap').hidden = false;
      $('#addNote').hidden = true;
      $('#f_notes').focus();
    });

    $('#f_link').addEventListener('change', function () {
      var v = normalizeUrl($('#f_link').value);
      if (v) { $('#f_link').value = v; fetchMeta(); }
    });
    $('#f_link').addEventListener('paste', function () {
      setTimeout(function () { if (normalizeUrl($('#f_link').value)) fetchMeta(); }, 60);
    });

    $('#pickFolder').addEventListener('click', onPick);
    $('#pickCategory').addEventListener('click', onPick);
    $('#f_folder').addEventListener('input', markPicks);
    $('#f_category').addEventListener('input', markPicks);

    Array.prototype.forEach.call(document.querySelectorAll('dialog.sheet'), makeDraggable);

    Array.prototype.forEach.call(document.querySelectorAll('[data-close]'), function (b) {
      b.addEventListener('click', function () { b.closest('dialog').close(); });
    });

    $('#d_edit').addEventListener('click', function () {
      var it = state.viewing;
      $('#detail').close();
      openEdit(it);
    });
    $('#d_del').addEventListener('click', del);

    $('#chooseLocal').addEventListener('click', pickLocal);
    $('#btnSignOut').addEventListener('click', signOutGoogle);
    if (canSignIn() && $('#chooseGoogle')) {
      $('#chooseGoogle').hidden = false;
      $('#chooseGoogle').addEventListener('click', signInWithGoogle);
    }
    $('#btnShowKey').addEventListener('click', function () {
      $('#keyBox').hidden = false;
      $('#f_key').focus();
    });
    $('#btnRefresh').addEventListener('click', function () { refresh(true); });
    document.addEventListener('visibilitychange', function () {
      if (document.visibilityState === 'visible') refresh(false);
    });
    window.addEventListener('focus', function () { refresh(false); });
    Array.prototype.forEach.call(document.querySelectorAll('.tab'), function (b) {
      b.addEventListener('click', function () { setView(b.getAttribute('data-view')); });
    });
    $('#folderList').addEventListener('click', function (e) {
      var b = e.target.closest('.frow');
      if (!b) return;
      state.folder = b.getAttribute('data-folder');
      setView('home');
      render();
    });
    $('#c_folders').addEventListener('click', function (e) {
      var b = e.target.closest('[data-cfolder]');
      if (!b || !state.capture || !state.capture.row) return;
      updateCapture({ folder: b.getAttribute('data-cfolder') });
    });
    $('#c_photo').addEventListener('click', function () { openPhotoPicker('#c_file'); });
    $('#c_file').addEventListener('change', function (e) {
      onPhoto(e.target.files && e.target.files[0], 'capture');
      e.target.value = '';
    });
    $('#editPhoto').addEventListener('click', function () { openPhotoPicker('#editFile'); });
    $('#editFile').addEventListener('change', function (e) {
      onPhoto(e.target.files && e.target.files[0], 'edit');
      e.target.value = '';
    });
    $('#c_edit').addEventListener('click', function () {
      var it = state.capture;
      if ($('#capture').open) $('#capture').close();
      if (it && it.row) openEdit(it);
    });
    $('#c_undo').addEventListener('click', function () {
      var it = state.capture;
      if (!it || !it.row) { if ($('#capture').open) $('#capture').close(); return; }
      api('del', { row: it.row }).then(function () {
        state.items = state.items.filter(function (x) { return x.row !== it.row; });
        cacheSave(); render();
        if ($('#capture').open) $('#capture').close();
        toast(t('undone'));
      }).catch(function (err) { toast(err.message || t('saveFailed')); });
    });
    $('#btnConnect').addEventListener('click', connect);
    $('#btnExport').addEventListener('click', exportBackup);
    $('#btnImport').addEventListener('click', function () { $('#fileImport').click(); });
    $('#fileImport').addEventListener('change', function (e) {
      if (e.target.files && e.target.files[0]) importBackup(e.target.files[0]);
    });

    Array.prototype.forEach.call(document.querySelectorAll('#btnLang, #btnLang2, #btnLang3, #btnLang4'), function (b) {
      b.addEventListener('click', function () {
        setLang(lang === 'ar' ? 'en' : 'ar');
        if ($('#firstrun').open) { /* keep it open */ }
        render();
      });
    });
  }

  /* A new service worker means a new version of the app is on the phone:
     reload once so the person is never looking at old code. */
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.addEventListener('controllerchange', function () {
      try {
        if (sessionStorage.getItem('ks.reloaded') === '1') return;
        sessionStorage.setItem('ks.reloaded', '1');
      } catch (e) { /* private mode */ }
      location.reload();
    });
  }

  function boot() {
    lang = ls(LS.lang) === 'en' ? 'en' : 'ar';
    gs.token = ls(LS.token) || '';
    gs.email = ls(LS.email) || '';
    setLang(lang, false);
    bind();
    takeKeyFromUrl();
    var shared = sharedLink();
    if (shared) {
      var qp = new URLSearchParams(location.search);
      state.sharedTitle = qp.get('title') || '';
      history.replaceState({}, '', location.pathname);
      state.shared = shared;
    }
    if (!mode()) { openFirstRun(); return; }
    if (isSheet() && bridge() && bridge().refreshToken) {
      withFreshToken().catch(function () { }).then(function () {
        load().then(function () {
          if (state.shared) autoSaveShared(state.shared, state.sharedTitle || '');
        });
      });
      return;
    }
    load().then(function () {
      if (state.shared) autoSaveShared(state.shared, state.sharedTitle || '');
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
