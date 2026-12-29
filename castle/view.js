// 큰 그림을 끌고 확대해서 보는 창. 그림은 늘려 보여 주고, 이름표는 글자 크기를 지킨 채 자리만 따라감
const VIEW = (el, W, H, onTap, onMove) => {
  const cv = el.querySelector('canvas'), lb = el.querySelector('.lbs'), way = el.querySelector('.way'), npc = el.querySelector('.npc'); let z = 1, x = 0, y = 0, raf = 0, dragged = false, lz = 0; const pts = new Map(); let last = null;
  const size = () => [el.clientWidth, el.clientHeight], min = () => Math.max(size()[0] / W, size()[1] / H, .5), max = () => Math.max(3, min());
  // 화면 밖으로 그림이 끝나지 않게 묶음
  const put = () => { raf = 0; const [w, h] = size(); z = Math.max(min(), Math.min(max(), z)); x = Math.min(0, Math.max(w - W * z, x)); y = Math.min(0, Math.max(h - H * z, y));
    const t = `translate3d(${Math.round(x)}px,${Math.round(y)}px,0)`; cv.style.transform = t + ` scale(${z})`; for (const e of [way, npc]) if (e) e.style.transform = t + ` scale(${z})`; lb.style.transform = t; if (lz !== z) { lz = z; lb.style.setProperty('--z', z); el.classList.toggle('far', z < .95); } onMove?.(-x / z / W, -y / z / H, w / z / W, h / z / H); };
  const go = () => { raf ||= requestAnimationFrame(put); };
  const zoom = (n, a = size()[0] / 2, b = size()[1] / 2) => { n = Math.max(min(), Math.min(max(), n)); x = a - (a - x) * n / z; y = b - (b - y) * n / z; z = n; go(); };
  const at = e => { const r = el.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  el.addEventListener('pointerdown', e => { if (e.button) return; pts.set(e.pointerId, at(e)); dragged = pts.size > 1; last = null; });
  el.addEventListener('pointermove', e => { if (!pts.has(e.pointerId)) return; const p = pts.get(e.pointerId), n = at(e);
    if (pts.size === 1) { if (!dragged && Math.hypot(n[0] - p[0], n[1] - p[1]) < 8) return; if (!dragged) { dragged = true; el.setPointerCapture(e.pointerId); } x += n[0] - p[0]; y += n[1] - p[1]; pts.set(e.pointerId, n); return go(); }
    pts.set(e.pointerId, n); dragged = true; const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]), m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; if (last) { x += m[0] - last.m[0]; y += m[1] - last.m[1]; zoom(z * d / (last.d || d), ...m); } last = { d, m }; });
  const up = e => { if (e.type === 'lostpointercapture' && e.target !== el) return; pts.delete(e.pointerId); last = null; }; ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(k => el.addEventListener(k, up)); addEventListener('pointerup', up);
  el.addEventListener('click', e => { if (dragged) { dragged = false; e.stopPropagation(); return; } if (onTap && e.detail) { const p = at(e); if (onTap((p[0] - x) / z, (p[1] - y) / z, z, e)) e.stopPropagation(); } }, true);
  el.addEventListener('wheel', e => { e.preventDefault(); if (!e.deltaY) return; zoom(z * Math.exp(-Math.max(-60, Math.min(60, e.deltaY)) * .004), ...at(e)); }, { passive: false });
  return { put, step(k) { zoom(k > 0 ? Math.floor(z * 2 + 1.01) / 2 : Math.ceil(z * 2 - 1.01) / 2); }, get z() { return z; }, screen: (a, b) => { const r = el.getBoundingClientRect(); return [r.left + x + a * z, r.top + y + b * z]; },
    /** 그림의 (a,b)를 창 가운데(위아래로 dy만큼 비켜)로. slide면 미끄러지듯 */
    look(a, b, n = z, dy = 0, slide = 0, dx = 0) { const [w, h] = size(); z = Math.max(min(), Math.min(max(), n)); if (slide) { el.classList.add('glide'); setTimeout(() => el.classList.remove('glide'), 260); } x = w / 2 - a * z + dx; y = h / 2 - b * z + dy; put(); } };
};
