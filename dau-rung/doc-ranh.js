// Đọc ranh đất từ các định dạng quen dùng, đưa về kinh độ, vĩ độ WGS84. Chạy hẳn trong trình duyệt, không gửi file đi đâu.
// docFile(files) và docChu(chuỗi) trả về { khu: [{ ten, da: [[vòng ngoài, lỗ…], …] | null, diem: [x, y] | null }], he, ghi: [] }, toạ độ còn nguyên hệ của file.
// he = null khi file không nói hệ toạ độ; đoanHe() đưa ra các khả năng, veWGS() đổi về [kinh độ, vĩ độ].
const loi = s => { const e = new Error(s); e.dan = true; return e; };
const RAD = Math.PI / 180, A = 6378137, F = 1 / 298.257223563, E2 = F * (2 - F), EP = E2 / (1 - E2);

// ---------- hệ toạ độ ----------
// 7 tham số VN-2000 sang WGS84 (Bộ Tài nguyên và Môi trường, EPSG:6960 nghịch)
const D7 = [-191.90441429, -39.30318279, -111.45032835, -0.00928836, 0.01975479, -0.00427372, 0.252906278];
export const HE = {
  wgs: { k: 'wgs', t: 'Kinh độ, vĩ độ WGS84', geo: 1 }, vn: { k: 'vn', t: 'Kinh độ, vĩ độ VN-2000', geo: 1, vn: 1 }, merc: { k: 'merc', t: 'Web Mercator', merc: 1 },
};
const doPhut = d => { const m = Math.round((d - Math.floor(d)) * 60); return `${Math.floor(d)}°${String(m).padStart(2, '0')}′`; };
export const phep = (cm, vn = 1, s = .9999, fe = 5e5, fn = 0) => ({ k: `${vn ? 'v' : 'w'}${cm}-${s}-${fe}`, t: s === .9999 ? `VN-2000, kinh tuyến trục ${doPhut(cm)}` : `UTM ${Math.round((cm + 183) / 6)}N, ${vn ? 'VN-2000' : 'WGS84'}`, cm, s, fe, fn, vn });
const EPSG = { 4326: HE.wgs, 4979: HE.wgs, 4756: HE.vn, 3857: HE.merc, 900913: HE.merc, 3405: phep(105, 1, .9996), 3406: phep(111, 1, .9996), 32648: phep(105, 0, .9996), 32649: phep(111, 0, .9996), 5896: phep(102), 5897: phep(105), 5898: phep(108), 5899: phep(107.75) };
[103, 104, 104.5, 104.75, 105.5, 105.75, 106, 106.25, 106.5, 107, 107.25, 107.5, 108.25, 108.5].forEach((c, i) => EPSG[9205 + i] = phep(c));
const tuEPSG = s => { const m = /CRS84/i.test(s) ? [0, 4326] : /(?:EPSG|epsg)\D{0,12}(\d{4,6})/.exec(s); return m && EPSG[m[1]] || null; };

function datum([lo, la]) { // kinh vĩ VN-2000 sang WGS84
  const f = la * RAD, l = lo * RAD, sf = Math.sin(f), cf = Math.cos(f), N = A / Math.sqrt(1 - E2 * sf * sf), x = N * cf * Math.cos(l), y = N * cf * Math.sin(l), z = N * (1 - E2) * sf;
  const [dx, dy, dz, a, b, c, d] = D7, s = RAD / 3600, m = 1 + d * 1e-6, X = m * (x - c * s * y + b * s * z) + dx, Y = m * (c * s * x + y - a * s * z) + dy, Z = m * (-b * s * x + a * s * y + z) + dz;
  const p = Math.hypot(X, Y); let q = Math.atan2(Z, p * (1 - E2)); for (let i = 0; i < 5; i++) { const n = A / Math.sqrt(1 - E2 * Math.sin(q) ** 2); q = Math.atan2(Z + E2 * n * Math.sin(q), p); }
  return [Math.atan2(Y, X) / RAD, q / RAD];
}
function nghich([x, y], h) { // Mercator ngang nghịch
  const M = (y - h.fn) / h.s, e1 = (1 - Math.sqrt(1 - E2)) / (1 + Math.sqrt(1 - E2)), mu = M / (A * (1 - E2 / 4 - 3 * E2 ** 2 / 64 - 5 * E2 ** 3 / 256));
  const f = mu + (3 * e1 / 2 - 27 * e1 ** 3 / 32) * Math.sin(2 * mu) + (21 * e1 ** 2 / 16 - 55 * e1 ** 4 / 32) * Math.sin(4 * mu) + 151 * e1 ** 3 / 96 * Math.sin(6 * mu) + 1097 * e1 ** 4 / 512 * Math.sin(8 * mu);
  const s = Math.sin(f), c = Math.cos(f), t = Math.tan(f), C = EP * c * c, T = t * t, N = A / Math.sqrt(1 - E2 * s * s), R = A * (1 - E2) / (1 - E2 * s * s) ** 1.5, D = (x - h.fe) / (N * h.s);
  const la = f - N * t / R * (D * D / 2 - (5 + 3 * T + 10 * C - 4 * C * C - 9 * EP) * D ** 4 / 24 + (61 + 90 * T + 298 * C + 45 * T * T - 252 * EP - 3 * C * C) * D ** 6 / 720);
  const lo = (D - (1 + 2 * T + C) * D ** 3 / 6 + (5 - 2 * C + 28 * T - 3 * C * C + 8 * EP + 24 * T * T) * D ** 5 / 120) / c;
  return [h.cm + lo / RAD, la / RAD];
}
export function veWGS(p, h) {
  if (h.merc) return [p[0] / A / RAD, (2 * Math.atan(Math.exp(p[1] / A)) - Math.PI / 2) / RAD];
  const q = h.geo ? p : nghich(p, h); return h.vn ? datum(q) : q;
}
const diemCua = khu => khu.flatMap(k => k.diem ? [k.diem] : k.da.flat(2));
const doiCho = khu => khu.map(k => ({ ...k, diem: k.diem && [k.diem[1], k.diem[0]], da: k.da && k.da.map(d => d.map(v => v.map(([x, y]) => [y, x]))) }));
// Nhìn độ lớn con số để biết hệ toạ độ, tự đổi chỗ nếu cột X là hướng bắc như trên sổ. Trả về { khu, ung: [các hệ có thể, hợp lý nhất trước] }
export function doanHe(khu, he) {
  const P = diemCua(khu), g = (a, b) => { const v = P.map(p => p[a]).sort((x, y) => x - y); return v[Math.floor(v.length * b)]; }, x = g(0, .5), y = g(1, .5), trong = (v, a, b) => v >= a && v <= b, nho = P.every(p => Math.abs(p[0]) <= 180 && Math.abs(p[1]) <= 180);
  if (nho) {
    const dao = Math.abs(y) > 90 || trong(x, 7, 24) && trong(y, 101, 118); if (dao) khu = doiCho(khu);
    return { khu, ung: [he?.geo ? he : HE.wgs, he === HE.vn ? HE.wgs : HE.vn] };
  }
  if (he?.merc || trong(x, 1.1e7, 1.32e7) && trong(y, 8e5, 2.8e6)) return { khu, ung: [HE.merc] };
  if (trong(x, 8e5, 2.7e6) && trong(y, 1e5, 9e5) && !(he?.fe > 9e5)) { if (!(trong(x, 8e5, 9e5) && y > 8e5)) khu = doiCho(khu); }
  const [e, n] = [diemCua(khu)[0][0], diemCua(khu)[0][1]];
  if (he && !he.geo) return { khu, ung: [he] };
  if (!trong(n, 8e5, 2.7e6) || !trong(e, 9e4, 9.1e5)) throw loi('Toạ độ trong file không khớp hệ nào đang dùng ở Việt Nam. Hãy xuất lại theo VN-2000 hoặc WGS84.');
  if (e < 335e3) return { khu, ung: [phep(111, 0, .9996), phep(111, 1, .9996)] };
  if (e > 665e3) return { khu, ung: [phep(105, 0, .9996), phep(105, 1, .9996)] };
  return { khu, ung: [108.5, 108.25, 107.5, 107.75, 108].map(c => phep(c)) };
}
export function tuPrj(s) {
  const e = /AUTHORITY\["EPSG","(\d+)"\]\]\s*$/.exec(s.trim()) || /ID\["EPSG",(\d+)\]\]\s*$/.exec(s.trim()); if (e && EPSG[e[1]]) return EPSG[e[1]];
  const vn = /VN[-_ ]?2000|Viet_?nam_?2000|Vietnam 2000/i.test(s) ? 1 : 0; if (/^\s*GEOG/i.test(s)) return vn ? HE.vn : HE.wgs; if (/Mercator_Auxiliary|Pseudo-Mercator|Popular_Visualisation/i.test(s)) return HE.merc;
  const v = n => { const m = new RegExp(`"${n}"\\s*,\\s*(-?[\\d.eE+]+)`, 'i').exec(s); return m ? +m[1] : null; }, cm = v('Central_Meridian') ?? v('Longitude of natural origin'); if (cm == null) return null;
  return phep(cm, vn, v('Scale_Factor') ?? v('Scale factor at natural origin') ?? 1, v('False_Easting') ?? v('False easting') ?? 5e5, v('False_Northing') ?? v('False northing') ?? 0);
}

// ---------- dọn hình ----------
const gan = (a, b) => Math.abs(a[0] - b[0]) < 1e-9 && Math.abs(a[1] - b[1]) < 1e-9;
function vong(r) { const o = []; for (const p of r) { const q = [+p[0], +p[1]]; if (!isFinite(q[0]) || !isFinite(q[1])) continue; if (!o.length || !gan(o[o.length - 1], q)) o.push(q); } if (o.length > 2 && !gan(o[0], o[o.length - 1])) o.push([...o[0]]); return o.length >= 4 ? o : null; }
const vung = (ten, da) => { da = da.map(d => d.map(vong)).filter(d => d[0]).map(d => d.filter(Boolean)); return da.length ? { ten: (ten || '').toString().trim().slice(0, 60), da, diem: null } : null; };
const diem = (ten, p) => isFinite(p[0]) && isFinite(p[1]) ? { ten: (ten || '').toString().trim().slice(0, 60), da: null, diem: [+p[0], +p[1]] } : null;
const dienTichPhang = r => { let s = 0; for (let i = 0; i < r.length - 1; i++) s += r[i][0] * r[i + 1][1] - r[i + 1][0] * r[i][1]; return s / 2; };
const trongVong = (p, r) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > p[1]) !== (r[j][1] > p[1]) && p[0] < (r[j][0] - r[i][0]) * (p[1] - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c; };
const chot = (khu, he, ghi = []) => { khu = khu.filter(Boolean); if (!khu.length) throw loi('File mở được nhưng không thấy ranh giới hay toạ độ nào bên trong.'); if (khu.some(k => k.da) && khu.some(k => k.diem)) khu = khu.filter(k => k.da); return { khu, he, ghi: [...new Set(ghi)] }; };
const NOI = 'Đường chưa khép kín, đã nối điểm cuối về điểm đầu.', XAU = 'Đã nối các điểm theo đúng thứ tự trong file.';

// ---------- GeoJSON, Esri JSON ----------
const TEN = /^(ten|name|ten_?thua|so_?thua|so_?hieu|thua|lo|ma|label|title|productionplace|id)$/i, tenTu = o => { if (!o) return ''; const k = Object.keys(o); for (const r of [/^(ten|name|label|title|productionplace)$/i, TEN]) { const q = k.find(x => r.test(x) && o[x] !== '' && o[x] != null); if (q) return String(o[q]); } return ''; };
function tuJSON(t) {
  let j; try { j = JSON.parse(t); } catch { throw loi('File GeoJSON bị lỗi, trình duyệt không đọc được. Hãy xuất lại từ phần mềm bản đồ.'); }
  const K = [], ghi = [], hinh = (g, ten) => { if (!g) return; const c = g.coordinates; if (g.type === 'Polygon') K.push(vung(ten, [c])); else if (g.type === 'MultiPolygon') K.push(vung(ten, c)); else if (g.type === 'Point') K.push(diem(ten, c)); else if (g.type === 'MultiPoint') c.forEach(p => K.push(diem(ten, p))); else if (g.type === 'LineString') { ghi.push(NOI); K.push(vung(ten, [[c]])); } else if (g.type === 'MultiLineString') { ghi.push(NOI); c.forEach(l => K.push(vung(ten, [[l]]))); } else if (g.type === 'GeometryCollection') g.geometries.forEach(q => hinh(q, ten)); };
  let he = j.crs ? tuEPSG(JSON.stringify(j.crs)) : null;
  if (j.type === 'FeatureCollection') (j.features || []).forEach(f => hinh(f.geometry, tenTu(f.properties))); else if (j.type === 'Feature') hinh(j.geometry, tenTu(j.properties)); else if (j.type) hinh(j, '');
  else if (Array.isArray(j.features)) { const w = j.spatialReference?.latestWkid || j.spatialReference?.wkid; he = EPSG[w] || (w === 102100 ? HE.merc : null); j.features.forEach(f => { const g = f.geometry || {}, n = tenTu(f.attributes); if (g.rings) K.push(vung(n, xepLo(g.rings))); else if (isFinite(g.x)) K.push(diem(n, [g.x, g.y])); }); }
  else if (Array.isArray(j) && Array.isArray(j[0])) K.push(vung('', [Array.isArray(j[0][0]) ? j[0] : j]));
  return chot(K, he, ghi);
}
// vòng nào nằm trong vòng khác thì là lỗ
function xepLo(rs) { rs = rs.map(vong).filter(Boolean).sort((a, b) => Math.abs(dienTichPhang(b)) - Math.abs(dienTichPhang(a))); const o = []; for (const r of rs) { const c = o.find(d => trongVong(r[0], d[0]) && trongVong(r[1], d[0]) && Math.sign(dienTichPhang(r)) !== Math.sign(dienTichPhang(d[0]))); c ? c.push(r) : o.push([r]); } return o; }

// ---------- XML: KML, GPX, GML, LandXML và bảng toạ độ XML ----------
const con = (e, n) => [...e.children].filter(c => n.includes(c.localName)), chau = (e, n) => [...e.getElementsByTagName('*')].filter(c => c.localName === n), chuCua = (e, n) => { const c = con(e, [n])[0]; return c ? c.textContent.trim() : ''; };
const daySo = s => (s.match(/-?\d+(?:\.\d+)?(?:[eE][-+]?\d+)?/g) || []).map(Number), cap = (v, d = 2) => { const o = []; for (let i = 0; i + 1 < v.length; i += d) o.push([v[i], v[i + 1]]); return o; };
const kmlTD = s => s.trim().split(/\s+/).map(q => q.split(',').map(Number)).filter(q => q.length > 1 && isFinite(q[1]));
function tuXML(t) {
  const d = new DOMParser().parseFromString(t.replace(/^\uFEFF/, '').replace(/^\s+</, '<'), 'application/xml'); if (d.getElementsByTagName('parsererror').length && !d.documentElement?.children.length) throw loi('File XML bị lỗi cấu trúc, trình duyệt không đọc được.');
  const g = d.documentElement, K = [], ghi = [], goc = g.localName;
  if (goc === 'kml' || chau(g, 'Placemark').length) {
    for (const p of chau(g, 'Placemark')) {
      const ten = chuCua(p, 'name'), da = chau(p, 'Polygon').map(q => { const v = n => chau(q, n).flatMap(b => chau(b, 'coordinates').map(c => kmlTD(c.textContent))); return [v('outerBoundaryIs')[0] || [], ...v('innerBoundaryIs')]; });
      if (da.length) { K.push(vung(ten, da)); continue; }
      for (const l of [...chau(p, 'LineString'), ...chau(p, 'LinearRing')]) { const c = kmlTD(chau(l, 'coordinates')[0]?.textContent || ''), v = vung(ten, [[c]]); if (v) { K.push(v); if (!gan(c[0], c[c.length - 1])) ghi.push(NOI); } }
      for (const l of chau(p, 'Track')) { const v = vung(ten, [[chau(l, 'coord').map(c => daySo(c.textContent))]]); if (v) { K.push(v); ghi.push(NOI); } }
      for (const q of chau(p, 'Point')) { const c = kmlTD(chau(q, 'coordinates')[0]?.textContent || '')[0]; if (c) K.push(diem(ten, c)); }
    }
    if (!K.some(Boolean) && chau(g, 'NetworkLink').length) throw loi('File KML này chỉ chứa đường dẫn tới dữ liệu trên mạng. Hãy lưu lại từ Google Earth thành KMZ.');
    return chot(gopDiem(K, ghi), HE.wgs, ghi);
  }
  if (goc === 'gpx') {
    const td = e => [+e.getAttribute('lon'), +e.getAttribute('lat')];
    for (const r of [...chau(g, 'trk'), ...chau(g, 'rte')]) { const s = r.localName === 'trk' ? chau(r, 'trkseg').map(q => chau(q, 'trkpt').map(td)) : [chau(r, 'rtept').map(td)]; for (const c of s) { const v = vung(chuCua(r, 'name'), [[c]]); if (v) { K.push(v); ghi.push(NOI); } } }
    if (!K.length) chau(g, 'wpt').forEach(w => K.push(diem(chuCua(w, 'name'), td(w)))); return chot(gopDiem(K, ghi), HE.wgs, ghi);
  }
  if (goc === 'LandXML') {
    const ds = {}; chau(g, 'CgPoint').forEach(p => { if (p.getAttribute('name')) ds[p.getAttribute('name')] = daySo(p.textContent).slice(0, 2); }); const td = e => { const r = e?.getAttribute('pntRef'); return r && ds[r] || daySo(e?.textContent || '').slice(0, 2); };
    for (const p of [...chau(g, 'Parcel'), ...chau(g, 'PlanFeature')]) { const v = con(p, ['CoordGeom']).map(c => [[...c.children].flatMap(l => l.localName === 'IrregularLine' ? cap(daySo(chau(l, 'PntList2D')[0]?.textContent || '')) : [td(con(l, ['Start'])[0]), td(con(l, ['End'])[0])]).filter(q => q.length === 2)]); K.push(vung(p.getAttribute('name'), v)); }
    const c = chau(g, 'CoordinateSystem')[0]; return chot(K, c && (EPSG[c.getAttribute('epsgCode')] || tuEPSG(c.getAttribute('name') || '') || (c.getAttribute('ogcWktCode') && tuPrj(c.getAttribute('ogcWktCode')))) || null, ghi);
  }
  let he = null; const s = [...g.getElementsByTagName('*'), g].find(e => e.getAttribute('srsName')); if (s) he = tuEPSG(s.getAttribute('srsName'));
  const pts = e => { const l = chau(e, 'posList')[0]; if (l) return cap(daySo(l.textContent), +(l.getAttribute('srsDimension') || e.getAttribute('srsDimension') || 2)); const c = chau(e, 'coordinates')[0]; if (c) return kmlTD(c.textContent); return chau(e, 'pos').map(q => daySo(q.textContent).slice(0, 2)); };
  const P = [...chau(g, 'Polygon'), ...chau(g, 'PolygonPatch')]; for (const p of P) { const v = n => chau(p, n).map(pts), ng = [...v('exterior'), ...v('outerBoundaryIs')], tr = [...v('interior'), ...v('innerBoundaryIs')]; if (!ng.length) continue; let e = p, ten = ''; while ((e = e.parentElement) && !ten) { const o = {}; [...e.children].forEach(c => !c.children.length && (o[c.localName] = c.textContent.trim())); ten = tenTu(o); if (/member$/i.test(e.localName)) break; } K.push(vung(ten, [[ng[0], ...tr]])); }
  if (!K.length) { // XML tự đặt thẻ: tìm mọi nhóm thẻ anh em có cặp X, Y
    const X = /^(x|toa_?do_?x|td_?x|kinh_?do|lon|lng|longitude|east|easting)$/i, Y = /^(y|toa_?do_?y|td_?y|vi_?do|lat|latitude|north|northing)$/i, doc = (e, r) => { for (const a of e.attributes) if (r.test(a.name)) return so1(a.value); const c = [...e.children].find(q => r.test(q.localName)); return c ? so1(c.textContent) : NaN; };
    for (const e of [g, ...g.getElementsByTagName('*')]) { const r = [...e.children].map(c => [doc(c, X), doc(c, Y)]).filter(q => isFinite(q[0]) && isFinite(q[1])); if (r.length < 3) continue; let a = e, ten = ''; for (let i = 0; i < 3 && a && !ten; i++, a = a.parentElement) { const o = {}; [...a.attributes].forEach(q => o[q.name] = q.value); [...a.children].forEach(c => !c.children.length && (o[c.localName] = c.textContent.trim())); ten = tenTu(o); } K.push(vung(ten, [[r]])); ghi.push(XAU); }
  }
  return chot(K, he, ghi);
}
// Chỉ có điểm rời: từ 3 điểm trở lên thì hiểu là các góc của một khu
function gopDiem(K, ghi) { K = K.filter(Boolean); if (K.length < 3 || K.some(k => k.da)) return K; const P = K.map(k => k.diem), rong = Math.max(...[0, 1].map(i => Math.max(...P.map(p => p[i])) - Math.min(...P.map(p => p[i])))); if (rong > .05) return K; const v = vung('', [[P]]); if (!v) return K; ghi.push(XAU); return [v]; }

// ---------- chữ: CSV, TXT, dán tay, WKT ----------
const PHUT = /(\d{1,3})\s*[°ºo˚]\s*(\d{1,2})\s*['’′]\s*(?:(\d{1,2}(?:[.,]\d+)?)\s*(?:"|”|″|''|’’|′′))?\s*([NSEWBĐT])?/gi;
const so1 = s => { s = String(s).trim().replace(/\s|\u00a0/g, '').replace(/m$/i, ''); if (!/^[-+]?[\d.,]+$/.test(s)) return NaN; const c = (s.match(/,/g) || []).length, d = (s.match(/\./g) || []).length; if (c && d) s = s.lastIndexOf(',') > s.lastIndexOf('.') ? s.replace(/\./g, '').replace(',', '.') : s.replace(/,/g, ''); else if (c > 1) s = s.replace(/,/g, ''); else if (d > 1) s = s.replace(/\./g, ''); else if (c) s = s.replace(',', '.'); return +s; };
// cặp số có giống toạ độ không: 1 kinh vĩ, 2 toạ độ phẳng, 0 không phải
const loai = (a, b) => { const t = (v, x, y) => v >= x && v <= y; if (t(a, 4, 24) && t(b, 95, 120) || t(b, 4, 24) && t(a, 95, 120)) return 1; if (t(a, 8e5, 2.7e6) && t(b, 9e4, 9.1e5) || t(b, 8e5, 2.7e6) && t(a, 9e4, 9.1e5)) return 2; return 0; };
function oCua(dong) { // tách một dòng thành các ô chữ
  dong = dong.replace(PHUT, (_, d, p, g, h) => { const v = +d + p / 60 + (g ? +g.replace(',', '.') / 3600 : 0); return ` ${/[SW]/.test(h || '') ? '-' : ''}${v.toFixed(8)} `; });
  if (/[\t;|]/.test(dong)) return dong.split(/[\t;|]/).map(s => s.trim());
  if (/"/.test(dong)) return (dong.match(/("([^"]|"")*"|[^,]*)(,|$)/g) || []).map(s => s.replace(/,$/, '').replace(/^"|"$/g, '').trim());
  const c0 = dong.trim().split(/\s+/); if (c0.length > 1 && c0.some(s => /^\d{1,3}(\.\d{3})+(,\d+)?$/.test(s))) return c0;         // 1.498.725,12
  if (/,\s/.test(dong) || /\d\.\d+,[-\d]/.test(dong)) return dong.split(',').flatMap(s => /^[^\d]*$/.test(s) ? [s.trim()] : s.trim().split(/\s+(?=[-\d])/));   // phẩy ngăn cột
  const c = dong.trim().split(/\s+/); if (c.length > 1 && c.some(s => /^-?\d+,\d+$/.test(s))) return c;                      // phẩy là dấu thập phân
  return dong.includes(',') ? dong.split(',').map(s => s.trim()) : c;
}
export function docBang(H) { // H: mảng dòng, mỗi dòng là mảng ô
  const ghi = [], K = []; let cot = null, ten = '', gom = [], cu = null, sttCu = 0; const dong = () => { if (!gom.length) return; if (gom.length < 3) gom.forEach(p => K.push(diem(ten, p))); else { K.push(vung(ten, [[gom]])); } gom = []; sttCu = 0; };
  const T = s => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase().trim();
  for (const h of H) {
    const chu = h.map(T), so = h.map(so1), wkt = h.find(s => /^\s*(MULTI)?(POLYGON|POINT)\s*Z?\s*\(/i.test(s)); if (wkt) { dong(); const g = tuWKT(wkt); g && K.push(...g.map(k => ({ ...k, ten: (cot && cot.t >= 0 ? h[cot.t] : '') || k.ten }))); continue; }
    if (chu.some(s => /^(x|y|lat|lon|lng|long|vi do|kinh do|latitude|longitude|toa do x|toa do y|x \(m\)|y \(m\)|x\(m\)|y\(m\)|bac|dong|n|e|northing|easting)$/.test(s)) && !so.some(v => v > 1000)) { const tim = r => chu.findIndex(s => r.test(s)); cot = { x: tim(/^(x|lat|vi do|latitude|toa do x|bac|n|northing|x ?\(m\))$/), y: tim(/^(y|lon|lng|long|kinh do|longitude|toa do y|dong|e|easting|y ?\(m\))$/), t: tim(/^(ten|ten thua|thua|so thua|thua dat|ten khu|khu|lo|ten lo|ho|chu ho|name|plot|parcel|farm|ma|ma lo|id thua|wkt_name)$/), s: tim(/^(stt|tt|so hieu dinh|dinh|diem|so hieu diem|point|vertex|no|id)$/) }; if (cot.x < 0 || cot.y < 0) cot = { ...cot, x: -1 }; continue; }
    let p = null; if (cot && cot.x >= 0) { const a = so[cot.x], b = so[cot.y]; if (isFinite(a) && isFinite(b) && (a || b)) p = [a, b]; }
    if (!p) for (let i = 0; i < so.length - 1 && !p; i++) if (loai(so[i], so[i + 1])) p = [so[i], so[i + 1]];
    if (!p) { const q = (h.join(' ').match(/-?\d[\d.,]*/g) || []).map(s => so1(s.replace(/[.,]+$/, ''))); for (let i = 0; i < q.length - 1 && !p; i++) if (loai(q[i], q[i + 1])) p = [q[i], q[i + 1]]; }   // Lat: 13.55, Long: 107.97
    if (!p) { const co = h.join(' ').trim(); if (!co || /\p{L}/u.test(co)) { dong(); ten = /toa do|dinh|stt|canh|dien tich/.test(T(co)) ? '' : co.replace(/[:：]\s*$/, '').slice(0, 60); } continue; }
    const t = cot && cot.t >= 0 ? String(h[cot.t] ?? '').trim() : null; if (t && t !== cu) { dong(); ten = t; cu = t; }
    const stt = cot && cot.s >= 0 ? so[cot.s] : loai(so[1], so[2]) && Number.isInteger(so[0]) ? so[0] : NaN; if (stt === 1 && sttCu > 2 && !gom.some(q => gan(q, p))) dong(); if (isFinite(stt)) sttCu = stt;
    gom.push([p[1], p[0]]); if (gom.length > 3 && gan(gom[0], gom[gom.length - 1])) { dong(); }
  }
  dong(); if (K.some(k => k?.da)) ghi.push(XAU); return { K, ghi };
}
function tuWKT(t) {
  const he = tuEPSG((/SRID=(\d+)/i.exec(t) || [])[1] ? 'EPSG:' + /SRID=(\d+)/i.exec(t)[1] : ''), o = []; for (const m of t.matchAll(/(MULTIPOLYGON|POLYGON|POINT)\s*Z?M?\s*(\((?:[^()]|\((?:[^()]|\([^()]*\))*\))*\))/gi)) { const n = m[1].toUpperCase(), v = s => (s.match(/\(([^()]+)\)/g) || []).map(r => r.slice(1, -1).split(',').map(p => p.trim().split(/\s+/).map(Number).slice(0, 2))); if (n === 'POINT') o.push(diem('', v(m[2])[0][0])); else if (n === 'POLYGON') o.push(vung('', [v(m[2])])); else o.push(vung('', m[2].slice(1, -1).split(/\)\s*\)\s*,\s*\(\s*\(/).map(s => v('(' + s.replace(/^\s*\(*/, '(').replace(/\)*\s*$/, ')') + ')')))); }
  const r = o.filter(Boolean); if (r.length) r.he = he; return r.length ? r : null;
}
export function docChu(t) {
  t = t.replace(/^\uFEFF/, ''); const d = t.trim(); if (!d) throw loi('Chưa có toạ độ nào.');
  if (/^[{[]/.test(d) && /[}\]]$/.test(d)) return tuJSON(d); if (/^</.test(d)) return tuXML(d); if (/^\s*0\s*\r?\n\s*SECTION/.test(t) || /\n\s*0\s*\r?\n\s*SECTION\s*\r?\n/.test(t.slice(0, 4000))) return tuDXF(t);
  const g = /google\.[^/]+\/maps|maps\.app\.goo|earth\.google/.test(d) && /@(-?\d+\.\d+),(-?\d+\.\d+)/.exec(d); if (g) { const q = /!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/.exec(d) || g; return chot([diem('', [+q[2], +q[1]])], HE.wgs); }
  if (/^\s*(SRID=\d+;)?\s*(MULTI)?(POLYGON|POINT)\s*Z?\s*\(/i.test(d)) { const w = tuWKT(d); if (w) return chot([...w], w.he || null); }
  const { K, ghi } = docBang(d.split(/\r?\n/).map(oCua)); if (!K.filter(Boolean).length) throw loi('Chưa đọc được toạ độ. Mỗi dòng cần đủ hai số của một đỉnh, ví dụ 13.55321, 107.97842.'); return chot(K, null, ghi);
}

// ---------- DXF ----------
function tuDXF(t) {
  const l = t.split(/\r?\n/), G = []; for (let i = 0; i + 1 < l.length; i += 2) G.push([+l[i], l[i + 1].trim()]);
  const K = [], ghi = [], L = [], chuDXF = []; let i = G.findIndex(([c, v], k) => c === 2 && v === 'ENTITIES' && G[k - 1]?.[1] === 'SECTION'); if (i < 0) i = 0; let khoi = false;
  while (i < G.length) {
    const [c, v] = G[i]; if (c === 0 && v === 'ENDSEC' && L.length + K.length) break; if (c !== 0) { i++; continue; } let j = i + 1; while (j < G.length && G[j][0] !== 0) j++; const e = G.slice(i + 1, j), lay = ((e.find(q => q[0] === 8) || [])[1] || '').replace(/^(0|Defpoints)$/i, '');
    if (v === 'LWPOLYLINE') { const p = []; let kin = 0; for (const [a, b] of e) { if (a === 70) kin = +b & 1; if (a === 10) p.push([+b, 0]); if (a === 20 && p.length) p[p.length - 1][1] = +b; } them(p, kin, lay); }
    else if (v === 'POLYLINE') { const kin = +((e.find(q => q[0] === 70) || [])[1] || 0) & 1, p = []; while (j < G.length && G[j][1] === 'VERTEX' && G[j][0] === 0) { let k = j + 1, a = [0, 0]; while (k < G.length && G[k][0] !== 0) { if (G[k][0] === 10) a[0] = +G[k][1]; if (G[k][0] === 20) a[1] = +G[k][1]; k++; } p.push(a); j = k; } them(p, kin, lay); }
    else if (v === 'LINE') { const q = n => +((e.find(z => z[0] === n) || [])[1]); L.push([[q(10), q(20)], [q(11), q(21)]]); }
    else if ((v === 'TEXT' || v === 'MTEXT')) { const q = n => (e.find(z => z[0] === n) || [])[1]; chuDXF.push([[+q(10), +q(20)], (q(1) || '').replace(/\\[A-Za-z][^;]*;|[{}]/g, '').trim()]); }
    i = j;
  }
  function them(p, kin, lay) { if (p.length < 3) return; const dau = p[0], cuoi = p[p.length - 1], h = Math.hypot(dau[0] - cuoi[0], dau[1] - cuoi[1]), chuVi = p.reduce((s, q, k) => k ? s + Math.hypot(q[0] - p[k - 1][0], q[1] - p[k - 1][1]) : 0, 0); if (!kin && h > chuVi * .02) { khoi = true; return; } K.push(vung(lay, [[p]])); }
  if (!K.length && L.length > 2) { // nối các đoạn thẳng rời thành vòng kín
    const kh = p => p.map(q => q.toFixed(2)).join(), m = new Map(); L.forEach((s, k) => s.forEach(p => { const q = kh(p); (m.get(q) || m.set(q, []).get(q)).push(k); })); const dung = new Set();
    for (let k = 0; k < L.length; k++) { if (dung.has(k)) continue; const r = [L[k][0], L[k][1]]; dung.add(k); for (;;) { const c = r[r.length - 1], n = (m.get(kh(c)) || []).find(q => !dung.has(q)); if (n == null) break; dung.add(n); r.push(kh(L[n][0]) === kh(c) ? L[n][1] : L[n][0]); if (kh(r[r.length - 1]) === kh(r[0])) break; } if (r.length > 3 && kh(r[0]) === kh(r[r.length - 1])) K.push(vung('', [[r]])); }
  }
  if (!K.filter(Boolean).length) throw loi(khoi ? 'Bản vẽ chỉ có đường hở. Hãy khép kín đường ranh (lệnh PEDIT, Close) rồi lưu lại DXF.' : 'Không thấy đường ranh khép kín nào trong bản vẽ DXF.');
  const R = K.filter(Boolean); for (const k of R) { const c = chuDXF.find(([p, s]) => s && s.length < 24 && trongVong(p, k.da[0][0])); if (c && R.length > 1) k.ten = c[1]; } return chot(R, null, ghi);
}

// ---------- Shapefile ----------
function tuSHP(b, dbf, prj, cpg) {
  const v = new DataView(b), K = []; if (v.byteLength < 100 || v.getInt32(0) !== 9994) throw loi('File .shp bị lỗi.'); let q = 100, ghi = []; const ten = dbf ? tuDBF(dbf, cpg) : [];
  for (let n = 0; q + 12 <= v.byteLength; n++) {
    const dai = v.getInt32(q + 4) * 2, s = q + 8, l = v.getInt32(s, true); q = s + dai; if (!l) continue; const g = l % 10;
    if (g === 1) K.push(diem(ten[n], [v.getFloat64(s + 4, true), v.getFloat64(s + 12, true)]));
    else if (g === 8) { const m = v.getInt32(s + 36, true); for (let i = 0; i < m; i++) K.push(diem(ten[n], [v.getFloat64(s + 40 + i * 16, true), v.getFloat64(s + 48 + i * 16, true)])); }
    else if (g === 5 || g === 3) { const np = v.getInt32(s + 36, true), m = v.getInt32(s + 40, true), P = []; for (let i = 0; i < np; i++) { const a = v.getInt32(s + 44 + i * 4, true), c = i + 1 < np ? v.getInt32(s + 48 + i * 4, true) : m, r = []; for (let k = a; k < c; k++) { const o = s + 44 + np * 4 + k * 16; r.push([v.getFloat64(o, true), v.getFloat64(o + 8, true)]); } P.push(r); } if (g === 3) { ghi.push(NOI); P.forEach(r => K.push(vung(ten[n], [[r]]))); } else K.push(vung(ten[n], xepLo(P))); }
  }
  return chot(K, prj ? tuPrj(prj) : null, ghi);
}
function tuDBF(b, cpg) { const v = new DataView(b), n = v.getUint32(4, true), h = v.getUint16(8, true), r = v.getUint16(10, true), u = new Uint8Array(b), td = new TextDecoder(/1258/.test(cpg || '') ? 'windows-1258' : 'utf-8'), C = []; let o = 1; for (let p = 32; p < h - 1 && u[p] !== 13; p += 32) { const t = td.decode(u.subarray(p, p + 11)).replace(/\0.*$/s, ''); C.push([t, o, u[p + 16]]); o += u[p + 16]; } const c = C.find(q => /^(ten|name|ten_?thua|label)$/i.test(q[0])) || C.find(q => TEN.test(q[0])); if (!c) return []; return Array.from({ length: n }, (_, i) => td.decode(u.subarray(h + i * r + c[1], h + i * r + c[1] + c[2])).trim()); }

// ---------- zip, Excel ----------
async function tuZip(b) {
  const v = new DataView(b), u = new Uint8Array(b); let e = b.byteLength - 22; while (e >= 0 && v.getUint32(e, true) !== 0x06054b50) e--; if (e < 0) throw loi('File nén bị lỗi, không mở được.'); const o = new Map(); let p = v.getUint32(e + 16, true), T = 0;
  for (let i = 0, n = v.getUint16(e + 10, true); i < n && v.getUint32(p, true) === 0x02014b50; i++) { const m = v.getUint16(p + 10, true), c = v.getUint32(p + 20, true), d = v.getUint32(p + 24, true), a = v.getUint16(p + 28, true), x = v.getUint16(p + 30, true), k = v.getUint16(p + 32, true), l = v.getUint32(p + 42, true), t = new TextDecoder().decode(u.subarray(p + 46, p + 46 + a)); p += 46 + a + x + k; if (/\/$|__MACOSX/.test(t)) continue; o.set(t, { m, c, d, l }); T += d; }
  if (T > 3e8) throw loi('File nén quá lớn, hãy tách bớt.');
  return { ten: [...o.keys()], doc: async t => { const { m, c, l } = o.get(t), s = l + 30 + v.getUint16(l + 26, true) + v.getUint16(l + 28, true), q = u.subarray(s, s + c); if (m === 0) return q.slice().buffer; if (m !== 8) throw loi('File nén kiểu lạ, hãy nén lại dạng .zip thường.'); return new Response(new Blob([q]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer(); } };
}
async function tuXLSX(z) {
  const chu = async n => new DOMParser().parseFromString(new TextDecoder().decode(await z.doc(n)), 'application/xml'), S = z.ten.includes('xl/sharedStrings.xml') ? chau((await chu('xl/sharedStrings.xml')).documentElement, 'si').map(s => chau(s, 't').map(q => q.textContent).join('')) : [], K = [], ghi = [];
  for (const t of z.ten.filter(n => /^xl\/worksheets\/[^/]+\.xml$/.test(n)).sort()) { const H = []; let truoc = 0; for (const r of chau((await chu(t)).documentElement, 'row')) { const n = +r.getAttribute('r') || truoc + 1; if (n > truoc + 1) H.push([]); truoc = n; const h = []; for (const c of con(r, ['c'])) { const a = c.getAttribute('r') || '', i = a ? [...a.replace(/\d/g, '')].reduce((s, q) => s * 26 + q.charCodeAt(0) - 64, 0) - 1 : h.length, k = c.getAttribute('t'), v = k === 'inlineStr' ? chau(c, 't').map(q => q.textContent).join('') : chuCua(c, 'v'); h[i] = k === 's' ? S[+v] : v; } H.push(Array.from(h, q => q ?? '').flatMap(q => /^\s*-?\d+[.,]\d+\s*[,;]\s*-?\d+[.,]\d+\s*$/.test(q) ? oCua(q) : [chuyenDMS(q)])); } const r = docBang(H); K.push(...r.K); ghi.push(...r.ghi); }
  if (!K.filter(Boolean).length) throw loi('Chưa thấy cột toạ độ trong bảng tính. Cần hai cột X, Y hoặc vĩ độ, kinh độ.'); return chot(K, null, ghi);
}
const chuyenDMS = s => { const q = oCua(String(s)); return /[°º˚]/.test(s) && q.length === 1 ? q[0] : String(s); };

// ---------- nhận file ----------
const giaiChu = b => { const u = new Uint8Array(b); if (u[0] === 255 && u[1] === 254) return new TextDecoder('utf-16le').decode(b); if (u[0] === 254 && u[1] === 255) return new TextDecoder('utf-16be').decode(b); try { return new TextDecoder('utf-8', { fatal: true }).decode(b); } catch { return new TextDecoder('windows-1258').decode(b); } };
const duoi = n => (/\.([a-z0-9]+)$/i.exec(n) || [])[1]?.toLowerCase() || '', gocTen = n => n.replace(/^.*\//, '').replace(/\.[a-z0-9]+$/i, '');
async function mot(ten, b, kem = {}) {
  const u = new Uint8Array(b), d = String.fromCharCode(...u.subarray(0, 12)), x = duoi(ten);
  if (!u.length) throw loi('File rỗng.');
  if (d.startsWith('PK')) {
    const z = await tuZip(b); if (z.ten.some(n => n.startsWith('xl/'))) return tuXLSX(z); if (z.ten.some(n => n.startsWith('word/'))) throw loi('Đây là file Word. Hãy chép bảng toạ độ trong đó rồi bấm Dán toạ độ.');
    const s = z.ten.filter(n => duoi(n) === 'shp'); if (s.length) { const R = []; for (const n of s) { const g = n.slice(0, -4), l = async q => { const f = z.ten.find(k => k.toLowerCase() === (g + q).toLowerCase()); return f ? z.doc(f) : null; }, p = await l('.prj'), c = await l('.cpg'); R.push(tuSHP(await z.doc(n), await l('.dbf'), p && giaiChu(p), c && giaiChu(c))); } return { khu: R.flatMap(r => r.khu), he: R[0].he, ghi: R.flatMap(r => r.ghi) }; }
    const k = z.ten.filter(n => /^(kml|geojson|json|gpx|gml|xml|dxf|csv|txt)$/.test(duoi(n))).sort((a, c) => (duoi(c) === 'kml') - (duoi(a) === 'kml')); if (!k.length) throw loi('Trong file nén không có file ranh đất nào đọc được.'); const R = [], E = []; for (const n of k.slice(0, 30)) try { R.push(await mot(n, await z.doc(n))); } catch (e) { E.push(e); } if (!R.length) throw E[0]; return { khu: R.flatMap(r => r.khu), he: R[0].he, ghi: R.flatMap(r => r.ghi) };
  }
  if (new DataView(b).byteLength > 100 && new DataView(b).getInt32(0) === 9994) return tuSHP(b, kem.dbf, kem.prj, kem.cpg);
  if (d.startsWith('AC10') || x === 'dwg') throw loi('Trình duyệt không đọc được DWG. Trong AutoCAD, chọn Save As rồi lưu thành DXF.'); if (x === 'dgn') throw loi('Trình duyệt không đọc được DGN. Trong MicroStation, hãy xuất ra DXF.'); if (d.startsWith('AutoCAD Bin')) throw loi('Đây là DXF nhị phân. Hãy lưu lại DXF dạng ASCII.');
  if (u[0] === 0xD0 && u[1] === 0xCF) throw loi('Đây là file Office đời cũ. Hãy lưu lại thành .xlsx hoặc .csv.'); if (d.startsWith('%PDF') || u[0] === 0xFF && u[1] === 0xD8 || d.startsWith('\x89PNG') || /heic|jpg|png/.test(x)) throw loi('Chưa đọc được ảnh hay PDF. Hãy gõ toạ độ các đỉnh trên sổ vào ô Dán toạ độ.');
  if (/^(dbf|prj|shx|cpg)$/.test(x)) throw loi('Shapefile cần đủ bộ. Hãy chọn cả .shp, .dbf, .prj cùng lúc, hoặc nén chúng thành một file .zip.');
  return docChu(giaiChu(b));
}
export async function docFile(fs) {
  fs = [...fs]; if (!fs.length) throw loi('Chưa có file nào.'); if (fs.reduce((s, f) => s + f.size, 0) > 6e7) throw loi('File lớn hơn 60 MB, hãy tách bớt rồi thử lại.');
  const shp = fs.filter(f => duoi(f.name) === 'shp'), R = [], phu = /^(dbf|prj|shx|cpg|qpj|sbn|sbx|qmd)$/;
  if (shp.length) for (const f of shp) { const l = q => fs.find(g => gocTen(g.name) === gocTen(f.name) && duoi(g.name) === q), k = {}; for (const q of ['dbf', 'prj', 'cpg']) if (l(q)) k[q] = q === 'dbf' ? await l(q).arrayBuffer() : giaiChu(await l(q).arrayBuffer()); R.push(await mot(f.name, await f.arrayBuffer(), k)); }
  const con2 = shp.length ? fs.filter(f => duoi(f.name) !== 'shp' && !phu.test(duoi(f.name))) : fs; for (const f of con2) { const r = await mot(f.name, await f.arrayBuffer()); r.khu.forEach(k => k.ten ||= r.khu.length === 1 ? gocTen(f.name).slice(0, 60) : ''); R.push(r); }
  if (R.some(r => (r.he?.k || '') !== (R[0].he?.k || ''))) throw loi('Các file dùng hệ toạ độ khác nhau. Hãy kiểm từng file một.'); return { khu: R.flatMap(r => r.khu), he: R[0].he, ghi: [...new Set(R.flatMap(r => r.ghi))] };
}

// ---------- đo ----------
const met = la => { const s = Math.sin(la * RAD), w = 1 - E2 * s * s; return [A * Math.cos(la * RAD) / Math.sqrt(w) * RAD, A * (1 - E2) / w ** 1.5 * RAD]; };
export function dienTich(da) { let t = 0; for (const d of da) d.forEach((r, i) => { const [kx, ky] = met(r[0][1]), [x0, y0] = r[0], a = Math.abs(dienTichPhang(r.map(([x, y]) => [(x - x0) * kx, (y - y0) * ky]))); t += i ? -a : a; }); return t; }
export const metDo = met;
export function tuCat(r) { const n = r.length - 1; if (n > 1500) return false; const c = (a, b, p) => Math.sign((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0])); for (let i = 0; i < n; i++) for (let j = i + 2; j < n; j++) { if (!i && j === n - 1) continue; const [a, b, p, q] = [r[i], r[i + 1], r[j], r[j + 1]]; if (c(a, b, p) * c(a, b, q) < 0 && c(p, q, a) * c(p, q, b) < 0) return true; } return false; }
