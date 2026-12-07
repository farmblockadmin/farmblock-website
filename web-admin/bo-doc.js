/* Đọc mã HTML của một trang thành danh sách khối sửa được (chữ, ảnh, SEO),
   giữ vị trí từng khối trong mã gốc để lúc lưu chỉ thay đúng chỗ đã sửa. */
(function (G) {
  var VOID = { area: 1, base: 1, br: 1, col: 1, embed: 1, hr: 1, img: 1, input: 1, link: 1, meta: 1, param: 1, source: 1, track: 1, wbr: 1 };
  var RAW = { script: 1, style: 1, textarea: 1, title: 1 };
  var INLINE = { span: 1, b: 1, strong: 1, i: 1, em: 1, br: 1, small: 1, sup: 1, sub: 1, mark: 1, a: 1, u: 1, s: 1, abbr: 1, time: 1, code: 1, wbr: 1, q: 1 };
  var TEXTTAG = { h1: 1, h2: 1, h3: 1, h4: 1, h5: 1, h6: 1, p: 1, li: 1, figcaption: 1, blockquote: 1, dt: 1, dd: 1, td: 1, th: 1, button: 1, a: 1, label: 1, span: 1, strong: 1, b: 1, em: 1, small: 1, div: 1, summary: 1, caption: 1, cite: 1, time: 1 };

  function parse(src) {
    var root = { tag: '#root', children: [], start: 0, end: src.length, attrs: [] }, stack = [root], i = 0, n = src.length, texts = [];
    var top = function () { return stack[stack.length - 1]; };
    while (i < n) {
      var lt = src.indexOf('<', i);
      if (lt < 0) lt = n;
      if (lt > i) { var t = { tag: '#text', start: i, end: lt, parent: top() }; top().children.push(t); }
      if (lt >= n) break;
      if (src.startsWith('<!--', lt)) { var ce = src.indexOf('-->', lt + 4); i = ce < 0 ? n : ce + 3; continue; }
      if (src[lt + 1] === '!' || src[lt + 1] === '?') { var de = src.indexOf('>', lt); i = de < 0 ? n : de + 1; continue; }
      if (src[lt + 1] === '/') {
        var m = /^<\/([a-zA-Z][\w:-]*)\s*>/.exec(src.slice(lt, lt + 80));
        if (!m) { i = lt + 1; continue; }
        var name = m[1].toLowerCase(), k = stack.length - 1;
        while (k > 0 && stack[k].tag !== name) k--;
        if (k > 0) {
          while (stack.length - 1 > k) { var o = stack.pop(); o.closeStart = o.closeStart == null ? lt : o.closeStart; o.end = o.end || lt; o.implicit = 1; }
          var el = stack.pop(); el.closeStart = lt; el.end = lt + m[0].length;
        }
        i = lt + m[0].length; continue;
      }
      var tm = /^<([a-zA-Z][\w:-]*)/.exec(src.slice(lt, lt + 60));
      if (!tm) { var tx = { tag: '#text', start: lt, end: lt + 1, parent: top() }; top().children.push(tx); i = lt + 1; continue; }
      var e = { tag: tm[1].toLowerCase(), start: lt, attrs: [], children: [], parent: top() };
      var j = lt + tm[0].length, selfClose = false;
      for (;;) {
        while (j < n && /\s/.test(src[j])) j++;
        if (j >= n) break;
        if (src[j] === '>') { j++; break; }
        if (src[j] === '/' && src[j + 1] === '>') { selfClose = true; j += 2; break; }
        var am = /^[^\s"'>\/=]+/.exec(src.slice(j, j + 200));
        if (!am) { j++; continue; }
        var a = { name: am[0].toLowerCase(), nStart: j, start: j };
        j += am[0].length;
        var k2 = j; while (k2 < n && /\s/.test(src[k2])) k2++;
        if (src[k2] === '=') {
          j = k2 + 1; while (j < n && /\s/.test(src[j])) j++;
          var q = src[j];
          if (q === '"' || q === "'") { var qe = src.indexOf(q, j + 1); a.q = q; a.vStart = j + 1; a.vEnd = qe; j = qe + 1; }
          else { var um = /^[^\s>]*/.exec(src.slice(j, j + 2000)); a.q = ''; a.vStart = j; a.vEnd = j + um[0].length; j = a.vEnd; }
          a.value = decode(src.slice(a.vStart, a.vEnd));
        } else a.value = '';
        a.end = j;
        e.attrs.push(a);
      }
      e.openEnd = j;
      top().children.push(e);
      if (VOID[e.tag] || selfClose) { e.end = j; e.closeStart = j; e.isVoid = 1; i = j; continue; }
      if (RAW[e.tag]) {
        var re = new RegExp('</' + e.tag + '\\s*>', 'ig'); re.lastIndex = j;
        var rm = re.exec(src);
        e.closeStart = rm ? rm.index : n; e.end = rm ? rm.index + rm[0].length : n; i = e.end; continue;
      }
      stack.push(e); i = j;
    }
    while (stack.length > 1) { var r = stack.pop(); r.closeStart = n; r.end = n; }
    return root;
  }

  var ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', ndash: '–', mdash: '—', hellip: '…', middot: '·', copy: '©', laquo: '«', raquo: '»', rsquo: '’', lsquo: '‘', ldquo: '“', rdquo: '”', times: '×', deg: '°' };
  function decode(s) {
    return s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, function (m, c) {
      if (c[0] === '#') { var cp = c[1] === 'x' || c[1] === 'X' ? parseInt(c.slice(2), 16) : parseInt(c.slice(1), 10); try { return String.fromCodePoint(cp); } catch (e) { return m; } }
      return ENT.hasOwnProperty(c.toLowerCase()) ? ENT[c.toLowerCase()] : m;
    });
  }
  function escAttr(s) { return String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;'); }
  function escText(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  function attr(el, name) { for (var i = 0; i < el.attrs.length; i++) if (el.attrs[i].name === name) return el.attrs[i]; return null; }
  function walk(el, fn) { fn(el); if (el.children) for (var i = 0; i < el.children.length; i++) walk(el.children[i], fn); }
  function find(el, pred) { var r = null; walk(el, function (x) { if (!r && x.tag !== '#text' && pred(x)) r = x; }); return r; }
  function findAll(el, pred) { var r = []; walk(el, function (x) { if (x.tag !== '#text' && pred(x)) r.push(x); }); return r; }
  function inner(src, el) { return src.slice(el.openEnd, el.closeStart); }
  function textOf(src, el) {
    var s = ''; walk(el, function (x) { if (x.tag === '#text') s += src.slice(x.start, x.end); else if (x.tag === 'br') s += ' '; });
    return decode(s).replace(/[\s ]+/g, ' ').trim();
  }
  var hasWord = /[A-Za-zÀ-ỹ0-9]/;
  /* khối chữ: chỉ chứa chữ và thẻ nội dòng, có chữ thật */
  function isTextBlock(src, el) {
    if (!TEXTTAG[el.tag] || el.isVoid || el.implicit) return false;
    var ok = true;
    walk(el, function (x) { if (x === el || !ok) return; if (x.tag !== '#text' && !INLINE[x.tag]) ok = false; });
    return ok && hasWord.test(textOf(src, el));
  }
  function skipEl(el) {
    for (var e = el; e; e = e.parent) {
      if (e.tag === 'svg' || e.tag === 'script' || e.tag === 'style' || e.tag === 'noscript' || e.tag === 'template' || e.tag === 'canvas') return true;
      if (e.tag !== '#text' && e.attrs) { var h = attr(e, 'aria-hidden'); if (h && h.value === 'true' && e.tag !== 'span') return true; }
    }
    return false;
  }

  /* model của một trang */
  function model(src) {
    var root = parse(src), items = [], secs = [], id = 0;
    var head = find(root, function (x) { return x.tag === 'head'; });
    var main = find(root, function (x) { return x.tag === 'main'; }) || find(root, function (x) { return x.tag === 'body'; }) || root;
    var secOf = function (el) {
      for (var e = el; e && e !== main; e = e.parent) if (e.tag === 'section' || e.tag === 'article' || e.tag === 'aside') return e;
      return null;
    };
    var secMap = new Map();
    var getSec = function (el) {
      var s = secOf(el); if (secMap.has(s)) return secMap.get(s);
      var name = '';
      if (s) {
        var lb = attr(s, 'aria-labelledby'), hid = lb && lb.value.split(/\s+/)[0];
        var h = hid ? find(s, function (x) { var a = attr(x, 'id'); return a && a.value === hid; }) : null;
        if (!h) h = find(s, function (x) { return /^h[1-4]$/.test(x.tag); });
        if (h) name = textOf(src, h);
        if (!name) { var ia = attr(s, 'id'); name = ia ? ia.value : ''; }
      }
      var o = { idx: secs.length, name: name || (s ? 'Phần ' + (secs.length + 1) : 'Phần chung'), items: [] };
      secs.push(o); secMap.set(s, o); return o;
    };
    walk(main, function (el) {
      if (el.tag === '#text' || el.tag === '#root' || el._used) return;
      if (skipEl(el)) return;
      for (var p = el.parent; p; p = p.parent) if (p._used) return;
      if (el.tag === 'img') {
        var sa = attr(el, 'src'); if (!sa) return;
        var srcs = [], own = attr(el, 'srcset'); if (own) srcs.push(own);
        if (el.parent && el.parent.tag === 'picture') el.parent.children.forEach(function (c) { if (c.tag === 'source') { var ss = attr(c, 'srcset'); if (ss) srcs.push(ss); } });
        var it = { id: ++id, kind: 'img', el: el, src: sa, alt: attr(el, 'alt'), sources: srcs, sec: getSec(el) };
        it.sec.items.push(it); items.push(it); return;
      }
      if (isTextBlock(src, el)) {
        el._used = 1;
        var ia2 = attr(el, 'id');
        var ti = { id: ++id, kind: 'text', el: el, tag: el.tag, html: inner(src, el), text: textOf(src, el), elId: ia2 ? ia2.value : '', href: el.tag === 'a' ? attr(el, 'href') : null, sec: getSec(el) };
        ti.sec.items.push(ti); items.push(ti);
      }
    });
    walk(main, function (el) { delete el._used; });
    /* SEO */
    var seo = {};
    if (head) {
      var tt = find(head, function (x) { return x.tag === 'title'; });
      if (tt) seo.title = { el: tt, value: decode(src.slice(tt.openEnd, tt.closeStart)), start: tt.openEnd, end: tt.closeStart, text: 1 };
      findAll(head, function (x) { return x.tag === 'meta'; }).forEach(function (m) {
        var nm = attr(m, 'name') || attr(m, 'property'), c = attr(m, 'content');
        if (!nm || !c) return;
        var k = nm.value.toLowerCase();
        if (/^(description|og:title|og:description|og:image|og:image:alt|twitter:title|twitter:description|twitter:image|twitter:image:alt)$/.test(k)) seo[k] = { value: c.value, a: c };
      });
    }
    return { root: root, items: items, secs: secs.filter(function (s) { return s.items.length; }), seo: seo };
  }

  /* áp danh sách sửa [{start,end,text}] (không chồng nhau) vào mã gốc */
  function splice(src, edits) {
    edits = edits.slice().sort(function (a, b) { return b.start - a.start || b.end - a.end; });
    for (var i = 0; i < edits.length; i++) src = src.slice(0, edits[i].start) + edits[i].text + src.slice(edits[i].end);
    return src;
  }
  /* sửa giá trị một thuộc tính (giữ dấu nháy cũ) */
  function attrEdit(a, val) {
    if (a.q === "'") return { start: a.vStart, end: a.vEnd, text: String(val).replace(/&/g, '&amp;').replace(/'/g, '&#39;') };
    if (a.q === '') return { start: a.vStart, end: a.vEnd, text: '"' + escAttr(val) + '"' };
    return { start: a.vStart, end: a.vEnd, text: escAttr(val) };
  }
  function attrAdd(el, name, val) { var p = el.start + 1 + el.tag.length; return { start: p, end: p, text: ' ' + name + '="' + escAttr(val) + '"' }; }

  /* các khối chữ trong một vùng (thanh menu, chân trang); bỏ qua vùng con theo điều kiện skip */
  function blocks(src, rootEl, skip) {
    var out = [];
    walk(rootEl, function (el) {
      if (el.tag === '#text' || el._u || el._s) return;
      for (var p = el.parent; p && p !== rootEl.parent; p = p.parent) if (p._u || p._s) return;
      if (skipEl(el)) return;
      if (skip && skip(el)) { el._s = 1; return; }
      if (isTextBlock(src, el)) {
        el._u = 1;
        var aEl = null, aIn = false; for (var q = el; q && q !== rootEl.parent; q = q.parent) if (q.tag === 'a') { aEl = q; break; }
        if (!aEl) { var as = []; walk(el, function (x) { if (x.tag === 'a') as.push(x); }); if (as.length === 1) { aEl = as[0]; aIn = true; } }
        out.push({ el: el, tag: el.tag, html: src.slice(el.openEnd, el.closeStart), text: textOf(src, el), aEl: aEl, aIn: aIn, href: aEl ? attr(aEl, 'href') : null });
      }
    });
    walk(rootEl, function (el) { delete el._u; delete el._s; });
    return out;
  }
  G.FBDoc = { parse: parse, model: model, splice: splice, attrEdit: attrEdit, attrAdd: attrAdd, attr: attr, decode: decode, escText: escText, escAttr: escAttr, textOf: textOf, walk: walk, find: find, blocks: blocks };
  if (typeof module !== 'undefined') module.exports = G.FBDoc;
})(typeof window !== 'undefined' ? window : globalThis);
