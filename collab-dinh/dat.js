{
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const it = matchMedia('(prefers-reduced-motion: reduce)').matches;
const nho = matchMedia('(max-width: 860px)').matches, doc = matchMedia('(max-width: 860px) and (orientation: portrait)').matches;
const kep = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const tron = (a, b, x) => { x = kep((x - a) / (b - a)); return x * x * (3 - 2 * x); };

/* ---------- Hero: cảnh bay thật, sóng lan trên mặt đất ---------- */
const hero = $('#hero'), media = $('#media'), cv = $('#gl'), vid = $('#vid');
const SO = 8, nguon = Array.from({length: SO}, () => [0, 0, -99, 0]);   // x, y (0..1, gốc trên trái), lúc bắt đầu, độ mạnh
let kNguon = 0, t0 = performance.now();
const gio = () => (performance.now() - t0) / 1000;
const danSong = (x, y, m = 1) => { nguon[kNguon] = [x, y, gio(), m]; kNguon = (kNguon + 1) % SO; };
const TAM = nho ? [.5, .47] : [.5, .5];   // sóng đầu tiên nổi lên từ giữa thung lũng ở cảnh mở
const nhin = [0, 0], dich = [0, 0];   // hướng nhìn theo con trỏ, cảnh gần dịch nhiều hơn cảnh xa

const VS = 'attribute vec2 p;varying vec2 u;void main(){u=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}';
const FS = `precision highp float;varying vec2 u;uniform sampler2D A;uniform vec2 R,V,C,P;uniform float M;uniform vec4 N[${SO}];uniform int K;
// màn hình -> mặt đất nhìn xiên: càng lên trên càng xa
void main(){
  float a=R.x/R.y,z=1./(u.y+.62);vec2 g=vec2((u.x-.5)*a*z*1.25,z*1.55);
  // N: tâm sóng trên mặt đất, tuổi, độ mạnh còn lại; độ dốc tính thẳng bằng đạo hàm nên chỉ cần một vòng lặp
  float h=0.,d=0.;vec2 dg=vec2(0.);
  for(int i=0;i<${SO};i++){if(i>=K)break;vec4 n=N[i];vec2 v=g-n.xy;float r=length(v)+.0001,k=r-n.z*.46;
    if(abs(k)>.6)continue;
    float e=exp(-k*k*26.)*n.w,s=sin(k*30.);h+=s*e;d+=exp(-k*k*260.)*n.w;dg+=v/r*((30.*cos(k*30.)-52.*k*s)*e);}
  float hx=.004*dg.x*a*z*1.25,hy=-.004*z*z*(dg.x*(u.x-.5)*a*1.25+dg.y*1.55);
  vec2 q=u+vec2(hx,hy)*.016+vec2(0.,-h*.011);
  // phủ kín khung như object-fit: cover
  float b=V.x/V.y;vec2 s=a>b?vec2(1.,b/a):vec2(a/b,1.);
  vec3 c=texture2D(A,(q-.5+P*(.006+.026*u.y))*s*.94+.5).rgb;
  // làn sóng đầu tiên đánh thức cả cánh đồng: trước sóng là đêm, sau sóng là ngày
  float l=dot(c,vec3(.3,.59,.11));vec3 ngay=mix(vec3(l),c,1.08)*1.03;
  if(M<4.9){
    float r=distance(g,C),m=smoothstep(M+.12,M-.3,r);
    vec3 dem=mix(vec3(.018,.05,.032),vec3(.13,.27,.2),pow(l,1.6))*.85;
    c=mix(dem,ngay,m)+exp(-pow((r-M)*9.,2.))*step(M,3.4)*vec3(.41,.52,.275);
  }else c=ngay;
  c*=1.+clamp((hx-hy)*1.7,-.36,.42);
  // lưới điểm đo sáng lên khi sóng đi qua
  float sg=max(h,0.)*1.5+d*.5;
  if(sg>.004){vec2 o=fract(g*24.)-.5;float px=40.8/R.y*z;c+=smoothstep(.13+px,.13-px*.2,length(o))*sg*vec3(.78,.98,.5);}
  gl_FragColor=vec4(c+d*vec3(.143,.204,.082),1.);}`;

function chay() {
  const gl = cv.getContext('webgl', {antialias: false, alpha: false, depth: false, stencil: false, powerPreference: 'high-performance'});
  if (!gl) { cv.remove(); return null; }
  const pr = gl.createProgram();
  for (const [k, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) {
    const o = gl.createShader(k); gl.shaderSource(o, s); gl.compileShader(o);
    if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) { console.warn(gl.getShaderInfoLog(o)); cv.remove(); return null; }
    gl.attachShader(pr, o);
  }
  gl.linkProgram(pr); gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.bindAttribLocation(pr, 0, 'p'); gl.vertexAttribPointer(gl.getAttribLocation(pr, 'p'), 2, gl.FLOAT, false, 0, 0);
  const U = n => gl.getUniformLocation(pr, n), uR = U('R'), uV = U('V'), uC = U('C'), uP = U('P'), uM = U('M'), uN = U('N'), uK = U('K');
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  for (const [a, b] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, a, b);
  let kt = [0, 0], co = false, net = 1.5;
  const nap = (x, w, h) => { try { if (kt[0] === w && kt[1] === h) gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGB, gl.UNSIGNED_BYTE, x); else { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, x); kt = [w, h]; } co = true; } catch (e) { cv.remove(); return false; } return true; };
  let kw = 0, kh = 0; const doCo = () => { kw = cv.clientWidth; kh = cv.clientHeight; }; doCo(); addEventListener('resize', doCo);
  const co_ = () => { const d = Math.min(devicePixelRatio || 1, net), w = Math.round(kw * d), h = Math.round(kh * d); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; gl.viewport(0, 0, w, h); } };
  const phang = new Float32Array(SO * 4), dat = (x, y) => { const z = 1 / (y + .62); return [(x - .5) * kw / kh * z * 1.25, z * 1.55]; };
  return {nap, giam() { net = Math.max(1, net - .25); }, ve(t, m) {
    if (!co || !kh) return; co_(); let k = 0;
    for (const [x, y, t1, w] of nguon) { const a = t - t1; if (a < 0 || a > 7) continue; const [gx, gy] = dat(x, y); phang.set([gx, gy, a, w * Math.exp(-a * .5)], k++ * 4); }
    gl.uniform2f(uR, cv.width, cv.height); gl.uniform2fv(uV, kt); gl.uniform2fv(uP, nhin); gl.uniform2fv(uC, dat(...TAM)); gl.uniform1f(uM, m); gl.uniform4fv(uN, phang); gl.uniform1i(uK, k); gl.drawArrays(gl.TRIANGLES, 0, 3); }};
}
const G = chay();
const ten = doc ? 'm/hero-dt' : 'm/hero', mang = navigator.connection || {}, tietKiem = mang.saveData || /2g/.test(mang.effectiveType || '');
let moMan = 0, thayHero = true, khungMoi = false, nhipSau = 0;
if (G) { const i = new Image(); i.onload = () => { G.nap(i, i.width, i.height); moMan = gio() + .35; }; i.onerror = () => cv.remove(); i.src = ten + '.webp'; }
// video chạy theo kiểu vừa tải vừa phát, chỉ bắt đầu tải khi trang đã hiện xong
const phatHero = () => { if (vid.src && thayHero) vid.play().then(() => { if (!cv.isConnected) vid.style.opacity = 1; }).catch(() => {}); };
const sauTai = f => document.readyState === 'complete' ? setTimeout(f, 60) : addEventListener('load', () => setTimeout(f, 60), {once: true});
if (!it && !tietKiem) sauTai(() => { vid.preload = 'auto'; vid.src = ten + '.mp4'; phatHero(); });
const theoKhung = 'requestVideoFrameCallback' in vid;
if (theoKhung) { const f = () => { khungMoi = true; vid.requestVideoFrameCallback(f); }; vid.requestVideoFrameCallback(f); }
let khung = -1, truoc = 0, cham = 0, dem = 0;
function veHero() {
  if (!G || !cv.isConnected || !thayHero) return;
  const t = gio();
  // máy yếu thì hạ độ nét của lớp sóng, giữ nhịp cuộn mượt
  if (moMan && t > moMan + .5) { const dt = t - truoc; if (dt < .2) { cham += dt; if (++dem === 45) { if (cham / dem > .021) G.giam(); cham = dem = 0; } } } truoc = t;
  if (vid.readyState > 2 && !vid.paused && (theoKhung ? khungMoi : vid.currentTime !== khung)) { khung = vid.currentTime; khungMoi = false; G.nap(vid, vid.videoWidth, vid.videoHeight); }
  const m = !moMan ? 0 : it ? 9 : Math.pow(kep((t - moMan) / 3.2), 1.7) * 5;
  if (moMan && !it && t > moMan + 3 && t > nhipSau) { danSong(TAM[0] + (Math.random() - .5) * .5, TAM[1] + (Math.random() - .5) * .34, .55); nhipSau = t + 2.6; }
  for (const k of [0, 1]) nhin[k] += (dich[k] - nhin[k]) * .05;
  G.ve(t, m);
}
let cuoi = [0, 0, 0];
const viTri = e => { const r = media.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height]; };
hero.addEventListener('pointermove', e => {
  if (it || e.pointerType === 'touch') return;
  const [x, y] = viTri(e), t = gio();
  dich[0] = kep(x) * 2 - 1; dich[1] = kep(y) * 2 - 1;
  if (Math.hypot(x - cuoi[0], y - cuoi[1]) > .07 && t - cuoi[2] > .16) { danSong(x, y, .5); cuoi = [x, y, t]; }
});
hero.addEventListener('pointerdown', e => { if (!it) { const [x, y] = viTri(e); danSong(x, y, 1.25); } });

/* ---------- Nút tên chuyên gia ---------- */
const hop = $('#hop');
$$('[data-thay]').forEach(b => {
  const dap = () => { if (it || !hero.contains(b)) return; const r = b.getBoundingClientRect(), m = media.getBoundingClientRect(); danSong((r.left + r.width / 2 - m.left) / m.width, (r.top - m.top) / m.height, 1.5); };
  b.addEventListener('pointerenter', dap); b.addEventListener('focus', dap);
  b.addEventListener('click', () => { hop.showModal(); });
});
$('#dong').addEventListener('click', () => hop.close());
hop.addEventListener('click', e => { if (e.target === hop) hop.close(); });

const coCanvas = (c, x, net = 1.5) => { const d = Math.min(devicePixelRatio || 1, net), w = c.clientWidth, h = c.clientHeight; if (c.width !== Math.round(w * d) || c.height !== Math.round(h * d)) { c.width = Math.round(w * d); c.height = Math.round(h * d); } x.setTransform(d, 0, 0, d, 0, 0); return [w, h]; };

/* ---------- Hai bộ rễ mọc từ hai cái tên, xuống dưới thì đan vào nhau ---------- */
const gap = $('#gap'), rc = $('#re'), rx = rc.getContext('2d'), tren = $('#tren'), neo = ['#neo1', '#neox', '#neo2'].map(x => $(x)), phu = ['#phu1', '#phu2'].map(x => $(x)), chot = $('#chot');
let hat = 7; const ng = () => { hat = (hat * 16807) % 2147483647; return hat / 2147483647; };
const RE = [], MAU = ['#B5E383', '#F5E4A1'];
for (const ben of [0, 1]) for (let i = 0; i < (nho ? 34 : 58); i++) {        // rễ con: gốc trên rễ cái, độ dài, hướng, độ cong
  const u = .03 + .93 * Math.pow(i / (nho ? 34 : 58), 1.05), ngoai = ng() < .86 ? 1 : -1;
  const nh = {ben, u, dai: (.35 + ng() * .65) * (1.15 - u * .75), goc: .15 + ng() * .75, cong: (ng() - .35) * 1.5, rung: ng() * 9, ngoai, con: []};
  for (let k = 0; k < 4; k++) nh.con.push({v: .2 + ng() * .65, dai: .15 + ng() * .3, goc: (ng() - .5) * 2, rung: ng() * 9});
  RE.push(nh);
}
RE.sort((a, b) => a.u - b.u);
const HOT = Array.from({length: nho ? 90 : 220}, () => [ng(), ng(), .6 + ng() * 2, ng()]);
/* ---------- Hai cây cà phê bằng chấm sáng: mọc từ hạt bụi đất, gốc nối thẳng xuống bộ rễ ---------- */
const cc = $('#cay'); let veCay = () => {}, gMem = it ? 1 : 0, gDich = 0;
const taoCay = n => {
  const la = [], qua = [], P = [], TAU = 6.2832, K = doc ? 15 : 14, hep = doc ? .92 : 1.04;
  for (let k = 0; k < K; k++) {
    const y0 = .17 + .76 * Math.pow(k / (K - 1), .92), L = (.15 + .25 * Math.pow(1 - Math.pow(k / (K - 1), 3), .8) * (.66 + .34 * Math.min(1, k / 4))) * hep;
    for (let b = 0; b < 2; b++) {
      const az = k * 1.72 + b * 3.1416 + (ng() - .5) * .6, Lb = L * (.8 + ng() * .4), len = .75 + .5 * y0, c = Math.cos(az), s = Math.sin(az), cho = r => [c * Lb * r, y0 + Lb * (len * r - (.95 + .1 * len) * r * r), s * Lb * r];
      for (let i = 0; i < 30; i++) { const r = ng(), q = cho(r); P.push([...q, y0 * .8 + r * .12, .42, 0]); }
      const cap = Math.max(3, Math.round(Lb / .056));
      for (let i = 0; i < cap; i++) {
        const r = .2 + .8 * (i + .6) / cap, q = cho(r), ngon = i === cap - 1;
        for (const m of [-1, 1]) la.push([q, az + m * (ngon ? .45 : 1.05) + (ng() - .5) * .5, .105 + .04 * ng() - .025 * y0, y0 * .8 + r * .16, ng(), .55 + .45 * r, (ng() - .5) * 1.5]);
        if (i < cap - 1 && ng() < .8) for (let j = 0; j < 5; j++) qua.push([q[0] + (ng() - .5) * .026, q[1] - .002 + (ng() - .5) * .018, q[2] + (ng() - .5) * .026, y0 * .8 + r * .16, ng(), ng() * TAU]);
      }
    }
  }
  for (let i = 0; i < n * .03; i++) { const y = ng(), a = ng() * TAU, r = .012 * (1.2 - y); P.push([Math.cos(a) * r + Math.sin(y * 7) * .008, y * .95, Math.sin(a) * r, y * .75, .25 + .4 * (Math.cos(a) * .5 + .5), 0]); }
  for (const [x, y, z, sinh, m, g0] of qua) for (let i = 0; i < 16; i++) {      // loại 1: quả (cây trái), loại 2: hoa trắng (cây phải)
    const a = ng() * TAU, w = ng() * 2 - 1, h = Math.sqrt(1 - w * w), r = .0078; if (m < .34) P.push([x + Math.cos(a) * h * r, y + w * r, z + Math.sin(a) * h * r, sinh + .06, .5 + .5 * w, 1]);
    const c5 = g0 + Math.floor(ng() * 5) * TAU / 5, d = Math.sqrt(ng()) * .017; P.push([x + Math.cos(c5) * d, y + .006 + Math.sin(c5) * d * .8, z + (ng() - .5) * .008, sinh + .1, .6 + .4 * d / .017, 2]);
  }
  const moi = Math.max(8, Math.floor((n - P.length) / la.length));
  for (const [q, az, d, sinh, m, rr, ng0] of la) {
    const c = Math.cos(az), s = Math.sin(az), cr = Math.cos(ng0), sr = Math.sin(ng0), ru = .35 + m * .55, sang = .42 + .3 * Math.max(0, cr * .7 + sr * .6);
    for (let i = 0; i < moi; i++) {
      const u = ng(), v = ng() * 2 - 1, be = Math.abs(v), w = d * .23 * Math.pow(Math.sin(3.1416 * Math.pow(u, .85)), .8) * v;
      const gan = be < .09 ? .34 : Math.abs(Math.sin((u - be * .22) * 22)) < .16 ? .13 : 0, vien = be > .9 ? .12 : 0;
      P.push([q[0] + c * d * u - s * w * cr, q[1] + d * (.2 * u - ru * u * u) + w * sr - Math.abs(w) * .3, q[2] + s * d * u + c * w * cr, sinh + u * .06, (sang * (1.1 - .35 * u) + .12 * v * sr + gan + vien) * rr, 0]);
    }
  }
  for (let i = P.length - 1; i > 0; i--) { const j = Math.floor(ng() * (i + 1)), a = P[i]; P[i] = P[j]; P[j] = a; }
  return P;
};
const dungCay = () => {
  const gl = cc.getContext('webgl', {alpha: true, antialias: false, premultipliedAlpha: true, powerPreference: 'high-performance'}); if (!gl) return;
  const VC = `precision highp float;attribute vec4 a;attribute vec3 b;
uniform vec2 R;uniform vec3 O;uniform float T,A,g,t,hor,gy,D,px,chin,quet,ld;varying vec4 c;
float h(float n){return fract(sin(n)*43758.5453);}
void main(){
  float sinh=a.w,k=ld>.5?1.:clamp((g*1.35-sinh)/.32,0.,1.),e=1.-pow(1.-k,3.);vec3 p=a.xyz;float r=b.z;
  if(ld<.5){
    float ca=cos(A),sa=sin(A);p.xz=mat2(ca,sa,-sa,ca)*p.xz;
    float gio=sin(t*.9+O.x*.004+O.z*.003)*.6+sin(t*2.1+p.y*4.+O.x)*.25;
    p.x+=gio*p.y*p.y*.03;p.z+=sin(t*1.7+p.y*6.+r*2.)*p.y*.006;p.y+=sin(t*2.6+a.x*40.+r*3.)*.0022;
    // chưa mọc: là hạt bụi nằm dưới gốc, cuộn xoáy lên
    float q=r*6.2832+t*.4+(1.-e)*3.;vec3 bui=vec3(cos(q)*(.06+.4*h(r*91.)),.02+.5*h(r*17.)*k,sin(q)*(.06+.4*h(r*91.)));
    p=mix(bui,p,e);
  }
  vec3 w=O+p*T;float s=D/(D+w.z);
  gl_Position=vec4((R.x*.5+w.x*s)/R.x*2.-1.,1.-(hor+(gy-hor)*s-w.y*s)/R.y*2.,clamp(w.z/(T*9.)*.9,-.95,.98),1.);
  float xa=smoothstep(.15,5.5,w.z/T),v=exp(-pow((w.y/T-quet)*11.,2.));
  vec3 m;
  if(ld>.5){m=mix(vec3(.24,.17,.09),vec3(.5,.42,.2),b.x);}
  else if(b.y>1.5)m=mix(vec3(.62,.6,.42),vec3(1.,.99,.9),b.x);
  else if(b.y>.5)m=mix(vec3(.4,.05,.04),vec3(.98,.33,.2),b.x);
  else{vec3 xanh=mix(vec3(.02,.11,.06),vec3(.55,.9,.4),b.x*b.x*1.3),vang=mix(vec3(.05,.15,.06),vec3(.93,.99,.58),b.x*b.x*1.3);m=mix(xanh,vang,smoothstep(-.3,.3,p.x)*.75);}
  m*=1.-.35*smoothstep(-.1,.32,p.z)*(1.-ld);
  m+=v*vec3(.3,.4,.18)*(1.-ld)*(1.-xa);
  m=mix(m,vec3(.36,.52,.4),xa*.75);
  float hq=ld>.5||b.y<.5?1.:b.y>1.5?1.-.72*smoothstep(0.,1.,(chin-.45+h(r*51.)*.3)*3.):smoothstep(0.,1.,(chin-.3-h(r*51.)*.3)*3.);float al=(ld>.5?.75:smoothstep(0.,.12,k))*(1.-xa*.62)*hq;if(al<.03)gl_Position=vec4(9.,9.,9.,1.);c=vec4(m,al);
  gl_PointSize=max(1.,px*s*(.75+.5*h(r*7.))*(b.y>.5&&ld<.5?1.1:1.));
}`, FC = 'precision mediump float;varying vec4 c;void main(){vec2 q=gl_PointCoord-.5;if(dot(q,q)>.25||c.a<.02)discard;gl_FragColor=vec4(c.rgb*c.a,c.a);}';
  const sh = (k, s) => { const o = gl.createShader(k); gl.shaderSource(o, s); gl.compileShader(o); return o; }, pr = gl.createProgram();
  gl.attachShader(pr, sh(gl.VERTEX_SHADER, VC)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FC)); gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { console.warn(gl.getProgramInfoLog(pr)); return; } gl.useProgram(pr);
  const u = {}; for (const n of ['R', 'O', 'T', 'A', 'g', 't', 'hor', 'gy', 'D', 'px', 'chin', 'quet', 'ld']) u[n] = gl.getUniformLocation(pr, n);
  const goi = P => { const B = new Float32Array(P.length * 7); P.forEach((q, i) => { B.set(q, i * 7); B[i * 7 + 6] = ng(); }); const o = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, o); gl.bufferData(gl.ARRAY_BUFFER, B, gl.STATIC_DRAW); return [o, P.length]; };
  const dat = []; for (let i = 0; i < (nho ? 5000 : 14000); i++) { const z = Math.pow(ng(), 1.7) * 7, x = (ng() * 2 - 1) * (1.6 + z * 1.3); dat.push([x, 0, z - .05, 0, ng(), 0]); }
  const cay = goi(taoCay(nho ? 46000 : 68000)), nen = goi(dat), la = gl.getAttribLocation(pr, 'a'), lb = gl.getAttribLocation(pr, 'b'); gl.enableVertexAttribArray(la); gl.enableVertexAttribArray(lb);
  const dung_ = ([o]) => { gl.bindBuffer(gl.ARRAY_BUFFER, o); gl.vertexAttribPointer(la, 4, gl.FLOAT, false, 28, 0); gl.vertexAttribPointer(lb, 3, gl.FLOAT, false, 28, 16); };
  gl.enable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  let muc = 1, cu = 0, cham = 0, xoay = 0;
  veCay = (t, W, H, G, x, lon, xuong, G1) => {
    const d = Math.min(devicePixelRatio || 1, nho ? 2 : 1.5), w = Math.round(W * d), h = Math.round(H * d); if (cc.width !== w || cc.height !== h) { cc.width = w; cc.height = h; }
    const dt = t - cu; cu = t; if (dt > .026 && dt < .2) { if (++cham > 40 && muc > .4) { muc *= .75; cham = 0; } } else if (cham > 0) cham -= .5;     // máy yếu thì bớt chấm
    gMem += (gDich - gMem) * Math.min(1, dt * 3.2); xoay += (nhin[0] - xoay) * .05;
    gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.uniform2f(u.R, W, H);
    const T = Math.min((G1 - (H < 520 ? 50 : 84)) * .93, W * .95), D = T * 2.2, hor = G - H * (doc ? .07 : .085) * (1 - xuong * .45);
    gl.uniform1f(u.T, T); gl.uniform1f(u.t, t); gl.uniform1f(u.hor, hor); gl.uniform1f(u.gy, G); gl.uniform1f(u.D, D); gl.uniform1f(u.quet, (t * .32) % 2.2 - .1); gl.uniform1f(u.g, gMem);
    gl.uniform1f(u.ld, 1); gl.uniform1f(u.chin, 0); gl.uniform1f(u.A, 0); gl.uniform3f(u.O, 0, 0, 0); gl.uniform1f(u.px, 2 * d); dung_(nen); gl.drawArrays(gl.POINTS, 0, nen[1]);
    gl.uniform1f(u.ld, 0); dung_(cay);
    const ve = (x, z, T, goc, n, px) => { gl.uniform1f(u.T, T); gl.uniform3f(u.O, x, 0, z); gl.uniform1f(u.A, goc); gl.uniform1f(u.px, px * d); gl.drawArrays(gl.POINTS, 0, Math.min(cay[1], Math.floor(n * muc))); };
    const co = T / 300 * (muc < 1 ? 1 / Math.sqrt(muc) : 1), nho_ = T * .7;
    gl.uniform1f(u.chin, .55);       // hàng cây phía sau, chừa lối giữa cho cây chính
    [1.7, 2.6, 3.7, 5, 6.6].forEach((z, i) => { const s = D / (D + z * T), nua = W / 2 / s, b = T * .62; for (let k = 0, X = T * .62; X < nua + b * .4; k++, X = T * .62 + k * b) for (const q of [-1, 1]) ve(q * X, z * T, nho_, X + i * 2 + t * .02, (nho ? 5200 : 9000) / (1 + i * .8), 1.7 * co / s * (.5 + i * .05)); });
    gl.uniform1f(u.chin, tron(.6, 1, lon)); gl.uniform1f(u.g, gMem * (.5 + .5 * lon));
    ve(x - W / 2, 0, T * (.68 + .32 * lon), t * .13 + xoay * .8, cay[1], (nho ? 1.2 : 1.45) * co * (.7 + .3 * lon));
  };
};
let canh = [1, 1, 1, 0, 0, 0, 1], pg = 0, thayGap = false, neoW = [0, 0], reCu = '';
const NHIP = it ? [] : [0, 1].flatMap(b => [0, 1, 2].map(i => { const e = document.createElement('i'); e.className = 'nhip n' + b; rc.after(e); return [e, b, i]; }));
let diemRe = null, gRe = 0, dangCu = 0;
function dungRe(n, dm) {
  const dau = (n.ben ? 1 : -1) * n.ngoai, L = dm * n.dai, N = 16, P = n.P = new Float32Array(N * 2 + 2), kieu = (w, al) => n.ben + '|' + w + '|' + (Math.round(al * 12) / 12).toFixed(3), nhat = .62 - n.u * .22; let x = 0, y = 0, h = n.goc;
  for (let i = 0; i <= N; i++) { P[i * 2] = x; P[i * 2 + 1] = y; h += n.cong / N + Math.sin(i * .9 + n.rung) * .12; x += dau * Math.cos(h) * L / N; y += Math.abs(Math.sin(h)) * L / N * .8 + .4; }
  n.k1 = kieu(1.5, nhat); n.k2 = kieu(2.4, nhat); n.k3 = kieu(.9, nhat * .7);
  for (const k of n.con) { const i = Math.round(k.v * N), Q = k.P = new Float32Array(18); let a = P[i * 2], b = P[i * 2 + 1], hh = n.goc + k.goc; for (let j = 0; j <= 8; j++) { Q[j * 2] = a; Q[j * 2 + 1] = b; hh += Math.sin(j + k.rung) * .16; a += dau * Math.cos(hh) * L * k.dai / 8; b += Math.sin(hh) * L * k.dai / 8 * .8 + .5; } }
}
function veNhip(t) {        // nhịp sáng chạy từ hai tên xuống chỗ gặp nhau, tách khỏi canvas để không phải vẽ lại rễ
  for (const [e, b, i] of NHIP) { const u = (t * .16 + i / 3 + b * .12) % 1; if (!diemRe || u > gRe - .02) { e.style.opacity = 0; continue; } const [x, y] = diemRe(b, u); e.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; e.style.opacity = (Math.min(1, u * 8) * (1 - tron(.8, 1, u))).toFixed(2); }
}
function veRe() {
  const khoa = pg + '|' + rc.clientWidth + '|' + rc.clientHeight + '|' + neoW; if (khoa === reCu) return; reCu = khoa;
  const [W, H] = coCanvas(rc, rx, nho ? 2 : 1.5), cx = rx, xuong = tron(.16, .56, pg), G0 = H * (doc ? .6 : .66), yc = chot.offsetTop, G1 = Math.min(H * (doc ? .475 : .5), yc - H * .21), G = G0 + (G1 - G0) * xuong, gan = tron(.16, .5, pg);
  tren.style.transform = `translateY(${(G - H).toFixed(1)}px)`; canh = [W, H, G, W / 2, tron(.2, .84, pg), xuong, G1];
  const gan_ = nho ? 32 : 62, tong = neoW[0] + neoW[1] + gan_, s = Math.min(1, (W - 24) / tong), ax = W / 2 + (-tong / 2 + neoW[0] / 2) * s, bx = W / 2 + (tong / 2 - neoW[1] / 2) * s;
  const nx1 = W * .25 + (ax - W * .25) * gan, nx2 = W * .75 + (bx - W * .75) * gan, ny = G, xx = W / 2 + (-tong / 2 + neoW[0] + gan_ / 2) * s;
  const dat_ = (e, x, y, k) => { e.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-50%) scale(${k.toFixed(3)})`; };
  const s1 = s * (nho ? 1 : 1.4 - .4 * tron(.16, .4, pg)); dat_(neo[0], nx1, ny, s1); dat_(neo[2], nx2, ny, s1); dat_(neo[1], xx, ny, tron(.44, .54, pg) * 1.15 + .001); neo[1].style.opacity = tron(.44, .5, pg);
  const mo = 1 - tron(.12, .24, pg); phu.forEach(e => { e.style.opacity = mo; e.style.transform = `translateY(${G.toFixed(1)}px)`; }); canh[3] = W / 2 + (xx - W / 2) * gan;
  const kc = tron(.8, .9, pg); chot.style.opacity = kc; chot.style.transform = `translate(-50%,${((1 - kc) * 26).toFixed(1)}px)`;
  cx.clearRect(0, 0, W, H); diemRe = null; if (G > H - 1) return;
  // lòng đất: các tầng sáng dần tới tối, có hạt
  const nen = cx.createLinearGradient(0, G, 0, G + H * .74); nen.addColorStop(0, '#4A2A17'); nen.addColorStop(.1, '#33200F'); nen.addColorStop(.36, '#1D1B0E'); nen.addColorStop(.72, '#0F1F11'); nen.addColorStop(1, '#0C1F10');
  const bo = x => G - 9 + Math.sin(x * .011) * 5 + Math.sin(x * .037 + 2) * 3;
  cx.fillStyle = nen; cx.beginPath(); cx.moveTo(0, H); for (let x = 0; x <= W + 12; x += 12) cx.lineTo(x, bo(x)); cx.lineTo(W, H); cx.fill();
  for (let i = 1; i < 6; i++) { const y = G + H * (.05 + .125 * i * (.7 + i * .06)); cx.strokeStyle = `rgba(245,228,161,${(.13 - i * .018).toFixed(3)})`; cx.lineWidth = 1; cx.beginPath(); for (let x = 0; x <= W + 16; x += 16) { const Y = y + Math.sin(x * .006 + i * 1.9) * 12 + Math.sin(x * .017 + i) * 5; x ? cx.lineTo(x, Y) : cx.moveTo(x, Y); } cx.stroke(); }
  for (const [x, y, r, a] of HOT) { const Y = G + 14 + y * H * .74; if (Y > H) continue; cx.fillStyle = `rgba(214,170,120,${(.34 * a * (1 - y)).toFixed(3)})`; cx.beginPath(); cx.arc(x * W, Y, r, 0, 7); cx.fill(); }
  const g = tron(.12, .76, pg), sau = Math.min(H * .27, (yc - G1) * 1.02), amp = Math.min(W * .06, 62), A = [W / 2 - ax, bx - W / 2], lx0 = xx;
  const diem = (b, u) => { const k = tron(0, .46, u), f = Math.max(0, u - .3) / .7 * Math.PI * 2.6, dau = b ? 1 : -1, r = (b ? bx - lx0 : lx0 - ax) * (1 - k) + amp * k * (1 - .35 * u); return [lx0 + dau * r * Math.cos(f) + Math.sin(u * 17 + b * 3) * 3, G + 6 + u * sau, dau * Math.sin(f)]; };
  diemRe = diem; gRe = g; cx.lineCap = cx.lineJoin = 'round';
  const bo_ = new Map();
  // rễ con trước, rễ cái sau
  const dm = Math.min(W * (nho ? .3 : .34), H * .55);
  if (dangCu !== dm) { dangCu = dm; for (const n of RE) dungRe(n, dm); }
  const them = (kh, P, x0, y0, c) => {
    let D = bo_.get(kh); if (!D) bo_.set(kh, D = new Path2D());
    const i = Math.floor(c), f = c - i; D.moveTo(x0 + P[0], y0 + P[1]);
    for (let k = 1; k <= i; k++) D.lineTo(x0 + P[k * 2], y0 + P[k * 2 + 1]);
    if (f && P.length > i * 2 + 3) D.lineTo(x0 + P[i * 2] + (P[i * 2 + 2] - P[i * 2]) * f, y0 + P[i * 2 + 1] + (P[i * 2 + 3] - P[i * 2 + 1]) * f);
  };
  for (const n of RE) {
    const m = kep((g * 1.18 - n.u) / .3); if (m <= 0) break;
    const [x0, y0] = diem(n.ben, n.u), c = 16 * m;
    them(n.k1, n.P, x0, y0, c); them(n.k2, n.P, x0, y0, Math.min(c, 7.2));
    for (const k of n.con) { const mm = kep((m - k.v) / .35); if (mm > 0) them(n.k3, k.P, x0, y0, 8 * mm); }
  }
  for (const [kh, P] of bo_) { const [b, w, al] = kh.split('|'); cx.strokeStyle = MAU[b]; cx.lineWidth = +w; cx.globalAlpha = +al; cx.stroke(P); }
  cx.globalAlpha = 1;
  // hai rễ cái xoắn quanh nhau, đoạn khuất vẽ trước
  const M = 90, het = Math.floor(M * g), doan = [];
  for (const b of [0, 1]) for (let i = 0; i < het; i++) { const P = diem(b, i / M), Q = diem(b, (i + 1) / M); doan.push([P[2] + Q[2], b, P, Q, i / M]); }
  doan.sort((a, b) => a[0] - b[0]);
  for (const [z, b, P, Q, u] of doan) {
    const w = (nho ? 6.5 : 11) * (1 - u * .72) + 1; cx.globalAlpha = 1 - tron(.86, 1, u) * .8;
    if (z > .2 && u > .3) { cx.strokeStyle = '#16200F'; cx.lineWidth = w + 5; cx.lineCap = 'butt'; cx.beginPath(); cx.moveTo(P[0], P[1]); cx.lineTo(Q[0], Q[1]); cx.stroke(); cx.lineCap = 'round'; }
    cx.strokeStyle = MAU[b]; cx.lineWidth = w; cx.beginPath(); cx.moveTo(P[0], P[1]); cx.lineTo(Q[0], Q[1]); cx.stroke();
  }
  cx.globalAlpha = 1;
  if (kc > 0) { const y = chot.offsetTop - 84, m = cx.createLinearGradient(0, y, 0, y + 90); m.addColorStop(0, 'rgba(12,31,16,0)'); m.addColorStop(1, `rgba(12,31,16,${(.94 * kc).toFixed(3)})`); cx.fillStyle = m; cx.fillRect(0, y, W, H - y); }
}
const doNeo = () => { neoW = [neo[0].firstElementChild.offsetWidth, neo[2].firstElementChild.offsetWidth]; };
doNeo(); addEventListener('resize', doNeo); document.fonts && document.fonts.ready.then(doNeo);

/* ---------- Lời dẫn: sáng dần theo cuộn, ảnh nằm trong câu ---------- */
const loi = $('#loi');
loi.innerHTML = loi.textContent.split(/\s+/).map(w => { const m = w.match(/^\[(.+)\]$/); return m ? `<span class="a" role="presentation" style="background-image:url(m/${m[1]}-nho.webp)${m[1] === 'real-flower' ? ';background-size:320%;background-position:42% 44%' : ''}"></span>` : `<span class="t">${w.replace(/_/g, nho && !/cần|Phạm/.test(w) ? ' ' : "\u00a0")}</span>`; }).join(' ');
const tu = [...loi.children], tuCu = [];

/* ---------- Các luống đất dao động như sóng âm ---------- */
const song = $('#song'), lc = $('#luong'), lx = lc.getContext('2d'), pha = $$('.pha'), vach = $$('.thanh b');
const HANG = nho ? 30 : 46, DIEM = nho ? 130 : 190, THO = doc ? .46 : 1, KHAT = doc ? .5 : .85;
let tro = [.5, 0], troMem = [.5, 0];
lc.parentElement.addEventListener('pointermove', e => { tro = [e.clientX / innerWidth, 1]; });
lc.parentElement.addEventListener('pointerleave', () => { tro[1] = 0; });
const nhieu = (x, s) => Math.sin(x * 1.7 + s) * .5 + Math.sin(x * 3.1 - s * 1.3) * .3 + Math.sin(x * 6.7 + s * 2.1) * .2;
function dang(x, z, t, p) {             // độ cao: khát (gấp, vụn), chua (nghẹn), khoẻ (dài, sâu)
  const e = Math.exp(-Math.pow((x - .5) * 3.1, 2)), k1 = tron(.28, .4, p), k2 = tron(.6, .72, p);
  const a = k1 === 1 || k2 === 1 ? 0 : Math.abs(nhieu(x * 34 * THO + z * 5, t * 2.6 + z * 11)) * (.35 + .65 * Math.abs(Math.sin(x * 90 * THO + z * 40 * THO + t * 3))) * KHAT;
  const b = !k1 || k2 === 1 ? 0 : Math.max(0, nhieu(x * 15 + z * 3, t * .7 + z * 5)) * .42 * (.4 + .6 * Math.sin(z * 9 + t * .5) ** 2);
  const c = !k2 ? 0 : (Math.sin(x * 15 - t * 1.15 + z * 7) * .5 + .5) * 1.5 + nhieu(x * 6, t * .5 + z * 3) * .22;
  const h = (a * (1 - k1) + b * k1) * (1 - k2) + c * k2;
  return h * e + (troMem[1] < .003 ? 0 : troMem[1] * Math.exp(-Math.pow((x - troMem[0]) * 9, 2)) * (.45 + .55 * Math.sin(t * 5 + z * 14)) * .8);
}
function veLuong(cx, W, H, t, p, hang, diem, dinh, day, bien, be = .62) {
  cx.fillStyle = '#0C1F10'; cx.fillRect(0, 0, W, H);
  const k2 = tron(.6, .72, p), k1 = tron(.28, .4, p);
  const gr = cx.createLinearGradient(0, 0, W, 0);
  const mau = k2 > .5 ? ['126,216,57', '245,228,161', '81,173,202'] : k1 > .5 ? ['97,153,108', '181,227,131', '97,153,108'] : ['190,120,70', '245,228,161', '190,120,70'];
  gr.addColorStop(0, `rgba(${mau[0]},.0)`); gr.addColorStop(.22, `rgba(${mau[0]},.75)`); gr.addColorStop(.5, `rgba(${mau[1]},1)`); gr.addColorStop(.78, `rgba(${mau[2]},.75)`); gr.addColorStop(1, `rgba(${mau[2]},0)`);
  for (let j = 0; j < hang; j++) {
    const z = j / (hang - 1), zz = z * z * .75 + z * .25, y0 = dinh + (day - dinh) * zz, rong = W * (be + 1.1 * zz), cao = bien * (.3 + zz * .95);
    const duong = new Path2D();
    for (let i = 0; i <= diem; i++) { const x = i / diem, X = W / 2 + (x - .5) * rong, Y = y0 - dang(x, z, t, p) * cao; i ? duong.lineTo(X, Y) : duong.moveTo(X, Y); }
    const nen = new Path2D(duong); nen.lineTo(W / 2 + rong / 2, y0 + 60 + cao); nen.lineTo(W / 2 - rong / 2, y0 + 60 + cao); nen.closePath();
    cx.globalAlpha = 1; cx.fillStyle = 'rgba(12,31,16,.94)'; cx.fill(nen);
    cx.strokeStyle = gr; cx.lineWidth = .8 + zz * 1.5; cx.globalAlpha = .28 + .72 * zz; cx.stroke(duong); cx.globalAlpha = 1;
  }
}
let thaySong = false, p = 0;

/* ---------- Ba chương ---------- */
const ch = $$('.ch'), moCh = b => ch.forEach(x => { x.classList.toggle('mo', x === b); x.setAttribute('aria-expanded', x === b); });
if (nho) ch.forEach(b => { b.classList.add('mo'); b.tabIndex = -1; b.removeAttribute('aria-expanded'); b.setAttribute('role', 'group'); });
else ch.forEach(b => { b.addEventListener('click', () => moCh(b)); b.addEventListener('focus', () => moCh(b)); b.addEventListener('pointerenter', () => moCh(b)); });

/* ---------- Cuộn và vòng vẽ ---------- */
// hoạ tiết ô vuông của FarmBlock sau lưng chuyên gia, thỉnh thoảng lật một ô
const MAU_O = ['bars', 'ring', 'hour', 'ring', 'lines', 'hour', 'ring', 'star', 'ring', 'bars', 'hour', 'lines'];
$$('.ht').forEach((h, r) => { h.innerHTML = Array.from({length: 12 * 9}, (_, i) => `<svg><use href="#m-${MAU_O[(i % 12 * 5 + (i / 12 | 0) * 7 + (i / 12 | 0) % 3 + r) % 12]}"/></svg>`).join('');
  if (!it) { let thay = false; new IntersectionObserver(([e]) => { thay = e.isIntersecting; }).observe(h); setInterval(() => { if (thay && !document.hidden) h.children[(Math.random() * 6 | 0) * 12 + (Math.random() * 7 | 0)].classList.toggle('lat'); }, 1100); } });

const nav = $('#nav');
let vt = {}, canCuon = true, pCu = -1, kCu = -1;
const doVt = () => { const tr = e => e.getBoundingClientRect().top + scrollY; vt = {H: innerHeight, hero: hero.offsetHeight, loi: tr(loi), loiH: loi.offsetHeight, gap: tr(gap), gapH: gap.offsetHeight - gap.firstElementChild.offsetHeight, song: tr(song), songH: song.offsetHeight - song.firstElementChild.offsetHeight || 1}; canCuon = true; };
function cuon() {            // chạy một lần mỗi khung hình, không đo lại bố cục
  canCuon = false; const y = scrollY, H = vt.H, h = kep(y / vt.hero);
  if (h !== pCu) { media.style.transform = `scale(${(1 - h * .1).toFixed(4)})`; if (!nho) media.style.borderRadius = (h * 44).toFixed(1) + 'px'; pCu = h; }
  nav.classList.toggle('solid', y > H * .8);
  const q = (H * .86 - vt.loi + y) / (vt.loiH + H * .34);
  tu.forEach((w, i) => { const o = it ? 1 : kep(q * tu.length - i).toFixed(2); if (o !== tuCu[i]) { w.style.setProperty('--o', o); tuCu[i] = o; } });
  pg = kep((y - vt.gap) / vt.gapH); gDich = it ? 1 : tron(.1, .95, (y - vt.gap + H) / H); const p1 = kep((y - vt.song) / vt.songH);
  if (p1 !== p || kCu < 0) { p = p1; const k = p < .34 ? 0 : p < .66 ? 1 : 2; if (k !== kCu) { pha.forEach((x, i) => x.classList.toggle('on', i === k)); kCu = k; } vach.forEach((v, i) => v.style.setProperty('--v', kep(p * 3 - i).toFixed(3))); }
}
addEventListener('scroll', () => { canCuon = true; }, {passive: true}); addEventListener('resize', doVt); new ResizeObserver(doVt).observe(document.body); doVt(); cuon();

const io = new IntersectionObserver(es => es.forEach(e => {
  if (e.target === hero) { thayHero = e.isIntersecting; if (thayHero) phatHero(); else vid.pause(); }
  else if (e.target === gap) thayGap = e.isIntersecting;
  else if (e.target === song) thaySong = e.isIntersecting;
  else if (e.isIntersecting) { e.target.classList.add('on'); io.unobserve(e.target); }
}), {threshold: 0});
[hero, gap, song, ...$$('.vao')].forEach(x => io.observe(x));
const bm = $('#bm'), io2 = new IntersectionObserver(([e]) => { if (it) return; if (e.isIntersecting) { if (!bm.src) bm.src = 'm/binh-minh.mp4'; bm.play().catch(() => {}); } else bm.pause(); }, {rootMargin: '300px'});
io2.observe($('#ket'));
// ảnh nền ở dưới chỉ tải khi sắp cuộn tới; hiệu ứng ngoài màn hình thì tạm dừng
const io3 = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('nap'); if (e.target === gap) dungCay(); io3.unobserve(e.target); } }), {rootMargin: '120% 0px'});
sauTai(() => [gap, loi, $('#ket')].forEach(x => io3.observe(x)));
const io4 = new IntersectionObserver(es => es.forEach(e => e.target.classList.toggle('ngung', !e.isIntersecting)));
$$('.btn-thay,.grad').forEach(x => io4.observe(x));

function vong() {
  const t = gio();
  if (canCuon) cuon();
  veHero();
  if (thayGap) { veRe(); veCay(it ? 3 : t, ...canh); veNhip(t); }
  if (thaySong && !it) {
    troMem[0] += (tro[0] - troMem[0]) * .08; troMem[1] += (tro[1] - troMem[1]) * .06;
    const [w, h] = coCanvas(lc, lx); veLuong(lx, w, h, t, p, HANG, DIEM, h * (doc ? .455 : .56), h * 1.04, h * (doc ? .15 : .17), doc ? .95 : .62);
  }
  requestAnimationFrame(vong);
}
requestAnimationFrame(vong);
}
