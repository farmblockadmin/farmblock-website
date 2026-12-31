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
$$('[data-thay]').forEach(b => {
  const dap = () => { if (it || !hero.contains(b)) return; const r = b.getBoundingClientRect(), m = media.getBoundingClientRect(); danSong((r.left + r.width / 2 - m.left) / m.width, (r.top - m.top) / m.height, 1.5); };
  b.addEventListener('pointerenter', dap); b.addEventListener('focus', dap);
});
/* ---------- Hai vòng sóng lan từ hai cái tên, chỗ giao nhau hiện ra mảnh đất thật ---------- */
const gap = $('#chuyen-gia'), sc = $('#giao');
let veSong = null;
const FG = `precision highp float;uniform sampler2D T;uniform vec2 V,I,A,B;uniform float ra,rb,t,ket,lai;
  float s1(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);
   #define h(q) fract(sin(dot(q,vec2(41.3,289.1)))*4375.5)
   return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
  vec2 song(vec2 p,vec2 c,float r){float d=distance(p,c),e=d-r;float w=sin(e*.075)*exp(-abs(e)*.011)*(1.+lai*.6)*step(1.,r)*smoothstep(40.,0.,e);return normalize(p-c+.001)*w*9.;}
  void main(){vec2 p=vec2(gl_FragCoord.x,V.y-gl_FragCoord.y);float u=V.x/1440.;u=max(u,.62*V.y/900.);vec2 q=p/u,a=A/u,b=B/u;float Ra=ra/u,Rb=rb/u;
   vec2 dd=(song(q,a,Ra)+song(q,b,Rb))*(1.-ket*.85);float vo=(s1(q*.012+t*.12)-.5)*16.*(1.-ket);
   float da=distance(q,a)-Ra+vo,db=distance(q,b)-Rb-vo;float ma=smoothstep(1.5,-1.5,da),mb=smoothstep(1.5,-1.5,db);
   vec2 pp=p+dd*u;float r=max(V.x/I.x,V.y/I.y)*(1.06-.06*max(ket,lai));vec2 uv=((pp-V*.5)/r+I*vec2(.5,.5))/I;vec3 m=texture2D(T,clamp(uv,.001,.999)).rgb;float l=dot(m,vec3(.3,.59,.11));
   vec3 nen=mix(vec3(.030,.082,.044),vec3(.11,.22,.13),l*.95);
   vec2 gr=abs(fract(q/34.)-.5)*34.;float cham=smoothstep(4.6*(.35+l*1.5),3.4*(.35+l*1.5),length(gr));vec3 fb=mix(vec3(.05,.16,.08),vec3(.36,.62,.30),l*1.05);fb=mix(fb,vec3(.80,.97,.58),cham*.8);
   vec2 e1=mat2(.8,.6,-.6,.8)*q;float cao=s1(q*.0046+3.)+.6*s1(e1*.0061+9.)+.22*s1(q.yx*.013);float k=abs(fract(cao*9.)-.5);float dm=smoothstep(.07,.03,k);vec3 cg=mix(vec3(.19,.085,.035),vec3(.80,.47,.24),l*1.15);cg=mix(cg,vec3(1.,.90,.66),dm*.62);
   vec3 that=pow(m,vec3(.95));
   nen=mix(nen,that,lai);fb=mix(fb,mix(that,fb,.42),lai);cg=mix(cg,mix(that,cg,.38),lai);   // từ lượt sóng thứ hai, đất đã hiện nên chỉ phủ nhẹ
   vec3 o=mix(nen,fb,ma);o=mix(o,cg,mb*(1.-ma));o=mix(o,that,ma*mb);
   float va=exp(-abs(da)*.5)+.35*exp(-abs(da)*.05),vb=exp(-abs(db)*.5)+.35*exp(-abs(db)*.05);
   for(int i=1;i<4;i++){float n=float(i);va+=.32/n*exp(-abs(da-26.*n*(1.+.1*n))*.55);vb+=.32/n*exp(-abs(db-26.*n*(1.+.1*n))*.55);}
   o+=(vec3(.71,.95,.45)*va*step(1.,Ra)+vec3(1.,.86,.50)*vb*step(1.,Rb))*.55*(1.-ket);gl_FragColor=vec4(o,1.);}`;
const dungSong = () => {
  const anh = new Image(), gl = sc.getContext('webgl', {alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance'}), tep = doc ? 'm/toan-dt.webp' : 'm/toan.webp';
  const phang = () => { gap.style.background = `url(${tep}) center/cover`; sc.style.display = 'none'; };
  if (!gl) return phang();
  const sh = (k, x) => { const o = gl.createShader(k); gl.shaderSource(o, x); gl.compileShader(o); return o; }, pr = gl.createProgram();
  gl.attachShader(pr, sh(gl.VERTEX_SHADER, 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}')); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FG)); gl.bindAttribLocation(pr, 0, 'a'); gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { console.warn(gl.getProgramInfoLog(pr)); return phang(); }
  gl.useProgram(pr); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const u = {}; for (const n of ['V', 'I', 'A', 'B', 'ra', 'rb', 't', 'ket', 'lai']) u[n] = gl.getUniformLocation(pr, n);
  let net = nho ? 1.6 : 1.4, cu = 0, dem = 0, cham = 0, khoa = '';
  anh.onload = () => {
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, anh);
    for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, b);
    veSong = (t, W, H, A, B, ra, rb, ket, lai) => {
      const dt = t - cu; cu = t; if (dt < .2 && dt > 0) { cham += dt; if (++dem === 40) { if (cham / dem > .021 && net > .7) net *= .8; cham = dem = 0; } }      // máy yếu thì hạ độ nét
      const k = ket >= 1 ? [W, H, net].join() : ''; if (k && k === khoa) return; khoa = k;                                                                       // đất đã hiện trọn thì thôi vẽ lại
      const d = Math.min(devicePixelRatio || 1, net), w = Math.round(W * d), h = Math.round(H * d); if (sc.width !== w || sc.height !== h) { sc.width = w; sc.height = h; }
      gl.viewport(0, 0, w, h); gl.uniform2f(u.V, w, h); gl.uniform2f(u.I, anh.naturalWidth, anh.naturalHeight); gl.uniform2f(u.A, A[0] * d, A[1] * d); gl.uniform2f(u.B, B[0] * d, B[1] * d);
      gl.uniform1f(u.ra, ra * d); gl.uniform1f(u.rb, rb * d); gl.uniform1f(u.t, t); gl.uniform1f(u.ket, ket); gl.uniform1f(u.lai, lai); gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
  };
  sc.addEventListener('webglcontextlost', () => { veSong = null; phang(); });
  anh.src = tep;
};
let thayGap = false, tGap = -1, luot = 0, W = 0, H = 0, A = [0, 0], B = [0, 0];
const doGap = () => {        // tâm sóng: logo FarmBlock và ngực chuyên gia
  W = gap.clientWidth; H = gap.clientHeight; const g = gap.getBoundingClientRect(), tam = (e, k) => { const r = e.getBoundingClientRect(); return [r.left - g.left + r.width / 2, r.top - g.top + r.height * k]; };
  A = tam($('#nguon1'), .5); B = tam($('#nguon2 img'), .3); };
doGap(); addEventListener('resize', doGap); document.fonts && document.fonts.ready.then(doGap);
const LAN = 6.2, NGHI = 4.4;  // sóng lan hết màn, rồi nghỉ, rồi lan lượt mới
function veGap(t) {
  if (!veSong || !thayGap) return;
  if (it) return veSong(3, W, H, A, B, 9999, 9999, 1, 1);
  if (tGap < 0) { tGap = t; luot = 0; doGap(); }
  if (t - tGap > LAN + NGHI) { tGap = t; luot++; doGap(); }
  const x = kep((t - tGap) / LAN), R = Math.hypot(W, H) * 1.05 * (.34 * tron(0, .5, x) + .66 * Math.pow(tron(.3, 1, x), 1.4));
  veSong(t, W, H, A, B, R, R, tron(.72, 1, x), luot ? 1 : 0);
}

/* ---------- Cuộn và vòng vẽ ---------- */
const nav = $('#nav');
let vt = {}, canCuon = true, pCu = -1;
const doVt = () => { vt = {H: innerHeight, hero: hero.offsetHeight}; canCuon = true; };
function cuon() {            // chạy một lần mỗi khung hình, không đo lại bố cục
  canCuon = false; const y = scrollY, h = kep(y / vt.hero);
  if (h !== pCu) { media.style.transform = `scale(${(1 - h * .1).toFixed(4)})`; if (!nho) media.style.borderRadius = (h * 44).toFixed(1) + 'px'; pCu = h; }
  nav.classList.toggle('solid', y > vt.H * .8);
}
addEventListener('scroll', () => { canCuon = true; }, {passive: true}); addEventListener('resize', doVt); new ResizeObserver(doVt).observe(document.body); doVt(); cuon();

const io = new IntersectionObserver(es => es.forEach(e => {
  if (e.target === hero) { thayHero = e.intersectionRatio > .01; if (thayHero) phatHero(); else vid.pause(); }
  else if (e.target === gap) { thayGap = e.intersectionRatio > .5; if (e.intersectionRatio < .02) tGap = -1; }
  else if (e.isIntersecting) { e.target.classList.add('on'); io.unobserve(e.target); }
}), {threshold: [0, .02, .5]});
[hero, gap, ...$$('.vao')].forEach(x => io.observe(x));
sauTai(() => { dungSong(); ket.classList.add('nap'); });
const bm = $('#bm'), ket = $('#ket');
new IntersectionObserver(([e]) => { if (it || tietKiem) return; if (e.isIntersecting) { if (!bm.src) bm.src = 'm/binh-minh.mp4'; bm.play().catch(() => {}); } else bm.pause(); }, {rootMargin: '-2px'}).observe(ket);
const io4 = new IntersectionObserver(es => es.forEach(e => e.target.classList.toggle('ngung', !e.isIntersecting)));
$$('.btn-thay,.grad').forEach(x => io4.observe(x));

function vong() {
  const t = gio();
  if (canCuon) cuon();
  veHero();
  veGap(t);
  requestAnimationFrame(vong);
}
requestAnimationFrame(vong);
}
