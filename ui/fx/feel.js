// ── 손맛 ── 카드를 끌어서 던지기, 내리꽂힘, 진형 점수 쌓기, 점수 굴리기. 환경 설정의 '손맛'(끔·약·중·강)으로 조절
// 움직이는 동안의 카드는 화면 위 WebGL 캔버스(#feel)에 휘어지는 판으로 그리고, 멈추면 원래 카드(DOM)를 다시 보여 줌. 쉴 때는 그리지 않음
// '끔'이거나 WebGL2를 못 쓰면 FEEL.on이 false가 되어 예전 연출이 그대로 나옴
const FEEL = (() => {
  const KEY = 'jjg_feel', LV = [0, .5, 1, 1.7], NM = ['끔', '약', '중', '강'], calm = matchMedia('(prefers-reduced-motion:reduce)');
  let lv = 2; try { const v = localStorage.getItem(KEY); lv = v !== null && LV[+v] !== undefined ? +v : calm.matches ? 1 : 2; } catch (e) { }
  let dead = false, G = null, W = 0, H = 0, D = 1, on = false, last = 0, T = 0, shake = 0, sx = 0, sy = 0, stop = 0, parts = [], mesh = [], queue = [], hid = new Map(), drag = null, from = new Map(), g0 = -1;
  const K = () => LV[lv], act = () => lv > 0 && !dead, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), rnd = (a, b) => a + Math.random() * (b - a), mid = r => ({ x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height });
  const handEl = uid => document.querySelector(`#hand .card[data-uid="${uid}"]`);

  // 효과 조각 8x8 도트 그림: 이름 → 줄마다 #이 점
  const GLY = [['heart', '.##..##./########/########/########/.######./..####../...##...'], ['up', '...##.../..####../.######./########/..####../..####../..####..'], ['flame', '....#.../...##.../..###.#./.####.##/.#######/##.####./##..###./.#####..'],
    ['drop', '...#..../...##.../..####../.######./########/###.####/.######./..####..'], ['petal', '..##..../.####.../######../#######./.#######/..######/...####./....##..'], ['rock', '...##.../..####../.###.##./.##.###./###.####/########/########'],
    ['star', '...#..../...#..../..###.../#######./..###.../...#..../...#....'], ['leaf', '......##/...####./..#####./.######./.#####../.####.../##....../#.......'], ['skull', '..####../.######./##.##.##/##.##.##/.######./..####../..#..#..'],
    ['card', '.######./.#....#./.#.##.#./.#.##.#./.#.##.#./.#....#./.######.'], ['grain', '...#..../..###.../.#.#.#../..###.../.#.#.#../..###.../...#..../...#....'], ['snake', '.####.../##..##../##......./.####.../....##../#...##../.####...'],
    ['horse', '....##../..#####./.###.##./####..../#######./.######./.##..##./.#....#.'], ['eye', '......../..####../.##..##./##.##.##/##.##.##/.##..##./..####..'], ['coin', '..####../.######./###..###/##.##.##/##.##.##/###..###/.######./..####..'], ['dot', Array(8).fill('########').join('/')]], GL = Object.fromEntries(GLY.map((g, i) => [g[0], i + 4]));

  // ── WebGL ──
  function boot() {
    if (G || dead) return !!G;
    try {
      const c = document.createElement('canvas'); c.id = 'feel'; const gl = c.getContext('webgl2', { alpha: true, antialias: false }); if (!gl) throw new Error('WebGL2 없음');
      const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, '#version 300 es\nprecision highp float;\n' + s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
      const prog = (v, f, us) => { const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, v)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, f)); ['a', 'b', 'd'].forEach((n, i) => gl.bindAttribLocation(p, i, n)); gl.linkProgram(p); const u = {}; us.split(' ').forEach(n => { u[n] = gl.getUniformLocation(p, n); }); return { p, u }; };
      // 카드: 격자를 휘고(B) 기울여(tilt) 원근을 줌
      const card = prog(`in vec2 a;out vec2 v;uniform vec2 R,C,S,tilt,B;uniform float r;
void main(){v=(a-.5)*1.06+.5;vec2 c=v-.5,q=c*S;float u=dot(c,normalize(B+vec2(1e-4)))*2.,z=length(B)*(u*u-.35)*S.x;
 float cx=cos(tilt.x),sx=sin(tilt.x),cy=cos(tilt.y),sy=sin(tilt.y);vec3 p=vec3(q.x,q.y*cx-z*sx,q.y*sx+z*cx);p=vec3(p.x*cy+p.z*sy,p.y,-p.x*sy+p.z*cy);
 float k=cos(r),s=sin(r);p.xy=vec2(p.x*k-p.y*s,p.x*s+p.y*k);float w=1.-p.z/(S.y*4.5);vec2 g=C+p.xy/w;gl_Position=vec4((g.x/R.x*2.-1.)*w,(1.-g.y/R.y*2.)*w,0,w);}`,
`in vec2 v;out vec4 o;uniform sampler2D t;uniform vec2 tilt;uniform float fl,foil,al;uniform vec4 gd;
void main(){vec2 d=abs(v-.5)-.5,w=fwidth(v);float a=clamp(.5-d.x/w.x,0.,1.)*clamp(.5-d.y/w.y,0.,1.);vec4 c=texture(t,clamp(v,0.,1.));
 c.rgb*=1.+(tilt.x*(v.y-.5)-tilt.y*(v.x-.5))*1.6;float g=v.x+v.y*.55-.75+(tilt.y-tilt.x)*2.4,s=exp(-g*g*26.)*(.05+min(.4,length(tilt)*.9))*(1.+foil);c.rgb+=s*c.a*mix(vec3(1),.6+.4*cos(6.28*(g+vec3(0,.33,.67))),foil);
 c.rgb+=gd.rgb*gd.a*c.a*.45;c.rgb=mix(c.rgb,vec3(1.,.93,.72)*c.a,fl);o=c*a*al;}`, 'R C S tilt B r t fl foil al gd');
      // 조각: 0 네모 도트, 1 빛, 2 그림자, 3 고리, 4부터는 8x8 도트 그림(GLY 순서), 40 안개(가리는 뭉치)
      const gb = GLY.flatMap(g => [...g[1].split('/'), ''].slice(0, 8).map(r => parseInt([...r.padEnd(8, '.')].map(c => c === '#' ? 1 : 0).reverse().join(''), 2))), spr = prog('in vec4 a;in vec4 b;in vec2 d;out vec2 v;out vec4 k;flat out int m;uniform vec2 R;void main(){v=a.zw*2.-1.;k=b;m=int(d.x+.5);gl_Position=vec4(a.x/R.x*2.-1.,1.-a.y/R.y*2.,0,1);}',
`in vec2 v;in vec4 k;flat in int m;out vec4 o;
void main(){float a=1.,ad=1.;if(m==0)ad=.7;else if(m==1){a=max(0.,1.-length(v));a*=a;}else if(m==2){vec2 q=abs(v)-.72;a=1.-smoothstep(-.05,.3,length(max(q,0.))+min(max(q.x,q.y),0.));ad=0.;}else if(m==40){a=smoothstep(0.,.8,1.-length(v));ad=.1;}else if(m>3){int t[${gb.length}]=int[${gb.length}](${gb});ivec2 g=ivec2(clamp((v*.5+.5)*8.,vec2(0),vec2(7.9)));a=float((t[(m-4)*8+g.y]>>g.x)&1);ad=.2;}else{float l=length(v);a=smoothstep(.72,.9,l)*(1.-smoothstep(.93,1.,l));}
 a*=k.a;o=vec4(k.rgb*a,a*(1.-ad));}`, 'R');
      const GX = 10, GY = 12, gv = [], ge = []; for (let y = 0; y <= GY; y++) for (let x = 0; x <= GX; x++) gv.push(x / GX, y / GY); for (let y = 0; y < GY; y++) for (let x = 0; x < GX; x++) { const i = y * (GX + 1) + x; ge.push(i, i + 1, i + GX + 1, i + 1, i + GX + 2, i + GX + 1); }
      const vc = gl.createVertexArray(); gl.bindVertexArray(vc); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(gv), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(ge), gl.STATIC_DRAW);
      const vs = gl.createVertexArray(), sb = gl.createBuffer(), sd = new Float32Array(1000 * 60); gl.bindVertexArray(vs); gl.bindBuffer(gl.ARRAY_BUFFER, sb); gl.bufferData(gl.ARRAY_BUFFER, sd.byteLength, gl.DYNAMIC_DRAW); [[4, 0], [4, 16], [2, 32]].forEach(([n, o], i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 40, o); });
      c.addEventListener('webglcontextlost', () => { dead = true; reset(); G = null; c.remove(); document.body.classList.remove('feel'); if (S) render(); }); // 그래픽이 끊기면 예전 연출로
      document.body.appendChild(c); G = { c, gl, card, spr, vc, vs, sb, sd, n: 0, ne: ge.length }; size(); return true;
    } catch (e) { console.warn('손맛 연출을 쓸 수 없어 기본 연출로 보여요:', e.message); dead = true; document.body.classList.remove('feel'); return false; }
  }
  function size() { if (!G) return; W = innerWidth; H = innerHeight; D = Math.min(2, devicePixelRatio || 1); G.c.width = W * D; G.c.height = H * D; }
  addEventListener('resize', size);
  // 카드 그림 + 덧그림(전력·특성)을 한 장으로 합쳐 텍스처로. 같은 그림은 다시 만들지 않음
  const texs = new Map(), img = u => new Promise(r => { const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = u; });
  function texOf(el) {
    const cov = el.querySelector('.cov')?.src || '', bs = [...el.querySelectorAll('.bsl')].map(e => e._flat).filter(Boolean), wa = el.querySelector('img.wa')?.src, bg = [...el.style.backgroundImage.matchAll(/url\("?([^")]+)"?\)/g)].map(m => m[1]).reverse().concat(bs), wo = el.querySelector('.wxo:not(.wxn):not(.old)'), key = (wa || bg.join('|')) + '#' + cov + (wo ? wo.dataset.k : '');
    let t = texs.get(key); if (t) { texs.delete(key); texs.set(key, t); return t; } t = { tex: null }; texs.set(key, t);
    const nm = el.querySelector('.wn')?.textContent, rg = el.querySelector('.wr')?.textContent;
    Promise.all([...(wa ? [wa] : bg), cov].map(u => u ? img(u) : null)).then(im => {
      if (!G) return; const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = 330; c.height = 462; x.imageSmoothingEnabled = false; const cv = im.pop();
      if (wa) { x.imageSmoothingEnabled = true; const i = im[0], z = Math.max(330 / i.width, 342 / i.height); x.drawImage(i, (330 - i.width * z) / 2, 0, i.width * z, i.height * z); x.fillStyle = '#1c120a'; x.fillRect(0, 342, 330, 120); x.fillStyle = '#ffe9b0'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '700 56px PXT,sans-serif'; x.fillText(nm, 165, 404); if (rg) { x.font = '700 36px PXT,sans-serif'; const w = x.measureText(rg).width + 36; x.fillStyle = '#000b'; x.fillRect(12, 12, w, 52); x.fillStyle = '#fff'; x.fillText(rg, 12 + w / 2, 39); } x.strokeStyle = '#f0d890'; x.lineWidth = 8; x.strokeRect(4, 4, 322, 454); }
      else im.forEach(i => i && x.drawImage(i, 0, 0, 330, 462)); if (wo) x.drawImage(wo, 0, 0, 330, 462); if (cv) x.drawImage(cv, 0, 0, 330, 330 * cv.height / cv.width);
      const { gl } = G, o = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, o); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.generateMipmap(gl.TEXTURE_2D); t.tex = o;
    });
    for (const [k, o] of texs) { if (texs.size <= 40) break; if (!o.tex || mesh.some(m => m.t === o)) continue; G.gl.deleteTexture(o.tex); texs.delete(k); }
    return t;
  }
  const sp = (x, y, w, h, r, c, a, k) => { if (a <= .003) return; if (G.n >= 1000) flush(); const s = Math.sin(r), q = Math.cos(r), d = G.sd; let o = G.n++ * 60; for (const [u, v] of [[0, 0], [1, 0], [0, 1], [1, 0], [1, 1], [0, 1]]) { const X = (u - .5) * w, Y = (v - .5) * h; d[o++] = x + X * q - Y * s; d[o++] = y + X * s + Y * q; d[o++] = u; d[o++] = v; d[o++] = c[0]; d[o++] = c[1]; d[o++] = c[2]; d[o++] = a; d[o++] = k; d[o++] = 0; } };
  function flush() { if (!G.n) return; const { gl } = G; gl.useProgram(G.spr.p); gl.uniform2f(G.spr.u.R, W, H); gl.bindVertexArray(G.vs); gl.bindBuffer(gl.ARRAY_BUFFER, G.sb); gl.bufferSubData(gl.ARRAY_BUFFER, 0, G.sd, 0, G.n * 60); gl.drawArrays(gl.TRIANGLES, 0, G.n * 6); G.n = 0; }
  function draw() {
    const { gl, card: { p, u } } = G; gl.viewport(0, 0, G.c.width, G.c.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    for (const m of mesh) {
      if (!m.t.tex) continue; const w = m.w * m.s, h = w * 1.4, l = m.lift; sp(m.x + sx + 4 + l * 14, m.y + sy + 6 + l * 34, w * 1.42, h * 1.42, m.r, [0, 0, 0], .6 - l * .16, 2); if (m.gold > .05) sp(m.x + sx, m.y + sy, w * 2, h * 1.8, 0, m.gc.map(v => v * .7), m.gold * .7, 1); flush();
      gl.useProgram(p); gl.bindTexture(gl.TEXTURE_2D, m.t.tex); gl.uniform2f(u.R, W, H); gl.uniform2f(u.C, m.x + sx, m.y + sy); gl.uniform2f(u.S, w, h); gl.uniform2f(u.tilt, m.tx, m.ty); gl.uniform2f(u.B, m.bx, m.by); gl.uniform1f(u.r, m.r); gl.uniform1f(u.fl, Math.min(.72, m.fl)); gl.uniform1f(u.foil, m.S ? 1 : 0); gl.uniform1f(u.al, 1); gl.uniform4f(u.gd, ...m.gc, m.gold); gl.bindVertexArray(G.vc); gl.drawElements(gl.TRIANGLES, G.ne, gl.UNSIGNED_SHORT, 0);
    }
    for (const q of parts) if (!(q.w > 0)) sp(q.x + sx, q.y + sy, q.z * (q.len || 1), q.z, q.r || 0, q.c, q.a * Math.min(1, q.l * 4), q.k); flush();
  }

  // ── 움직임: 용수철 ──
  const spring = (o, k, to, st, da, dt) => { const v = 'v' + k; o[v] += ((to - o[k]) * st - o[v] * da) * dt; o[k] += o[v] * dt; };
  const mk = (uid, el, p, o) => { const m = { uid, t: texOf(el), S: el.classList.contains('tS'), x: p.x, y: p.y, w: p.w, s: 1, r: 0, tx: 0, ty: 0, bx: 0, by: 0, fl: 0, lift: 0, gold: 0, gc: [1, .8, .35], ...o }; for (const k of ['x', 'y', 'w', 's', 'r', 'tx', 'ty', 'bx', 'by']) m['v' + k] ??= 0; mesh.push(m); wake(); return m; };
  const drop = m => { mesh = mesh.filter(x => x !== m); };
  function phys(m, dt) {
    if (m.fly) return flight(m, dt); let tx = 0, ty = 0, r = m.tr || 0, st = m.st || 300, da = m.da || 21, bk = 0; const to = m.to;
    if (m.held) { r = clamp(m.vx * .00042, -.5, .5); tx = clamp(-m.vy * .0005, -.55, .55); ty = clamp(m.vx * .0005, -.6, .6); st = 900; da = 46; bk = .00016 * K(); }
    spring(m, 'x', to.x, st, da, dt); spring(m, 'y', to.y, st, da, dt); spring(m, 'w', to.w, st, da, dt); spring(m, 's', to.s || 1, 420, 17, dt); spring(m, 'r', r, 210, 13, dt); spring(m, 'tx', tx, 200, 13, dt); spring(m, 'ty', ty, 200, 13, dt); spring(m, 'bx', clamp(m.vx * bk, -.3, .3), 260, 11, dt); spring(m, 'by', clamp(m.vy * bk, -.3, .3), 260, 11, dt);
    m.lift += ((to.lift || 0) - m.lift) * Math.min(1, dt * 12); m.fl = Math.max(0, m.fl - dt * 4.5); m.gold += ((to.gold || 0) - m.gold) * Math.min(1, dt * 7);
  }
  function flight(m, dt) { // 살짝 떠올랐다가 내리꽂힘
    const f = m.fly, t = m.to; if (f.wait > 0) { f.wait -= dt; return; } if (!m.t.tex && (f.late = (f.late || 0) + dt) < .25) return; f.t += dt / f.d; const p = Math.min(1, f.t), k = p < .5 ? p * .5 : .25 + (p - .5) ** 2 * 3, a = Math.sin(p * Math.PI), top = 1.15 + .2 * K();
    m.x = f.x + (t.x - f.x) * k; m.y = f.y + (t.y - f.y) * k - a * 26; m.w = f.w + (t.w - f.w) * k; m.s = p < .55 ? f.s + (top - f.s) * Math.sin(p / .55 * Math.PI / 2) : top + (.97 - top) * ((p - .55) / .45) ** 2.2; m.r = f.r * (1 - p); m.tx = -.35 * a * K(); m.ty = f.ty * (1 - p); m.by = -.16 * a * K(); m.lift = a * 1.4;
    if (p >= 1) { m.fly = null; m.x = t.x; m.y = t.y; m.w = t.w; m.r = m.vx = m.vy = m.vw = 0; impact(m); }
  }
  function impact(m) {
    const k = K(), hv = .7 + (m.pow || 5) / 14, h = m.w * 1.4; m.fl = 1; m.vs = -3 * k; m.vtx = rnd(-3, 3) * k; m.vty = rnd(-3, 3) * k; m.end = .3; stop = .07 * k; shake += 8 * k * hv; SFX.play('smack'); try { navigator.vibrate?.(14); } catch (e) { }
    jolt(m.x, m.y, 11 * hv * k, h * 1.7, m.uid); ring(m.x, m.y, h * 1.9, [1, .85, .5], .36); glow(m.x, m.y, h * 2, [.8, .6, .35], .28);
    for (let i = 0; i < 24 * k; i++) { const s = Math.random() < .5 ? -1 : 1, e = Math.random() < .6, v = rnd(110, 420); parts.push({ x: m.x + (e ? s * m.w / 2 : rnd(-.5, .5) * m.w), y: m.y + (e ? rnd(-.5, .5) * h : s * h / 2), vx: e ? s * v : rnd(-90, 90), vy: (e ? rnd(-90, 90) : s * v) - 60, g: 260, d: 5, l: rnd(.22, .55), a: .8, z: Math.round(rnd(1, 3.4)) * 2, c: [.75, .66, .5], k: 0 }); }
  }
  function jolt(x, y, f, R, skip) { // 둘레 카드가 밀려났다 돌아옴
    document.querySelectorAll('#grid .cell .card').forEach(e => { if (e.dataset.uid === String(skip)) return; const c = mid(e.getBoundingClientRect()), dx = c.x - x, dy = c.y - y, l = Math.hypot(dx, dy) || 1; if (l > R) return; const q = f * (1 - l / R * .6), a = dx / l * q, b = dy / l * q; e.animate([{ translate: '0 0', rotate: '0deg' }, { translate: `${a}px ${b}px`, rotate: `${dx / l * q * .35}deg`, offset: .2 }, { translate: `${-a * .25}px ${-b * .25}px`, rotate: '0deg', offset: .6 }, { translate: '0 0', rotate: '0deg' }], { duration: 360, easing: 'ease-out' }); });
  }
  const PAL = [[1, .95, .7], [1, .76, .3], [.55, .8, 1], [1, .5, .22]];
  const ring = (x, y, z, c, l) => parts.push({ x, y, vx: 0, vy: 0, g: 0, d: 0, l, a: .85, z: 10, gz: z / l, c, k: 3 }), glow = (x, y, z, c, l, a = .7) => parts.push({ x, y, vx: 0, vy: 0, g: 0, d: 0, l, a, z, c, k: 1 });
  const burst = (x, y, n, v, up = 0, r = 0, cs = PAL) => { for (let i = 0; i < n * K(); i++) { const a = rnd(0, 6.283), s = rnd(.25, 1) * v; parts.push({ x: x + Math.cos(a) * r, y: y + Math.sin(a) * r, vx: Math.cos(a) * s, vy: Math.sin(a) * s - up, g: 900, d: 2.4, l: rnd(.35, .9), a: 1, z: Math.round(rnd(1, 3.4)) * 3, c: cs[Math.random() * cs.length | 0], k: 0 }); } if (parts.length > 700) parts.splice(0, parts.length - 700); wake(); };
  const motes = (x, y, n, p) => { const e = totEl(p); if (!e) return; const to = mid(e.getBoundingClientRect()); for (let i = 0; i < n; i++) parts.push({ x: x + rnd(-20, 20), y: y + rnd(-20, 20), vx: rnd(-260, 260), vy: rnd(-300, 60), g: 0, d: 1, l: .5, a: 1, z: 6, c: p === ME ? [.6, .85, 1] : [1, .6, .5], k: 0, to, t0: .5 }); wake(); };
  function step(raw) {
    let dt = Math.min(raw, .05); T += raw; if (stop > 0) { stop -= raw; dt *= .05; } const n = Math.max(1, Math.ceil(dt / .007)); for (let i = 0; i < n; i++) for (const m of [...mesh]) phys(m, dt / n);
    for (const m of [...mesh]) if (m.end != null && !m.fly && (m.end -= dt) <= 0) { drop(m); show(m.uid); }
    for (const q of parts) { if (q.w > 0) { q.w -= dt; if (q.w <= 0) q.on?.(q); continue; } q.l -= dt; if (q.vr) q.r = (q.r || 0) + q.vr * dt; q.f?.(q, dt); if (q.to) { const k = clamp(1 - q.l / q.t0, 0, 1) ** 3 * dt * 26; q.x += (q.to.x - q.x) * Math.min(1, k); q.y += (q.to.y - q.y) * Math.min(1, k); } const f = Math.exp(-q.d * dt); q.vx *= f; q.vy = q.vy * f + q.g * dt; q.x += q.vx * dt; q.y += q.vy * dt; if (q.gz) q.z += q.gz * dt; }
    parts = parts.filter(q => q.l > 0); shake = Math.min(shake, 34) * Math.exp(-9 * raw); if (shake < .3) shake = 0; const a = calm.matches ? 0 : shake; sx = (Math.sin(T * 71) * .5 + Math.sin(T * 113) * .3) * a; sy = (Math.cos(T * 83) * .5 + Math.sin(T * 127) * .3) * a; $('app').style.translate = a ? `${sx.toFixed(1)}px ${sy.toFixed(1)}px` : ''; roll(raw);
  }
  const loop = t => { if (!on) return; step(Math.max(0, Math.min(.1, (t - last) / 1000))); last = t; if (G) draw(); if (mesh.length || parts.length || shake || rolling()) requestAnimationFrame(loop); else on = false; };
  const wake = () => { if (!on) { on = true; last = performance.now(); requestAnimationFrame(loop); } };

  // ── 원래 카드 감추기·보이기 ── 화면을 다시 그려도(render) 유지되게 uid로 기억
  const veil = () => { for (const [uid, w] of hid) { const e = w === 'h' ? handEl(uid) : elOf(uid); if (e) e.style.visibility = 'hidden'; } };
  const hide = (uid, w) => { hid.set(uid, w); veil(); }, show = uid => { const w = hid.get(uid); hid.delete(uid); for (const e of [isHeld(uid) ? null : handEl(uid), elOf(uid)]) if (e) e.style.visibility = ''; return w; }; // isHeld: 아직 공개 전인 새 손패는 그대로 숨김
  function reset() { mesh = []; parts = []; queue = []; from.clear(); for (const u of [...hid.keys()]) show(u); drag = null; shake = 0; document.body.classList.remove('fldrag'); if ($('app')) $('app').style.translate = ''; hold[0] = hold[1] = null; }

  // ── 점수 굴리기 ── 카드가 꽂히거나 배율이 붙는 순간에 맞춰 숫자가 올라감
  const real = [0, 0], disp = [null, null], hold = [null, null], totEl = p => document.querySelector(`#p${p} .tot`), flying = () => mesh.some(m => m.fly), aim = p => hold[p] ?? (flying() ? disp[p] : real[p]);
  const rolling = () => [0, 1].some(p => disp[p] != null && disp[p] !== real[p]);
  function paint(p, bump) { const e = totEl(p); if (!e || disp[p] == null) return; const t = String(Math.round(disp[p])); if (e.textContent !== t) { e.textContent = t; if (bump) e.animate([{ scale: 1.28 }, { scale: 1 }], { duration: 160 }); } }
  function roll(dt) { for (const p of [0, 1]) { const to = aim(p); if (disp[p] == null || disp[p] === to) continue; const a = Math.max(14, Math.abs(to - disp[p]) * 4.5) * dt; disp[p] = Math.abs(to - disp[p]) <= a ? to : disp[p] + Math.sign(to - disp[p]) * a; paint(p, true); } }

  function sync() { // render()가 끝날 때마다: 새 카드 던지기, 감춘 카드 유지, 점수
    if (g0 !== gen) { g0 = gen; reset(); disp[0] = disp[1] = null; }
    if (!act()) { queue = []; return; } const f0 = !!S.fin;
    for (const p of [0, 1]) { real[p] = S.fin ? S.fin[p] : score(S, p); if (disp[p] == null || f0) disp[p] = real[p]; }
    if (queue.length && boot()) queue.forEach(({ uid, p }, i) => {
      const el = elOf(uid); if (!el) return; const b = mid(el.getBoundingClientRect()); if (!b.w) return; const u = units(S.players[p]).find(x => x.uid === uid); let o = from.get(uid);
      if (!o) { const e = p === AI ? (POR.matches ? $('p' + AI) : $('ophand').lastElementChild || $('ophand')) : $('hand'), q = mid(e.getBoundingClientRect()); o = { x: q.x, y: q.y, w: b.w * .6, s: 1, r: rnd(-.4, .4), ty: 0 }; }
      hide(uid, 'b'); mk(uid, el, o, { pow: u?.card.power, to: { x: b.x, y: b.y, w: b.w }, fly: { t: 0, d: p === ME ? .34 : .38, wait: i * .07, ...o } }); SFX.play('whoosh'); setTimeout(() => { const m = mesh.find(x => x.uid === uid && x.end !== undefined || x.uid === uid && x.fly); if (m) { drop(m); show(uid); wake(); } }, 1300 + i * 70); // 탭을 가려 그림이 멈췄을 때도 카드는 남게
    }); else if (queue.length) queue.forEach(({ uid }) => { const e = elOf(uid); if (e) slamImpact(e); });
    queue = []; from.clear(); veil(); paint(0); paint(1); if (rolling()) wake();
  }
  const settled = async () => { const t = performance.now(); while (mesh.some(m => m.fly || m.end != null) && performance.now() - t < 1500) await sleep(30); };

  // ── 끌어서 던지기 ── 칸 위에 멈추면 기존 미리보기가 그대로 나오고, 놓으면 확정. 다른 곳에 놓으면 취소
  const canDrag = () => act() && S && mode === 'play' && !busy && S.turn === ME && S.phase === 'play' && !dealSet.size && !skSel;
  function grab(uid, x, y, id, touch) {
    const u = canDrag() && S.players[ME].hand.find(q => q.uid === uid), el = u && handEl(uid); if (!el || !boot()) return false;
    const p = mid(el.getBoundingClientRect()); if (sel?.uid !== uid) clickHand(u); else SFX.play('pick'); hzHide(); hideZoom(); if (sel?.uid !== uid) return false;
    try { $('hand').setPointerCapture(id); } catch (e) { }
    const c = document.querySelector('#grid .cell.me'), w = c ? c.getBoundingClientRect().width : p.w, up = touch ? w * .55 : 0, el2 = handEl(uid) || el;
    const m = mk(uid, el2, { x: p.x, y: p.y, w: el2.offsetWidth || p.w }, { held: true, to: { x, y: y - up, w: w, s: 1.12, lift: 1 }, vs: 3 * K(), vtx: 4 * K() }); drag = { uid, id, m, up, wx: u.card.type === 'weather', x0: x, y0: y }; hide(uid, 'h'); document.body.classList.add('fldrag'); move(x, y); return true;
  }
  function near(x, y) { let b = null, d = 1e9; document.querySelectorAll('#grid .cell').forEach(c => { if (!c.querySelector('.tile')) return; const r = mid(c.getBoundingClientRect()), l = Math.hypot(r.x - x, r.y - y); if (l < r.h * .72 && l < d) { d = l; b = (c.classList.contains('ai') ? 9 : 0) + +c.dataset.k; } }); return b; } // 9부터는 상대 칸(용병)
  function move(x, y) {
    const d = drag; if (!d) return; d.m.to.x = x; d.m.to.y = y - d.up; wake(); if (!S.players[ME].hand.some(u => u.uid === d.uid)) return end(false);
    if (d.wx && sel?.rows?.length === 1) { d.ok = y < $('hand').getBoundingClientRect().top - 10; return; }
    const k = near(x, y - d.up); d.ok = k != null; if (k === d.k) return; d.k = k; if (k == null) { if (pv) setPv(null); } else setPv({ type: 'play', uid: d.uid, row: ROWS[(k % 9) / 3 | 0], col: k % 3, ...(k > 8 ? { foe: true } : {}) });
  }
  /** 놓을 수 없는 칸에 끌어 놓았을 때: 이유를 짧게 */
  function wrong(d) {
    if (d.wx) return; const x = d.m.to.x, y = d.m.to.y, c = [...document.querySelectorAll('#grid .cell')].find(e => { const r = e.getBoundingClientRect(); return x > r.left && x < r.right && y > r.top && y < r.bottom; }); if (!c) return;
    if (TUT.on) return TUT.miss(); const u = S.players[ME].hand.find(q => q.uid === d.uid); if (!u || c.querySelector('.tile')) return;
    const rs = [].concat(u.card.row); deny(c.classList.contains('ai') ? '내 칸에 놓아요' : !rs.includes(ROWS[+c.dataset.k / 3 | 0]) ? `${rs.map(r => ROWKO[r]).join('·')}에 놓아요` : '이미 자리가 찼어요');
  }
  function end(ok) {
    const d = drag, m = d.m; drag = null; document.body.classList.remove('fldrag');
    if (ok && d.ok && pv && pv.uid === d.uid && !busy) { hid.delete(d.uid); from.set(d.uid, { x: m.x, y: m.y, w: m.w, s: m.s, r: m.r, ty: m.ty }); drop(m); if (d.wx) burst(m.x, m.y, 26, 420, 60); return pvConfirm(); }
    if (ok && !busy) wrong(d);
    if (!(ok && Math.hypot(m.to.x - d.x0, m.to.y + d.up - d.y0) < 30)) { sel = null; pv = null; pvInfo = null; } if (!busy) render(); // 거의 안 움직였으면 누른 것으로 보고 고른 채로 둠
    SFX.play('unpick'); const e = handEl(d.uid); if (!e) { drop(m); show(d.uid); return; } const r = mid(e.getBoundingClientRect()); m.held = false; m.to = { x: r.x, y: r.y, w: e.offsetWidth, s: 1, lift: 0 }; m.end = .3; wake();
  }
  document.addEventListener('visibilitychange', () => { if (document.hidden && drag) end(false); }); // 끌던 중 다른 앱으로 넘어가면 손패로 되돌림
  let press = null; // PC: 누른 채 8px 넘게 움직이면 끌기. 세로는 손패 훑기 코드가 위로 벗어날 때 grab을 부름
  addEventListener('pointerdown', e => { const k = e.button === 0 && !POR.matches && e.target.closest?.('#hand .card'); press = k && (e.pointerType === 'mouse' || innerWidth > 820) && canDrag() ? { uid: +k.dataset.uid, x: e.clientX, y: e.clientY, id: e.pointerId, t: e.pointerType !== 'mouse' } : null; }, true);
  addEventListener('pointermove', e => { if (drag) { if (e.pointerId === drag.id) move(e.clientX, e.clientY); return; } if (press && e.pointerId === press.id && Math.hypot(e.clientX - press.x, e.clientY - press.y) > 8) { const p = press; press = null; if (grab(p.uid, e.clientX, e.clientY, p.id, p.t)) eat = performance.now(); } else if (!press) tilt(e); }, true);
  const up = e => { press = null; if (drag && e.pointerId === drag.id) { eat = performance.now(); if (e.type === 'pointerup') move(e.clientX, e.clientY); if (drag) end(e.type === 'pointerup'); } }; addEventListener('pointerup', up, true); addEventListener('pointercancel', up, true);
  addEventListener('keydown', e => { if (e.key === 'Escape' && drag) end(false); });
  let eat = -1e4; addEventListener('click', e => { if (performance.now() - eat < 60) { e.stopPropagation(); e.preventDefault(); } }, true); // 끌기를 끝낸 손이 다른 것을 누르지 않게
  // 손패에 마우스를 올리면 커서 쪽으로 살짝 기울어짐
  let tl = null; function tilt(e) { const k = act() && e.pointerType === 'mouse' && !POR.matches ? e.target.closest?.('#hand .card:not(.deal)') : null; if (tl && tl !== k) tl.style.rotate = ''; tl = k; if (!k) return; const r = k.getBoundingClientRect(), x = clamp((e.clientX - r.left) / r.width - .5, -.5, .5), y = clamp((e.clientY - r.top) / r.height - .5, -.5, .5), l = Math.hypot(x, y); k.style.rotate = l > .02 ? `${(-y / l).toFixed(2)} ${(x / l).toFixed(2)} 0 ${(l * 26 * Math.min(1.2, K())).toFixed(1)}deg` : ''; }

  // ── 진형 완성 ── 카드가 모여 붙고 → 한 장씩 점수 → 배율 → 합계가 점수판으로
  /** 곧 진형 연출이 나오면 배율만큼은 점수판에 미리 더하지 않고 기다림 */
  const expect = e => { if (!act() || e.t !== 'form' || S.fin || hold[e.q] != null) return; const all = score(S, e.q), v = all - e.sc.gain; if (disp[e.q] != null && disp[e.q] <= v) { hold[e.q] = v; wake(); } };
  const GC = { bt3: [.6, .85, 1], bt5: [1, .8, .35], bt8: [.78, .5, 1] };
  /** 병종 특수 진형(6기병 등)만의 0.7초 합동 동작: 배율이 찍히기 직전에 여섯 장이 함께 움직임. cs: 모인 카드, w·h: 카드 크기 */
  function sixMove(id, cs, cx, cy, w, h, d) {
    const k = K(), T = 1 / d, wt = [1, .95, .8], dust = [.78, .68, .5], hit = (at, z, snd) => setTimeout(() => { if (fxSkip) return; shake += z * k; SFX.play(snd); wake(); }, at * d * 1000);
    const line = (x, y, a, v, len, z, c, delay, l = .4) => parts.push({ x, y, vx: Math.cos(a) * v * T, vy: Math.sin(a) * v * T, g: 0, d: 0, l: l * d, a: 1, z, len, r: a, c, k: 0, w: delay * d }), after = (at, f) => setTimeout(() => { if (!fxSkip && cs[0].m) { f(); wake(); } }, at * d * 1000);
    if (id === 'six1') { // 기병: 뒤로 당겼다가 여섯이 한꺼번에 내달리고, 발굽 먼지가 남음
      const go = Math.min(w * .8, innerWidth * .1); cs.forEach(({ m }) => { m.x0 = m.to.x; m.to.x -= go * .5; });
      after(.28, () => cs.forEach(({ m }, i) => { m.to.x = m.x0 + go; m.vr += 3 * k; for (let j = 0; j < 7 * k; j++) parts.push({ x: m.x - w * .3, y: m.y + h * .45, vx: rnd(-420, -90), vy: rnd(-150, 10), g: 240, d: 3, l: rnd(.3, .6), a: .8, z: Math.round(rnd(2, 4)) * 3, c: dust, k: 0, w: i * .02 }); }));
      for (let i = 0; i < 12 * k; i++) line(cx - w * 2.4, cy + rnd(-1, 1) * h, 0, 2100, 16, 3, wt, .3 + i * .03, .32);
      after(.74, () => cs.forEach(({ m }) => { m.to.x = m.x0; })); hit(.3, 8, 'charge'); hit(.55, 12, 'smack');
    } else if (id === 'six5') cs.forEach(({ m }, i) => { const at = .15 + (i % 3) * .2; after(at, () => { m.vy -= 1100 * k; m.fl = .5; shake += 5 * k; SFX.play('spear'); for (let j = -1; j < 2; j++) line(m.x + j * w * .2, m.y - h * .5, -1.5708, 1500, 12, 4, wt, 0, .22); }); }); // 창병: 왼쪽부터 차례로 위로 내지름
    else if (id === 'six3') [[-.62, -1], [.62, 1], [0, 0]].forEach(([a, o], i) => after(.12 + i * .24, () => { slash(cx, cy + o * h * .12, a, w * 5.2, wt); slash(cx, cy + o * h * .12 + 8, a, w * 4, GC.bt5); cs.forEach(({ m }) => { m.vx += (i % 2 ? -1 : 1) * 420 * k; m.fl = .35; }); shake += (6 + i * 4) * k; SFX.play('slash'); })); // 검병: 세 번 크게 벰
    else if (id === 'six2') cs.forEach(({ m }, i) => { const a = Math.atan2(m.y - cy, m.x - cx); after(.15 + i * .08, () => { m.vr += 16 * k; m.vx += Math.cos(a) * 700 * k; m.vy += Math.sin(a) * 700 * k; m.fl = .4; shake += 4 * k; slash(m.x, m.y, a + 1.57, w * 2, wt); if (i % 2 === 0) SFX.play('slash'); }); }); // 극병: 돌아가며 바깥으로 휘두름
    else { const rapid = id === 'six4', n = Math.round((rapid ? 42 : 26) * k); // 궁병: 하늘로 일제히 쏘고 쏟아짐 / 연노: 짧은 화살을 쉬지 않고 쏨
      if (rapid) { for (let i = 0; i < n; i++) { const { m } = cs[i % cs.length]; line(m.x + rnd(-.3, .3) * w, m.y - h * .5, -1.5708 + rnd(-.12, .12), 1700, 7, 4, i % 3 ? wt : GC.bt5, .06 + i / n * .72, .3); } cs.forEach(({ m }, i) => { for (let j = 0; j < 4; j++) after(.08 + i * .03 + j * .19, () => { m.vy += 330 * k; }); }); for (let j = 0; j < 4; j++) hit(.1 + j * .19, 4, 'bow'); }
      else { cs.forEach(({ m }) => { m.vy += 700 * k; }); for (let i = 0; i < n; i++) { const { m } = cs[i % cs.length], a = -1.5708 + rnd(-.2, .2); line(m.x + rnd(-.3, .3) * w, m.y - h * .5, a, 1900, 11, 4, wt, .02 + rnd(0, .06), .34); line(cx + rnd(-2.2, 2.2) * w, cy - h * 2.2, 1.35 + rnd(-.08, .08), 2300, 11, 4, i % 3 ? wt : GC.bt5, .48 + rnd(0, .26), .4); } hit(.04, 8, 'bow'); hit(.62, 14, 'smack'); }
    }
    wake();
  }
  async function bond(e) {
    if (!act() || !boot()) return false; const f = F_OF(e.id), P = S.players[e.q], mine = e.q === ME, n = f.need, big = n >= 5, fx = $('fx'), g = gen, sc = e.sc;
    const foe = S.fin ? 0 : score(S, 1 - e.q), all = S.fin ? 0 : score(S, e.q), turn = mine && all - sc.gain <= foe && all > foe; expect(e);
    await settled(); if (g !== gen) return true;
    const ls = e.cells.map(([r, c]) => { const u = P.board[ROWS[r]].find(x => x.col === c), el = u && elOf(u.uid); return { r, c, u, el, v: u && !isAlien(P, u) ? unitPower(S, e.q, u) : 0 }; }).filter(x => x.el); if (!ls.length) { hold[e.q] = null; return true; }
    let open = false, go = null; const quick = () => { if (open) { fxSkip = true; go?.(); } }; fx.addEventListener('click', quick); // 합계가 나올 때까지는 눌러도 넘어가지 않음(실수로 건너뛰지 않게)
     fx.classList.add('on', 'dim');
    const pace = (mine ? 1 : .75) * (TUT.on ? .7 : 1), wait = ms => fxSkip ? Promise.resolve() : sleep(ms * pace), okay = () => g === gen, k = K(), gc = GC[bondTier(n)];
    const line = x => POR.matches ? (mine ? x.r : 2 - x.r) : mine ? x.c : x.c, pos = x => POR.matches ? x.c : mine ? x.r : 2 - x.r, rows = [0, 1, 2].map(i => ls.filter(x => line(x) === i).sort((a, b) => pos(a) - pos(b))).filter(a => a.length);
    const w0 = ls[0].el.offsetWidth || 80, mx = Math.max(...rows.map(a => a.length)), z = Math.min(1.75, innerWidth * .8 / (mx * w0), innerHeight * .5 / (rows.length * w0 * 1.4)), CW = w0 * z, CH = CW * 1.4, cx = innerWidth / 2, cy = innerHeight * .42;
    rows.forEach((a, i) => a.forEach((x, j) => { const b = mid(x.el.getBoundingClientRect()); x.home = b; x.m = mk(x.u.uid, x.el, b, { gc, to: { x: cx + (j - (a.length - 1) / 2) * CW, y: cy + (i - (rows.length - 1) / 2) * CH, w: CW, lift: .5, gold: .25 } }); hide(x.u.uid, 'b'); }));
    const st = document.createElement('div'); st.className = `bstage flb ${bondTier(n)}`; st.innerHTML = `<div class="flc" style="top:${Math.min(innerHeight - 130, cy + rows.length * CH / 2 + 12)}px"><b>${mine ? '' : '상대 '}${f.name} 완성</b><p><i class="flh">0</i><u>×</u><i class="flm">1</i></p></div>`; document.body.appendChild(st);
    const C = st.firstChild, ch = st.querySelector('.flh'), mu = st.querySelector('.flm'), bump = (el, s = 1.3) => el.animate([{ transform: `scale(${s}) rotate(${rnd(-5, 5)}deg)` }, { transform: 'scale(.94)' }, { transform: 'none' }], { duration: 220, easing: 'ease-out' }), fin = () => { fx.removeEventListener('click', quick); st.remove(); ls.forEach(x => { drop(x.m); show(x.u.uid); }); fx.classList.remove('dim'); hold[e.q] = null; fxSkip = false; wake(); };
    SFX.play('whoosh'); await wait(460); if (!okay()) return fin(), true;
    const cs = rows.flat(); let sum = 0;
    for (let i = 0; i < cs.length; i++) {
      const x = cs[i], m = x.m; sum += x.v; ch.textContent = sum; bump(ch, 1.22 + i * .05); m.vs += 5 * k; m.vy -= 300 * k; m.vr += rnd(-4, 4) * k; m.vtx += 5 * k; m.fl = .5; shake += (1.5 + i) * k; glow(m.x, m.y, CH * 1.6, gc.map(v => v * .6), .26); burst(m.x, m.y - CH * .3, 7 + i * 2, 280, 150); SFX.play('point', i + (big ? 2 : 0));
      if (!fxSkip) { const d = document.createElement('div'); d.className = 'flpop'; d.textContent = '+' + x.v; d.style.cssText = `left:${m.to.x}px;top:${m.to.y - CH * .3}px`; st.appendChild(d); d.animate([{ transform: 'translate(-50%,0) scale(.2)' }, { transform: 'translate(-50%,-60%) scale(1.5)', offset: .16 }, { transform: 'translate(-50%,-70%) scale(1)', offset: .32 }, { transform: 'translate(-50%,-90%) scale(1)', opacity: 1, offset: .75 }, { transform: 'translate(-50%,-130%) scale(.7)', opacity: 0 }], { duration: 950, fill: 'forwards', easing: 'ease-out' }); }
      await wait(Math.max(210, 430 - i * 45)); if (!okay()) return fin(), true;
    }
    if (sum !== sc.sum) ch.textContent = sum = sc.sum;
    await wait(180); if (!okay()) return fin(), true;
    const an = big ? .7 : .5; if (!fxSkip) SFX.play('rise', an * pace); cs.forEach(x => { x.m.to.s = 1.04; }); if (f.id.startsWith('six') && !fxSkip) sixMove(f.id, cs, cx, cy, CW, CH, an * pace); await wait(an * 1000); if (!okay()) return fin(), true;
    mu.textContent = sc.mult; mu.animate([{ transform: 'scale(4.5) rotate(-14deg)', opacity: 0 }, { transform: 'scale(.86) rotate(3deg)', opacity: 1, offset: .5 }, { transform: 'none' }], { duration: 320 * pace, easing: 'ease-in' }); await wait(160); if (!okay()) return fin(), true;
    stop = (big ? .16 : .09) * k; shake += (big ? 22 : 12) * k; SFX.play('multi', n >= 8 ? 2 : big ? 1 : 0); try { navigator.vibrate?.(big ? [30, 30, 50] : 25); } catch (_) { } ring(cx, cy, CH * (big ? 5.5 : 3.6), gc, .5); glow(cx, cy, CH * 4.5, gc.map(v => v * .8), .4, .35); burst(cx, cy, n >= 8 ? 170 : big ? 110 : 50, big ? 820 : 580, 120, CW * .5); cs.forEach(x => { x.m.fl = .4; x.m.vs += 4 * k; x.m.to.s = 1; x.m.to.gold = .8; });
    await wait(big ? 900 : 700); if (!okay()) return fin(), true; C.className = 'flc sum'; const N = big ? 14 : 10; for (let i = 1; i <= N && !fxSkip; i++) { ch.textContent = Math.round(sum + sc.gain * (1 - (1 - i / N) ** 2)); SFX.play('roll', i / N); await wait(62); if (!okay()) return fin(), true; }
    ch.textContent = sc.total; bump(ch, 1.6); SFX.play('sum'); open = true; await Promise.race([wait(1000), new Promise(r => { go = r; })]); if (!okay()) return fin(), true;
    const te = totEl(e.q), t = te ? mid(te.getBoundingClientRect()) : { x: cx, y: 0 }, c0 = mid(C.getBoundingClientRect()); motes(c0.x, c0.y, 14, e.q); C.animate([{ opacity: 1, transform: 'translate(-50%,0)' }, { opacity: 0, transform: `translate(calc(-50% + ${t.x - c0.x}px),${t.y - c0.y}px) scale(.3)` }], { duration: 300, easing: 'cubic-bezier(.6,-.3,.8,.6)', fill: 'forwards' });
    cs.forEach(x => { x.m.st = 420; x.m.da = 34; x.m.to = { x: x.home.x, y: x.home.y, w: x.home.w, gold: .2 }; }); await wait(300); const skip = fxSkip; fin(); if (!okay()) return true;
    if (turn) turnover(t); else if (!skip) await wait(60); return true;
  }
  // ── 카드끼리의 효과 ── 대응: 맞서는 카드가 달려들어 들이받음 / 인연: 함께하는 카드가 모여 맞부딪침 / 응원·발동: 충격파가 번지며 차례로 튀어오름
  const ME_C = [[.55, .82, 1], [.85, .95, 1], [.25, .5, 1]], FOE_C = [[1, .42, .26], [1, .78, .4], [.85, .16, .1]], LOVE = [[1, .5, .7], [1, .78, .86], [1, .85, .5]], CHEER = [[.55, .95, .5], [.85, 1, .7], [.3, .75, .35]];
  const shards = (x, y, a, n, v, cs) => { for (let i = 0; i < n * K(); i++) { const q = a + rnd(-1.1, 1.1) * (i % 4 ? 1 : 2.6), s = rnd(.35, 1) * v; parts.push({ x, y, vx: Math.cos(q) * s, vy: Math.sin(q) * s, g: 0, d: 4.5, l: rnd(.25, .6), a: 1, z: Math.round(rnd(1, 2.4)) * 3, len: rnd(2, 5), r: q, c: cs[i % cs.length], k: 0 }); } wake(); };
  const slash = (x, y, r, z, c) => parts.push({ x, y, vx: 0, vy: 0, g: 0, d: 0, l: .24, a: 1, z: 26, len: z / 26, r, c, k: 1 });
  const icons = (x, y, n, v, k, cs) => { for (let i = 0; i < n * K(); i++) { const a = rnd(-2.9, -.25), s = rnd(.4, 1) * v; parts.push({ x: x + rnd(-14, 14), y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, g: 420, d: 1.8, l: rnd(.6, 1.1), a: 1, z: Math.round(rnd(2, 4)) * 7, c: cs[i % cs.length], k }); } wake(); };
  /** 카드들을 화면 위 판으로 띄우고 정리까지 맡음. 못 띄우면 null */
  async function stage(uids, ghosts = null) { // ghosts: 이미 필드를 떠난 카드 [{uid, el, b}] (있으면 필드에 카드가 없어도 무대를 엶)
    if (!act() || !boot()) return null; const g = gen; await settled(); if (g !== gen) return null;
    const o = new Map(), box = document.createElement('div'); box.className = 'clst';
    for (const uid of new Set(uids)) { const el = elOf(uid); if (!el) continue; const b = mid(el.getBoundingClientRect()); if (!b.w) continue; b.w = el.offsetWidth || b.w; o.set(uid, { uid, home: b, h: b.w * 1.4, m: mk(uid, el, b, { to: { x: b.x, y: b.y, w: b.w } }) }); }
    for (const z of ghosts || []) o.set(z.uid, { uid: z.uid, ghost: true, home: z.b, h: z.b.w * 1.4, m: mk(z.uid, z.el, z.b, { to: { x: z.b.x, y: z.b.y, w: z.b.w } }) });
    for (let i = 0; i < 10 && [...o.values()].some(x => !x.m.t.tex); i++) await sleep(25);
    if (g !== gen || !o.size && !ghosts) { for (const x of o.values()) drop(x.m); return null; } o.forEach(x => { if (!x.ghost) hide(x.uid, 'b'); }); document.body.appendChild(box);
    return { get: u => o.get(u), all: [...o.values()], ok: () => g === gen, end() { box.remove(); if (g === gen) for (const x of o.values()) { drop(x.m); if (!x.ghost) show(x.uid); } wake(); }, box,
      home(x, st = 300, da = 19) { x.m.st = st; x.m.da = da; x.m.to = { x: x.home.x, y: x.home.y, w: x.home.w }; },
      num(x, d, cl) { const e = document.createElement('b'); e.className = 'cln ' + cl; e.textContent = (d > 0 ? '+' : '') + d; e.style.cssText = `left:${x.home.x}px;top:${x.home.y - x.h * .12}px`; box.appendChild(e); e.animate([{ transform: 'translate(-50%,-50%) scale(3) rotate(-12deg)', opacity: 0 }, { transform: 'translate(-50%,-50%) scale(.85) rotate(-4deg)', opacity: 1, offset: .55 }, { transform: 'translate(-50%,-50%) rotate(-4deg)', opacity: 1 }], { duration: 230, easing: 'ease-in' }); },
      tag(x, y, t, cl) { const e = document.createElement('b'); e.className = 'clt ' + cl; e.textContent = t; box.appendChild(e); const w = e.offsetWidth / 2 + 6; e.style.left = clamp(x, w, innerWidth - w) + 'px'; e.style.top = clamp(y, POR.matches ? 40 : 96, innerHeight - 40) + 'px'; e.animate([{ transform: 'translate(-50%,-50%) scaleX(0)' }, { transform: 'translate(-50%,-50%) scaleX(1.12)', offset: .6 }, { transform: 'translate(-50%,-50%)' }], { duration: 200, easing: 'ease-out' }); } };
  }
  const buzz = v => { try { navigator.vibrate?.(v); } catch (_) { } };
  /** 대응: list의 카드가 원인 카드(src)를 차례로 들이받음. src가 없으면 제자리에서 땅을 내리찍음. mine: 맞서는 쪽이 나 */
  async function clash(list, src, { mine, label }) {
    const s = await stage([...list.map(h => h.uid), src]); if (!s) return false; const k = K(), cs = mine ? ME_C : FOE_C, cl = mine ? 'me' : 'foe', t = src != null && s.get(src), hs = list.filter(h => s.get(h.uid)); if (!hs.length) { s.end(); return false; }
    for (let i = 0; i < hs.length; i++) {
      const x = s.get(hs[i].uid), m = x.m, dx = t ? t.home.x - x.home.x : 0, dy = t ? t.home.y - x.home.y : 1, l = Math.hypot(dx, dy) || 1, ux = dx / l, uy = dy / l, a = Math.atan2(uy, ux), first = !i;
      mesh = [...mesh.filter(z => z !== m), m]; m.gc = cs[0]; // 맨 위로
      m.st = 240; m.da = 20; m.to = t ? { x: x.home.x - ux * 30, y: x.home.y - uy * 30, w: x.home.w, s: 1.22, lift: 1, gold: .7 } : { x: x.home.x, y: x.home.y - x.h * .32, w: x.home.w, s: 1.3, lift: 1.3, gold: .7 }; m.tr = t ? clamp(-ux * .22, -.22, .22) : 0; SFX.play('pick'); if (t && first) { t.m.vr += 3 * k; } // 뒤로 물러나 힘을 모음
      await sleep(first ? 380 : 170); if (!s.ok()) return s.end(), true;
      const reach = t ? Math.min(x.home.w / Math.max(.01, Math.abs(ux)), x.h / Math.max(.01, Math.abs(uy))) * .78 : 0, hx = t ? t.home.x - ux * reach : x.home.x, hy = t ? t.home.y - uy * reach : x.home.y;
      SFX.play(t ? 'slash' : 'whoosh'); m.tr = 0; m.st = 2600; m.da = 70; m.to = { x: hx, y: hy, w: x.home.w, s: 1.12, lift: .3, gold: .9 }; await sleep(t ? 105 : 90); if (!s.ok()) return s.end(), true;
      m.x = hx; m.y = hy; m.vx = m.vy = 0; const px = t ? hx + ux * reach / 2 : hx, py = t ? hy + uy * reach / 2 : hy + x.h * .4, pw = Math.min(1.5, .85 + hs[i].d * .08); // 들이받는 순간
      stop = (first ? .1 : .06) * k; shake += 15 * k * pw; SFX.play('smack'); SFX.play(t ? 'hit' : 'boom'); buzz(first ? 28 : 16); m.fl = .7;
      ring(px, py, x.h * 2.1, cs[0], .34); glow(px, py, x.h * 2.4, cs[0].map(v => v * .8), .22, .55); shards(px, py, t ? a : -1.57, 26 * pw, 760, cs); jolt(px, py, 13 * k, x.h * 2, null);
      if (t) { slash(px, py, a + 1.05, x.h * 2.3, cs[1]); slash(px, py, a - 1.05, x.h * 2.3, cs[1]); const n = t.m; n.fl = .9; n.vx += ux * 900 * k; n.vy += uy * 900 * k; n.vr += rnd(-1, 1) * 9 * k; n.vtx += -uy * 9 * k; n.vty += ux * 9 * k; s.home(t, 260, 15); }
      s.home(x, 230, 17); m.vs += 3 * k; s.num(x, hs[i].d, cl); if (first) { const v = t && Math.abs(uy) > .6; s.tag(x.home.x, x.home.y + (v ? -Math.sign(uy) * x.h * .76 : x.h * .42), label, cl); } await sleep(first ? 260 : 130); if (!s.ok()) return s.end(), true;
    }
    await tick(720); s.end(); return true;
  }
  /** 인연: 함께하는 카드(who)가 가운데로 모여 맞부딪치고 하트가 터진 뒤, 강해진 카드(list)에 차례로 숫자가 찍힘 */
  async function rally(who, list, label) {
    const s = await stage(who); if (!s) return false; if (s.all.length < 2) { s.end(); return false; } const k = K(), A = s.all, n = A.length, w = Math.max(...A.map(x => x.home.w)), h = w * 1.4;
    const ax = A.reduce((t, x) => t + x.home.x, 0) / n, ay = A.reduce((t, x) => t + x.home.y, 0) / n, R = n === 2 ? w * .46 : w * .8, cx = clamp(ax, R + w * .8, innerWidth - R - w * .8), cy = clamp(ay, h * 1.3, innerHeight - h * 1.4);
    const o = [...A].sort((a, b) => n === 2 ? a.home.x - b.home.x : Math.atan2(a.home.y - ay, a.home.x - ax) - Math.atan2(b.home.y - ay, b.home.x - ax)); o.forEach((x, i) => { const a = n === 2 ? (i ? 0 : Math.PI) : Math.atan2(o[0].home.y - ay, o[0].home.x - ax) + i / n * 6.283; x.ux = Math.cos(a); x.uy = Math.sin(a); });
    SFX.play('pick'); o.forEach((x, i) => { x.m.gc = LOVE[0]; x.m.st = 190; x.m.da = 19; x.m.tr = x.ux * .16; x.m.to = { x: cx + x.ux * R * 2, y: cy + x.uy * R * 2, w: x.home.w, s: 1.25, lift: 1, gold: .6 }; }); // 둘러서서
    await sleep(430); if (!s.ok()) return s.end(), true; SFX.play('whoosh'); o.forEach(x => { x.m.st = 1900; x.m.da = 60; x.m.tr = -x.ux * .1; x.m.to = { ...x.m.to, x: cx + x.ux * R * 1.12, y: cy + x.uy * R * 1.12 }; }); await sleep(120); if (!s.ok()) return s.end(), true; // 한가운데서 짠
    stop = .1 * k; shake += 13 * k; SFX.play('smack'); SFX.play('combo'); buzz([20, 30, 30]); ring(cx, cy, h * 2.6, LOVE[0], .42); glow(cx, cy, h * 3, [.9, .5, .55], .3, .55); icons(cx, cy, 16 + n * 3, 520, GL.heart, LOVE); burst(cx, cy, 26, 520, 60, 0, LOVE); jolt(cx, cy, 11 * k, h * 2.4, null);
    o.forEach(x => { x.m.fl = .6; x.m.vs += 5 * k; x.m.vx += x.ux * 700 * k; x.m.vy += x.uy * 700 * k; x.m.vr += rnd(-5, 5) * k; }); s.tag(cx, Math.min(cy - h * (n === 2 ? .85 : 1.3), ...A.map(x => x.home.y - h * .72)), '♥ ' + label, 'love'); await sleep(420); if (!s.ok()) return s.end(), true;
    o.forEach(x => s.home(x, 260, 21)); await sleep(230); if (!s.ok()) return s.end(), true;
    await pops(s, list, 'love', GL.heart, LOVE); if (s.ok()) await tick(620); s.end(); return true;
  }
  async function pops(s, list, cl, ic, cs) { for (let i = 0; i < list.length; i++) { const x = s.get(list[i].uid); if (!x) continue; const k = K(); x.m.vy -= 420 * k; x.m.vs += 5 * k; x.m.vtx += 5 * k; x.m.fl = .5; shake += 3 * k; SFX.play('point', i + 2); icons(x.home.x, x.home.y - x.h * .2, 4, 260, ic, cs); s.num(x, list[i].d, cl); await sleep(Math.max(90, 190 - i * 20)); if (!s.ok()) return; } }
  /** 응원·발동: src가 뛰어올라 땅을 구르면 고리가 번지고, 닿는 순서대로 list의 카드가 튀어오름 */
  async function wave(src, list, label) {
    const s = await stage([src, ...list.map(h => h.uid)]); if (!s) return false; const k = K(), x = src != null && s.get(src), hs = list.filter(h => s.get(h.uid)); if (!hs.length) { s.end(); return false; }
    const c = x || s.get(hs[0].uid), D0 = h => Math.hypot(s.get(h.uid).home.x - c.home.x, s.get(h.uid).home.y - c.home.y); hs.sort((a, b) => D0(a) - D0(b));
    if (x) {
      const m = x.m; mesh = [...mesh.filter(z => z !== m), m]; m.gc = CHEER[0]; m.st = 260; m.da = 20; m.to = { x: x.home.x, y: x.home.y - x.h * .3, w: x.home.w, s: 1.28, lift: 1.2, gold: .6 }; SFX.play('pick'); await sleep(300); if (!s.ok()) return s.end(), true;
      m.st = 2600; m.da = 70; m.to = { x: x.home.x, y: x.home.y, w: x.home.w }; await sleep(95); if (!s.ok()) return s.end(), true; m.fl = .5; m.vs -= 3 * k; stop = .06 * k; shake += 10 * k; buzz(18); SFX.play('smack'); s.home(x);
      const far = Math.max(x.h * 1.6, D0(hs[hs.length - 1]) + x.h); ring(x.home.x, x.home.y, far * 2, CHEER[0], .5); ring(x.home.x, x.home.y, far * 1.3, CHEER[1], .4); shards(x.home.x, x.home.y + x.h * .4, -1.57, 14, 420, CHEER); await sleep(130); if (!s.ok()) return s.end(), true;
    }
    s.tag(c.home.x, c.home.y + c.h * .42, label, 'cheer'); await pops(s, hs, 'cheer', GL.up, CHEER); if (s.ok()) await tick(hs.length === 1 && hs[0].uid === src ? 360 : 620); s.end(); return true;
  }
  function turnover(t) { // 내 진형으로 앞서게 된 순간(기다리게 하지 않음)
    SFX.play('turnover'); shake += 12 * K(); burst(t.x, t.y, 40, 480, 160); const d = document.createElement('div'); d.className = 'flturn'; d.textContent = '역전!'; document.body.appendChild(d);
    d.animate([{ transform: 'translate(-50%,-50%) scale(4) rotate(-10deg)', opacity: 0 }, { transform: 'translate(-50%,-50%) scale(.9) rotate(-4deg)', opacity: 1, offset: .16 }, { transform: 'translate(-50%,-50%) rotate(-4deg)', opacity: 1, offset: .75 }, { transform: 'translate(-50%,-50%) scale(1.2) rotate(-4deg)', opacity: 0 }], { duration: 1150 }).onfinish = () => d.remove();
  }
  /** 카드 뭉치를 바닥에 탁 내려놓음 */
  const tap = (x, y, p) => { if (!act() || !boot()) return; shake += 7 * p * K(); burst(x, y + 30, 16 * p, 330, 40, 24, [[.75, .66, .5], [1, .9, .7]]); };
  const crash = (x, y) => { if (!act() || !boot()) return; shake += 16 * K(); burst(x, y, 60, 640, 80, 30, [[.85, .95, 1], [.6, .75, .9], [1, .6, .5]]); ring(x, y, innerHeight * .5, [1, .6, .5], .4); };

  // ── 환경 설정: 소리 창에 '손맛' 줄 ──
  { const p = $('sndp'), r = document.createElement('div'); r.className = 'fset'; r.innerHTML = `<span id="fsetl">손맛</span><div role="group" aria-labelledby="fsetl">${NM.map((t, i) => `<button data-f="${i}">${t}</button>`).join('')}</div><small>카드를 내고 진형을 완성할 때의 흔들림과 효과 세기</small>`; p.appendChild(r);
    const up = () => { r.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.f === lv)); document.body.classList.toggle('feel', act()); };
    r.onclick = e => { const b = e.target.closest('button'); if (!b) return; if (drag) end(false); lv = +b.dataset.f; try { localStorage.setItem(KEY, lv); } catch (_) { } if (!lv) { reset(); if (S && $('p0 .tot')) render(); } up(); if (lv && boot()) { const c = mid(b.getBoundingClientRect()); SFX.play('smack'); shake += 9 * K(); burst(c.x, c.y, 22, 380, 90); } else if (lv) toast('이 기기에서는 손맛 연출을 쓸 수 없어요'); up(); }; up(); }
  return { get on() { return act(); }, get level() { return lv; }, get dragging() { return !!drag; }, land: (uid, p) => { queue.push({ uid, p }); }, sync, grab, bond, crash, tap, expect, clash, rally, wave,
    /** 스킬·날씨 연출(ui/fx/skills.js)이 쓰는 도구 */
    kit: { GL, boot, stage, tex: texOf, pops, ring, glow, burst, shards, slash, icons, jolt, buzz, wake, drop, rnd, clamp, mid, totEl, motes, K, add: q => { parts.push({ vx: 0, vy: 0, g: 0, d: 0, a: 1, k: 0, ...q }); if (parts.length > 900) parts.splice(0, parts.length - 900); wake(); }, quake: (n, st = 0) => { shake += n * K(); if (st) stop = st * K(); wake(); }, top: m => { mesh = [...mesh.filter(z => z !== m), m]; } },
    lift(mv) { if (!act() || mv.type !== 'play' || from.has(mv.uid)) return; const e = handEl(mv.uid); if (!e) return; const b = mid(e.getBoundingClientRect()); if (b.w) from.set(mv.uid, { x: b.x, y: b.y, w: b.w, s: 1, r: 0, ty: 0 }); } };
})();
