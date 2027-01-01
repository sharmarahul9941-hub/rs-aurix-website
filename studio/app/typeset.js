/* Typesetting: mixes Hindi/English words with KaTeX maths and draws them on a canvas.
   Text is written as plain words with $...$ around maths. */
const TS = (() => {
  const EM = 100, MATH = 1.12;          // maths drawn a little larger, to match Poppins
  const cache = new Map();
  const mctx = document.createElement('canvas').getContext('2d');
  let host;

  async function ready() {
    host = document.createElement('div');
    host.className = 'ts-host'; host.setAttribute('aria-hidden', 'true');
    document.body.append(host);
    await Promise.all([...document.fonts].filter(f => /KaTeX|Poppins/.test(f.family)).map(f => f.load().catch(() => 0)));
  }

  // Render once with KaTeX off-screen, then read back glyphs, rules and shapes in em units.
  function math(tex) {
    if (cache.has(tex)) return cache.get(tex);
    host.innerHTML = katex.renderToString('\\displaystyle ' + tex, { throwOnError: false, strict: false, trust: false, output: 'html' });
    const bases = host.querySelector('.katex-error') ? null : [...host.querySelectorAll('.katex-html > .base')].map(readBase);
    const r = bases && bases.length ? bases : null;
    host.textContent = '';
    cache.set(tex, r);
    return r;
  }
  function readBase(base) {
    const b = base.getBoundingClientRect(), st = base.querySelector('.strut');
    const va = parseFloat(st.style.verticalAlign) || 0, hgt = parseFloat(st.style.height) || 0;
    const y0 = st.getBoundingClientRect().bottom + va * EM, x0 = b.left, ops = [];
    const X = v => (v - x0) / EM, Y = v => (v - y0) / EM;
    for (const el of base.querySelectorAll('*')) {
      if (el.closest('svg') && el.tagName !== 'svg') continue;
      const cs = getComputedStyle(el);
      if (el.tagName === 'svg') { readSvg(el, base, ops, X, Y); continue; }
      const r = el.getBoundingClientRect();
      const bt = parseFloat(cs.borderTopWidth), bb = parseFloat(cs.borderBottomWidth), bl = parseFloat(cs.borderLeftWidth), br = parseFloat(cs.borderRightWidth);
      const rect = (x, y, w, h) => w > 0 && h > 0 && ops.push({ k: 'r', x: X(x), y: Y(y), w: w / EM, h: h / EM });
      if (bt) rect(r.left, r.top, r.width, bt);
      if (bb) rect(r.left, r.bottom - bb, r.width, bb);
      if (bl) rect(r.left, r.top, bl, r.height);
      if (br) rect(r.right - br, r.top, br, r.height);
      for (const n of el.childNodes) {
        if (n.nodeType !== 3) continue;
        const s = n.data.replace(/[\u200b\u2060]/g, '');
        if (!s.trim()) continue;
        const rg = document.createRange(); rg.selectNodeContents(n);
        const q = rg.getBoundingClientRect(), size = parseFloat(cs.fontSize);
        mctx.font = `${cs.fontStyle} ${cs.fontWeight} ${size}px ${cs.fontFamily}`;
        ops.push({ k: 't', s, st: cs.fontStyle, wt: cs.fontWeight, sz: size / EM, ff: cs.fontFamily, x: X(q.left), y: Y(q.top + Math.round(mctx.measureText('x').fontBoundingBoxAscent)) });
      }
    }
    return { w: b.width / EM, asc: hgt + va, desc: -va, ops };
  }
  function readSvg(svg, base, ops, X, Y) {
    const r = svg.getBoundingClientRect(); let c = [r.left, r.top, r.right, r.bottom];
    for (let p = svg.parentElement; p && p !== base; p = p.parentElement)
      if (/hidden|clip/.test(getComputedStyle(p).overflow)) { const q = p.getBoundingClientRect(); c = [Math.max(c[0], q.left), Math.max(c[1], q.top), Math.min(c[2], q.right), Math.min(c[3], q.bottom)]; }
    const clip = [X(c[0]), Y(c[1]), (c[2] - c[0]) / EM, (c[3] - c[1]) / EM];
    for (const l of svg.querySelectorAll('line')) {
      const v = (a, len) => { const s = l.getAttribute(a) || '0'; return s.endsWith('%') ? parseFloat(s) / 100 * len : parseFloat(s) * EM; };
      ops.push({ k: 'l', x1: X(r.left + v('x1', r.width)), y1: Y(r.top + v('y1', r.height)), x2: X(r.left + v('x2', r.width)), y2: Y(r.top + v('y2', r.height)), w: .046 });
    }
    const vb = (svg.getAttribute('viewBox') || '').split(/[\s,]+/).map(Number);
    if (vb.length < 4) return;
    const par = svg.getAttribute('preserveAspectRatio') || 'xMidYMid meet';
    let sx = r.width / vb[2], sy = r.height / vb[3];
    if (!/none/.test(par)) sx = sy = /slice/.test(par) ? Math.max(sx, sy) : Math.min(sx, sy);
    const al = (t, room) => /Min/.test(t) ? 0 : /Max/.test(t) ? room : room / 2;
    const [ax, ay] = /none/.test(par) ? ['Min', 'Min'] : [par.slice(1, 4), par.slice(5, 8)];
    const tx = r.left + al(ax, r.width - vb[2] * sx) - vb[0] * sx, ty = r.top + al(ay, r.height - vb[3] * sy) - vb[1] * sy;
    for (const p of svg.querySelectorAll('path')) ops.push({ k: 'p', d: new Path2D(p.getAttribute('d')), x: X(tx), y: Y(ty), sx: sx / EM, sy: sy / EM, clip });
  }
  function drawBase(ctx, b, x, y, size, color) {
    ctx.save(); ctx.translate(x, y); ctx.scale(size, size); ctx.fillStyle = ctx.strokeStyle = color; ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left';
    for (const o of b.ops) {
      if (o.k === 't') { ctx.save(); ctx.scale(.01, .01); ctx.font = `${o.st} ${o.wt} ${o.sz * 100}px ${o.ff}`; ctx.fillText(o.s, o.x * 100, o.y * 100); ctx.restore(); }
      else if (o.k === 'r') ctx.fillRect(o.x, o.y, o.w, o.h);
      else if (o.k === 'l') { ctx.lineWidth = o.w; ctx.beginPath(); ctx.moveTo(o.x1, o.y1); ctx.lineTo(o.x2, o.y2); ctx.stroke(); }
      else { ctx.save(); ctx.beginPath(); ctx.rect(...o.clip); ctx.clip(); ctx.translate(o.x, o.y); ctx.scale(o.sx, o.sy); ctx.fill(o.d); ctx.restore(); }
    }
    ctx.restore();
  }

  const fontOf = o => `${o.italic ? 'italic ' : ''}${o.weight || 500} ${o.size}px Poppins, "Noto Sans Devanagari", sans-serif`;

  function tokens(text) {
    const out = []; let sp = false;
    String(text || '').split(/(\$[^$]+\$)/).forEach(part => {
      if (/^\$[^$]+\$$/.test(part)) {
        const tex = part.slice(1, -1).trim(), bs = math(tex);
        if (!bs) out.push({ k: 'w', s: tex, sp, bad: true });
        else bs.forEach((b, i) => out.push({ k: 'm', b, tex, first: !i, sp: i ? false : sp, brk: i > 0 }));
        sp = false;
      } else part.split(/(\s+)/).forEach(w => {
        if (!w) return;
        if (/^\s+$/.test(w)) { if (w.includes('\n')) { out.push({ k: 'br' }); sp = false; } else sp = true; }
        else { out.push({ k: 'w', s: w, sp }); sp = false; }
      });
    });
    return out;
  }

  /* Break text into lines. o: {size, weight, italic, width} */
  function lay(text, o) {
    mctx.font = fontOf(o);
    const space = mctx.measureText(' ').width, ms = o.size * MATH, lines = [];
    let line, cl = [];
    const fresh = () => line = { it: [], w: 0, asc: o.size * .82, desc: o.size * .3 };
    const put = () => {
      if (!cl.length) return;
      let w = cl.reduce((a, t) => a + t.w, 0);
      const lead = cl[0].sp && line.it.length ? space : 0;
      if (line.it.length && line.w + lead + w > o.width) { lines.push(line); fresh(); }
      else line.w += lead;
      const fit = Math.min(1, o.width / w);
      for (const t of cl) {
        const it = { ...t, x: line.w, f: fit, size: o.size };
        line.it.push(it); line.w += t.w * fit;
        if (t.k === 'm') { line.asc = Math.max(line.asc, t.b.asc * ms * fit); line.desc = Math.max(line.desc, t.b.desc * ms * fit); }
      }
      cl = [];
    };
    fresh();
    for (const t of tokens(text)) {
      if (t.k === 'br') { put(); if (line.it.length) { lines.push(line); fresh(); } continue; }
      if (t.sp || t.brk) put();
      mctx.font = fontOf(o);
      cl.push({ ...t, w: t.k === 'm' ? t.b.w * ms : mctx.measureText(t.s).width });
    }
    put(); if (line.it.length) lines.push(line);
    return { lines, w: Math.max(0, ...lines.map(l => l.w)) };
  }
  function drawLine(ctx, line, x, y, o) {
    for (const i of line.it) {
      if (i.k === 'm') drawBase(ctx, i.b, x + i.x, y, o.size * MATH * i.f, i.c || o.color);
      else { ctx.font = fontOf({ ...o, size: o.size * i.f }); ctx.fillStyle = i.bad ? '#e0452f' : o.color; ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left'; ctx.fillText(i.s, x + i.x, y); }
    }
  }

  /* Simple maths as editable text runs (for PowerPoint); null when it needs a picture. */
  const SYM = { pi: 'π', theta: 'θ', alpha: 'α', beta: 'β', gamma: 'γ', delta: 'δ', lambda: 'λ', mu: 'μ', phi: 'φ', omega: 'ω', sigma: 'σ', rho: 'ρ', epsilon: 'ε', Delta: 'Δ', Omega: 'Ω', Sigma: 'Σ', times: ' × ', div: ' ÷ ', pm: ' ± ', mp: ' ∓ ', cdot: '·', le: ' ≤ ', leq: ' ≤ ', ge: ' ≥ ', geq: ' ≥ ', ne: ' ≠ ', neq: ' ≠ ', in: ' ∈ ', notin: ' ∉ ', cup: ' ∪ ', cap: ' ∩ ', subset: ' ⊂ ', infty: '∞', angle: '∠', triangle: '△', perp: ' ⊥ ', parallel: ' ∥ ', to: ' → ', rightarrow: ' → ', Rightarrow: ' ⇒ ', circ: '°', degree: '°', ldots: '…', dots: '…', quad: '  ', qquad: '    ', therefore: '∴ ', because: '∵ ', equiv: ' ≡ ', approx: ' ≈ ', ',': ' ', ';': ' ', ':': ' ', '!': '', ' ': ' ', '{': '{', '}': '}', '%': '%', displaystyle: '', left: '', right: '', lvert: '|', rvert: '|' };
  const FN = /^(sin|cos|tan|cot|sec|csc|log|ln|det|max|min)$/;
  function flat(tex) {
    let i = 0; const s = tex;
    const add = (runs, t, o) => { const p = runs[runs.length - 1], key = JSON.stringify(o); if (p && p.key === key) p.t += t; else runs.push({ t, ...o, key }); };
    function seq(end, pos) {
      const runs = [];
      while (i < s.length) {
        const c = s[i];
        if (c === '}') { if (end) { i++; return runs; } return null; }
        if (c === '{') { i++; const r = seq(true, pos); if (!r) return null; r.forEach(x => add(runs, x.t, { it: x.it, pos: x.pos })); continue; }
        if (c === '^' || c === '_') {
          if (pos) return null;
          i++; const p = c === '^' ? 'sup' : 'sub'; let r;
          while (s[i] === ' ') i++;
          if (s[i] === '{') { i++; r = seq(true, p); }
          else if (s[i] === '\\') { const m = /^\\([a-zA-Z]+|.)/.exec(s.slice(i)); i += m[0].length; r = SYM[m[1]] === undefined ? null : [{ t: SYM[m[1]].trim(), it: false, pos: SYM[m[1]] === '°' ? '' : p }]; }
          else r = [{ t: s[i++] || '', it: /[a-z]/i.test(s[i - 1]), pos: p }];
          if (!r) return null; r.forEach(x => add(runs, x.t, { it: x.it, pos: x.t === '°' ? '' : x.pos })); continue;
        }
        if (c === '\\') {
          const m = /^\\([a-zA-Z]+|.)/.exec(s.slice(i)); if (!m) return null; i += m[0].length;
          if (/^(text|mathrm|textbf)$/.test(m[1]) && s[i] === '{') { const e = s.indexOf('}', i); if (e < 0) return null; add(runs, s.slice(i + 1, e), { it: false, pos: pos || '' }); i = e + 1; continue; }
          if (FN.test(m[1])) { add(runs, m[1] + ' ', { it: false, pos: pos || '' }); continue; }
          if (!(m[1] in SYM)) return null;
          add(runs, SYM[m[1]], { it: false, pos: pos || '' }); continue;
        }
        i++;
        if (c === ' ' || c === '&') continue;
        if (/[=<>]/.test(c)) add(runs, ` ${c} `, { it: false, pos: pos || '' });
        else if (/[+-]/.test(c)) { const bin = runs.length && !pos && !/[(\[{,=<>|]\s*$/.test(runs[runs.length - 1].t); add(runs, bin ? (c === '-' ? ' − ' : ' + ') : c === '-' ? '−' : '+', { it: false, pos: pos || '' }); }
        else add(runs, c, { it: /[a-z]/i.test(c), pos: pos || '' });
      }
      return end ? null : runs;
    }
    return seq(false, '');
  }

  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const html = t => String(t || '').split(/(\$[^$]+\$)/).map(p => /^\$[^$]+\$$/.test(p) ? katex.renderToString('\\displaystyle ' + p.slice(1, -1), { throwOnError: false, strict: false, trust: false, output: 'html' }) : esc(p).replace(/\n/g, '<br>')).join('');
  return { ready, lay, drawLine, drawBase, tokens, flat, html, esc, MATH, fontOf };
})();
