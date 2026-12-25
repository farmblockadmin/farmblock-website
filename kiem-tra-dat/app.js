import { docFile, docChu, doanHe, veWGS, dienTich, metDo, tuCat, HE } from './doc-ranh.js';
import { taoXet, NGUONG } from './xet-rung.js';
import { taoBanDo } from './ban-do.js';
import { MA } from './esri.js';
const $ = s => document.querySelector(s), so = (n, d = 0) => Number(n).toLocaleString('vi-VN', { maximumFractionDigits: d });
const tron = n => n >= 1e5 ? Math.round(n / 1e3) * 1e3 : n >= 1e3 ? Math.round(n / 100) * 100 : Math.round(n), kep = (v, a, b) => Math.min(b, Math.max(a, v)), cong = a => a.reduce((x, y) => x + y, 0);
const giam = matchMedia('(prefers-reduced-motion:reduce)').matches, hep = () => innerWidth <= 900;
const E = (t, a = {}, ...c) => { const e = document.createElement(t); for (const k in a) k === 'text' ? e.textContent = a[k] : k.startsWith('on') ? e.addEventListener(k.slice(2), a[k]) : e.setAttribute(k, a[k]); e.append(...c); return e; };

const MAU = { rung: '#2C6B3F', dat: '#DB8A2C', do: '#CF3A1E' };

// ---------- dữ liệu và bản đồ ----------
let xong = 0; const buoc = p => p.then(r => { xong++; $('#cho i b').style.width = xong / 3 * 100 + '%'; return r; });
const anh = f => new Promise((ok, loi) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => loi(f); i.src = 'data/' + f; });
const diemAnh = i => { const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(i, 0, 0); return g.getImageData(0, 0, c.width, c.height).data; };
const json = f => fetch('data/' + f).then(r => { if (!r.ok) throw f; return r.json(); });
const [V, F, XA] = await Promise.all([buoc(json('vung.json')), buoc(json('vuon.json')), buoc(json('xa.json'))]).catch(() => { $('#cho p').textContent = 'Chưa tải được bản đồ. Hãy kiểm tra mạng rồi mở lại trang.'; throw 0; });
// ảnh Esri chỉ chạy khi trang nằm trên farmblock.vn, đúng nơi mã được cấp
const maEsri = /(^|\.)farmblock\.vn$/.test(location.hostname) ? MA : '';
const X = taoXet(V, f => anh(f).then(diemAnh), XA), B = taoBanDo($('#ban-do'), V, X, F, XA, { ma: maEsri, khiDoi: () => { ghiNgay(); if (S.cap === 'vuon') loi(); } }), { bd, L, T, dao } = B;
const BON = 'Gia Lai, Đắk Lắk, Lâm Đồng và Quảng Ngãi', XGL = XA.xa.map((x, i) => ({ n: x.n.replace(/^\S+ /, ''), i, mat: x.s[1], t: x.t })).filter(x => !x.t).sort((a, b) => b.mat - a.mat);

// ---------- trạng thái ----------
const S = { cap: 'tay-nguyen', nam: 2020, diem: null, mo: true, loi: '' }, tong = k => Object.values(V.tk).reduce((q, t) => q + t[k], 0);
const TK = { 'gia-lai': V.tk['Gia Lai'], 'tay-nguyen': { rung: tong('rung'), mat: V.tk['Gia Lai'].mat.map((_, i) => cong(Object.values(V.tk).map(t => t.mat[i]))), matrung: V.tk['Gia Lai'].matrung.map((_, i) => cong(Object.values(V.tk).map(t => t.matrung[i]))) } };
const truc = () => S.cap === 'vuon' ? [1990, 2026] : [2001, 2025];
// K: { goc khu gốc trong file, ung các hệ toạ độ có thể, he hệ đang dùng, ds [{ ten, da, diem, S, r }], i khu đang xem, ghi, xong, ngoai, hoi }
let K = null, luotKt = 0;
// vùng trống giữa các bảng, tính bằng điểm ảnh trong khung bản đồ
function khung() {
  const r = $('#san').getBoundingClientRect(); if (hep()) return [14, $('header').getBoundingClientRect().height + 10, r.width - 14, r.height - (S.cap === 'dat' && K?.xong ? 114 : 56)];
  const l = $('#loi').getBoundingClientRect(), b = $('#ben').hidden ? { left: r.width - 370 } : $('#ben').getBoundingClientRect(), g = $('#tg').getBoundingClientRect(); return [l.right + (S.cap === 'gia-lai' || S.cap === 'vuon' ? -20 : 10), 88, b.left - 26, g.top - (S.cap === 'gia-lai' ? 44 : 20)];
}
const toi = (b, ms = 1.2, z = 17) => { bd.stop(); const r = $('#san').getBoundingClientRect(), k = khung(), o = { paddingTopLeft: [k[0], k[1]], paddingBottomRight: [r.width - k[2], r.height - k[3]], maxZoom: z }; giam || !ms ? bd.fitBounds(b, { ...o, animate: false }) : bd.flyToBounds(b, { ...o, duration: ms, easeLinearity: .3 }); };
const mucVua = b => bd.getBoundsZoom(b, false, L.point(...(k => [$('#san').clientWidth - k[2] + k[0], $('#san').clientHeight - k[3] + k[1]])(khung()))); // mức phóng để khung b vừa vùng trống
const bien = ds => L.latLngBounds(ds.map(([x, y]) => [y, x])), quanhDiem = ([lo, la], d) => bien([[lo - d, la - d], [lo + d, la + d]]);
const goc = c => c === 'dat' ? khungKhu() : c === 'vuon' ? bien(F.og).pad(.12) : c === 'gia-lai' ? B.tinh('Gia Lai') : B.vung;

function loi() {
  const y = S.nam, v = S.cap === 'vuon', ten = S.cap === 'gia-lai' ? 'Gia Lai' : '4 tỉnh', k = TK[S.cap]; let h, p;
  if (S.cap === 'dat') [h, p] = loiDat();
  else if (S.cap === 'tay-nguyen' && S.mo) { h = 'Đất của bạn có mất rừng sau năm 2020 không?'; p = 'Đưa ranh đất vào, trang sẽ đối chiếu với bản đồ rừng tại mốc EUDR 31/12/2020. Hiện áp dụng cho ' + BON + '.'; }
  else if (v) {
    if (y >= 2020) { h = y === 2020 ? 'Tại mốc 2020, trong vườn không có rừng' : 'Cả vườn không nằm trên rừng năm 2020'; p = 'Năm bản đồ rừng cho cùng kết quả. Từ sau mốc đến 2025 trong vườn cũng không mất cây.'; }
    else if (F.tmf[y] > .05) { h = `Năm ${y}, trong vườn còn ${so(F.tmf[y], 1)} ha rừng`; p = 'Phần rừng này hết vào năm 2009, trước mốc EUDR hơn mười năm.'; }
    else { h = y < 2013 ? 'Rừng trong vườn đã hết từ năm 2009' : 'Vườn không còn mất cây từ năm 2013'; p = F.mat[y] > 0 ? `Trong năm ${y} có ${so(F.mat[y], 1)} ha mất cây, vẫn trước mốc.` : 'Lần mất cây cuối cùng là năm 2012, trước mốc EUDR tám năm.'; }
  } else if (y < 2020) { h = `Từ 2001 đến ${y}, ${ten} mất ${so(tron(cong(k.mat.slice(0, y - 2000))))} ha cây`; if (y === 2001) h = `Năm 2001, ${ten} mất ${so(tron(k.mat[0]))} ha cây`; p = 'Mất trước ngày 31/12/2020 thì không bị EUDR xét. Vùng cam là nơi mất cây trong năm đang xem.'; }
  else if (y === 2020) { h = `${ten} có ${so(tron(k.rung))} ha rừng tại mốc 2020`; p = 'EUDR lấy ngày 31/12/2020 làm mốc. Cà phê trồng trên đất mất rừng sau ngày này không được bán vào châu Âu.'; }
  else { const m = cong(k.matrung.slice(0, y - 2020)); h = `Sau mốc, ${so(tron(m))} ha rừng ở ${ten} đã mất cây`; p = `Bằng ${so(m / k.rung * 100, 1)}% rừng năm 2020, gồm cả rừng trồng đến kỳ khai thác. Vùng đỏ là nơi cần xem kỹ trước khi mua cà phê.`; }
  const dinh = t => t.replace(/Gia Lai|Ia Ko|Đắk Lắk|Lâm Đồng|Quảng Ngãi|4 tỉnh|Tây Nguyên|EUDR xét|(\d) (ha|m²)/g, m => m.replace(' ', '\u00a0')); $('#h1').textContent = dinh(h); $('#phu').textContent = dinh(p); $('#loi').classList.toggle('mo', S.cap === 'tay-nguyen' && S.mo);
  document.body.classList.toggle('dang', S.cap === 'dat' && !K?.xong); nut(); $('#nam').textContent = y; const a = v && anhNam(y);
  $('#namphu').textContent = v ? (a.y === 2026 ? 'Ảnh flycam, 9/2026' : B.esri(y) ? `Ảnh Esri ${ngayEsri(B.esri(y))}` : `Ảnh ${a.n} ngày ${a.d}`) : S.cap === 'dat' && K?.xong && !K.ngoai && K.ds[K.i ?? 0].r.c !== 'ngoai' ? (k.mat[y - 2001] > .005 ? `Mất ${haS(k.mat[y - 2001] * 1e4)} cây` : 'Không mất cây') : y === 2020 ? 'Mốc của EUDR' : `Mất ${so(tron(k.mat[y - 2001]))} ha cây`;
}
// các nút dưới lời: việc chính luôn là đưa ranh đất vào
function nut() {
  const n = $('#nut'), c = S.cap, B = (t, f, cl = 'vien') => E('button', { class: cl, text: t, onclick: f }), tep = () => $('#tep').click(), key = [c, S.mo, S.loi, K?.xong, K?.i, K?.ds?.length, K?.ngoai, K?.hoi?.length].join(); if (n.dataset.k === key) return; n.dataset.k = key; n.replaceChildren();
  if (c === 'dat') { if (K?.hoi) return n.append(...K.hoi.map(q => E('button', { class: 'noi', onclick: () => chonNoi(q) }, q.t, E('small', { text: 'Kinh tuyến trục ' + q.u.t.split(' ').pop() }))), B('Không phải những nơi này', () => veLoi(Object.assign(new Error('Khu đất có thể nằm ngoài vùng hỗ trợ. Giai đoạn này mới kiểm tra được ' + BON + ', khu vực khác sẽ mở ở giai đoạn sau.'), { dan: true })), 'chu')); if (!K?.xong) return; if (K.ds.length > 1 && K.i != null) n.append(B(`Xem lại cả ${K.ds.length} khu`, () => chonKhu(null), 'chinh'), B('Kiểm tra đất khác', () => doi('tay-nguyen'))); else n.append(B('Kiểm tra đất khác', () => doi('tay-nguyen'), 'chinh')); return; }
  if (c !== 'tay-nguyen') return n.append(B('Kiểm tra đất của bạn', () => doi('tay-nguyen'), 'chinh'), c === 'gia-lai' ? B('Xem vườn Ia Ko', () => doi('vuon')) : B('Quay lại Gia Lai', () => doi('gia-lai')));
  n.append(B('Chọn file ranh đất', tep, 'chinh'), B('Dán toạ độ', moDan)); if (S.loi) n.append(E('p', { class: 'hong', role: 'alert', text: S.loi }));
  n.append(E('p', { class: 'nho' }, 'Nhận KML, KMZ, GeoJSON, Shapefile, GPX, XML, DXF, Excel, CSV. File được đọc ngay trên máy bạn, không gửi đi đâu. ', E('button', { text: 'Thử với ranh vườn Ia Ko', onclick: () => kiem({ khu: [{ ten: 'Vườn Ia Ko', da: [[F.og]], diem: null }], he: HE.wgs, ghi: [] }) })));
}
const anhNam = B.anhVuon;

// ---------- biểu đồ năm ----------
const NS = 'http://www.w3.org/2000/svg', el = (t, a, x) => { const e = document.createElementNS(NS, t); for (const k in a) e.setAttribute(k, a[k]); if (x != null) e.textContent = x; $('#bd').append(e); return e; };
function bieuDo() {
  const g = $('#bd'), w = g.clientWidth, h = g.clientHeight; if (!w) return; g.replaceChildren(); g.setAttribute('viewBox', `0 0 ${w} ${h}`);
  const v = S.cap === 'vuon', [a, b] = truc(), n = b - a, r = Math.max(11, w / (n + 1) * .3), X = y => r + (y - a) / n * (w - 2 * r), day = h - 24, bw = Math.max(3, (w - 2 * r) / n * .56), k = TK[S.cap];
  const mx = X(2020) + (X(2021) - X(2020)) / 2, cao = day - 20;
  el('rect', { x: mx, y: 0, width: w - mx, height: day, fill: '#CF3A1E', opacity: .07 });
  if (v) { const M = 3; el('path', { d: `M${X(1990)},${day}` + Object.entries(F.tmf).map(([y, q]) => `L${X(+y)},${day - q / M * cao}`).join('') + `L${X(2025)},${day}Z`, fill: '#2C6B3F', opacity: .28 }); for (const y in F.mat) if (F.mat[y]) el('rect', { x: X(+y) - bw / 2, y: day - F.mat[y] / M * cao, width: bw, height: F.mat[y] / M * cao, fill: MAU.dat }); if (w > 500) el('text', { x: X(1993) + 4, y: day - 1.51 / M * cao - 6, fill: '#2C6B3F' }, 'Rừng trong vườn, từ 3 ha về 0'); }
  else { const M = Math.max(...k.mat) || 1; if (S.cap === 'dat' && K?.xong && !k.mat.some(q => q > .005)) el('text', { x: X(2001) - 6, y: day - 12, fill: '#40584A' }, w < 500 ? 'Chưa thấy lần mất cây nào' : 'Từ 2001 đến 2025 chưa thấy lần mất cây nào trong khu đất'); k.mat.forEach((q, i) => { const y = 2001 + i, H1 = q / M * cao; el('rect', { x: X(y) - bw / 2, y: day - H1, width: bw, height: H1, fill: MAU.dat, opacity: y > 2020 ? .38 : y <= S.nam ? .95 : .45 }); if (y > 2020) { const H2 = k.matrung[i - 20] / M * cao; el('rect', { x: X(y) - bw / 2, y: day - H2, width: bw, height: H2, fill: MAU.do }); } }); }
  el('line', { x1: 0, x2: w, y1: day, y2: day, stroke: '#AFC0B1' }); el('line', { x1: mx, x2: mx, y1: 0, y2: day, stroke: '#10281A', 'stroke-width': 1.5 });
  el('text', { x: mx - 8, y: 12, 'text-anchor': 'end', fill: '#10281A', 'font-weight': 500 }, w < 500 ? '31/12/2020' : 'Mốc EUDR 31/12/2020');
  const nh = v ? (w < 500 ? [1990, 2000, 2010, 2026] : [1990, 1995, 2000, 2005, 2010, 2015, 2020, 2026]) : w < 500 ? [2001, 2010, 2020, 2025] : [2001, 2005, 2010, 2015, 2020, 2025];
  for (const y of nh) el('text', { x: X(y), y: h - 5, 'text-anchor': y === a ? 'start' : y === b ? 'end' : 'middle', dx: y === a ? -r : y === b ? r : 0, fill: '#40584A' }, y);
  el('circle', { cx: X(S.nam), cy: day, r: 9, fill: '#10281A', stroke: '#fff', 'stroke-width': 3 }); el('line', { x1: X(S.nam), x2: X(S.nam), y1: day - 9, y2: 18, stroke: '#10281A', 'stroke-width': 1, 'stroke-dasharray': '2 3' });
}
function chuGiai() { const c = S.cap, d = [['#2F9150', c === 'dat' ? 'Rừng năm 2020' : 'Rừng'], ...(c === 'vuon' ? [['#BED660', 'Cây khác']] : []), [MAU.dat, c === 'vuon' ? 'Mất cây trước mốc' : 'Mất cây trong năm'], [MAU.do, c === 'vuon' ? 'Mất rừng sau mốc: không có' : 'Rừng năm 2020 mất cây sau mốc']]; $('#chu-giai').replaceChildren(...d.map(([m, t]) => { const i = E('i'); i.style.background = m; return E('li', {}, i, t); })); }

// ---------- bảng bên ----------
const IC = '<svg viewBox="0 0 24 24"><path d="M12 3.5 5 6.2v5.2c0 4.3 2.9 7.5 7 9.1 4.1-1.6 7-4.8 7-9.1V6.2z"/><path d="m9 12 2.2 2.2L15.2 10"/></svg>';
let xaHet = false;
function ben() {
  const b = $('#ben'), cu = b.scrollTop; b.replaceChildren(); const them = (...c) => b.append(...c); b.hidden = S.cap === 'dat' && !K?.xong;
  if (S.cap === 'dat') { benDat(them); b.scrollTop = cu; return; }
  if (S.cap === 'tay-nguyen') {
    const T = Object.entries(V.tk).map(([n, t]) => [n, t.rung, cong(t.matrung)]), M = Math.max(...T.map(t => t[1]));
    them(E('h2', { text: 'Rừng tại mốc 2020' }), E('p', { class: 'mo', text: 'Đơn vị ha, theo bản đồ GFC2020 của EU' })); const u = E('div', { class: 'xep r' });
    for (const [n, r] of T.sort((x, y) => y[1] - x[1])) { const i = E('b'); i.style.width = r / M * 100 + '%'; u.append(E('button', { onclick: () => n === 'Gia Lai' ? doi('gia-lai') : xemTinh(n) }, E('span', { text: n }), E('i', {}, i), E('span', { text: so(tron(r)) }))); } them(u);
    const u2 = E('div', { class: 'xep tra' }), M2 = Math.max(...T.map(t => t[2])); u2.append(E('h2', { text: 'Mất cây sau mốc, 2021-2025' }));
    for (const [n, , m] of T.sort((x, y) => y[2] - x[2])) { const i = E('b'); i.style.width = m / M2 * 100 + '%'; u2.append(E('button', { onclick: () => n === 'Gia Lai' ? doi('gia-lai') : xemTinh(n) }, E('span', { text: n }), E('i', {}, i), E('span', { text: so(tron(m)) }))); } them(u2);
  } else if (S.cap === 'gia-lai') {
    them(E('h2', { text: 'Tra một điểm' }), E('p', { class: 'mo', text: 'Bấm lên bản đồ, hoặc dán toạ độ một điểm' }));
    const i = E('input', { id: 'td', 'aria-label': 'Toạ độ vĩ độ, kinh độ', placeholder: '13.9833, 108.0000', autocomplete: 'off', inputmode: 'text' }), f = E('form', { onsubmit: e => { e.preventDefault(); let k; try { const d = docChu(i.value), h = doanHe(d.khu, d.he); if (h.khu[0].da || !h.ung[0].geo) return kiem(d); k = veWGS(h.khu[0].diem, chonHe(h)); } catch { return kq({ c: 'vua', t: 'Chưa đọc được toạ độ', p: 'Nhập vĩ độ trước, kinh độ sau, ví dụ 13.9833, 108.0000.' }); } tra(...k, true); } }, i, E('button', { text: 'Tra' }));
    f.className = ''; const t = E('div', { class: 'tra' }); t.style.cssText = 'margin-top:0;padding-top:0;border:0'; t.append(f, E('div', { id: 'kq', class: 'kq', 'aria-live': 'polite' })); them(t); if (S.diem) { i.value = S.diem.ll.map(q => q.toFixed(5)).reverse().join(', '); kq(S.diem.kq); }
    const u = E('div', { class: 'xep xa tra' }), M = XGL[0].mat; u.append(E('h2', { text: 'Mất cây sau mốc, theo xã' }), E('p', { class: 'mo', text: 'Đơn vị ha, 2021-2025. Gồm cả rừng trồng đến kỳ khai thác' }));
    for (const h of XGL.slice(0, xaHet ? XGL.length : S.diem && !hep() ? 4 : innerHeight < 700 && !hep() ? 5 : 6)) { const j = E('b'); j.style.width = h.mat / M * 100 + '%'; u.append(E('button', { onclick: () => { if (S.nam < 2021) datNam(2025); T.xa = h.i; const [a, b, c, d] = X.HX[h.i].b; toi([[b, a], [d, c]]); } }, E('span', { text: h.n }), E('i', {}, j), E('span', { text: so(tron(h.mat)) }))); }
    them(u, E('button', { class: 'chu them', text: xaHet ? 'Thu gọn' : `Xem đủ ${XGL.length} xã, phường`, onclick: () => { xaHet = !xaHet; ben(); } }));
  } else {
    them(E('h2', { text: 'Rừng năm 2020 trong vườn' })); const u = E('ul', { class: 'bd5' });
    for (const [n, k, d] of [['GFC2020 V4', 'gfc', 'Ủy ban châu Âu, ô 10 m'], ['Tropical Moist Forest', 'tmf', 'Ủy ban châu Âu, ô 30 m'], ['WorldCover', 'wc', 'Cơ quan Vũ trụ châu Âu, ô 10 m'], ['ForTy', 'forty', 'Google, ô 10 m'], ['Natural Lands', 'sbtn', 'Viện Tài nguyên Thế giới, ô 30 m']]) u.append(E('li', {}, E('span', { text: n }), E('b', { text: so(F.r[k], 1) + '%' }), E('small', { text: d }))); them(u);
    const m = E('div', { class: 'muc' }); m.innerHTML = IC; m.append(E('span', { text: 'Rủi ro thấp, xét theo cách của FAO Whisp. Đây là đánh giá, không phải chứng nhận.' })); them(m);
    them(E('div', { class: 'tai' }, E('button', { text: 'Tải ranh cả vườn', onclick: () => taiVe([{ ten: 'Vườn Ia Ko', da: [[F.og]], noi: 'Ia Ko', S: F.oga }], 'ia-ko') }), E('p', { id: 'tb', 'aria-live': 'polite', text: 'File GeoJSON theo mẫu khai của EU' })));
  }
  b.scrollTop = cu;
}
// ds: [{ ten, da, diem, noi, S }]. EU nhận đa giác không lỗ, 6 số lẻ, diện tích tính bằng ha
async function taiVe(ds, duoi) {
  const t6 = r => { const o = r.map(p => p.map(v => +v.toFixed(6))); let a = 0; for (let i = 0; i < o.length - 1; i++) a += o[i][0] * o[i + 1][1] - o[i + 1][0] * o[i][1]; return a < 0 ? o.reverse() : o; }, f = (k, g, a) => ({ type: 'Feature', properties: { ProducerCountry: 'VN', ProductionPlace: [k.ten, k.noi].filter((q, i, z) => q && z.indexOf(q) === i).join(', '), ...(a && { Area: +(a / 1e4).toFixed(4) }) }, geometry: g });
  const t = JSON.stringify({ type: 'FeatureCollection', features: ds.flatMap(k => k.diem ? [f(k, { type: 'Point', coordinates: k.diem.map(v => +v.toFixed(6)) })] : k.da.map(d => f(k, { type: 'Polygon', coordinates: [t6(d[0])] }, k.da.length > 1 ? dienTich([[d[0]]]) : k.S))) }), n = `eudr-${duoi}.geojson`, m = s => $('#tb').textContent = s;
  try { { const a = E('a', { href: URL.createObjectURL(new Blob([t], { type: 'application/geo+json' })), download: n }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5e3); } m('Đã tạo ' + n); } catch { m('Chưa tải được, hãy bấm lại.'); }
}

// ---------- tra điểm ----------
const kq = k => { const e = $('#kq'); if (!e) return; e.className = 'kq ' + k.c; e.replaceChildren(E('b', { text: k.t }), k.p); if (k.ge) e.append(E('a', { href: k.ge, target: '_blank', rel: 'noopener', text: 'Mở điểm này trong Google Earth' }), E('small', { text: 'Ở đó xem lại được ảnh vệ tinh các năm trước' })); };
// chỉ dẫn link sang Google Earth: điều khoản của Google không cho nhúng hay chép ảnh vào trang
const linkGE = (lo, la) => { const q = la.toFixed(6) + ',' + lo.toFixed(6); return `https://earth.google.com/web/search/${q}/@${q},800a,1600d,35y,0h,0t,0r`; };
let luotTra = 0;
// xem Gia Lai thì kết quả hiện ở bảng bên phải, còn lại hiện ngay tại điểm vừa bấm
async function tra(lo, la, bayToi) {
  const [kx, ky] = metDo(la), dx = 110 / kx, dy = 110 / ky, luot = ++luotTra, hien = k => {
    if (luot !== luotTra) return; S.diem = { ll: [lo, la], kq: k }; if (S.cap === 'gia-lai') { ben(); nhan(); if (bayToi && k.ge) toi(quanhDiem([lo, la], .012), 1.4); return; }
    const e = E('div', { class: 'kq ' + k.c }, E('b', { text: k.t }), E('p', { text: k.p }), E('small', { text: `${la.toFixed(5)}, ${lo.toFixed(5)}` })); if (k.ge) e.append(E('a', { href: k.ge, target: '_blank', rel: 'noopener', text: 'Mở trong Google Earth' })); L.popup({ maxWidth: 270, minWidth: 220, autoPanPaddingTopLeft: [16, 90], autoPanPaddingBottomRight: [16, 16], className: 'tra-diem' }).setLatLng([la, lo]).setContent(e).openOn(bd);
  };
  try { await X.tai([lo - dx, la - dy, lo + dx, la + dy]); } catch (e) { return hien({ c: 'vua', t: 'Chưa tra được', p: e.message }); }
  const [y, t, h] = X.nen(lo, la), R = X.rung(lo, la) & 1 || t === 1 || t === 2; if (!h) return hien({ c: 'ngoai', t: 'Điểm này ngoài vùng hỗ trợ', p: `Hiện mới tra được ${BON}. Khu vực khác sẽ mở ở giai đoạn sau.` });
  const x = X.ten(X.xa(lo, la)), noi = x ? noiTen(x) + '. ' : ''; hien({ ge: linkGE(lo, la), ...(R && y > 20 ? { c: 'cao', t: `Rừng năm 2020, mất cây năm ${2000 + y}`, p: noi + 'Rủi ro cao vì mất rừng sau mốc EUDR.' } : R ? { c: 'vua', t: 'Là rừng tại mốc 2020', p: noi + 'Chặt rừng ở đây để trồng cà phê là vướng EUDR.' } : y ? { c: 'thap', t: `Không phải rừng, mất cây năm ${2000 + y}`, p: noi + (y > 20 ? 'Chỗ này không phải rừng năm 2020 nên rủi ro thấp.' : 'Mất trước mốc 2020 nên rủi ro thấp.') } : { c: 'thap', t: 'Không phải rừng tại mốc 2020', p: noi + 'Rủi ro thấp.' }) });
}

// ---------- nhãn ----------
const lopNhan = L.layerGroup().addTo(bd), dat1 = (e, lo, la, nx, ny) => B.nhan(e, lo, la, nx, ny).addTo(lopNhan); let mucNhan = -1;
const muc = () => bd.getZoom() < 10 ? 0 : 1; // từ mức 10 bản đồ tự ghi tên xã
bd.on('zoomend', () => { if (muc() !== mucNhan) nhan(); });
function nhan() {
  lopNhan.clearLayers(); mucNhan = muc(); const c = S.cap, chu = (t, lo, la, l, nx, ny) => dat1(E('div', { class: l, text: t }), lo, la, nx, ny);
  if (c === 'vuon') { const b = goc('vuon').getCenter(); chu('Vườn Ia Ko', b.lng, b.lat, 'oten'); return; }
  if (c === 'gia-lai') {
    if (!mucNhan) for (const [n, lo, la, t] of [['Pleiku', 108.0, 13.983], ['An Khê', 108.655, 13.955], ['Ayun Pa', 108.443, 13.396], ['Kbang', 108.6, 14.15], ['Đức Cơ', 107.69, 13.795], ['Quy Nhơn', 109.22, 13.775, 1], ['Hoài Nhơn', 109.02, 14.43, 1]]) if (!hep() || n !== 'Đức Cơ') chu(n, lo, la, t ? 'tp trai' : 'tp', t ? -1 : 0);
    dat1(E('button', { class: 'ghim', onclick: () => doi('vuon') }, E('span', { text: 'Vườn Ia Ko' })), 107.9795, 13.5545, -.5, -.95); if (S.diem) dat1(E('div', { class: 'diem' }), ...S.diem.ll);
  } else if (!mucNhan) for (const [n, lo, la] of [['Quảng Ngãi', 108.2, 14.82], ['Gia Lai', 108.36, 13.86], ['Đắk Lắk', 108.4, 12.84], ['Lâm Đồng', 107.98, 11.66]]) if (c !== 'dat' || !K?.ds || K.ngoai || !K.xong) chu(n, lo, la, 'tinh');
}

// ---------- đổi vùng, đổi năm ----------
function datNam(y, tuDong) { const [a, b] = truc(); y = kep(Math.round(y), a, b); if (!tuDong) { dung(); S.mo = false; } S.nam = y; $('#keo').value = y; $('#keo').setAttribute('aria-valuetext', 'Năm ' + y); if (T.so) soSanh(false); B.datNam(y); loi(); bieuDo(); ghiNgay(); }
const doiHash = h => { try { history.replaceState(null, '', '#' + h); } catch { } };
// điện thoại: khi xem khu đất thì nút so ảnh nằm ngay trên bản đồ
const xepNut = () => { const o = hep() && S.cap === 'dat' && K?.xong && !K.ngoai ? $('#san') : $('#tg'); if ($('#anh').parentNode !== o) o.append($('#anh')); };
function giaoDien() { xepNut(); document.body.dataset.cap = S.cap; delete $('#nut').dataset.k; for (const b of document.querySelectorAll('#cap button')) b.dataset.c === S.cap ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'); const [a, b] = truc(); Object.assign($('#keo'), { min: a, max: b }); B.datCap(S.cap); chuGiai(); ben(); $('#ben').scrollTop = 0; }
const xemTinh = n => toi(B.tinh(n));
function doi(c, ms = 1.5) {
  if (c === S.cap) { if (c === 'tay-nguyen' && !S.mo) { S.mo = true; datNam(2020); S.mo = true; loi(); } return toi(goc(c), .9); }
  dung(); const cu = S.cap; luotKt++; K = null; S.loi = ''; S.diem = null; bd.closePopup(); buocKt(-1); S.cap = c; T.xa = null; S.mo = c === 'tay-nguyen'; veKhu(); giaoDien(); doiHash(c);
  datNam(c === 'vuon' ? 2026 : c === 'tay-nguyen' || cu === 'vuon' || cu === 'dat' ? 2020 : kep(S.nam, 2001, 2025), 1); nhan(); toi(goc(c), ms && (c === 'vuon' || cu === 'vuon' ? 2.2 : ms));
}
let chay = null; const dung = () => { clearInterval(chay); chay = null; $('#play').classList.remove('on'); $('#play').setAttribute('aria-label', 'Chạy theo năm'); };
$('#play').onclick = () => { if (chay) return dung(); S.mo = false; const [a, b] = truc(); if (S.nam >= b) datNam(a); $('#play').classList.add('on'); $('#play').setAttribute('aria-label', 'Dừng'); chay = setInterval(() => { datNam(S.nam + 1, true); if (S.nam >= b) dung(); }, S.cap === 'vuon' ? 420 : 620); };
$('#keo').oninput = e => datNam(+e.target.value);
for (const b of document.querySelectorAll('#cap button')) b.onclick = () => doi(b.dataset.c);
$('#mo-nguon').onclick = () => $('#nguon').showModal(); $('#dong').onclick = () => $('#nguon').close(); $('#nguon').onclick = e => { if (e.target === $('#nguon')) $('#nguon').close(); };


// ---------- kiểm tra đất ----------
const haS = s => s >= 1e5 ? so(s / 1e4, 1) + ' ha' : s >= 1e4 ? so(s / 1e4, 2) + ' ha' : so(s) + ' m²', MR = { cao: '#FF3B2F', vua: '#FFB020', thap: '#B5E383', ngoai: '#8FA595' }, nghi = ms => new Promise(r => setTimeout(r, giam ? 0 : ms));
const TINH_CU = { 108.5: ['Gia Lai', 'Đắk Lắk', 'Đắk Nông', 'Phú Yên', 'Bình Thuận'], 107.5: ['Kon Tum'], 107.75: ['Lâm Đồng', 'Đắk Nông'], 108.25: ['Gia Lai', 'Bình Định'], 108: ['Kon Tum', 'Quảng Ngãi'] }; // theo tỉnh trước 1/7/2025, vì sổ đỏ cũ dùng kinh tuyến trục của tỉnh cũ
const giua = k => { if (k.diem) return k.diem; const r = k.da[0][0], n = r.length - 1; let x = 0, y = 0; for (let i = 0; i < n; i++) { x += r[i][0]; y += r[i][1]; } return [x / n, y / n]; };
const roi = (khu, h) => X.ten(X.xa(...veWGS(giua(khu[0]), h))), noiTen = t => t ? `${t.h}, ${t.t}` : 'ngoài vùng hỗ trợ', noiCau = t => noiTen(t).replace(/^[XPĐ]/, c => c.toLowerCase()); // noiCau: khi tên nằm giữa câu
// file không ghi hệ toạ độ: thử lần lượt, lấy hệ đưa khu đất về đúng tỉnh dùng kinh tuyến trục đó
const chonHe = h => h.ung.find(u => u.cm && u.s === .9999 && TINH_CU[u.cm]?.includes(roi(h.khu, u)?.cu)) || h.ung.find(u => roi(h.khu, u)) || h.ung[0];
const vongTron = ([lo, la], r = 50) => { const [kx, ky] = metDo(la); return Array.from({ length: 33 }, (_, i) => { const a = (i % 32) / 32 * 2 * Math.PI; return [lo + Math.cos(a) * r / kx, la + Math.sin(a) * r / ky]; }); };
function apHe() {
  const n = K.goc.length; K.ds = K.goc.slice(0, 300).map((k, i) => { const p = k.diem && veWGS(k.diem, K.he), da = p ? [[vongTron(p)]] : k.da.map(d => d.map(v => v.map(q => veWGS(q, K.he)))); return { ten: k.ten ? (/^\d+$/.test(k.ten) ? 'Thửa ' : '') + k.ten : n > 1 ? `Khu ${i + 1}` : p ? 'Điểm của bạn' : 'Khu đất của bạn', diem: p, da, S: dienTich(da) }; }).filter(k => k.S > 1);
  if (!K.ds.length) throw Object.assign(new Error('Ranh đọc được có diện tích bằng 0. Hãy kiểm tra lại thứ tự và toạ độ các đỉnh.'), { dan: true });
  if (n > 300) K.ghi.push(`File có ${so(n)} khu, trang xét 300 khu đầu.`); if (K.ds.some(k => !k.diem && k.da.some(d => tuCat(d[0])))) K.ghi.push('Ranh tự cắt nhau. Hãy kiểm tra lại thứ tự các đỉnh.');
}
const BUOC = ['Đọc ranh đất', 'Xem có nằm trong vùng hỗ trợ không', 'Đối chiếu rừng năm 2020 và mất cây sau mốc'];
const chonNoi = q => { K.doan = false; kiem(null, q.u); };
function buocKt(i, xongChu) { const o = $('#buoc'); o.hidden = i < 0; if (i < 0) return; if (!i && !xongChu) o.replaceChildren(...BUOC.map(t => E('li', {}, E('i'), E('span', { text: t })))); const l = o.children[i]; if (xongChu) { l.className = 'xong'; l.lastChild.textContent = xongChu; } else l.className = 'dang'; }
async function nhanTep(fs) { if (!fs?.length) return; let d; try { d = await docFile(fs); } catch (e) { return veLoi(e); } kiem(d); }
function veLoi(e) { if (!e.dan) console.error(e); const t = e.dan ? e.message : 'Có lỗi khi đọc file này. Hãy thử lưu lại ở định dạng khác, như KML hoặc GeoJSON.'; luotKt++; if (S.cap !== 'tay-nguyen') doi('tay-nguyen'); K = null; S.mo = true; S.loi = t; loi(); }
async function kiem(d, giuHe) {
  const luot = ++luotKt; dung(); let h; try { h = giuHe ? { khu: K.goc, ung: K.ung } : doanHe(d.khu, d.he); } catch (e) { return veLoi(e); }
  K = { goc: h.khu, ung: h.ung, doan: giuHe ? K.doan : !d.he && !h.ung[0].geo && h.ung.length > 1, he: giuHe || chonHe(h), ghi: [...(giuHe ? K.ghi0 : d.ghi)], i: null, xong: false }; K.ghi0 = [...K.ghi]; S.loi = ''; S.diem = null; bd.closePopup();
  try { apHe(); } catch (e) { return veLoi(e); }
  S.cap = 'dat'; S.mo = false; T.xa = null; TK.dat = TK['tay-nguyen']; giaoDien(); doiHash('kiem-tra'); datNam(2020, 1); buocKt(0); veKhu(); nhan(); if (hep()) scrollTo({ top: 0, behavior: giam ? 'auto' : 'smooth' });
  const kn = K.ds.length, tong = K.ds.reduce((q, k) => q + k.S, 0);
  try {
    await nghi(420); if (luot !== luotKt) return;
    if (K.doan) { // cùng một cặp X, Y có thể rơi vào vài nơi tuỳ kinh tuyến trục: hỏi theo tên xã, vì người có đất biết đất mình ở đâu
      const m = new Map(); for (const u of [K.he, ...K.ung]) { const t = u.s === .9999 && roi(K.goc, u); if (t && !m.has(noiTen(t))) m.set(noiTen(t), u); }
      if (m.size > 1) { K.hoi = [...m].map(([t, u]) => ({ t, u, p: veWGS(giua(K.goc[0]), u) })); buocKt(-1); veKhu(); loi(); toi(L.latLngBounds(K.hoi.map(q => [q.p[1], q.p[0]])).pad(.7), 1.1, 11.5); return; }
    }
    buocKt(0, K.ds.every(k => k.diem) ? `Đã đọc ${kn} điểm` : `Đã đọc ${kn > 1 ? kn + ' khu, tổng ' : ''}${haS(tong)}`); buocKt(1); toi(khungKhu(), 1.5);
    const cho = nghi(800); for (const k of K.ds) { k.r = await X.xet(k.da); if (luot !== luotKt) return; } await cho; if (luot !== luotKt) return;
    const vao = K.ds.filter(k => k.r.c !== 'ngoai'); K.ngoai = !vao.length; const noi = [...new Set(vao.map(k => noiCau(k.r.hu[0])))];
    if (!K.ngoai) { buocKt(1, noi.length > 2 ? `Trong vùng hỗ trợ, ở ${noi.length} xã, phường` : `Trong vùng hỗ trợ, ở ${noi.join(' và ')}`); buocKt(2); await nghi(500); if (luot !== luotKt) return; }
    const t = i => vao.reduce((q, k) => q + k.r.mat[i], 0), u = i => vao.reduce((q, k) => q + k.r.matR[i], 0); K.tk = { rung: vao.reduce((q, k) => q + k.r.rungHa, 0), mat: [...Array(25).keys()].map(t), matrung: [20, 21, 22, 23, 24].map(u) };
  } catch (e) { if (luot === luotKt) veLoi(e); return; }
  K.xong = true; buocKt(-1); chonKhu(kn === 1 ? 0 : null, 1);
}
// vùng cần nhìn: khu đang chọn, cả danh sách, hoặc cả 4 tỉnh kèm khu nằm ngoài
function khungKhu() {
  const P = (K.i != null ? [K.ds[K.i]] : K.ds).flatMap(k => k.da.flatMap(d => d[0])).map(([x, y]) => [y, x]), b = L.latLngBounds(P), ngoai = K.ngoai || K.i != null && K.ds[K.i].r?.c === 'ngoai', gan = L.latLngBounds([[8.8, 103.4], [18.2, 113]]); if (ngoai) return gan.contains(b) ? L.latLngBounds(B.vung.getSouthWest(), B.vung.getNorthEast()).extend(b) : B.vung;
  return gan.intersects(b) ? b.pad(K.i != null || K.ds.length < 2 ? .16 : .12) : B.vung;
}
function chonKhu(i, ms = 1) {
  K.i = i; const r = i != null && K.ds[i].r; TK.dat = i != null && K.ds.length > 1 ? { rung: r.rungHa, mat: r.mat, matrung: r.matR.slice(20) } : K.tk; if (K.ngoai || r?.c === 'ngoai') TK.dat = TK['tay-nguyen'];
  giaoDien(); datNam(K.ngoai || r?.c === 'ngoai' ? 2020 : 2025, 1); veKhu(); nhan(); toi(khungKhu(), ms); if (r?.sau > 0) soSanh(true); // có mất rừng sau mốc thì mở sẵn hai ảnh cạnh nhau để thấy tận mắt
}
const lopKhu = L.layerGroup().addTo(bd);
function veKhu() {
  lopKhu.clearLayers(); B.datKhu(S.cap === 'vuon' ? { toi: 0, ds: [{ vong: [F.og], mau: '#F6F3B2' }] } : null); if (!K?.ds) return; const nhanK = (la, lo, t, mau, f) => { const e = E(f ? 'button' : 'div', { class: 'ten-khu' }), i = E('i'); i.style.background = mau; e.append(i, t); if (f) e.onclick = f; B.nhan(e, lo, la).addTo(lopKhu); };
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
  if (K?.hoi) return ['Đất của bạn ở nơi nào?', 'Toạ độ X, Y này chưa kèm kinh tuyến trục, nên có thể rơi vào vài nơi. Chọn đúng nơi có đất, trên bản đồ hoặc ở dưới.'];
  if (!K?.xong) return ['Đang kiểm tra khu đất', 'Ranh đất được xử lý ngay trên máy bạn.']; const n = K.ds.length;
  if (n > 1 && K.i == null) {
    const d = c => K.ds.filter(k => k.r.c === c).length, [a, b, t, g] = ['cao', 'vua', 'thap', 'ngoai'].map(d), con = [a && `${a} khu rủi ro cao`, b && `${b} khu cần xem kỹ`, t && `${t} khu rủi ro thấp`, g && `${g} khu ngoài vùng hỗ trợ, sẽ kiểm tra được ở giai đoạn sau`].filter(Boolean).join(', ');
    return [g === n ? `Cả ${n} khu đều ở ngoài vùng hỗ trợ` : a ? `${a === n ? 'Cả ' + n : a + ' trong ' + n} khu có rủi ro cao` : b ? `${b === n ? 'Cả ' + n : b + ' trong ' + n} khu cần xem kỹ` : `${t === n ? 'Cả ' + n + ' khu đều' : t + ' khu'} rủi ro thấp`, g === n ? `Giai đoạn này mới kiểm tra được ${BON}. Khu vực khác sẽ mở ở giai đoạn sau.` : (con.includes(',') ? `Gồm ${con}. ` : '') + 'Bấm vào từng khu trên bản đồ hoặc trong danh sách để xem chi tiết.'];
  }
  const k = K.ds[K.i ?? 0], r = k.r, d = k.diem ? 'Chỗ này' : 'Khu đất này'; if (r.c === 'ngoai') return [`${d} ở ngoài vùng hỗ trợ`, `Giai đoạn này mới kiểm tra được ${BON}. Khu vực khác sẽ mở ở giai đoạn sau.`];
  const phan = r.trong < .98 ? ` Có ${so((1 - r.trong) * 100)}% diện tích nằm ngoài vùng hỗ trợ nên chưa xét.` : '', sau = haS(r.sau * 1e4), rg = haS(r.rungHa * 1e4);
  if (r.c === 'cao') return [`Rủi ro cao: ${sau} rừng đã mất cây sau mốc`, `Mất trong ${r.nam.length > 1 ? 'các năm' : 'năm'} ${CUA(r.nam)}. Cà phê trồng trên phần đất này không bán được vào châu Âu, trừ khi có bằng chứng là bản đồ nhầm.${phan}`];
  if (r.c === 'vua') return r.sau > 0 ? [`Cần xem kỹ: có ${sau} rừng mất cây sau mốc`, `Phần này rất nhỏ, có thể do sai số của ảnh vệ tinh. Hãy xem lại ngoài thực địa và giữ ảnh làm bằng chứng.${phan}`]
    : r.rungHa >= NGUONG.haRung || r.rung >= NGUONG.tyLe * 100 ? [`Cần xem kỹ: còn ${rg} rừng năm 2020`, `Chưa thấy mất cây sau mốc. Nếu đây là rừng, giữ nguyên thì không vướng, còn chặt để trồng cà phê thì vướng EUDR.${phan}`] : ['Cần xem kỹ: các bản đồ chưa thống nhất', `Bản đồ ForTy coi ${so(r.forty)}% khu đất là rừng năm 2020, hai bản đồ của EU thì không. Hãy đối chiếu bằng ảnh cũ hoặc giấy tờ đất.${phan}`];
  return ['Rủi ro thấp: không thấy rừng bị mất sau mốc', `${r.rung < .05 && r.forty < .05 ? 'Cả ba bản đồ đều không thấy rừng năm 2020 trong khu đất.' : 'Phần rừng năm 2020 ở đây dưới ngưỡng xét.'} Đây là đánh giá, không phải chứng nhận.${phan}`];
}
function benDat(them) {
  if (!K?.xong) return; const nhieu = K.ds.length > 1, k = K.ds[K.i ?? 0], ge = k => E('a', { class: 'ge', href: linkGE(...giua(k)), target: '_blank', rel: 'noopener', text: 'Mở vị trí này trong Google Earth' });
  const heChon = () => { if (K.ung.length < 2 || K.he.geo) return E('dd', { text: K.he.t }); const s = E('select', { 'aria-label': 'Hệ toạ độ', onchange: e => kiem(null, K.ung[+e.target.value]) }); K.ung.forEach((u, i) => { const o = E('option', { value: i, text: `${u.t.replace('VN-2000, kinh tuyến trục', 'VN-2000,')}, ${noiTen(roi(K.goc, u))}` }); o.selected = u.k === K.he.k; s.append(o); }); return E('dd', {}, s); };
  const he = K.doan ? E('p', { class: 'luu' }, 'File không ghi hệ toạ độ nên trang tự đoán. Nếu vị trí bị lệch, hãy đổi ở dòng trên.') : null;
  if (nhieu && K.i == null) {
    them(E('h2', { text: `${K.ds.length} khu đất` }), E('p', { class: 'mo', text: 'Tổng ' + haS(K.ds.reduce((q, z) => q + z.S, 0)) })); const u = E('div', { class: 'dskhu' }), hang = { cao: 0, vua: 1, thap: 2, ngoai: 3 }, chu = { cao: 'Rủi ro cao', vua: 'Cần xem kỹ', thap: 'Rủi ro thấp', ngoai: 'Ngoài vùng' };
    K.ds.map((z, i) => [z, i]).sort((a, b) => hang[a[0].r.c] - hang[b[0].r.c] || a[1] - b[1]).forEach(([z, i]) => { const c = E('i'); c.style.background = MR[z.r.c]; u.append(E('button', { onclick: () => chonKhu(i) }, c, E('span', { text: z.ten }), E('small', { text: `${chu[z.r.c]}, ${haS(z.S)}` }))); }); them(u);
    if (!K.he.geo) them(E('dl', { class: 'so' }, E('dt', { text: 'Hệ toạ độ' }), heChon())); he && them(he); K.ghi.forEach(t => them(E('p', { class: 'luu', text: t }))); if (!K.ngoai) them(E('div', { class: 'tai' }, E('button', { text: 'Tải ranh tất cả', onclick: () => taiVe(K.ds.map(z => ({ ...z, noi: z.r.hu[0] ? noiTen(z.r.hu[0]) : '' })), 'cac-khu') }), E('p', { id: 'tb', 'aria-live': 'polite', text: 'File GeoJSON theo mẫu khai của EU' }))); return;
  }
  const r = k.r, [lo, la] = giua(k), d = E('dl', { class: 'so' }), dong = (a, b) => d.append(E('dt', { text: a }), typeof b === 'string' ? E('dd', { text: b }) : b); them(E('h2', { text: k.ten }));
  k.diem ? dong('Phạm vi xét', 'Bán kính 50 m quanh điểm') : dong('Diện tích', haS(k.S)); dong('Vị trí', r.c === 'ngoai' ? `${la.toFixed(5)}, ${lo.toFixed(5)}` : noiTen(r.hu[0])); dong('Hệ toạ độ', heChon()); them(d); he && them(he); K.ghi.forEach(t => them(E('p', { class: 'luu', text: t })));
  if (r.c === 'ngoai') return them(E('p', { class: 'luu', text: 'Nếu đất của bạn ở một trong 4 tỉnh trên mà trang báo ngoài, thường là do nhầm hệ toạ độ hoặc đảo cột X, Y.' }), ge(k));
  const u = E('ul', { class: 'bd5' }); them(E('h3', { text: 'Rừng năm 2020 trong khu đất' })); for (const [n, q, t] of [['GFC2020 V4', 'gfc', 'Ủy ban châu Âu, ô 10 m'], ['Tropical Moist Forest', 'tmf', 'Ủy ban châu Âu, ô 30 m'], ['ForTy', 'forty', 'Google, ô 10 m']]) u.append(E('li', {}, E('span', { text: n }), E('b', { text: so(r[q], r[q] < 10 ? 1 : 0) + '%' }), E('small', { text: t }))); them(u);
  const v = E('ul', { class: 'bd5' }), ds = (a, b, c) => v.append(E('li', {}, E('span', { text: a }), E('b', { text: b }), E('small', { text: c }))); them(E('h3', { text: 'Mất cây sau 31/12/2020' })); ds('Trên đất rừng năm 2020', r.sau > 0 ? haS(r.sau * 1e4) : 'Không có', r.nam.length ? 'Năm ' + CUA(r.nam) : 'Tính đến hết năm 2025'); if (r.sauKhac > .02) ds('Trên đất không phải rừng', haS(r.sauKhac * 1e4), 'Như chặt cây già để trồng lại, không tính là mất rừng'); if (r.cay > 1) ds('Cây lâu năm', so(r.cay) + '%', 'Cà phê, cao su, cây ăn quả, theo ForTy 2020'); them(v);
  them(E('p', { class: 'luu ke', text: k.diem ? 'Đất từ 4 ha trở lên phải khai cả ranh giới. Hãy đưa ranh vào để kết quả chắc hơn.' : k.S > 4e4 ? 'Khu trên 4 ha phải khai cả ranh giới với EU, không dùng một điểm.' : 'Khu dưới 4 ha được khai với EU bằng một điểm hoặc cả ranh giới.' }));
  them(E('div', { class: 'tai' }, E('button', { text: k.diem ? 'Tải điểm này' : 'Tải ranh khu này', onclick: () => taiVe([{ ...k, noi: noiTen(r.hu[0]) }], (k.ten.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'khu-dat').slice(0, 40)) }), E('p', { id: 'tb', 'aria-live': 'polite', text: 'File GeoJSON theo mẫu khai của EU' })), ge(k));
}
// chọn file, kéo thả, dán
$('#tep').onchange = e => { const f = [...e.target.files]; e.target.value = ''; nhanTep(f); };
let vaoRa = 0; const coTep = e => [...(e.dataTransfer?.types || [])].includes('Files'), tha = v => $('#tha').classList.toggle('hien', v);
addEventListener('dragenter', e => { if (coTep(e)) { e.preventDefault(); vaoRa++; tha(true); } }); addEventListener('dragover', e => { if (coTep(e)) e.preventDefault(); }); addEventListener('dragleave', e => { if (coTep(e) && --vaoRa <= 0) { vaoRa = 0; tha(false); } });
addEventListener('drop', e => { if (!coTep(e)) return; e.preventDefault(); vaoRa = 0; tha(false); $('#dan').open && $('#dan').close(); nhanTep([...e.dataTransfer.files]); });
const moDan = () => { $('#dan').showModal(); $('#o-dan').focus(); docThu(); };
let ketDan = null; function docThu() { const t = $('#o-dan').value, m = $('#dan-kq'); ketDan = null; m.className = ''; if (!t.trim()) { m.textContent = 'Có thể chép thẳng từ Excel, Zalo hoặc sổ đỏ.'; return; } try { const d = docChu(t), h = doanHe(d.khu, d.he), he = chonHe(h), n = h.khu.length, k = h.khu[0]; ketDan = d; m.className = 'duoc'; m.textContent = k.diem ? n > 2 ? `Đọc được ${n} điểm rời` : `Đọc được ${n} điểm. Cần từ 3 đỉnh để thành ranh đất.` : `Đọc được ${n > 1 ? n + ' khu' : k.da[0][0].length - 1 + ' đỉnh'}, ${haS(h.khu.reduce((q, z) => q + dienTich(z.da.map(a => a.map(v => v.map(p => veWGS(p, he))))), 0))}, ${he.geo ? 'vĩ độ và kinh độ' : 'toạ độ ' + he.t.split(',')[0]}`; } catch (e) { m.textContent = e.dan ? e.message : 'Chưa đọc được toạ độ.'; m.className = 'sai'; } }
$('#o-dan').oninput = docThu; $('#f-dan').onsubmit = e => { e.preventDefault(); docThu(); if (ketDan) { $('#dan').close(); kiem(ketDan); } }; for (const [n, d] of [['#dong-dan', '#dan']]) $(n).onclick = () => $(d).close(); $('#dan').onclick = e => { if (e.target === $('#dan')) $('#dan').close(); };

// ---------- so hai ảnh, tắt màu, ngày ảnh ----------
const S2 = { 20: 'Ảnh Sentinel-2, 11/2020 đến 4/2021', 26: 'Ảnh Sentinel-2, 12/2025 đến 4/2026' }, coFlycam = () => bd.getZoom() > 12.6 && bd.getBounds().intersects([[F.b[1], F.b[0]], [F.b[3], F.b[2]]]);
const ngayEsri = ds => { const d = ds.map(v => `${+v.slice(6)}/${+v.slice(4, 6)}/${v.slice(0, 4)}`); return d.length > 1 ? `chụp ${d[0]} đến ${d[d.length - 1]}` : `ngày ${d[0]}`; };
function ghiNgay() {
  const v = S.cap === 'vuon', y = S.nam, t = $('#ngay'), a = v && anhNam(y), e = B.esri, tr = e(2020), ph = e(2026), fl = v || coFlycam(), coE = T.so ? tr || ph : e(y);
  t.replaceChildren(T.so ? `Trái: ${tr ? 'Esri ' + ngayEsri(tr) : fl ? 'Sentinel-2 quanh mốc 2020' : 'ảnh quanh mốc 31/12/2020'}. Phải: ${fl ? 'flycam 9/2026' : ph ? 'Esri ' + ngayEsri(ph) : 'ảnh đầu 2026'}`
    : v && a.y === 2026 ? 'Ảnh flycam FarmBlock, 9/2026' : e(y) ? `Ảnh Esri ${ngayEsri(e(y))}` : v ? `Ảnh ${a.n} ngày ${a.d}` : y > 2020 && fl ? 'Ảnh flycam 9/2026, xung quanh là Sentinel-2' : S2[y > 2020 ? 26 : 20]);
  const thang = ds => { const m = v => `${+v.slice(4, 6)}/${v.slice(0, 4)}`, a = m(ds[0]), b = m(ds[ds.length - 1]); return a === b ? 'Tháng ' + a : `${a} đến ${b}`; }; $('#tach .tr').textContent = tr ? thang(tr) : 'Mốc 2020'; $('#tach .ph').textContent = fl ? 'Tháng 9/2026' : ph ? thang(ph) : 'Đầu 2026';
  if (coE) t.append(E('small', { text: 'Powered by Esri. Nguồn ảnh: ' + B.nguonEsri(), title: B.nguonEsri() })); // Esri bắt buộc ghi tên ngay trên bản đồ
}
bd.on('moveend', ghiNgay);
function soSanh(v) { T.so = v; dung(); $('#so').setAttribute('aria-pressed', v); $('#so').lastChild.textContent = v ? 'Tắt so sánh' : 'So sánh trước và sau mốc'; $('#tach').hidden = !v; document.body.classList.toggle('dang-so', v); if (v) { const k = khung(); datTach((k[0] + k[2]) / 2 / $('#san').clientWidth); } ghiNgay(); B.lai(); }
function datTach(v) { const w = $('#san').clientWidth, k = khung(); T.tach = kep(v, (k[0] + 24) / w, (k[2] - 24) / w); const e = $('#tach'); e.style.left = T.tach * 100 + '%'; e.setAttribute('aria-valuenow', Math.round((T.tach * w - k[0]) / (k[2] - k[0]) * 100)); if (T.so) B.lai(); }
$('#so').onclick = () => { if (!T.so && S.cap !== 'vuon' && S.nam < 2025) datNam(2025); soSanh(!T.so); };
$('#mau').onclick = () => { T.mau = !T.mau; $('#mau').setAttribute('aria-pressed', !T.mau); $('#mau').textContent = T.mau ? 'Tắt màu rừng' : 'Bật màu rừng'; B.lai(); };
{ const k = $('#tach'); k.onpointerdown = e => { e.preventDefault(); k.setPointerCapture(e.pointerId); k.focus({ preventScroll: true }); k.onpointermove = q => { const r = $('#san').getBoundingClientRect(); datTach((q.clientX - r.left) / r.width); }; }; k.onpointerup = k.onpointercancel = () => { k.onpointermove = null; }; k.onkeydown = e => { const d = { ArrowLeft: -.02, ArrowRight: .02 }[e.key]; if (d) { e.preventDefault(); datTach(T.tach + d); } }; }

// ---------- kéo, phóng, bấm ----------
const trong = (p, r) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > p[1]) !== (r[j][1] > p[1]) && p[0] < (r[j][0] - r[i][0]) * (p[1] - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c; };
bd.on('click', e => {
  const l = [e.latlng.lng, e.latlng.lat]; if (S.cap === 'vuon' || K && (!K.xong || K.hoi)) return; if (S.cap === 'dat') { const i = K.ds.findIndex(k => k.da.some(d => trong(l, d[0]))); if (i >= 0 && i !== K.i && K.ds.length > 1) return chonKhu(i); }
  if (S.cap === 'tay-nguyen') { const n = Object.keys(V.ranh).find(n => V.ranh[n].some(q => trong(l, q))); if (bd.getZoom() < Math.min(9, (n ? mucVua(B.tinh(n)) : 9) - .3)) return n === 'Gia Lai' ? doi('gia-lai') : n && xemTinh(n); } tra(...l); // còn xa thì tới gần tỉnh đó, gần rồi thì tra điểm
});
$('#zin').onclick = () => bd.zoomIn(1); $('#zout').onclick = () => bd.zoomOut(1); $('#zhome').onclick = () => { T.xa = null; nhan(); toi(K?.hoi ? L.latLngBounds(K.hoi.map(q => [q.p[1], q.p[0]])).pad(.7) : goc(S.cap), .9); };
L.control.scale({ imperial: false, position: 'bottomright', maxWidth: 90 }).addTo(bd);

// ---------- nguồn ----------
const NG = [
  ['GFC2020 V4, rừng tại mốc 2020', 'Trung tâm Nghiên cứu chung, Ủy ban châu Âu (JRC)', 'Vùng rừng, xét khu đất', 'Dùng tự do, đề nghị ghi nguồn', 'http://data.europa.eu/89h/cf7c49ea-8f00-4c5a-bd40-6f25dc341580'],
  ['Tropical Moist Forest 1990-2025', 'Vancutsem và cộng sự, JRC', 'Vùng rừng, rừng trong vườn từng năm, xét khu đất', 'Dùng tự do, ghi nguồn', 'https://forobs.jrc.ec.europa.eu/TMF'],
  ['Global Forest Change v1.13, mất cây 2001-2025', 'Hansen và cộng sự, Đại học Maryland (GLAD)', 'Biểu đồ, vùng mất cây, xét khu đất', 'CC BY 4.0', 'https://storage.googleapis.com/earthenginepartners-hansen/GFC-2025-v1.13/download.html'],
  ['ForTy 2020', 'Google, Nature Trace', 'Xét khu đất, tách cây lâu năm khỏi rừng', 'CC BY 4.0', 'https://source.coop/epoch/forest-typology-2020'],
  ['Sentinel-2, 2020-2021 và 2025-2026', 'Copernicus. Contains modified Copernicus Sentinel data 2020-2021, 2025-2026', 'Ảnh nền trước và sau mốc', 'Dùng tự do, ghi nguồn', 'https://sentinels.copernicus.eu/documents/247904/690755/Sentinel_Data_Legal_Notice'],
  ['Sentinel-2, 2017-2025', 'Copernicus. Contains modified Copernicus Sentinel data 2017-2025', 'Ảnh vườn theo năm', 'Dùng tự do, ghi nguồn', 'https://sentinels.copernicus.eu/documents/247904/690755/Sentinel_Data_Legal_Notice'],
  ['Landsat 5 và 8, 1990-2014', 'USGS, NASA', 'Ảnh vườn theo năm', 'Phạm vi công cộng', 'https://www.usgs.gov/landsat-missions'],
  ['WorldCover 2020', 'Cơ quan Vũ trụ châu Âu (ESA)', 'Đối chiếu vườn Ia Ko', 'CC BY 4.0', 'https://esa-worldcover.org'],
  ['Natural Lands v1.1', 'WRI và Science Based Targets Network', 'Đối chiếu vườn Ia Ko', 'CC BY-SA 4.0', 'https://github.com/wri/natural-lands-map'],
  ['WorldCover S2 2020', 'Cơ quan Vũ trụ châu Âu (ESA). Contains modified Copernicus Sentinel data 2020', 'Ảnh nền quanh 4 tỉnh', 'CC BY 4.0', 'https://esa-worldcover.org'],
  ['Ranh tỉnh, xã từ ngày 1/7/2025', 'OpenStreetMap contributors, Overture Maps Foundation', 'Ranh giới, tên nơi', 'ODbL 1.0', 'https://docs.overturemaps.org/attribution/'],
  ['Ranh tỉnh, huyện trước 1/7/2025', 'geoBoundaries, OCHA', 'Đoán toạ độ VN-2000 trên sổ cũ', 'CC BY 3.0 IGO', 'https://www.geoboundaries.org'],
  ...(maEsri ? [['World Imagery', 'Powered by Esri. Esri, Vantor, GeoEye, Earthstar Geographics, CNES/Airbus DS, USDA, USGS, AeroGRID, IGN, and the GIS User Community', 'Ảnh nền khi phóng gần', 'Theo điều khoản ArcGIS Location Platform', 'https://www.arcgis.com/home/item.html?id=10df2279f9684e4a9f6a7f08febac2a9']] : []),
  ['Leaflet 1.9.4', 'Volodymyr Agafonkin và cộng sự', 'Khung kéo, phóng bản đồ', 'BSD 2 điều khoản', 'https://leafletjs.com'],
  ['Ảnh flycam và ranh vườn, 9/2026', 'FarmBlock', 'Nền vườn Ia Ko', 'Của FarmBlock', '']
];
$('#bn').replaceChildren(...NG.map(([a, b, c, d, u]) => E('tr', {}, E('td', {}, u ? E('a', { href: u, target: '_blank', rel: 'noopener', text: a }) : a), E('td', { text: b }), E('td', { text: c }), E('td', { text: d }))));

$('#y-esri').hidden = !maEsri;

// ---------- mở trang ----------
let capCu = null, coSan = '';
const tuHash = () => { const h = decodeURIComponent(location.hash.slice(1)); if (h === capCu) return; capCu = h; return ['tay-nguyen', 'gia-lai', 'vuon'].includes(h) ? h : 'tay-nguyen'; };
const c0 = tuHash(); S.cap = c0; S.mo = c0 === 'tay-nguyen'; const xaNhat = () => bd.setMinZoom(Math.max(4, mucVua(B.vung) - .7));
giaoDien(); datNam(c0 === 'vuon' ? 2026 : 2020, 1); await (document.fonts?.ready ?? 0); bieuDo(); toi(goc(c0), 0); xaNhat(); veKhu(); nhan(); ghiNgay();
new ResizeObserver(() => { const r = $('#san'), c = r.clientWidth + 'x' + r.clientHeight; if (c === coSan) return; const dau = !coSan; coSan = c; if (dau) return; xepNut(); bd.invalidateSize({ animate: false }); xaNhat(); if (T.so) datTach(T.tach); if (!K?.hoi) toi(goc(S.cap), 0); }).observe($('#san'));
new ResizeObserver(bieuDo).observe($('.truc'));
addEventListener('hashchange', () => { const r = tuHash(); if (r && r !== S.cap) doi(r); });
$('#cho').classList.add('xong'); setTimeout(() => $('#cho').remove(), 700); document.body.dataset.san = '1'; setTimeout(() => B.doc('v26.webp'), 1500);
