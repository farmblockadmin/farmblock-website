// Tự vẽ ranh đất trên bản đồ: bấm từng góc, kéo chấm tròn để chỉnh, kéo chấm nhỏ giữa cạnh để thêm góc.
import { dienTich, tuCat } from './doc-ranh.js';
export function taoVe({ bd, L, B, khiDoi }) {
  const lop = L.layerGroup().addTo(bd), cham = matchMedia('(pointer:coarse)').matches, co = cham ? 40 : 26; let S = null, lich = [], truoc = null, bam = 0;
  const icon = c => L.divIcon({ className: c, iconSize: [co, co] }), ll = p => [p[1], p[0]], px = p => bd.latLngToContainerPoint(ll(p));
  const nho = () => { const q = JSON.stringify([S.ds, S.kin]); if (q !== truoc) { if (truoc) lich.push(truoc); truoc = q; if (lich.length > 200) lich.shift(); } };
  const tinh = () => { const n = S.ds.length, v = [...S.ds, S.ds[0]]; S.S = n > 2 ? dienTich([[v]]) : 0; S.sai = n > 3 && tuCat(v); S.cv = 0; if (n > 1) for (let i = 0; i < (n > 2 ? n : 1); i++) S.cv += bd.distance(ll(S.ds[i]), ll(S.ds[(i + 1) % n])); };
  const hinh = () => { tinh(); B.datVe({ ds: S.ds, kin: S.kin, sai: S.sai, chuot: S.chuot }); };
  function ve() { // dựng lại các chấm
    lop.clearLayers(); hinh(); const n = S.ds.length;
    S.ds.forEach((p, i) => {
      const m = L.marker(ll(p), { icon: icon('goc' + (i === S.chon ? ' chon' : '') + (!i && !S.kin && n > 2 ? ' mo-dau' : '')), pane: 'goc', draggable: true, autoPan: true, bubblingMouseEvents: false, keyboard: false }).addTo(lop);
      m.on('drag', () => { const q = m.getLatLng(); S.ds[i] = [q.lng, q.lat]; S.chuot = null; hinh(); khiDoi(S); }).on('dragstart', () => { for (const e of lop.getLayers()) e.giua && lop.removeLayer(e); }).on('dragend', () => { bam = Date.now(); nho(); ve(); khiDoi(S); }).on('click', () => { if (Date.now() - bam < 60) return; if (!i && !S.kin && n > 2) return khep(); S.chon = S.chon === i ? -1 : i; ve(); khiDoi(S); });
    });
    if (n > 2) for (let i = 0; i < (S.kin ? n : n - 1); i++) {
      const a = S.ds[i], b = S.ds[(i + 1) % n], A = px(a), C = px(b); if (Math.hypot(A.x - C.x, A.y - C.y) < (cham ? 92 : 64)) continue;
      const m = L.marker([(a[1] + b[1]) / 2, (a[0] + b[0]) / 2], { icon: icon('goc giua'), pane: 'goc', draggable: true, bubblingMouseEvents: false, keyboard: false, zIndexOffset: -500 }).addTo(lop); m.giua = 1;
      m.on('dragstart', () => { S.ds.splice(i + 1, 0, [m.getLatLng().lng, m.getLatLng().lat]); S.chon = -1; for (const e of lop.getLayers()) e.giua && e !== m && lop.removeLayer(e); }).on('drag', () => { const q = m.getLatLng(); S.ds[i + 1] = [q.lng, q.lat]; hinh(); khiDoi(S); }).on('dragend', () => { bam = Date.now(); nho(); ve(); khiDoi(S); });
    }
  }
  const khep = () => { S.kin = true; S.chon = -1; S.chuot = null; nho(); ve(); khiDoi(S); };
  const them = p => { if (!S) return; S.ds.push(p); S.chon = -1; nho(); ve(); khiDoi(S); };
  const bo = () => { if (!S) return; if (S.chon >= 0) { S.ds.splice(S.chon, 1); S.chon = -1; if (S.ds.length < 3) S.kin = false; nho(); } else if (lich.length) { truoc = lich.pop(); [S.ds, S.kin] = JSON.parse(truoc); } ve(); khiDoi(S); };
  const chuot = e => { if (!S || S.kin || !S.ds.length || cham || dangKeo) return; S.chuot = [e.latlng.lng, e.latlng.lat]; hinh(); }; let dangKeo = false;
  bd.on('mousemove', chuot).on('mouseout', () => { if (S?.chuot) { S.chuot = null; hinh(); } }).on('dragstart', () => { dangKeo = true; }).on('dragend', () => { dangKeo = false; }).on('zoomend', () => { if (S) ve(); });
  return {
    get S() { return S; },
    batDau(ds = [], kin = false) { S = { ds: ds.map(p => [...p]), kin, chon: -1, chuot: null }; lich = []; truoc = null; truoc = JSON.stringify([[], false]); if (ds.length) truoc = JSON.stringify([S.ds, kin]); ve(); bd.doubleClickZoom.disable(); },
    bam(p) { if (!S || Date.now() - bam < 60) return; if (S.chon >= 0) { S.chon = -1; ve(); khiDoi(S); return; } if (S.kin) return; if (S.ds.length > 2) { const a = px(S.ds[0]), b = px(p); if (Math.hypot(a.x - b.x, a.y - b.y) < co / 2 + 4) return khep(); } if (S.ds.length) { const a = px(S.ds[S.ds.length - 1]), b = px(p); if (Math.hypot(a.x - b.x, a.y - b.y) < 4) return; } them(p); }, // bấm đúp thì chỉ tính một góc
    them, bo, coLui: () => !!S && (S.chon >= 0 || lich.length > 0), lai() { S.ds = []; S.kin = false; S.chon = -1; nho(); ve(); khiDoi(S); }, tat() { S = null; lop.clearLayers(); B.datVe(null); bd.doubleClickZoom.enable(); }
  };
}
