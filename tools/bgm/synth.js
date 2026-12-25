// ── 배경음 연주기 ── 악보(score.js)를 브라우저 OfflineAudioContext로 연주. render.mjs가 불러 씀
function roomIR(a, d, k) { const n = Math.round(a.sampleRate * d), b = a.createBuffer(2, n, a.sampleRate); for (let c = 0; c < 2; c++) { const x = b.getChannelData(c); let lp = 0; for (let i = 0; i < n; i++) { lp += (Math.random() * 2 - 1 - lp) * .45; x[i] = lp * Math.pow(1 - i / n, k); } } return b; }
const SYNTH = (() => {
  const CH = { m: [0, 7, 12, 15, 19], M: [0, 7, 12, 16, 19], s: [0, 7, 12, 17, 19], a: [0, 7, 14, 16, 19], M7: [0, 7, 11, 16, 19], m7: [0, 7, 10, 15, 19], m9: [0, 7, 14, 15, 19] }, NOTE = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }, SR = 44100, PART = 2, ks = {};
  const midi = s => { const m = /^([A-G])([#b]?)(\d)$/.exec(s); return 12 * (+m[3] + 1) + NOTE[m[1]] + (m[2] === '#' ? 1 : m[2] ? -1 : 0); }, hz = n => 440 * 2 ** ((n - 69) / 12);
  const chord = s => { const m = /^([A-G][#b]?)(M7|m7|m9|[msa])?$/.exec(s); let r = midi(m[1] + '3'); if (r > 55) r -= 12; return CH[m[2] || 'M'].map(x => r + x); }; // 으뜸음은 C3~G3
  /** 곡 전체 = 두 마디씩 따로 연주해 이어 붙임(소리 부품이 많으면 급격히 느려지므로). 끝에 남은 울림은 맨 앞에 더해 반복 이음매를 없앰 */
  async function render(id) {
    const T = TRACKS[id], bar = 240 / T.bpm, n = T.ch.split(' ').length, N = Math.round(bar * n * SR), out = [new Float32Array(N), new Float32Array(N)];
    for (let k = 0; k < n; k += PART) { const b = await part(T, k, Math.min(n, k + PART)), at = Math.round(k * bar * SR); out.forEach((y, ch) => { const x = b.getChannelData(ch); for (let i = 0; i < x.length; i++) y[(at + i) % N] += x[i]; }); }
    let e = 0; out.forEach(y => y.forEach(v => { e += v * v; })); const g = .13 / Math.sqrt(e / (2 * N)); // 곡마다 크기를 맞춤
    out.forEach(y => { for (let i = 0; i < N; i++) { const v = y[i] * g; y[i] = Math.abs(v) < .7 ? v : Math.sign(v) * (.7 + .3 * Math.tanh((Math.abs(v) - .7) / .3)); } }); return out;
  }
  function part(T, from, to) { // from~to 마디만 연주
    const bar = 240 / T.bpm, chs = T.ch.split(' ').map(chord), tail = 3.2;
    const c = new OfflineAudioContext(2, Math.round((bar * (to - from) + tail) * SR), SR), out = c.createGain(), cv = c.createConvolver(), wet = c.createGain(); out.connect(c.destination); cv.buffer = roomIR(c, 1.9, 2.6); wet.gain.value = T.wet; out.connect(cv); cv.connect(wet); wet.connect(c.destination);
    const nb = c.createBuffer(1, SR, SR); { const d = nb.getChannelData(0); for (let i = 0; i < SR; i++) d[i] = Math.random() * 2 - 1; }
    const bus = (g, pan) => { const v = c.createGain(); v.gain.value = g; if (pan && c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = pan; v.connect(p); p.connect(out); } else v.connect(out); return v; };
    const env = (dst, t, d, g, a, r) => { const v = c.createGain(); v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(g, t + a); v.gain.setValueAtTime(g * .82, Math.max(t + a, t + d - r)); v.gain.linearRampToValueAtTime(0, t + d + r); v.connect(dst); return v; };
    const osc = (dst, type, f, t, d, det = 0) => { const o = c.createOscillator(); o.type = type; o.frequency.value = f; o.detune.value = det; o.connect(dst); o.start(t); o.stop(t + d); return o; };
    const vib = (os, t, d, dep, rate = 5.4) => { const l = c.createOscillator(), g = c.createGain(); l.frequency.value = rate; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(dep, t + Math.min(.45, d)); l.connect(g); os.forEach(o => g.connect(o.detune)); l.start(t); l.stop(t + d); };
    const filt = (dst, type, f, q = .7) => { const b = c.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; b.connect(dst); return b; };
    const nz = (dst, t, d, g, type, f, q) => { const s = c.createBufferSource(), v = c.createGain(); s.buffer = nb; v.gain.setValueAtTime(g, t); v.gain.exponentialRampToValueAtTime(.0001, t + d); s.connect(filt(v, type, f, q)); v.connect(dst); s.start(t, Math.random() * .6); s.stop(t + d); };
    const pluckBuf = (n, bright) => ks[n + '/' + bright] ||= (() => { // 뜯는 현(Karplus-Strong)
      const f = hz(n), P = SR / f - .5, L = Math.floor(P), fr = P - L, M = Math.round(SR * 1.6), b = c.createBuffer(1, M, SR), x = b.getChannelData(0); let lp = 0, pk = 0; const dec = Math.pow(.001, 1 / (f * (bright > .5 ? 1.5 : 2.2)));
      for (let i = 0; i < M; i++) { let v = 0; if (i <= L) { lp += (Math.random() * 2 - 1 - lp) * bright; v = lp; } const at = k => (k >= 0 ? x[k] : 0), d1 = at(i - L) * (1 - fr) + at(i - L - 1) * fr, d2 = at(i - L - 1) * (1 - fr) + at(i - L - 2) * fr; x[i] = v + dec * .5 * (d1 + d2); pk = Math.max(pk, Math.abs(x[i])); }
      for (let i = 0; i < M; i++) x[i] = x[i] / pk * Math.min(1, (M - i) / 3000); return b; })();
    const pluck = (dst, n, t, g, bright = .5) => { const s = c.createBufferSource(), v = c.createGain(); s.buffer = pluckBuf(n, bright); v.gain.value = g; s.connect(v); v.connect(dst); s.start(t); };
    const CHEONG = new Float32Array(513).map((_, i) => { const x = i / 256 - 1; return Math.sign(x) * Math.max(0, Math.abs(x) - .35) * (x > 0 ? 1.6 : .9); }); // 갈대청: 소리가 셀수록 거칠게 떪
    const bell = (dst, n, t, g) => [[1, 1.1], [3.98, .35], [9.1, .12]].forEach(([k, d], i) => { const v = c.createGain(); v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(g / (1 + i * 1.6), t + .003); v.gain.exponentialRampToValueAtTime(.0001, t + d); v.connect(dst); osc(v, 'sine', hz(n) * k, t, d); }); // 오르골
    const PW = c.createPeriodicWave(new Float32Array(10), new Float32Array([0, 1, .46, .3, .16, .12, .05, .05, .03, .02]));
    const piano = (dst, n, t, g) => { const f = hz(n + 12), v = c.createGain(), lp = filt(v, 'lowpass', 900, .3), d = 2.6 - Math.min(1.2, (n - 48) * .03); lp.frequency.setValueAtTime(Math.min(9000, 1200 + f * 5), t); lp.frequency.exponentialRampToValueAtTime(f * 1.6 + 200, t + d * .6); v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(g * .55, t + .004); v.gain.exponentialRampToValueAtTime(g * .16, t + .5); v.gain.exponentialRampToValueAtTime(.0001, t + d); v.connect(dst); [-1.5, 1.5].forEach(z => { const o = osc(lp, 'sine', f, t, d, z); o.setPeriodicWave(PW); }); nz(dst, t, .025, g * .08, 'bandpass', 1800, .8); };
    const INST = {
      daegeum: (dst, n, t, d, g) => { // 대금: 숨 섞인 첫소리, 아래에서 밀어 올리는 음, 늦게 깊어지는 농음, 갈대청의 떨리는 울림
        const f = hz(n), hi = Math.min(1, Math.max(0, (n - 64) / 20)), v = env(dst, t, d, g, .045, .09), s = c.createGain(), h2 = c.createGain(), h3 = c.createGain(), cg = c.createGain(), sh = c.createWaveShaper();
        h2.gain.value = .34 - hi * .16; h3.gain.value = .13; h2.connect(s); h3.connect(s); s.connect(v); sh.curve = CHEONG; s.connect(sh); sh.connect(filt(cg, 'bandpass', 3400 + hi * 900, .9)); cg.gain.setValueAtTime(.05, t); cg.gain.linearRampToValueAtTime(.24 - hi * .13, t + Math.min(.25, d)); cg.connect(v);
        const e = d + .12, os = [osc(s, 'sine', f, t, e), osc(h2, 'sine', f * 2, t, e), osc(h3, 'sine', f * 3, t, e)];
        os.forEach((o, i) => { const k = f * (i + 1), p = o.frequency; p.setValueAtTime(k * (d > .3 ? .955 : .985), t); p.exponentialRampToValueAtTime(k, t + (d > .3 ? .09 : .035)); if (d > .9) { p.setValueAtTime(k, t + d * .86); p.exponentialRampToValueAtTime(k * .972, t + e); } });
        if (d > .35) { const l = c.createOscillator(), w = c.createGain(); l.frequency.setValueAtTime(4.2, t); l.frequency.linearRampToValueAtTime(5.6, t + d); w.gain.setValueAtTime(0, t + .15); w.gain.linearRampToValueAtTime(34, t + Math.min(.8, d)); l.connect(w); os.forEach(o => w.connect(o.detune)); l.start(t); l.stop(t + e); }
        nz(v, t, .13, .5, 'bandpass', f * 2.2, 1.2); const br = c.createBufferSource(), bg = c.createGain(); br.buffer = nb; br.loop = true; bg.gain.value = .07; br.connect(filt(bg, 'bandpass', f * 3, .8)); bg.connect(v); br.start(t, Math.random() * .5); br.stop(t + e); },
      haegeum: (dst, n, t, d, g) => { const v = env(filt(dst, 'peaking', 1100, 1), t, d, g, .07, .07), lp = filt(v, 'lowpass', 2300), f = hz(n), os = [osc(lp, 'sawtooth', f, t, d + .1), osc(lp, 'triangle', f, t, d + .1, 5)]; os.forEach(o => { o.frequency.setValueAtTime(f * .965, t); o.frequency.exponentialRampToValueAtTime(f, t + .07); }); vib(os, t, d + .1, 24, 5.8); },
      horn: (dst, n, t, d, g) => { const v = env(dst, t, d, g, .035, .06), lp = filt(v, 'lowpass', 900), f = hz(n); lp.frequency.setValueAtTime(700, t); lp.frequency.linearRampToValueAtTime(2600, t + .07); lp.frequency.linearRampToValueAtTime(1500, t + .07 + d); const os = [osc(lp, 'sawtooth', f, t, d + .1, -5), osc(lp, 'sawtooth', f, t, d + .1, 5), osc(lp, 'square', f / 2, t, d + .1)]; if (d > .5) vib(os, t, d + .1, 9); },
      pipa: (dst, n, t, d, g) => { const k = d > .4 ? .119 : 9; for (let u = 0; u < d - .02; u += k) pluck(dst, n, t + u, g * (u ? 1.5 : 2.4), .8); } // 긴 음은 트레몰로
    };
    const DR = {
      T: (dst, t, g) => { const o = c.createOscillator(), v = c.createGain(); o.frequency.setValueAtTime(118, t); o.frequency.exponentialRampToValueAtTime(48, t + .16); v.gain.setValueAtTime(g, t); v.gain.exponentialRampToValueAtTime(.0001, t + .42); o.connect(v); v.connect(dst); o.start(t); o.stop(t + .43); nz(dst, t, .06, g * .7, 'lowpass', 1100); },
      R: (dst, t, g) => { nz(dst, t, .11, g * 2, 'bandpass', 1900, .8); nz(dst, t, .05, g, 'highpass', 4200); },
      W: (dst, t, g) => { const v = c.createGain(); v.gain.setValueAtTime(g * 2, t); v.gain.exponentialRampToValueAtTime(.0001, t + .07); v.connect(dst); osc(v, 'sine', 920, t, .08); osc(v, 'triangle', 1380, t, .08); },
      H: (dst, t, g) => nz(dst, t, .045, g * 2, 'highpass', 7000),
      G: (dst, t, g) => [1, 1.48, 2.02, 2.74].forEach((k, i) => { const v = c.createGain(); v.gain.setValueAtTime(g / (1 + i * .5), t); v.gain.exponentialRampToValueAtTime(.0001, t + 2.4 / (1 + i * .3)); v.connect(dst); osc(v, 'sine', 73 * k, t, 2.4); })
    };
    // 가락
    for (const L of [T.lead, T.two]) if (L) { const [nm, g, s] = L, ins = INST[nm], dst = bus(1, L === T.two ? -.2 : .12); s.split('|').forEach((b, i) => { if (i < from || i >= to) return; const q = b.trim().split(/\s+/), u = bar / q.length; q.forEach((x, k) => { if (x === '-' || x === '.') return; let n = 1; while (q[k + n] === '-') n++; ins(dst, midi(x), (i - from) * bar + k * u, n * u * .94, L === T.two ? g * 1.6 : g); }); }); }
    const aB = bus(T.arp[1] * (T.arp[2] ? 1.15 : 1.9), -.25), bB = bus(1), pB = bus(T.pad, 0), eB = bus((T.bell?.[1] || 0) * 2.2, .3), dB = bus(1), [bs, bg0] = T.bass, bg = bg0 * .45, bq = bs.split(' ');
    chs.forEach((h, i) => {
      if (i < from || i >= to) return; const t0 = (i - from) * bar, u = bar / T.arp[0].length; T.arp[0].forEach((k, j) => { if (k < 9) (T.arp[2] ? piano : pluck)(aB, h[k], t0 + j * u + Math.random() * .006, (j % 4 ? .62 : .95) + Math.random() * .08, .5); });
      T.bell?.[0].forEach((k, j) => { if (k < 9) bell(eB, h[k] + 12, t0 + j * bar / T.bell[0].length, 1); });
      bq.forEach((x, j) => { if (x === '.') return; let n = 1; while (bq[j + n] === '.') n++; const bu = bar / bq.length, d = Math.min(n * bu, .9) * .92, t = t0 + j * bu, v = env(bB, t, d, bg, .008, .04), f = hz(h[+x] - 12); osc(v, 'triangle', f, t, d + .06); const s = c.createGain(); s.gain.value = .18; s.connect(filt(v, 'lowpass', 700)); osc(s, 'sawtooth', f, t, d + .06); });
      [h[0], h[1], h[2], h[3]].forEach((n, k) => { const v = env(filt(pB, 'lowpass', 1100), t0, bar, .8, bar * .3, bar * .12); osc(v, 'sawtooth', hz(n + 12), t0, bar * 1.15, k % 2 ? 6 : -6); });
      for (const [k, [p, g, ev]] of Object.entries(T.drum)) { if (ev && i % ev) continue; const q = p.split(' '); q.forEach((x, j) => { if (x !== '.') DR[k](dB, t0 + j * bar / q.length, g * (x === 'o' ? .55 : 1)); }); }
    });
    return c.startRendering();
  }
  return { render, SR };
})();
