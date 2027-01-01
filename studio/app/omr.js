/* OMR answer sheet: one layout used both to print the sheet and to read a photo of a filled one. Works offline. */
const OMR = (() => {
  const W = 595.28, H = 841.89, L = 'abcd', MAX = 100;
  const M = [[36, 36], [W - 36, 36], [W - 36, H - 36], [36, H - 36]], MS = 17, DIR = [66, 36], R = 6.4;
  function geom(n, sets) {
    const cols = n <= 20 ? 2 : n <= 50 ? 2 : n <= 75 ? 3 : 4, rows = n <= 40 ? Math.ceil(n / 2) : 25, step = Math.min(24, 520 / rows), cw = (W - 100) / cols, b = [];
    for (let i = 0; i < n; i++) { const c = Math.floor(i / rows), r = i % rows, x = 50 + c * cw + cw / 2 - 48, y = 268 + r * step; for (let o = 0; o < 4; o++) b.push({ q: i, o, x: x + 32 + o * 21, y }); }
    const roll = []; for (let d = 0; d < 3; d++) for (let v = 0; v < 10; v++) roll.push({ d, v, x: 330 + v * 21, y: 150 + d * 21 });
    const set = sets > 1 ? Array.from({ length: sets }, (_, v) => ({ v, x: 124 + v * 25, y: 192 })) : [];
    return { b, roll, set, cols, rows, step, cw };
  }
  /* o: {n, sets, title, time, marks, typed:Set of question numbers answered with a value} */
  function draw(cv, o, scale) {
    cv.width = Math.round(W * scale); cv.height = Math.round(H * scale); const x = cv.getContext('2d'), g = geom(o.n, o.sets); x.fillStyle = '#fff'; x.fillRect(0, 0, cv.width, cv.height); x.scale(scale, scale);
    const t = (s, a, b, z, w = 500, al = 'left', c = '#111') => { x.font = `${w} ${z}px Poppins, "Noto Sans Devanagari", sans-serif`; x.textAlign = al; x.textBaseline = 'alphabetic'; x.fillStyle = c; x.fillText(s, a, b); };
    x.fillStyle = '#000'; M.forEach(p => x.fillRect(p[0] - MS / 2, p[1] - MS / 2, MS, MS)); x.fillRect(DIR[0] - 11, DIR[1] - 4, 22, 8);
    let z = 17; x.font = `700 ${z}px Poppins`; while (z > 9 && x.measureText(o.title).width > 400) x.font = `700 ${--z}px Poppins`; t(o.title, W / 2, 46, z, 700, 'center'); t(o.brand === false ? 'OMR answer sheet' : 'RS AURIX   OMR answer sheet', W / 2, 64, 10, 500, 'center', '#444'); if (o.sub) t(o.sub, W / 2, 80, 9.5, 500, 'center', '#444');
    const line = (l, a, b, e) => { t(l, a, b, 10.5); x.fillStyle = '#777'; x.fillRect(a + x.measureText(l).width + 6, b + 1, e - a - x.measureText(l).width - 6, .7); };
    line('Name', 50, 116, 300); line('Date', 50, 146, 180); t('Roll number: write it, then fill one circle in each row', 545, 112, 9, 500, 'right', '#444'); t('0 0 7 = roll number 7', 545, 125, 8.5, 500, 'right', '#777');
    const ring = (b, s) => { x.strokeStyle = '#c0697c'; x.lineWidth = .8; x.beginPath(); x.arc(b.x, b.y, R, 0, 7); x.stroke(); t(s, b.x, b.y + 2.6, 7, 500, 'center', '#cf8a99'); };
    for (let d = 0; d < 3; d++) { x.strokeStyle = '#777'; x.lineWidth = .7; x.strokeRect(300, 141 + d * 21, 17, 17); } g.roll.forEach(b => ring(b, String(b.v)));
    if (g.set.length) { t('Paper set', 50, 196, 10.5, 700); g.set.forEach(b => ring(b, 'ABCD'[b.v])); }
    t('Fill the circle completely with a dark blue or black pen. Do not mark, fold or cover the black corner squares.', W / 2, 232, 9, 500, 'center', '#444'); x.fillStyle = '#c9cfcc'; x.fillRect(50, 242, W - 100, .7);
    for (let i = 0; i < o.n; i++) { const p = g.b[i * 4]; t(String(i + 1), p.x - 16, p.y + 3.6, 10, 700, 'right'); if (o.typed && o.typed.has(i)) { x.fillStyle = '#777'; x.fillRect(p.x - 6, p.y + 6, 76, .7); } else for (let k = 0; k < 4; k++) ring(g.b[i * 4 + k], L[k].toUpperCase()); if (i % 5 === 4 && i % g.rows !== g.rows - 1) { x.fillStyle = '#e4e8e6'; x.fillRect(p.x - 34, p.y + g.step / 2 - .3, 108, .6); } }
    t('Student signature ____________________        Checked by ____________________', W / 2, H - 32, 9.5, 500, 'center', '#444');
  }

  // page (points) -> photo (pixels), from four matching corners
  function homography(P, Q) {
    const A = []; for (let i = 0; i < 4; i++) { const [x, y] = P[i], [u, v] = Q[i]; A.push([x, y, 1, 0, 0, 0, -u * x, -u * y, u], [0, 0, 0, x, y, 1, -v * x, -v * y, v]); }
    for (let c = 0; c < 8; c++) { let p = c; for (let r = c + 1; r < 8; r++) if (Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r; if (Math.abs(A[p][c]) < 1e-9) return null; [A[c], A[p]] = [A[p], A[c]]; for (let r = 0; r < 8; r++) if (r !== c) { const f = A[r][c] / A[c][c]; for (let k = c; k < 9; k++) A[r][k] -= f * A[c][k]; } }
    const h = A.map((r, i) => r[8] / r[i]); return (x, y) => { const d = h[6] * x + h[7] * y + 1; return [(h[0] * x + h[1] * y + h[2]) / d, (h[3] * x + h[4] * y + h[5]) / d]; };
  }
  function scan(im, o) {
    const k = Math.min(1, 1800 / Math.max(im.naturalWidth || im.width, im.naturalHeight || im.height)), w = Math.round((im.naturalWidth || im.width) * k), h = Math.round((im.naturalHeight || im.height) * k);
    const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0, w, h); const d = x.getImageData(0, 0, w, h).data, g = new Uint8Array(w * h);
    for (let i = 0, j = 0; i < g.length; i++, j += 4) g[i] = (d[j] * 77 + d[j + 1] * 150 + d[j + 2] * 29) >> 8;
    const S = new Float64Array((w + 1) * (h + 1)); for (let y = 0; y < h; y++) { let r = 0; for (let i = 0; i < w; i++) { r += g[y * w + i]; S[(y + 1) * (w + 1) + i + 1] = S[y * (w + 1) + i + 1] + r; } }
    const mean = (a, b, e, f) => { a = Math.max(0, a | 0); b = Math.max(0, b | 0); e = Math.min(w, e | 0); f = Math.min(h, f | 0); return e > a && f > b ? (S[f * (w + 1) + e] - S[b * (w + 1) + e] - S[f * (w + 1) + a] + S[b * (w + 1) + a]) / ((e - a) * (f - b)) : 255; };
    // dark, solid, roughly square blobs are possible corner marks
    const rad = Math.round(Math.max(w, h) / 24), bin = new Uint8Array(w * h); for (let y = 0; y < h; y++) for (let i = 0; i < w; i++) bin[y * w + i] = g[y * w + i] < mean(i - rad, y - rad, i + rad, y + rad) * .62 ? 1 : 0;
    const st = new Int32Array(w * h), cand = [], lo = Math.min(w, h) * .009, hi = Math.min(w, h) * .075;
    for (let s = 0; s < bin.length; s++) { if (bin[s] !== 1) continue; let n = 0, a = 0, sx = 0, sy = 0, x0 = w, x1 = 0, y0 = h, y1 = 0; st[n++] = s; bin[s] = 2; while (n) { const p = st[--n], px = p % w, py = (p / w) | 0; a++; sx += px; sy += py; if (px < x0) x0 = px; if (px > x1) x1 = px; if (py < y0) y0 = py; if (py > y1) y1 = py; if (px && bin[p - 1] === 1) { bin[p - 1] = 2; st[n++] = p - 1; } if (px < w - 1 && bin[p + 1] === 1) { bin[p + 1] = 2; st[n++] = p + 1; } if (py && bin[p - w] === 1) { bin[p - w] = 2; st[n++] = p - w; } if (py < h - 1 && bin[p + w] === 1) { bin[p + w] = 2; st[n++] = p + w; } }
      const bw = x1 - x0 + 1, bh = y1 - y0 + 1; if (bw < lo || bh < lo || bw > hi || bh > hi || bw / bh > 1.9 || bh / bw > 1.9 || a / (bw * bh) < .52) continue; cand.push({ x: sx / a, y: sy / a, a }); }
    cand.sort((p, q) => q.a - p.a); const C = cand.slice(0, 22), dark = (f, px, py, r) => { let s = 0, n = 0; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const [u, v] = f(px + i * r, py + j * r); const a = u | 0, b = v | 0; if (a < 0 || b < 0 || a >= w || b >= h) return null; s += g[b * w + a]; n++; } return s / n; };
    let best = null; const cross = (a, b, e) => (b.x - a.x) * (e.y - a.y) - (b.y - a.y) * (e.x - a.x);
    for (let a = 0; a < C.length; a++) for (let b = a + 1; b < C.length; b++) for (let e = b + 1; e < C.length; e++) for (let f = e + 1; f < C.length; f++) {
      const q = [C[a], C[b], C[e], C[f]], ar = q.map(p => p.a); if (Math.max(...ar) > 5 * Math.min(...ar)) continue; const mx = q.reduce((s, p) => s + p.x, 0) / 4, my = q.reduce((s, p) => s + p.y, 0) / 4; q.sort((p, r) => Math.atan2(p.y - my, p.x - mx) - Math.atan2(r.y - my, r.x - mx));
      const s = [cross(q[0], q[1], q[2]), cross(q[1], q[2], q[3]), cross(q[2], q[3], q[0]), cross(q[3], q[0], q[1])]; if (s.some(v => v <= 0)) continue; const area = (s[0] + s[2]) / 2; if (area < w * h * .12) continue;
      for (let r = 0; r < 4; r++) { const Q = [0, 1, 2, 3].map(i => { const p = q[(i + r) % 4]; return [p.x, p.y]; }), sd = (i, j) => Math.hypot(Q[i][0] - Q[j][0], Q[i][1] - Q[j][1]), asp = (sd(0, 3) + sd(1, 2)) / (sd(0, 1) + sd(3, 2)); if (asp < 1.05 || asp > 2.1) continue;
        const F = homography(M, Q); if (!F) continue; const D = dark(F, DIR[0], DIR[1], 2.4), L0 = dark(F, DIR[0], DIR[1] + 16, 2), L1 = dark(F, W - DIR[0], DIR[1], 2.4), L2 = dark(F, DIR[0], H - DIR[1], 2.4); if (D == null || L0 == null || L1 == null || L2 == null) continue;
        const lite = Math.min(L0, L1, L2); if (D > lite * .72) continue; const side = Math.sqrt(area / ((W - 72) * (H - 72))) * MS, fit = Math.min(...ar) / (side * side); if (fit < .55 || Math.max(...ar) / (side * side) > 1.7) continue; const sc = area * (1 - D / lite) * Math.min(1, fit); if (!best || sc > best.sc) best = { sc, F }; } }
    if (!best) return { error: 'marks' };
    const G = geom(o.n, o.sets), F = best.F;
    const ink = b => { let s = 0, n = 0, pw = 0; for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) { if (i * i + j * j > 10) continue; const [u, v] = F(b.x + i * R * .23, b.y + j * R * .23), a = Math.min(w - 1, Math.max(0, Math.round(u))), e = Math.min(h - 1, Math.max(0, Math.round(v))); s += g[e * w + a]; n++; } for (const [i, j] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const [u, v] = F(b.x + i * R * 1.15, b.y + j * R * 1.15), a = Math.min(w - 1, Math.max(0, Math.round(u))), e = Math.min(h - 1, Math.max(0, Math.round(v))); pw = Math.max(pw, g[e * w + a]); } return 1 - s / n / Math.max(40, pw); };
    const seen = G.b.filter(b => !(o.typed && o.typed.has(b.q))), all = [...seen, ...G.roll, ...G.set]; all.forEach(b => b.v0 = ink(b)); const v = all.map(b => b.v0).sort((a, b) => a - b), base = v[v.length * .4 | 0], top = v[Math.max(0, v.length - 1 - Math.floor(o.n * .15))], thr = base + Math.max(.17, (Math.max(top, base + .4) - base) * .45);
    const choose = l => { const s = [...l].sort((a, b) => b.v0 - a.v0), on = s.filter(b => b.v0 > thr); return on.length === 1 ? { b: on[0], sure: on[0].v0 > thr + .05 && s[1].v0 < thr - .04 } : on.length ? { many: true, l: on } : { none: true, sure: s[0].v0 < thr - .05 }; };
    const resp = [], look = []; for (let q = 0; q < o.n; q++) { if (o.typed && o.typed.has(q)) { resp.push(''); look.push(q); continue; } const r = choose(G.b.slice(q * 4, q * 4 + 4)); resp.push(r.b ? L[r.b.o] : r.many ? '*' : ''); if (!r.sure) look.push(q); }
    let roll = '', rollOk = true; for (let i = 0; i < 3; i++) { const r = choose(G.roll.slice(i * 10, i * 10 + 10)); if (r.b) roll += r.b.v; else rollOk = false; } const s = G.set.length ? choose(G.set) : null;
    return { resp, look, roll: rollOk ? String(+roll) : '', set: s && s.b ? s.b.v : G.set.length ? -1 : 0 };
  }
  return { W, H, MAX, draw, scan, geom, M };
})();
