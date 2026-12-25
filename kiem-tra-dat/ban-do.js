// Bản đồ phẳng trên ảnh vệ tinh: Leaflet lo kéo, phóng; ảnh và lớp rừng tự vẽ lên một khung canvas nên không có đường nối giữa các mảnh.
const L = window.L, PI = Math.PI, kep = (v, a, b) => Math.min(b, Math.max(a, v));
// khung canvas phủ cả màn hình, vẽ lại mỗi khi bản đồ di chuyển
const Khung = L.Renderer.extend({
  initialize(ve, o) { this._hamVe = ve; L.Renderer.prototype.initialize.call(this, { padding: .12, ...o }); },
  getEvents() { const e = L.Renderer.prototype.getEvents.call(this); e.move = this.lai; return e; },
  _initContainer() { this._container = document.createElement('canvas'); this._container.style.pointerEvents = 'none'; }, _destroyContainer() { cancelAnimationFrame(this._f); this._f = 0; this._container.remove(); delete this._container; }, _updatePaths() { },
  lai() { if (!this._f) this._f = requestAnimationFrame(() => { this._f = 0; if (this._map) this._update(); }); return this; },
  _update() {
    if (this._map._animatingZoom && this._bounds) return; L.Renderer.prototype._update.call(this);
    const b = this._bounds, c = this._container, s = b.getSize(), m = Math.min(devicePixelRatio || 1, 2), w = Math.round(s.x * m), h = Math.round(s.y * m); L.DomUtil.setPosition(c, b.min);
    if (c.width !== w || c.height !== h) { c.width = w; c.height = h; c.style.width = s.x + 'px'; c.style.height = s.y + 'px'; }
    const g = c.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, w, h);
    const o = this._map.getPixelOrigin(), R = 256 * 2 ** this._map.getZoom(), x = lo => ((lo + 180) / 360 * R - o.x - b.min.x) * m, y = la => { const q = Math.sin(la * PI / 180); return ((.5 - Math.log((1 + q) / (1 - q)) / (4 * PI)) * R - o.y - b.min.y) * m; };
    const nLo = X => ((X / m + b.min.x + o.x) / R) * 360 - 180, nLa = Y => (2 * Math.atan(Math.exp((.5 - (Y / m + b.min.y + o.y) / R) * 2 * PI)) - PI / 2) * 180 / PI, la = this._map.getCenter().lat;
    this._hamVe(g, { w, h, m, x, y, o: [nLo(0), nLa(h), nLo(w), nLa(0)], met: 156543.034 * Math.cos(la * PI / 180) / 2 ** this._map.getZoom() / m });
  }
});
// vẽ ảnh có khung [tây, nam, đông, bắc]; cắt dải theo vĩ độ vì ảnh chia đều theo độ, còn bản đồ thì không
function dan(g, k, i, [a, b, c, d]) {
  const n = Math.max(1, Math.ceil((d - b) / .5)), iw = i.naturalWidth || i.width, ih = i.naturalHeight || i.height, x0 = Math.round(k.x(a)), x1 = Math.round(k.x(c)); if (x1 <= 0 || x0 >= k.w || x1 <= x0) return;
  for (let t = 0; t < n; t++) {
    const p = d - (d - b) * t / n, q = d - (d - b) * (t + 1) / n, y0 = Math.round(k.y(p)), y1 = Math.round(k.y(q)); if (y1 <= 0 || y0 >= k.h || y1 <= y0) continue;
    // chỉ lấy phần đang thấy
    const X0 = Math.max(x0, 0), X1 = Math.min(x1, k.w), Y0 = Math.max(y0, 0), Y1 = Math.min(y1, k.h), sx = iw / (x1 - x0), sy = ih / n / (y1 - y0); g.drawImage(i, (X0 - x0) * sx, ih * t / n + (Y0 - y0) * sy, (X1 - X0) * sx, (Y1 - Y0) * sy, X0, Y0, X1 - X0, Y1 - Y0);
  }
}
// kho ảnh: cần mới tải, giữ một số mảnh gần nhất
const khoAnh = (goc, giu, xong) => { const m = new Map(); return n => { let v = m.get(n); if (v) { m.delete(n); m.set(n, v); return v.ok ? v : null; } v = new Image(); v.decoding = 'async'; v.src = goc + n; m.set(n, v); v.decode().then(() => { v.ok = 1; xong(); }, () => { setTimeout(() => m.delete(n), 4000); }); if (m.size > giu) { const c = m.keys().next().value; m.delete(c); } return null; }; };

// mảnh 10 m: mỗi file gói hai mảnh cạnh nhau, là hai ảnh webp nối đuôi (đầu mỗi ảnh có ghi độ dài). Giữ ảnh đã giải nén vừa đủ, bỏ thì trả bộ nhớ ngay
const khoManh = (goc, co, giu, xong) => {
  const goi = new Map(), m = new Map(), tach = async f => { const r = await fetch(goc + f); if (!r.ok) throw f; const b = await r.arrayBuffer(), d = new DataView(b), o = []; for (let i = 0; i + 8 < b.byteLength;) { const n = d.getUint32(i + 4, true) + 8; o.push(new Blob([new Uint8Array(b, i, n)], { type: 'image/webp' })); i += n + (n & 1); } return o; };
  return (t, r, c) => {
    const k = `${t}-${r}-${c}`; let v = m.get(k); if (v) { m.delete(k); m.set(k, v); return v.i || null; } v = {}; m.set(k, v);
    const f = `k${t}-${r}-${c >> 1}.webp`; let g = goi.get(f); if (!g) { g = tach(f); goi.set(f, g); while (goi.size > 24) goi.delete(goi.keys().next().value); }
    g.then(o => createImageBitmap(o[c & 1 && co.has(`${r}-${c - 1}`) ? 1 : 0])).then(i => { if (m.get(k) !== v) return i.close(); v.i = i; xong(); }).catch(() => { goi.delete(f); setTimeout(() => m.get(k) === v && m.delete(k), 4000); });
    while (m.size > giu) { const [q, w] = m.entries().next().value; m.delete(q); w.i?.close(); } return null;
  };
};
// Ảnh Esri World Imagery: nét tới 0,3 m nhưng ghép từ nhiều lần chụp. Hỏi ngày chụp ở chỗ đang xem rồi mới dùng, để ảnh cũ không bị coi là ảnh hiện tại
const DV = 'https://ibasemaps-api.arcgis.com/arcgis/rest/services/World_Imagery/MapServer', TT = 'https://services.arcgisonline.com/arcgis/rest/services/World_Imagery/MapServer';
function taoEsri(ma, bd, xong) {
  const lay = khoAnh(DV + '/tile/', 320, xong), hoi = new Map(), S = { ds: [], nguon: 'Esri, Vantor, Earthstar Geographics, and the GIS User Community' }; let luot = 0;
  fetch(`${DV}?f=json&token=${ma}`).then(r => r.json()).then(j => { if (j.copyrightText) S.nguon = j.copyrightText.replace(/^Source:\s*/, ''); }).catch(() => { });
  const ngay = (lo, la, z) => { const k = `${z > 14 ? 1 : 0} ${lo.toFixed(3)} ${la.toFixed(3)}`; if (!hoi.has(k)) { const d = .002, u = `${TT}/identify?f=json&geometry=${lo.toFixed(5)},${la.toFixed(5)}&geometryType=esriGeometryPoint&sr=4326&layers=all&tolerance=0&mapExtent=${[lo - d, la - d, lo + d, la + d].map(v => v.toFixed(5))}&imageDisplay=800,800,96&returnGeometry=false`; hoi.set(k, fetch(u).then(r => r.json()).then(j => { const q = (j.results || []).map(v => v.attributes), a = q.find(v => +v.MinMapLevel <= z && z <= +v.MaxMapLevel) || q[0]; return a?.['DATE (YYYYMMDD)'] || ''; }).catch(() => { hoi.delete(k); return ''; })); } return hoi.get(k); };
  const capNhat = async () => { const n = ++luot, z = bd.getZoom(); if (z < 13) { S.ds = []; return xong(1); } const b = bd.getBounds(), o = (x, y) => [b.getWest() + (b.getEast() - b.getWest()) * x, b.getSouth() + (b.getNorth() - b.getSouth()) * y]; const d = await Promise.all([[.5, .5], [.36, .3], [.64, .3], [.36, .7], [.64, .7]].map(p => ngay(...o(...p), Math.min(18, Math.round(z))))); if (n !== luot) return; S.ds = d.every(Boolean) ? [...new Set(d)].sort() : []; xong(1); };
  let hen = 0; bd.on('moveend', () => { clearTimeout(hen); hen = setTimeout(capNhat, 220); });
  // ảnh nào thì về đúng bên đó: sau mốc phải chụp từ 2025 (cũ hơn thì chưa thấy chỗ mới mất cây), trước mốc phải chụp trong 2019 đến 2020
  S.hop = y => S.ds.length > 0 && bd.getZoom() >= 13 && S.ds.every(d => y > 2020 ? d >= '20250101' : d >= '20190101' && d < '20210101');
  // vẽ mức thô trước rồi mức nét đè lên, để lúc đang tải hay nơi thiếu mức nét không bị thủng
  S.ve = (g, k) => {
    const zn = kep(Math.round(bd.getZoom() + (k.m > 1.5 ? .5 : 0)), 12, 18);
    for (const z of [Math.max(12, zn - 3), zn]) {
      const n = 2 ** z, x0 = Math.floor((k.o[0] + 180) / 360 * n), x1 = Math.floor((k.o[2] + 180) / 360 * n), Y = la => { const q = Math.sin(la * PI / 180); return (.5 - Math.log((1 + q) / (1 - q)) / (4 * PI)) * n; }, vi = y => Math.atan(Math.sinh(PI * (1 - 2 * y / n))) * 180 / PI;
      for (let y = Math.floor(Y(k.o[3])); y <= Y(k.o[1]); y++) for (let x = x0; x <= x1; x++) { const i = lay(`${z}/${y}/${x}?token=${ma}`); if (!i) continue; const a = Math.round(k.x(x / n * 360 - 180)), b = Math.round(k.x((x + 1) / n * 360 - 180)), c = Math.round(k.y(vi(y))), d = Math.round(k.y(vi(y + 1))); g.drawImage(i, a, c, b - a, d - c); }
    }
  };
  return S;
}

export function taoBanDo(el, V, X, F, XA, { goc = 'data/', ma = '', khiDoi = () => { } } = {}) {
  const bd = L.map(el, { zoomControl: false, attributionControl: false, zoomSnap: .1, zoomDelta: 1, wheelPxPerZoomLevel: 90, minZoom: 5, maxZoom: 18.5, maxBounds: [[V.ve.rong[1] - 3, V.ve.rong[0] - 5], [V.ve.rong[3] + 3, V.ve.rong[2] + 5]], maxBoundsViscosity: .6, renderer: L.svg({ padding: .3 }) });
  for (const [n, z] of [['nen', 200], ['phu', 260], ['mo', 300], ['ranh', 320], ['khu', 340], ['nhan', 390]]) bd.createPane(n).style.zIndex = z; for (const n of ['nen', 'phu', 'mo', 'ranh', 'khu', 'nhan']) bd.getPane(n).style.pointerEvents = 'none';
  // nam: năm đang xem; xa: xã đang chọn trong danh sách; so: đang chia đôi 2020 và hiện tại, tach là chỗ chia theo bề ngang; mau: có tô lớp rừng; cap: đang ở Tây Nguyên, Gia Lai, vườn hay khu đất
  const T = { nam: 2020, so: false, tach: .5, mau: true, cap: 'tay-nguyen', xa: null }, SUONG = '228,236,227', q = V.m10, K = q.k, co = new Set(q.co), VE = V.ve;

  // ----- ảnh vệ tinh -----
  const lay = khoAnh(goc, 24, () => nen.lai()), manh10 = khoManh(goc, co, 26, () => nen.lai()), es = ma ? taoEsri(ma, bd, n => { nen.lai(); n && khiDoi(); }) : null, hop = (r, c, n = 1) => [q.c + c * K * q.a, q.f + (r + n) * K * q.e, q.c + (c + n) * K * q.a, q.f + r * K * q.e], cat = ([a, b, c, d], k) => c > k.o[0] && a < k.o[2] && d > k.o[1] && b < k.o[3];
  const co4 = new Set(q.co.map(s => s.split('-').map(v => v >> 2).join('-')));
  // ảnh nền của một năm: đến 2020 là ảnh quanh mốc, sau đó là ảnh đầu 2026; riêng trong vườn có ảnh từng năm
  const anhVuon = y => y === 2020 ? F.anh.find(a => a.y === 2020) : F.anh.filter(a => a.y <= y).pop(), nenCua = y => ({ y, t: y > 2020 ? 26 : 20, f: T.cap === 'vuon' ? anhVuon(y).f : y > 2020 ? F.f : null });
  let rongMo = null; const layRong = () => { // ảnh vùng rộng mờ dần ở mép, tan vào nền trang
    if (rongMo) return rongMo; const i = lay('rong.webp'); if (!i) return null; const c = document.createElement('canvas'), w = c.width = i.naturalWidth, h = c.height = i.naturalHeight, g = c.getContext('2d'); g.drawImage(i, 0, 0); g.globalCompositeOperation = 'destination-in';
    for (const [x, y, n] of [[w, 0, .22], [0, h, .16]]) { const m = g.createLinearGradient(0, 0, x, y); m.addColorStop(0, 'rgba(0,0,0,0)'); m.addColorStop(n, '#000'); m.addColorStop(1 - n, '#000'); m.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = m; g.fillRect(0, 0, w, h); } return rongMo = c; };
  const coEsri = y => !!es && es.hop(y) && (T.cap !== 'vuon' || y === 2020); const veAnh = (g, k, { y, t, f }) => {
    let i = layRong(); if (i) dan(g, k, i, VE.rong); if (k.met < 700 && (i = lay(`v${t}.webp`))) dan(g, k, i, VE.tong);
    if (k.met < 95) for (const s of co4) { const [r, c] = s.split('-').map(Number), h = hop(r * 4, c * 4, 4); if (cat(h, k) && (i = lay(`v${t}-t-${s}.webp`))) dan(g, k, i, h); }
    if (k.met < 25) for (const s of co) { const [r, c] = s.split('-').map(Number), h = hop(r, c); if (cat(h, k) && (i = manh10(t, r, c))) dan(g, k, i, h); }
    const e = coEsri(y); if (e && T.cap !== 'vuon') es.ve(g, k); if (f && k.met < 25 && cat(F.b, k) && (i = lay(f))) dan(g, k, i, F.b); if (e && T.cap === 'vuon') es.ve(g, k);
  };
  // chia màn hình theo ảnh đang xem: cả khung một mốc, hoặc trái 2020 phải 2026
  const phan = (o, k) => { if (!T.so) return [[0, k.w, T.nam]]; const x = kep(Math.round((bd.containerPointToLayerPoint([bd.getSize().x * T.tach, 0]).x - o._bounds.min.x) * k.m), 0, k.w); return [[0, x, 2020], [x, k.w, 2026]].filter(p => p[1] > p[0]); };
  const trong = (g, k, [a, b], ve) => { g.save(); g.beginPath(); g.rect(a, 0, b - a, k.h); g.clip(); ve(); g.restore(); };
  const nen = new Khung((g, k) => { g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; 
    for (const p of phan(nen, k)) trong(g, k, p, () => { const n = nenCua(p[2]); if (!doiAnh || T.so) return veAnh(g, k, n); const a = kep((performance.now() - doiAnh.luc) / 420, 0, 1); veAnh(g, k, doiAnh.cu); g.globalAlpha = a; veAnh(g, k, n); g.globalAlpha = 1; if (a >= 1) doiAnh = null; requestAnimationFrame(() => nen.lai()); });
  }, { pane: 'nen' }).addTo(bd); let doiAnh = null;

  // ----- rừng và mất cây theo năm đang xem -----
  // xanh: còn cây ở năm đó; cam: mất cây đúng năm đó; đỏ: rừng năm 2020 đã mất tính tới năm đó
  const O = V.phu, ON = V.nam, khoTo = new Map(), mau = { rung: [74, 190, 104], mat: [255, 48, 32], cam: [255, 168, 44], khac: [190, 214, 96] }; let toXa = null, xaNam = null; const namTo = () => T.so ? 2025 : T.nam, hopLuoi = o => [o.c, o.f + o.h * o.e, o.c + o.w * o.a, o.f];
  const vai = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }, mo32 = ([r, g, b], a) => (a << 24 | b << 16 | g << 8 | r) >>> 0, docAnh = (n, o) => { const i = new Image(); i.src = goc + n; return i.decode().then(() => { const g = vai(o.w, o.h).getContext('2d', { willReadFrequently: true }); g.drawImage(i, 0, 0); return g.getImageData(0, 0, o.w, o.h).data; }); };
  docAnh('phu.webp', O).then(d => { toXa = {}; for (const [t, e, h] of [['rung', 1, .56], ['mat', 0, 2.6]]) { const z = vai(O.w, O.h), u = z.getContext('2d'), m = u.createImageData(O.w, O.h), D = new Uint32Array(m.data.buffer), L = Uint32Array.from({ length: 256 }, (_, v) => v ? mo32(mau[t], Math.min(235, v * h)) : 0); for (let p = 0; p < D.length; p++) D[p] = L[d[p * 4 + e]]; u.putImageData(m, 0, 0); toXa[t] = z; } phu.lai(); });
  docAnh('nam.webp', ON).then(d => { const N = ON.w * ON.h, y = new Uint8Array(N), f = new Uint8Array(N), s = new Uint8Array(N); for (let p = 0; p < N; p++) { y[p] = (d[p * 4] + 5) / 10; f[p] = (d[p * 4 + 1] + 8) / 17; s[p] = (d[p * 4 + 2] + 2) / 5; } xaNam = { y, f, s, z: vai(ON.w, ON.h), n: 0 }; phu.lai(); });
  const veNam = n => { // tô lại lớp tổng quan khi đổi năm
    if (!xaNam) return null; if (xaNam.n === n) return xaNam.z; const { y, f, s, z } = xaNam, g = z.getContext('2d'), m = g.createImageData(ON.w, ON.h), D = new Uint32Array(m.data.buffer), v = n - 2000, A = (c, h) => Uint32Array.from({ length: 16 }, (_, i) => i ? mo32(c, Math.min(235, i * h)) : 0), cam = A(mau.cam, 34), xanh = A(mau.rung, 9), dO = A(mau.mat, 84);
    for (let p = 0; p < D.length; p++) { const q = s[p]; if (q && v < 25 && (q >> 3) + 20 <= v) D[p] = dO[q & 7]; else if (y[p] === v) D[p] = cam[f[p]]; else if (v < 20 && y[p] > v && y[p] <= 20) D[p] = xanh[f[p]]; } g.putImageData(m, 0, 0); xaNam.n = n; return z;
  };
  // tô một mảnh 10 m, chỉ khi bản đồ đã đứng yên, mỗi lượt một mảnh, để lúc bay hay kéo không bị khựng
  let dangDi = false, dangTo = false; const doi = new Set(); bd.on('movestart', () => { dangDi = true; }).on('moveend', () => { dangDi = false; phu.lai(); });
  const to = s => { const v = khoTo.get(s); if (v) { khoTo.delete(s); khoTo.set(s, v); } if ((!v || v.n !== namTo()) && !dangDi) { doi.add(s); chayTo(); } return v || null; };
  async function chayTo() {
    if (dangTo) return; dangTo = true;
    while (doi.size && !dangDi) { const s = doi.values().next().value; doi.delete(s); let v = khoTo.get(s); if (!v) { const h = hop(...s.split('-').map(Number)), e = 1e-6; try { await X.tai([h[0] + e, h[1] + e, h[2] - e, h[3] - e]); } catch { break; } } await new Promise(ok => setTimeout(ok)); if (dangDi) break; if (!v) { v = docMot(s); khoTo.set(s, v); while (khoTo.size > 10) khoTo.delete(khoTo.keys().next().value); } if (v.n !== namTo()) toMot(v, namTo()); phu.lai(); }
    doi.clear(); dangTo = false;
  }
  // đọc một mảnh: r là rừng năm 2020, y là năm mất cây
  function docMot(s) {
    const [r, c] = s.split('-').map(Number), R = new Uint8Array(K * K), Y = new Uint8Array(K * K), m10 = X.manh(10, r, c), p3 = V.m30, k3 = p3.k, J = new Int32Array(K); for (let j = 0; j < K; j++) J[j] = Math.floor((q.c + (c * K + j + .5) * q.a - p3.c) / p3.a);
    for (let i = 0, p = 0; i < K; i++) {
      const I = Math.floor((q.f + (r * K + i + .5) * q.e - p3.f) / p3.e), B = Math.floor(I / k3), i3 = (I - B * k3) * k3; let C = -1, d = null;
      for (let j = 0; j < K; j++, p++) { const cc = J[j] / k3 | 0; if (cc !== C) { C = cc; d = X.manh(30, B, C); } if (!d) continue; const o = (i3 + J[j] - C * k3) * 3, t = d[o + 1]; if (!d[o + 2]) continue; Y[p] = d[o]; if (m10 && m10[p] & 1 || t === 1 || t === 2) R[p] = 1; }
    }
    return { R, Y, a: new Uint8Array(K * K), rung: vai(K, K), mat: vai(K, K), n: 0 };
  }
  // a: 1 còn cây, 2 rừng đã mất sau mốc, 3 mất cây trong năm đang xem
  function toMot(v, n) {
    const { R, Y, a } = v, t = n - 2000, X1 = mo32(mau.rung, 84), X2 = mo32(mau.mat, 170), X3 = mo32(mau.cam, 190), g1 = v.rung.getContext('2d'), g2 = v.mat.getContext('2d'), m1 = g1.createImageData(K, K), m2 = g2.createImageData(K, K), A = new Uint32Array(m1.data.buffer), B = new Uint32Array(m2.data.buffer);
    for (let p = 0; p < a.length; p++) { const y = Y[p], z = R[p] ? y > 20 && y <= t ? 2 : 1 : y && y === t ? 3 : y > t && y <= 20 ? 1 : 0; a[p] = z; if (z === 1) A[p] = X1; else if (z) B[p] = z === 2 ? X2 : X3; }
    g1.putImageData(m1, 0, 0); g2.putImageData(m2, 0, 0); v.n = n;
  }
  const vien = (g, k, s, v) => { // đường viền quanh từng vùng, nét mảnh theo điểm màn hình
    const [r, c] = s.split('-').map(Number), h = hop(r, c), j0 = kep(Math.floor((k.o[0] - h[0]) / q.a), 0, K), j1 = kep(Math.ceil((k.o[2] - h[0]) / q.a), 0, K), i0 = kep(Math.floor((k.o[3] - h[3]) / q.e), 0, K), i1 = kep(Math.ceil((k.o[1] - h[3]) / q.e), 0, K), px = j => k.x(h[0] + j * q.a), py = i => k.y(h[3] + i * q.e), a = v.a;
    for (const [z, m, w] of [[1, 'rgba(190,255,205,.85)', 1.1], [3, 'rgba(255,190,90,1)', 1.5], [2, 'rgba(255,96,78,1)', 1.7]]) { const P = new Path2D(); for (let i = i0; i < i1; i++) { const y = py(i), y1 = py(i + 1); for (let j = j0; j < j1; j++) { const p = i * K + j; if (a[p] !== z) continue; if (j && a[p - 1] !== z) { const x = px(j); P.moveTo(x, y); P.lineTo(x, y1); } if (j < K - 1 && a[p + 1] !== z) { const x = px(j + 1); P.moveTo(x, y); P.lineTo(x, y1); } if (i && a[p - K] !== z) { P.moveTo(px(j), y); P.lineTo(px(j + 1), y); } if (i < K - 1 && a[p + K] !== z) { P.moveTo(px(j), y1); P.lineTo(px(j + 1), y1); } } } g.strokeStyle = m; g.lineWidth = w * k.m; g.lineCap = 'square'; g.stroke(P); }
  };
  // rừng trong vườn từng năm từ 1990 (TMF), ô 10 m; số lẻ .5 là cây khác, không phải rừng
  const cv = { w: Math.ceil(F.w / 10), h: Math.ceil(F.h / 10) }; { const { w, h } = cv, a = cv.a = new Float32Array(w * h); for (const [x, y, k] of F.cham) a[kep((F.h - y) / 10 | 0, 0, h - 1) * w + kep(x / 10 | 0, 0, w - 1)] = k; const b = a.slice(); for (let i = 1; i < h - 1; i++) for (let j = 1; j < w - 1; j++) { const p = i * w + j; if (b[p]) continue; const n = [p - 1, p + 1, p - w, p + w, p - w - 1, p - w + 1, p + w - 1, p + w + 1].map(o => b[o]).filter(Boolean).sort(); if (n.length > 4) a[p] = n[n.length >> 1]; } cv.z = vai(w, h); }
  const veCham = y => { if (cv.n === y) return cv.z; const g = cv.z.getContext('2d'), m = g.createImageData(cv.w, cv.h), D = new Uint32Array(m.data.buffer); cv.a.forEach((k, p) => { if (!k) return; const n = Math.floor(k); D[p] = n > y ? mo32(k % 1 ? mau.khac : mau.rung, 120) : n === y ? mo32(mau.cam, 190) : 0; }); g.putImageData(m, 0, 0); cv.n = y; return cv.z; };
  const phu = new Khung((g, k) => {
    if (!T.mau) return; if (T.cap === 'vuon' && k.met * k.m < 14) { g.imageSmoothingEnabled = false; for (const p of phan(phu, k)) trong(g, k, p, () => dan(g, k, veCham(Math.min(p[2], 2025)), F.b)); return; }
    let ds = k.met * k.m < 30 ? q.co.filter(s => cat(hop(...s.split('-').map(Number)), k)) : []; const gan = ds.length > 0 && ds.length <= 8; if (!gan) ds = []; /* màn hình rất rộng thì giữ lớp tổng quan lâu hơn cho nhẹ */ const v = ds.map(s => [s, to(s)]), thieu = !gan || v.some(z => !z[1]), n = namTo();
    if (thieu && toXa) { g.imageSmoothingEnabled = true; const a = gan ? .6 : 1; for (const p of phan(phu, k)) trong(g, k, p, () => { g.globalAlpha = a; dan(g, k, toXa.rung, hopLuoi(O)); if (T.so) { if (p[2] > 2020) dan(g, k, toXa.mat, hopLuoi(O)); } else { const z = veNam(n); if (z) dan(g, k, z, hopLuoi(ON)); if (n >= 2025) dan(g, k, toXa.mat, hopLuoi(O)); } g.globalAlpha = 1; }); if (!gan) return; }
    for (const [s, z] of v) { if (!z) continue; const h = hop(...s.split('-').map(Number)); g.imageSmoothingEnabled = k.met > 9; if (thieu) { const x = Math.round(k.x(h[0])), y = Math.round(k.y(h[3])); g.clearRect(x, y, Math.round(k.x(h[2])) - x, Math.round(k.y(h[1])) - y); } /* phóng gần và đang so sánh: ảnh 2020 chỉ viền phần mất, để thấy cây còn đứng */ const mo = kep((k.met * k.m - 2) / 10, 0, 1); for (const p of phan(phu, k)) trong(g, k, p, () => { for (const [l, a] of [['rung', .34], ['mat', T.so ? p[2] === 2020 ? 0 : .34 : .56]]) { g.globalAlpha = a + (1 - a) * mo; dan(g, k, z[l], h); } }); if (k.met * k.m < 7) vien(g, k, s, z); }
  }, { pane: 'phu' }).addTo(bd);

  // ----- ranh tỉnh, tên nơi -----
  const dao = r => r.map(([x, y]) => [y, x]), duongV = (k, ds, khung) => { const P = new Path2D(); for (const r of ds) { r.forEach(([x, y], i) => P[i ? 'lineTo' : 'moveTo'](k.x(x), k.y(y))); P.closePath(); } if (khung) P.rect(-9, -9, k.w + 18, k.h + 18); return P; };
  // màn sương sáng cùng màu nền trang: phủ ngoài 4 tỉnh, ngoài Gia Lai khi xem Gia Lai, và quanh ảnh vườn khi xem vườn
  let tam = 0, tamV = 0, lucTam = 0; const mepV = vai(256, 256); { const g = mepV.getContext('2d'), m = g.createImageData(256, 256), t = (v, w) => { v = kep(v / w, 0, 1); return v * v * (3 - 2 * v); }; for (let i = 0, p = 0; i < 256; i++) for (let j = 0; j < 256; j++, p += 4) { const u = (j + .5) / 256, v = (i + .5) / 256; m.data.set([228, 236, 227, 255 * (1 - t(u, .15) * t(1 - u, .15) * t(v, .17) * t(1 - v, .17))], p); } g.putImageData(m, 0, 0); }
  const mo = new Khung((g, k) => {
    const lu = performance.now(), dt = Math.min(60, lu - lucTam), di = (v, d) => Math.abs(d - v) < .02 ? d : v + (d - v) * Math.min(1, dt / 160); lucTam = lu; const dT = T.cap === 'gia-lai' ? 1 : 0, dV = T.cap === 'vuon' ? kep((bd.getZoom() - 12.5) / 1.6, 0, 1) : 0; tam = di(tam, dT); tamV = di(tamV, dV); if (tam !== dT || tamV !== dV) requestAnimationFrame(() => mo.lai());
    if (tamV < 1) { g.fillStyle = `rgba(${SUONG},.8)`; g.fill(duongV(k, V.vung, true), 'evenodd'); if (tam) { g.save(); g.clip(duongV(k, V.vung)); g.fillStyle = `rgba(${SUONG},${.66 * tam})`; g.fill(duongV(k, V.ranh['Gia Lai'], true), 'evenodd'); g.restore(); } }
    if (tamV) { const [a, b, c, d] = F.b, x = Math.round(k.x(a)), X1 = Math.round(k.x(c)), y = Math.round(k.y(d)), Y1 = Math.round(k.y(b)), P = new Path2D(); P.rect(-9, -9, k.w + 18, k.h + 18); P.rect(x, y, X1 - x, Y1 - y); g.globalAlpha = tamV; g.fillStyle = `rgb(${SUONG})`; g.fill(P, 'evenodd'); g.drawImage(mepV, x, y, X1 - x, Y1 - y); g.globalAlpha = 1; }
  }, { pane: 'mo' }).addTo(bd);
  // ranh và tên xã, chỉ hiện khi đủ gần; tên nào đè lên tên đã vẽ thì bỏ
  const tenXa = XA.xa.map(q => q.n.replace(/^(Xã|Phường|Đặc khu) /, '')), veXa = (g, k) => {
    const z = bd.getZoom(); if (z < 10) return; const ds = []; X.HX.forEach((h, i) => { if (cat(h.b, k) && (T.cap !== 'gia-lai' || !XA.xa[i].t)) ds.push(i); }); const P = new Path2D(); for (const i of ds) for (const v of X.HX[i].r) for (let j = 0; j < v.length; j += 2) P[j ? 'lineTo' : 'moveTo'](k.x(v[j]), k.y(v[j + 1]));
    g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = .9 * k.m; g.stroke(P);
    if (T.xa != null) { const Q = new Path2D(); for (const v of X.HX[T.xa].r) for (let j = 0; j < v.length; j += 2) Q[j ? 'lineTo' : 'moveTo'](k.x(v[j]), k.y(v[j + 1])); g.strokeStyle = '#fff'; g.lineWidth = 2.4 * k.m; g.stroke(Q); } if (z > 13.6) return; g.font = `500 ${13.5 * k.m}px Archivo, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; const o = [];
    for (const i of ds) { const [lo, la] = XA.xa[i].p, x = k.x(lo), y = k.y(la), w = g.measureText(tenXa[i]).width / 2 + 5 * k.m, h = 10 * k.m; if (o.some(q => Math.abs(q[0] - x) < q[2] + w && Math.abs(q[1] - y) < 2 * h)) continue; o.push([x, y, w]); g.strokeStyle = 'rgba(20,16,10,.6)'; g.lineWidth = 3.2 * k.m; g.strokeText(tenXa[i], x, y); g.fillStyle = '#fff'; g.fillText(tenXa[i], x, y); }
  };
  // ranh tỉnh vẽ trên canvas để nét luôn mảnh, kể cả lúc đang bay
  const rt = Object.values(V.ranh).flat(), ranh = new Khung((g, k) => { if (T.cap === 'vuon') return; g.lineJoin = 'round'; veXa(g, k); const net = (ds, l) => { const P = duongV(k, ds); for (const [m, w] of l) { g.strokeStyle = m; g.lineWidth = w * k.m; g.stroke(P); } }; net(rt, [['rgba(12,26,18,.35)', 2.6], ['rgba(255,255,255,.85)', 1.2]]); if (T.cap === 'gia-lai') net(V.ranh['Gia Lai'], [['rgba(12,26,18,.4)', 5], ['#fff', 2.6]]); }, { pane: 'ranh' }).addTo(bd);
  // khu đất: vong là các vòng [kinh độ, vĩ độ]; toi là độ sương phủ phần ngoài khu
  let khu = null; const lopKhu = new Khung((g, k) => {
    if (!khu) return; g.lineJoin = 'round'; if (khu.toi) { g.fillStyle = `rgba(${SUONG},${khu.toi})`; g.fill(duongV(k, khu.ds.filter(d => !d.mo).flatMap(d => d.vong), true), 'evenodd'); }
    for (const d of khu.ds) { const P = duongV(k, d.vong); for (const [m, w] of [['#0C1A12', d.mo ? 3 : 6], [d.mau, d.mo ? 1.5 : 3]]) { g.globalAlpha = d.mo ? .6 : 1; g.strokeStyle = m; g.lineWidth = w * k.m; g.stroke(P); } } g.globalAlpha = 1;
  }, { pane: 'khu' }).addTo(bd), datKhu = k => { khu = k; lopKhu.lai(); };
  // nhãn: đặt một phần tử vào một toạ độ, lệch theo tỷ lệ bề rộng, bề cao của nó
  const nhan = (e, lo, la, nx = -.5, ny = -.5) => { e.style.transform = `translate(${nx * 100}%,${ny * 100}%)`; L.DomEvent.disableClickPropagation(e); return L.marker([la, lo], { pane: 'nhan', interactive: false, keyboard: false, icon: L.divIcon({ className: 'cho-ten', html: e, iconSize: [0, 0] }) }); };

  // khung nhìn chỉ tính phần đất liền, vòng đầu tiên là vòng lớn nhất; đảo vẫn được vẽ
  const vung = L.latLngBounds(V.vung[0].map(([x, y]) => [y, x]));
  // đổi năm: ảnh nền chuyển dần khi sang ảnh khác
  const datNam = y => { const a = nenCua(T.nam), b = nenCua(y), khac = a.t !== b.t || a.f !== b.f; T.nam = y; if (khac) { if (b.f) lay(b.f); doiAnh = { cu: a, luc: performance.now() }; } nen.lai(); phu.lai(); };
  const datCap = c => { T.cap = c; doiAnh = null; for (const l of [nen, phu, mo, ranh]) l.lai(); };
  return { bd, L, T, nhan, dao, datKhu, datNam, datCap, lai() { nen.lai(); phu.lai(); }, vung, anhVuon, doc: lay, esri: y => coEsri(y) ? es.ds : null, nguonEsri: () => es?.nguon, tinh: n => L.latLngBounds(V.ranh[n][0].map(([x, y]) => [y, x])) };
}
