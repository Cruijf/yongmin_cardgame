// ── 소리 공용 출력과 효과음 ── 외부 파일 없이 Web Audio로 합성. 배경음은 ui/sound/bgm.js
// 부르는 법: SFX.play('이름'). 새 소리는 아래 S에 한 줄 추가. 음량은 localStorage jjg_vol {b: 배경음, s: 효과음}(0~1), 전체 끄기는 jjg_mute
const SFX = (() => {
  let A = null, M = null, B = null, D = null, NB = null; // M=효과음, B=배경음, D=배경음 잠깐 낮추기
  const LV = { b: .38, s: 1 }, st = { muted: STORE.getItem('jjg_mute') === '1', b: 1, s: 1, last: 0 }, at = {}, ready = [];
  try { const v = JSON.parse(STORE.getItem('jjg_vol')); for (const k of ['b', 's']) if (v?.[k] >= 0 && v[k] <= 1) st[k] = v[k]; } catch (e) { }
  const unlock = () => { // iOS 사파리: 터치 끝(touchend·click)에서만 소리가 풀리고, 무음 스위치를 따르지 않게 playback으로
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; const a = ctx(); if (!a) return; const b = a.createBufferSource(); b.buffer = a.createBuffer(1, 1, 22050); b.connect(a.destination); b.start(0); if (a.state === 'running') { ['touchend', 'click', 'keydown'].forEach(t => removeEventListener(t, unlock, true)); run(); } } catch (e) { } };
  ['touchend', 'click', 'keydown'].forEach(t => addEventListener(t, unlock, true));
  document.addEventListener('visibilitychange', () => { if (!A) return; if (document.hidden) A.suspend().catch(() => { }); else A.resume().catch(() => { }); }); // 다른 앱·탭으로 가면 음악도 멈춤
  const run = () => { if (A?.state === 'running') ready.splice(0).forEach(f => f()); };
  const vol = () => { if (!A) return; const t = A.currentTime; M.gain.setTargetAtTime(st.muted ? 0 : LV.s * st.s, t, .02); B.gain.setTargetAtTime(st.muted ? 0 : LV.b * st.b, t, .05); };
  const ctx = () => {
    if (!A) {
      try {
        A = new (window.AudioContext || window.webkitAudioContext)(); const n = A.sampleRate, out = A.createDynamicsCompressor(); // 소리가 겹쳐도 찢어지지 않게 마지막에 눌러 줌
        out.threshold.value = -10; out.knee.value = 8; out.ratio.value = 8; out.attack.value = .003; out.release.value = .18; out.connect(A.destination);
        M = A.createGain(); B = A.createGain(); D = A.createGain(); M.gain.value = B.gain.value = 0; M.connect(out); D.connect(B); B.connect(out);
        NB = A.createBuffer(1, n, n); const d = NB.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
        const cv = A.createConvolver(), wet = A.createGain(); cv.buffer = roomIR(A, .9, 3.2); wet.gain.value = .16; M.connect(cv); cv.connect(wet); wet.connect(out); // 짧은 울림
        A.onstatechange = run; M.gain.value = st.muted ? 0 : LV.s * st.s; B.gain.value = st.muted ? 0 : LV.b * st.b;
      } catch (e) { A = null; return null; }
    }
    if (A.state !== 'running' && !document.hidden) A.resume().catch(() => { }); return A;
  };
  const on = () => (st.muted || !st.s ? null : ctx());
  const tone = (f, d, type = 'sine', g = .2, t0 = 0, f2 = null, at = .008) => { const a = on(); if (!a) return; const t = a.currentTime + t0, o = a.createOscillator(), v = a.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d); v.gain.setValueAtTime(.0001, t); v.gain.exponentialRampToValueAtTime(g, t + at); v.gain.exponentialRampToValueAtTime(.0001, t + Math.max(d, at + .01)); o.connect(v); v.connect(M); o.start(t); o.stop(t + d + .03); };
  const noise = (d, g = .2, f = 1500, t0 = 0, type = 'bandpass', f2 = null, q = 1, at = 0) => { const a = on(); if (!a) return; const t = a.currentTime + t0, s = a.createBufferSource(), fl = a.createBiquadFilter(), v = a.createGain(); s.buffer = NB; s.loop = true; fl.type = type; fl.Q.value = q; fl.frequency.setValueAtTime(f, t); if (f2) fl.frequency.exponentialRampToValueAtTime(f2, t + d); if (at) { v.gain.setValueAtTime(.0001, t); v.gain.exponentialRampToValueAtTime(g, t + at); } else v.gain.setValueAtTime(g, t); v.gain.exponentialRampToValueAtTime(.0001, t + d); s.connect(fl); fl.connect(v); v.connect(M); s.start(t, Math.random() * .5); s.stop(t + d + .03); };
  const arp = (fs, step = .07, type = 'triangle', g = .16, d = .22, t0 = 0) => fs.forEach((f, i) => tone(f, d, type, g, t0 + i * step));
  const rnd = (a, b) => a + Math.random() * (b - a);
  // 자주 쓰는 재료: 북, 쇠붙이, 징, 나팔
  const drum = (t0 = 0, g = .5, f = 105) => { tone(f, .32, 'sine', g, t0, f * .42); noise(.07, g * .5, 900, t0, 'lowpass', 260); };
  const metal = (t0 = 0, g = .1, f = 2100, d = .3) => [1, 1.47, 2.09, 2.56].forEach((k, i) => tone(f * k, d / (1 + i * .4), i ? 'sine' : 'triangle', g / (1 + i * .5), t0));
  const gong = (t0 = 0, g = .2, f = 98, d = 2.2) => { [1, 1.48, 2.02, 2.74, 3.6].forEach((k, i) => tone(f * k * (1 + i * .003), d / (1 + i * .35), 'sine', g / (1 + i * .55), t0, f * k * .985, .015)); noise(.5, g * .35, 1400, t0, 'bandpass', 500, .7); };
  const horn = (f, d, g = .1, t0 = 0) => { tone(f, d, 'sawtooth', g, t0, null, .05); tone(f * 1.004, d, 'triangle', g * 1.4, t0, null, .05); };
  const S = {
    // 조작
    tap: () => { tone(740, .045, 'triangle', .13); noise(.02, .06, 3200, 0, 'bandpass', null, 2); },
    back: () => { tone(560, .05, 'triangle', .12); tone(420, .07, 'triangle', .11, .045); },
    click: () => { tone(620, .05, 'square', .05); tone(930, .05, 'triangle', .08, .02); },
    deny: () => { tone(196, .09, 'square', .07); tone(165, .14, 'square', .07, .09); },
    pick: () => { noise(.05, .16, 3000, 0, 'highpass'); tone(587, .07, 'triangle', .13, .01, 740); },
    unpick: () => { noise(.05, .12, 2200, 0, 'highpass'); tone(587, .08, 'triangle', .1, .01, 440); },
    aim: () => { tone(880, .06, 'sine', .11); tone(1175, .09, 'sine', .1, .055); },
    swap: () => { for (let i = 0; i < 3; i++) noise(.09, .2, 1800 + i * 500, i * .07, 'bandpass', 3600, 1.2); },
    coin: () => { tone(1319, .09, 'square', .07); tone(1760, .22, 'square', .07, .07); metal(.07, .04, 2600, .25); },
    // 카드
    riffle: i => { noise(.028, .2 + (i || 0) * .008, 2300 + (i || 0) * 130, 0, 'bandpass', null, 2.4); }, // 섞을 때 카드가 맞물리는 소리
    flick: () => { noise(.07, .2, 2600, 0, 'bandpass', 5200, 1.6, .012); }, // 카드를 튕겨 보내는 소리
    deal: () => { tone(120 + Math.random() * 30, .13, 'sine', .38, 0, 50); noise(.06, .22, 2600, 0, 'highpass'); },
    thud: () => { tone(95, .18, 'sine', .6, 0, 38); noise(.09, .5, 900, 0, 'lowpass', 300); noise(.05, .3, 2600, .01, 'bandpass', null, 2); },
    place: () => { noise(.07, .3, 1700, .08, 'bandpass', null, 1.5); tone(150, .11, 'triangle', .3, .08, 70); },
    land: () => { noise(.05, .16, 2200, 0, 'highpass'); tone(170, .08, 'triangle', .16, 0, 80); },
    revive: () => { arp([440, 587, 698, 880, 1175], .08, 'sine', .12, .5); noise(.5, .06, 5000, .1, 'highpass', null, .7, .2); },
    // 손맛(ui/fx/feel.js): 내리꽂힘, 한 음씩 오르는 점수, 배율, 역전
    smack: () => { tone(115, .26, 'sine', .75, 0, 36); noise(.1, .55, 1000, 0, 'lowpass', 260); noise(.045, .35, 2600, .004, 'bandpass', null, 2); metal(.01, .04, 1500, .25); },
    point: i => { const f = 392 * 2 ** ([0, 3, 5, 7, 10, 12, 15, 17, 19, 22, 24][Math.min(i || 0, 10)] / 12); tone(f, .34, 'triangle', .24); tone(f * 2, .2, 'sine', .11); tone(f * 3.01, .09, 'sine', .05); noise(.025, .2, 2200, 0, 'bandpass', null, 3); },
    rise: d => { noise(d, .22, 400, 0, 'bandpass', 5200, 1.4, d * .85); tone(150, d, 'sawtooth', .045, 0, 600, d * .85); },
    multi: n => { drum(0, .85, 95); drum(.085, .5, 125); metal(0, .13, 1180, .6); noise(.3, .4, 3200, 0, 'bandpass', 500, .8); if (n) { gong(0, .26, 98, 2.2); horn(294, .7, .07, .05); horn(440, .7, .06, .05); } if (n > 1) { drum(.2, .7, 85); horn(587, .9, .06, .2); } },
    roll: k => tone(520 * 2 ** ((k || 0) * 1.2), .05, 'square', .035),
    sum: () => { tone(784, .3, 'triangle', .16); tone(1176, .4, 'triangle', .13, .06); metal(.02, .05, 2600, .35); },
    turnover: () => { drum(0, .7, 90); drum(.14, .7, 90); drum(.28, .9, 80); [294, 440, 587].forEach((f, i) => horn(f, .5, .06, i * .14)); [587, 740, 880].forEach(f => horn(f, .9, .045, .42)); },
    score: () => { tone(988, .06, 'triangle', .07); tone(1319, .1, 'triangle', .06, .05); },
    sweep: () => { noise(.45, .2, 700, 0, 'bandpass', 3200, .9, .12); noise(.3, .12, 2400, .15, 'bandpass', 700, .9, .06); },
    // 병종 등장(1 기병 2 극병 3 검병 4 연노병 5 창병 6 궁병)
    troop1: () => { [0, .09, .2, .34, .43, .54].forEach((t, i) => { tone(rnd(150, 185), .06, 'triangle', .3 - i * .02, t, 80); noise(.04, .22 - i * .015, 1100, t, 'bandpass', null, 2); }); tone(780, .34, 'sawtooth', .035, .1, 520, .06); },
    troop2: () => { noise(.2, .22, 500, 0, 'bandpass', 2000, 1.2, .08); metal(.17, .08, 1250, .32); },
    troop3: () => { noise(.18, .16, 3200, 0, 'bandpass', 7000, 3, .05); metal(.1, .075, 2350, .42); },
    troop4: () => { for (let i = 0; i < 3; i++) { noise(.03, .28, 2400, i * .085, 'bandpass', null, 3); tone(330, .06, 'triangle', .16, i * .085, 160); } },
    troop5: () => { noise(.15, .26, 900, 0, 'bandpass', 3800, 1.6, .04); tone(210, .12, 'triangle', .26, .13, 90); metal(.13, .04, 1750, .2); },
    troop6: () => { tone(150, .16, 'triangle', .14, 0, 260, .1); S.bow(.17); },
    heroS: () => { gong(0, .17, 110, 1.8); arp([587, 784, 880, 1175], .06, 'triangle', .1, .4, .08); },
    // 공격·피해
    bow: (t = 0) => { t = t || 0; tone(420, .1, 'sawtooth', .1, t, 140); noise(.3, .2, 4200, t + .02, 'bandpass', 1500, 2.5); },
    // 병종 공격(ui/fx/troops.js)
    a_draw: () => { noise(.26, .12, 700, 0, 'bandpass', 1500, 6, .2); tone(120, .26, 'triangle', .07, 0, 190, .2); }, // 활시위 당기기
    a_loose: () => { tone(330, .16, 'triangle', .26, 0, 110); noise(.42, .16, 5200, .01, 'bandpass', 1200, 2.5); }, // 활 놓기
    a_thunk: () => { tone(190, .1, 'triangle', .4, 0, 80); noise(.05, .4, 1800, 0, 'bandpass', null, 2); tone(520, .16, 'triangle', .07, .02, 480); }, // 화살이 박힘
    a_bolt: i => { noise(.03, .34, 2600 + (i || 0) * 160, 0, 'bandpass', null, 3); tone(300 + (i || 0) * 26, .06, 'square', .07, 0, 140); }, // 연노 한 발
    a_tick: () => { noise(.03, .3, 3400, 0, 'bandpass', null, 2); tone(230, .05, 'triangle', .24, 0, 110); },
    a_stab: () => { noise(.11, .36, 1200, 0, 'bandpass', 7000, 2.4, .02); tone(980, .22, 'triangle', .07, .06, 700); }, // 창 찌르기
    a_cut: () => { noise(.13, .32, 2600, 0, 'bandpass', 8200, 2.6, .02); metal(.05, .07, 2900, .24); }, // 검 베기
    a_swing: () => { noise(.38, .36, 260, 0, 'bandpass', 1700, 1.3, .2); tone(90, .34, 'sawtooth', .05, 0, 170, .2); }, // 극 휘두르기
    a_cleave: () => { S.hit(); metal(0, .13, 900, .5); tone(62, .4, 'sine', .5, 0, 34); },
    a_slam: p => { const v = Math.min(1.3, p || 1), k = rnd(.94, 1.06); tone(150 * k, .34, 'sine', .8 * v, 0, 30); tone(58, .42, 'triangle', .34 * v, .01, 30); noise(.05, .75 * v, 3200, 0, 'bandpass', 1400, 1.2); noise(.2, .55 * v, 1100 * k, .008, 'lowpass', 180); tone(300 * k, .09, 'square', .12 * v, 0, 60); }, // 묵직한 타격
    a_neigh: () => { tone(880, .34, 'sawtooth', .045, 0, 520, .04); tone(1180, .3, 'triangle', .05, .03, 640, .04); },
    a_hoof: () => { tone(165, .07, 'triangle', .42, 0, 70); noise(.045, .3, 900, 0, 'bandpass', null, 2); },
    fireball: () => { noise(.55, .32, 380, 0, 'bandpass', 1500, .8, .08); noise(.3, .12, 3000, .1, 'highpass'); },
    charge: () => { [0, .07, .15, .22, .3, .37].forEach((t, i) => { tone(170, .05, 'triangle', .16 + i * .035, t, 85); noise(.035, .12 + i * .02, 1100, t, 'bandpass', null, 2); }); },
    slash: () => { noise(.2, .3, 1500, 0, 'bandpass', 6500, 2, .03); metal(.13, .06, 2600, .25); },
    spear: () => { noise(.16, .3, 1000, 0, 'bandpass', 4200, 1.8, .03); tone(260, .1, 'triangle', .2, .12, 100); },
    hit: () => { const k = rnd(.9, 1.12); noise(.16, .4, 1200 * k, 0, 'lowpass', 300); tone(240 * k, .16, 'sawtooth', .2, 0, 70); tone(80, .16, 'sine', .4, 0, 42); },
    kill: () => { S.hit(); tone(95, .45, 'sawtooth', .22, .05, 35); noise(.35, .32, 500, .05, 'lowpass', 120); metal(.12, .05, 1500, .5); drum(.24, .3, 80); },
    steal: () => { noise(.35, .2, 2600, 0, 'bandpass', 500, 1.4, .1); arp([659, 587, 440, 494], .08, 'triangle', .14, .22, .08); },
    guard: () => { metal(0, .09, 980, .4); tone(147, .2, 'triangle', .32, 0, 98); arp([440, 587], .09, 'triangle', .13, .2, .08); },
    buff: () => arp([523, 659, 784], .07, 'sine', .15, .22),
    cast: () => { noise(.3, .1, 900, 0, 'bandpass', 5000, 1.5, .12); arp([440, 587, 880], .07, 'triangle', .14, .34, .05); metal(.24, .05, 2350, .5); },
    // 날씨(사건) 카드
    weather: () => { noise(.9, .3, 250, 0, 'bandpass', 1800, .8); tone(70, .8, 'sine', .2, 0, 45); },
    wx_fire: () => { noise(1.3, .34, 300, 0, 'bandpass', 1300, .7, .2); tone(62, 1, 'sine', .3, 0, 40, .1); for (let i = 0; i < 12; i++) noise(.02, rnd(.1, .26), rnd(2500, 6000), .15 + Math.random() * 1.05, 'bandpass', null, 3); },
    wx_flood: () => { noise(1.5, .36, 260, 0, 'lowpass', 1500, .7, .45); noise(1, .14, 2400, .4, 'bandpass', 900, .8, .2); tone(55, 1.2, 'sine', .3, .1, 38, .2); },
    wx_fog: () => { noise(1.6, .15, 600, 0, 'bandpass', 420, 3, .5); [220, 233, 330].forEach((f, i) => tone(f, 1.5, 'sine', .07, i * .12, f * .97, .4)); },
    wx_rain: () => { noise(1.5, .13, 5200, 0, 'highpass', null, .7, .25); for (let i = 0; i < 14; i++) tone(rnd(1400, 2900), .03, 'sine', .05, Math.random() * 1.2, 900); S.thunder(.35); },
    wx_clear: () => { noise(1.1, .22, 400, 0, 'bandpass', 2600, 1.2, .35); arp([587, 698, 880, 1175], .09, 'sine', .11, .5, .35); },
    thunder: (t = 0) => { t = t || 0; noise(.09, .4, 3500, t, 'highpass'); noise(1.1, .42, 420, t + .03, 'lowpass', 70); tone(58, .9, 'sine', .32, t + .03, 32); },
    // 진형
    formation: () => { arp([523, 659, 784, 1047, 1319], .075, 'triangle', .17, .3); noise(.5, .08, 6000, .05, 'highpass'); },
    harden: () => { arp([1568, 2093, 2637, 3136], .05, 'sine', .14, .5); tone(196, .5, 'triangle', .3, .16, 98); noise(.25, .12, 7000, .1, 'highpass'); },
    bond2: () => { S.harden(); drum(.16, .4); drum(.32, .5); },
    bond3: () => { S.harden(); drum(.1, .4); drum(.22, .45); drum(.36, .55); gong(.36, .22, 98, 2); horn(294, .7, .07, .36); horn(440, .7, .06, .36); },
    crack: () => { for (let i = 0; i < 6; i++) noise(.03, .3, 5000 + i * 500, i * .045, 'highpass'); },
    shatter: () => { noise(.5, .4, 4200, 0, 'highpass'); [3520, 4186, 2794, 4699, 3136, 5274].forEach((f, i) => tone(f, .28, 'sine', .09, .03 + i * .05)); tone(90, .3, 'sine', .4, 0, 40); },
    brk: () => arp([392, 330, 262, 196], .09, 'sawtooth', .1, .25),
    combo: () => { arp([392, 523, 659, 784, 1047], .06, 'sawtooth', .08, .25); noise(.3, .12, 4000, .15, 'highpass'); tone(98, .5, 'sine', .3, 0, 60); },
    // 지도자: 공통 나팔 + 효과 종류별(ui/fx/leader.js의 LFX)
    leader: () => { horn(147, .8, .11); horn(220, .8, .08, .02); drum(0, .5, 90); drum(.24, .55, 90); noise(.7, .12, 300, 0, 'bandpass', 2200, 2); },
    l_fire: () => { S.wx_fire(); },
    l_petal: () => arp([587, 698, 880, 1175, 1397, 1760], .09, 'sine', .11, .6),
    l_snow: () => { arp([2349, 1760, 2093, 1397, 1760], .12, 'sine', .07, .7); noise(1, .07, 6000, 0, 'highpass', null, .7, .3); },
    l_wind: () => { noise(1.2, .32, 350, 0, 'bandpass', 2400, 2.2, .4); noise(.8, .16, 2000, .35, 'bandpass', 600, 2, .2); },
    l_wave: () => S.wx_flood(),
    l_bolt: () => { S.thunder(.05); S.thunder(.5); },
    l_slash: () => { [.2, .42, .64].forEach((t, i) => { noise(.2, .32, 1500, t, 'bandpass', 6500, 2, .03); metal(t + .07, .07, 2100 + i * 300, .4); }); },
    l_rays: () => { arp([523, 659, 784, 1047], .1, 'triangle', .12, .7, .1); gong(.1, .12, 131, 1.5); },
    l_cards: () => { for (let i = 0; i < 9; i++) noise(.05, .16, 1800 + i * 260, .1 + i * .065, 'bandpass', null, 1.5); },
    boss: () => { gong(0, .3, 65, 2.6); horn(110, 1.1, .12, .1); horn(117, 1.1, .1, .1); drum(.1, .5, 80); drum(.55, .55, 80); },
    roar: () => { tone(120, .8, 'sawtooth', .2, 0, 62, .1); tone(127, .8, 'square', .07, 0, 60, .1); noise(.8, .34, 700, 0, 'bandpass', 260, 1.2, .1); },
    // 흐름
    gong: () => { gong(0, .28, 98, 2.4); drum(0, .4); },
    myturn: () => { tone(784, .1, 'sine', .08); tone(1047, .16, 'sine', .08, .08); },
    turn: () => { tone(880, .12, 'sine', .13); tone(1175, .16, 'sine', .13, .1); },
    tally: n => { for (let i = 0; i < (n || 1); i++) { tone(660 + i * 110, .07, 'triangle', .12, .25 + i * .12); noise(.03, .1, 2500, .25 + i * .12, 'bandpass', null, 2); } },
    pass: () => { tone(330, .14, 'triangle', .22, 0, 220); tone(220, .25, 'triangle', .2, .12, 150); noise(.18, .12, 900, 0, 'lowpass', 300); },
    whoosh: () => noise(.55, .28, 300, 0, 'bandpass', 2600, 1.2),
    boom: () => { tone(80, .7, 'sine', .55, 0, 28); noise(.45, .35, 400, 0, 'lowpass', 90); },
    vs: () => { S.boom(); metal(.02, .1, 1900, .7); horn(294, .6, .07, .05); horn(440, .6, .06, .05); },
    win: () => { drum(0, .35); arp([523, 659, 784, 1047], .11, 'triangle', .18, .4); },
    lose: () => { drum(0, .3, 80); arp([392, 349, 294, 262], .17, 'triangle', .14, .4); },
    victory: () => { [[392, 0, .14], [392, .15, .14], [392, .3, .14], [523, .45, .4], [466, .86, .2], [523, 1.08, .9]].forEach(([f, t, d]) => { horn(f, d, .075, t); horn(f * 1.5, d, .05, t); }); [0, .15, .3, .45, .86, 1.08].forEach(t => drum(t, .34)); gong(1.08, .2, 131, 2); noise(1, .08, 5000, 1.08, 'highpass'); },
    defeat: () => { [294, 262, 220, 196].forEach((f, i) => horn(f, .55, .065, i * .38)); horn(147, 1.4, .08, 1.52); drum(0, .4, 75); drum(.76, .4, 75); gong(1.52, .2, 73, 2.4); },
    beat: () => { tone(62, .14, 'sine', .55, 0, 38); tone(58, .12, 'sine', .42, .15, 36); },
    riser: d => { noise(d, .22, 260, 0, 'bandpass', 3800, 1.6); tone(90, d, 'sawtooth', .07, 0, 360); },
    // 야영지
    anvil: () => [0, .28, .56].forEach((t, i) => { metal(t, .09 + i * .02, 1650, .5); noise(.03, .25, 3000, t, 'highpass'); tone(180, .08, 'triangle', .2, t, 90); }),
    // 내 성·천하 지도
    built: () => { S.anvil(); arp([523, 659, 784, 1047], .09, 'triangle', .15, .4, .78); metal(1.14, .06, 2100, .7); },
    party: () => { [0, .16, .32, .4, .48, .64].forEach((t, i) => drum(t, .4, i % 2 ? 130 : 95)); gong(.64, .16, 131, 2); arp([587, 784, 880, 1175, 880, 1175], .1, 'triangle', .13, .3, .66); },
    march: () => { horn(196, .5, .09); horn(294, .9, .09, .42); drum(0, .5, 85); [.42, .62, .82, .92, 1.02].forEach(t => drum(t, .42, 90)); [1.1, 1.2, 1.32, 1.42, 1.54, 1.64].forEach((t, i) => tone(165, .07, 'triangle', .22 - i * .025, t, 70)); },
    conquer: () => { gong(0, .24, 98, 2.4); drum(0, .6, 80); drum(.3, .5, 95); [[392, .3, .2], [523, .5, .2], [659, .7, .25], [784, .95, .95]].forEach(([f, t, d]) => { horn(f, d, .07, t); horn(f / 2, d, .05, t); }); noise(.9, .07, 5000, .95, 'highpass'); },
    rankup: () => { metal(0, .11, 1650, .4); tone(180, .08, 'triangle', .2, 0, 90); metal(.25, .13, 1850, .5); tone(200, .08, 'triangle', .22, .25, 95); noise(.16, .14, 1800, .5, 'bandpass', 4200, 1.4, .06); drum(.72, .55, 90); arp([587, 880, 1175], .07, 'triangle', .15, .5, .74); }
  };
  const LOUD = { turnover: 1.4, multi: .8, victory: 2.6, defeat: 2.8, leader: 1.3, vs: 1, boss: 1.8, bond3: 1.4, heroS: .8, boom: .8, built: 1.4, party: 1.6, march: 1.7, conquer: 2, rankup: 1.2 }; // 큰 연출 동안 배경음을 잠깐 낮춤(초)
  const duck = (s, to = .35) => { if (!A) return; const t = A.currentTime, g = D.gain; g.cancelScheduledValues(t); g.setTargetAtTime(to, t, .06); g.setTargetAtTime(1, t + s, .5); };
  return {
    play(n, a) {
      const t = performance.now(); st.last = t; if (t - (at[n] || -99) < 30) return; at[n] = t; // 같은 소리가 한순간에 겹치면 한 번만
      try { S[n]?.(a); if (LOUD[n]) duck(LOUD[n]); } catch (e) { console.warn('sfx', n, e.message); }
    },
    get muted() { return st.muted; }, get last() { return st.last; }, vol: k => st[k], names: Object.keys(S),
    setVol(k, v) { st[k] = v; if (v && st.muted) { st.muted = false; STORE.setItem('jjg_mute', '0'); } STORE.setItem('jjg_vol', JSON.stringify({ b: st.b, s: st.s })); ctx(); vol(); BGM.wake(); },
    toggle() { st.muted = !st.muted; STORE.setItem('jjg_mute', st.muted ? '1' : '0'); ctx(); vol(); if (!st.muted) { S.click(); BGM.wake(); } return st.muted; },
    init: ctx, out: () => ctx() && D, fx: () => ctx() && M, onReady(f) { ready.push(f); run(); }
  };
})();
/** 잔향용 임펄스: d초, k가 클수록 빨리 사라짐 */
function roomIR(a, d, k) { const n = Math.round(a.sampleRate * d), b = a.createBuffer(2, n, a.sampleRate); for (let c = 0; c < 2; c++) { const x = b.getChannelData(c); let lp = 0; for (let i = 0; i < n; i++) { lp += (Math.random() * 2 - 1 - lp) * .45; x[i] = lp * Math.pow(1 - i / n, k); } } return b; }
/** 안 되는 이유를 알릴 때: 알림 + 막힘 소리 */
// ── 배경음 ── 곡 파일은 assets/bgm/*.mp3(악보와 만드는 법은 tools/bgm). 필요할 때만 받아서 반복 재생
// 장면 바꾸기: BGM.scene('menu'|'run'|'battle'|'win'|'lose', 늦출 초). battle은 보스전·내 나라·마지막 라운드에 따라 곡을 고름
const BGM = (() => {
  const LEN = {menu:53.33333}, PAD = .25, HOT = 2 ** (2 / 12); // LEN: 곡 길이(초), HOT: 마지막 라운드에는 온음 높고 그만큼 빠르게
  const BASE = [new URLSearchParams(location.search).has('game') ? '../assets/bgm/' : './']; // 단일 HTML만 따로 열었을 때는 웹에서 받음
  const cache = new Map(); let want = null, cur = null, tm = 0, hushed = false;
  async function load(id) { for (const b of BASE) try { const r = await fetch(b + id + '.mp3'); if (r.ok) { const d = await r.arrayBuffer(); return await new Promise((y, n) => SFX.init().decodeAudioData(d, y, n)); } } catch (e) { } return null; }
  const get = id => { let p = cache.get(id); if (p) cache.delete(id); else p = load(id).then(b => { if (!b) { cache.delete(id); console.warn('bgm', id); } return b; }); cache.set(id, p); while (cache.size > 3) cache.delete(cache.keys().next().value); return p; }; // 최근 3곡만 보관
  async function sync(delay) {
    const key = want, [id, hot] = (key || '').split('/'); if (hushed || !key || cur?.key === key || !SFX.vol('b') || SFX.muted) return; // 꺼 두었으면 받지도 않음
    const buf = await get(id); if (hushed || !buf || want !== key || cur?.key === key) return;
    const out = SFX.out(), a = out.context, t = a.currentTime, s = a.createBufferSource(), v = a.createGain();
    if (cur) { cur.v.gain.cancelScheduledValues(t); cur.v.gain.setTargetAtTime(0, t, .3); cur.s.stop(t + 2); }
    s.buffer = buf; s.loop = true; s.loopStart = PAD; s.loopEnd = PAD + LEN[id]; if (hot) s.playbackRate.value = HOT;
    v.gain.setValueAtTime(0, t); v.gain.setTargetAtTime(1, t + delay, .35); s.connect(v); v.connect(out); s.start(t + delay, PAD); cur = { key, s, v };
  }
  const battle = () => (S.boss ? 'boss' : S.players[ME].faction + (S.players.every(P => P.lives <= 1) ? '/hot' : '')); // 양쪽 모두 한 번 더 지면 끝나는 라운드는 hot
  const go = (delay = 0) => SFX.onReady(() => sync(delay));
  return {
    scene(id, delay) { const key = id === 'battle' ? battle() : id; if (key === want) return; want = key; clearTimeout(tm); tm = setTimeout(go, 0, delay); }, // 한순간에 여러 번 바뀌면 마지막 장면만
    /** 인트로처럼 다른 소리가 이끄는 동안 곡을 재움 */
    hush(b) { hushed = b; if (!b) return go(); if (cur) { const t = cur.v.context.currentTime; cur.v.gain.cancelScheduledValues(t); cur.v.gain.setTargetAtTime(0, t, .15); cur.s.stop(t + 1); cur = null; } },
    wake: () => go(), get now() { return cur?.key; }
  };
})();
