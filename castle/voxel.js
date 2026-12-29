// 입체 도트: 건물을 작은 정육면체로 쌓고, 비스듬히 내려다본 그림(2:1)으로 바꿈. 정육면체 하나 = 도트 하나.
// 화면 x = vx - vy, 화면 y = (vx+vy)/2 - vz. 깊이 = vx+vy+vz(클수록 앞). 빛은 화면 왼쪽 위에서 옴
const VOX = (() => {
  const rgb = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)], memo = {}, C = h => memo[h] ??= rgb(h);
  /** 면 방향 n: 0=+x(오른쪽 앞, 어두움) 1=+y(왼쪽 앞) 2=-x 3=-y 4=위. 지붕은 기울어진 쪽을 직접 적음 */
  const SH = [.66, .9, 1.1, 1.02, 1.08], noise = (x, y, z) => { let n = Math.imul(x * 73 + y * 179 + z * 283, 0x9e3779b1); n ^= n >>> 15; return (n >>> 0) % 100 / 100; };
  class Model {
    constructor(w, d, h) { this.w = w; this.d = d; this.h = h; this.c = new Array(w * d * h); this.n = new Int8Array(w * d * h).fill(-1); this.lit = new Uint8Array(w * d * h); }
    i(x, y, z) { return (z * this.d + y) * this.w + x; }
    has(x, y, z) { return x >= 0 && y >= 0 && z >= 0 && x < this.w && y < this.d && z < this.h && !!this.c[this.i(x, y, z)]; }
    set(x, y, z, c, n = -1, lit = 0) { x |= 0; y |= 0; z |= 0; if (x < 0 || y < 0 || z < 0 || x >= this.w || y >= this.d || z >= this.h || !c) return; const i = this.i(x, y, z); this.c[i] = c; this.n[i] = n; this.lit[i] = lit; }
    /** c: 색 또는 (dx,dy,dz)=>색. 색 앞에 *를 붙이면 밤에 빛남 */
    box(x, y, z, w, d, h, c) { for (let k = 0; k < h; k++) for (let j = 0; j < d; j++) for (let i = 0; i < w; i++) { let q = typeof c === 'function' ? c(i, j, k) : c; if (!q) continue; const l = q[0] === '*'; this.set(x + i, y + j, z + k, l ? q.slice(1) : q, -1, l); } return this; }
    /** 기와지붕: 처마는 완만하고 위로 갈수록 가파름, 모서리 들림. k=[어두움, 중간, 밝음, 용마루] */
    roof(x, y, z, w, d, h, k, o = {}) {
      const half = Math.min(w, d) / 2, H = (i, j) => { const tx = Math.min(i, w - 1 - i), ty = Math.min(j, d - 1 - j), t = Math.min(1, (Math.min(o.gx ? 1e9 : tx, o.gy ? 1e9 : ty) + .5) / half); return h * t ** (o.p || 1.35) + (!o.flat && tx + ty < 5 ? (5 - tx - ty) * .5 : 0); };
      for (let j = 0; j < d; j++) for (let i = 0; i < w; i++) { const tx = o.gx ? 1e9 : Math.min(i, w - 1 - i), ty = o.gy ? 1e9 : Math.min(j, d - 1 - j), e = Math.min(tx, ty), v = Math.floor(H(i, j)), ax = tx < ty, n = ax ? (i > w / 2 ? 0 : 2) : (j > d / 2 ? 1 : 3), s = ax ? j : i;
        const c = e >= half - 1 ? k[3] : Math.abs(tx - ty) < 1 && !o.flat ? k[2] : e === 0 ? k[0] : s % 4 === 0 ? k[0] : s % 4 === 2 ? k[2] : k[1];
        for (let q = Math.max(0, o.solid ? 0 : v - 4); q <= v; q++) this.set(x + i, y + j, z + q, c, n); }
      return this; }
  }
  /** 90도씩 돌려 보이는 겉면만 뽑음 → {list:[sx, sy, 깊이, r, g, b, 빛남], top: 땅 그림자용 높이} */
  function bake(m, rot) {
    const odd = rot & 1, W = odd ? m.d : m.w, D = odd ? m.w : m.d, to = (x, y) => rot === 0 ? [x, y] : rot === 1 ? [m.d - 1 - y, x] : rot === 2 ? [m.w - 1 - x, m.d - 1 - y] : [y, m.w - 1 - x], dirs = [[1, 0], [0, 1], [-1, 0], [0, -1]];
    const fr = dirs.map((_, k) => dirs[(k - rot + 4) & 3]), px = fr[0], py = fr[1], out = [], top = new Uint8Array(W * D);
    for (let y = 0; y < m.d; y++) for (let x = 0; x < m.w; x++) { const [a, b] = to(x, y); for (let z = 0; z < m.h; z++) { const i = m.i(x, y, z); if (!m.c[i]) continue; top[b * W + a] = z + 1;
      const u = !m.has(x, y, z + 1), r = !m.has(x + px[0], y + px[1], z), l = !m.has(x + py[0], y + py[1], z); if (!u && !r && !l && m.has(x + px[0] + py[0], y + px[1] + py[1], z + 1)) continue;
      const n = m.n[i] >= 0 ? (m.n[i] + rot) & 3 : u && !(r && m.has(x, y, z - 1) && l) ? 4 : l ? 1 : r ? 0 : 4, c = C(m.c[i]), s = m.lit[i] ? 1 : SH[m.n[i] >= 0 || n < 4 ? n : 4] * (z < 2 && n < 4 ? .86 : 1) * (.96 + .08 * noise(x, y, z));
      out.push(a, b, z, Math.min(255, c[0] * s), Math.min(255, c[1] * s), Math.min(255, c[2] * s), m.lit[i]); } }
    return { W, D, list: Int16Array.from(out), top };
  }
  return { Model, bake, C, noise };
})();
