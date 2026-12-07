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
    { g: 'Nội dung', items: [['trang', 'Trang', 'page'], ['bai-viet', 'Bài viết Bảng tin', 'news', 1], ['hoc-vien', 'Học viện', 'book', 1], ['anh', 'Thư viện ảnh', 'image']] },
    { g: 'Giao diện', items: [['menu', 'Menu, chân trang', 'menu', 1], ['song-ngu', 'Song ngữ', 'globe', 1], ['seo', 'SEO, chia sẻ link', 'search', 1]] },
    { g: 'Kinh doanh', items: [['lien-he', 'Khách liên hệ', 'form', 1], ['thong-ke', 'Thống kê', 'chart', 1]] },
    { g: 'Hệ thống', items: [['lich-su', 'Lịch sử thay đổi', 'clock'], ['nguoi-dung', 'Người dùng', 'users', 1], ['cai-dat', 'Cài đặt', 'gear'], ['huong-dan', 'Hướng dẫn', 'help']] }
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
    $('.body').classList.toggle('rail', r === 'trang' && !!p[1]); /* trang sửa: thu menu trái thành cột biểu tượng cho khung xem trước rộng hơn */
    var fn = VIEWS[r] || viewSoon;
    fn(v, p.slice(1).map(decodeURIComponent), r);
  }
  function needToken() {
    return S.token ? '' : '<div class="banner"><p><b>Chưa cài khoá GitHub.</b> Bạn vẫn xem và thử sửa được, nhưng chưa lưu lên web được. Người quản lý vào Cài đặt để cài khoá một lần cho cả nhóm.</p><a class="btn sm" href="#/cai-dat">Mở Cài đặt</a></div>';
  }

  /* ---------- danh sách trang ---------- */
  var PAGES = [
    { g: 'Trang chính', list: [['index.html', 'Trang chủ'], ['ve-chung-toi.html', 'Về chúng tôi'], ['mo-hinh.html', 'Mô hình'], ['cong-nghe.html', 'Công nghệ'], ['bang-gia.html', 'Bảng giá'], ['bang-tin.html', 'Bảng tin'], ['hoc-vien.html', 'Học viện'], ['chinh-sach-bao-mat.html', 'Chính sách quyền riêng tư'], ['404.html', 'Trang lỗi 404']] },
    { g: 'Bài viết Bảng tin', list: [['bai-viet-vuon-ia-ko.html', 'Vườn Ia Ko'], ['bai-viet-so-tay-dai-ly.html', 'Sổ tay đại lý'], ['bai-viet-tap-huan-khuyen-nong-ia-ko.html', 'Tập huấn khuyến nông Ia Ko'], ['bai-viet-recap-tap-huan-gia-lai-04-05-11.html', 'Recap tập huấn Gia Lai'], ['bai-viet-gtv-dua-tin-vuon-ia-ko.html', 'Truyền hình Gia Lai đưa tin']] }
  ];
  function pageName(f) { for (var i = 0; i < PAGES.length; i++) for (var j = 0; j < PAGES[i].list.length; j++) if (PAGES[i].list[j][0] === f) return PAGES[i].list[j][1]; return f; }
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
    if (args[0]) return editor(v, args[0]);
    var s = '<div class="pg"><div class="pg-h"><div><h1>Trang</h1><p>Chọn trang để sửa chữ, ảnh, bản tiếng Anh và thông tin chia sẻ link.</p></div></div>' + needToken();
    PAGES.forEach(function (g) {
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
    var o = {}; try { new Function('FBI18N', src)({ add: function (x) { for (var k in x) { if (k === '__html') { o.__html = o.__html || {}; for (var s in x[k]) o.__html[s] = x[k][s]; } else if (k !== '__re') o[norm(k)] = x[k]; } } }); } catch (e) { return null; }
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

  /* ---------- trình sửa trang ---------- */
  var LANGJS = null;
  function editor(v, file) {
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

    Promise.all([readFile(file), readFile(dictPath), readFile('i18n/en/chung.js'), LANGJS ? LANGJS : fetch(ROOT + 'lang.js').then(function (r) { return r.text(); })]).then(function (r) {
      if (r[0].text == null) throw new Error('Không đọc được ' + file);
      E.src = r[0].text; E.sha = r[0].sha; E.dsrc = r[1].text; E.dsha = r[1].sha; E.dict = dictParse(E.dsrc) || {}; E.chung = dictParse(r[2].text) || {}; LANGJS = r[3];
      load();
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
      Object.keys(S.fresh).forEach(function (p) { html = html.split('"' + p + '"').join('"' + S.fresh[p] + '"'); });
      var dsrc = E.dsrc || '';
      try { if (Object.keys(b.dictCh).length || Object.keys(b.htmlCh).length) dsrc = dictWrite(E.dsrc, b.dictCh, b.htmlCh); } catch (e) {}
      var fake = { lang: E.lang, path: ROOT + file, dicts: {} }; fake.dicts[page] = dsrc;
      var lj = LANGJS.replace(/if \(q && q\[1\] !== 'collect'\) localStorage\.setItem\(KEY, q\[1\]\);/, '')
        .replace('.exec(location.search)', ".exec('?lang=' + __FBP.lang)")
        .replace(/location\.pathname/g, '__FBP.path')
        .replace("d.write('<script src=\"' + base + 'i18n/en/' + src[i] + '.js\"><\\/script>')", "d.write(__FBP.dicts[src[i]] != null ? '<script>' + __FBP.dicts[src[i]] + '<\\/script>' : '<script src=\"' + base + 'i18n/en/' + src[i] + '.js\"><\\/script>')");
      var inj = '<script>var __FBP=' + JSON.stringify(fake).replace(/<\//g, '<\\/') + ';<\/script><script>' + lj.replace(/<\/script/gi, '<\\/script') + '<\/script>';
      html = html.replace(/<head([^>]*)>/i, '<head$1><base href="' + location.origin + ROOT + '">');
      html = html.replace(/<script src="lang\.js"><\/script>/, function () { return inj; });
      var helper = '<style>[data-fbe]{cursor:pointer}[data-fbe]:hover{outline:2px dashed #B5E383!important;outline-offset:3px}.fbe-on{outline:3px solid #3A8047!important;outline-offset:3px}</style><script>(function(){function vis(el){for(var e=el;e&&e.nodeType===1;e=e.parentElement){var s=getComputedStyle(e);if(s.visibility==="hidden"||s.display==="none"||+s.opacity<.05)return false}return true}document.addEventListener("click",function(e){var t=null,best=1e12,x=e.clientX,y=e.clientY,A=document.querySelectorAll("[data-fbe]");for(var i=0;i<A.length;i++){var r=A[i].getBoundingClientRect();if(x>=r.left&&x<=r.right&&y>=r.top&&y<=r.bottom&&r.width*r.height<best&&vis(A[i])){best=r.width*r.height;t=A[i]}}if(t){e.preventDefault();e.stopPropagation();parent.postMessage({fbe:+t.getAttribute("data-fbe")},"*")}else if(e.target.closest("a")){e.preventDefault()}},true);document.addEventListener("submit",function(e){e.preventDefault()},true)})();<\/script>';
      html = html.replace(/<\/body>/i, function () { return helper + '</body>'; });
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

  boot();
})();
