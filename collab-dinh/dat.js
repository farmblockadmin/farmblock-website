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

/* ---------- Hai vòng sóng lan từ hai cái tên, chỗ giao nhau hiện ra mảnh đất thật ---------- */
const gap = $('#gap'), sc = $('#giao'), toi = $('#toi'), neo = ['#neo1', '#neox', '#neo2'].map(x => $(x)), phu = $$('.phu'), chot = $('#chot');
let veSong = () => {}, gMem = it ? 1 : 0, gDich = 0;
const FG = `precision highp float;uniform sampler2D T;uniform vec2 V,I,A,B;uniform float ra,rb,t,ket;
  float s1(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);
   #define h(q) fract(sin(dot(q,vec2(41.3,289.1)))*4375.5)
   return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
  vec2 song(vec2 p,vec2 c,float r){float d=distance(p,c),e=d-r;float w=sin(e*.075)*exp(-abs(e)*.011)*step(1.,r)*smoothstep(40.,0.,e);return normalize(p-c+.001)*w*9.;}
  void main(){vec2 p=vec2(gl_FragCoord.x,V.y-gl_FragCoord.y);float u=V.x/1440.;u=max(u,.62*V.y/900.);vec2 q=p/u,a=A/u,b=B/u;float Ra=ra/u,Rb=rb/u;
   vec2 dd=(song(q,a,Ra)+song(q,b,Rb))*(1.-ket*.85);float vo=(s1(q*.012+t*.12)-.5)*16.*(1.-ket);
   float da=distance(q,a)-Ra+vo,db=distance(q,b)-Rb-vo;float ma=smoothstep(1.5,-1.5,da),mb=smoothstep(1.5,-1.5,db);
   vec2 pp=p+dd*u;float r=max(V.x/I.x,V.y/I.y)*(1.06-.06*ket);vec2 uv=((pp-V*.5)/r+I*vec2(.5,.5))/I;vec3 m=texture2D(T,clamp(uv,.001,.999)).rgb;float l=dot(m,vec3(.3,.59,.11));
   vec3 nen=mix(vec3(.030,.082,.044),vec3(.11,.22,.13),l*.95);
   vec2 gr=abs(fract(q/34.)-.5)*34.;float cham=smoothstep(4.6*(.35+l*1.5),3.4*(.35+l*1.5),length(gr));vec3 fb=mix(vec3(.05,.16,.08),vec3(.36,.62,.30),l*1.05);fb=mix(fb,vec3(.80,.97,.58),cham*.8);
   vec2 e1=mat2(.8,.6,-.6,.8)*q;float cao=s1(q*.0046+3.)+.6*s1(e1*.0061+9.)+.22*s1(q.yx*.013);float k=abs(fract(cao*9.)-.5);float dm=smoothstep(.07,.03,k);vec3 cg=mix(vec3(.19,.085,.035),vec3(.80,.47,.24),l*1.15);cg=mix(cg,vec3(1.,.90,.66),dm*.62);
   vec3 that=pow(m,vec3(.95));
   vec3 o=mix(nen,fb,ma);o=mix(o,cg,mb*(1.-ma));o=mix(o,that,ma*mb);
   float va=exp(-abs(da)*.5)+.35*exp(-abs(da)*.05),vb=exp(-abs(db)*.5)+.35*exp(-abs(db)*.05);
   for(int i=1;i<4;i++){float n=float(i);va+=.32/n*exp(-abs(da-26.*n*(1.+.1*n))*.55);vb+=.32/n*exp(-abs(db-26.*n*(1.+.1*n))*.55);}
   o+=(vec3(.71,.95,.45)*va*step(1.,Ra)+vec3(1.,.86,.50)*vb*step(1.,Rb))*.55*(1.-ket);gl_FragColor=vec4(o,1.);}`;
const dungSong = () => {
  const anh = new Image(), gl = sc.getContext('webgl', {alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance'}), tep = doc ? 'm/toan-dt.webp' : 'm/toan.webp';
  const phang = () => { gap.firstElementChild.style.background = `url(${tep}) center/cover`; sc.style.display = 'none'; };
  if (!gl) return phang();
  const sh = (k, x) => { const o = gl.createShader(k); gl.shaderSource(o, x); gl.compileShader(o); return o; }, pr = gl.createProgram();
  gl.attachShader(pr, sh(gl.VERTEX_SHADER, 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}')); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FG)); gl.bindAttribLocation(pr, 0, 'a'); gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { console.warn(gl.getProgramInfoLog(pr)); return phang(); }
  gl.useProgram(pr); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const u = {}; for (const n of ['V', 'I', 'A', 'B', 'ra', 'rb', 't', 'ket']) u[n] = gl.getUniformLocation(pr, n);
  let net = nho ? 1.6 : 1.4, cu = 0, dem = 0, cham = 0, khoa = '';
  anh.onload = () => {
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, anh);
    for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, b);
    veSong = (t, W, H, A, B, ra, rb, ket) => {
      const dt = t - cu; cu = t; if (dt < .2 && dt > 0) { cham += dt; if (++dem === 40) { if (cham / dem > .021 && net > .7) net *= .8; cham = dem = 0; } }      // máy yếu thì hạ độ nét
      const k = ket >= 1 ? [W, H, net].join() : ''; if (k && k === khoa) return; khoa = k;                                                                       // đất đã hiện trọn thì thôi vẽ lại
      const d = Math.min(devicePixelRatio || 1, net), w = Math.round(W * d), h = Math.round(H * d); if (sc.width !== w || sc.height !== h) { sc.width = w; sc.height = h; }
      gl.viewport(0, 0, w, h); gl.uniform2f(u.V, w, h); gl.uniform2f(u.I, anh.naturalWidth, anh.naturalHeight); gl.uniform2f(u.A, A[0] * d, A[1] * d); gl.uniform2f(u.B, B[0] * d, B[1] * d);
      gl.uniform1f(u.ra, ra * d); gl.uniform1f(u.rb, rb * d); gl.uniform1f(u.t, t); gl.uniform1f(u.ket, ket); gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
  };
  sc.addEventListener('webglcontextlost', () => { veSong = () => {}; phang(); });
  anh.src = tep;
};
let pg = 0, pm = 0, thayGap = false, neoW = [0, 0], tCu = 0;
function veGap(t) {
  const dt = Math.min(.1, t - tCu); tCu = t; const e_ = 1 - Math.exp(-dt * 11);
  pm = it || Math.abs(pg - pm) < .0004 ? pg : pm + (pg - pm) * e_; gMem += (gDich - gMem) * (it ? 1 : 1 - Math.exp(-dt * 5));
  const W = gap.clientWidth, H = gap.firstElementChild.clientHeight, x = pm, g_ = nho ? 32 : 62, tong = neoW[0] + neoW[1] + g_, s = Math.min(1, (W - 24) / tong), yk = H * (H < 520 ? .36 : .42);
  const A = doc ? [W / 2, H * .3] : [W * .25, H * .5], B = doc ? [W / 2, H * .71] : [W * .75, H * .5], gan = tron(.46, .74, x), tr = (a, b) => a + (b - a) * gan;
  const dat_ = (e, x, y, k) => { e.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-50%) scale(${k.toFixed(3)})`; };
  const s1 = nho ? 1 + (s - 1) * gan : 1.12 - .12 * gan, x1 = W / 2 + (-tong / 2 + neoW[0] / 2) * s, x2 = W / 2 + (tong / 2 - neoW[1] / 2) * s, kx = tron(.68, .78, x);
  dat_(neo[0], tr(A[0], x1), tr(A[1], yk), s1); dat_(neo[2], tr(B[0], x2), tr(B[1], yk), s1); dat_(neo[1], W / 2 + (-tong / 2 + neoW[0] + g_ / 2) * s, yk, .3 + .85 * kx); neo[1].style.opacity = kx;
  const mo = 1 - tron(.5, .6, x); phu.forEach(e => { e.style.opacity = mo; });
  const kc = tron(.8, .92, x); toi.style.opacity = chot.style.opacity = kc; chot.style.transform = `translate(-50%,${((1 - kc) * 30).toFixed(1)}px)`;
  // bán kính: nở theo lúc cảnh hiện ra, chạm nhau quanh 1/3 đoạn cuộn, rồi phủ kín màn
  const lon = Math.pow(tron(.32, .82, x), 1.5), dau = doc ? Math.min(W * .31, H * .17) : Math.min(H * .3, W * .2), cham_ = (doc ? H * .41 : W * .5) * .6, r = (dau + (cham_ - dau) * tron(0, .34, x)) * gMem, R = r + (Math.hypot(W, H) * 1.02 - r) * lon, th = it ? 0 : (1 - lon) * 5 * gMem;
  veSong(it ? 3 : t, W, H, A, B, R + Math.sin(t * 1.2) * th, R + Math.sin(t * .9 + 2) * th, tron(.68, .84, x));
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
  pg = kep((y - vt.gap) / vt.gapH); gDich = it ? 1 : tron(.35, 1, (y - vt.gap + H) / H); const p1 = kep((y - vt.song) / vt.songH);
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
const io3 = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('nap'); if (e.target === gap) dungSong(); io3.unobserve(e.target); } }), {rootMargin: '120% 0px'});
sauTai(() => [gap, loi, $('#ket')].forEach(x => io3.observe(x)));
const io4 = new IntersectionObserver(es => es.forEach(e => e.target.classList.toggle('ngung', !e.isIntersecting)));
$$('.btn-thay,.grad').forEach(x => io4.observe(x));

function vong() {
  const t = gio();
  if (canCuon) cuon();
  veHero();
  if (thayGap) veGap(t);
  if (thaySong && !it) {
    troMem[0] += (tro[0] - troMem[0]) * .08; troMem[1] += (tro[1] - troMem[1]) * .06;
    const [w, h] = coCanvas(lc, lx); veLuong(lx, w, h, t, p, HANG, DIEM, h * (doc ? .455 : .56), h * 1.04, h * (doc ? .15 : .17), doc ? .95 : .62);
  }
  requestAnimationFrame(vong);
}
requestAnimationFrame(vong);
}
