import { docFile, docChu, doanHe, veWGS, dienTich, metDo, tuCat, HE } from './doc-ranh.js';
import { taoXet, NGUONG } from './xet-rung.js';
import { taoBanDo } from './ban-do.js';
import { taoTim, boDau } from './tim-noi.js';
import { taoVe } from './ve-ranh.js';
import { noiDung } from './nguon.js';
import { MA } from './esri.js';
const $ = s => document.querySelector(s), so = (n, d = 0) => Number(n).toLocaleString('vi-VN', { maximumFractionDigits: d });
const tron = n => n >= 1e5 ? Math.round(n / 1e3) * 1e3 : n >= 1e3 ? Math.round(n / 100) * 100 : Math.round(n), kep = (v, a, b) => Math.min(b, Math.max(a, v)), cong = a => a.reduce((x, y) => x + y, 0);
const giam = matchMedia('(prefers-reduced-motion:reduce)').matches, hep = () => innerWidth <= 900, cham = matchMedia('(pointer:coarse)').matches;
const E = (t, a = {}, ...c) => { const e = document.createElement(t); for (const k in a) k === 'text' ? e.textContent = a[k] : k.startsWith('on') ? e.addEventListener(k.slice(2), a[k]) : e.setAttribute(k, a[k]); e.append(...c); return e; };
const dinh = t => t.replace(/hỗ trợ|giai đoạn|Gia Lai|Ia Ko|Đắk Lắk|Lâm Đồng|Quảng Ngãi|4 tỉnh|mất rừng|tán cây|toạ độ|khu đất|góc đất|bản đồ|(\d) (ha|m²|góc|xã|khu)(?![\p{L}])/gu, m => m.replace(' ', '\u00a0')); // những cụm không tách dòng
const MAU = { rung: '#2C6B3F', dat: '#DB8A2C', do: '#CF3A1E' }, MR = { cao: '#FF3B2F', vua: '#FFB020', thap: '#B5E383', ngoai: '#8FA595' };

// ---------- dữ liệu và bản đồ ----------
let xong = 0; const buoc = p => p.then(r => { xong++; $('#cho i b').style.width = xong / 3 * 100 + '%'; return r; });
const anh = f => new Promise((ok, loi) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => loi(f); i.src = 'data/' + f; });
const diemAnh = i => { const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(i, 0, 0); return g.getImageData(0, 0, c.width, c.height).data; };
const json = f => fetch('data/' + f).then(r => { if (!r.ok) throw f; return r.json(); });
const [V, F, XA] = await Promise.all([buoc(json('vung.json')), buoc(json('mau.json')), buoc(json('xa.json'))]).catch(() => { $('#cho p').textContent = 'Chưa tải được bản đồ. Hãy kiểm tra mạng rồi mở lại trang.'; throw 0; });
// ảnh Esri chỉ chạy khi trang nằm trên farmblock.vn, đúng nơi mã được cấp
const maEsri = /(^|\.)farmblock\.vn$/.test(location.hostname) ? MA : '';
const X = taoXet(V, f => anh(f).then(diemAnh), XA), B = taoBanDo($('#ban-do'), V, X, F, XA, { ma: maEsri, khiDoi: () => ghiNgay() }), { bd, L, T, dao } = B;
const coDat = (lo, la) => X.xa(lo, la) >= 0, BON = 'Gia Lai, Đắk Lắk, Lâm Đồng và Quảng Ngãi', CHUA = `Công cụ hiện dùng được ở ${BON}. Các tỉnh khác sẽ được bổ sung ở giai đoạn sau.`, slug = t => boDau(t).replace(/ /g, '-');
let khoNoi = null; const layNoi = () => khoNoi ||= json('noi.json').then(n => { B.datNoi(n); return n; }, e => { khoNoi = null; throw e; });

// ---------- trạng thái ----------
// cap: nha (trang đầu), ve (vẽ ranh), dat (kết quả một khu đất), vung (số liệu 4 tỉnh), tinh (số liệu một tỉnh)
const S = { cap: 'nha', tinh: '', nam: 2025, loi: '' }, tong = k => cong(Object.values(V.tk).map(t => t[k])), gop = k => V.tk['Gia Lai'][k].map((_, i) => cong(Object.values(V.tk).map(t => t[k][i])));
const TV = { rung: tong('rung'), mat: gop('mat'), matrung: gop('matrung') }; let TD = TV; // TD: số liệu của khu đất đang xem
const tk = () => S.cap === 'dat' ? TD : S.cap === 'tinh' ? V.tk[S.tinh] : TV;
// K: { goc khu gốc trong file, ung các hệ toạ độ có thể, he hệ đang dùng, ds [{ ten, da, diem, S, r }], i khu đang xem, ghi, xong, ngoai, hoi, tu: ve | tep | mau | link }
let K = null, luotKt = 0;
const coTg = () => ['dat', 'vung', 'tinh'].includes(S.cap);
// vùng trống giữa các bảng, tính bằng điểm ảnh trong khung bản đồ
function khung() {
  const r = $('#san').getBoundingClientRect(), l = $('#loi').getBoundingClientRect();
  if (hep()) return S.cap === 've' ? [14, 76, r.width - 14, Math.max(200, l.top - 10)] : [14, $('header').getBoundingClientRect().height + 10, r.width - 14, r.height - (S.cap === 'dat' && K?.xong ? 114 : 62)];
  if (!coTg()) return [l.right + 16, 92, r.width - 96, r.height - 44];
  const b = $('#ben').hidden ? { left: r.width - 370 } : $('#ben').getBoundingClientRect(), g = $('#tg').getBoundingClientRect(); return [l.right + (S.cap === 'tinh' ? -20 : 10), 88, b.left - 26, g.top - 24];
}
const toi = (b, ms = 1.2, z = 17) => { bd.stop(); const r = $('#san').getBoundingClientRect(), k = khung(), o = { paddingTopLeft: [k[0], k[1]], paddingBottomRight: [r.width - k[2], r.height - k[3]], maxZoom: z }; giam || !ms ? bd.fitBounds(b, { ...o, animate: false }) : bd.flyToBounds(b, { ...o, duration: ms, easeLinearity: .3 }); };
const mucVua = b => bd.getBoundsZoom(b, false, L.point(...(k => [$('#san').clientWidth - k[2] + k[0], $('#san').clientHeight - k[3] + k[1]])(khung()))); // mức phóng để khung b vừa vùng trống
const bien = ds => L.latLngBounds(ds.map(([x, y]) => [y, x])), toiDiem = ([lo, la], z, ms = 1.3) => toi([[la - 1e-5, lo - 1e-5], [la + 1e-5, lo + 1e-5]], ms, z);
const goc = () => S.cap === 'dat' ? khungKhu() : S.cap === 'tinh' ? B.tinh(S.tinh) : S.cap === 've' && VR.S?.ds.length > 1 ? bien(VR.S.ds).pad(.25) : B.vung;

// ---------- lời bên trái ----------
const CHU0 = [$('#h1').textContent, $('#phu').textContent];
function loi() {
  const y = S.nam, k = tk(), ten = S.cap === 'tinh' ? S.tinh : '4 tỉnh'; let h, p;
  if (S.cap === 'nha') [h, p] = CHU0;
  else if (S.cap === 've') [h, p] = loiVe();
  else if (S.cap === 'dat') [h, p] = loiDat();
  else if (y < 2020) { h = `Năm ${y}, ${ten} mất ${so(tron(k.mat[y - 2001]))} ha tán cây`; p = `Tính từ năm 2001 là ${so(tron(cong(k.mat.slice(0, y - 2000))))} ha. Diện tích mất trước ngày 31/12/2020 không thuộc phạm vi xét của EUDR.`; }
  else if (y === 2020) { h = `${ten === '4 tỉnh' ? 'Bốn tỉnh' : ten} có ${so(tron(k.rung))} ha rừng vào cuối năm 2020`; p = 'Theo bản đồ GFC2020 của Ủy ban châu Âu. Ngày 31/12/2020 là mốc tham chiếu của EUDR.'; }
  else { const m = cong(k.matrung.slice(0, y - 2020)); h = `${so(tron(m))} ha rừng ở ${ten} mất tán cây ${y === 2021 ? 'trong năm 2021' : `từ 2021 đến ${y}`}`; p = `Bằng ${so(m / k.rung * 100, 1)}% diện tích rừng năm 2020, gồm cả rừng trồng đến kỳ khai thác.`; }
  $('#h1').textContent = dinh(h); $('#phu').textContent = dinh(p); $('#phu').hidden = !p; document.body.classList.toggle('dang', S.cap === 'dat' && !K?.xong); nut(); $('#nam').textContent = y;
  const m = k.mat[y - 2001]; $('#namphu').textContent = dinh(S.cap === 'dat' && K?.xong && !ngoaiVung() ? m > .005 ? `Mất ${haS(m * 1e4)} tán cây` : 'Không mất tán cây' : y === 2020 ? 'Mốc của EUDR' : `Mất ${so(tron(m))} ha tán cây`);
}
const ngoaiVung = () => K.ngoai || K.ds[K.i ?? 0].r?.c === 'ngoai';
// các nút dưới lời, chỉ dựng lại khi thật sự đổi
const GPS = $('#gps'), BT = (t, f, cl = 'vien') => E('button', { class: cl, type: 'button', text: t, onclick: f });
const nutMau = () => { const b = BT('', vuonMau, 'mau-thu'); b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m4.5 8.5 8-4 7 5.5-3 9-9.5.5z"/><path d="m9.2 12.4 2.3 2.3 4.2-4.4"/></svg><span>Xem thử với vườn mẫu</span>'; return b; };
function nut() {
  const n = $('#nut'), c = S.cap, v = VR.S, du = v && v.ds.length > 2 && !v.sai, key = [c, S.tinh, S.loi, K?.xong, K?.i, K?.ds?.length, K?.ngoai, K?.hoi?.length, v && [du, VR.coLui(), v.chon >= 0, v.ds.length > 0], c === 'nha' && !!nhap()].join(); if (n.dataset.k === key) return; n.dataset.k = key; n.replaceChildren();
  const hong = () => S.loi && n.append(E('p', { class: 'hong', role: 'alert', text: S.loi }));
  if (c === 'nha') {
    const q = nhap(); n.append(BT('Vẽ ranh đất', () => doi('ve'), 'chinh'), GPS); hong();
    n.append(E('div', { class: 'phu-nut' }, ...(q ? [BT('Tiếp tục bản vẽ dở', () => doi('ve', q), 'chu')] : []), BT('Nhập toạ độ trên sổ', moDan, 'chu'), BT('Tải file ranh', () => $('#tep').click(), 'chu'), nutMau()));
  } else if (c === 've') {
    const k = BT('Kiểm tra khu đất', kiemVe, 'chinh'), l = BT(v.chon >= 0 ? 'Xoá góc đang chọn' : 'Hoàn tác', VR.bo); k.disabled = !du; l.disabled = !VR.coLui(); hong(); if (v.ds.length) n.append(k, l, BT('Vẽ lại', VR.lai)); if (cham && !v.kin) n.append(BT('Thêm góc tại chỗ tôi đứng', themTaiCho)); n.append(BT('Thoát', () => doi('nha'), 'chu thoat'));
  } else if (c === 'tinh') n.append(BT('Xem cả 4 tỉnh', () => doi('vung')));
  else if (c === 'dat') {
    if (K?.hoi) return n.append(...K.hoi.map(q => E('button', { class: 'noi', onclick: () => chonNoi(q) }, q.t, E('small', { text: 'Kinh tuyến trục ' + q.u.t.split(' ').pop() }))), BT('Không phải những nơi này', () => veLoi(Object.assign(new Error('Khu đất có thể nằm ngoài vùng đang hỗ trợ. Hiện công cụ có dữ liệu của ' + BON + '.'), { dan: true })), 'chu'));
    if (!K?.xong) return; if (K.ds.length > 1 && K.i != null) n.append(BT(`Xem lại cả ${K.ds.length} khu`, () => chonKhu(null), 'chinh'));
    if (K.tu === 'mau') return n.append(BT('Kiểm tra đất của bạn', () => doi('nha'), 'chinh')); const s = suaDuoc(); if (s) n.append(BT(s.length ? 'Sửa ranh' : 'Vẽ ranh khu đất này', () => doi('ve', { ds: s, kin: !!s.length, ...(!s.length && { den: () => toiDiem(K0, 16.5) }) }))); const K0 = giua(K.ds[0]); n.append(BT('Kiểm tra đất khác', () => doi('nha')));
  }
}
// khu một vòng, không quá nhiều góc thì cho sửa tiếp trên bản đồ; chỉ có một điểm thì mời vẽ ranh
const suaDuoc = () => { if (K.ds.length > 1 || K.ngoai) return null; const k = K.ds[0]; return k.diem ? [] : k.da.length === 1 && k.da[0].length === 1 && k.da[0][0].length < 200 ? k.da[0][0].slice(0, -1) : null; };

// ---------- biểu đồ năm ----------
const NS = 'http://www.w3.org/2000/svg', el = (t, a, x) => { const e = document.createElementNS(NS, t); for (const k in a) e.setAttribute(k, a[k]); if (x != null) e.textContent = x; $('#bd').append(e); return e; };
function bieuDo() {
  const g = $('#bd'), w = g.clientWidth, h = g.clientHeight; if (!w || !coTg()) return; g.replaceChildren(); g.setAttribute('viewBox', `0 0 ${w} ${h}`);
  const a = 2001, b = 2025, n = b - a, r = Math.max(11, w / (n + 1) * .3), X = y => r + (y - a) / n * (w - 2 * r), day = h - 24, bw = Math.max(3, (w - 2 * r) / n * .56), k = tk(), mx = X(2020) + (X(2021) - X(2020)) / 2, cao = day - 20, M = Math.max(...k.mat) || 1;
  el('rect', { x: mx, y: 0, width: w - mx, height: day, fill: MAU.do, opacity: .07 });
  if (S.cap === 'dat' && K?.xong && !k.mat.some(q => q > .005)) el('text', { x: X(2001) - 6, y: day - 12, fill: '#40584A' }, w < 500 ? 'Không ghi nhận mất tán cây' : 'Không ghi nhận mất tán cây trong giai đoạn 2001-2025');
  k.mat.forEach((q, i) => { const y = 2001 + i, H1 = q / M * cao; el('rect', { x: X(y) - bw / 2, y: day - H1, width: bw, height: H1, fill: MAU.dat, opacity: y > 2020 ? .38 : y <= S.nam ? .95 : .45 }); if (y > 2020) { const H2 = k.matrung[i - 20] / M * cao; el('rect', { x: X(y) - bw / 2, y: day - H2, width: bw, height: H2, fill: MAU.do }); } });
  el('line', { x1: 0, x2: w, y1: day, y2: day, stroke: '#AFC0B1' }); el('line', { x1: mx, x2: mx, y1: 0, y2: day, stroke: '#10281A', 'stroke-width': 1.5 }); el('text', { x: mx - 8, y: 12, 'text-anchor': 'end', fill: '#10281A', 'font-weight': 500 }, w < 500 ? '31/12/2020' : 'Mốc EUDR 31/12/2020');
  for (const y of w < 500 ? [2001, 2010, 2020, 2025] : [2001, 2005, 2010, 2015, 2020, 2025]) el('text', { x: X(y), y: h - 5, 'text-anchor': y === a ? 'start' : y === b ? 'end' : 'middle', dx: y === a ? -r : y === b ? r : 0, fill: '#40584A' }, y);
  el('circle', { cx: X(S.nam), cy: day, r: 9, fill: '#10281A', stroke: '#fff', 'stroke-width': 3 }); el('line', { x1: X(S.nam), x2: X(S.nam), y1: day - 9, y2: 18, stroke: '#10281A', 'stroke-width': 1, 'stroke-dasharray': '2 3' });
}
$('#chu-giai').replaceChildren(...[['#2F9150', 'Rừng năm 2020'], [MAU.dat, 'Mất tán cây trong năm'], [MAU.do, 'Rừng mất tán cây sau 2020']].map(([m, t]) => { const i = E('i'); i.style.background = m; return E('li', {}, i, t); }));

// ---------- bảng bên phải ----------
let xaHet = false;
function ben() {
  const b = $('#ben'), cu = b.scrollTop; b.replaceChildren(); const them = (...c) => b.append(...c); b.hidden = !coTg() || S.cap === 'dat' && !K?.xong; if (b.hidden) return;
  if (S.cap === 'dat') benDat(them);
  else if (S.cap === 'vung') them(dv(), E('h2', { text: 'Rừng theo tỉnh' }), bangSo('Tỉnh', Object.entries(V.tk).map(([n, t]) => ({ ten: n, rung: t.rung, mat: cong(t.matrung), f: () => doi('tinh', { tinh: n }) })).sort((x, y) => y.rung - x.rung)));
  else {
    const t = XA.tinh.indexOf(S.tinh), X0 = XA.xa.map((x, i) => ({ ten: x.n.replace(/^(Xã|Phường|Đặc khu) /, ''), i, rung: x.s[0], mat: x.s[1], t: x.t })).filter(x => x.t === t).sort((a, b) => b.mat - a.mat), n = innerHeight < 700 && !hep() ? 6 : 8;
    them(dv(), E('h2', { text: S.tinh }), bangSo('Xã, phường', X0.slice(0, xaHet ? X0.length : n).map(x => ({ ...x, on: T.xa === x.i, f: () => { T.xa = x.i; ben(); const [a, b, c, d] = X.HX[x.i].b; toi([[b, a], [d, c]]); if (hep()) scrollTo(0, 0); } }))), BT(xaHet ? 'Thu gọn' : `Xem đủ ${X0.length} xã, phường`, () => { xaHet = !xaHet; ben(); }, 'chu'));
  }
  b.scrollTop = cu;
}
// mỗi hàng một nơi: thanh xanh là rừng năm 2020, phần đỏ ở cuối thanh là chỗ đã mất tán cây
const dv = () => E('span', { class: 'dv', text: 'Đơn vị: ha' });
function bangSo(dau, ds) {
  const M = Math.max(...ds.map(d => d.rung)), u = E('div', { class: 'bang-so' }, E('div', { class: 'dau-bang' }, E('span', { text: dau }), E('span', { text: 'Rừng 2020' }), E('span', { text: 'Mất 2021-2025' })));
  for (const d of ds) { const r = E('b'), m = E('em'); r.style.width = Math.max(1, d.rung / M * 100) + '%'; m.style.width = Math.min(100, d.mat / d.rung * 100) + '%'; r.append(m); u.append(E('button', { type: 'button', onclick: d.f, ...(d.on && { 'aria-current': 'true' }) }, E('span', { text: d.ten }), E('span', { text: so(tron(d.rung)) }), E('span', { text: so(tron(d.mat)) }), E('i', {}, r))); }
  return u;
}

// ---------- lưu ranh, đường dẫn ----------
// EU nhận đa giác không lỗ, 6 số lẻ, diện tích tính bằng ha; ds: [{ ten, da, diem, noi, S }]
const vong6 = r => { const o = r.map(p => p.map(v => +v.toFixed(6))); let a = 0; for (let i = 0; i < o.length - 1; i++) a += o[i][0] * o[i + 1][1] - o[i + 1][0] * o[i][1]; return a < 0 ? o.reverse() : o; };
const raGeo = ds => { const f = (k, g, a) => ({ type: 'Feature', properties: { ProducerCountry: 'VN', ProductionPlace: [k.ten, k.noi].filter((q, i, z) => q && z.indexOf(q) === i).join(', '), ...(a && { Area: +(a / 1e4).toFixed(4) }) }, geometry: g }); return JSON.stringify({ type: 'FeatureCollection', features: ds.flatMap(k => k.diem ? [f(k, { type: 'Point', coordinates: k.diem.map(v => +v.toFixed(6)) })] : k.da.map(d => f(k, { type: 'Polygon', coordinates: [vong6(d[0])] }, k.da.length > 1 ? dienTich([[d[0]]]) : k.S))) }); };
const raKml = ds => { const x = t => String(t).replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`), td = r => r.map(p => p.map(v => v.toFixed(6)).join(',')).join(' '); return `<?xml version="1.0" encoding="UTF-8"?>\n<kml xmlns="http://www.opengis.net/kml/2.2"><Document><name>${x(ds.length > 1 ? 'Ranh đất' : ds[0].ten)}</name><Style id="r"><LineStyle><color>ff83e3b5</color><width>3</width></LineStyle><PolyStyle><color>4083e3b5</color></PolyStyle></Style>${ds.map(k => `<Placemark><name>${x(k.ten)}</name><description>${x([k.noi, k.S && !k.diem && haS(k.S)].filter(Boolean).join(', '))}</description><styleUrl>#r</styleUrl>${k.diem ? `<Point><coordinates>${td([k.diem])}</coordinates></Point>` : `<MultiGeometry>${k.da.map(d => `<Polygon><outerBoundaryIs><LinearRing><coordinates>${td(d[0])}</coordinates></LinearRing></outerBoundaryIs>${d.slice(1).map(v => `<innerBoundaryIs><LinearRing><coordinates>${td(v)}</coordinates></LinearRing></innerBoundaryIs>`).join('')}</Polygon>`).join('')}</MultiGeometry>`}</Placemark>`).join('')}</Document></kml>`; };
const bao = s => { const t = $('#tb'); if (t) t.textContent = s; };
async function luuTep(n, t, mime) {
  try { { const a = E('a', { href: URL.createObjectURL(new Blob([t], { type: mime })), download: n }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5e3); } bao('Đã lưu ' + n); } catch { bao('Chưa lưu được, hãy bấm lại.'); }
}
// ranh nằm gọn trong đường dẫn: độ lệch từng góc tính bằng phần triệu độ, 5 bit một chữ; phần sau dấu # không được gửi lên máy chủ
const C64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_', TRANG = 'https://farmblock.vn/dau-rung/';
const maRanh = ds => { let o = '', c = [0, 0]; for (const p of ds) p.forEach((q, i) => { const z = Math.round(q * 1e6); let v = z - c[i]; c[i] = z; v = v < 0 ? -2 * v - 1 : 2 * v; do { const b = v % 32; v = Math.floor(v / 32); o += C64[b + (v ? 32 : 0)]; } while (v); }); return o; };
const giaiRanh = s => { const v = []; let n = 0, m = 1; for (const k of s) { const b = C64.indexOf(k); if (b < 0) return null; n += b % 32 * m; m *= 32; if (b < 32) { v.push(n % 2 ? -(n + 1) / 2 : n / 2); n = 0; m = 1; } } if (v.length < 6 || v.length % 2) return null; const o = []; let x = 0, y = 0; for (let i = 0; i < v.length; i += 2) o.push([(x += v[i]) / 1e6, (y += v[i + 1]) / 1e6]); return o.every(([a, b]) => Math.abs(a) <= 180 && Math.abs(b) <= 90) ? o : null; };
async function chepLink(ds) { const u = `${TRANG}#ranh=${maRanh(ds)}`; try { await navigator.clipboard.writeText(u); } catch { const t = E('textarea', { style: 'position:fixed;opacity:0' }); t.value = u; document.body.append(t); t.select(); const ok = document.execCommand('copy'); t.remove(); if (!ok) return bao('Trình duyệt không cho sao chép.'); } bao('Đã sao chép. Ai có đường dẫn này đều xem được ranh đất.'); }
function khoiLuu(ds, ten) {
  const k = ds.length === 1 && ds[0], v = k && !k.diem && k.da.length === 1 && k.da[0].length === 1 && k.da[0][0].length <= 300 ? k.da[0][0].slice(0, -1) : null, f = 'ranh-dat-' + ten;
  return E('div', { class: 'tai' }, E('h3', { text: k?.diem ? 'Lưu điểm này' : 'Lưu ranh đất' }), E('div', { class: 'hang' }, BT('GeoJSON mẫu EU', () => luuTep(f + '.geojson', raGeo(ds), 'application/geo+json')), BT('KML', () => luuTep(f + '.kml', raKml(ds), 'application/vnd.google-earth.kml+xml'))), E('div', { class: 'hai' }, ...(v ? [BT('Sao chép đường dẫn', () => chepLink(v), 'chu')] : []), ...(k ? [GE(...giua(k))] : [])), E('p', { id: 'tb', 'aria-live': 'polite' }));
}

// ---------- tra điểm ----------
// chỉ dẫn link sang Google Earth: điều khoản của Google không cho nhúng hay chép ảnh vào trang
const linkGE = (lo, la) => { const q = la.toFixed(6) + ',' + lo.toFixed(6); return `https://earth.google.com/web/search/${q}/@${q},800a,1600d,35y,0h,0t,0r`; }, GE = (lo, la) => E('a', { class: 'ge', href: linkGE(lo, la), target: '_blank', rel: 'noopener', text: 'Mở Google Earth' });
let luotTra = 0;
async function tra(lo, la) {
  const [kx, ky] = metDo(la), dx = 110 / kx, dy = 110 / ky, luot = ++luotTra, hien = (c, t, p, ge) => { if (luot !== luotTra) return; const e = E('div', { class: 'kq ' + c }, E('b', { text: t }), E('p', { text: p }), E('small', { text: `${la.toFixed(5)}, ${lo.toFixed(5)}` })); if (ge) e.append(GE(lo, la)); L.popup({ maxWidth: 270, minWidth: 220, autoPanPaddingTopLeft: [16, 90], autoPanPaddingBottomRight: [16, 16], className: 'tra-diem' }).setLatLng([la, lo]).setContent(e).openOn(bd); };
  try { await X.tai([lo - dx, la - dy, lo + dx, la + dy]); } catch (e) { return hien('vua', 'Chưa tra được', e.message); }
  const [y, t, h] = X.nen(lo, la), R = X.rung(lo, la) & 1 || t === 1 || t === 2; if (!h) return hien('ngoai', 'Ngoài vùng đang hỗ trợ', `Hiện có dữ liệu của ${BON}.`);
  const x = X.ten(X.xa(lo, la)), noi = x ? noiTen(x) : ''; R && y > 20 ? hien('cao', `Rừng năm 2020, mất tán cây năm ${2000 + y}`, noi, 1) : R ? hien('rung', 'Rừng năm 2020', noi, 1) : hien('thap', y ? `Không phải rừng năm 2020, mất tán cây năm ${2000 + y}` : 'Không phải rừng năm 2020', noi, 1);
}

// ---------- nhãn trên bản đồ ----------
const lopNhan = L.layerGroup().addTo(bd), lopDiem = L.layerGroup().addTo(bd), TP = { 'Gia Lai': [['Pleiku', 108, 13.983], ['An Khê', 108.655, 13.955], ['Ayun Pa', 108.443, 13.396], ['Quy Nhơn', 109.22, 13.775, 1], ['Hoài Nhơn', 109.02, 14.43, 1]], 'Đắk Lắk': [['Buôn Ma Thuột', 108.05, 12.667], ['Buôn Hồ', 108.27, 12.915], ['Tuy Hoà', 109.31, 13.09, 1], ['Sông Cầu', 109.22, 13.455, 1]], 'Lâm Đồng': [['Đà Lạt', 108.44, 11.94], ['Bảo Lộc', 107.81, 11.55], ['Gia Nghĩa', 107.69, 12], ['Phan Thiết', 108.1, 10.93]], 'Quảng Ngãi': [['Kon Tum', 108, 14.35], ['Quảng Ngãi', 108.8, 15.12, 1]] }; let mucNhan = -1;
const muc = () => bd.getZoom() < 10 ? 0 : 1; // từ mức 10 bản đồ tự ghi tên xã
bd.on('zoomend', () => { if (muc() !== mucNhan) nhan(); if (S.cap === 've' && !VR.S.ds.length) loi(); });
function nhan() {
  lopNhan.clearLayers(); mucNhan = muc(); if (mucNhan) return; const chu = (t, lo, la, l, nx, ny) => B.nhan(E('div', { class: l, text: t }), lo, la, nx, ny).addTo(lopNhan);
  if (S.cap === 'tinh') for (const [n, lo, la, t] of TP[S.tinh]) chu(n, lo, la, t ? 'tp trai' : 'tp', t ? -1 : 0);
  else if (S.cap !== 'dat' || !K?.ds || K.ngoai || !K.xong) for (const [n, lo, la] of [['Quảng Ngãi', 108.2, 14.82], ['Gia Lai', 108.36, 13.86], ['Đắk Lắk', 108.4, 12.84], ['Lâm Đồng', 107.98, 11.66]]) chu(n, lo, la, 'tinh');
}
const veDiem = (lo, la, r) => { lopDiem.clearLayers(); if (lo == null) return; if (r) L.circle([la, lo], { radius: r, stroke: false, fillColor: '#2E7DD1', fillOpacity: .18, interactive: false }).addTo(lopDiem); B.nhan(E('div', { class: 'diem' + (r ? ' toi' : '') }), lo, la).addTo(lopDiem); };

// ---------- đổi màn, đổi năm ----------
function datNam(y, tuDong) { y = kep(Math.round(y), 2001, 2025); if (!tuDong) dung(); S.nam = y; $('#keo').value = y; $('#keo').setAttribute('aria-valuetext', 'Năm ' + y); if (T.so) soSanh(false); B.datNam(y); loi(); bieuDo(); ghiNgay(); }
let diaChi = ''; const ghiHash = (h, thay) => { if (h === diaChi) return; diaChi = h; try { history[thay ? 'replaceState' : 'pushState'](null, '', h ? '#' + h : location.pathname + location.search); } catch { } };
// điện thoại: khi xem khu đất thì nút so ảnh nằm ngay trên bản đồ
const xepNut = () => { const o = hep() && S.cap === 'dat' && K?.xong && !K.ngoai ? $('#san') : $('#tg'); if ($('#anh').parentNode !== o) o.append($('#anh')); };
let coSan = ''; const doCo = () => { const r = $('#san'), c = r.clientWidth + 'x' + r.clientHeight; if (c === coSan) return false; coSan = c; bd.invalidateSize({ animate: false, pan: false }); return true; };
function giaoDien() { document.body.dataset.cap = S.cap; xepNut(); delete $('#nut').dataset.k; $('#tim').hidden = coTg(); GPS.hidden = S.cap === 've' && !cham; if (S.cap === 've') $('#tim .o').after(GPS); $('#o-tim').placeholder = S.cap === 've' && hep() ? 'Tìm xã, thôn, làng' : 'Tìm xã, thôn, làng hoặc toạ độ'; const c = S.cap === 'vung' || S.cap === 'tinh' ? 'vung' : 'nha'; for (const b of document.querySelectorAll('#cap button')) b.dataset.c === c ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'); B.datCap(S.cap, S.tinh); ben(); $('#ben').scrollTop = 0; doCo(); scrollTo(0, 0); }
// o: { tinh, ds, kin: bản vẽ mở lại, den: hàm đưa bản đồ tới chỗ cần xem, loi, im: không ghi vào lịch sử trình duyệt }
function doi(c, o = {}) {
  dung(); luotKt++; K = null; S.loi = o.loi || ''; baoVe = ''; saiTim(''); T.xa = null; xaHet = false; if (T.so) soSanh(false); bd.closePopup(); buocKt(-1); veDiem(); if (c !== 've') TIM.xoa(); S.cap = c; S.tinh = c === 'tinh' ? o.tinh : '';
  if (c === 've') { VR.batDau(o.ds, o.kin); layNoi().catch(() => { }); } else VR.tat(); veKhu(); giaoDien(); if (!o.im) ghiHash({ nha: '', ve: 've', vung: 'so-lieu', tinh: 'so-lieu/' + slug(S.tinh) }[c]);
  datNam(2025, 1); nhan(); o.den ? o.den() : toi(goc(), o.ms ?? 1.2);
}
let chay = null; const dung = () => { clearInterval(chay); chay = null; $('#play').classList.remove('on'); $('#play').setAttribute('aria-label', 'Chạy theo năm'); };
$('#play').onclick = () => { if (chay) return dung(); if (S.nam >= 2025) datNam(2001); $('#play').classList.add('on'); $('#play').setAttribute('aria-label', 'Dừng'); chay = setInterval(() => { datNam(S.nam + 1, true); if (S.nam >= 2025) dung(); }, 620); };
$('#keo').oninput = e => datNam(+e.target.value);
for (const b of document.querySelectorAll('#cap button')) b.onclick = () => S.cap === b.dataset.c ? toi(goc(), .9) : doi(b.dataset.c); $('.logo').onclick = e => { e.preventDefault(); doi('nha'); };
$('#mo-nguon').onclick = () => { const n = $('#nd-nguon'); if (!n.firstChild) n.innerHTML = noiDung({ esri: !!maEsri }); $('#nguon').showModal(); $('#nguon').scrollTop = 0; };
for (const [n, d] of [['#dong', '#nguon'], ['#dong-dan', '#dan']]) { $(n).onclick = () => $(d).close(); $(d).onclick = e => { if (e.target === $(d)) $(d).close(); }; }

// ---------- tìm nơi có đất, vị trí hiện tại ----------
const saiTim = t => { $('#tim-loi').textContent = dinh(t); $('#tim-loi').hidden = !t; };
const toaDo = s => { // chữ là một điểm: vĩ độ, kinh độ; X, Y trên sổ; hoặc đường dẫn Google Maps
  if (/goo\.gl/i.test(s)) { saiTim('Đường dẫn rút gọn không chứa toạ độ. Trong Google Maps, nhấn giữ vào khu đất rồi sao chép dãy số hiện ra.'); return null; } if ((s.match(/\d/g) || []).length < 6) return null;
  try { const d = docChu(s), h = doanHe(d.khu, d.he), k = h.khu[0]; if (!k.diem) return null; const [lo, la] = veWGS(k.diem, chonHe(h)), x = X.ten(X.xa(lo, la)); return { ten: `${so(la, 5)}; ${so(lo, 5)}`, phu: x ? noiTen(x) : 'Ngoài vùng đang hỗ trợ', p: [lo, la], moc: 1, ngoai: !x }; } catch { return null; }
};
const TIM = taoTim(document, { XA, kho: layNoi, toaDo, sai: saiTim, chon(m) {
  if (m.ngoai) return saiTim('Toạ độ này nằm ngoài vùng đang hỗ trợ. ' + CHUA);
  const den = () => { if (m.tinh) return toi(B.tinh(m.tinh)); if (m.p) { if (m.moc) veDiem(...m.p); return toiDiem(m.p, m.moc ? 16.6 : m.diem ? 15.4 : 14.2); } const [a, b, c, d] = X.HX[m.xa].b; toi([[b, a], [d, c]]); };
  S.cap === 've' ? (veDiem(), den()) : doi('ve', { den }); T.xa = m.xa ?? null; B.lai();
} });
const viTri = () => new Promise((ok, hong) => { const e = t => hong(new Error(t)); if (!navigator.geolocation) return e('Trình duyệt này không hỗ trợ định vị.'); navigator.geolocation.getCurrentPosition(p => ok([p.coords.longitude, p.coords.latitude, p.coords.accuracy]), q => e(q.code === 1 ? 'Trình duyệt chưa được phép dùng vị trí. Hãy cho phép trong cài đặt rồi bấm lại.' : 'Chưa lấy được vị trí. Hãy ra chỗ thoáng rồi bấm lại.'), { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 }); });
const cho1 = async (b, f) => { const t = b.lastElementChild || b, cu = t.textContent; if (b.disabled) return; b.disabled = true; t.textContent = 'Đang định vị'; try { await f(); } finally { b.disabled = false; t.textContent = cu; } };
GPS.onclick = () => cho1(GPS, async () => { saiTim(''); try { const [lo, la, r] = await viTri(); if (!coDat(lo, la)) return saiTim('Vị trí hiện tại nằm ngoài vùng đang hỗ trợ. ' + CHUA); if (S.cap !== 've') doi('ve', { den: () => toiDiem([lo, la], 16.6) }); else toiDiem([lo, la], 16.6); veDiem(lo, la, r); } catch (e) { saiTim(e.message); } });

// ---------- tự vẽ ranh ----------
const kho = { doc() { try { return JSON.parse(localStorage.getItem('dau-rung-nhap')); } catch { return null; } }, ghi(v) { try { v ? localStorage.setItem('dau-rung-nhap', JSON.stringify(v)) : localStorage.removeItem('dau-rung-nhap'); } catch { } } };
const nhap = () => { const q = kho.doc(); return q?.ds?.length > 1 && q.ds.every(p => p.length === 2 && p.every(Number.isFinite)) && q.ds.some(p => coDat(...p)) ? q : null; };
let baoVe = ''; const VR = taoVe({ bd, L, B, khiDoi: s => { kho.ghi(s.ds.length ? { ds: s.ds, kin: s.kin } : null); S.loi = baoVe = ''; loi(); } }), GAN = 14.5;
function loiVe() {
  const s = VR.S, n = s.ds.length; if (s.sai) return ['Ranh đang cắt chéo', 'Kéo các chấm tròn về đúng góc đất, theo thứ tự đi vòng quanh khu đất.']; if (n > 2) return [haS(s.S), baoVe || (s.chon >= 0 ? `Đang chọn góc thứ ${s.chon + 1}.` : `${n} góc, chu vi ${so(s.cv)} m. ${s.kin ? 'Kéo chấm tròn để chỉnh góc.' : 'Bấm tiếp góc khác, hoặc kéo chấm tròn để chỉnh.'}`)];
  if (n) return [`Bấm tiếp góc thứ ${n + 1}`, baoVe || (n > 1 ? `Cạnh vừa vẽ dài ${so(s.cv)} m.` : 'Đi lần lượt vòng quanh khu đất.')]; return bd.getZoom() < GAN ? ['Tìm tới khu đất của bạn', baoVe || 'Tìm theo tên, hoặc bấm lên bản đồ để phóng gần.'] : ['Bấm vào góc đất đầu tiên', baoVe || 'Đi lần lượt vòng quanh khu đất.'];
}
const kiemVe = () => { const s = VR.S; if (!s || s.ds.length < 3 || s.sai) return; kiem({ khu: [{ ten: 'Khu đất của bạn', da: [[[...s.ds, s.ds[0]]]], diem: null }], he: HE.wgs, ghi: [] }, null, 've'); };
const themTaiCho = e => cho1(e.currentTarget, async () => { try { const [lo, la, r] = await viTri(); if (S.cap !== 've') return; if (!coDat(lo, la)) { baoVe = 'Vị trí hiện tại nằm ngoài vùng đang hỗ trợ. ' + CHUA; return loi(); } veDiem(lo, la, r); if (r > 30) { baoVe = `Định vị đang sai số khoảng ${so(r)} m. Hãy ra chỗ thoáng rồi bấm lại.`; return loi(); } VR.them([lo, la]); if (bd.getZoom() < 16) toiDiem([lo, la], 17); else bd.panInside([la, lo], { padding: [80, 160] }); baoVe = `Đã thêm góc, sai số khoảng ${so(Math.max(1, r))} m.`; loi(); } catch (q) { baoVe = q.message; loi(); } });
addEventListener('keydown', e => { if (S.cap !== 've' || e.target.closest('input,textarea,dialog')) return; if (e.key === 'Backspace' || e.key === 'Delete' || e.key === 'z' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); if (VR.coLui()) VR.bo(); } else if (e.key === 'Enter' && e.target.tagName !== 'BUTTON') kiemVe(); else if (e.key === 'Escape') VR.S.ds.length ? VR.S.chon >= 0 && VR.bam([0, 0]) : doi('nha'); });

// ---------- kiểm tra khu đất ----------
const haS = s => s >= 1e5 ? so(s / 1e4, 1) + ' ha' : s >= 1e4 ? so(s / 1e4, 2) + ' ha' : so(s) + ' m²', nghi = ms => new Promise(r => setTimeout(r, giam ? 0 : ms));
const TINH_CU = { 108.5: ['Gia Lai', 'Đắk Lắk', 'Đắk Nông', 'Phú Yên', 'Bình Thuận'], 107.5: ['Kon Tum'], 107.75: ['Lâm Đồng', 'Đắk Nông'], 108.25: ['Gia Lai', 'Bình Định'], 108: ['Kon Tum', 'Quảng Ngãi'] }; // theo tỉnh trước 1/7/2025, vì sổ đỏ cũ dùng kinh tuyến trục của tỉnh cũ
const giua = k => { if (k.diem) return k.diem; const r = k.da[0][0], n = r.length - 1; let x = 0, y = 0; for (let i = 0; i < n; i++) { x += r[i][0]; y += r[i][1]; } return [x / n, y / n]; };
const roi = (khu, h) => X.ten(X.xa(...veWGS(giua(khu[0]), h))), noiTen = t => t ? `${t.h}, ${t.t}` : 'Ngoài vùng đang hỗ trợ', noiCau = t => noiTen(t).replace(/^[XPĐ]/, c => c.toLowerCase()); // noiCau: khi tên nằm giữa câu
// file không ghi hệ toạ độ: thử lần lượt, lấy hệ đưa khu đất về đúng tỉnh dùng kinh tuyến trục đó
const chonHe = h => h.ung.find(u => u.cm && u.s === .9999 && TINH_CU[u.cm]?.includes(roi(h.khu, u)?.cu)) || h.ung.find(u => roi(h.khu, u)) || h.ung[0];
const vongTron = ([lo, la], r = 50) => { const [kx, ky] = metDo(la); return Array.from({ length: 33 }, (_, i) => { const a = (i % 32) / 32 * 2 * Math.PI; return [lo + Math.cos(a) * r / kx, la + Math.sin(a) * r / ky]; }); };
function apHe() {
  const n = K.goc.length; K.ds = K.goc.slice(0, 300).map((k, i) => { const p = k.diem && veWGS(k.diem, K.he), da = p ? [[vongTron(p)]] : k.da.map(d => d.map(v => v.map(q => veWGS(q, K.he)))); return { ten: k.ten ? (/^\d+$/.test(k.ten) ? 'Thửa ' : '') + k.ten : n > 1 ? `Khu ${i + 1}` : p ? 'Điểm của bạn' : 'Khu đất của bạn', diem: p, da, S: dienTich(da) }; }).filter(k => k.S > 1);
  if (!K.ds.length) throw Object.assign(new Error('Ranh đọc được có diện tích bằng 0. Hãy kiểm tra lại thứ tự và toạ độ các đỉnh.'), { dan: true });
  if (n > 300) K.ghi.push(`File có ${so(n)} khu, công cụ xét 300 khu đầu.`); if (K.ds.some(k => !k.diem && k.da.some(d => tuCat(d[0])))) K.ghi.push('Ranh tự cắt nhau. Hãy kiểm tra lại thứ tự các đỉnh.');
}
const BUOC = ['Đọc ranh đất', 'Xác định vị trí', 'Đối chiếu dữ liệu rừng'], chonNoi = q => { K.doan = false; kiem(null, q.u); };
function buocKt(i, xongChu) { const o = $('#buoc'); o.hidden = i < 0; if (i < 0) return; if (!i && !xongChu) o.replaceChildren(...BUOC.map(t => E('li', {}, E('i'), E('span', { text: t })))); const l = o.children[i]; if (xongChu) { l.className = 'xong'; l.lastChild.textContent = xongChu; } else l.className = 'dang'; }
async function nhanTep(fs) { if (!fs?.length) return; let d; try { d = await docFile(fs); } catch (e) { return veLoi(e); } kiem(d); }
// có lỗi thì về chỗ người dùng vừa đứng: đang vẽ thì mở lại bản vẽ, còn lại về trang đầu
function veLoi(e) { if (!e.dan) console.error(e); const t = e.dan ? e.message : 'Có lỗi khi đọc file này. Hãy thử lưu lại ở định dạng khác, như KML hoặc GeoJSON.', q = K?.tu === 've' && nhap(); q ? doi('ve', { ...q, loi: t }) : doi('nha', { loi: t }); }
const vuonMau = () => kiem({ khu: [{ ten: 'Vườn mẫu', da: [[F.og]], diem: null }], he: HE.wgs, ghi: [] }, null, 'mau');
async function kiem(d, giuHe, tu = 'tep') {
  const luot = ++luotKt; dung(); let h; try { h = giuHe ? { khu: K.goc, ung: K.ung } : doanHe(d.khu, d.he); } catch (e) { return veLoi(e); }
  K = { goc: h.khu, ung: h.ung, tu: giuHe ? K.tu : tu, doan: giuHe ? K.doan : !d.he && !h.ung[0].geo && h.ung.length > 1, he: giuHe || chonHe(h), ghi: [...(giuHe ? K.ghi0 : d.ghi)], i: null, xong: false }; K.ghi0 = [...K.ghi]; S.loi = ''; bd.closePopup(); if (T.so) soSanh(false);
  try { apHe(); } catch (e) { return veLoi(e); }
  VR.tat(); TIM.xoa(); veDiem(); S.cap = 'dat'; S.tinh = ''; T.xa = null; TD = TV; giaoDien(); ghiHash(K.tu === 'mau' ? 'vi-du' : 'ket-qua', K.tu === 'link'); datNam(2025, 1); buocKt(0); veKhu(); nhan(); if (hep()) scrollTo({ top: 0, behavior: giam ? 'auto' : 'smooth' });
  const kn = K.ds.length, tong = cong(K.ds.map(k => k.S));
  try {
    await nghi(260); if (luot !== luotKt) return;
    if (K.doan) { // cùng một cặp X, Y có thể rơi vào vài nơi tuỳ kinh tuyến trục: hỏi theo tên xã, vì người có đất biết đất mình ở đâu
      const m = new Map(); for (const u of [K.he, ...K.ung]) { const t = u.s === .9999 && roi(K.goc, u); if (t && !m.has(noiTen(t))) m.set(noiTen(t), u); }
      if (m.size > 1) { K.hoi = [...m].map(([t, u]) => ({ t, u, p: veWGS(giua(K.goc[0]), u) })); buocKt(-1); veKhu(); loi(); toi(bien(K.hoi.map(q => q.p)).pad(.7), 1.1, 11.5); return; }
    }
    buocKt(0, K.ds.every(k => k.diem) ? `Đã đọc ${kn} điểm` : `Đã đọc ${kn > 1 ? kn + ' khu, tổng ' : 'ranh, '}${haS(tong)}`); buocKt(1); toi(khungKhu(), 1.2);
    const cho = nghi(500); for (const k of K.ds) { k.r = await X.xet(k.da); if (luot !== luotKt) return; } await cho; if (luot !== luotKt) return;
    const vao = K.ds.filter(k => k.r.c !== 'ngoai'); K.ngoai = !vao.length; const noi = [...new Set(vao.map(k => noiCau(k.r.hu[0])))];
    if (!K.ngoai) { buocKt(1, noi.length > 2 ? `Khu đất nằm ở ${noi.length} xã, phường` : `Khu đất ở ${noi.join(' và ')}`); buocKt(2); await nghi(420); if (luot !== luotKt) return; }
    K.tk = { rung: cong(vao.map(k => k.r.rungHa)), mat: [...Array(25).keys()].map(i => cong(vao.map(k => k.r.mat[i]))), matrung: [20, 21, 22, 23, 24].map(i => cong(vao.map(k => k.r.matR[i]))) };
  } catch (e) { if (luot === luotKt) veLoi(e); return; }
  K.xong = true; buocKt(-1); chonKhu(kn === 1 ? 0 : null, 1);
}
// vùng cần nhìn: khu đang chọn, cả danh sách, hoặc cả 4 tỉnh kèm khu nằm ngoài
function khungKhu() {
  const tr = K.ds.filter(k => { const [x, y] = giua(k); return B.vung.contains([y, x]); }), b = bien((K.i != null ? [K.ds[K.i]] : tr.length ? tr : K.ds).flatMap(k => k.da.flatMap(d => d[0]))), ngoai = K.ngoai || K.i != null && K.ds[K.i].r?.c === 'ngoai', gan = L.latLngBounds([[8.8, 103.4], [18.2, 113]]); if (ngoai) return gan.contains(b) ? L.latLngBounds(B.vung.getSouthWest(), B.vung.getNorthEast()).extend(b) : B.vung;
  return gan.intersects(b) ? b.pad(K.i != null || K.ds.length < 2 ? .16 : .12) : B.vung;
}
function chonKhu(i, ms = 1) {
  K.i = i; const r = i != null && K.ds[i].r; TD = K.ngoai || r?.c === 'ngoai' ? TV : i != null && K.ds.length > 1 ? { rung: r.rungHa, mat: r.mat, matrung: r.matR.slice(20) } : K.tk;
  giaoDien(); datNam(2025, 1); veKhu(); nhan(); toi(khungKhu(), ms); if (r?.sau > 0) soSanh(true); // có mất rừng sau mốc thì mở sẵn hai ảnh cạnh nhau
}
const lopKhu = L.layerGroup().addTo(bd);
function veKhu() {
  lopKhu.clearLayers(); B.datKhu(null); if (!K?.ds) return; const nhanK = (la, lo, t, mau, f) => { const e = E(f ? 'button' : 'div', { class: 'ten-khu' }), i = E('i'); i.style.background = mau; e.append(i, t); if (f) e.onclick = f; B.nhan(e, lo, la).addTo(lopKhu); };
  if (K.hoi) return K.hoi.forEach(q => nhanK(q.p[1], q.p[0], q.t, '#64796B', () => chonNoi(q)));
  const nhieu = K.ds.length > 1, chon = K.i != null ? [K.ds[K.i]] : K.ds;
  B.datKhu({ toi: (K.i != null || !nhieu) && K.xong && chon[0].r.c !== 'ngoai' ? .34 : 0, ds: K.ds.map((k, i) => ({ vong: k.da.flat(), mo: K.i != null && K.i !== i, mau: K.xong ? MR[k.r.c] : '#FFFFFF' })) });
  if (nhieu && K.xong) K.ds.forEach((k, i) => L.polygon(k.da.map(d => d.map(dao)), { stroke: false, fillOpacity: 0, bubblingMouseEvents: false }).on('click', () => chonKhu(i)).addTo(lopKhu)); // chỉ để bấm, hình do B.datKhu vẽ
  if (nhieu && K.i == null) K.ds.forEach((k, i) => { const [x, y] = giua(k), m = K.xong ? MR[k.r.c] : '#fff'; if (K.ds.length <= 6) nhanK(y, x, k.ten, m, K.xong && (() => chonKhu(i))); else L.circleMarker([y, x], { radius: 7, color: '#fff', weight: 2, fillColor: m, fillOpacity: 1, bubblingMouseEvents: false }).bindTooltip(k.ten, { direction: 'top', offset: [0, -8] }).on('click', () => K?.xong && chonKhu(i)).addTo(lopKhu); });
  else if (K.ngoai || chon[0].r?.c === 'ngoai') { const [x, y] = giua(chon[0]); nhanK(y, x, chon[0].ten, MR.ngoai); }
}
// lời kết luận
const CUA = n => n.length > 2 ? `${n[0]}-${n[n.length - 1]}` : n.join(' và ');
function loiDat() {
  if (K?.hoi) return ['Khu đất ở nơi nào?', 'Toạ độ X, Y chưa kèm kinh tuyến trục nên có thể rơi vào các nơi dưới đây.'];
  if (!K?.xong) return ['Đang kiểm tra khu đất', '']; const n = K.ds.length;
  if (n > 1 && K.i == null) {
    const d = c => K.ds.filter(k => k.r.c === c).length, [a, b, t, g] = ['cao', 'vua', 'thap', 'ngoai'].map(d), con = [a && `${a} khu rủi ro cao`, b && `${b} khu cần xác minh`, t && `${t} khu rủi ro thấp`, g && `${g} khu ngoài vùng đang hỗ trợ`].filter(Boolean).join(', ');
    return [g === n ? `Cả ${n} khu nằm ngoài vùng đang hỗ trợ` : a ? `${a === n ? 'Cả ' + n : a + ' trong ' + n} khu có rủi ro cao` : b ? `${b === n ? 'Cả ' + n : b + ' trong ' + n} khu cần xác minh` : `${t === n ? 'Cả ' + n + ' khu đều' : t + ' khu'} rủi ro thấp`, g === n ? CHUA : (con.includes(',') ? `Gồm ${con}. ` : '') + 'Chọn từng khu để xem chi tiết.'];
  }
  const k = K.ds[K.i ?? 0], r = k.r; if (r.c === 'ngoai') return [k.diem ? 'Điểm này nằm ngoài vùng đang hỗ trợ' : 'Khu đất nằm ngoài vùng đang hỗ trợ', CHUA];
  const phan = r.trong < .98 ? ` ${so((1 - r.trong) * 100)}% diện tích nằm ngoài vùng đang hỗ trợ, chưa được xét.` : '', sau = haS(r.sau * 1e4), rg = haS(r.rungHa * 1e4);
  if (r.c === 'cao') return [`Rủi ro cao: ${sau} rừng mất tán cây sau 2020`, `Ghi nhận trong ${r.nam.length > 1 ? 'các năm' : 'năm'} ${CUA(r.nam)}. EUDR không chấp nhận nông sản trồng trên đất mất rừng sau ngày 31/12/2020. Cần xác minh tại thực địa trước khi kết luận.${phan}`];
  if (r.c === 'vua') return r.sau > 0 ? [`Cần xác minh: ${sau} rừng mất tán cây sau 2020`, `Diện tích này dưới ngưỡng rủi ro cao và có thể do sai số của ảnh vệ tinh. Nên kiểm tra tại thực địa.${phan}`]
    : r.rungHa >= NGUONG.haRung || r.rung >= NGUONG.tyLe * 100 ? [`Cần xác minh: ${rg} là rừng năm 2020`, `Chưa ghi nhận mất tán cây sau 2020. Nếu đúng là rừng thì cần giữ nguyên, vì EUDR không chấp nhận nông sản trồng trên đất chuyển đổi từ rừng sau mốc này.${phan}`] : ['Cần xác minh: các bộ dữ liệu chưa thống nhất', `ForTy ghi nhận ${so(r.forty)}% khu đất là rừng năm 2020, GFC2020 và TMF thì không. Nên đối chiếu với ảnh cũ hoặc giấy tờ đất.${phan}`];
  return ['Rủi ro thấp: không ghi nhận mất rừng sau 2020', `${r.rung < .05 && r.forty < .05 ? 'Cả ba bộ dữ liệu đều không ghi nhận rừng năm 2020 trong khu đất.' : `Rừng năm 2020 chiếm ${so(Math.max(r.rung, .1), 1)}% diện tích, dưới ngưỡng xét.`} Đây là kết quả sàng lọc, không thay cho chứng nhận.${phan}`];
}
function benDat(them) {
  const nhieu = K.ds.length > 1, k = K.ds[K.i ?? 0], tenTep = k => slug(k.ten).slice(0, 40) || 'khu-dat', luu = t => E('p', { class: 'luu', text: t });
  const heChon = () => { if (K.ung.length < 2 || K.he.geo) return E('dd', { text: K.he.t }); const s = E('select', { 'aria-label': 'Hệ toạ độ', onchange: e => kiem(null, K.ung[+e.target.value]) }); K.ung.forEach((u, i) => { const o = E('option', { value: i, text: `${u.t.replace('VN-2000, kinh tuyến trục', 'VN-2000,')}, ${noiTen(roi(K.goc, u))}` }); o.selected = u.k === K.he.k; s.append(o); }); return E('dd', {}, s); };
  const ghi = () => { if (K.doan) them(luu('File không ghi hệ toạ độ. Nếu vị trí bị lệch, hãy chọn hệ khác ở trên.')); K.ghi.forEach(t => them(luu(t))); };
  if (nhieu && K.i == null) {
    them(E('h2', { text: `${K.ds.length} khu đất, ${haS(cong(K.ds.map(z => z.S)))}` })); const u = E('div', { class: 'dskhu' }), hang = { cao: 0, vua: 1, thap: 2, ngoai: 3 }, chu = { cao: 'Rủi ro cao', vua: 'Cần xác minh', thap: 'Rủi ro thấp', ngoai: 'Ngoài vùng đang hỗ trợ' };
    K.ds.map((z, i) => [z, i]).sort((a, b) => hang[a[0].r.c] - hang[b[0].r.c] || a[1] - b[1]).forEach(([z, i]) => { const c = E('i'); c.style.background = MR[z.r.c]; u.append(E('button', { onclick: () => chonKhu(i) }, c, E('span', { text: z.ten }), E('small', { text: `${chu[z.r.c]}, ${haS(z.S)}` }))); }); them(u);
    if (!K.he.geo) them(E('dl', { class: 'so' }, E('dt', { text: 'Hệ toạ độ' }), heChon())); ghi(); them(khoiLuu(K.ds.map(z => ({ ...z, noi: z.r.hu[0] ? noiTen(z.r.hu[0]) : '' })), 'cac-khu')); return;
  }
  const r = k.r, [lo, la] = giua(k), noi = r.hu[0] ? noiTen(r.hu[0]) : ''; them(E('h2', { text: k.ten }));
  them(E('p', { class: 'tom', text: dinh(`${k.diem ? 'Bán kính 50 m quanh điểm' : haS(k.S)}, ${r.c === 'ngoai' ? `tại ${la.toFixed(5)}, ${lo.toFixed(5)}` : noiCau(r.hu[0])}`) })); if (!K.he.geo) them(E('dl', { class: 'so' }, E('dt', { text: 'Hệ toạ độ' }), heChon())); ghi();
  if (r.c === 'ngoai') { if (!K.he.geo || K.tu === 'tep') them(luu('Nếu khu đất thật ra nằm trong 4 tỉnh trên, hãy kiểm tra lại hệ toạ độ hoặc thứ tự cột X, Y.')); return them(khoiLuu([{ ...k, noi: '' }], tenTep(k))); }
  const bg = (t, ds) => { const u = E('ul', { class: 'bd5' }); for (const [a, b, m] of ds) u.append(E('li', {}, E('span', { text: a }), E('b', { text: b, ...(m && { class: m }) }))); them(E('h3', { text: t }), u); }, pt = q => so(q, q < 10 ? 1 : 0) + '%';
  them(E('h3', { text: 'Tỷ lệ rừng năm 2020' }), E('div', { class: 'ba' }, ...[['GFC2020', r.gfc], ['TMF', r.tmf], ['ForTy', r.forty]].map(([a, q]) => E('div', {}, E('b', { text: pt(q) }), E('span', { text: a }))))); if (r.cay > 1) them(E('ul', { class: 'bd5' }, E('li', {}, E('span', { text: 'Cây lâu năm, theo ForTy' }), E('b', { text: pt(r.cay) }))));
  bg('Mất tán cây 2021-2025', [['Trên đất rừng', r.sau > 0 ? haS(r.sau * 1e4) : 'Không', r.sau > 0 && 'do'], ['Trên đất khác', r.sauKhac > .005 ? haS(r.sauKhac * 1e4) : 'Không']]);
  them(khoiLuu([{ ...k, noi }], tenTep(k)));
}

// ---------- chọn file, kéo thả, nhập toạ độ ----------
$('#tep').onchange = e => { const f = [...e.target.files]; e.target.value = ''; nhanTep(f); };
let vaoRa = 0; const coTep = e => [...(e.dataTransfer?.types || [])].includes('Files'), tha = v => $('#tha').classList.toggle('hien', v);
addEventListener('dragenter', e => { if (coTep(e)) { e.preventDefault(); vaoRa++; tha(true); } }); addEventListener('dragover', e => { if (coTep(e)) e.preventDefault(); }); addEventListener('dragleave', e => { if (coTep(e) && --vaoRa <= 0) { vaoRa = 0; tha(false); } });
addEventListener('drop', e => { if (!coTep(e)) return; e.preventDefault(); vaoRa = 0; tha(false); $('#dan').open && $('#dan').close(); nhanTep([...e.dataTransfer.files]); });
const moDan = () => { $('#dan').showModal(); $('#o-dan').focus(); docThu(); };
let ketDan = null; function docThu() { const t = $('#o-dan').value, m = $('#dan-kq'); ketDan = null; m.className = ''; if (!t.trim()) { m.textContent = ''; return; } try { const d = docChu(t), h = doanHe(d.khu, d.he), he = chonHe(h), n = h.khu.length, k = h.khu[0]; ketDan = d; m.className = 'duoc'; m.textContent = k.diem ? n > 2 ? `${n} điểm rời` : `${n} điểm. Cần từ 3 góc để thành ranh đất.` : `${n > 1 ? n + ' khu' : k.da[0][0].length - 1 + ' góc'}, ${haS(cong(h.khu.map(z => dienTich(z.da.map(a => a.map(v => v.map(p => veWGS(p, he))))))))}, ${he.geo ? 'vĩ độ và kinh độ' : he.t.split(',')[0]}`; } catch (e) { m.textContent = e.dan ? e.message : 'Chưa đọc được toạ độ.'; m.className = 'sai'; } }
$('#o-dan').oninput = docThu; $('#f-dan').onsubmit = e => { e.preventDefault(); docThu(); if (ketDan) { $('#dan').close(); kiem(ketDan); } };

// ---------- so hai ảnh, tắt màu, ngày ảnh ----------
const S2 = { 20: 'Ảnh Sentinel-2, 11/2020 đến 4/2021', 26: 'Ảnh Sentinel-2, 12/2025 đến 4/2026' }, coFlycam = () => bd.getZoom() > 12.6 && bd.getBounds().intersects([[F.b[1], F.b[0]], [F.b[3], F.b[2]]]);
const ngayEsri = ds => { const d = ds.map(v => `${+v.slice(6)}/${+v.slice(4, 6)}/${v.slice(0, 4)}`); return d.length > 1 ? `chụp ${d[0]} đến ${d[d.length - 1]}` : d.length ? `ngày ${d[0]}` : ''; };
function ghiNgay() {
  const y = S.nam, t = $('#ngay'), e = B.esri, tr = e(2020), ph = e(2026), fl = coFlycam(), n = S.cap === 've' ? ph : e(y), coE = T.so ? tr || ph : n;
  t.replaceChildren(T.so ? `Trái: ${tr ? 'Esri ' + ngayEsri(tr) : 'Sentinel-2, cuối 2020'}. Phải: ${fl ? 'flycam, 9/2026' : ph ? 'Esri ' + ngayEsri(ph) : 'Sentinel-2, đầu 2026'}` : n ? `Ảnh Esri ${ngayEsri(n)}`.trim() : y > 2020 && fl ? 'Ảnh flycam 9/2026, xung quanh là Sentinel-2' : S2[y > 2020 ? 26 : 20]);
  const thang = ds => { const m = v => `${+v.slice(4, 6)}/${v.slice(0, 4)}`, a = m(ds[0]), b = m(ds[ds.length - 1]); return a === b ? 'Tháng ' + a : `${a} đến ${b}`; }; $('#tach .tr').textContent = tr?.length ? thang(tr) : 'Cuối 2020'; $('#tach .ph').textContent = fl ? 'Tháng 9/2026' : ph?.length ? thang(ph) : 'Đầu 2026';
  if (coE) t.append(E('small', { text: 'Powered by Esri. Nguồn ảnh: ' + B.nguonEsri(), title: B.nguonEsri() })); // Esri bắt buộc ghi tên ngay trên bản đồ
}
bd.on('moveend', ghiNgay);
function soSanh(v) { T.so = v; dung(); $('#so').setAttribute('aria-pressed', v); $('#so span').textContent = v ? 'Tắt so sánh' : 'So ảnh trước và sau 2020'; $('#tach').hidden = !v; document.body.classList.toggle('dang-so', v); if (v) { const k = khung(); datTach((k[0] + k[2]) / 2 / $('#san').clientWidth); } ghiNgay(); B.lai(); }
function datTach(v) { const w = $('#san').clientWidth, k = khung(); T.tach = kep(v, (k[0] + 24) / w, (k[2] - 24) / w); const e = $('#tach'); e.style.left = T.tach * 100 + '%'; e.setAttribute('aria-valuenow', Math.round((T.tach * w - k[0]) / (k[2] - k[0]) * 100)); if (T.so) B.lai(); }
$('#so').onclick = () => { if (!T.so && S.nam < 2025) datNam(2025); soSanh(!T.so); };
$('#mau').onclick = () => { T.mau = !T.mau; $('#mau').setAttribute('aria-pressed', !T.mau); $('#mau').textContent = T.mau ? 'Tắt màu rừng' : 'Bật màu rừng'; B.lai(); };
{ const k = $('#tach'); k.onpointerdown = e => { e.preventDefault(); k.setPointerCapture(e.pointerId); k.focus({ preventScroll: true }); k.onpointermove = q => { const r = $('#san').getBoundingClientRect(); datTach((q.clientX - r.left) / r.width); }; }; k.onpointerup = k.onpointercancel = () => { k.onpointermove = null; }; k.onkeydown = e => { const d = { ArrowLeft: -.02, ArrowRight: .02 }[e.key]; if (d) { e.preventDefault(); datTach(T.tach + d); } }; }

// ---------- kéo, phóng, bấm ----------
const trong = (p, r) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > p[1]) !== (r[j][1] > p[1]) && p[0] < (r[j][0] - r[i][0]) * (p[1] - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c; };
bd.on('click', e => {
  const l = [e.latlng.lng, e.latlng.lat], z = bd.getZoom(), gan = () => toiDiem(l, Math.min(16.5, Math.max(z + 2.4, z > 11 ? 15 : 12)), 1); if (K && (!K.xong || K.hoi) || !coDat(...l)) return; saiTim(''); // ngoài 4 tỉnh thì bấm không có tác dụng
  if (S.cap === 'nha') return doi('ve', { den: gan }); if (S.cap === 've') return z < GAN && !VR.S.ds.length ? gan() : VR.bam(l); // còn xa thì phóng gần trước, tới gần mới đặt góc
  if (S.cap === 'dat') { const i = K.ds.findIndex(k => k.da.some(d => trong(l, d[0]))); if (i >= 0 && i !== K.i && K.ds.length > 1) return chonKhu(i); }
  if (S.cap === 'vung') { const n = Object.keys(V.ranh).find(n => V.ranh[n].some(q => trong(l, q))); if (n && z < Math.min(9, mucVua(B.tinh(n)) - .3)) return doi('tinh', { tinh: n }); } tra(...l);
});
{ const d = bd.doubleClickZoom, f = d._onDoubleClick; d.disable(); d._onDoubleClick = function (e) { if (coDat(e.latlng.lng, e.latlng.lat)) f.call(this, e); }; d.enable(); }
if (!cham) bd.on('mousemove', e => $('#ban-do').classList.toggle('ngoai', !coDat(e.latlng.lng, e.latlng.lat)));
$('#zin').onclick = () => bd.zoomIn(1); $('#zout').onclick = () => bd.zoomOut(1); $('#zhome').onclick = () => { T.xa = null; if (S.cap === 'tinh') ben(); nhan(); toi(K?.hoi ? bien(K.hoi.map(q => q.p)).pad(.7) : goc(), .9); };
L.control.scale({ imperial: false, position: 'bottomright', maxWidth: 90 }).addTo(bd);

// ---------- mở trang, nút lùi của trình duyệt ----------
function moTheo(h, ms) {
  const im = { im: true, ms }, r = h.startsWith('ranh=') && giaiRanh(h.slice(5)); if (r) return kiem({ khu: [{ ten: 'Khu đất', da: [[[...r, r[0]]]], diem: null }], he: HE.wgs, ghi: [] }, null, 'link'); if (h.startsWith('ranh=')) return doi('nha', { ...im, loi: 'Đường dẫn bị thiếu nên không đọc được ranh đất.' });
  if (h === 'vi-du' || h === 'vuon') return vuonMau(); if (h === 've') return doi('ve', { ...im, ...nhap() }); if (h === 'so-lieu') return doi('vung', im); const t = XA.tinh.find(t => h === 'so-lieu/' + slug(t) || h === 'gia-lai' && t === 'Gia Lai'); t ? doi('tinh', { ...im, tinh: t }) : doi('nha', im);
}
const doc = () => { let h = location.hash.slice(1); try { h = decodeURIComponent(h); } catch { } return h; }, theo = () => { const h = doc(); if (h === diaChi) return; diaChi = h; moTheo(h); };
await (document.fonts?.ready ?? 0); const xaNhat = () => bd.setMinZoom(Math.max(4, mucVua(B.vung) - .7)); bd.fitBounds(B.vung, { animate: false }); diaChi = doc(); moTheo(diaChi, 0); xaNhat(); bieuDo();
new ResizeObserver(() => { if (!doCo()) return; xepNut(); xaNhat(); if (T.so) datTach(T.tach); if (S.cap !== 've' && !K?.hoi) toi(goc(), 0); }).observe($('#san'));
new ResizeObserver(bieuDo).observe($('.truc')); addEventListener('popstate', theo); addEventListener('hashchange', theo);
$('#cho').classList.add('xong'); setTimeout(() => $('#cho').remove(), 700); document.body.dataset.san = '1'; setTimeout(() => { B.doc('v26.webp'); B.lai(); }, 1500);
