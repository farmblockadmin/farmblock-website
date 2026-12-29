// Tìm nơi có đất: tên xã, phường mới, tên xã trước 1/7/2025, thôn, làng, hoặc toạ độ. Gõ có dấu hay không dấu đều ra.
export const boDau = s => s.normalize('NFC').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/['’`]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
const LOAI = /^(xã|phường|thị trấn|đặc khu|huyện|thị xã|thành phố|tp|tỉnh|xa|phuong|huyen|tinh|thon|thôn|làng|lang|buôn|buon|bon|plei)\.?\s+(?=\S)/i, bo1 = s => s.replace(LOAI, '');

// XA: xã, phường mới (xa.json); kho(): tải noi.json khi cần; toaDo(chữ): trả về { lo, la, ten } khi chữ là toạ độ; chon(kết quả): bay tới
export function taoTim(goc, { XA, kho, toaDo, chon, sai }) {
  const $ = s => goc.querySelector(s), o = $('#o-tim'), ds = $('#kq-tim'), xoa = $('#xoa-tim'), tinh = i => XA.tinh[XA.xa[i].t]; let M = null, cho = null, kq = [], tro = -1, cuoi = '';
  const muc = (ten, phu, them, w) => { const n = boDau(bo1(ten)); return { ten, phu, ...them, w, n, t: n.split(' '), day: boDau(ten), h: ten.toLowerCase(), c: boDau(phu).split(' ') }; };
  const dung = N => {
    M = [...XA.tinh.map(t => muc(t, 'Tỉnh', { tinh: t }, 9)), ...XA.xa.map((x, i) => muc(x.n, tinh(i), { xa: i }, 8))];
    if (!N) return; N.cu.forEach(([ten, i, lo, la]) => M.push(muc(ten + ' (cũ)', `Nay thuộc ${XA.xa[i].n.replace(/^./, c => c.toLowerCase())}, ${tinh(i)}`, { xa: i, p: lo && [lo, la] }, 6)));
    N.n.forEach((ten, j) => { const i = N.x[j]; M.push(muc(ten, `${XA.xa[i].n}, ${tinh(i)}`, { p: [N.p[2 * j] / 1e4, N.p[2 * j + 1] / 1e4], xa: i, diem: 1 }, +N.k[j] < 2 ? 7 : 4)); });
  };
  const nap = () => cho ||= kho().then(N => { dung(N); if (o.value) loc(); }, () => { cho = null; });
  function loc() {
    const s = o.value.trim(); cuoi = s; xoa.hidden = !s; sai(''); if (!s) return ve([]); const td = toaDo(s); if (td) return ve([td]); if (!M) dung(null);
    const q = boDau(bo1(s.replace(/,/g, ' '))), T = q.split(' ').filter(Boolean), h = s.toLowerCase(), r = []; if (!q) return ve([]);
    for (const m of M) {
      let trong = 0, dat = true; for (const t of T) { if (m.t.some(w => w.startsWith(t))) trong++; else if (!m.c.some(w => w.startsWith(t))) { dat = false; break; } } if (!dat || !trong) continue;
      const a = T.slice(0, trong).join(' '); r.push([(m.n === q ? 60 : m.n === a ? 48 : m.n.startsWith(q) ? 34 : m.n.startsWith(a) ? 22 : 0) + (h !== q && m.h.includes(h) ? 14 : 0) + (m.day.startsWith(boDau(s)) ? 4 : 0) + m.w * 2 - m.n.length / 12, m]);
    }
    ve(r.sort((a, b) => b[0] - a[0]).slice(0, 7).map(v => v[1]), true);
  }
  function ve(r, tim) {
    kq = r; tro = -1; o.removeAttribute('aria-activedescendant'); ds.replaceChildren(...r.map((m, i) => { const l = document.createElement('li'), s = document.createElement('small'); l.id = 'kq' + i; l.setAttribute('role', 'option'); l.setAttribute('aria-selected', 'false'); l.append(m.ten); s.textContent = m.phu; l.append(s); l.onpointerdown = e => e.preventDefault(); l.onclick = () => lay(i); return l; }));
    if (tim && !r.length && M.length > 700) { const l = document.createElement('li'); l.className = 'khong'; l.textContent = 'Không thấy tên này trong 4 tỉnh. Thử tên xã, hoặc bấm thẳng lên bản đồ.'; ds.append(l); }
    ds.hidden = !ds.children.length; o.setAttribute('aria-expanded', String(!ds.hidden));
  }
  const lay = i => { const m = kq[i]; if (!m) return; ve([]); o.value = m.ten.replace(' (cũ)', ''); xoa.hidden = false; o.blur(); chon(m); };
  const di = d => { if (!kq.length) return; ds.children[tro]?.setAttribute('aria-selected', 'false'); tro = (tro + d + kq.length) % kq.length; const l = ds.children[tro]; l.setAttribute('aria-selected', 'true'); l.scrollIntoView({ block: 'nearest' }); o.setAttribute('aria-activedescendant', l.id); };
  o.oninput = () => { nap(); loc(); }; o.onfocus = () => { nap(); if (o.value && o.value.trim() !== cuoi) loc(); else o.select(); }; o.onblur = () => setTimeout(() => ve([]), 120);
  o.onkeydown = e => { if (e.key === 'ArrowDown') { e.preventDefault(); di(1); } else if (e.key === 'ArrowUp') { e.preventDefault(); di(-1); } else if (e.key === 'Enter') { e.preventDefault(); lay(Math.max(tro, 0)); } else if (e.key === 'Escape') { e.stopPropagation(); ve([]); } };
  xoa.onclick = () => { o.value = ''; loc(); o.focus(); };
  return { nap, xoa() { o.value = ''; xoa.hidden = true; ve([]); } };
}
