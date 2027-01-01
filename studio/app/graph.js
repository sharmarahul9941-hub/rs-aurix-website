/* Graphs for Teaching Mode: reads what a teacher types (y = sin 2x, x²/9 + y²/4 = 1, |x|, [x]) and returns lines to draw. Nothing is run as code. */
const GRAPH = (() => {
  const FN = { sin: Math.sin, cos: Math.cos, tan: Math.tan, cosec: x => 1 / Math.sin(x), csc: x => 1 / Math.sin(x), sec: x => 1 / Math.cos(x), cot: x => 1 / Math.tan(x), arcsin: Math.asin, arccos: Math.acos, arctan: Math.atan, asin: Math.asin, acos: Math.acos, atan: Math.atan, sinh: Math.sinh, cosh: Math.cosh, tanh: Math.tanh, sqrt: Math.sqrt, ln: Math.log, log: Math.log10, exp: Math.exp, abs: Math.abs, sgn: Math.sign, floor: Math.floor, ceil: Math.ceil };
  const INV = { sin: Math.asin, cos: Math.acos, tan: Math.atan, cot: x => Math.PI / 2 - Math.atan(x), sec: x => Math.acos(1 / x), cosec: x => Math.asin(1 / x) }, NAMES = Object.keys(FN).sort((a, b) => b.length - a.length);
  const SUP = { '⁰': 0, '¹': 1, '²': 2, '³': 3, '⁴': 4, '⁵': 5, '⁶': 6, '⁷': 7, '⁸': 8, '⁹': 9, '⁻': '-', 'ˣ': 'x' };
  const norm = s => String(s).toLowerCase().replace(/[⁰¹²³⁴-⁹⁻ˣ]+/g, m => '^(' + [...m].map(c => SUP[c]).join('') + ')').replace(/[−–—]/g, '-').replace(/[×·]/g, '*').replace(/÷/g, '/').replace(/π/g, 'pi').replace(/√/g, 'sqrt').replace(/\*\*/g, '^');
  function lex(s) {
    const out = []; let i = 0; while (i < s.length) {
      const c = s[i]; if (/\s/.test(c)) { i++; continue; } const n = /^(\d+\.?\d*|\.\d+)/.exec(s.slice(i)); if (n) { out.push({ n: +n[0] }); i += n[0].length; continue; }
      if (/[a-z]/.test(c)) { const w = s.slice(i), f = NAMES.find(k => w.startsWith(k)); if (f) { out.push({ f }); i += f.length; continue; } if (w.startsWith('pi')) { out.push({ n: Math.PI }); i += 2; continue; } if (c === 'e') { out.push({ n: Math.E }); i++; continue; } if (c === 'x' || c === 'y') { out.push({ v: c }); i++; continue; } throw 0; }
      if ('+-*/^()[]{}|'.includes(c)) { out.push({ o: c }); i++; continue; } throw 0;
    } return out;
  }
  function parse(s) {
    const t = lex(s); let i = 0, bars = 0; const is = o => t[i]?.o === o, need = o => { if (!is(o)) throw 0; i++; };
    const sum = () => { let a = term(); while (is('+') || is('-')) { const m = t[i++].o === '-', l = a, r = term(); a = m ? (x, y) => l(x, y) - r(x, y) : (x, y) => l(x, y) + r(x, y); } return a; };
    const starts = fn => { const k = t[i]; return k && (k.n !== undefined || k.v || (k.f && fn) || k.o === '(' || k.o === '[' || k.o === '{' || (k.o === '|' && !bars)); };
    const term = () => { let a = sign(); for (;;) { if (is('*') || is('/')) { const d = t[i++].o === '/', l = a, r = sign(); a = d ? (x, y) => l(x, y) / r(x, y) : (x, y) => l(x, y) * r(x, y); } else if (starts(true)) { const l = a, r = pow(); a = (x, y) => l(x, y) * r(x, y); } else return a; } };
    const sign = () => { if (is('-')) { i++; const a = sign(); return (x, y) => -a(x, y); } if (is('+')) { i++; return sign(); } return pow(); };
    const power = (b, e, whole) => (x, y) => { const B = b(x, y), E = e(x, y); if (B < 0 && !Number.isInteger(E)) { const d = 1 / E; if (Math.abs(d - Math.round(d)) < 1e-9 && Math.round(d) % 2) return -Math.pow(-B, E); } return Math.pow(B, E); };
    const pow = () => { const b = atom(); if (is('^')) { i++; return power(b, sign()); } return b; };
    const arg = () => { if (is('(')) return atom(); let a = is('-') ? sign() : pow(); while (starts(false) || (is('/') && t[i + 1]?.n !== undefined)) { if (is('/')) { i++; const l = a, r = pow(); a = (x, y) => l(x, y) / r(x, y); } else { const l = a, r = pow(); a = (x, y) => l(x, y) * r(x, y); } } return a; };
    const atom = () => {
      const k = t[i++]; if (!k) throw 0; if (k.n !== undefined) return () => k.n; if (k.v) return k.v === 'x' ? x => x : (x, y) => y;
      if (k.f) { let f = FN[k.f], p = null; if (is('^')) { i++; let q; if (is('(')) { i++; q = sum(); need(')'); } else q = sign(); if (q(0, 0) === -1 && INV[k.f]) f = INV[k.f]; else p = q; } const a = arg(), g = (x, y) => f(a(x, y)); return p ? power(g, p) : g; }
      if (k.o === '(') { const h = bars; bars = 0; const a = sum(); need(')'); bars = h; return a; } if (k.o === '[') { const h = bars; bars = 0; const a = sum(); need(']'); bars = h; return (x, y) => Math.floor(a(x, y)); } if (k.o === '{') { const a = sum(); need('}'); return (x, y) => { const z = a(x, y); return z - Math.floor(z); }; }
      if (k.o === '|') { bars++; const a = sum(); need('|'); bars--; return (x, y) => Math.abs(a(x, y)); } throw 0;
    };
    const r = sum(); if (i < t.length) throw 0; return r;
  }
  const hasY = s => /y/.test(s);
  function read(text) { // { y: f(x) } or { z: f(x, y) = 0 }, or null when it cannot be understood
    try { let s = norm(text).replace(/^\s*f\s*\(\s*x\s*\)\s*=/, 'y='); const p = s.split('='); if (!s.trim() || p.length > 2) return null; if (p.length === 1) { if (hasY(s)) return null; const f = parse(s); return { y: x => f(x, 0) }; } if (p[0].trim() === 'y' && !hasY(p[1])) { const f = parse(p[1]); return { y: x => f(x, 0) }; } const a = parse(p[0]), b = parse(p[1]); return { z: (x, y) => a(x, y) - b(x, y) }; } catch { return null; }
  }
  function slim(p, tol) { if (p.length < 3) return p; let m = 0, k = 0; const a = p[0], b = p[p.length - 1], dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy); for (let i = 1; i < p.length - 1; i++) { const h = d ? Math.abs((p[i][0] - a[0]) * dy - (p[i][1] - a[1]) * dx) / d : Math.hypot(p[i][0] - a[0], p[i][1] - a[1]); if (h > m) { m = h; k = i; } } return m > tol ? [...slim(p.slice(0, k + 1), tol).slice(0, -1), ...slim(p.slice(k), tol)] : [a, b]; }
  function lines(g, R) { // lines in graph units, inside -R…R both ways
    const out = []; if (g.y) {
      const N = 2400, h = 2 * R / N; let run = [], last = null; const end = () => { if (run.length > 1) out.push(run); run = []; };
      for (let i = 0; i <= N; i++) { const x = -R + i * h, y = g.y(x), ok = Number.isFinite(y);
        if (!ok) { if (last && run.length) { let lo = last[0], hi = x; for (let k = 0; k < 24; k++) { const m = (lo + hi) / 2; Number.isFinite(g.y(m)) ? lo = m : hi = m; } const ye = g.y(lo); if (Math.abs(ye) <= R) run.push([lo, ye]); } end(); last = null; continue; }
        if (!last && i) { let lo = x - h, hi = x; for (let k = 0; k < 24; k++) { const m = (lo + hi) / 2; Number.isFinite(g.y(m)) ? hi = m : lo = m; } const ys = g.y(hi); if (Math.abs(ys) <= R && Math.abs(ys - y) < R) run.push([hi, ys]); }
        if (last) { const d = Math.abs(y - last[1]); if (d > h * 4) { let lo = last[0], hi = x, a = last[1], b = y; for (let k = 0; k < 30; k++) { const m = (lo + hi) / 2, z = g.y(m); if (!Number.isFinite(z)) { a = -1e9; b = 1e9; break; } if (Math.abs(z - a) > Math.abs(z - b)) { hi = m; b = z; } else { lo = m; a = z; } } if (Math.abs(b - a) > d * .5) { if (Math.abs(a) <= R && run.length) run.push([lo, a]); end(); last = [x, y]; if (Math.abs(b) <= R) run.push([hi, b]); if (Math.abs(y) <= R) run.push([x, y]); continue; } } }
        const inn = Math.abs(y) <= R, was = last && Math.abs(last[1]) <= R; if (last && inn !== was) { const e = (inn ? last[1] : y) > 0 ? R : -R, t = (e - last[1]) / (y - last[1]), q = [last[0] + (x - last[0]) * t, e]; if (inn) { end(); run.push(q, [x, y]); } else { run.push(q); end(); } } else if (inn) run.push([x, y]);
        last = [x, y]; } end();
    } else {
      const N = 220, h = 2 * R / N, V = []; const c = i => -R + (i + .0137) * h; for (let j = 0; j <= N; j++) { const r = new Float64Array(N + 1); for (let i = 0; i <= N; i++) r[i] = g.z(c(i), c(j)); V.push(r); }
      const at = new Map(), pts = [], seg = []; const cross = (i, j, d) => { const k = i + ',' + j + d; if (at.has(k)) return at.get(k); const a = V[j][i], b = d === 'h' ? V[j][i + 1] : V[j + 1][i]; let r = -1; if (Number.isFinite(a) && Number.isFinite(b) && (a > 0) !== (b > 0)) { let lo = 0, hi = 1, m = 0, z = 0; for (let n = 0; n < 18; n++) { m = (lo + hi) / 2; z = d === 'h' ? g.z(c(i) + m * h, c(j)) : g.z(c(i), c(j) + m * h); (z > 0) === (a > 0) ? lo = m : hi = m; } if (Math.abs(z) <= Math.max(Math.abs(a), Math.abs(b))) { r = pts.length; pts.push(d === 'h' ? [c(i) + m * h, c(j)] : [c(i), c(j) + m * h]); } } at.set(k, r); return r; };
      for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const e = [cross(i, j, 'h'), cross(i + 1, j, 'v'), cross(i, j + 1, 'h'), cross(i, j, 'v')].filter(k => k >= 0); if (e.length === 2) seg.push(e); else if (e.length === 4) { const m = g.z(c(i) + h / 2, c(j) + h / 2) > 0 === V[j][i] > 0; seg.push(...(m ? [[e[0], e[1]], [e[2], e[3]]] : [[e[0], e[3]], [e[1], e[2]]])); } }
      const nb = pts.map(() => []); seg.forEach(([a, b]) => { nb[a].push(b); nb[b].push(a); }); const cut = (a, b) => { nb[a].splice(nb[a].indexOf(b), 1); nb[b].splice(nb[b].indexOf(a), 1); };
      const walk = s => { const l = [s]; while (nb[l[l.length - 1]].length) { const a = l[l.length - 1], b = nb[a][0]; cut(a, b); l.push(b); } if (l.length > 1) out.push(l.map(k => pts[k])); }; nb.forEach((n, i) => { if (n.length === 1) walk(i); }); nb.forEach((n, i) => { while (n.length) walk(i); });
    }
    return out.flatMap(l => { const o = []; for (let i = 0; i < l.length; i += 1500) o.push(slim(l.slice(i, i + 1501), R / 1500)); return o.filter(z => z.length > 1); });
  }
  return { read, lines };
})();
