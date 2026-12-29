// Đối chiếu một khu đất với dữ liệu rừng đã cắt mảnh (manh.py). Mảnh nào cần mới tải mảnh đó, tính ngay trên máy người xem.
import { metDo, dienTich } from './doc-ranh.js';
export const NGUONG = { haMat: .1, haRung: .5, tyLe: .1 }; // 0,1 ha gần một ô ảnh 30 m; 0,5 ha là diện tích nhỏ nhất để gọi là rừng theo EUDR
export function taoXet(V, taiAnh, XA) {
  const kho = new Map(), san = new Map(), L = { 10: V.m10, 30: V.m30 }, co = { 10: new Set(V.m10.co), 30: new Set(V.m30.co) };
  const [B9, B40, B4] = [9, 40, 4].map(n => Uint8Array.from({ length: 256 }, (_, v) => Math.round(v / n)));
  // mảnh 10 m gói bốn mảnh một file (goi.py), mảnh 30 m mỗi mảnh một file; san giữ mảng đã giải của từng file
  const ten10 = (r, c) => `g10-${r >> 1}-${c >> 1}.webp`, ten30 = (r, c) => `m30-${r}-${c}.webp`, GIU = 12;
  const lay = (l, r, c) => {
    const n = l === 10 ? ten10(r, c) : ten30(r, c); if (kho.has(n)) return kho.get(n);
    const p = taiAnh(n).then(d => {
      const m = d.length / 4, o = l === 10 ? [0, 1, 2, 3].map(i => co[10].has(`${(r >> 1) * 2 + (i >> 1)}-${(c >> 1) * 2 + (i & 1)}`) ? new Uint8Array(m) : null) : [new Uint8Array(m * 3)];
      if (l === 10) o.forEach((a, i) => { if (a) for (let k = 0, s = i & 1 ? 3 : 0, j = i >> 1; k < m; k++, j += 4) a[k] = B4[d[j]] >> s & 7; }); else for (let a = o[0], i = 0, j = 0; j < d.length; j += 4) { a[i++] = B9[d[j]]; a[i++] = B40[d[j + 1]]; a[i++] = B40[d[j + 2]]; }
      san.set(n, o); while (san.size > GIU) { const q = san.keys().next().value; if (q === n) break; san.delete(q); kho.delete(q); }
    }).catch(() => { kho.delete(n); throw Object.assign(new Error('Chưa tải được dữ liệu rừng. Hãy kiểm tra mạng rồi thử lại.'), { dan: true }); });
    kho.set(n, p); return p;
  };
  // tải mọi mảnh phủ khung [tây, nam, đông, bắc]
  const tai = async ([x0, y0, x1, y1]) => {
    const v = new Map(); for (const l of [10, 30]) { const q = L[l]; for (let r = Math.floor((y1 - q.f) / q.e / q.k); r <= Math.floor((y0 - q.f) / q.e / q.k); r++) for (let c = Math.floor((x0 - q.c) / q.a / q.k); c <= Math.floor((x1 - q.c) / q.a / q.k); c++) if (co[l].has(r + '-' + c)) v.set(l === 10 ? ten10(r, c) : ten30(r, c), [l, r, c]); }
    if (v.size > GIU) throw Object.assign(new Error('Khu này rộng quá, trang chưa tính được. Hãy kiểm tra lại ranh, hoặc tách nhỏ rồi thử lại.'), { dan: true });
    await Promise.all([...v.values()].map(q => lay(...q)));
  };
  const manh = (l, r, c) => (l === 10 ? san.get(ten10(r, c))?.[(r & 1) * 2 + (c & 1)] : san.get(ten30(r, c))?.[0]) || null;
  const o = [0, 0, 0], cho = (l, lo, la) => { const q = L[l], j = Math.floor((lo - q.c) / q.a), i = Math.floor((la - q.f) / q.e), r = Math.floor(i / q.k), c = Math.floor(j / q.k), d = manh(l, r, c); return d ? [d, (i - r * q.k) * q.k + j - c * q.k] : null; };
  const rung = (lo, la) => { const t = cho(10, lo, la); return t ? t[0][t[1]] : 0; };                                                           // bit 1 GFC2020, 2 ForTy, 4 cây lâu năm
  const nen = (lo, la) => { const t = cho(30, lo, la); if (!t) { o[0] = o[1] = o[2] = 0; return o; } const k = t[1] * 3; o[0] = t[0][k]; o[1] = t[0][k + 1]; o[2] = t[0][k + 2]; return o; }; // năm mất cây, lớp TMF 2020, mã tỉnh
  // xã: ranh lưu bằng số nguyên 1/10000 độ, đỉnh đầu rồi độ lệch từng đỉnh. xaTai trả số thứ tự xã, -1 là ngoài vùng
  const HX = XA.xa.map(q => { const r = q.r.map(d => { const v = new Float64Array(d.length + 2); let x = 0, y = 0; for (let i = 0; i < d.length; i += 2) { v[i] = (x += d[i]) / 1e4; v[i + 1] = (y += d[i + 1]) / 1e4; } v[d.length] = v[0]; v[d.length + 1] = v[1]; return v; }), b = [180, 90, -180, -90]; for (const v of r) for (let i = 0; i < v.length; i += 2) { b[0] = Math.min(b[0], v[i]); b[1] = Math.min(b[1], v[i + 1]); b[2] = Math.max(b[2], v[i]); b[3] = Math.max(b[3], v[i + 1]); } return { r, b }; });
  const trongXa = (k, lo, la) => { const { r, b } = HX[k]; if (lo < b[0] || lo > b[2] || la < b[1] || la > b[3]) return false; let c = false; for (const v of r) for (let i = 0; i < v.length - 2; i += 2) if ((v[i + 1] > la) !== (v[i + 3] > la) && lo < (v[i + 2] - v[i]) * (la - v[i + 1]) / (v[i + 3] - v[i + 1]) + v[i]) c = !c; return c; };
  let gan = 0; const xaTai = (lo, la) => { if (trongXa(gan, lo, la)) return gan; for (let k = 0; k < HX.length; k++) if (trongXa(k, lo, la)) return gan = k; return -1; };
  const quanh = (lo, la) => { let k = xaTai(lo, la); for (let i = 0; k < 0 && i < 8; i++) k = xaTai(lo + Math.cos(i * Math.PI / 4) * .002, la + Math.sin(i * Math.PI / 4) * .002); return k; }; // ranh đã đơn giản hoá nên sát mép có khe nhỏ
  const ten = k => k >= 0 ? { h: XA.xa[k].n, t: XA.tinh[XA.xa[k].t], cu: XA.cu[XA.xa[k].t][XA.xa[k].c] } : null; // cu: tỉnh trước 1/7/2025, để đoán kinh tuyến trục của sổ cũ

  async function xet(da) {
    const S = dienTich(da), P = da.flat(2), x0 = Math.min(...P.map(p => p[0])), x1 = Math.max(...P.map(p => p[0])), y0 = Math.min(...P.map(p => p[1])), y1 = Math.max(...P.map(p => p[1])), [kx, ky] = metDo((y0 + y1) / 2);
    await tai([x0, y0, x1, y1]);
    const b = Math.max(Math.min(10, Math.sqrt(S) / 40), Math.sqrt(S / 3e5), .5), dx = b / kx, dy = b / ky, vong = da.flat(), r = { S, n: 0, trong: 0, gfc: 0, tmf: 0, forty: 0, cay: 0, nuoc: 0, rung: 0, mat: new Array(25).fill(0), matR: new Array(25).fill(0) }, hu = {}, thua = Math.max(1, Math.floor(S / (b * b) / 4000));
    const diem = (lo, la) => {
      r.n++; const [y, t, h] = nen(lo, la); if (!h) return; if (r.trong++ % thua === 0) { const k = quanh(lo, la); hu[k] = (hu[k] || 0) + 1; } const v = rung(lo, la), R = v & 1 || t === 1 || t === 2;
      if (v & 1) r.gfc++; if (v & 2) r.forty++; if (v & 4) r.cay++; if (t === 1 || t === 2) r.tmf++; if (t === 5) r.nuoc++; if (R) r.rung++; if (y) { r.mat[y - 1]++; if (R) r.matR[y - 1]++; }
    };
    for (let la = y0 + dy / 2; la < y1; la += dy) { const X = []; for (const v of vong) for (let i = 0; i < v.length - 1; i++) { const [a, c] = v[i], [d, e] = v[i + 1]; if ((c > la) !== (e > la)) X.push(a + (la - c) / (e - c) * (d - a)); } X.sort((p, q) => p - q); for (let i = 0; i + 1 < X.length; i += 2) for (let lo = x0 + (Math.ceil((X[i] - x0) / dx - .5) + .5) * dx; lo < X[i + 1]; lo += dx) diem(lo, la); }
    if (!r.n) P.forEach(p => diem(...p));
    const ha = S / 1e4 / r.n, c = r.trong || 1; for (const k of ['gfc', 'tmf', 'forty', 'cay', 'nuoc']) r[k] = r[k] / c * 100; r.rungHa = r.rung * ha; r.rung = r.rung / c * 100; r.mat = r.mat.map(v => v * ha); r.matR = r.matR.map(v => v * ha); r.trongHa = r.trong * ha; r.trong /= r.n;
    r.hu = Object.entries(hu).sort((p, q) => q[1] - p[1]).map(([k]) => ten(+k)).filter(Boolean); r.sau = r.matR.slice(20).reduce((p, q) => p + q, 0); r.sauKhac = r.mat.slice(20).reduce((p, q) => p + q, 0) - r.sau; r.nam = r.matR.map((v, i) => v > 0 && i >= 20 ? 2001 + i : 0).filter(Boolean);
    const g = NGUONG, t = r.trongHa; r.c = r.trong < .02 ? 'ngoai' : r.sau >= g.haMat || r.sau >= g.tyLe * t ? 'cao' : r.sau > 0 || r.rungHa >= g.haRung || r.rung >= g.tyLe * 100 || r.forty >= g.tyLe * 100 ? 'vua' : 'thap'; return r;
  }
  return { tai, manh, rung, nen, xa: quanh, HX, ten, xet };
}
