// La mappa: disegno su canvas, trascinamento, pizzico, zoom, volo verso un paese.
// Uso: const m = Mappa(canvas, dati, {colore(id), nome(id), attivo(id), tocca(id, regione), regColore(paese, regione)}); m.regioni(lista) aggiunge i confini interni
function Mappa(cv, D, o) {
  const ctx = cv.getContext('2d'), probe = document.createElement('canvas').getContext('2d');
  const W = D.w, H = D.h, still = matchMedia('(prefers-reduced-motion:reduce)');
  const P = D.paesi.map(p => ({ ...p, path: p.d ? new Path2D(p.d) : null })).sort((a, b) => b.a - a.a);
  let R = {};                                                     // regioni per paese, arrivano dopo
  const by = Object.fromEntries(P.map(p => [p.id, p]));
  let vw = 0, vh = 0, dpr = 1, k = 0, x = 0, y = 0, sel = null, selReg = null, hov = null, col = {}, raf = 0, fly = 0;

  const kmin = () => Math.max(vw / W, .45 * vh / H), KMAX = 3;
  const clamp = () => {
    k = Math.min(KMAX, Math.max(kmin(), k));
    const w = W * k, h = H * k;
    x = ((x % w) + w) % w - w;
    y = h <= vh ? (vh - h) / 2 : Math.min(0, Math.max(vh - h, y));
  };
  const palette = () => {
    const e = document.createElement('i'); document.body.append(e);
    for (const n of ['sea', 'land', 'line', 'hov', 'v0', 'v1', 'ink', 'soft', 'tom']) { e.style.color = `var(--${n})`; col[n] = getComputedStyle(e).color; }
    e.remove(); draw();
  };
  const rgb = c => c.match(/[\d.]+/g).slice(0, 3).map(Number);
  const mix = (a, b, t) => { a = rgb(a); b = rgb(b); return `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * t))})`; };
  const shade = p => p > 0 ? mix(col.v0, col.v1, Math.min(1, p)) : null;
  // con un paese scelto si aprono solo le sue; altrimenti le regioni di un paese si vedono quando in media sono abbastanza grandi da toccarle
  const aperto = id => !!R[id] && R[id].lato * k > 26 && (sel && R[sel] ? id === sel : k > .055);
  const draw = () => { if (!raf) raf = requestAnimationFrame(paint); };

  function paint() {
    raf = 0; if (!vw || !col.sea) return;
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = col.sea; ctx.fillRect(0, 0, cv.width, cv.height);
    const w = W * k, labels = [], aperti = Object.keys(R).filter(aperto);
    for (let ox = x; ox < vw; ox += w) {
      if (ox + w < 0) continue;
      const at = () => ctx.setTransform(dpr * k, 0, 0, dpr * k, dpr * ox, dpr * y), seen = b => b[2] * k + ox > 0 && b[0] * k + ox < vw && b[3] * k + y > 0 && b[1] * k + y < vh;
      at(); ctx.lineJoin = 'round'; ctx.strokeStyle = col.line; ctx.lineWidth = .8 / k;
      const dots = [];
      for (const p of P) {
        if (!seen(p.b)) continue;
        const sx = p.c[0] * k + ox, sy = p.c[1] * k + y, big = Math.max(p.m[2] - p.m[0], p.m[3] - p.m[1]) * k;
        if (p.path) { ctx.fillStyle = shade(o.colore(p.id)) || (p.id === hov ? col.hov : col.land); ctx.fill(p.path); ctx.stroke(p.path); }
        if (big < 7 && o.attivo(p.id)) dots.push([p, sx, sy]);
        labels.push([p, sx, sy, (p.m[2] - p.m[0]) * k, big]);
      }
      for (const id of aperti) if (seen(by[id].b)) for (const r of R[id].l) {
        if (!seen(r.b)) continue; const qui = id === sel && r.id === selReg;
        ctx.fillStyle = shade(o.regColore(id, r.id)) || (qui ? col.hov : col.land); ctx.fill(r.path); ctx.stroke(r.path);
        labels.push([{ id: r.id, reg: 1, qui, p: id }, r.c[0] * k + ox, r.c[1] * k + y, (r.m[2] - r.m[0]) * k, 99, (r.m[3] - r.m[1]) * k]);
      }
      ctx.lineWidth = 1.5 / k; ctx.strokeStyle = col.soft; ctx.globalAlpha = .55; for (const id of aperti) if (seen(by[id].b)) ctx.stroke(by[id].path); ctx.globalAlpha = 1;
      const s = sel && by[sel], sr = s && selReg && aperti.includes(sel) && R[sel].l.find(r => r.id === selReg);
      if (s && s.path && seen(s.b)) { ctx.lineWidth = (sr ? 1.2 : 1.8) / k; ctx.strokeStyle = col.tom; ctx.stroke(s.path); if (sr) { ctx.lineWidth = 2.8 / k; ctx.stroke(sr.path); } }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const r = Math.min(5.5, 1.8 + k * 22);
      for (const [p, sx, sy] of dots) { ctx.beginPath(); ctx.arc(sx, sy, p.id === sel ? r + 3 : r, 0, 7); ctx.fillStyle = shade(o.colore(p.id)) || (p.id === hov ? col.hov : col.land); ctx.fill(); ctx.lineWidth = p.id === sel ? 2.4 : 1; ctx.strokeStyle = p.id === sel ? col.tom : col.line; ctx.stroke(); }
    }
    // nomi: prima il paese scelto, poi i più grandi, senza sovrapposizioni
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
    const taken = [], peso = l => l[0].qui ? 3 : l[0].id === sel && !l[0].reg ? 2 : l[0].reg && l[0].p === sel ? 1 : 0; labels.sort((a, b) => peso(b) - peso(a));
    for (const [p, sx, sy, room, big, alto] of labels) {
      if (!p.reg && aperti.includes(p.id) || sx < -60 || sx > vw + 60 || sy < 0 || sy > vh) continue;
      if (!p.reg && !o.attivo(p.id)) continue;
      const on = p.qui || !p.reg && p.id === sel, tiny = big < 7, corpo = on ? 15 : 13; ctx.font = `${p.reg ? 550 : 650} ${corpo}px -apple-system,BlinkMacSystemFont,Inter,"Segoe UI",sans-serif`;
      const righe = p.reg ? spezza(p.id, Math.max(64, room * 1.25)) : [o.nome(p.id)], tw = Math.max(...righe.map(t => ctx.measureText(t).width)), h = righe.length * (corpo + 2), ly = tiny ? sy + 15 : sy;
      if (!on && (p.reg ? tw > room * 1.5 || h > alto * 1.3 : tiny ? k < .28 : tw > room * 1.15 + (k > .12 ? 14 : 0))) continue;
      const b = [sx - tw / 2 - 4, ly - h / 2 - 1, sx + tw / 2 + 4, ly + h / 2 + 1];
      if (taken.some(q => q[0] < b[2] && q[2] > b[0] && q[1] < b[3] && q[3] > b[1])) continue;
      taken.push(b); ctx.lineWidth = 3; ctx.strokeStyle = shade(p.reg ? o.regColore(p.p, p.id) : o.colore(p.id)) || (tiny ? col.sea : col.land); ctx.fillStyle = col.ink;
      righe.forEach((t, i) => { const yy = ly + (i - (righe.length - 1) / 2) * (corpo + 2); ctx.globalAlpha = .85; ctx.strokeText(t, sx, yy); ctx.globalAlpha = 1; ctx.fillText(t, sx, yy); });
    }
  }
  // i nomi lunghi vanno a capo
  function spezza(t, max) { const o = []; for (const w of t.split(/(?<=-)|\s/)) { const l = o[o.length - 1], u = l && (l.endsWith('-') ? l + w : l + ' ' + w); if (u && ctx.measureText(u).width <= max) o[o.length - 1] = u; else o.push(w); } return o; }
  // cosa c'è sotto il dito: prima il paese toccato, poi i piccolissimi vicini, poi la costa più vicina
  function terra(sx, sy) {
    const ux = (((sx - x) / k) % W + W) % W, uy = (sy - y) / k;
    for (const p of P) if (p.path && ux >= p.b[0] && ux <= p.b[2] && uy >= p.b[1] && uy <= p.b[3] && probe.isPointInPath(p.path, ux, uy)) {
      const r = aperto(p.id) && R[p.id].l.find(r => probe.isPointInPath(r.path, ux, uy)); return [p.id, r ? r.id : null];
    }
    return null;
  }
  function piccolo(sx, sy, px) {
    const ux = (((sx - x) / k) % W + W) % W, uy = (sy - y) / k; let best = null, bd = px / k;
    for (const p of P) if (o.attivo(p.id) && Math.max(p.m[2] - p.m[0], p.m[3] - p.m[1]) * k < 12) { const d = Math.hypot(p.c[0] - ux, p.c[1] - uy); if (d < bd) { bd = d; best = p.id; } }
    return best && [best, null];
  }
  function hit(sx, sy) {
    const t = terra(sx, sy), grande = t && o.attivo(t[0]) && (by[t[0]].m[2] - by[t[0]].m[0]) * k >= 12;
    if (grande) return k > .15 && piccolo(sx, sy, 7) || t;
    const vicino = piccolo(sx, sy, 7); if (vicino) return vicino;
    for (const q of [6, 12]) for (let a = 0; a < 8; a++) { const n = terra(sx + q * Math.cos(a * Math.PI / 4), sy + q * Math.sin(a * Math.PI / 4)); if (n && o.attivo(n[0])) return n; }
    return piccolo(sx, sy, 16) || t;
  }
  const stop = () => { cancelAnimationFrame(fly); fly = 0; };
  const zoomAt = (f, sx, sy) => { const nk = Math.min(KMAX, Math.max(kmin(), k * f)); x = sx - (sx - x) * nk / k; y = sy - (sy - y) * nk / k; k = nk; clamp(); draw(); };
  // volo morbido (van Wijk e Nuij): si allontana, si sposta, si riavvicina
  function route([x0, y0, w0], [x1, y1, w1]) {
    const r = 1.25, r2 = r * r, dx = x1 - x0, dy = y1 - y0, d2 = dx * dx + dy * dy;
    if (d2 < 1e-6 * w0 * w0) { const s = Math.log(w1 / w0) / r; return [Math.abs(s), t => [x0 + t * dx, y0 + t * dy, w0 * Math.exp(r * t * s)]]; }
    const d = Math.sqrt(d2), a = (w1 * w1 - w0 * w0 + r2 * r2 * d2) / (2 * w0 * r2 * d), b = (w1 * w1 - w0 * w0 - r2 * r2 * d2) / (2 * w1 * r2 * d), r0 = Math.log(Math.sqrt(a * a + 1) - a), S = (Math.log(Math.sqrt(b * b + 1) - b) - r0) / r;
    return [S, t => { const s = t * S, c = Math.cosh(r0), u = w0 / (r2 * d) * (c * Math.tanh(r * s + r0) - Math.sinh(r0)); return [x0 + u * dx, y0 + u * dy, w0 * c / Math.cosh(r * s + r0)]; }];
  }
  function to(cx, cy, nk) {
    stop(); let c0 = (vw / 2 - x) / k; const cy0 = (vh / 2 - y) / k;
    c0 += Math.round((cx - c0) / W) * W;
    const [S, f] = route([c0, cy0, vw / k], [cx, cy, vw / nk]), set = t => { const [a, b, w] = f(t); k = vw / w; x = vw / 2 - a * k; y = vh / 2 - b * k; clamp(); draw(); };
    if (still.matches) return set(1);
    const T = Math.min(1700, Math.max(420, S * 620)), t0 = performance.now(), step = n => { const t = Math.min(1, (n - t0) / T), e = t < .5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2; set(e); fly = t < 1 ? requestAnimationFrame(step) : 0; };
    fly = requestAnimationFrame(step);
  }
  function box(b, pad, cap) {
    const iw = Math.max(80, vw - pad.l - pad.r), ih = Math.max(80, vh - pad.t - pad.b), nk = Math.max(kmin(), Math.min(cap, iw / (b[2] - b[0] + 1), ih / (b[3] - b[1] + 1)));
    to((b[0] + b[2]) / 2 + (vw / 2 - pad.l - iw / 2) / nk, (b[1] + b[3]) / 2 + (vh / 2 - pad.t - ih / 2) / nk, nk);
  }
  // dita, mouse, rotella
  const pt = new Map(); let moved = 0, vx = 0, vy = 0, last = 0, pinch = 0;
  cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); stop(); pt.set(e.pointerId, [e.clientX, e.clientY]); if (pt.size === 1) { moved = 0; vx = vy = 0; } else moved = 99; pinch = 0; last = e.timeStamp; });
  cv.addEventListener('pointermove', e => {
    const p = pt.get(e.pointerId);
    if (!p) { if (e.pointerType === 'mouse') { const h = hit(e.clientX, e.clientY), id = h && o.attivo(h[0]) ? h[0] : null; cv.classList.toggle('over', !!id); if (id !== hov) { hov = id; draw(); } } return; }
    const dx = e.clientX - p[0], dy = e.clientY - p[1]; pt.set(e.pointerId, [e.clientX, e.clientY]);
    if (pt.size === 1) {
      moved += Math.abs(dx) + Math.abs(dy); if (moved < 6) return;
      cv.classList.add('drag'); const dt = Math.max(1, e.timeStamp - last); last = e.timeStamp; vx = .7 * dx / dt + .3 * vx; vy = .7 * dy / dt + .3 * vy; x += dx; y += dy; clamp(); draw();
    } else { const [a, b] = [...pt.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); x += dx / 2; y += dy / 2; if (pinch) zoomAt(d / pinch, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); pinch = d; }
  });
  const up = e => {
    if (!pt.delete(e.pointerId)) return; pinch = 0; cv.classList.remove('drag'); if (pt.size) return;
    if (e.type === 'pointerup' && moved < 6) { const h = hit(e.clientX, e.clientY); o.tocca(h && h[0], h && h[1]); return; }
    if (still.matches || moved > 98 && !vx || e.timeStamp - last > 60) return;
    let t = performance.now(); const glide = n => { const d = n - t; t = n; x += vx * d; y += vy * d; const f = Math.exp(-d / 260); vx *= f; vy *= f; clamp(); draw(); fly = Math.hypot(vx, vy) > .015 ? requestAnimationFrame(glide) : 0; }; fly = requestAnimationFrame(glide);
  };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  cv.addEventListener('wheel', e => { e.preventDefault(); stop(); zoomAt(Math.exp(-e.deltaY * (e.deltaMode ? 20 : 1) * (e.ctrlKey ? .012 : .0022)), e.clientX, e.clientY); }, { passive: false });
  cv.addEventListener('dblclick', e => { const f = e.shiftKey ? .5 : 2; to((e.clientX - x) / k + (vw / 2 - e.clientX) / (k * f), (e.clientY - y) / k + (vh / 2 - e.clientY) / (k * f), Math.min(KMAX, k * f)); });
  const step = f => to((vw / 2 - x) / k, (vh / 2 - y) / k, Math.min(KMAX, Math.max(kmin(), k * f)));
  cv.addEventListener('keydown', e => { const m = { ArrowLeft: [90, 0], ArrowRight: [-90, 0], ArrowUp: [0, 90], ArrowDown: [0, -90] }[e.key]; if (m) { stop(); x += m[0]; y += m[1]; clamp(); draw(); } else if (e.key === '+' || e.key === '=') step(1.7); else if (e.key === '-') step(1 / 1.7); else return; e.preventDefault(); });
  const size = () => { const cx = k ? (vw / 2 - x) / k : W * .53, cy = k ? (vh / 2 - y) / k : H * .48; vw = innerWidth; vh = innerHeight; dpr = Math.min(2.5, devicePixelRatio || 1); cv.width = Math.round(vw * dpr); cv.height = Math.round(vh * dpr); if (!k) k = Math.max(vh / H, vw / W) * (vw < 700 ? 1.05 : 1); x = vw / 2 - cx * k; y = vh / 2 - cy * k; clamp(); draw(); };
  addEventListener('resize', size); matchMedia('(prefers-color-scheme:dark)').addEventListener('change', palette);
  const themeWatch = new MutationObserver(palette); themeWatch.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  size(); palette();
  return {
    draw, step, italia: by.IT.d,
    regioni(l) { const n = {}; for (const r of l) (n[r.p] ??= { l: [] }).l.push({ ...r, path: new Path2D(r.d) }); for (const id in n) n[id].lato = Math.sqrt(by[id].a / n[id].l.length); R = n; draw(); },
    ha: (id, reg) => !!R[id]?.l.some(r => r.id === reg),
    scegli(id, reg) { sel = id; selReg = reg || null; draw(); },
    vaiA(id, reg, pad) { const p = reg && R[id]?.l.find(r => r.id === reg) || by[id]; if (p) box(p.m, pad, p === by[id] ? .75 : 1.1); },
    mondo() { to(W * .53, H * .48, Math.max(vh / H, vw / W)); },
    vista: v => v ? (k = v[2], x = vw / 2 - v[0] * k, y = vh / 2 - v[1] * k, clamp(), draw()) : [(vw / 2 - x) / k, (vh / 2 - y) / k, k]
  };
}
