/* Quản trị website FarmBlock: đăng nhập bằng mật khẩu chung, sửa trang, ảnh, song ngữ.
   Mọi thay đổi lưu thành commit vào repo website qua GitHub API; GitHub Pages tự đăng sau 1–2 phút.
   Khoá GitHub (fine-grained token) được mã hoá bằng mật khẩu trong web-admin/khoa.json. */
(function () {
  'use strict';
  var CFG = { repo: 'farmblockadmin/farmblock-website', branch: 'main', site: 'https://farmblock.vn/' };
  var ROOT = location.pathname.replace(/web-admin\/.*$/, '');
  var D = window.FBDoc;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
  var S = { key: null, token: '', khoa: null, name: '', fresh: {} };

  /* ---------- tiện ích ---------- */
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function h(html) { var t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstChild; }
  var IC = {
    home: '<path d="M4 11l8-7 8 7v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z"/>',
    page: '<path d="M6 3h8l4 4v13a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z"/><path d="M14 3v4h4M8 12h8M8 16h6"/>',
    news: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M7 9h6M7 13h10M7 16h10"/>',
    book: '<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M4 21V5M8 7h7"/>',
    image: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-9 9"/>',
    menu: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9h18M8 4v5"/>',
    globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0M16 4.5a3.5 3.5 0 0 1 0 7M21.5 20a6.5 6.5 0 0 0-4-6"/>',
    gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
    help: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6V14M12 17.5v.01"/>',
    tag: '<path d="M3 12V4a1 1 0 0 1 1-1h8l9 9-9 9z"/><circle cx="8" cy="8" r="1.5"/>',
    form: '<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 8h8M8 12h8M8 16h4"/>',
    chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    back: '<path d="M15 18l-6-6 6-6"/>',
    chev: '<path d="M6 9l6 6 6-6"/>',
    up: '<path d="M12 16V4M6 10l6-6 6 6M4 20h16"/>',
    ext: '<path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>',
    pc: '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/>',
    phone: '<rect x="7" y="2" width="10" height="20" rx="2"/><path d="M11 18h2"/>',
    tab: '<rect x="4" y="2" width="16" height="20" rx="2"/><path d="M11 18h2"/>',
    eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/>',
    undo: '<path d="M9 14L4 9l5-5"/><path d="M4 9h11a5 5 0 0 1 0 10h-3"/>'
  };
  function ic(n) { return '<svg viewBox="0 0 24 24" aria-hidden="true">' + (IC[n] || '') + '</svg>'; }
  var toastT;
  function toast(msg, err) { var t = $('#toast'); t.textContent = msg; t.className = 'toast on' + (err ? ' err' : ''); clearTimeout(toastT); toastT = setTimeout(function () { t.className = 'toast' + (err ? ' err' : ''); }, err ? 6000 : 3500); }
  function status(txt, mode) { var s = $('#saveSt'); s.className = 'save' + (mode ? ' ' + mode : ''); s.lastChild.textContent = txt; }
  function fmtDate(d) { d = new Date(d); var p = function (n) { return (n < 10 ? '0' : '') + n; }; return p(d.getDate()) + '/' + p(d.getMonth() + 1) + '/' + d.getFullYear() + ' ' + p(d.getHours()) + ':' + p(d.getMinutes()); }
  function ago(d) { var s = (Date.now() - new Date(d)) / 1000; if (s < 60) return 'vừa xong'; if (s < 3600) return Math.floor(s / 60) + ' phút trước'; if (s < 86400) return Math.floor(s / 3600) + ' giờ trước'; if (s < 86400 * 7) return Math.floor(s / 86400) + ' ngày trước'; return fmtDate(d).slice(0, 10); }
  function b64e(buf) { var b = new Uint8Array(buf), s = ''; for (var i = 0; i < b.length; i += 0x8000) s += String.fromCharCode.apply(null, b.subarray(i, i + 0x8000)); return btoa(s); }
  function b64d(s) { var b = atob(s), u = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; }
  function utf8(s) { return new TextDecoder().decode(b64d(s.replace(/\s/g, ''))); }
  function today() { var d = new Date(), p = function (n) { return (n < 10 ? '0' : '') + n; }; return d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate()); }

  /* ---------- mã hoá ---------- */
  var enc = new TextEncoder();
  function derive(pass, salt, iter) {
    return crypto.subtle.importKey('raw', enc.encode(pass), 'PBKDF2', false, ['deriveKey']).then(function (k) {
      return crypto.subtle.deriveKey({ name: 'PBKDF2', salt: b64d(salt), iterations: iter, hash: 'SHA-256' }, k, { name: 'AES-GCM', length: 256 }, true, ['encrypt', 'decrypt']);
    });
  }
  function seal(key, text) { var iv = crypto.getRandomValues(new Uint8Array(12)); return crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv }, key, enc.encode(text)).then(function (ct) { return { iv: b64e(iv), ct: b64e(ct) }; }); }
  function open(key, box) { return crypto.subtle.decrypt({ name: 'AES-GCM', iv: b64d(box.iv) }, key, b64d(box.ct)).then(function (p) { return new TextDecoder().decode(p); }); }
  function rawKey(key) { return crypto.subtle.exportKey('raw', key).then(b64e); }
  function importRaw(s) { return crypto.subtle.importKey('raw', b64d(s), { name: 'AES-GCM' }, true, ['encrypt', 'decrypt']); }

  /* ---------- GitHub ---------- */
  function gh(path, opt) {
    opt = opt || {};
    if (!S.token) return Promise.reject(new Error('Chưa cài khoá GitHub'));
    var hd = { 'Accept': opt.raw ? 'application/vnd.github.raw+json' : 'application/vnd.github+json', 'Authorization': 'Bearer ' + (opt.token || S.token), 'X-GitHub-Api-Version': '2022-11-28' };
    return fetch('https://api.github.com/repos/' + CFG.repo + path, { method: opt.method || 'GET', headers: hd, body: opt.body ? JSON.stringify(opt.body) : undefined, cache: 'no-store' }).then(function (r) {
      if (!r.ok) return r.text().then(function (t) { var e = new Error('GitHub ' + r.status + ': ' + t.slice(0, 160)); e.status = r.status; throw e; });
      return opt.raw ? r.text() : r.status === 204 ? null : r.json();
    });
  }
  /* đọc file: có khoá thì lấy bản mới nhất trên GitHub (kèm sha), không thì lấy bản đang chạy trên web */
  function readFile(path) {
    if (S.token) return gh('/contents/' + path + '?ref=' + CFG.branch).then(function (j) { return { text: utf8(j.content), sha: j.sha }; }).catch(function (e) { if (e.status === 404) return { text: null, sha: null }; throw e; });
    return fetch(ROOT + path + '?v=' + Date.now(), { cache: 'no-store' }).then(function (r) { return r.ok ? r.text().then(function (t) { return { text: t, sha: null }; }) : { text: null, sha: null }; });
  }
  /* nhiều file -> một commit */
  function commit(files, msg) {
    var head;
    return gh('/git/ref/heads/' + CFG.branch).then(function (ref) { head = ref.object.sha; return gh('/git/commits/' + head); }).then(function (c) {
      return Promise.all(files.map(function (f) {
        if (f.b64) return gh('/git/blobs', { method: 'POST', body: { content: f.b64, encoding: 'base64' } }).then(function (b) { return { path: f.path, mode: '100644', type: 'blob', sha: b.sha }; });
        return { path: f.path, mode: '100644', type: 'blob', content: f.content };
      })).then(function (tree) { return gh('/git/trees', { method: 'POST', body: { base_tree: c.tree.sha, tree: tree } }); });
    }).then(function (t) { return gh('/git/commits', { method: 'POST', body: { message: msg, tree: t.sha, parents: [head] } }); })
      .then(function (nc) { return gh('/git/refs/heads/' + CFG.branch, { method: 'PATCH', body: { sha: nc.sha } }); });
  }
  function msgBy(m) { return 'Quản trị: ' + m + (S.name ? ' (' + S.name + ')' : ''); }

  /* ---------- đăng nhập ---------- */
  var LS = 'fbadm', LSN = 'fbadm-name';
  function loadKhoa() { return fetch('khoa.json?v=' + Date.now(), { cache: 'no-store' }).then(function (r) { if (!r.ok) throw new Error('Không đọc được khoa.json'); return r.json(); }); }
  function unlockWith(key) {
    return open(key, S.khoa.check).then(function (v) {
      if (v !== 'farmblock-ok') throw new Error('bad');
      S.key = key;
      return S.khoa.token ? open(key, S.khoa.token).then(function (t) { S.token = t; }) : null;
    });
  }
  function boot() {
    S.name = localStorage.getItem(LSN) || '';
    loadKhoa().then(function (k) {
      S.khoa = k;
      var st = null; try { st = JSON.parse(localStorage.getItem(LS) || 'null'); } catch (e) {}
      if (st && st.exp > Date.now() && S.name) return importRaw(st.k).then(unlockWith).then(enter).catch(function () { localStorage.removeItem(LS); showLock(); });
      showLock();
    }).catch(function (e) { showLock(); $('#lkErr').textContent = e.message; });
  }
  function showLock() {
    $('#lock').hidden = false; $('#shell').hidden = true;
    $('#lkName').value = S.name;
    setTimeout(function () { (S.name ? $('#lkPass') : $('#lkName')).focus(); }, 50);
  }
  $('#lockForm').addEventListener('submit', function (ev) {
    ev.preventDefault();
    var name = $('#lkName').value.trim(), pass = $('#lkPass').value, btn = $('#lkGo');
    if (!name || !pass || !S.khoa) return;
    btn.disabled = true; btn.textContent = 'Đang mở…'; $('#lkErr').textContent = '';
    derive(pass, S.khoa.salt, S.khoa.iter).then(function (key) {
      return unlockWith(key).then(function () {
        S.name = name; localStorage.setItem(LSN, name);
        if ($('#lkKeep').checked) return rawKey(key).then(function (r) { localStorage.setItem(LS, JSON.stringify({ k: r, exp: Date.now() + 30 * 864e5 })); });
      });
    }).then(function () { $('#lkPass').value = ''; enter(); }).catch(function () { $('#lkErr').textContent = 'Sai mật khẩu. Thử lại nhé.'; })
      .then(function () { btn.disabled = false; btn.textContent = 'Vào trang quản trị'; });
  });
  function logout() { localStorage.removeItem(LS); S.key = null; S.token = ''; location.hash = ''; showLock(); }

  /* ---------- menu ---------- */
  var MENU = [
    { g: '', items: [['tong-quan', 'Tổng quan', 'home']] },
    { g: 'Nội dung', items: [['trang', 'Trang', 'page'], ['bai-viet', 'Bài viết Bảng tin', 'news'], ['hoc-vien', 'Học viện', 'book'], ['anh', 'Thư viện ảnh', 'image']] },
    { g: 'Giao diện', items: [['menu', 'Menu, chân trang', 'menu'], ['song-ngu', 'Song ngữ', 'globe'], ['seo', 'SEO, chia sẻ link', 'search']] },
    { g: 'Kinh doanh', items: [['thong-ke', 'Thống kê', 'chart']] },
    { g: 'Hệ thống', items: [['lich-su', 'Lịch sử thay đổi', 'clock'], ['cai-dat', 'Cài đặt', 'gear'], ['huong-dan', 'Hướng dẫn', 'help']] }
  ];
  function buildSide() {
    var s = '';
    MENU.forEach(function (g) {
      if (g.g) s += '<h4>' + g.g + '</h4>';
      g.items.forEach(function (it) { s += '<a href="#/' + it[0] + '" data-r="' + it[0] + '" title="' + it[1] + '">' + ic(it[2]) + '<span>' + it[1] + '</span>' + (it[3] ? '<span class="soon">Sắp có</span>' : '') + '</a>'; });
    });
    s += '<div class="foot">Web cập nhật khoảng 1–2 phút sau khi lưu.</div>';
    $('#side').innerHTML = s;
  }
  function enter() {
    $('#lock').hidden = true; $('#shell').hidden = false;
    $('#whoI').textContent = (S.name || '?').trim().charAt(0).toUpperCase();
    $('#whoN').textContent = S.name;
    buildSide();
    if (!location.hash || location.hash === '#') location.hash = '#/tong-quan'; else route();
  }
  $('#menuT').addEventListener('click', function () { $('#side').classList.toggle('open'); });
  $('#scrim').addEventListener('click', function () { $('#side').classList.remove('open'); });
  $('#who').addEventListener('click', function () { location.hash = '#/cai-dat'; });

  /* ---------- điều hướng ---------- */
  var leaveGuard = null;
  window.addEventListener('hashchange', function (e) {
    if (leaveGuard && leaveGuard() && !confirm('Trang còn thay đổi chưa lưu. Bỏ các thay đổi và rời trang?')) { history.replaceState(null, '', e.oldURL.slice(e.oldURL.indexOf('#'))); return; }
    route();
  });
  window.addEventListener('beforeunload', function (e) { if (leaveGuard && leaveGuard()) { e.preventDefault(); e.returnValue = ''; } });
  function route() {
    if ($('#shell').hidden) return;
    leaveGuard = null;
    var p = location.hash.replace(/^#\/?/, '').split('/'), r = p[0] || 'tong-quan';
    $$('#side a').forEach(function (a) { a.setAttribute('aria-current', a.dataset.r === r ? 'page' : 'false'); });
    $('#side').classList.remove('open');
    var v = $('#view'); v.scrollTop = 0; v.innerHTML = '';
    pvMsg = null;
    $('.body').classList.toggle('rail', (r === 'trang' && !!p[1]) || r === 'menu' || r === 'seo' || (r === 'song-ngu' && !!p[1])); /* trang sửa: thu menu trái thành cột biểu tượng cho khung xem trước rộng hơn */
    var fn = VIEWS[r] || viewSoon;
    fn(v, p.slice(1).map(decodeURIComponent), r);
  }
  function needToken() {
    return S.token ? '' : '<div class="banner"><p><b>Chưa cài khoá GitHub.</b> Bạn vẫn xem và thử sửa được, nhưng chưa lưu lên web được. Người quản lý vào Cài đặt để cài khoá một lần cho cả nhóm.</p><a class="btn sm" href="#/cai-dat">Mở Cài đặt</a></div>';
  }

  /* ---------- danh sách trang ---------- */
  var PAGES = [
    { g: 'Trang chính', list: [['index.html', 'Trang chủ'], ['ve-chung-toi.html', 'Về chúng tôi'], ['mo-hinh.html', 'Mô hình'], ['cong-nghe.html', 'Công nghệ'], ['bang-gia.html', 'Bảng giá'], ['bang-tin.html', 'Bảng tin'], ['hoc-vien.html', 'Học viện'], ['chinh-sach-bao-mat.html', 'Chính sách quyền riêng tư'], ['hoi-dap.html', 'Câu hỏi thường gặp'], ['404.html', 'Trang lỗi 404']] },
    { g: 'Bài viết Bảng tin', list: [['bai-viet-vuon-ia-ko.html', 'Vườn Ia Ko'], ['bai-viet-so-tay-dai-ly.html', 'Sổ tay Đại lý / Đối tác'], ['bai-viet-tap-huan-khuyen-nong-ia-ko.html', 'Tập huấn khuyến nông Ia Ko'], ['bai-viet-recap-tap-huan-gia-lai-04-05-11.html', 'Recap tập huấn Gia Lai'], ['bai-viet-gtv-dua-tin-vuon-ia-ko.html', 'Truyền hình Gia Lai đưa tin']] }
  ];
  function pageName(f) { var ps = (S.posts || []).filter(function (p) { return p.slug === f; })[0]; if (ps) return ps.title; for (var i = 0; i < PAGES.length; i++) for (var j = 0; j < PAGES[i].list.length; j++) if (PAGES[i].list[j][0] === f) return PAGES[i].list[j][1]; return f; }
  function pageUrl(f) { return ROOT + (f === 'index.html' ? '' : f); }
  var metaCache = {};
  function pageMeta(f) {
    if (metaCache[f]) return Promise.resolve(metaCache[f]);
    return fetch(ROOT + f).then(function (r) { return r.text(); }).then(function (t) {
      var m = D.model(t), sd = m.seo;
      var img = sd['og:image'] ? sd['og:image'].value.replace(/^https?:\/\/[^/]+\//, ROOT) : '';
      return (metaCache[f] = { img: img, desc: sd.description ? sd.description.value : '' });
    }).catch(function () { return { img: '', desc: '' }; });
  }

  var VIEWS = {};
  VIEWS['tong-quan'] = function (v) {
    var hr = new Date().getHours(), hi = hr < 11 ? 'Chào buổi sáng' : hr < 14 ? 'Chào buổi trưa' : hr < 18 ? 'Chào buổi chiều' : 'Chào buổi tối';
    v.innerHTML = '<div class="pg"><div class="pg-h"><div><h1>' + hi + ', ' + esc(S.name) + '</h1><p>Sửa nội dung farmblock.vn ngay tại đây: chữ, ảnh, tiếng Anh, tiêu đề và ảnh khi chia sẻ link.</p></div><div class="acts"><a class="pub" href="#/trang">' + ic('edit') + 'Sửa trang</a><a class="btn" href="#/anh">' + ic('image') + 'Thư viện ảnh</a></div></div>' + needToken() +
      '<div class="grid3" style="margin-bottom:16px"><div class="panel stat"><b>14</b><span>trang sửa được</span></div><div class="panel stat"><b id="stHv">…</b><span>bài Học viện</span></div><div class="panel stat"><b id="stImg">…</b><span>ảnh và video trong thư viện</span></div></div>' +
      '<div class="grid2"><div class="panel"><h2>Thay đổi gần đây</h2><div class="hist" id="recent"><p class="hint">Đang tải…</p></div><p style="margin-top:12px"><a href="#/lich-su">Xem tất cả</a></p></div>' +
      '<div class="panel"><h2>Cách dùng nhanh</h2><ol class="guide" style="gap:8px;padding-left:1.2em"><li>Vào <b>Trang</b>, chọn trang cần sửa.</li><li>Bấm vào chữ hoặc ảnh ở khung xem trước bên phải, hoặc sửa thẳng ở cột trái.</li><li>Sửa luôn bản tiếng Anh ngay dưới mỗi dòng (ô vàng là chưa dịch).</li><li>Bấm <b>Lưu và đăng</b>. Khoảng 1–2 phút sau web cập nhật.</li></ol><p style="margin-top:12px"><a href="#/huong-dan">Hướng dẫn đầy đủ</a></p></div></div></div>';
    fetch(ROOT + 'hoc-vien/index.json').then(function (r) { return r.json(); }).then(function (a) { $('#stHv').textContent = a.length; }).catch(function () { $('#stHv').textContent = '86'; });
    if (S.token) {
      gh('/contents/img?ref=' + CFG.branch).then(function (a) { $('#stImg').textContent = a.length; }).catch(function () { $('#stImg').textContent = '–'; });
      gh('/commits?sha=' + CFG.branch + '&per_page=5').then(function (a) { $('#recent').innerHTML = a.map(histRow).join(''); }).catch(function () { $('#recent').innerHTML = '<p class="hint">Không tải được.</p>'; });
    } else { $('#stImg').textContent = '–'; $('#recent').innerHTML = '<p class="hint">Cần khoá GitHub để xem lịch sử.</p>'; }
  };

  VIEWS['trang'] = function (v, args) {
    if (args[0]) return editor(v, args[0], args[1]);
    var s = '<div class="pg"><div class="pg-h"><div><h1>Trang</h1><p>Chọn trang để sửa chữ, ảnh, bản tiếng Anh và thông tin chia sẻ link.</p></div></div>' + needToken();
    var groups = PAGES.slice(); if (S.posts) groups[1] = { g: PAGES[1].g, list: S.posts.map(function (p) { return [p.slug, p.title]; }) };
    if (!S.posts) loadPosts().then(function () { if (location.hash === '#/trang') route(); }).catch(function () {});
    groups.forEach(function (g) {
      s += '<h3 class="grp">' + g.g + '</h3><div class="cards">';
      g.list.forEach(function (p) { s += '<a class="pcard" href="#/trang/' + p[0] + '" data-f="' + p[0] + '"><div class="th"></div><div class="bd"><b>' + esc(p[1]) + '</b><span class="u">/' + (p[0] === 'index.html' ? '' : p[0]) + '</span><span class="ds"></span></div></a>'; });
      s += '</div>';
    });
    v.innerHTML = s + '</div>';
    $$('.pcard', v).forEach(function (c) { pageMeta(c.dataset.f).then(function (m) { if (m.img) $('.th', c).style.backgroundImage = 'url("' + m.img + '")'; $('.ds', c).textContent = m.desc; }); });
  };

  /* ---------- từ điển tiếng Anh (i18n/en/*.js) ---------- */
  function norm(s) { return String(s).replace(/[\s ]+/g, ' ').replace(/Farmblock/g, 'FarmBlock').trim(); }
  function dictParse(src) {
    if (src == null) return {};
    var o = {}; try { new Function('FBI18N', src)({ add: function (x) { for (var k in x) { if (k === '__html') { o.__html = o.__html || {}; for (var s in x[k]) o.__html[s] = x[k][s]; } else if (k === '__re') { Object.defineProperty(o, '__re', { value: (o.__re || []).concat(x[k].map(function (r) { return new RegExp(r[0]); })), enumerable: false, configurable: true }); } else o[norm(k)] = x[k]; } } }); } catch (e) { return null; }
    return o;
  }
  /* sửa từng dòng "khoá":"giá trị" trong file, thêm dòng mới nếu chưa có */
  function dictWrite(src, changes, htmlChanges) {
    var lines = (src || 'FBI18N.add({\n});\n').split('\n');
    var inHtml = false, found = {}, foundH = {};
    var lineKey = function (ln) { var m = /^\s*("(?:[^"\\]|\\.)*")\s*:/.exec(ln); if (!m) return null; try { return JSON.parse(m[1]); } catch (e) { return null; } };
    for (var i = 0; i < lines.length; i++) {
      var ln = lines[i];
      if (/^\s*"__html"\s*:\s*\{\s*$/.test(ln)) { inHtml = true; continue; }
      if (inHtml && /^\s*\}\s*,?\s*$/.test(ln)) { inHtml = false; continue; }
      var k = lineKey(ln); if (k == null) continue;
      var comma = /,\s*$/.test(ln), ind = /^\s*/.exec(ln)[0];
      if (inHtml && htmlChanges.hasOwnProperty(k)) { lines[i] = ind + JSON.stringify(k) + ':' + JSON.stringify(htmlChanges[k]) + (comma ? ',' : ''); foundH[k] = 1; }
      else if (!inHtml) { var nk = norm(k); if (changes.hasOwnProperty(nk) && !found[nk]) { lines[i] = ind + JSON.stringify(k) + ':' + JSON.stringify(changes[nk]) + (comma ? ',' : ''); found[nk] = 1; } }
    }
    var addH = Object.keys(htmlChanges).filter(function (k) { return !foundH[k]; });
    if (addH.length) {
      var hi = lines.findIndex(function (l) { return /^\s*"__html"\s*:\s*\{\s*$/.test(l); });
      var rows = addH.map(function (k) { return JSON.stringify(k) + ':' + JSON.stringify(htmlChanges[k]) + ','; });
      if (hi >= 0) lines.splice.apply(lines, [hi + 1, 0].concat(rows));
      else { var ai = lines.findIndex(function (l) { return /FBI18N\.add\(\{\s*$/.test(l); }); lines.splice.apply(lines, [ai + 1, 0, '"__html":{'].concat(rows.map(function (r, i) { return i === rows.length - 1 ? r.replace(/,$/, '') : r; }), ['},'])); }
    }
    var add = Object.keys(changes).filter(function (k) { return !found[k]; });
    if (add.length) {
      var end = -1; for (var j = lines.length - 1; j >= 0; j--) if (/^\s*\}\s*\)\s*;?\s*$/.test(lines[j])) { end = j; break; }
      if (end < 0) throw new Error('Không tìm thấy cuối file tiếng Anh');
      var pj = end - 1; while (pj >= 0 && !lines[pj].trim()) pj--;
      if (pj >= 0 && !/[,{]\s*$/.test(lines[pj])) lines[pj] = lines[pj].replace(/\s*$/, ',');
      var nr = add.map(function (k, i) { return JSON.stringify(k) + ':' + JSON.stringify(changes[k]) + (i < add.length - 1 ? ',' : ''); });
      lines.splice.apply(lines, [end, 0].concat(nr));
    }
    var out = lines.join('\n');
    if (dictParse(out) === null) throw new Error('File tiếng Anh sau khi sửa bị lỗi, chưa lưu');
    return out;
  }

  /* ---------- xem trước dùng chung ---------- */
  var LANGJS = null;
  function langJs() { return LANGJS ? Promise.resolve(LANGJS) : fetch(ROOT + 'lang.js').then(function (r) { return r.text(); }).then(function (t) { return (LANGJS = t); }); }
  /* biến mã trang thành bản xem trước: base, song ngữ theo lựa chọn (không đụng tuỳ chọn ngôn ngữ của máy), ảnh vừa tải, bấm chữ để chọn */
  function toPreview(html, o) {
    Object.keys(S.fresh).forEach(function (p) { html = html.split('"' + p + '"').join('"' + S.fresh[p] + '"'); });
    var fake = { lang: o.lang || 'vi', path: o.path, dicts: o.dicts || {} };
    var lj = (LANGJS || '').replace(/if \(q && q\[1\] !== 'collect'\) localStorage\.setItem\(KEY, q\[1\]\);/, '')
      .replace('.exec(location.search)', ".exec('?lang=' + __FBP.lang)")
      .replace(/location\.pathname/g, '__FBP.path')
      .replace("d.write('<script src=\"' + base + 'i18n/en/' + src[i] + '.js\"><\\/script>')", "d.write(__FBP.dicts[src[i]] != null ? '<script>' + __FBP.dicts[src[i]] + '<\\/script>' : '<script src=\"' + base + 'i18n/en/' + src[i] + '.js\"><\\/script>')");
    var inj = '<script>var __FBP=' + JSON.stringify(fake).replace(/<\//g, '<\\/') + ';<\/script><script>' + lj.replace(/<\/script/gi, '<\\/script') + '<\/script>';
    html = html.replace(/<head([^>]*)>/i, '<head$1><base href="' + location.origin + ROOT + '">');
    html = html.replace(/<script src="lang\.js"><\/script>/, function () { return inj; });
    var helper = o.click ? '<style>[data-fbe]{cursor:pointer}[data-fbe]:hover{outline:2px dashed #B5E383!important;outline-offset:3px}.fbe-on{outline:3px solid #3A8047!important;outline-offset:3px}</style><script>(function(){function vis(el){for(var e=el;e&&e.nodeType===1;e=e.parentElement){var s=getComputedStyle(e);if(s.visibility==="hidden"||s.display==="none"||+s.opacity<.05)return false}return true}document.addEventListener("click",function(e){var t=null,best=1e12,x=e.clientX,y=e.clientY,A=document.querySelectorAll("[data-fbe]");for(var i=0;i<A.length;i++){var r=A[i].getBoundingClientRect();if(x>=r.left&&x<=r.right&&y>=r.top&&y<=r.bottom&&r.width*r.height<best&&vis(A[i])){best=r.width*r.height;t=A[i]}}if(t){e.preventDefault();e.stopPropagation();parent.postMessage({fbe:+t.getAttribute("data-fbe")},"*")}else if(e.target.closest("a")){e.preventDefault()}},true);document.addEventListener("submit",function(e){e.preventDefault()},true)})();<\/script>' : '';
    if (!o.click) helper = '<script>document.addEventListener("click",function(e){if(e.target.closest("a"))e.preventDefault()},true)<\/script>';
    var bi = html.lastIndexOf('</body>');
    return bi < 0 ? html + helper : html.slice(0, bi) + helper + html.slice(bi);
  }
  /* khung thiết bị: máy tính 16:9, iPad, điện thoại; trang dựng đúng cỡ rồi thu nhỏ vừa khung */
  var DEV = { pc: [1440, 810, 'Máy tính 1440 × 810'], tab: [820, 1180, 'iPad 820 × 1180'], phone: [390, 844, 'Điện thoại 390 × 844'] };
  function devBar(id) { return '<div class="seg" id="' + id + '"><button data-d="pc" aria-pressed="true" title="Máy tính 16:9">' + ic('pc') + '</button><button data-d="tab" aria-pressed="false" title="iPad">' + ic('tab') + '</button><button data-d="phone" aria-pressed="false" title="Điện thoại">' + ic('phone') + '</button></div>'; }
  function devStage(stage, bar) {
    stage.innerHTML = '<div class="pv-dev pc"><iframe title="Xem trước"></iframe></div><div class="pv-load">Đang dựng…</div><span class="pv-size"></span>';
    var box = stage.firstChild, fr = $('iframe', stage), dev = 'pc';
    var fit = function () { var d = DEV[dev], r = stage.getBoundingClientRect(); if (!r.width) return; var sc = Math.min((r.width - 40) / d[0], (r.height - 56) / d[1], 1); box.className = 'pv-dev ' + dev; box.style.width = Math.round(d[0] * sc) + 'px'; box.style.height = Math.round(d[1] * sc) + 'px'; fr.style.width = d[0] + 'px'; fr.style.height = d[1] + 'px'; fr.style.transform = 'scale(' + sc + ')'; $('.pv-size', stage).textContent = d[2] + (sc < 1 ? ' · thu nhỏ ' + Math.round(sc * 100) + '%' : ''); };
    if (bar) $$('button', bar).forEach(function (b) { b.addEventListener('click', function () { dev = b.dataset.d; $$('button', bar).forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); }); fit(); }); });
    if (window.ResizeObserver) new ResizeObserver(fit).observe(stage);
    fit();
    return { frame: fr, fit: fit, show: function (html, cb) { var ld = $('.pv-load', stage); ld.classList.add('on'); var y = 0; try { y = fr.contentWindow.scrollY; } catch (e) {} fr.onload = function () { ld.classList.remove('on'); try { if (y) fr.contentWindow.scrollTo(0, y); } catch (e) {} if (cb) cb(); }; fr.srcdoc = html; } };
  }

  /* khung chia đôi: bên trái ô sửa, bên phải xem trước (Menu, Song ngữ, SEO) */
  var pvMsg = null;
  window.addEventListener('message', function (e) { if (pvMsg && e.data && e.data.fbe) pvMsg(e.data.fbe); });
  function splitShell(v, o) {
    var noDev = o.dev === false;
    v.innerHTML = '<div class="ed-wrap"><div class="ed-bar">' + (o.back ? '<a class="btn sm" href="' + o.back[0] + '">' + ic('back') + esc(o.back[1]) + '</a>' : '') + '<h1><span>' + esc(o.title) + '</span>' + (o.tag ? '<span class="tag">' + esc(o.tag) + '</span>' : '') + '</h1>' + (o.acts || '') + '</div>' +
      '<div class="ed" id="ed"><div class="ed-l' + (o.tools ? '' : ' nt') + '">' + (o.tools ? '<div class="ed-tabs">' + o.tools + '</div>' : '') + '<div class="ed-list" id="spL">' + (o.left || '') + '</div></div>' +
      '<div class="pv"><div class="pv-bar"><b>' + esc(o.pvTitle || 'Xem trước') + '</b>' + (o.langs ? '<div class="seg" id="spLang"><button data-l="vi" aria-pressed="' + (o.lang !== 'en') + '">VI</button><button data-l="en" aria-pressed="' + (o.lang === 'en') + '">EN</button></div>' : '') + (noDev ? '' : devBar('spDev')) + '</div><div class="pv-stage' + (noDev ? ' doc' : '') + '" id="spStage"></div></div></div>' +
      '<button class="pub dk" id="pvToggle" style="position:fixed;right:16px;bottom:16px;z-index:40;display:none">' + ic('eye') + 'Xem trước</button></div>';
    var mq = matchMedia('(max-width:1100px)'), t = $('#pvToggle');
    var mqf = function () { if (t.isConnected) t.style.display = mq.matches ? 'inline-flex' : 'none'; }; mqf(); mq.addEventListener('change', mqf);
    var st = noDev ? { stage: $('#spStage') } : devStage($('#spStage'), $('#spDev'));
    st.stage = $('#spStage');
    t.addEventListener('click', function () { var on = $('#ed').classList.toggle('show-pv'); t.innerHTML = on ? ic('edit') + 'Quay lại sửa' : ic('eye') + 'Xem trước'; if (on && st.fit) st.fit(); });
    if (o.langs) $$('#spLang button').forEach(function (b) { b.addEventListener('click', function () { $$('#spLang button').forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); }); if (o.onLang) o.onLang(b.dataset.l); }); });
    /* tô khung chỗ đang sửa trong bản xem trước, cuộn tới nếu đang khuất */
    st.mark = function (id, scroll) {
      var fr = st.frame, doc; try { doc = fr.contentDocument; } catch (e) { return null; } if (!doc) return null;
      $$('.fbe-on', doc).forEach(function (x) { x.classList.remove('fbe-on'); });
      if (id == null) return null;
      var el = doc.querySelector('[data-fbe="' + id + '"]'); if (!el) return null;
      el.classList.add('fbe-on');
      if (scroll) { var r = el.getBoundingClientRect(), w = fr.contentWindow; if (r.top < 0 || r.bottom > w.innerHeight) w.scrollTo({ top: w.scrollY + r.top - w.innerHeight / 3, behavior: 'instant' }); }
      return el;
    };
    return st;
  }

  /* ---------- trình sửa trang ---------- */
  function editor(v, file, tab0) {
    var page = file.replace(/\.html$/, ''), dictPath = 'i18n/en/' + page + '.js';
    var E = { file: file, src: '', sha: null, dsrc: null, dsha: null, dict: {}, chung: {}, m: null, ed: {}, lang: 'vi', dev: 'pc', tab: 'nd', showEn: true, sel: null };
    v.innerHTML = '<div class="ed-wrap"><div class="ed-bar"><a class="btn sm" href="#/trang">' + ic('back') + 'Trang</a><h1><span>' + esc(pageName(file)) + '</span><span class="tag">/' + (file === 'index.html' ? '' : esc(file)) + '</span></h1>' +
      '<span class="cnt" id="edCnt"></span><button class="btn sm" id="edUndo" hidden>' + ic('undo') + 'Bỏ thay đổi</button><a class="btn sm hide-s" target="_blank" rel="noopener" href="' + pageUrl(file) + '">' + ic('ext') + 'Xem trên web</a>' +
      '<button class="pub" id="edSave" aria-disabled="true">' + ic('up') + 'Lưu và đăng</button></div>' +
      '<div class="ed" id="ed"><div class="ed-l"><div class="ed-tabs"><div class="seg" id="edTab"><button data-t="nd" aria-pressed="true">Nội dung</button><button data-t="seo" aria-pressed="false">SEO, chia sẻ</button></div>' +
      '<input class="in" id="edQ" type="search" placeholder="Tìm chữ…" style="flex:1;min-width:80px"><label class="ck" style="color:var(--muted);font-size:.85rem;white-space:nowrap"><input type="checkbox" id="edEn" checked> Tiếng Anh</label></div>' +
      '<div class="ed-list" id="edList"><p class="empty">Đang tải trang…</p></div></div>' +
      '<div class="pv"><div class="pv-bar"><b>Xem trước</b><div class="seg" id="pvLang"><button data-l="vi" aria-pressed="true">VI</button><button data-l="en" aria-pressed="false">EN</button></div><div class="seg" id="pvDev"><button data-d="pc" aria-pressed="true" title="Máy tính 16:9">' + ic('pc') + '</button><button data-d="tab" aria-pressed="false" title="iPad">' + ic('tab') + '</button><button data-d="phone" aria-pressed="false" title="Điện thoại">' + ic('phone') + '</button></div></div>' +
      '<div class="pv-stage" id="pvStage"><div class="pv-dev pc" id="pvBox"><iframe id="pv" title="Xem trước trang"></iframe></div><div class="pv-load" id="pvLoad">Đang dựng…</div><span class="pv-size" id="pvSize"></span></div></div></div>' +
      '<button class="pub dk" id="pvToggle" style="position:fixed;right:16px;bottom:16px;z-index:40;display:none">' + ic('eye') + 'Xem trước</button></div>';
    var mq = matchMedia('(max-width:1100px)'), pvT = $('#pvToggle');
    var mqf = function () { pvT.style.display = mq.matches ? 'inline-flex' : 'none'; }; mqf(); mq.addEventListener('change', mqf);
    pvT.addEventListener('click', function () { var on = $('#ed').classList.toggle('show-pv'); pvT.innerHTML = on ? ic('edit') + 'Quay lại sửa' : ic('eye') + 'Xem trước'; if (on) { fit(); render(); } });

    Promise.all([readFile(file), readFile(dictPath), readFile('i18n/en/chung.js'), langJs()]).then(function (r) {
      if (r[0].text == null) throw new Error('Không đọc được ' + file);
      E.src = r[0].text; E.sha = r[0].sha; E.dsrc = r[1].text; E.dsha = r[1].sha; E.dict = dictParse(E.dsrc) || {}; E.chung = dictParse(r[2].text) || {};
      load(); if (tab0 === 'seo') setTab('seo');
    }).catch(function (e) { $('#edList').innerHTML = '<p class="empty">' + esc(e.message) + '</p>'; });

    function load() { E.m = D.model(E.src); E.ed = {}; E.seoEd = {}; draw(); render(); count(); }
    function enOf(vi) { var k = norm(vi); if (!k) return ''; if (E.dict.hasOwnProperty(k)) return E.dict[k]; if (E.chung.hasOwnProperty(k)) return E.chung[k]; return ''; }
    function pieces(html) { var t = document.createElement('div'); t.innerHTML = html; var a = [], w = document.createTreeWalker(t, 4), n; while ((n = w.nextNode())) { var s = norm(n.nodeValue); if (/[A-Za-zÀ-ỹ]/.test(s)) a.push(s); } return a; }
    function itemHtml(it) { return E.ed[it.id] && E.ed[it.id].html != null ? E.ed[it.id].html : it.html; }
    function edOf(it) { return E.ed[it.id] || (E.ed[it.id] = {}); }
    var LBL = { h1: 'Tiêu đề chính', h2: 'Tiêu đề phần', h3: 'Tiêu đề nhỏ', h4: 'Tiêu đề nhỏ', h5: 'Tiêu đề nhỏ', h6: 'Tiêu đề nhỏ', p: 'Đoạn văn', li: 'Dòng danh sách', a: 'Nút, liên kết', button: 'Nút', figcaption: 'Chú thích ảnh', blockquote: 'Trích dẫn', td: 'Ô bảng', th: 'Ô bảng', label: 'Nhãn', summary: 'Câu hỏi' };

    function draw() {
      var L = $('#edList'), q = norm($('#edQ').value).toLowerCase();
      if (E.tab === 'seo') return drawSeo(L);
      var s = '';
      E.m.secs.forEach(function (sec) {
        var its = sec.items.filter(function (it) { return !q || (it.kind === 'text' ? norm(it.text) : it.src.value).toLowerCase().indexOf(q) >= 0; });
        if (!its.length) return;
        s += '<div class="sec" data-s="' + sec.idx + '"><button type="button">' + ic('chev') + '<span>' + esc(sec.name) + '</span><i>' + its.length + '</i></button><div class="its">';
        its.forEach(function (it) { s += it.kind === 'img' ? imgCard(it) : textCard(it); });
        s += '</div></div>';
      });
      L.innerHTML = s || '<p class="empty">Không có chữ nào khớp.</p>';
      L.classList.toggle('hide-en', !E.showEn);
      $$('.sec>button', L).forEach(function (b) { b.addEventListener('click', function () { b.parentNode.classList.toggle('closed'); }); });
      $$('.it', L).forEach(bindCard);
    }
    function textCard(it) {
      var html = itemHtml(it), lbl = LBL[it.tag] || 'Chữ', d = E.ed[it.id];
      var s = '<div class="it' + (d && dirtyItem(it) ? ' dirty' : '') + '" data-id="' + it.id + '"><div class="it-h"><span class="lg">VI</span>' + lbl + '<span class="r"><button type="button" data-a="go" title="Tìm trên khung xem trước">' + ic('eye').replace('<svg', '<svg style="width:16px;height:16px"') + '</button></span></div>' +
        '<div class="rt ' + it.tag + '" contenteditable="true" spellcheck="false" data-f="vi">' + html + '</div>';
      if (it.href) s += '<div class="ln"><span>Liên kết</span><input class="in mono" data-f="href" value="' + esc(d && d.href != null ? d.href : it.href.value) + '"></div>';
      s += '<div class="en-rows" data-f="en">' + enRows(it) + '</div></div>';
      return s;
    }
    function enRows(it) {
      var d = E.ed[it.id] || {};
      if (it.elId && E.dict.__html && E.dict.__html.hasOwnProperty('#' + it.elId)) {
        var hv = d.enHtml != null ? d.enHtml : E.dict.__html['#' + it.elId];
        return '<div class="en-row"><div class="it-h"><span class="lg en">EN</span>Cả khối</div><div class="rt ' + it.tag + '" contenteditable="true" spellcheck="false" data-f="enh">' + hv + '</div></div>';
      }
      var ps = pieces(itemHtml(it)), en = d.en || {}, s = '';
      ps.forEach(function (p, i) {
        var val = en.hasOwnProperty(p) ? en[p] : enOf(p);
        s += '<div class="en-row">' + (ps.length > 1 ? '<small>' + esc(p) + '</small>' : '') + '<div style="display:flex;gap:8px;align-items:center"><span class="lg en">EN</span><input class="in" data-p="' + esc(p) + '" value="' + esc(val) + '" placeholder="Chưa có bản tiếng Anh"></div></div>';
      });
      return s;
    }
    function imgCard(it) {
      var d = E.ed[it.id] || {}, src = d.src != null ? d.src : it.src.value, alt = d.alt != null ? d.alt : (it.alt ? it.alt.value : '');
      var en = d.altEn != null ? d.altEn : enOf(alt);
      return '<div class="it' + (dirtyItem(it) ? ' dirty' : '') + '" data-id="' + it.id + '"><div class="it-h">Ảnh<span class="r"><button type="button" data-a="go">Tìm</button></span></div><div class="im"><img src="' + esc(imgUrl(src)) + '" alt=""><div class="ac"><span class="p">' + esc(src) + '</span><div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn sm" type="button" data-a="pick">' + ic('image') + 'Đổi ảnh</button></div></div></div>' +
        '<div class="ln"><span>Mô tả ảnh</span><input class="in" data-f="alt" value="' + esc(alt) + '" placeholder="Mô tả ngắn cho người khiếm thị và Google"></div>' +
        (alt ? '<div class="en-rows"><div style="display:flex;gap:8px;align-items:center"><span class="lg en">EN</span><input class="in" data-f="altEn" value="' + esc(en) + '" placeholder="Chưa có bản tiếng Anh"></div></div>' : '') + '</div>';
    }
    function imgUrl(p) { if (S.fresh[p]) return S.fresh[p]; if (/^(https?:|data:)/.test(p)) return p; return ROOT + p.replace(/^\.?\//, ''); }
    function dirtyItem(it) {
      var d = E.ed[it.id]; if (!d) return false;
      if (it.kind === 'img') return (d.src != null && d.src !== it.src.value) || (d.alt != null && d.alt !== (it.alt ? it.alt.value : '')) || d.altEn != null;
      return (d.html != null && d.html !== d.base) || (d.href != null && d.href !== it.href.value) || !!d.en || d.enHtml != null;
    }
    function bindCard(c) {
      var it = E.m.items[+c.dataset.id - 1];
      c.addEventListener('focusin', function () { select(it, true); });
      var vi = $('[data-f="vi"]', c);
      if (vi) {
        var d0 = edOf(it); if (d0.base == null) d0.base = vi.innerHTML; /* bản trình duyệt chuẩn hoá, để so có sửa thật không */
        vi.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); document.execCommand('insertLineBreak'); } });
        vi.addEventListener('paste', function (e) { e.preventDefault(); document.execCommand('insertText', false, (e.clipboardData || window.clipboardData).getData('text/plain').replace(/\s*\n\s*/g, ' ')); });
        vi.addEventListener('input', function () {
          var d = edOf(it); var hh = vi.innerHTML.replace(/<br>$/, '');
          if (d.base.indexOf('&nbsp;') < 0) hh = hh.replace(/&nbsp;/g, ' ');
          d.html = hh; liveText(it, hh);
          var box = $('[data-f="en"]', c); if (!$('[data-f="enh"]', box)) { keepEn(it, box); box.innerHTML = enRows(it); bindEn(it, box); }
          mark(c, it);
        });
      }
      var hr = $('[data-f="href"]', c); if (hr) hr.addEventListener('input', function () { edOf(it).href = hr.value.trim(); mark(c, it); });
      var al = $('[data-f="alt"]', c); if (al) al.addEventListener('input', function () { edOf(it).alt = al.value; mark(c, it); });
      var ae = $('[data-f="altEn"]', c); if (ae) ae.addEventListener('input', function () { edOf(it).altEn = ae.value; mark(c, it); });
      var box = $('[data-f="en"]', c); if (box) bindEn(it, box);
      $$('[data-a]', c).forEach(function (b) {
        b.addEventListener('click', function () {
          if (b.dataset.a === 'go') select(it, true, true);
          if (b.dataset.a === 'pick') picker(function (path) { edOf(it).src = path; $('img', c).src = imgUrl(path); $('.p', c).textContent = path; liveImg(it, path); mark(c, it); });
        });
      });
    }
    function keepEn(it, box) { var d = edOf(it); $$('input[data-p]', box).forEach(function (i) { if (i.dataset.touched) { d.en = d.en || {}; d.en[i.dataset.p] = i.value; } }); }
    function bindEn(it, box) {
      $$('input[data-p]', box).forEach(function (i) { i.addEventListener('input', function () { i.dataset.touched = 1; var d = edOf(it); d.en = d.en || {}; d.en[i.dataset.p] = i.value; mark(box.closest('.it'), it); if (E.lang === 'en') renderSoon(); }); });
      var eh = $('[data-f="enh"]', box);
      if (eh) { var base = eh.innerHTML; eh.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); document.execCommand('insertLineBreak'); } }); eh.addEventListener('input', function () { var d = edOf(it); d.enHtml = eh.innerHTML === base ? null : eh.innerHTML.replace(/<br>$/, ''); mark(box.closest('.it'), it); if (E.lang === 'en') renderSoon(); }); }
    }
    function mark(c, it) { c.classList.toggle('dirty', dirtyItem(it)); count(); }
    function changed() { var n = 0; E.m.items.forEach(function (it) { if (dirtyItem(it)) n++; }); Object.keys(E.seoEd).forEach(function (k) { if (E.seoEd[k] != null) n++; }); return n; }
    function count() {
      var n = changed();
      $('#edCnt').textContent = n ? n + ' chỗ đã sửa, chưa lưu' : 'Chưa sửa gì';
      $('#edSave').setAttribute('aria-disabled', n && S.token ? 'false' : 'true');
      $('#edSave').title = S.token ? '' : 'Cần cài khoá GitHub ở Cài đặt';
      $('#edUndo').hidden = !n;
    }
    leaveGuard = function () { return !!(E.m && changed()); };

    /* SEO */
    var SEOF = [['title', 'Tiêu đề trên tab trình duyệt và Google', 60], ['description', 'Mô tả trên Google', 160], ['og:title', 'Tiêu đề khi chia sẻ link (Zalo, Facebook, Telegram)', 70], ['og:description', 'Mô tả khi chia sẻ link', 200]];
    function seoVal(k) { return E.seoEd[k] != null ? E.seoEd[k] : (E.m.seo[k] ? E.m.seo[k].value : ''); }
    function drawSeo(L) {
      var sd = E.m.seo, s = '<div class="seo">';
      SEOF.forEach(function (f) {
        if (!sd[f[0]]) return;
        var val = seoVal(f[0]), en = E.seoEd['en:' + f[0]] != null ? E.seoEd['en:' + f[0]] : enOf(val);
        s += '<div class="fld"><label>' + f[1] + '<small><span data-c="' + f[0] + '">' + val.length + '</span>/' + f[2] + ' ký tự</small></label>' + (f[2] > 70 ? '<textarea class="ta" data-k="' + f[0] + '" rows="3">' + esc(val) + '</textarea>' : '<input class="in" data-k="' + f[0] + '" value="' + esc(val) + '">') +
          '<div style="display:flex;gap:8px;align-items:center"><span class="lg en">EN</span><input class="in" data-k="en:' + f[0] + '" value="' + esc(en) + '" placeholder="Chưa có bản tiếng Anh"></div></div>';
      });
      if (sd['og:image']) {
        var im = seoVal('og:image');
        s += '<div class="fld"><label>Ảnh khi chia sẻ link<small>1200 × 630, tự cắt và nén JPG</small></label><div style="display:flex;gap:10px;flex-wrap:wrap"><button class="btn sm" type="button" id="ogPick">' + ic('image') + 'Đổi ảnh chia sẻ</button></div></div>';
        s += '<div class="fld"><label>Xem trước khi gửi link</label><div class="share"><div class="si" style="background-image:url(&quot;' + esc(imgUrl(im.replace(/^https?:\/\/[^/]+\//, '').replace(/\?.*$/, ''))) + '&quot;)"></div><div class="st"><small>FarmBlock</small><b id="shT">' + esc(seoVal('og:title') || seoVal('title')) + '</b><span id="shD">' + esc(seoVal('og:description') || seoVal('description')) + '</span></div></div><p class="hint" style="margin-top:6px">Zalo, Telegram, Facebook lưu bản cũ một thời gian. Đổi ảnh thì địa chỉ ảnh có thêm ngày để các app lấy bản mới.</p></div>';
      }
      L.innerHTML = s + '</div>';
      $$('[data-k]', L).forEach(function (i) {
        i.addEventListener('input', function () {
          var k = i.dataset.k, orig = k.indexOf('en:') === 0 ? enOf(seoVal(k.slice(3))) : (E.m.seo[k] ? E.m.seo[k].value : '');
          E.seoEd[k] = i.value === orig ? null : i.value;
          var c = $('[data-c="' + k + '"]', L); if (c) c.textContent = i.value.length;
          if ($('#shT')) { $('#shT').textContent = seoVal('og:title') || seoVal('title'); $('#shD').textContent = seoVal('og:description') || seoVal('description'); }
          count();
        });
      });
      var op = $('#ogPick', L);
      if (op) op.addEventListener('click', function () { picker(function (path) { E.seoEd['og:image'] = CFG.site + path + '?v=' + today(); drawSeo(L); count(); }, { og: page }); });
    }

    /* xem trước */
    var rT;
    function renderSoon() { clearTimeout(rT); rT = setTimeout(render, 700); }
    function build(forPreview) {
      var m = E.m, edits = [], dictCh = {}, htmlCh = {}, src = E.src;
      m.items.forEach(function (it) {
        var d = E.ed[it.id];
        if (forPreview) edits.push({ start: it.el.start + 1 + it.el.tag.length, end: it.el.start + 1 + it.el.tag.length, text: ' data-fbe="' + it.id + '"' });
        if (!d) return;
        if (it.kind === 'text') {
          if (d.html != null && d.html !== d.base) edits.push({ start: it.el.openEnd, end: it.el.closeStart, text: d.html });
          if (d.href != null && d.href !== it.href.value) edits.push(D.attrEdit(it.href, d.href));
          if (d.enHtml != null) htmlCh['#' + it.elId] = d.enHtml;
          var ps = pieces(itemHtml(it));
          if (d.en || (d.html != null && d.html !== d.base)) ps.forEach(function (p) { var v = d.en && d.en.hasOwnProperty(p) ? d.en[p] : enOf(p); if (v && v !== enOf(p)) dictCh[p] = v; else if (v && !E.dict.hasOwnProperty(p) && !E.chung.hasOwnProperty(p)) dictCh[p] = v; });
        } else {
          if (d.src != null && d.src !== it.src.value) { edits.push(D.attrEdit(it.src, d.src)); it.sources.forEach(function (a) { edits.push(D.attrEdit(a, d.src)); }); }
          var alt0 = it.alt ? it.alt.value : '';
          if (d.alt != null && d.alt !== alt0) edits.push(it.alt ? D.attrEdit(it.alt, d.alt) : D.attrAdd(it.el, 'alt', d.alt));
          var altNow = d.alt != null ? d.alt : alt0;
          var ae = d.altEn != null ? d.altEn : enOf(alt0);
          if (altNow && ae && (d.altEn != null || d.alt != null) && ae !== enOf(altNow)) dictCh[norm(altNow)] = ae;
        }
      });
      Object.keys(E.seoEd).forEach(function (k) {
        var val = E.seoEd[k]; if (val == null) return;
        if (k.indexOf('en:') === 0) { var vi = seoVal(k.slice(3)); if (vi && val) dictCh[norm(vi)] = val; return; }
        var f = m.seo[k]; if (!f) return;
        if (f.text) edits.push({ start: f.start, end: f.end, text: D.escText(val) }); else edits.push(D.attrEdit(f.a, val));
        var tw = { 'og:title': 'twitter:title', 'og:description': 'twitter:description', 'og:image': 'twitter:image' }[k];
        if (tw && m.seo[tw] && m.seo[tw].value === f.value) edits.push(D.attrEdit(m.seo[tw].a, val));
        /* sửa tiếng Việt mà bản Anh cũ vẫn còn: chuyển bản Anh sang khoá mới */
        if (E.seoEd['en:' + k] == null) { var oe = enOf(f.value); if (oe && !enOf(val)) dictCh[norm(val)] = oe; }
      });
      /* bản Anh của chữ đã sửa: giữ nghĩa cũ theo vị trí nếu số mảnh không đổi */
      m.items.forEach(function (it) {
        var d = E.ed[it.id]; if (!d || it.kind !== 'text' || d.html == null || d.html === d.base) return;
        var a = pieces(it.html), b = pieces(d.html);
        if (a.length === b.length) b.forEach(function (p, i) { if (!(d.en && d.en.hasOwnProperty(p)) && !enOf(p) && enOf(a[i])) dictCh[p] = enOf(a[i]); });
      });
      return { html: D.splice(src, edits), dictCh: dictCh, htmlCh: htmlCh };
    }
    function render() {
      if (!E.m || ($('#ed').offsetParent === null)) return;
      var pv = $('#pv'), b = build(true), html = b.html, ld = $('#pvLoad');
      ld.classList.add('on');
      var dsrc = E.dsrc || '';
      try { if (Object.keys(b.dictCh).length || Object.keys(b.htmlCh).length) dsrc = dictWrite(E.dsrc, b.dictCh, b.htmlCh); } catch (e) {}
      var dk = {}; dk[page] = dsrc;
      html = toPreview(html, { path: ROOT + file, lang: E.lang, dicts: dk, click: true });
      var y = 0; try { y = pv.contentWindow.scrollY; } catch (e) {}
      pv.onload = function () { ld.classList.remove('on'); try { if (y) pv.contentWindow.scrollTo(0, y); } catch (e) {} if (E.sel) hl(E.sel, false); };
      pv.srcdoc = html;
    }
    function pvEl(it) { try { return $('[data-fbe="' + it.id + '"]', $('#pv').contentDocument); } catch (e) { return null; } }
    function liveText(it, html) { if (E.lang === 'en') return renderSoon(); var el = pvEl(it); if (el) el.innerHTML = html; }
    function liveImg(it, path) { var el = pvEl(it); if (!el) return; el.src = imgUrl(path); el.removeAttribute('srcset'); if (el.parentNode && el.parentNode.tagName === 'PICTURE') $$('source', el.parentNode).forEach(function (s) { s.srcset = imgUrl(path); }); }
    function hl(it, scroll) {
      var doc; try { doc = $('#pv').contentDocument; } catch (e) { return; }
      if (!doc) return;
      $$('.fbe-on', doc).forEach(function (x) { x.classList.remove('fbe-on'); });
      var el = pvEl(it); if (!el) return;
      el.classList.add('fbe-on');
      if (scroll) { var r = el.getBoundingClientRect(), w = $('#pv').contentWindow; w.scrollTo({ top: w.scrollY + r.top - w.innerHeight / 3, behavior: 'instant' }); }
    }
    function select(it, fromPanel, scroll) {
      E.sel = it;
      $$('.it.on').forEach(function (x) { x.classList.remove('on'); });
      var c = $('.it[data-id="' + it.id + '"]'); if (c) c.classList.add('on');
      hl(it, scroll);
      if (!fromPanel && c) {
        var sec = c.closest('.sec'); if (sec) sec.classList.remove('closed');
        c.scrollIntoView({ block: 'center', behavior: 'smooth' });
        var f = $('[data-f="vi"]', c) || $('input', c); if (f) setTimeout(function () { f.focus({ preventScroll: true }); }, 350);
      }
    }
    var onMsg = function (e) { if (e.data && e.data.fbe && E.m && $('#ed')) { if (E.tab !== 'nd') setTab('nd'); select(E.m.items[e.data.fbe - 1], false); } };
    window.addEventListener('message', onMsg);
    /* gỡ lắng nghe khi rời trang sửa */
    window.addEventListener('hashchange', function off() { if (!$('#ed')) { window.removeEventListener('message', onMsg); window.removeEventListener('hashchange', off); } });

    function setTab(t) { E.tab = t; $$('#edTab button').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.t === t ? 'true' : 'false'); }); $('#edQ').style.visibility = t === 'nd' ? '' : 'hidden'; draw(); }
    $$('#edTab button').forEach(function (b) { b.addEventListener('click', function () { setTab(b.dataset.t); }); });
    $$('#pvLang button').forEach(function (b) { b.addEventListener('click', function () { E.lang = b.dataset.l; $$('#pvLang button').forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); }); render(); }); });
    $$('#pvDev button').forEach(function (b) { b.addEventListener('click', function () { E.dev = b.dataset.d; $$('#pvDev button').forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); }); fit(); }); });
    /* khung xem trước: dựng trang ở đúng cỡ thiết bị rồi thu nhỏ vừa khung (máy tính 16:9, iPad, điện thoại) */
    var DEV = { pc: [1440, 810, 'Máy tính 1440 × 810'], tab: [820, 1180, 'iPad 820 × 1180'], phone: [390, 844, 'Điện thoại 390 × 844'] };
    function fit() {
      var st = $('#pvStage'), box = $('#pvBox'), fr = $('#pv'); if (!st) return;
      var d = DEV[E.dev], r = st.getBoundingClientRect(); if (!r.width) return;
      var sc = Math.min((r.width - 40) / d[0], (r.height - 56) / d[1], 1);
      box.className = 'pv-dev ' + E.dev; box.style.width = Math.round(d[0] * sc) + 'px'; box.style.height = Math.round(d[1] * sc) + 'px';
      fr.style.width = d[0] + 'px'; fr.style.height = d[1] + 'px'; fr.style.transform = 'scale(' + sc + ')';
      $('#pvSize').textContent = d[2] + (sc < 1 ? ' · thu nhỏ ' + Math.round(sc * 100) + '%' : '');
    }
    if (window.ResizeObserver) new ResizeObserver(fit).observe($('#pvStage'));
    fit();
    var qT; $('#edQ').addEventListener('input', function () { clearTimeout(qT); qT = setTimeout(draw, 200); });
    $('#edEn').addEventListener('change', function () { E.showEn = this.checked; $('#edList').classList.toggle('hide-en', !E.showEn); });
    $('#edUndo').addEventListener('click', function () { if (confirm('Bỏ mọi thay đổi chưa lưu của trang này?')) load(); });

    $('#edSave').addEventListener('click', function () {
      var btn = this; if (btn.getAttribute('aria-disabled') === 'true') { if (!S.token) toast('Cần cài khoá GitHub ở Cài đặt trước khi lưu.', 1); return; }
      var b; try { b = build(false); } catch (e) { return toast(e.message, 1); }
      var files = [{ path: file, content: b.html }], dnew = null;
      if (Object.keys(b.dictCh).length || Object.keys(b.htmlCh).length) { try { dnew = dictWrite(E.dsrc, b.dictCh, b.htmlCh); } catch (e) { return toast(e.message, 1); } files.push({ path: dictPath, content: dnew }); }
      btn.setAttribute('aria-disabled', 'true'); status('Đang lưu…', 'busy');
      Promise.all([gh('/contents/' + file + '?ref=' + CFG.branch), E.dsha ? gh('/contents/' + dictPath + '?ref=' + CFG.branch) : Promise.resolve(null)]).then(function (r) {
        if (r[0].sha !== E.sha || (r[1] && r[1].sha !== E.dsha)) throw new Error('Trang vừa được người khác sửa. Tải lại trang (F5) rồi sửa lại nhé.');
        return commit(files, msgBy('sửa trang ' + pageName(file)));
      }).then(function () { return Promise.all([readFile(file), readFile(dictPath)]); }).then(function (r) {
        E.src = r[0].text; E.sha = r[0].sha; E.dsrc = r[1].text; E.dsha = r[1].sha; E.dict = dictParse(E.dsrc) || {}; metaCache = {};
        var keep = $('#edList').scrollTop; load(); $('#edList').scrollTop = keep;
        status('Đã lưu ' + fmtDate(Date.now()).slice(11)); toast('Đã lưu. Web cập nhật sau khoảng 1–2 phút.');
      }).catch(function (e) { status('Lưu lỗi', 'err'); toast(e.message, 1); count(); });
    });
  }

  /* ---------- chọn / tải ảnh ---------- */
  var libCache = null;
  function listImg() {
    if (!S.token) return Promise.reject(new Error('Cần khoá GitHub để xem thư viện ảnh.'));
    if (libCache) return Promise.resolve(libCache);
    return gh('/contents/img?ref=' + CFG.branch).then(function (a) { libCache = a.filter(function (x) { return x.type === 'file'; }); return libCache; });
  }
  function isImg(n) { return /\.(webp|jpe?g|png|gif|svg|avif)$/i.test(n); }
  function slug(s) { return s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase().replace(/\.[a-z0-9]+$/, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 48) || 'anh'; }
  /* nén ảnh: webp tối đa 2000px; ảnh chia sẻ link: JPG 1200x630 cắt giữa */
  function convert(srcUrl, og) {
    return new Promise(function (res, rej) {
      var im = new Image(); im.crossOrigin = 'anonymous';
      im.onload = function () {
        var w = im.naturalWidth, hh = im.naturalHeight, c = document.createElement('canvas'), x = c.getContext('2d'), type, q;
        if (og) { c.width = 1200; c.height = 630; var sc = Math.max(1200 / w, 630 / hh); x.drawImage(im, (1200 - w * sc) / 2, (630 - hh * sc) / 2, w * sc, hh * sc); type = 'image/jpeg'; q = .86; }
        else { var k = Math.min(1, 2000 / Math.max(w, hh)); c.width = Math.round(w * k); c.height = Math.round(hh * k); x.drawImage(im, 0, 0, c.width, c.height); type = 'image/webp'; q = .84; }
        res({ url: c.toDataURL(type, q), ext: og ? 'jpg' : 'webp', w: c.width, h: c.height });
      };
      im.onerror = function () { rej(new Error('Không đọc được ảnh')); };
      im.src = srcUrl;
    });
  }
  function uploadFile(file, og) {
    var name = slug(file.name);
    return new Promise(function (res) { var r = new FileReader(); r.onload = function () { res(r.result); }; r.readAsDataURL(file); }).then(function (du) {
      if (/svg|gif/.test(file.type) && !og) return { url: du, ext: file.type.indexOf('svg') >= 0 ? 'svg' : 'gif' };
      return convert(du, og);
    }).then(function (o) { return saveImage(o, og ? 'og-' + og + '-' + today() : name); });
  }
  function saveImage(o, base) {
    var names = (libCache || []).map(function (x) { return x.name; }), nm = base + '.' + o.ext, i = 2;
    while (names.indexOf(nm) >= 0) nm = base + '-' + (i++) + '.' + o.ext;
    var path = 'img/' + nm;
    status('Đang tải ảnh…', 'busy');
    return commit([{ path: path, b64: o.url.split(',')[1] }], msgBy('thêm ảnh ' + nm)).then(function () {
      S.fresh[path] = o.url; if (libCache) libCache.unshift({ name: nm, path: path, size: Math.round(o.url.length * .75), type: 'file' });
      status('Đã tải ảnh lên'); return path;
    }).catch(function (e) { status('Lỗi tải ảnh', 'err'); throw e; });
  }
  /* bản nhỏ (-s, -m, -1200) gộp vào ảnh gốc; ô xem dùng bản nhỏ nhất để thư viện nhẹ */
  var VAR = /-(s|m|1200|800)(?=\.[a-z0-9]+$)/i;
  function thumbOf(x, list) {
    if (S.fresh[x.path]) return S.fresh[x.path];
    var dot = x.path.lastIndexOf('.'), base = x.path.slice(0, dot), ext = x.path.slice(dot);
    var names = {}; list.forEach(function (y) { names[y.path] = y; });
    var c = [base + '-s' + ext, base + '-s.webp', base + '-800' + ext, base + '-m' + ext, base + '-1200' + ext].filter(function (p) { return names[p]; });
    return ROOT + (c[0] || x.path);
  }
  function libGrid(list, q, pick, limit) {
    q = (q || '').toLowerCase(); limit = limit || 48;
    var have = {}; list.forEach(function (y) { have[y.path] = 1; });
    var a = list.filter(function (x) {
      if (q) return x.name.toLowerCase().indexOf(q) >= 0;
      return !(VAR.test(x.path) && have[x.path.replace(VAR, '')]);
    }).filter(function (x) { return pick ? isImg(x.name) : true; });
    var out = a.slice(0, limit).map(function (x) {
      var th = isImg(x.name) ? '<img loading="lazy" decoding="async" src="' + esc(thumbOf(x, list)) + '" alt="">' : '<span class="vd">' + esc(x.name.split('.').pop().toUpperCase()) + '</span>';
      return '<button type="button" data-p="' + esc(x.path) + '">' + th + '<small><b>' + esc(x.name) + '</b>' + (x.size ? Math.round(x.size / 1024) + ' KB' : '') + '</small></button>';
    }).join('');
    if (a.length > limit) out += '<div class="more"><button type="button" class="btn" data-more>Xem thêm ' + Math.min(48, a.length - limit) + ' / còn ' + (a.length - limit) + '</button></div>';
    return { html: out || '<p class="hint">Không có ảnh nào.</p>', n: a.length };
  }
  function dropZone(onFiles, label) {
    var d = h('<label class="drop">' + ic('up') + '<b>' + (label || 'Kéo ảnh vào đây hoặc bấm để chọn') + '</b><span>JPG, PNG, WebP. Ảnh tự nén sang WebP, tối đa 2000px.</span><input type="file" accept="image/*" multiple hidden></label>');
    var inp = $('input', d);
    inp.addEventListener('change', function () { if (inp.files.length) onFiles([].slice.call(inp.files)); inp.value = ''; });
    d.addEventListener('dragover', function (e) { e.preventDefault(); d.classList.add('over'); });
    d.addEventListener('dragleave', function () { d.classList.remove('over'); });
    d.addEventListener('drop', function (e) { e.preventDefault(); d.classList.remove('over'); onFiles([].slice.call(e.dataTransfer.files).filter(function (f) { return /^image\//.test(f.type); })); });
    return d;
  }
  function modal(html, cls) { var m = $('#modal'), b = $('#modalBox'); b.className = 'modal-box' + (cls ? ' ' + cls : ''); b.innerHTML = html; m.hidden = false; var close = function () { m.hidden = true; b.innerHTML = ''; }; $$('[data-close]', b).forEach(function (x) { x.addEventListener('click', close); }); m.onclick = function (e) { if (e.target === m) close(); }; return { box: b, close: close }; }
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !$('#modal').hidden) { $('#modal').hidden = true; } });
  function picker(cb, opt) {
    opt = opt || {};
    var M = modal('<div class="modal-h"><h2>' + (opt.og ? 'Chọn ảnh chia sẻ link' : 'Chọn ảnh') + '</h2><button class="btn sm" data-close>Đóng</button></div><div id="pkDrop"></div><div class="lib-bar"><input class="in" id="pkQ" type="search" placeholder="Tìm theo tên ảnh…"></div><div class="lib" id="pkLib"><p class="hint">Đang tải thư viện…</p></div>');
    var done = function (p) { M.close(); cb(p); };
    if (!S.token) { $('#pkLib', M.box).innerHTML = '<p class="hint">Cần cài khoá GitHub ở Cài đặt để chọn và tải ảnh.</p>'; return; }
    $('#pkDrop', M.box).appendChild(dropZone(function (fs) {
      if (!fs.length) return; toast('Đang tải ảnh lên…');
      uploadFile(fs[0], opt.og).then(done).catch(function (e) { toast(e.message, 1); });
    }, opt.og ? 'Tải ảnh từ máy (tự cắt 1200 × 630)' : null));
    var lib = $('#pkLib', M.box);
    var lim = 48;
    var paint = function () { lib.innerHTML = libGrid(libCache, $('#pkQ', M.box).value, true, lim).html; var mo = $('[data-more]', lib); if (mo) mo.addEventListener('click', function () { lim += 48; paint(); }); $$('button[data-p]', lib).forEach(function (b) { b.addEventListener('click', function () {
      var p = b.dataset.p;
      if (!opt.og) return done(p);
      toast('Đang tạo ảnh chia sẻ…'); convert(S.fresh[p] || ROOT + p, true).then(function (o) { return saveImage(o, 'og-' + opt.og + '-' + today()); }).then(done).catch(function (e) { toast(e.message, 1); });
    }); }); };
    listImg().then(paint).catch(function (e) { lib.innerHTML = '<p class="hint">' + esc(e.message) + '</p>'; });
    $('#pkQ', M.box).addEventListener('input', function () { lim = 48; if (libCache) paint(); });
  }

  VIEWS['anh'] = function (v) {
    v.innerHTML = '<div class="pg"><div class="pg-h"><div><h1>Thư viện ảnh</h1><p>Ảnh và video đang dùng trên web (thư mục img). Ảnh tải lên được nén sẵn để web nhẹ.</p></div></div>' + needToken() + '<div id="lbDrop"></div><div class="lib-bar"><input class="in" id="lbQ" type="search" placeholder="Tìm theo tên…"><span class="hint" id="lbN"></span></div><div class="lib" id="lbLib"><p class="hint">Đang tải…</p></div></div>';
    if (!S.token) { $('#lbLib').innerHTML = '<p class="hint">Cần cài khoá GitHub để xem thư viện.</p>'; return; }
    var lib = $('#lbLib');
    var lim = 48;
    var paint = function () { var g = libGrid(libCache, $('#lbQ').value, false, lim); lib.innerHTML = g.html; $('#lbN').textContent = g.n + ' ảnh, video (bản cỡ nhỏ gộp vào ảnh gốc)'; var mo = $('[data-more]', lib); if (mo) mo.addEventListener('click', function () { lim += 48; paint(); }); $$('button[data-p]', lib).forEach(function (b) { b.addEventListener('click', function () { info(b.dataset.p); }); }); };
    $('#lbDrop').appendChild(dropZone(function (fs) {
      var i = 0; var next = function () { if (i >= fs.length) { paint(); toast('Đã tải ' + fs.length + ' ảnh lên.'); return; } toast('Đang tải ảnh ' + (i + 1) + '/' + fs.length + '…'); uploadFile(fs[i++]).then(next).catch(function (e) { toast(e.message, 1); paint(); }); };
      next();
    }));
    listImg().then(paint).catch(function (e) { lib.innerHTML = '<p class="hint">' + esc(e.message) + '</p>'; });
    var qT2; $('#lbQ').addEventListener('input', function () { clearTimeout(qT2); qT2 = setTimeout(function () { lim = 48; if (libCache) paint(); }, 200); });
    function info(p) {
      var url = CFG.site + p, x = libCache.filter(function (y) { return y.path === p; })[0] || {};
      var M = modal('<div class="modal-h"><h2>' + esc(x.name || p) + '</h2><button class="btn sm" data-close>Đóng</button></div>' + (isImg(p) ? '<img src="' + esc(S.fresh[p] || ROOT + p) + '" alt="" style="width:100%;max-height:60vh;object-fit:contain;border-radius:14px;background:#fff">' : '<video src="' + esc(ROOT + p) + '" controls style="width:100%;max-height:60vh;border-radius:14px;background:#000"></video>') +
        '<div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:14px;align-items:center"><input class="in" readonly value="' + esc(url) + '" style="flex:1;min-width:200px"><button class="btn" id="cpU">Chép link</button></div><p class="hint" style="margin-top:8px">' + (x.size ? Math.round(x.size / 1024) + ' KB · ' : '') + 'Đường dẫn trong mã trang: ' + esc(p) + '</p>');
      $('#cpU', M.box).addEventListener('click', function () { navigator.clipboard.writeText(url).then(function () { toast('Đã chép link ảnh.'); }); });
    }
  };

  /* ---------- lịch sử ---------- */
  function histRow(c) {
    var msg = c.commit.message.split('\n')[0], adm = /^Quản trị: /.test(msg), who = adm && /\(([^)]+)\)$/.exec(msg);
    var nm = who ? who[1] : 'Kỹ thuật';
    if (adm) msg = msg.replace(/^Quản trị: /, '').replace(/\s*\([^)]+\)$/, '');
    return '<div class="hrow"><span class="av' + (adm ? ' adm' : '') + '">' + esc(nm.charAt(0).toUpperCase()) + '</span><div><b>' + esc(msg.charAt(0).toUpperCase() + msg.slice(1)) + '</b><span>' + esc(nm) + ' · ' + ago(c.commit.author.date) + '</span></div><a class="btn sm" target="_blank" rel="noopener" href="' + esc(c.html_url) + '">Chi tiết</a></div>';
  }
  VIEWS['lich-su'] = function (v) {
    v.innerHTML = '<div class="pg"><div class="pg-h"><div><h1>Lịch sử thay đổi</h1><p>Mọi lần lưu từ trang quản trị và từ đội kỹ thuật. Mỗi lần lưu ghi tên người sửa.</p></div><div class="acts"><div class="seg" id="hsF"><button data-f="all" aria-pressed="true">Tất cả</button><button data-f="adm" aria-pressed="false">Từ trang quản trị</button></div></div></div>' + needToken() + '<div class="panel"><div class="hist" id="hsL"><p class="hint">Đang tải…</p></div><div style="margin-top:14px"><button class="btn" id="hsMore" hidden>Xem thêm</button></div></div></div>';
    if (!S.token) { $('#hsL').innerHTML = '<p class="hint">Cần khoá GitHub để xem lịch sử.</p>'; return; }
    var all = [], pg = 1, f = 'all';
    var paint = function () { var a = f === 'adm' ? all.filter(function (c) { return /^Quản trị: /.test(c.commit.message); }) : all; $('#hsL').innerHTML = a.map(histRow).join('') || '<p class="hint">Chưa có thay đổi nào.</p>'; };
    var more = function () { gh('/commits?sha=' + CFG.branch + '&per_page=30&page=' + pg).then(function (a) { all = all.concat(a); pg++; $('#hsMore').hidden = a.length < 30; paint(); }).catch(function (e) { $('#hsL').innerHTML = '<p class="hint">' + esc(e.message) + '</p>'; }); };
    $('#hsMore').addEventListener('click', more);
    $$('#hsF button').forEach(function (b) { b.addEventListener('click', function () { f = b.dataset.f; $$('#hsF button').forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); }); paint(); }); });
    more();
  };

  /* ---------- cài đặt ---------- */
  VIEWS['cai-dat'] = function (v) {
    var hasHv = !!localStorage.getItem('hv-token');
    v.innerHTML = '<div class="pg"><div class="pg-h"><div><h1>Cài đặt</h1><p>Tên của bạn, khoá GitHub dùng chung để lưu, và mật khẩu vào trang quản trị.</p></div></div><div class="grid2">' +
      '<div class="panel"><h2>Tên của bạn</h2><p class="hint" style="margin-bottom:10px">Ghi vào lịch sử mỗi lần bạn lưu.</p><div style="display:flex;gap:10px"><input class="in" id="stName" value="' + esc(S.name) + '"><button class="btn" id="stNameB">Lưu</button></div><div style="margin-top:18px"><button class="btn red" id="stOut">Đăng xuất khỏi máy này</button></div></div>' +
      '<div class="panel"><h2>Khoá GitHub ' + (S.token ? '<span class="tag lime">Đã cài</span>' : '<span class="tag amber">Chưa cài</span>') + '</h2>' + (S.token ? '<p class="hint" style="margin-bottom:12px">Cả nhóm đã lưu được lên web. Chỉ cần đổi khoá khi khoá hết hạn hoặc bị lộ.</p><button class="btn sm" id="stTokShow">Đổi khoá</button>' : '') + '<div id="stTokBox"' + (S.token ? ' hidden' : '') + '><p class="hint" style="margin:10px 0">Khoá cho phép trang quản trị lưu thay đổi lên web. Khoá được mã hoá bằng mật khẩu, cả nhóm dùng chung, chỉ cần cài một lần.</p>' +
      '<ol class="hint" style="padding-left:1.2em;margin-bottom:12px;display:grid;gap:4px"><li>Mở <a href="https://github.com/settings/personal-access-tokens/new" target="_blank" rel="noopener">tạo khoá mới trên GitHub</a> (tài khoản farmblockadmin).</li><li>Repository access: chỉ chọn <b>farmblock-website</b>.</li><li>Permissions: <b>Contents</b> chọn Read and write.</li><li>Tạo xong, chép khoá dán vào đây.</li></ol>' +
      '<div style="display:flex;gap:10px;flex-wrap:wrap"><input class="in" id="stTok" type="password" placeholder="github_pat_…" style="flex:1;min-width:200px"><button class="btn" id="stTokB">Kiểm tra và lưu</button></div>' + (hasHv && !S.token ? '<button class="btn sm" id="stHv" style="margin-top:10px">Dùng khoá của trang Soạn bài trên máy này</button>' : '') + '</div></div>' +
      '<div class="panel"><h2>Đổi mật khẩu</h2><p class="hint" style="margin-bottom:10px">Mọi người sẽ phải đăng nhập lại bằng mật khẩu mới. Nên dùng mật khẩu khó đoán, ít nhất 10 ký tự.</p><div style="display:grid;gap:10px"><input class="in" id="stP1" type="password" placeholder="Mật khẩu mới" autocomplete="new-password"><input class="in" id="stP2" type="password" placeholder="Nhập lại mật khẩu mới" autocomplete="new-password"><button class="btn" id="stPB">Đổi mật khẩu</button></div></div>' +
      '</div></div>';
    $('#stNameB').addEventListener('click', function () { var n = $('#stName').value.trim(); if (!n) return; S.name = n; localStorage.setItem(LSN, n); $('#whoN').textContent = n; $('#whoI').textContent = n.charAt(0).toUpperCase(); toast('Đã đổi tên.'); });
    $('#stOut').addEventListener('click', logout);
    if ($('#stTokShow')) $('#stTokShow').addEventListener('click', function () { $('#stTokBox').hidden = false; this.hidden = true; $('#stTok').focus(); });
    var saveTok = function (t) {
      t = t.trim(); if (!t) return;
      status('Đang kiểm tra khoá…', 'busy'); var old = S.token;
      fetch('https://api.github.com/repos/' + CFG.repo, { headers: { Authorization: 'Bearer ' + t, Accept: 'application/vnd.github+json' } }).then(function (r) { if (!r.ok) throw new Error('Khoá không dùng được (GitHub ' + r.status + ').'); return r.json(); }).then(function (j) {
        if (!j.permissions || !j.permissions.push) throw new Error('Khoá chưa có quyền ghi (Contents: Read and write).');
        return seal(S.key, t);
      }).then(function (box) {
        var k = JSON.parse(JSON.stringify(S.khoa)); k.token = box; S.token = t;
        return commit([{ path: 'web-admin/khoa.json', content: JSON.stringify(k, null, 1) + '\n' }], msgBy('cài khoá lưu cho trang quản trị')).then(function () { S.khoa = k; });
      }).then(function () { status('Đã cài khoá'); toast('Đã cài khoá. Từ giờ cả nhóm lưu được.'); route(); }).catch(function (e) { S.token = old; status('Lỗi khoá', 'err'); toast(e.message, 1); });
    };
    $('#stTokB').addEventListener('click', function () { saveTok($('#stTok').value); });
    if ($('#stHv')) $('#stHv').addEventListener('click', function () { saveTok(localStorage.getItem('hv-token') || ''); });
    $('#stPB').addEventListener('click', function () {
      var a = $('#stP1').value, b = $('#stP2').value;
      if (a.length < 8) return toast('Mật khẩu cần ít nhất 8 ký tự.', 1);
      if (a !== b) return toast('Hai mật khẩu chưa khớp.', 1);
      if (!S.token) return toast('Cần cài khoá GitHub trước khi đổi mật khẩu.', 1);
      status('Đang đổi mật khẩu…', 'busy');
      var salt = b64e(crypto.getRandomValues(new Uint8Array(16))), iter = S.khoa.iter, nk, k;
      derive(a, salt, iter).then(function (key) { nk = key; return Promise.all([seal(key, 'farmblock-ok'), seal(key, S.token)]); }).then(function (r) {
        k = { v: 1, salt: salt, iter: iter, check: r[0], token: r[1] };
        return commit([{ path: 'web-admin/khoa.json', content: JSON.stringify(k, null, 1) + '\n' }], msgBy('đổi mật khẩu trang quản trị'));
      }).then(function () { S.khoa = k; S.key = nk; return rawKey(nk); }).then(function (r) { localStorage.setItem(LS, JSON.stringify({ k: r, exp: Date.now() + 30 * 864e5 })); $('#stP1').value = $('#stP2').value = ''; status('Đã đổi mật khẩu'); toast('Đã đổi mật khẩu. Báo mật khẩu mới cho cả nhóm nhé.'); })
        .catch(function (e) { status('Lỗi', 'err'); toast(e.message, 1); });
    });
  };

  /* ---------- hướng dẫn ---------- */
  VIEWS['huong-dan'] = function (v) {
    v.innerHTML = '<div class="pg"><div class="pg-h"><div><h1>Hướng dẫn</h1><p>Dành cho đội sale, marketing và quản lý nội dung.</p></div></div><div class="guide panel">' +
      '<div><h2>Sửa chữ trên một trang</h2><ol><li>Vào <b>Trang</b>, chọn trang.</li><li>Cột trái là mọi đoạn chữ, chia theo từng phần của trang. Khung phải là trang thật. Bấm vào chữ ở khung phải để nhảy tới đúng ô cần sửa.</li><li>Sửa trực tiếp trong ô. Chữ có gạch chân xanh là chữ có màu riêng trên web, sửa bên trong vẫn giữ màu. Enter để xuống dòng.</li><li>Ô đã sửa có vạch vàng bên trái. Bấm <b>Lưu và đăng</b> ở góc trên.</li></ol></div>' +
      '<div><h2>Tiếng Anh</h2><ul><li>Dưới mỗi ô tiếng Việt là ô <b>EN</b>. Ô viền vàng là câu chưa có bản tiếng Anh, khách chọn EN sẽ thấy tiếng Việt.</li><li>Đổi khung xem trước sang <b>EN</b> để xem trang tiếng Anh trước khi lưu.</li><li>Sửa câu tiếng Việt thì nhớ xem lại câu tiếng Anh bên dưới.</li></ul></div>' +
      '<div><h2>Ảnh</h2><ul><li>Bấm <b>Đổi ảnh</b> ở thẻ ảnh, chọn ảnh có sẵn hoặc kéo ảnh mới từ máy vào. Ảnh tự nén để web nhẹ.</li><li>Ghi <b>Mô tả ảnh</b> ngắn: giúp Google và người khiếm thị.</li></ul></div>' +
      '<div><h2>Tiêu đề và ảnh khi gửi link</h2><ul><li>Tab <b>SEO, chia sẻ</b> trong trang sửa: tiêu đề, mô tả trên Google, và ảnh hiện ra khi gửi link qua Zalo, Facebook, Telegram.</li><li>Zalo, Telegram nhớ ảnh cũ một thời gian, có thể mất vài giờ mới thấy ảnh mới.</li></ul></div>' +
      '<div><h2>Bài viết Bảng tin</h2><ul><li><b>Viết bài mới</b>: tiêu đề, tiêu đề phụ, chuyên mục, ngày, ảnh bìa, tóm tắt, nội dung. Dùng nút H2 cho từng mục lớn, mục lục tự tạo theo H2.</li><li>Bấm <b>Đăng bài</b>: bài tự hiện ở trang Bảng tin, có ảnh chia sẻ link và được thêm vào sitemap cho Google.</li><li><b>Gỡ</b>: bài không còn trong Bảng tin, nhưng link cũ vẫn mở được.</li></ul></div>' +
      '<div><h2>Menu, chân trang và song ngữ</h2><ul><li><b>Menu, chân trang</b>: sửa chữ, link một lần, lưu là áp cho mọi trang của web.</li><li><b>Song ngữ</b>: xem trang nào còn câu chưa dịch, dịch nhanh nhiều câu một lúc.</li><li><b>SEO, chia sẻ link</b>: trang nào thiếu mô tả, thiếu ảnh khi gửi link.</li></ul></div>' +
      '<div><h2>Lưu ý</h2><ul><li>Không đưa bảng giá nội bộ, bảng hàng, tên và ảnh nhân sự lên web khi chưa được duyệt.</li><li>Sửa nhầm thì báo người quản lý: mọi lần lưu đều có trong <b>Lịch sử thay đổi</b> và lấy lại được.</li><li>Hai người cùng sửa một trang: người lưu sau sẽ được nhắc tải lại để không đè lên nhau.</li></ul></div></div></div>';
  };

  /* ---------- các mục sắp có ---------- */
  var SOON = {
    'bai-viet': ['Bài viết Bảng tin', 'Viết và đăng bài mới cho Bảng tin như trên WordPress.', ['Danh sách bài: đã đăng, bản nháp, lên lịch đăng', 'Soạn bài có ảnh, video, trích dẫn', 'Bản tiếng Anh song song', 'Tự thêm bài vào trang Bảng tin và sitemap'], 'Trong lúc chờ: sửa chữ, ảnh của 5 bài đang có ở mục Trang.'],
    'hoc-vien': ['Học viện', 'Quản lý 86 bài Học viện ngay trong trang quản trị.', ['Danh sách bài, lọc theo chủ đề', 'Sửa, ẩn, đăng bài mới', 'Bản tiếng Anh từng bài'], 'Trong lúc chờ: dùng trang Soạn bài đang có.', ROOT + 'soan-bai.html'],
    'menu': ['Menu và chân trang', 'Sửa một lần, áp cho mọi trang.', ['Mục trên thanh menu và thứ tự', 'Chữ, link, mạng xã hội ở chân trang', 'Số điện thoại, địa chỉ, email liên hệ']],
    'song-ngu': ['Song ngữ Việt – Anh', 'Xem toàn bộ câu tiếng Anh của cả web ở một chỗ.', ['Danh sách câu chưa dịch theo từng trang', 'Sửa nhanh nhiều câu một lúc', 'Câu dùng chung cho mọi trang (menu, chân trang)'], 'Trong lúc chờ: sửa tiếng Anh ngay dưới từng dòng ở mục Trang.'],
    'seo': ['SEO và chia sẻ link', 'Kiểm tra cả web một lượt.', ['Trang nào thiếu mô tả, thiếu ảnh chia sẻ', 'Sitemap, Google Search Console', 'Xem trước link khi gửi Zalo, Facebook, Telegram'], 'Trong lúc chờ: mỗi trang có tab SEO, chia sẻ trong trang sửa.'],
    'lien-he': ['Khách liên hệ', 'Gom các lượt khách để lại thông tin trên web.', ['Danh sách khách, trạng thái đã gọi hay chưa', 'Gửi báo về nhóm sale', 'Xuất ra Google Sheet']],
    'thong-ke': ['Thống kê truy cập', 'Số người xem web, trang được xem nhiều, khách đến từ đâu.', ['Lượt xem theo ngày, theo trang', 'Nguồn: Google, Facebook, Zalo', 'Từ khoá tìm kiếm (Search Console)']],
    'nguoi-dung': ['Người dùng và quyền', 'Hiện cả nhóm dùng chung một mật khẩu, tên từng người ghi trong lịch sử.', ['Tài khoản riêng cho từng người', 'Quyền viết nháp và quyền duyệt đăng', 'Khoá quyền khi nhân sự nghỉ']]
  };
  function viewSoon(v, args, r) {
    var s = SOON[r]; if (!s) { v.innerHTML = '<div class="pg"><h1>Không có mục này</h1></div>'; return; }
    v.innerHTML = '<div class="pg"><div class="pg-h"><div><h1>' + s[0] + ' <span class="tag amber" style="vertical-align:middle">Sắp có</span></h1><p>' + s[1] + '</p></div></div><div class="panel soon-box"><h2>Sẽ làm được</h2><ul>' + s[2].map(function (x) { return '<li>' + x + '</li>'; }).join('') + '</ul>' + (s[3] ? '<p class="hint">' + s[3] + '</p>' : '') + (s[4] ? '<p><a class="btn" href="' + s[4] + '" target="_blank" rel="noopener">' + ic('ext') + 'Mở Soạn bài</a></p>' : '') + '</div></div>';
  }

  /* ================= THỐNG KÊ ================= */
  /* mã đo nằm trong lang.js (mọi trang đều nạp); link báo cáo Looker Studio mã hoá bằng mật khẩu chung trong thong-ke.json */
  var GA_RE = /var GA = '([^']*)';/, TK_FILE = 'web-admin/thong-ke.json';
  VIEWS['thong-ke'] = function (v) {
    v.innerHTML = '<div class="pg"><p class="hint">Đang tải…</p></div>';
    var lj, cfg = {}, cfgSha = null;
    Promise.all([readFile('lang.js'), readFile(TK_FILE)]).then(function (r) {
      lj = r[0]; cfgSha = r[1].sha; try { cfg = JSON.parse(r[1].text || '{}'); } catch (e) { cfg = {}; }
      var m = GA_RE.exec(lj.text || ''); if (!m) throw new Error('Không thấy chỗ gắn mã đo trong lang.js');
      var ga = m[1];
      return (cfg.report && S.key ? open(S.key, cfg.report).catch(function () { return ''; }) : Promise.resolve('')).then(function (url) { paint(ga, url); });
    }).catch(function (e) { v.innerHTML = '<div class="pg"><p class="hint">' + esc(e.message) + '</p></div>'; });

    function paint(ga, url) {
      var head = '<div class="pg-h"><div><h1>Thống kê truy cập</h1><p>' + (ga ? 'Web đang được đo' + (cfg.since ? ' từ ' + esc(iso2dmy(cfg.since)) : '') + ' (mã ' + esc(ga) + '). Số liệu có độ trễ vài giờ.' : 'Số người xem web, trang được xem nhiều, khách đến từ đâu, bấm gọi hay Zalo bao nhiêu lần.') + '</p></div><div class="acts">' +
        (ga ? '<a class="btn" target="_blank" rel="noopener" href="https://analytics.google.com/">' + ic('ext') + 'Mở Google Analytics</a>' : '') + (url ? '<button class="btn" id="tkRe">' + ic('edit') + 'Đổi báo cáo</button>' : '') + '</div></div>';
      if (url) {
        v.innerHTML = '<div class="pg tk">' + head + needToken() + '<div class="tk-r"><iframe class="embed" src="' + esc(url) + '" title="Báo cáo truy cập" allowfullscreen sandbox="allow-storage-access-by-user-activation allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox"></iframe></div></div>';
        $('#tkRe').addEventListener('click', function () { paint(ga, ''); });
        return;
      }
      var step1 = ga
        ? '<div class="panel tk-s done"><h2><span class="tk-n">' + ic('check') + '</span>Đã bật đo trên web</h2><p>Mã đo <b>' + esc(ga) + '</b> đã gắn vào mọi trang farmblock.vn. Khi có khách vào, số liệu sẽ hiện trong Google Analytics sau vài phút (báo cáo đầy đủ sau khoảng một ngày).</p><div class="acts" style="margin-top:12px"><button class="btn sm" id="tkOff">Tắt đo</button></div></div>'
        : '<div class="panel tk-s"><h2><span class="tk-n">1</span>Tạo mã đo Google Analytics</h2><ol class="tk-ol">' +
          '<li>Mở <a target="_blank" rel="noopener" href="https://analytics.google.com/">analytics.google.com</a> bằng tài khoản Google của FarmBlock, bấm <b>Bắt đầu đo lường</b>.</li>' +
          '<li>Tên tài khoản: <b>FarmBlock</b>. Tên tài sản: <b>farmblock.vn</b>, múi giờ <b>Việt Nam</b>, tiền tệ <b>Đồng Việt Nam</b>.</li>' +
          '<li>Chọn nền tảng <b>Web</b>, địa chỉ <b>farmblock.vn</b>, tên luồng <b>Website</b>.</li>' +
          '<li>Chép <b>Mã đo lường</b> (dạng G-XXXXXXXXXX) rồi dán vào ô dưới.</li></ol>' +
          '<div class="ln" style="margin-top:12px"><input class="in mono" id="tkGa" placeholder="G-XXXXXXXXXX" style="max-width:260px"><button class="pub" id="tkGaS">' + ic('up') + 'Bật đo trên web</button></div></div>';
      var step2 = '<div class="panel tk-s' + (ga ? '' : ' off') + '"><h2><span class="tk-n">2</span>Gắn báo cáo vào đây</h2><ol class="tk-ol">' +
        '<li>Mở <a target="_blank" rel="noopener" href="https://lookerstudio.google.com/">lookerstudio.google.com</a>, tạo <b>Báo cáo</b> mới, chọn nguồn <b>Google Analytics</b> → farmblock.vn.</li>' +
        '<li>Thêm biểu đồ: lượt xem theo ngày, trang xem nhiều, nguồn khách, sự kiện <b>lien_he</b> (bấm gọi, Zalo, email).</li>' +
        '<li>Bấm <b>Chia sẻ</b> → ai có đường liên kết đều xem được. Rồi <b>Tệp → Nhúng báo cáo</b> → bật nhúng, chép <b>đường liên kết nhúng</b>.</li>' +
        '<li>Dán vào ô dưới. Link được mã hoá, chỉ người có mật khẩu trang quản trị mới thấy.</li></ol>' +
        '<div class="ln" style="margin-top:12px"><input class="in mono" id="tkUrl" placeholder="https://lookerstudio.google.com/embed/reporting/…"><button class="pub" id="tkUrlS"' + (ga ? '' : ' disabled') + '>' + ic('up') + 'Gắn báo cáo</button></div></div>';
      v.innerHTML = '<div class="pg">' + head + needToken() + '<div class="tk-g">' + step1 + step2 + '</div></div>';
      var save = function (files, msg, ok) {
        if (!S.token) return toast('Cần cài khoá GitHub ở Cài đặt trước.', 1);
        status('Đang lưu…', 'busy');
        return commit(files, msgBy(msg)).then(function () { status('Đã lưu'); toast(ok); route(); }).catch(function (e) { status('Lỗi', 'err'); toast(e.message, 1); });
      };
      var cfgFile = function () { return { path: TK_FILE, content: JSON.stringify(cfg, null, 2) + '\n' }; };
      var setGa = function (id) { return { path: 'lang.js', content: lj.text.replace(GA_RE, function () { return "var GA = '" + id + "';"; }) }; };
      if (!ga) $('#tkGaS').addEventListener('click', function () {
        var id = $('#tkGa').value.trim().toUpperCase();
        if (!/^G-[A-Z0-9]{6,14}$/.test(id)) return toast('Mã đo có dạng G-XXXXXXXXXX, anh chép lại giúp em.', 1);
        cfg.ga = id; cfg.since = isoToday();
        save([setGa(id), cfgFile()], 'bật đo lượt xem Google Analytics', 'Đã bật đo. Web cập nhật sau 1–2 phút.');
      });
      else $('#tkOff').addEventListener('click', function () {
        if (!confirm('Tắt đo lượt xem trên toàn web?')) return;
        delete cfg.ga; save([setGa(''), cfgFile()], 'tắt đo lượt xem', 'Đã tắt đo.');
      });
      $('#tkUrlS').addEventListener('click', function () {
        var u = $('#tkUrl').value.trim().replace(/^https:\/\/(lookerstudio|datastudio)\.google\.com\/(u\/\d+\/)?reporting\//, 'https://lookerstudio.google.com/embed/reporting/');
        if (!/^https:\/\/(lookerstudio|datastudio)\.google\.com\/embed\/reporting\/[\w-]+/.test(u)) return toast('Link cần là link báo cáo Looker Studio (lookerstudio.google.com/…/reporting/…).', 1);
        if (!S.key) return toast('Đăng nhập lại rồi thử lại.', 1);
        seal(S.key, u).then(function (box) { cfg.report = box; save([cfgFile()], 'gắn báo cáo thống kê', 'Đã gắn báo cáo.'); });
      });
    }
  };

  /* ================= BÀI VIẾT BẢNG TIN ================= */
  var POSTS_RE = /var POSTS=(\[.*?\])(?=,CATS=|;)/, CATS_RE = /,CATS=(\[.*?\]);/;
  var TPL_POST = 'bai-viet-vuon-ia-ko.html';
  function postsOf(src) { var m = POSTS_RE.exec(src || ''); try { return m ? JSON.parse(m[1]) : null; } catch (e) { return null; } }
  function postsSer(a) { return '[' + a.map(function (o) { return '{' + Object.keys(o).map(function (k) { return JSON.stringify(k) + ': ' + JSON.stringify(o[k]); }).join(', ') + '}'; }).join(', ') + ']'; }
  function postsPut(src, a) {
    if (!POSTS_RE.test(src)) throw new Error('Không tìm thấy danh sách bài trong bang-tin.html');
    src = src.replace(POSTS_RE, function () { return 'var POSTS=' + postsSer(a); });
    var cm = CATS_RE.exec(src);
    if (cm) { var cats = JSON.parse(cm[1]), add = false; a.forEach(function (p) { if (p.cat && cats.indexOf(p.cat) < 0) { cats.push(p.cat); add = true; } }); if (add) src = src.replace(CATS_RE, function () { return ',CATS=[' + cats.map(function (c) { return JSON.stringify(c); }).join(', ') + '];'; }); }
    if (postsOf(src) === null) throw new Error('Danh sách bài sau khi sửa bị lỗi, chưa lưu');
    return src;
  }
  function loadPosts() { return readFile('bang-tin.html').then(function (f) { var a = postsOf(f.text) || []; S.posts = a; try { var cm = CATS_RE.exec(f.text || ''); S.cats = cm ? JSON.parse(cm[1]) : []; } catch (e) { S.cats = []; } return { list: a, src: f.text, sha: f.sha }; }); }
  function dmy2iso(s) { var m = /(\d{1,2})\/(\d{1,2})\/(\d{4})/.exec(s || ''); return m ? m[3] + '-' + ('0' + m[2]).slice(-2) + '-' + ('0' + m[1]).slice(-2) : ''; }
  function iso2dmy(s) { var m = /(\d{4})-(\d{2})-(\d{2})/.exec(s || ''); return m ? m[3] + '/' + m[2] + '/' + m[1] : ''; }
  function isoToday() { var t = today(); return t.slice(0, 4) + '-' + t.slice(4, 6) + '-' + t.slice(6); }
  function hasC(x, c) { var a = x.attrs && D.attr(x, 'class'); return !!a && (' ' + a.value + ' ').indexOf(' ' + c + ' ') >= 0; }
  function byId(x, id) { var a = x.attrs && D.attr(x, 'id'); return !!a && a.value === id; }
  /* đọc các phần của một trang bài viết */
  function artRead(src) {
    var r = D.parse(src), f = function (p) { return D.find(r, p); };
    var o = { r: r };
    o.h1 = f(function (x) { return x.tag === 'h1'; });
    o.sub = f(function (x) { return x.tag === 'p' && hasC(x, 'ar-sub'); });
    o.meta = f(function (x) { return x.tag === 'p' && hasC(x, 'meta'); });
    o.cat = o.meta && D.find(o.meta, function (x) { return x.tag === 'span' && hasC(x, 'cat'); });
    o.time = o.meta && D.find(o.meta, function (x) { return x.tag === 'time'; });
    o.mins = o.meta && o.meta.children.filter(function (x) { return x.tag === 'span' && !hasC(x, 'cat'); }).pop();
    o.crumb = f(function (x) { return x.tag === 'nav' && hasC(x, 'crumb'); });
    o.crumbLast = o.crumb && o.crumb.children.filter(function (x) { return x.tag === 'span' && !D.attr(x, 'aria-hidden'); }).pop();
    o.cover = f(function (x) { return x.tag === 'figure' && hasC(x, 'ar-cover'); });
    o.img = o.cover && D.find(o.cover, function (x) { return x.tag === 'img'; });
    o.prose = f(function (x) { return x.tag === 'div' && byId(x, 'prose'); });
    o.end = o.prose && D.find(o.prose, function (x) { return x.tag === 'div' && hasC(x, 'ar-end'); });
    o.toc = f(function (x) { return x.tag === 'ol' && byId(x, 'toc'); });
    o.seo = D.model(src).seo;
    if (!o.h1 || !o.prose || !o.img) throw new Error('Trang bài viết không đúng khuôn');
    return o;
  }
  function inner(src, el) { return src.slice(el.openEnd, el.closeStart); }
  /* làm sạch nội dung soạn: chỉ giữ thẻ bài viết dùng */
  var KEEP = { P: 1, H2: 1, H3: 1, UL: 1, OL: 1, LI: 1, STRONG: 1, B: 1, EM: 1, I: 1, A: 1, BLOCKQUOTE: 1, FIGURE: 1, IMG: 1, FIGCAPTION: 1, BR: 1, DIV: 1, SPAN: 1, VIDEO: 1, SOURCE: 1 };
  var KEEPA = { href: 1, src: 1, alt: 1, width: 1, height: 1, loading: 1, decoding: 1, id: 1, target: 1, rel: 1, controls: 1, poster: 1, playsinline: 1, muted: 1, type: 1, 'class': 1 };
  function clean(root) {
    $$('*', root).reverse().forEach(function (el) {
      if (!KEEP[el.tagName]) { if (/^(SCRIPT|STYLE|IFRAME|OBJECT|META|LINK)$/.test(el.tagName)) { el.remove(); return; } el.replaceWith.apply(el, [].slice.call(el.childNodes)); return; }
      [].slice.call(el.attributes).forEach(function (a) { if (!KEEPA[a.name] || /^on/i.test(a.name) || (a.name === 'href' && /^\s*javascript:/i.test(a.value))) el.removeAttribute(a.name); });
      if (el.tagName === 'B') { var s = document.createElement('strong'); s.innerHTML = el.innerHTML; el.replaceWith(s); }
      if (el.tagName === 'I') { var e2 = document.createElement('em'); e2.innerHTML = el.innerHTML; el.replaceWith(e2); }
    });
    return root;
  }
  /* chuẩn hoá thân bài: gán id mục, dựng mục lục, đếm phút đọc */
  function bodyOut(html) {
    var t = document.createElement('div'); t.innerHTML = html;
    [].slice.call(t.childNodes).forEach(function (n) { if (n.nodeType === 3 && n.nodeValue.trim()) { var p = document.createElement('p'); p.textContent = n.nodeValue; n.replaceWith(p); } else if (n.nodeType === 3) n.remove(); });
    $$('p,h2,h3,li', t).forEach(function (el) { if (!el.textContent.trim() && !el.querySelector('img,br')) el.remove(); });
    var toc = [], used = {}, i = 0;
    $$('h2', t).forEach(function (h) { if (hasCls(h, 'sm')) return; var id = h.id && !used[h.id] ? h.id : ''; while (!id || used[id]) id = 'muc-' + (++i); h.id = id; used[id] = 1; toc.push({ id: id, text: h.textContent.trim() }); });
    $$('img', t).forEach(function (im) { im.setAttribute('loading', 'lazy'); im.setAttribute('decoding', 'async'); });
    $$('a[href^="http"]', t).forEach(function (a) { if (a.href.indexOf(location.host) < 0 && a.getAttribute('href').indexOf('farmblock.vn') < 0) { a.target = '_blank'; a.rel = 'noopener'; } });
    var words = t.textContent.trim().split(/\s+/).length;
    var out = [].slice.call(t.children).map(function (el) { return el.outerHTML; }).join('\n');
    return { html: out, toc: toc, minutes: Math.max(1, Math.round(words / 200)) };
  }
  function hasCls(el, c) { return el.classList && el.classList.contains(c); }
  var PROSE_CSS = '<style id="fb-prose">.prose figure{margin:1.6em 0}.prose figure img,.prose figure video{display:block;width:100%;height:auto;border-radius:16px}.prose figcaption{margin-top:8px;font-size:.92em;color:#55705C}.prose blockquote{margin:1.4em 0;padding:4px 0 4px 18px;border-left:4px solid #B5E383;font-style:italic}.prose ol{padding-left:1.3em;margin:1em 0}.prose ol li{margin:.4em 0}</style>';
  /* dựng file bài từ khuôn */
  function artBuild(tpl, tplFile, d) {
    var o = artRead(tpl), ed = [], sd = o.seo, url = CFG.site + d.file;
    var set = function (k, v) { if (sd[k] && v != null) ed.push(sd[k].text ? { start: sd[k].start, end: sd[k].end, text: D.escText(v) } : D.attrEdit(sd[k].a, v)); };
    set('title', d.title + ' · FarmBlock'); set('description', d.desc); set('og:title', d.title); set('og:description', d.desc);
    set('og:image', d.og); set('twitter:image', d.og); set('og:image:alt', d.coverAlt || d.title);
    ed.push({ start: o.h1.openEnd, end: o.h1.closeStart, text: D.escText(d.title) });
    if (o.sub) ed.push({ start: o.sub.openEnd, end: o.sub.closeStart, text: D.escText(d.sub || '') });
    if (o.cat) ed.push({ start: o.cat.openEnd, end: o.cat.closeStart, text: D.escText(d.cat) });
    if (o.crumbLast) ed.push({ start: o.crumbLast.openEnd, end: o.crumbLast.closeStart, text: D.escText(d.cat) });
    if (o.time) { var dt = D.attr(o.time, 'datetime'); if (dt) ed.push(D.attrEdit(dt, d.date)); ed.push({ start: o.time.openEnd, end: o.time.closeStart, text: iso2dmy(d.date) }); }
    if (o.mins) ed.push({ start: o.mins.openEnd, end: o.mins.closeStart, text: d.minutes + ' phút đọc' });
    ed.push(D.attrEdit(D.attr(o.img, 'src'), d.cover));
    var a; if ((a = D.attr(o.img, 'alt'))) ed.push(D.attrEdit(a, d.coverAlt)); else ed.push(D.attrAdd(o.img, 'alt', d.coverAlt));
    if (d.w && (a = D.attr(o.img, 'width'))) ed.push(D.attrEdit(a, String(d.w)));
    if (d.h && (a = D.attr(o.img, 'height'))) ed.push(D.attrEdit(a, String(d.h)));
    if ((a = D.attr(o.img, 'srcset'))) ed.push(D.attrEdit(a, d.cover));
    if (o.toc) ed.push({ start: o.toc.openEnd, end: o.toc.closeStart, text: '\n' + d.toc.map(function (x) { return '<li><a href="#' + x.id + '">' + D.escText(x.text) + '</a></li>'; }).join('\n') + '\n      ' });
    ed.push({ start: o.prose.openEnd, end: o.end ? o.end.start : o.prose.closeStart, text: '\n' + d.body + '\n      ' });
    var html = D.splice(tpl, ed);
    if (tplFile !== d.file) html = html.split(CFG.site + tplFile).join(url);
    html = html.replace(/(property="og:image:width" content=")\d+/, '$11200').replace(/(property="og:image:height" content=")\d+/, '$1630');
    html = html.replace(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/, function (m, j) {
      try { var x = JSON.parse(j); if (x['@type'] === 'Article') { x.headline = d.title; x.description = d.desc; x.image = d.og; x.datePublished = d.date; x.mainEntityOfPage = url; } return '<script type="application/ld+json">' + JSON.stringify(x).replace(/<\//g, '<\\/') + '</script>'; } catch (e) { return m; }
    });
    if (html.indexOf('id="fb-prose"') < 0) html = html.replace('</head>', PROSE_CSS + '\n</head>');
    return html;
  }

  function sortPosts(a) { return a.sort(function (x, y) { return dmy2iso(y.date).localeCompare(dmy2iso(x.date)); }); }
  VIEWS['bai-viet'] = function (v, args) {
    if (args[0] && /^bao-cao-/.test(args[0])) { location.replace('#/trang/' + args[0]); return; }
    if (args[0]) return composer(v, args[0] === 'moi' ? null : args[0]);
    v.innerHTML = '<div class="pg"><div class="pg-h"><div><h1>Bài viết Bảng tin</h1><p>Đăng bài mới, sửa bài, đổi ảnh bìa và chuyên mục. Bài mới tự hiện trên trang Bảng tin và sitemap.</p></div><div class="acts"><a class="pub" href="#/bai-viet/moi">' + ic('edit') + 'Viết bài mới</a></div></div>' + needToken() + '<div class="panel"><div class="hist" id="pList"><p class="hint">Đang tải…</p></div></div></div>';
    loadPosts().then(function (r) {
      $('#pList').innerHTML = r.list.map(function (p) {
        return '<div class="prow"><img src="' + esc(ROOT + p.img) + '" alt="" loading="lazy"><div><b>' + esc(p.title) + '</b><span>' + esc(p.cat) + ' · ' + esc(p.date) + ' · /' + esc(p.slug) + '</span></div><div class="acts"><a class="btn sm" href="#/bai-viet/' + esc(p.slug) + '">' + ic('edit') + 'Sửa bài</a><a class="btn sm hide-s" href="#/trang/' + esc(p.slug) + '">Sửa chữ, tiếng Anh</a><a class="btn sm hide-s" target="_blank" rel="noopener" href="' + esc(ROOT + p.slug) + '">' + ic('ext') + '</a><button class="btn sm red" data-rm="' + esc(p.slug) + '">Gỡ</button></div></div>';
      }).join('') || '<p class="hint">Chưa có bài nào.</p>';
      $$('[data-rm]', v).forEach(function (b) { b.addEventListener('click', function () { unpublish(b.dataset.rm); }); });
    }).catch(function (e) { $('#pList').innerHTML = '<p class="hint">' + esc(e.message) + '</p>'; });
  };
  function unpublish(file) {
    if (!S.token) return toast('Cần cài khoá GitHub.', 1);
    var p = (S.posts || []).filter(function (x) { return x.slug === file; })[0];
    if (!confirm('Gỡ bài "' + (p ? p.title : file) + '" khỏi trang Bảng tin và sitemap?\n\nTrang bài vẫn còn ở địa chỉ cũ (ai có link vẫn mở được). Muốn hiện lại thì báo người quản lý, lịch sử có lưu.')) return;
    status('Đang gỡ…', 'busy');
    Promise.all([loadPosts(), readFile('sitemap.xml')]).then(function (r) {
      var list = r[0].list.filter(function (x) { return x.slug !== file; });
      var sm = r[1].text.replace(new RegExp('\\s*<url><loc>' + (CFG.site + file).replace(/[.*+?^${}()|[\]\\\/]/g, '\\$&') + '</loc></url>'), '');
      return commit([{ path: 'bang-tin.html', content: postsPut(r[0].src, list) }, { path: 'sitemap.xml', content: sm }], msgBy('gỡ bài “' + (p ? p.title : file) + '” khỏi Bảng tin'));
    }).then(function () { status('Đã gỡ'); toast('Đã gỡ bài khỏi Bảng tin.'); route(); }).catch(function (e) { status('Lỗi', 'err'); toast(e.message, 1); });
  }


  /* ảnh bìa bằng AI: mô tả cảnh, vẽ 4 ảnh để chọn, nén rồi lưu vào thư viện */
  var AI_IMG = 'https://image.pollinations.ai/prompt/';
  function aiCover(desc, cb) {
    if (!S.token) return toast('Cần cài khoá GitHub ở Cài đặt để lưu ảnh.', 1);
    var M = modal('<div class="modal-h"><h2>Tạo ảnh bìa bằng AI</h2><button class="btn sm" data-close>Đóng</button></div>' +
      '<div class="fld"><label>Mô tả cảnh muốn có<small>càng cụ thể càng đẹp: ai, ở đâu, lúc nào, ánh sáng</small></label><textarea class="ta" id="aiD" rows="3" placeholder="Vd: Đoàn khuyến nông đứng giữa hàng cà phê non ở Gia Lai, buổi sáng, nắng nhẹ">' + esc(desc || '') + '</textarea>' +
      '<p class="mau"><span class="mau-k">Mẫu</span><span class="mau-t">Hàng cà phê non trên đất đỏ bazan Tây Nguyên, ống tưới nhỏ giọt dưới gốc, nắng sớm, chụp ngang tầm mắt</span></p></div>' +
      '<div class="ai-row"><button class="pub" id="aiGo">' + ic('image') + 'Vẽ ảnh</button><span class="hint" id="aiSt">Mỗi ảnh vẽ mất khoảng 10–30 giây.</span></div><div class="ai-grid" id="aiG"></div>');
    var grid = $('#aiG', M.box), btn = $('#aiGo', M.box), st = $('#aiSt', M.box), wait = 0, tm;
    /* bản miễn phí: mỗi 45 giây vẽ được 1 ảnh, nên vẽ từng ảnh một, ảnh cũ vẫn giữ để so */
    var cool = function () { clearInterval(tm); wait = 46; btn.disabled = true; tm = setInterval(function () { wait--; btn.innerHTML = ic('image') + 'Vẽ ảnh khác (' + wait + 's)'; if (wait <= 0) { clearInterval(tm); btn.disabled = false; btn.innerHTML = ic('image') + 'Vẽ ảnh khác'; } }, 1000); };
    var go = function () {
      var d = $('#aiD', M.box).value.trim(); if (!d) return toast('Viết vài chữ mô tả cảnh trước nhé.', 1);
      if (wait > 0) return;
      var pr = d + '. Realistic documentary photo, Vietnam Central Highlands coffee farm, natural light, no text, no watermark, no logo';
      var u = AI_IMG + encodeURIComponent(pr) + '?width=1024&height=640&nologo=true&model=flux&seed=' + (Date.now() % 100000);
      var b = document.createElement('button'); b.type = 'button'; b.className = 'ai-it ld'; b.innerHTML = '<span>Đang vẽ… khoảng 10–30 giây</span>'; grid.insertBefore(b, grid.firstChild);
      st.textContent = 'Đang vẽ…'; cool();
      var im = new Image(); im.crossOrigin = 'anonymous';
      im.onload = function () {
        /* cắt khung 16:9 phía trên, bỏ dải dưới cùng có dấu của dịch vụ vẽ */
        var w = im.naturalWidth, h = Math.round(w * 9 / 16), c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(im, 0, 0, w, h, 0, 0, w, h);
        try { b.dataset.u = c.toDataURL('image/png'); } catch (e) { return im.onerror(); }
        var pv = new Image(); pv.src = b.dataset.u; b.classList.remove('ld'); b.innerHTML = ''; b.appendChild(pv);
        st.textContent = 'Bấm ảnh để dùng làm bìa. Chưa ưng thì sửa mô tả rồi vẽ ảnh khác (chờ 45 giây giữa 2 lần vẽ).';
      };
      im.onerror = function () { b.classList.remove('ld'); b.innerHTML = '<span>Chưa vẽ được, chờ hết đếm giờ rồi vẽ lại</span>'; st.textContent = 'Dịch vụ vẽ đang bận, thử lại sau ít phút.'; };
      im.src = u;
      b.addEventListener('click', function () {
        if (!b.dataset.u) return; toast('Đang lưu ảnh bìa…');
        convert(b.dataset.u).then(function (o) { return saveImage(o, 'bia-ai-' + slug(d).slice(0, 40) + '-' + today()).then(function (p) { return [p, o.w, o.h]; }); })
          .then(function (r) { clearInterval(tm); M.close(); cb(r[0], r[1], r[2]); toast('Đã dùng ảnh AI làm bìa.'); }).catch(function (e) { toast(e.message, 1); });
      });
    };
    $('#aiGo', M.box).addEventListener('click', go);
    if (desc) go();
  }

  /* tự dựng banner bìa kiểu FarmBlock (web-admin/banner.js): chữ vẽ bằng Archivo, ảnh bên phải lấy từ AI, thư viện hoặc để khối xanh */
  function bannerMaker(o, cb) {
    if (!S.token) return toast('Cần cài khoá GitHub ở Cài đặt để lưu ảnh.', 1);
    if (!window.FBBanner) return toast('Chưa tải xong công cụ banner, thử lại sau vài giây.', 1);
    var M = modal('<div class="modal-h"><h2>Tự tạo banner ảnh bìa</h2><button class="btn sm" data-close>Đóng</button></div>' +
      '<div class="bn-g"><div class="bn-f">' +
      '<div class="fld"><label>Chữ lớn trên banner<small>nên ngắn, 3–8 chữ</small></label><textarea class="ta" id="bnT" rows="2">' + esc(o.title) + '</textarea></div>' +
      '<div class="fld"><label>Câu mô tả dưới</label><textarea class="ta" id="bnS" rows="3">' + esc(o.sub || '') + '</textarea></div>' +
      '<div class="fld"><label>Nhãn nhỏ</label><input class="in" id="bnG" value="' + esc(o.tag || '') + '"></div>' +
      '<div class="fld"><label>Ảnh bên phải</label><div class="chips" id="bnP"><button type="button" class="btn sm" data-p="ai" aria-pressed="true">AI vẽ theo mô tả</button><button type="button" class="btn sm" data-p="lib">Chọn trong thư viện</button>' + (o.cover ? '<button type="button" class="btn sm" data-p="cover">Ảnh đang chọn</button>' : '') + '<button type="button" class="btn sm" data-p="none">Khối xanh, không ảnh</button></div></div>' +
      '<div class="fld" id="bnAiF"><label>Mô tả cảnh cho AI vẽ<small>không cần chữ, chữ do banner tự viết</small></label><textarea class="ta" id="bnD" rows="2" placeholder="Vd: cây cà phê non trên đất đỏ bazan, ống tưới nhỏ giọt, nắng sớm">' + esc(o.scene || '') + '</textarea></div>' +
      '<div class="ai-row"><button class="btn" id="bnRe">' + ic('image') + 'Vẽ lại</button><span class="hint" id="bnSt"></span></div>' +
      '</div><div class="bn-v"><canvas id="bnC"></canvas><button class="pub" id="bnOk">' + ic('check') + 'Dùng banner này</button></div></div>', 'bn');
    var mode = 'ai', photo = null, aiWait = 0, tm, cv = $('#bnC', M.box), st = $('#bnSt', M.box), seq = 0, last = null;
    var draw = function () {
      var my = ++seq;
      FBBanner.make({ title: $('#bnT', M.box).value.trim() || 'Tiêu đề bài', sub: $('#bnS', M.box).value.trim(), tag: $('#bnG', M.box).value.trim(), photo: mode === 'none' ? null : photo }).then(function (c) {
        if (my !== seq) return; last = c; cv.width = c.width; cv.height = c.height; cv.getContext('2d').drawImage(c, 0, 0);
      }).catch(function (e) { st.textContent = e.message; });
    };
    var aiGo = function () {
      if (aiWait > 0) { st.textContent = 'Chờ ' + aiWait + ' giây nữa mới vẽ ảnh khác được (bản miễn phí).'; return; }
      var d = $('#bnD', M.box).value.trim() || $('#bnT', M.box).value.trim();
      st.textContent = 'AI đang vẽ ảnh, khoảng 10–30 giây…'; photo = null; draw();
      aiWait = 46; clearInterval(tm); tm = setInterval(function () { if (--aiWait <= 0) clearInterval(tm); }, 1000);
      FBBanner.aiPhoto(d).then(function (c) { if (mode !== 'ai') return; photo = c; st.textContent = 'Xong. Sửa chữ thì banner đổi theo; muốn ảnh khác bấm Vẽ lại (45 giây một lần).'; draw(); })
        .catch(function () { st.textContent = 'Dịch vụ vẽ đang bận. Thử lại sau ít phút, hoặc chọn ảnh trong thư viện.'; });
    };
    var setMode = function (m) {
      mode = m; $$('#bnP button', M.box).forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.p === m); });
      $('#bnAiF', M.box).style.display = m === 'ai' ? '' : 'none'; $('#bnRe', M.box).style.display = m === 'ai' ? '' : 'none'; st.textContent = '';
      if (m === 'ai') aiGo();
      else if (m === 'none') { photo = null; draw(); }
      else if (m === 'cover') { photo = null; draw(); var i = new Image(); i.crossOrigin = 'anonymous'; i.onload = function () { photo = i; draw(); }; i.src = o.cover; }
      else if (m === 'lib') { var keep = { title: $('#bnT', M.box).value, sub: $('#bnS', M.box).value, tag: $('#bnG', M.box).value, scene: $('#bnD', M.box).value }; clearInterval(tm);
        picker(function (p) { keep.cover = S.fresh[p] || ROOT + p; bannerMaker(keep, cb); }); }
    };
    $$('#bnP button', M.box).forEach(function (b) { b.addEventListener('click', function () { setMode(b.dataset.p); }); });
    var dT; ['#bnT', '#bnS', '#bnG'].forEach(function (q) { $(q, M.box).addEventListener('input', function () { clearTimeout(dT); dT = setTimeout(draw, 250); }); });
    $('#bnRe', M.box).addEventListener('click', aiGo);
    $('#bnOk', M.box).addEventListener('click', function () {
      if (!last) return; var btn = this; btn.disabled = true; toast('Đang lưu banner…');
      convert(last.toDataURL('image/png')).then(function (r) { return saveImage(r, 'banner-' + slug($('#bnT', M.box).value || 'bai').slice(0, 40) + '-' + today()).then(function (p) { return [p, r.w, r.h]; }); })
        .then(function (r) { clearInterval(tm); M.close(); cb(r[0], r[1], r[2]); toast('Đã dùng banner làm ảnh bìa.'); }).catch(function (e) { btn.disabled = false; toast(e.message, 1); });
    });
    setMode(o.cover ? 'cover' : 'ai');
  }

  /* bài mẫu: chữ gợi ý trong từng ô và hiện ở xem trước khi ô còn trống */
  var MAU = {
    title: 'Vườn Ia Ko đón đoàn khuyến nông tỉnh Gia Lai',
    sub: 'Đoàn xem hệ thống tưới, trạm đo đất và cách ghi nhật ký canh tác trên Sổ Rẫy',
    coverAlt: 'Đoàn khuyến nông đứng giữa hàng cà phê ở khu A, vườn Ia Ko',
    ex: 'Sáng 05/12, đoàn cán bộ khuyến nông tỉnh Gia Lai đến vườn Ia Ko, xem trực tiếp cách FarmBlock tưới theo độ ẩm đất và ghi chép từng khu trên Sổ Rẫy.',
    body: '<h2>Đoàn đến vườn làm gì</h2><p>Mở bài bằng 2–3 câu: ai đến, khi nào, để làm gì. Ví dụ: sáng 05/12, 12 cán bộ khuyến nông đến vườn Ia Ko để xem mô hình vận hành vùng trồng của FarmBlock.</p><h2>Những gì đoàn được xem</h2><ul><li>Trạm đo độ ẩm đất ở khu A và cách đọc số liệu trên điện thoại</li><li>Hệ thống tưới nhỏ giọt chạy bằng điện mặt trời</li><li>Nhật ký canh tác ghi theo từng khu trên Sổ Rẫy</li></ul><h2>Điều đoàn quan tâm nhất</h2><p>Mỗi mục lớn dùng tiêu đề H2, mục lục bài tự tạo theo các tiêu đề này. Câu nói của khách nên để trong trích dẫn:</p><blockquote>“Nhìn số liệu từng khu là biết khu nào thiếu nước, không phải đoán nữa.”</blockquote><h2>Bước tiếp theo</h2><p>Kết bài bằng việc sắp tới, hoặc mời người đọc đặt lịch tham quan vườn mẫu.</p>'
  };
  function composer(v, file) {
    var isNew = !file, P = { title: '', sub: '', cat: 'Tin tức', date: isoToday(), cover: '', coverAlt: '', ex: '', body: '', w: 1280, h: 720, og: '' }, tpl = null, tplFile = file || TPL_POST, fileSha = null, slugTouched = false, dirty = false, coverNew = false;
    v.innerHTML = '<div class="ed-wrap"><div class="ed-bar"><a class="btn sm" href="#/bai-viet">' + ic('back') + 'Bài viết</a><h1><span>' + (isNew ? 'Bài mới' : 'Sửa bài') + '</span>' + (file ? '<span class="tag">/' + esc(file) + '</span>' : '') + '</h1><span class="cnt" id="cpSt"></span>' +
      '<button class="pub" id="cpPub">' + ic('up') + (isNew ? 'Đăng bài' : 'Cập nhật bài') + '</button></div>' +
      '<div class="ed" id="ed"><div class="ed-l"><div class="ed-tabs"><b style="font-size:.95rem">Nội dung bài</b></div><div class="ed-list" id="cpF"><p class="empty">Đang tải…</p></div></div>' +
      '<div class="pv"><div class="pv-bar"><b>Xem trước</b>' + devBar('cpDev') + '</div><div class="pv-stage" id="cpStage"></div></div></div>' +
      '<button class="pub dk" id="pvToggle" style="position:fixed;right:16px;bottom:16px;z-index:40;display:none">' + ic('eye') + 'Xem trước</button></div>';
    var stage = devStage($('#cpStage'), $('#cpDev'));
    var mq = matchMedia('(max-width:1100px)'), pvT = $('#pvToggle'); var mqf = function () { pvT.style.display = mq.matches ? 'inline-flex' : 'none'; }; mqf(); mq.addEventListener('change', mqf);
    pvT.addEventListener('click', function () { var on = $('#ed').classList.toggle('show-pv'); pvT.innerHTML = on ? ic('edit') + 'Quay lại sửa' : ic('eye') + 'Xem trước'; if (on) { stage.fit(); show(); } });
    leaveGuard = function () { return dirty; };
    Promise.all([readFile(tplFile), loadPosts(), langJs()]).then(function (r) {
      if (r[0].text == null) throw new Error('Không đọc được ' + tplFile);
      tpl = r[0].text; fileSha = r[0].sha;
      if (!isNew) {
        var o = artRead(tpl), pe = r[1].list.filter(function (x) { return x.slug === file; })[0] || {};
        P.title = D.textOf(tpl, o.h1); P.sub = o.sub ? D.textOf(tpl, o.sub) : ''; P.cat = o.cat ? D.textOf(tpl, o.cat) : (pe.cat || '');
        P.date = (o.time && D.attr(o.time, 'datetime') ? D.attr(o.time, 'datetime').value : dmy2iso(pe.date)) || isoToday();
        P.cover = D.attr(o.img, 'src').value; P.coverAlt = D.attr(o.img, 'alt') ? D.attr(o.img, 'alt').value : '';
        P.w = +(D.attr(o.img, 'width') || {}).value || pe.w || 1280; P.h = +(D.attr(o.img, 'height') || {}).value || pe.h || 720;
        P.ex = pe.ex || (o.seo.description ? o.seo.description.value : ''); P.desc = o.seo.description ? o.seo.description.value : P.ex;
        P.og = o.seo['og:image'] ? o.seo['og:image'].value : '';
        P.body = tpl.slice(o.prose.openEnd, o.end ? o.end.start : o.prose.closeStart).trim();
      }
      form(r[1].list); show();
    }).catch(function (e) { $('#cpF').innerHTML = '<p class="empty">' + esc(e.message) + '</p>'; });

    function slugOf(t) { return 'bai-viet-' + slug(t).slice(0, 60) + '.html'; }
    function form(list) {
      var cats = {}; (S.cats || []).forEach(function (c) { cats[c] = 1; }); list.forEach(function (x) { if (x.cat) cats[x.cat] = 1; }); if (P.cat) cats[P.cat] = 1;
      var F = $('#cpF');
      var mau = function (k, t, use) { return '<p class="mau"><span class="mau-k">Mẫu</span><span class="mau-t">' + esc(t) + '</span>' + (use ? '<button type="button" class="mau-u" data-mau="' + k + '">Dùng mẫu</button>' : '') + '</p>'; };
      F.innerHTML = '<p class="mau-top">Dưới mỗi ô có <b>chữ mẫu</b> để dễ hình dung. Bấm “Dùng mẫu” để chép vào ô rồi sửa lại.</p><div class="seo">' +
        '<div class="fld"><label>Tiêu đề bài<small><span id="cTl">0</span> ký tự</small></label><textarea class="ta title-in" id="cT" rows="2" placeholder="Vd: ' + esc(MAU.title) + '">' + esc(P.title) + '</textarea>' + mau('title', MAU.title, 1) + '</div>' +
        '<div class="fld"><label>Đường dẫn</label><div class="slug"><span>farmblock.vn/</span><input id="cS" value="' + esc(isNew ? '' : file) + '"' + (isNew ? '' : ' readonly') + ' placeholder="tự tạo theo tiêu đề"></div>' + mau('', 'bai-viet-vuon-ia-ko-don-doan-khuyen-nong.html (tự tạo theo tiêu đề, không dấu)') + '</div>' +
        '<div class="fld"><label>Tiêu đề phụ</label><input class="in" id="cSub" value="' + esc(P.sub) + '" placeholder="Vd: ' + esc(MAU.sub) + '">' + mau('sub', MAU.sub, 1) + '</div>' +
        '<div class="fld"><label>Chuyên mục<small>bấm để chọn, hoặc thêm mục mới</small></label><div class="chips cat-ch" id="cC"></div>' + mau('', 'Tin tức: sự kiện, đoàn khách · Tư liệu: tài liệu, hướng dẫn · Báo cáo vườn: báo cáo hằng tháng') + '</div>' +
        '<div class="fld"><label>Ngày đăng</label><input class="in" id="cD" type="date" value="' + esc(P.date) + '" style="max-width:220px">' + mau('', 'Ngày sự kiện diễn ra, vd 05/12/2026. Bài xếp theo ngày này trên Bảng tin.') + '</div>' +
        '<div class="fld"><label>Ảnh bìa<small>16:9, tự nén; ảnh chia sẻ link tự tạo 1200 × 630</small></label><div class="cover" id="cCov">' + (P.cover ? '<img src="' + esc(imgSrc(P.cover)) + '" alt="">' : '<span>' + ic('image') + 'Chọn ảnh bìa</span>') + '</div><input class="in" id="cA" value="' + esc(P.coverAlt) + '" placeholder="Mô tả ảnh bìa, vd: ' + esc(MAU.coverAlt) + '">' + mau('coverAlt', MAU.coverAlt, 1) + '<div class="ai-row"><button type="button" class="btn sm ai-b" id="cBn">' + ic('image') + 'Tự tạo banner</button><button type="button" class="btn sm" id="cAi">' + ic('image') + 'Ảnh AI không chữ</button><span class="hint">Banner tự lấy tiêu đề, tóm tắt, chuyên mục</span></div></div>' +
        '<div class="fld"><label>Tóm tắt<small>hiện ở Bảng tin, Google, khi chia sẻ link</small></label><textarea class="ta" id="cE" rows="3" placeholder="Vd: ' + esc(MAU.ex) + '">' + esc(P.ex) + '</textarea>' + mau('ex', MAU.ex, 1) + '</div>' +
        '<div class="fld"><label>Nội dung</label><div class="wr"><div class="tb" id="cTb">' +
          '<button type="button" data-c="h2" title="Tiêu đề mục (hiện trong mục lục)">H2</button><button type="button" data-c="h3" title="Tiêu đề nhỏ">H3</button><button type="button" data-c="p" title="Đoạn thường">¶</button><span class="sep"></span>' +
          '<button type="button" data-c="bold" title="Đậm"><b>B</b></button><button type="button" data-c="italic" title="Nghiêng"><i>I</i></button><button type="button" data-c="link" title="Liên kết">Link</button><span class="sep"></span>' +
          '<button type="button" data-c="ul" title="Danh sách chấm">• List</button><button type="button" data-c="ol" title="Danh sách số">1. List</button><button type="button" data-c="quote" title="Trích dẫn">“ ”</button><button type="button" data-c="img" title="Chèn ảnh">' + ic('image') + '</button><button type="button" data-c="clear" title="Bỏ định dạng">Tx</button>' +
        '</div><div class="rte" id="cB" contenteditable="true" spellcheck="false" data-ph="Viết nội dung bài ở đây. Bên phải là bài mẫu để dễ hình dung:&#10;• Mở bài 2–3 câu: ai, khi nào, làm gì&#10;• Mỗi mục lớn một tiêu đề H2 (mục lục tự tạo theo H2)&#10;• Ý liệt kê dùng List, câu nói của khách dùng trích dẫn&#10;• Kết bài: việc tiếp theo hoặc lời mời">' + P.body + '</div></div><details class="mau-b" open><summary><span class="mau-k">Mẫu</span>Bài mẫu: cách chia mục, liệt kê, trích dẫn</summary><div class="rt">' + MAU.body + '</div><button type="button" class="mau-u" data-mau="body">Dùng bài mẫu để sửa</button></details></div>' +
        '</div>';
      var upd = function () { dirty = true; $('#cpSt').textContent = 'Chưa đăng'; $('#cTl').textContent = $('#cT').value.length; showSoon(); };
      $('#cTl').textContent = P.title.length;
      $('#cT').addEventListener('input', function () { P.title = this.value.replace(/\s*\n\s*/g, ' '); if (isNew && !slugTouched) $('#cS').value = P.title ? slugOf(P.title) : ''; upd(); });
      $('#cS').addEventListener('input', function () { slugTouched = !!this.value.trim(); });
      $('#cSub').addEventListener('input', function () { P.sub = this.value; upd(); });
      var catPaint = function () {
        $('#cC').innerHTML = Object.keys(cats).map(function (c) { return '<button type="button" class="btn sm" data-c="' + esc(c) + '" aria-pressed="' + (c === P.cat) + '">' + esc(c) + '</button>'; }).join('') + '<button type="button" class="btn sm add" data-new="1">+ Mục mới</button>';
        $$('#cC button').forEach(function (b) { b.addEventListener('click', function () {
          if (b.dataset.new) { var n = (prompt('Tên chuyên mục mới (vd: Tư liệu, Tin tức, Câu chuyện vườn):', '') || '').trim(); if (!n) return; cats[n] = 1; P.cat = n; }
          else P.cat = b.dataset.c;
          catPaint(); upd();
        }); });
      };
      catPaint();
      $$('[data-mau]', F).forEach(function (b) { b.addEventListener('click', function () {
        var k = b.dataset.mau, map = { title: '#cT', sub: '#cSub', coverAlt: '#cA', ex: '#cE' };
        if (k === 'body') { if ($('#cB').textContent.trim() && !confirm('Thay nội dung đang viết bằng bài mẫu?')) return; $('#cB').innerHTML = MAU.body; upd(); return; }
        var el = $(map[k]); if (el.value.trim() && !confirm('Thay chữ đang có bằng chữ mẫu?')) return;
        el.value = MAU[k]; el.dispatchEvent(new Event('input')); el.focus();
      }); });
      $('#cBn').addEventListener('click', function () { bannerMaker({ title: P.title || MAU.title, sub: P.sub || P.ex || MAU.sub, tag: P.cat, scene: $('#cA').value.trim(), cover: P.cover ? imgSrc(P.cover) : '' }, function (p, w, h) { P.cover = p; P.w = w; P.h = h; coverNew = true; if (!$('#cA').value.trim()) { $('#cA').value = P.coverAlt = 'Banner: ' + P.title; } $('#cCov').innerHTML = '<img src="' + esc(imgSrc(p)) + '" alt="">'; upd(); }); });
      $('#cAi').addEventListener('click', function () { aiCover($('#cA').value.trim() || P.title, function (p, w, h) { P.cover = p; P.w = w; P.h = h; coverNew = true; $('#cCov').innerHTML = '<img src="' + esc(imgSrc(p)) + '" alt="">'; upd(); }); });
      $('#cD').addEventListener('input', function () { P.date = this.value; upd(); });
      $('#cA').addEventListener('input', function () { P.coverAlt = this.value; upd(); });
      $('#cE').addEventListener('input', function () { P.ex = this.value; upd(); });
      $('#cCov').addEventListener('click', function () { picker(function (p) { P.cover = p; coverNew = true; var im = new Image(); im.onload = function () { P.w = im.naturalWidth; P.h = im.naturalHeight; }; im.src = imgSrc(p); $('#cCov').innerHTML = '<img src="' + esc(imgSrc(p)) + '" alt="">'; upd(); }); });
      var B = $('#cB');
      B.addEventListener('focus', function () { if (!B.textContent.trim() && !B.querySelector('img')) { B.innerHTML = '<p><br></p>'; var r = document.createRange(); r.setStart(B.firstChild, 0); r.collapse(true); var sl = getSelection(); sl.removeAllRanges(); sl.addRange(r); } });
      B.addEventListener('blur', function () { if (!B.textContent.trim() && !B.querySelector('img')) B.innerHTML = ''; });
      B.addEventListener('input', upd);
      B.addEventListener('paste', function (e) {
        e.preventDefault(); var cd = e.clipboardData, h0 = cd.getData('text/html');
        if (h0) { var t = document.createElement('div'); t.innerHTML = h0; clean(t); $$('[class],[id]', t).forEach(function (x) { x.removeAttribute('class'); x.removeAttribute('id'); }); document.execCommand('insertHTML', false, t.innerHTML); }
        else document.execCommand('insertHTML', false, cd.getData('text/plain').split(/\n{2,}/).map(function (p) { return '<p>' + esc(p).replace(/\n/g, '<br>') + '</p>'; }).join(''));
      });
      $$('#cTb button').forEach(function (b) {
        b.addEventListener('mousedown', function (e) { e.preventDefault(); });
        b.addEventListener('click', function () {
          var c = b.dataset.c; B.focus();
          if (c === 'h2' || c === 'h3' || c === 'p') document.execCommand('formatBlock', false, c);
          else if (c === 'bold' || c === 'italic') document.execCommand(c);
          else if (c === 'ul') document.execCommand('insertUnorderedList');
          else if (c === 'ol') document.execCommand('insertOrderedList');
          else if (c === 'quote') document.execCommand('formatBlock', false, 'blockquote');
          else if (c === 'clear') { document.execCommand('removeFormat'); document.execCommand('formatBlock', false, 'p'); }
          else if (c === 'link') { var u = prompt('Dán đường link (để trống để bỏ link):', 'https://'); if (u === null) return; if (!u || u === 'https://') document.execCommand('unlink'); else document.execCommand('createLink', false, u); }
          else if (c === 'img') { var sel = window.getSelection(), rg = sel.rangeCount ? sel.getRangeAt(0).cloneRange() : null; picker(function (p) { B.focus(); if (rg) { sel.removeAllRanges(); sel.addRange(rg); } var alt = prompt('Mô tả ảnh (cho Google và người khiếm thị):', '') || ''; document.execCommand('insertHTML', false, '<figure><img src="' + esc(p) + '" alt="' + esc(alt) + '" loading="lazy" decoding="async"><figcaption>' + esc(alt) + '</figcaption></figure><p><br></p>'); upd(); }); return; }
          upd();
        });
      });
    }
    function imgSrc(p) { return /^(https?:|data:)/.test(p) ? p : (S.fresh[p] || ROOT + p); }
    function data() {
      var b = bodyOut(clean($('#cB').cloneNode(true)).innerHTML);
      var f = isNew ? ($('#cS').value.trim() || (P.title ? slugOf(P.title) : 'bai-viet-moi.html')) : file;
      if (!/\.html$/.test(f)) f += '.html'; if (!/^bai-viet-/.test(f)) f = 'bai-viet-' + f;
      f = f.replace(/[^a-z0-9.-]/g, '-');
      return { file: f, title: P.title.trim(), sub: P.sub.trim(), cat: P.cat.trim() || 'Tin tức', date: P.date || isoToday(), cover: P.cover, coverAlt: P.coverAlt.trim(), w: P.w, h: P.h, desc: P.ex.trim(), ex: P.ex.trim(), og: P.og || (P.cover ? CFG.site + P.cover : ''), body: b.html, toc: b.toc, minutes: b.minutes };
    }
    var sT; function showSoon() { clearTimeout(sT); sT = setTimeout(show, 600); }
    function show() {
      if (!tpl || $('#ed').offsetParent === null && !$('#ed').classList.contains('show-pv')) return;
      try { var d = data(); if (!d.cover) d.cover = P.cover || 'img/blog-vuon-ia-ko.webp'; if (!d.title) d.title = MAU.title; if (!d.sub) d.sub = MAU.sub; if (!d.ex) d.ex = d.desc = MAU.ex; if (!d.coverAlt) d.coverAlt = MAU.coverAlt; if (!$('#cB').textContent.trim()) { var mb = bodyOut(MAU.body); d.body = mb.html; d.toc = mb.toc; d.minutes = mb.minutes; } var html = artBuild(tpl, tplFile, d); stage.show(toPreview(html, { path: ROOT + d.file, lang: 'vi' })); } catch (e) { $('#cpSt').textContent = e.message; }
    }
    $('#cpPub').addEventListener('click', function () {
      if (!S.token) return toast('Cần cài khoá GitHub ở Cài đặt trước khi đăng.', 1);
      var d = data(), btn = this;
      if (!d.title) return toast('Bài cần tiêu đề.', 1);
      if (!d.cover) return toast('Bài cần ảnh bìa.', 1);
      if (!d.ex) return toast('Viết vài câu tóm tắt để hiện ở Bảng tin và khi chia sẻ link.', 1);
      if ($('#cB').textContent.trim().length < 40) return toast('Nội dung bài còn quá ngắn.', 1);
      if (isNew && (S.posts || []).some(function (x) { return x.slug === d.file; })) return toast('Đã có bài dùng đường dẫn này, đổi đường dẫn nhé.', 1);
      btn.disabled = true; status(isNew ? 'Đang đăng bài…' : 'Đang cập nhật…', 'busy');
      var step = (coverNew || !P.og) ? convert(imgSrc(d.cover), true).then(function (o) { return saveImage(o, 'og-' + d.file.replace(/\.html$/, '') + '-' + today()); }).then(function (p) { P.og = d.og = CFG.site + p; }) : Promise.resolve();
      step.then(function () {
        return Promise.all([readFile(tplFile), loadPosts(), readFile('sitemap.xml'), isNew ? gh('/contents/' + d.file + '?ref=' + CFG.branch).then(function () { return true; }, function () { return false; }) : false]);
      }).then(function (r) {
        if (r[3]) throw new Error('Đã có trang ' + d.file + ' trên web. Đổi đường dẫn nhé.');
        if (!isNew && r[0].sha !== fileSha) throw new Error('Bài vừa được người khác sửa. Tải lại trang rồi sửa lại nhé.');
        var html = artBuild(r[0].text, tplFile, d);
        var list = r[1].list.filter(function (x) { return x.slug !== d.file; });
        list.push({ slug: d.file, title: d.title, sub: d.sub, date: iso2dmy(d.date), cat: d.cat, img: d.cover, w: d.w, h: d.h, ex: d.ex });
        sortPosts(list);
        var files = [{ path: d.file, content: html }, { path: 'bang-tin.html', content: postsPut(r[1].src, list) }];
        var sm = r[2].text || '';
        if (sm && sm.indexOf('<loc>' + CFG.site + d.file + '</loc>') < 0) { var ins = '<url><loc>' + CFG.site + d.file + '</loc></url>'; var last = sm.lastIndexOf('bai-viet-'); var at = last >= 0 ? sm.indexOf('\n', last) + 1 : sm.lastIndexOf('</urlset>'); files.push({ path: 'sitemap.xml', content: sm.slice(0, at) + ins + '\n' + sm.slice(at) }); }
        return commit(files, msgBy((isNew ? 'đăng bài “' : 'cập nhật bài “') + d.title + '”')).then(function () { return d; });
      }).then(function (d) {
        dirty = false; status('Đã đăng'); toast((isNew ? 'Đã đăng bài. ' : 'Đã cập nhật. ') + 'Web cập nhật sau khoảng 1–2 phút.');
        if (isNew) { leaveGuard = null; location.hash = '#/bai-viet/' + d.file; } else return readFile(file).then(function (f) { tpl = f.text; fileSha = f.sha; coverNew = false; $('#cpSt').textContent = 'Đã lưu'; });
      }).catch(function (e) { status('Lỗi', 'err'); toast(e.message, 1); }).then(function () { btn.disabled = false; });
    });
  }

  /* ================= SONG NGỮ ================= */
  function allPages() { var a = []; PAGES[0].list.forEach(function (p) { a.push(p); }); (S.posts || []).forEach(function (p) { a.push([p.slug, p.title]); }); if (!S.posts) PAGES[1].list.forEach(function (p) { a.push(p); }); return a; }
  /* câu đã có tiếng Anh: trong từ điển trang, từ điển chung, hoặc khớp quy tắc tự dịch (__re) */
  function hasEn(v, d, c) { if (d[v] || c[v]) return true; var rs = (d.__re || []).concat(c.__re || []); for (var i = 0; i < rs.length; i++) if (rs[i].test(v)) return true; return false; }
  function stringsOf(src, dict) {
    var m = D.model(src), out = [], seen = {};
    /* khối dịch nguyên cụm (__html) thì các mảnh bên trong coi như đã dịch */
    if (dict && dict.__html) { try { var doc = new DOMParser().parseFromString(src, 'text/html'); Object.keys(dict.__html).forEach(function (sel) { $$(sel, doc).forEach(function (el) { var w = document.createTreeWalker(el, 4), n; while ((n = w.nextNode())) seen[norm(n.nodeValue)] = 1; }); }); } catch (e) {} }
    var add = function (s, where, id) { s = norm(s); if (!s || !/[A-Za-zÀ-ỹ]/.test(s) || seen[s]) return; seen[s] = 1; out.push({ vi: s, where: where, id: id }); };
    m.items.forEach(function (it) {
      if (it.kind === 'img') { if (it.alt && it.alt.value) add(it.alt.value, 'Mô tả ảnh', it.id); return; }
      if (it.elId) it.__id = it.elId;
      var t = document.createElement('div'); t.innerHTML = it.html; var w = document.createTreeWalker(t, 4), n; while ((n = w.nextNode())) add(n.nodeValue, it.sec.name, it.id);
    });
    ['title', 'description', 'og:title', 'og:description', 'og:image:alt'].forEach(function (k) { if (m.seo[k]) add(m.seo[k].value, 'SEO'); });
    var ids = {}; m.items.forEach(function (it) { if (it.elId) ids['#' + it.elId] = it; });
    return { list: out, ids: ids, m: m };
  }
  VIEWS['song-ngu'] = function (v, args) {
    if (args[0]) return langPage(v, args[0]);
    v.innerHTML = '<div class="pg"><div class="pg-h"><div><h1>Song ngữ Việt – Anh</h1><p>Mỗi trang đã dịch được bao nhiêu câu. Bấm vào trang để dịch các câu còn thiếu.</p></div></div>' + needToken() + '<div class="panel"><div class="hist" id="lgL"><p class="hint">Đang đếm câu từng trang…</p></div></div></div>';
    var go = function () {
      var pages = allPages();
      Promise.all([readFile('i18n/en/chung.js'), langJs()]).then(function (r) {
        var chung = dictParse(r[0].text) || {};
        $('#lgL').innerHTML = pages.map(function (p) { return '<a class="hrow lrow" href="#/song-ngu/' + esc(p[0]) + '" data-f="' + esc(p[0]) + '"><span class="av">' + ic('globe') + '</span><div><b>' + esc(p[1]) + '</b><span class="lg-n">Đang đếm…</span></div><div class="bar"><i style="width:0"></i></div></a>'; }).join('');
        pages.forEach(function (p) {
          var page = p[0].replace(/\.html$/, '');
          Promise.all([fetch(ROOT + p[0]).then(function (x) { return x.text(); }), fetch(ROOT + 'i18n/en/' + page + '.js').then(function (x) { return x.ok ? x.text() : null; })]).then(function (rr) {
            var d = dictParse(rr[1]) || {}, st = stringsOf(rr[0], d), done = 0;
            st.list.forEach(function (s) { if (hasEn(s.vi, d, chung)) done++; });
            var row = $('.lrow[data-f="' + p[0] + '"]', v); if (!row) return;
            var pc = st.list.length ? Math.round(done / st.list.length * 100) : 100;
            $('.lg-n', row).textContent = done + '/' + st.list.length + ' câu có tiếng Anh' + (st.list.length - done ? ' · còn ' + (st.list.length - done) + ' câu' : ' · đủ');
            $('.bar i', row).style.width = pc + '%'; if (pc < 100) $('.bar', row).classList.add('warn');
          }).catch(function () {});
        });
      });
    };
    if (!S.posts) loadPosts().then(go, go); else go();
  };
  function langPage(v, file) {
    var page = file.replace(/\.html$/, ''), dp = 'i18n/en/' + page + '.js', L = { ch: {}, only: true }, lang = 'en', sel = null, rT, rows = [];
    var sp = splitShell(v, { back: ['#/song-ngu', 'Song ngữ'], title: pageName(file), langs: true, lang: 'en', onLang: function (l) { lang = l; render(); },
      tools: '<div class="seg" id="lgF"><button data-f="1" aria-pressed="true">Chưa dịch</button><button data-f="0" aria-pressed="false">Tất cả</button></div><span class="hint" style="margin-left:auto;font-size:.85rem">Bấm chữ bên phải để tìm câu</span>',
      acts: '<span class="cnt" id="lgN"></span><a class="btn sm hide-s" href="#/trang/' + esc(file) + '">' + ic('edit') + 'Mở trang sửa</a><button class="pub" id="lgS" disabled>' + ic('up') + 'Lưu tiếng Anh</button>',
      left: needToken() + '<div id="lgT"><p class="hint" style="padding:16px 0">Đang tải…</p></div>' });
    var src, dsrc, dsha, dict, chung, st;
    Promise.all([readFile(file), readFile(dp), readFile('i18n/en/chung.js'), langJs()]).then(function (r) {
      src = r[0].text; dsrc = r[1].text; dsha = r[1].sha; dict = dictParse(dsrc) || {}; chung = dictParse(r[2].text) || {}; st = stringsOf(src, dict); paint(); render();
    }).catch(function (e) { $('#lgT').innerHTML = '<p class="hint">' + esc(e.message) + '</p>'; });
    var en = function (s) { return L.ch.hasOwnProperty(s) ? L.ch[s] : (dict[s] || chung[s] || ''); };
    function chNow() { var c = {}; Object.keys(L.ch).forEach(function (k) { if (L.ch[k] && L.ch[k] !== (dict[k] || chung[k] || '')) c[k] = L.ch[k]; }); return c; }
    function render() {
      if (src == null) return;
      var e = st.m.items.map(function (it) { var p = it.el.start + 1 + it.el.tag.length; return { start: p, end: p, text: ' data-fbe="' + it.id + '"' }; });
      var dk = {}, c = chNow(); if (Object.keys(c).length) { try { dk[page] = dictWrite(dsrc, c, {}); } catch (x) {} }
      sp.show(toPreview(D.splice(src, e), { path: ROOT + file, lang: lang, dicts: dk, click: true }), function () { if (sel != null) sp.mark(sel, false); });
    }
    function renderSoon() { clearTimeout(rT); rT = setTimeout(render, 600); }
    function paint() {
      rows = st.list.filter(function (s) { return !L.only || !hasEn(s.vi, dict, chung) || L.ch.hasOwnProperty(s.vi); });
      var miss = st.list.filter(function (s) { return !hasEn(s.vi, dict, chung); }).length;
      $('#lgN').textContent = miss ? 'Còn ' + miss + ' câu chưa dịch' : 'Đã dịch đủ';
      $('#lgT').innerHTML = rows.length ? rows.map(function (s, i) { return '<div class="tr" data-i="' + i + '"><div><small>' + esc(s.where) + (chung[s.vi] && !dict[s.vi] ? ' · dùng chung' : '') + '</small><p>' + esc(s.vi) + '</p></div><textarea class="ta" rows="' + Math.min(4, Math.max(1, Math.ceil(s.vi.length / 48))) + '" data-i="' + i + '" placeholder="Chưa có bản tiếng Anh">' + esc(en(s.vi)) + '</textarea></div>'; }).join('') : '<p class="hint" style="padding:16px 0">Trang này đã dịch đủ. Chọn "Tất cả" để xem lại.</p>';
      $$('#lgT textarea').forEach(function (t) {
        var s = rows[+t.dataset.i];
        t.addEventListener('focus', function () { pick(s, t, false); });
        t.addEventListener('input', function () { L.ch[s.vi] = t.value.trim(); $('#lgS').disabled = !S.token || !Object.keys(L.ch).length; if (lang === 'en') renderSoon(); });
      });
    }
    function pick(s, t, fromPv) {
      $$('#lgT .tr.on').forEach(function (x) { x.classList.remove('on'); });
      t.closest('.tr').classList.add('on');
      sel = s.id == null ? null : s.id; sp.mark(sel, true);
      if (fromPv) { t.closest('.tr').scrollIntoView({ block: 'center', behavior: 'smooth' }); setTimeout(function () { t.focus({ preventScroll: true }); }, 300); }
    }
    pvMsg = function (id) {
      if (!st) return;
      var i = rows.findIndex(function (s) { return s.id === id; });
      if (i < 0) { if (L.only && st.list.some(function (s) { return s.id === id; })) toast('Câu này đã dịch. Chọn "Tất cả" để sửa.'); else toast('Chỗ này không có chữ cần dịch.'); return; }
      pick(rows[i], $('#lgT textarea[data-i="' + i + '"]'), true);
    };
    $$('#lgF button').forEach(function (b) { b.addEventListener('click', function () { L.only = b.dataset.f === '1'; $$('#lgF button').forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); }); if (st) paint(); }); });
    leaveGuard = function () { return Object.keys(chNow()).length > 0; };
    $('#lgS').addEventListener('click', function () {
      var ch = chNow();
      if (!Object.keys(ch).length) return toast('Chưa có câu nào thay đổi.');
      var out; try { out = dictWrite(dsrc, ch, {}); } catch (e) { return toast(e.message, 1); }
      this.disabled = true; status('Đang lưu…', 'busy');
      (dsha ? gh('/contents/' + dp + '?ref=' + CFG.branch) : Promise.resolve({ sha: null })).then(function (x) {
        if (x.sha !== dsha) throw new Error('File tiếng Anh vừa được người khác sửa. Tải lại trang nhé.');
        return commit([{ path: dp, content: out }], msgBy('dịch tiếng Anh trang ' + pageName(file) + ' (' + Object.keys(ch).length + ' câu)'));
      }).then(function () { return readFile(dp); }).then(function (f) { dsrc = f.text; dsha = f.sha; dict = dictParse(dsrc) || {}; L.ch = {}; paint(); render(); status('Đã lưu'); toast('Đã lưu bản tiếng Anh. Web cập nhật sau 1–2 phút.'); })
        .catch(function (e) { status('Lỗi', 'err'); toast(e.message, 1); $('#lgS').disabled = false; });
    });
  }

  /* ================= SEO TOÀN WEB ================= */
  VIEWS['seo'] = function (v) {
    var sp = splitShell(v, { title: 'SEO và chia sẻ link', pvTitle: 'Hiện thế nào trên Google và khi gửi link', dev: false,
      left: '<p class="hint" style="margin:14px 2px 6px">Bấm một trang để xem nó hiện ra sao trên Google và khi gửi link qua Zalo, Facebook, Telegram. Bấm Sửa để sửa ngay.</p><div class="hist" id="seoL"><p class="hint">Đang kiểm tra…</p></div><div class="panel" style="margin:16px 0 0"><h2>Sitemap cho Google</h2><div id="seoSm" class="hint">Đang đọc sitemap.xml…</div></div>' });
    var info = {}, cur = null, stage = sp.stage;
    stage.innerHTML = '<p class="hint">Chọn một trang bên trái.</p>';
    var cutTo = function (t, n) { return t.length > n ? t.slice(0, n - 1).replace(/\s+\S*$/, '') + ' …' : t; };
    function show(f) {
      cur = f; $$('.srow', v).forEach(function (x) { x.classList.toggle('on', x.dataset.f === f); });
      var o = info[f]; if (!o) { stage.innerHTML = '<p class="hint">Đang đọc trang…</p>'; return; }
      var sd = o.sd, val = function (k) { return sd[k] ? sd[k].value : ''; };
      var t = val('title'), d = val('description'), ot = val('og:title') || t, od = val('og:description') || d;
      var im = val('og:image') ? val('og:image').replace(/^https?:\/\/[^/]+\//, ROOT) : '';
      var url = (CFG.site + (f === 'index.html' ? '' : f)).replace(/^https?:\/\//, '').replace(/\/$/, '');
      stage.innerHTML = '<div class="sv">' +
        (o.w.length ? '<div class="banner warn"><p>' + o.w.map(esc).join('<br>') + '</p></div>' : '<div class="banner ok"><p>Trang này đủ tiêu đề, mô tả và ảnh chia sẻ.</p></div>') +
        '<div class="sv-h">Kết quả trên Google</div><div class="gg"><div class="gg-u"><span class="gg-i">F</span><div><b>FarmBlock</b><small>' + esc(url.replace(/\//g, ' › ')) + '</small></div></div><span class="gg-t">' + esc(cutTo(t || '(chưa có tiêu đề)', 62)) + '</span><p>' + esc(cutTo(d || '(chưa có mô tả, Google sẽ tự lấy một đoạn trong trang)', 160)) + '</p></div>' +
        '<div class="sv-h">Khi gửi link qua Zalo, Facebook, Telegram</div><div class="share"><div class="si"' + (im ? ' style="background-image:url(&quot;' + esc(im) + '&quot;)"' : '') + '>' + (im ? '' : '<span>Chưa có ảnh chia sẻ</span>') + '</div><div class="st"><small>FarmBlock</small><b>' + esc(ot) + '</b><span>' + esc(od) + '</span></div></div>' +
        '<a class="pub" href="#/trang/' + esc(f) + '/seo" style="justify-self:start">' + ic('edit') + 'Sửa SEO trang này</a></div>';
    }
    var go = function () {
      var pages = allPages();
      $('#seoL').innerHTML = pages.map(function (p) { return '<div class="hrow srow" data-f="' + esc(p[0]) + '"><span class="th"></span><div><b>' + esc(p[1]) + '</b><span class="sw">Đang kiểm…</span></div><a class="btn sm" href="#/trang/' + esc(p[0]) + '/seo">Sửa</a></div>'; }).join('');
      $$('.srow', v).forEach(function (row) { row.addEventListener('click', function (e) { if (!e.target.closest('a')) { show(row.dataset.f); if (matchMedia('(max-width:1100px)').matches) $('#pvToggle').click(); } }); });
      show(pages[0][0]);
      pages.forEach(function (p) {
        fetch(ROOT + p[0]).then(function (r) { return r.text(); }).then(function (t) {
          var sd = D.model(t).seo, w = [], row = $('.srow[data-f="' + p[0] + '"]', v); if (!row) return;
          var tl = sd.title ? sd.title.value.length : 0, dl = sd.description ? sd.description.value.length : 0;
          if (!tl) w.push('Thiếu tiêu đề'); else if (tl > 65) w.push('Tiêu đề dài ' + tl + ' ký tự, Google cắt sau khoảng 60');
          if (!dl) w.push('Thiếu mô tả'); else if (dl > 170) w.push('Mô tả dài ' + dl + ' ký tự'); else if (dl < 70) w.push('Mô tả hơi ngắn (' + dl + ' ký tự)');
          if (!sd['og:image']) w.push('Thiếu ảnh chia sẻ link'); if (!sd['og:title']) w.push('Thiếu tiêu đề chia sẻ');
          info[p[0]] = { sd: sd, w: w };
          if (sd['og:image']) $('.th', row).style.backgroundImage = 'url("' + sd['og:image'].value.replace(/^https?:\/\/[^/]+\//, ROOT) + '")';
          $('.sw', row).innerHTML = w.length ? '<span class="tag amber">' + w.length + ' lưu ý</span> ' + esc(w.join(', ').toLowerCase()) : '<span class="tag lime">Ổn</span> ' + esc((sd.title || {}).value || '');
          if (cur === p[0]) show(cur);
        }).catch(function () {});
      });
      fetch(ROOT + 'sitemap.xml').then(function (r) { return r.text(); }).then(function (sm) {
        var miss = pages.filter(function (p) { return p[0] !== '404.html' && sm.indexOf(CFG.site + (p[0] === 'index.html' ? '' : p[0]) + '<') < 0; });
        var n = (sm.match(/<loc>/g) || []).length;
        $('#seoSm').innerHTML = 'Sitemap đang có ' + n + ' địa chỉ (gồm các bài Học viện). ' + (miss.length ? 'Chưa có: ' + miss.map(function (p) { return esc(p[1]); }).join(', ') + '.' : 'Đủ các trang chính và bài Bảng tin.') + ' Bài mới đăng từ trang quản trị tự được thêm vào.';
      });
    };
    if (!S.posts) loadPosts().then(go, go); else go();
  };

  /* ================= MENU VÀ CHÂN TRANG ================= */
  function navParts(src) {
    var r = D.parse(src), out = [];
    [['header', 'Thanh menu'], ['footer', 'Chân trang']].forEach(function (z) {
      var el = D.find(r, function (x) { return x.tag === z[0]; }); if (!el) return;
      D.blocks(src, el, function (x) { return hasC(x, 'nav-pg') || hasC(x, 'brand'); }).forEach(function (b) { b.zone = z[1]; out.push(b); });
    });
    return out;
  }
  VIEWS['menu'] = function (v) {
    var lang = 'vi', sel = null, rT;
    var sp = splitShell(v, { title: 'Menu và chân trang', tag: 'áp cho mọi trang', langs: true, onLang: function (l) { lang = l; render(); },
      acts: '<span class="cnt" id="mnN"></span><button class="pub" id="mnS" disabled>' + ic('up') + 'Lưu cho mọi trang</button>',
      left: needToken() + '<p class="hint" style="margin:14px 2px 0">Sửa một lần, áp cho mọi trang (kể cả bài Học viện). Bấm chữ trong khung xem trước để nhảy tới ô sửa.</p><div id="mnG"><p class="hint">Đang tải…</p></div>' });
    var src, items, chung, chSrc, chSha, ch = {};
    var txtOf = function (h) { var t = document.createElement('div'); t.innerHTML = h; return norm(t.textContent); };
    function pvHtml() {
      var e = [], enCh = {};
      items.forEach(function (it) {
        var p = it.el.start + 1 + it.el.tag.length; e.push({ start: p, end: p, text: ' data-fbe="' + (it.i + 1) + '"' });
        var d = ch[it.i]; if (!d) return;
        var nin = d.html;
        if (d.href != null && it.href) {
          if (it.aIn) { var t = document.createElement('div'); t.innerHTML = nin != null ? nin : it.html; var a = t.querySelector('a'); if (a) { a.setAttribute('href', d.href); nin = t.innerHTML; } }
          else e.push(D.attrEdit(it.href, d.href));
        }
        if (nin != null) e.push({ start: it.el.openEnd, end: it.el.closeStart, text: nin });
        if (d.en != null || d.html != null) { var en = d.en != null ? d.en : chung[norm(it.text)]; if (en) enCh[d.html != null ? txtOf(d.html) : norm(it.text)] = en; }
      });
      var dk = {}; if (Object.keys(enCh).length) { try { dk.chung = dictWrite(chSrc, enCh, {}); } catch (x) {} }
      return toPreview(D.splice(src, e), { path: ROOT + 'index.html', lang: lang, dicts: dk, click: true });
    }
    function render() { if (src == null) return; sp.show(pvHtml(), function () { if (sel != null) sp.mark(sel + 1, false); }); }
    function renderSoon() { clearTimeout(rT); rT = setTimeout(render, 600); }
    function select(i, fromPv) {
      sel = i; $$('#mnG .it.on').forEach(function (x) { x.classList.remove('on'); });
      var c = $('#mnG .it[data-i="' + i + '"]'); if (c) c.classList.add('on');
      sp.mark(i + 1, true);
      if (fromPv && c) { c.scrollIntoView({ block: 'center', behavior: 'smooth' }); var f = $('[data-f="vi"]', c); if (f) setTimeout(function () { f.focus({ preventScroll: true }); }, 300); }
    }
    pvMsg = function (id) { if (items && items[id - 1]) select(id - 1, true); };
    Promise.all([readFile('index.html'), readFile('i18n/en/chung.js'), langJs()]).then(function (r) {
      src = r[0].text; chSrc = r[1].text; chSha = r[1].sha; chung = dictParse(chSrc) || {}; items = navParts(src);
      var zones = {}; items.forEach(function (it, i) { it.i = i; (zones[it.zone] = zones[it.zone] || []).push(it); });
      $('#mnG').innerHTML = Object.keys(zones).map(function (z) { return '<h2 class="grp">' + z + '</h2><div class="its">' + zones[z].map(function (it) {
        var t = norm(it.text), e = chung[t] || '';
        return '<div class="it" data-i="' + it.i + '"><div class="rt" contenteditable="true" spellcheck="false" data-f="vi">' + it.html + '</div>' + (it.href ? '<div class="ln"><span>Link</span><input class="in mono" data-f="href" value="' + esc(it.href.value) + '"></div>' : '') + '<div class="en-rows"><div style="display:flex;gap:8px;align-items:center"><span class="lg en">EN</span><input class="in" data-f="en" value="' + esc(e) + '" placeholder="Chưa có bản tiếng Anh"></div></div></div>';
      }).join('') + '</div>'; }).join('');
      $$('#mnG .it').forEach(function (c) {
        var it = items[+c.dataset.i], vi = $('[data-f="vi"]', c), base = vi.innerHTML;
        var mark = function (ev) {
          var d = ch[it.i] = ch[it.i] || {}; d.html = vi.innerHTML === base ? null : vi.innerHTML.replace(/<br>$/, '').replace(/&nbsp;/g, ' ');
          var hr = $('[data-f="href"]', c); d.href = hr && hr.value.trim() !== it.href.value ? hr.value.trim() : null;
          var en = $('[data-f="en"]', c).value.trim(); d.en = en !== (chung[norm(it.text)] || '') ? en : null;
          c.classList.toggle('dirty', !!(d.html != null || d.href != null || d.en != null));
          var n = $$('#mnG .it.dirty').length; $('#mnN').textContent = n ? n + ' chỗ đã sửa' : ''; $('#mnS').disabled = !n || !S.token;
          /* tiếng Việt: sửa thẳng trong khung xem trước cho nhanh; còn lại dựng lại */
          if (lang === 'vi' && ev && ev.target === vi && !it.aIn) { var el = sp.mark(it.i + 1, false); if (el) el.innerHTML = vi.innerHTML; } else renderSoon();
        };
        vi.addEventListener('keydown', function (e) { if (e.key === 'Enter') e.preventDefault(); });
        $$('[data-f]', c).forEach(function (x) { x.addEventListener('input', mark); });
        c.addEventListener('focusin', function () { if (sel !== it.i) select(it.i, false); });
      });
      render();
    }).catch(function (e) { $('#mnG').innerHTML = '<p class="hint">' + esc(e.message) + '</p>'; });
    leaveGuard = function () { return !!$$('#mnG .it.dirty').length; };
    $('#mnS').addEventListener('click', function () {
      var btn = this, edits = [], enCh = {};
      var txt = function (h) { var t = document.createElement('div'); t.innerHTML = h; return t; };
      var pcs = function (h) { var a = [], w = document.createTreeWalker(txt(h), 4), n; while ((n = w.nextNode())) if (n.nodeValue.trim()) a.push(n.nodeValue); return a; };
      Object.keys(ch).forEach(function (i) {
        var d = ch[i], it = items[i]; if (!d) return;
        if (d.html != null || d.href != null) {
          var pm = null; if (d.html != null) { var a1 = pcs(it.html), b1 = pcs(d.html); if (a1.length === b1.length) { pm = {}; a1.forEach(function (x, k) { if (x !== b1[k]) pm[x] = b1[k]; }); } }
          edits.push({ tag: it.tag, text: norm(it.text), html: it.html, nhtml: d.html, pm: pm, href: it.href ? it.href.value : null, nhref: d.href, aIn: it.aIn });
        }
        var newText = d.html != null ? (function () { var t = document.createElement('div'); t.innerHTML = d.html; return norm(t.textContent); })() : norm(it.text);
        var en = d.en != null ? d.en : chung[norm(it.text)];
        if (en && (d.en != null || newText !== norm(it.text))) enCh[newText] = en;
      });
      if (!edits.length && !Object.keys(enCh).length) return;
      btn.disabled = true; status('Đang đọc mọi trang…', 'busy');
      gh('/contents/?ref=' + CFG.branch).then(function (root) {
        var files = root.filter(function (x) { return x.type === 'file' && /\.html$/.test(x.name) && x.name !== 'soan-bai.html'; }).map(function (x) { return x.path; });
        files.push('hoc-vien/_mau.html');
        var out = [], i = 0, touched = 0;
        var next = function () {
          if (i >= files.length) return Promise.resolve();
          var batch = files.slice(i, i + 8); i += 8; status('Đang đọc trang ' + Math.min(i, files.length) + '/' + files.length + '…', 'busy');
          return Promise.all(batch.map(function (f) { return readFile(f).then(function (r) {
            if (!r.text || !edits.length) return;
            var ps = navParts(r.text), sp = [];
            ps.forEach(function (b) { edits.forEach(function (e) {
              if (b.tag !== e.tag || norm(b.text) !== e.text) return;
              var nin = null;
              if (e.nhtml != null) {
                if (b.html === e.html) nin = e.nhtml;
                else if (e.pm) { var t = txt(b.html), w = document.createTreeWalker(t, 4), n; while ((n = w.nextNode())) if (e.pm.hasOwnProperty(n.nodeValue)) n.nodeValue = e.pm[n.nodeValue]; nin = t.innerHTML; }
              }
              if (e.nhref != null && e.aIn) { var t2 = txt(nin != null ? nin : b.html), a2 = t2.querySelector('a'); if (a2 && a2.getAttribute('href') === e.href) { a2.setAttribute('href', e.nhref); nin = t2.innerHTML; } }
              if (nin != null) sp.push({ start: b.el.openEnd, end: b.el.closeStart, text: nin });
              if (e.nhref != null && !e.aIn && b.href && b.href.value === e.href) { sp.push(D.attrEdit(b.href, e.nhref)); var dv = D.attr(b.aEl, 'data-v'); if (dv && /^(tel|mailto):/.test(e.nhref)) sp.push(D.attrEdit(dv, e.nhref.replace(/^(tel|mailto):/, ''))); }
            }); });
            sp = sp.filter(function (x, k) { return sp.findIndex(function (y) { return y.start === x.start && y.end === x.end; }) === k; });
            if (sp.length) { out.push({ path: f, content: D.splice(r.text, sp) }); touched++; }
          }); })).then(next);
        };
        return next().then(function () {
          if (Object.keys(enCh).length) out.push({ path: 'i18n/en/chung.js', content: dictWrite(chSrc, enCh, {}) });
          if (!out.length) throw new Error('Không tìm thấy chỗ cần sửa ở các trang.');
          status('Đang lưu ' + out.length + ' file…', 'busy');
          return commit(out, msgBy('sửa menu, chân trang (' + touched + ' trang)')).then(function () { return touched; });
        });
      }).then(function (n) { status('Đã lưu'); toast('Đã sửa menu, chân trang ở ' + n + ' trang. Web cập nhật sau 1–2 phút.'); leaveGuard = null; route(); })
        .catch(function (e) { status('Lỗi', 'err'); toast(e.message, 1); btn.disabled = false; });
    });
  };

  /* ================= HỌC VIỆN ================= */
  VIEWS['hoc-vien'] = function (v, args) {
    if (args[0]) {
      try { if (S.token) localStorage.setItem('hv-token', S.token); } catch (e) {} /* trang Soạn bài dùng chung khoá của trang quản trị */
      v.innerHTML = '<div class="ed-wrap"><div class="ed-bar"><a class="btn sm" href="#/hoc-vien">' + ic('back') + 'Học viện</a><h1><span>Soạn bài Học viện</span></h1><a class="btn sm" target="_blank" rel="noopener" href="' + ROOT + 'soan-bai.html">' + ic('ext') + 'Mở riêng</a></div><iframe class="embed" src="' + ROOT + 'soan-bai.html' + (args[0] === 'moi' ? '' : '#' + encodeURIComponent(args[0])) + '" title="Soạn bài Học viện"></iframe></div>';
      return;
    }
    v.innerHTML = '<div class="pg"><div class="pg-h"><div><h1>Học viện</h1><p>Các bài kiến thức nông nghiệp. Viết bài mới hoặc sửa bài bằng trình Soạn bài (đã gắn sẵn khoá, không cần cài riêng).</p></div><div class="acts"><a class="pub" href="#/hoc-vien/moi">' + ic('edit') + 'Viết bài mới</a></div></div><div class="lib-bar"><input class="in" id="hvQ" type="search" placeholder="Tìm bài…"><div class="chips" id="hvT"></div></div><div class="panel"><div class="hist" id="hvL"><p class="hint">Đang tải…</p></div></div></div>';
    fetch(ROOT + 'hoc-vien/index.json?v=' + Date.now()).then(function (r) { return r.json(); }).then(function (a) {
      var tag = '', tags = {}; a.forEach(function (p) { (p.tags || []).forEach(function (t) { tags[t] = (tags[t] || 0) + 1; }); });
      $('#hvT').innerHTML = ['Tất cả'].concat(Object.keys(tags)).map(function (t) { return '<button class="btn sm" data-t="' + esc(t === 'Tất cả' ? '' : t) + '">' + esc(t) + '</button>'; }).join('');
      var paint = function () { var q = norm($('#hvQ').value).toLowerCase(); $('#hvL').innerHTML = a.filter(function (p) { return (!tag || (p.tags || []).indexOf(tag) >= 0) && (!q || p.title.toLowerCase().indexOf(q) >= 0); }).map(function (p) {
        return '<div class="prow"><img src="' + esc(ROOT + (p.thumb || p.cover)) + '" alt="" loading="lazy"><div><b>' + esc(p.title) + '</b><span>' + esc((p.tags || []).join(', ')) + ' · ' + esc(iso2dmy(p.date)) + ' · ' + (p.minutes || '') + ' phút</span></div><div class="acts"><a class="btn sm" href="#/hoc-vien/' + esc(p.slug) + '">' + ic('edit') + 'Sửa</a><a class="btn sm hide-s" target="_blank" rel="noopener" href="' + ROOT + 'hoc-vien-' + esc(p.slug) + '.html">' + ic('ext') + '</a></div></div>';
      }).join('') || '<p class="hint">Không có bài nào khớp.</p>'; };
      $$('#hvT button').forEach(function (b) { b.addEventListener('click', function () { tag = b.dataset.t; paint(); }); });
      $('#hvQ').addEventListener('input', paint); paint();
    }).catch(function (e) { $('#hvL').innerHTML = '<p class="hint">' + esc(e.message) + '</p>'; });
  };

  boot();
})();
