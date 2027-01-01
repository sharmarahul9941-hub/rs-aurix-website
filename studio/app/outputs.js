/* The AURIX formats. Every output is drawn from the same question list.
   Question: {id, en, hi, o:[a,b,c,d] ("English || हिन्दी" when they differ), ans, level, topic, note, steps[], figImg} */
const OUT = (() => {
  const L = 'abcd';
  const isLetter = a => /^[a-d]$/.test(a || '');
  const ansLabel = q => !q.ans ? '' : isLetter(q.ans) ? `(${q.ans})` : q.ans;
  /* Language. Every text can exist in both languages; pick the one asked for, else whatever there is. */
  const langOf = t => { t = String(t || '').replace(/\$[^$]*\$/g, m => ' ' + (m.match(/\\text\{[^}]*\}/g) || []).map(x => x.slice(6, -1)).join(' ') + ' '); return /[\u0900-\u097f]/.test(t) ? 'hi' : /[A-Za-z]{2,}|N\.\s?O\.\s?T/.test(t) ? 'en' : ''; };
  const joined = v => Array.isArray(v) ? v.join('\n') : String(v || '');
  const want = S => S.lang === 'both' ? (S.solLang === 'English' ? 'en' : 'hi') : S.lang;
  function side(q, k, l) { // hint, steps or note in language l: {v, ok}
    const c = [q[k], (q.alt || {})[k]].filter(v => joined(v).trim()); if (!c.length) return { v: k === 'steps' ? [] : '', ok: true };
    const hit = c.find(v => langOf(joined(v)) === l) || c.find(v => !langOf(joined(v))); return { v: hit || c[0], ok: !!hit };
  }
  const REMARK = /misprint|typo\b|as printed|printing (error|mistake)|printed (option|question)|no option (matches|is correct)|none of the options match|intended answer|\bClaude\b|छपाई|मुद्रण|जैसा छपा|विकल्प[^।]*मेल नहीं खा/i;
  const tidyText = t => String(t || '').replace(/\b[A-Z]{2,}_[A-Z_]{4,}\b/g, '').split(/(?<=[.।?!])\s+(?=[^a-z])/).filter(x => !REMARK.test(x)).join(' ').replace(/\((क|ख|ग|घ)\)/g, (_, c) => `(${L['कखगघ'.indexOf(c)]})`);
  const loc = (q, S) => { const l = want(S); return { ...q, steps: side(q, 'steps', l).v.map(tidyText).filter(Boolean), hint: tidyText(side(q, 'hint', l).v), note: tidyText(side(q, 'note', l).v) }; };
  const optParts = t => { const p = String(t || '').split('||').map(s => s.trim()), r = {}; for (const x of p) if (x) r[langOf(x) || (p.length > 1 ? (x === p[0] ? 'en' : 'hi') : 'any')] ??= x; return r; };
  // which parts of a question are not there in language l
  // Some readers copy the options into the question as well. Take them out there, so they show once.
  const plain = t => String(t || '').toLowerCase().replace(/\\(displaystyle|left|right|quad|qquad|,|;|:|!)/g, '').replace(/\\[dt]frac/g, '\\frac').replace(/[^\p{L}\p{M}\p{N}+\-=<>^/\\]/gu, '');
  const alike = (a, b) => { a = plain(a); b = plain(b); if (!a || !b) return 0; if (a === b) return 1; if (Math.min(a.length, b.length) < 4) return 0; const g = t => { const m = new Map(); for (let i = 0; i < t.length - 1; i++) m.set(t.slice(i, i + 2), (m.get(t.slice(i, i + 2)) || 0) + 1); return m; }, x = g(a), y = g(b); let n = 0; x.forEach((v, k) => { n += Math.min(v, y.get(k) || 0); }); return 2 * n / (a.length + b.length - 2); };
  function tailOpts(t) { // the last (A) (B) (C) (D) run of a text: {stem, o}
    t = String(t || ''); const flat = t.replace(/\$[^$]*\$/g, m => '\u0001'.repeat(m.length)); let best = null;
    for (const set of ['ABCD', 'abcd', '1234', 'अबसद']) {
      const re = new RegExp(`(^|[\\s\\u0001:?.;,।])(\\(\\s*([${set}])\\s*\\)|([${set}])[).])(?=[\\s\\u0001\\p{L}\\d\\-(])`, 'gu'), l = [];
      for (const m of flat.matchAll(re)) l.push({ c: set.indexOf(m[3] || m[4]), at: m.index + m[1].length, end: m.index + m[0].length });
      for (let i = l.length - 4; i >= 0; i--) if ([0, 1, 2, 3].every(k => l[i + k].c === k)) { const z = l.slice(i, i + 4); if (i + 4 === l.length && (!best || z[0].at > best.at)) best = { at: z[0].at, stem: t.slice(0, z[0].at).trim(), o: z.map((m, k) => t.slice(m.end, k < 3 ? z[k + 1].at : undefined).trim()) }; break; }
    }
    return best && best.stem && best.o.every(Boolean) ? best : null;
  }
  function tidy(q) { // true when something was changed
    if (q.lk) return false;
    let did = false; const o = [0, 1, 2, 3].map(i => String((q.o || [])[i] || ''));
    if (o.every((t, i) => new RegExp(`^\\(${'ABCD'[i]}\\)\\s*\\S`, 'i').test(t))) { o.forEach((t, i) => { o[i] = t.replace(/^\(.\)\s*/, ''); }); did = true; }
    const cut = { en: tailOpts(q.en), hi: tailOpts(q.hi) }, none = !o.some(Boolean), same = {};
    if (none && q.ans && !/^[a-d]$/i.test(String(q.ans).trim())) return did; // a value answer: the list is part of the question
    for (const l of ['en', 'hi']) {
      if (!cut[l]) continue; if (none) { same[l] = true; continue; }
      const like = cut[l].o.map((t, i) => { const a = optParts(t), b = optParts(o[i]); return Math.max(...[t, ...Object.values(a)].flatMap(x => [o[i], ...Object.values(b)].map(y => alike(x, y)))); });
      same[l] = like.filter(x => x > .75).length >= 3 && Math.min(...like) > .4;
    }
    for (const [l, m] of [['en', 'hi'], ['hi', 'en']]) if (cut[l] && !same[l] && same[m] && o.every(t => { const p = optParts(t); return !p[l]; })) same[l] = true;
    for (let i = 0; i < 4; i++) { // keep a language that only the question carried
      const p = optParts(o[i]), g = {}; for (const l of ['en', 'hi']) if (same[l]) { const z = optParts(cut[l].o[i]); g[l] = z[l] || z.any || ''; }
      const en = p.en || p.any || g.en || '', hi = p.hi || p.any || g.hi || '';
      if (none) o[i] = en && hi && plain(en) !== plain(hi) ? `${en} || ${hi}` : en || hi; else if (en && hi && !p.any && (!p.en || !p.hi)) o[i] = `${en} || ${hi}`;
    }
    for (const l of ['en', 'hi']) if (same[l]) { q[l] = cut[l].stem; did = true; }
    if (did) q.o = o; return did;
  }
  function missing(q, l) { if (q.lk) return []; const o = l === 'hi' ? 'en' : 'hi', m = []; if (!String(q[l] || '').trim() && String(q[o] || '').trim() && langOf(q[o])) m.push('stem'); if ((q.o || []).some(t => { const p = optParts(t); return p[o] && !p[l] && !p.any; })) m.push('options'); for (const k of ['steps', 'hint', 'note']) if (!side(q, k, l).ok) m.push(k); return m; }
  const HI = { 'Ans ›': 'उत्तर ›', 'Q.': 'प्र.', 'Sol.': 'हल', Hint: 'संकेत', 'Ans. ': 'उत्तर ', 'Answer: ': 'उत्तर: ', 'Key formulas': 'मुख्य सूत्र', 'Answer key': 'उत्तर कुंजी', 'Chapter Practice Sheet': 'अध्याय अभ्यास पत्र', Mixed: 'मिश्रित', 'Time: ': 'समय: ', 'Questions: ': 'प्रश्न: ', 'Maximum marks: ': 'अधिकतम अंक: ', 'Marking: ': 'अंकन: ', 'Name: ': 'नाम: ', 'Date: ': 'दिनांक: ' };
  const w = (t, S) => S.lang === 'hi' ? HI[t] || t : t;
  const topicName = (t, S) => S.lang === 'both' ? t : ((S.names || {})[S.lang] || {})[t] || t;
  const formulasFor = (t, S) => { const a = [(S.formulas || {})[t], (S.formulas2 || {})[t]].filter(x => (x || '').trim()), l = want(S); return a.find(x => langOf(x) === l) || a.find(x => !langOf(x)) || a[0] || ''; };
  const optText = (t, lang, both) => { const [e, h] = String(t || '').split('||').map(s => s.trim()); if (!h) return e || ''; if (langOf(e) === 'hi' && langOf(h) !== 'hi') return lang === 'en' ? h : lang === 'hi' ? e : both ? `${h} / ${e}` : h; return lang === 'en' ? e : lang === 'hi' ? h : both ? `${e} / ${h}` : e; };
  const stem = (q, S) => [S.lang !== 'hi' || !q.hi ? { t: q.en, c: 'en' } : 0, S.lang !== 'en' || !q.en ? { t: q.hi, c: 'hi' } : 0].filter(p => p && p.t);

  /* ---------- AURIX Q-Board: 1920 x 1080 ---------- */
  const BW = 1920, BH = 1080, BR = 1862, YEL = '#ffe45c', WHT = '#ffffff', PINK = '#ffb3ab', DGRN = '#0a5c2b', DRED = '#c4151c', BLK = '#111111';
  const BOARDS = { green: ['Green board', 0], black: ['Black board', 0], white: ['White board', 1], cream: ['Cream board', 1] };
  const isLight = (S, A) => S.lec ? LEC.isLight(S, A) : A && A.board ? !!A.light : !!(BOARDS[S.bTheme] || BOARDS.green)[1];
  // writing colours follow the board and the language
  function inks(S, A) {
    return isLight(S, A) ? { en: DRED, hi: BLK, o: DGRN, sol: BLK, note: DRED, ans: DGRN, box: 'rgba(255,255,255,.92)', line: 'rgba(20,40,30,.16)' }
      : { en: YEL, hi: WHT, o: S.lang === 'en' ? WHT : YEL, sol: WHT, note: PINK, ans: YEL, box: 'rgba(10,30,22,.9)', line: 'rgba(255,255,255,.15)' };
  }
  const kindOf = sol => sol ? 's' : 'q';
  const ovOf = (q, sol) => ((q.sl || {})[kindOf(sol)] || {}).ov || {};
  const extraOf = (q, sol) => ((q.sl || {})[kindOf(sol)] || {}).add || [];
  /* what stands before a question: Q.1 (its place in the set), only Q., or nothing */
  let seq = () => []; const numbered = f => { seq = f; };
  const qLabel = (S, n) => S.qNo === 'none' ? '' : w('Q.', S) + (S.qNo === 'q' || !n ? '' : n);
  const mc = document.createElement('canvas').getContext('2d'), wide = (t, size) => { mc.font = TS.fontOf({ size, weight: 700 }); return mc.measureText(t).width; };
  const room = (t, size, least) => t ? Math.max(size * least, wide(t.replace(/\d/g, '8'), size) + size * .42) : 0;
  function boardLayout(q, S, sol, A) {
    if (S.lec) return LEC.layout(q, S, sol, A);
    let r; const st = +S.bSize || 32;
    for (let size = st; size >= 20; size -= 2) { r = tryBoard(q, S, size, sol, A); if (!r.over) break; }
    // a long question takes the full width, and only then still smaller letters
    if (r.over) for (let size = st; size >= 14; size -= 2) { r = tryBoard(q, { ...S, bPos: 'full' }, size, sol, A); if (!r.over) break; }
    if (sol) { // S.upto: how many steps are open so far; the rest keep their place and stay hidden
      const ids = r.blocks.filter(b => /^(st\d+|note)$/.test(b.id)).map(b => b.id); r.total = ids.length;
      if (S.upto != null && S.upto < ids.length) { const no = new Set(ids.slice(S.upto)); r.blocks = r.blocks.filter(b => !no.has(b.id)); r.boxes = r.boxes.filter(b => !no.has(b.id) && b.id !== 'ans'); r.ans = null; }
    }
    return r;
  }
  function tryBoard(q0, S, size, sol, A) {
    const q = loc(q0, S), C = inks(S, A), OV = ovOf(q0, sol), al0 = S.bAlign || 'left';
    const pos = S.bPos || 'right', X0 = sol || pos === 'full' ? 80 : pos === 'left' ? 66 : 975, XR = !sol && pos === 'left' ? 948 : BR;
    const all = seq(), no = all.findIndex(z => z.id === q0.id) + 1, big = no && S.qNo !== 'q' && S.qNo !== 'none' ? String(all.length).replace(/\d/g, '8') : '', tagS = w('Sol.', S) + (big ? (/\.$/.test(w('Sol.', S)) ? '' : ' ') + no : ''), tagQ = qLabel(S, no);
    const gap = +S.bGap, W = XR - X0, lab = sol ? room(tagS.replace(/\d+$/, big), size, 2.3) : room(tagQ.replace(/\d+$/, big), size, 1.75), bottom = BH - 70, blocks = [];
    let y = +S.bTop - gap, pd = 0;
    const next = (asc, z = size) => { const n = Math.max(1, Math.ceil((pd + asc + (pd > z * .6 ? z * .55 : 5)) / gap)); y += n * gap; return n; };
    const make = (id, text, color, x, width, label, lw, italic) => {
      const o = OV[id] || {}, z = size * (o.k || 1), wd = Math.max(80, width * (o.w || 1)), weight = o.b ? 700 : 500, L0 = label ? lw * (o.k || 1) : 0, xx = x + (label ? L0 - lw : 0);
      return { id, text, color: o.c || color, x: xx, width: wd - (label ? L0 - lw : 0), size: z, weight, italic, label, lw: L0, al: o.al || al0, dx: o.dx || 0, dy: o.dy || 0, hide: !!o.hide, lines: [], even: true };
    };
    const lay = b => TS.lay(b.text, { size: b.size, weight: b.weight, width: b.width, italic: b.italic });
    const flow = b => { if (b.hide) { blocks.push(b); return; } lay(b).lines.forEach((ln, i) => { const n = next(ln.asc, b.size); if (i && n > 1) b.even = false; b.lines.push({ ln, y }); pd = ln.desc; }); blocks.push(b); };
    let fig = null;
    if (sol) {
      (q.steps || []).forEach((t, i) => flow(make('st' + i, t, C.sol, X0 + lab, W - lab, i ? '' : tagS, lab)));
      if (q.note) flow(make('note', q.note, C.note, X0 + lab, W - lab, '', 0, true));
    } else {
      stem(q, S).forEach((p, i) => flow(make(p.c, p.t, C[p.c], X0 + lab, W - lab, i ? '' : tagQ, lab)));
      const fo = OV.fig || {};
      if (q.figImg && !fo.hide) {
        const im = q.figImg, k = Math.min((W - lab) * .7 / im.naturalWidth, 270 / im.naturalHeight) * (fo.k || 1), h = im.naturalHeight * k, fw = im.naturalWidth * k, fa = fo.al || al0;
        fig = { x: X0 + lab + (fa === 'center' ? (W - lab - fw) / 2 : fa === 'right' ? W - lab - fw : 0) + (fo.dx || 0), y: y + pd + 14 + (fo.dy || 0), w: fw, h }; y += Math.ceil((pd + 28 + h) / gap) * gap; pd = 0;
      }
      const ops = (q.o || []).map(t => optText(t, S.lang, true)), id = i => 'o' + L[i];
      if (ops.some(Boolean)) {
        const ol = size * 1.85, half = (W - lab) / 2, cell = ops.map((t, i) => make(id(i), t, C.o, X0 + lab + (i % 2) * half + ol, half - ol - 14, `(${L[i]})`, ol)), m = cell.map(b => b.text && !b.hide ? lay(b) : { lines: [] });
        if (m.every(l => l.lines.length <= 1)) for (let r = 0; r < 2; r++) {
          const pair = [r * 2, r * 2 + 1].map(i => [cell[i], m[i] && m[i].lines[0]]).filter(p => p[0] && p[0].text);
          const on = pair.filter(p => p[1]); if (on.length) { next(Math.max(...on.map(p => p[1].asc)), Math.max(...on.map(p => p[0].size))); pd = Math.max(...on.map(p => p[1].desc)); }
          pair.forEach(([b, ln]) => { if (ln) b.lines.push({ ln, y }); blocks.push(b); });
        } else ops.forEach((t, i) => { if (t) flow(make(id(i), t, C.o, X0 + lab + ol, W - lab - ol, `(${L[i]})`, ol)); });
      }
    }
    const endY = y + pd, hasAns = (sol || S.bAns) && q.ans && !(OV.ans || {}).hide;
    let over = endY > bottom - (hasAns && (sol || y > bottom - 80) && pos !== 'left' ? 70 : 0);
    if (S.bVert === 'middle' && !over) { const s = Math.floor((bottom - (hasAns ? 70 : 0) - endY) / 2 / gap) * gap; if (s > 0) { blocks.forEach(b => b.lines.forEach(l => l.y += s)); if (fig) fig.y += s; } }
    extraOf(q0, sol).forEach(t => { const z = size * (t.k || 1), b = { id: t.id, extra: true, text: t.text, color: t.c || C.sol, x: t.x, width: t.w || 700, size: z, weight: t.b ? 700 : 500, al: t.al || 'left', dx: 0, dy: 0, lines: [], even: true, lw: 0 }; let yy = t.y, d = 0; lay(b).lines.forEach((ln, i) => { if (i) yy += Math.max(z * 1.35, d + ln.asc + 5); b.lines.push({ ln, y: yy }); d = ln.desc; }); blocks.push(b); });
    // offsets and alignment, and the box around each piece for the editor
    const boxes = [];
    for (const b of blocks) {
      b.lines.forEach(l => { const free = b.width - l.ln.w; l.x = b.x + b.dx + (b.al === 'center' ? free / 2 : b.al === 'right' ? free : 0); l.y += b.dy; });
      if (!b.lines.length) continue; const f = b.lines[0], e = b.lines[b.lines.length - 1], x0 = Math.min(...b.lines.map(l => l.x)) - (b.label ? b.lw : 0), x1 = Math.max(...b.lines.map(l => l.x + l.ln.w));
      boxes.push({ id: b.id, x: x0, y: f.y - f.ln.asc, w: Math.max(20, x1 - x0), h: e.y + e.ln.desc - f.y + f.ln.asc });
    }
    if (fig) boxes.push({ id: 'fig', x: fig.x - 8, y: fig.y - 8, w: fig.w + 16, h: fig.h + 16 });
    let ans = null;
    if (hasAns) { const o = OV.ans || {}, z = 34 * (o.k || 1), label = w('Ans. ', S) + ansLabel(q), ln = TS.lay(label, { size: z, weight: 700, width: 900 }).lines[0]; if (ln) { const h = Math.max(62 * (o.k || 1), ln.asc + ln.desc + 26), bw = ln.w + 44; ans = { label, ln, size: z, color: o.c || C.ans, box: C.box, x: BW - 58 - bw + (o.dx || 0), y: BH - 56 - h + (o.dy || 0), w: bw, h }; boxes.push({ id: 'ans', x: ans.x, y: ans.y, w: bw, h }); } }
    return { blocks: blocks.filter(b => b.lines.length), fig, size, lab, ans, over, boxes };
  }
  function boardBg(ctx, S, A) {
    const t = S.bTheme || 'green';
    if (A.board) ctx.drawImage(A.board, 0, 0, BW, BH);
    else {
      const [f1, f2, f3, b1, b2, tx] = { green: ['#7a4c25', '#93602f', '#5b3617', '#1f5540', '#173f30', 'rgba(255,255,255,.75)'], black: ['#3a3d40', '#54585c', '#222426', '#202326', '#141618', 'rgba(255,255,255,.75)'], white: ['#b9c0c6', '#dde2e6', '#8f979e', '#ffffff', '#fbfcfd', '#173f30'], cream: ['#8a5a2e', '#a9733f', '#66411f', '#fdf8e8', '#faf2dc', '#5b3617'] }[t] || [];
      ctx.fillStyle = f1; ctx.fillRect(0, 0, BW, BH); ctx.fillStyle = f2; ctx.fillRect(0, 0, BW, 10); ctx.fillStyle = f3; ctx.fillRect(0, BH - 10, BW, 10);
      const g = ctx.createLinearGradient(0, 0, BW, BH); g.addColorStop(0, b1); g.addColorStop(1, b2); ctx.fillStyle = g; ctx.fillRect(28, 28, BW - 56, BH - 56);
      ctx.fillStyle = isLight(S, A) ? 'rgba(0,0,0,.1)' : 'rgba(0,0,0,.28)'; ctx.fillRect(28, 28, BW - 56, 6); ctx.fillRect(28, 28, 6, BH - 56);
      
    }
    if (S.bLines) { ctx.fillStyle = inks(S, A).line; for (let y = +S.bTop + 9; y < BH - 45; y += +S.bGap) ctx.fillRect(50, y, BW - 100, 1.5); }
  }
  function answerBox(ctx, a) {
    ctx.fillStyle = a.box; ctx.fillRect(a.x, a.y, a.w, a.h); ctx.strokeStyle = a.color; ctx.lineWidth = 3; ctx.strokeRect(a.x, a.y, a.w, a.h); TS.drawLine(ctx, a.ln, a.x + 22, a.y + (a.h + a.ln.asc - a.ln.desc) / 2, { size: a.size, weight: 700, color: a.color });
  }
  function paintBlock(ctx, b) {
    if (b.label) { ctx.font = TS.fontOf({ size: b.size, weight: 700 }); ctx.fillStyle = b.color; ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left'; ctx.fillText(b.label, b.lines[0].x - b.lw, b.lines[0].y); }
    b.lines.forEach(({ ln, x, y }) => TS.drawLine(ctx, ln, x, y, { size: b.size, weight: b.weight, color: b.color, italic: b.italic }));
  }
  const paintFig = (ctx, f, im) => { ctx.fillStyle = '#fff'; ctx.fillRect(f.x - 8, f.y - 8, f.w + 16, f.h + 16); ctx.drawImage(im, f.x, f.y, f.w, f.h); };
  function drawBoard(cv, q, S, A, scale = 1, sol = false) {
    cv.width = BW * scale; cv.height = BH * scale; const ctx = cv.getContext('2d'); ctx.scale(scale, scale);
    if (S.lec) LEC.bg(ctx, S, A); else boardBg(ctx, S, A); const r = boardLayout(q, S, sol, A); (r.shapes || []).forEach(s => LEC.paintShape(ctx, s)); (r.pics || []).forEach(p => LEC.paintPic(ctx, p));
    r.blocks.forEach(b => paintBlock(ctx, b)); if (r.fig) paintFig(ctx, r.fig, q.figImg); if (r.ans) answerBox(ctx, r.ans);
    return r;
  }

  const slides = (qs, S) => { const l = allSlides(qs, S); return S.only ? l.filter((_, i) => S.only.has(i + 1)) : l; }; // only: the slide numbers picked for this file
  const allSlides = (qs, S) => qs.filter(q => S.lec || !q.lk).flatMap(q => (S.lec ? S.lSol : S.bSol) && (q.steps || []).length ? [{ q }, { q, sol: true }] : [{ q }]);

  /* ---------- A4 pages (points): Q-Sheet, Practice Book, Chapter Pro, Test Paper, Solution ---------- */
  const PW = 595.28, PH = 841.89, MX = 28, GUT = 20, TOP = 58, BOT = PH - 32, CW = (PW - 2 * MX - GUT) / 2;
  const RED = '#c8161d', INK = '#111111', BLUE = '#1546b8', GRN = '#0b7a3b';
  function pieces(q, n, kind, S, of = n) {
    q = loc(q, S);
    const size = +S.aSize || 9.5, out = [], sol = kind === 'solution', prac = kind === 'practice' || kind === 'pro', test = kind === 'test', pro = kind === 'pro';
    const col = sol ? { en: INK, hi: INK, o: INK } : { en: RED, hi: INK, o: BLUE };
    const num = prac || test ? `${n}.` : qLabel(S, n);
    const ind = prac ? size * (n > 99 ? 4.1 : n > 9 ? 3.5 : 2.9) : test ? size * (n > 99 ? 2.6 : 2.1) : room(num.replace(/\d+$/, String(of)), size, 1.75);
    const text = (t, c, o = {}) => {
      const x0 = o.x ?? ind, l = TS.lay(t, { size, weight: o.weight || 500, italic: o.italic, width: CW - x0 - (o.r || 0) });
      l.lines.forEach((ln, i) => out.push({ h: ln.asc + ln.desc + size * (o.lead ?? .22), draw: (ctx, x, y) => {
        if (!i && o.label) o.label(ctx, x, y + ln.asc);
        TS.drawLine(ctx, ln, x + x0, y + ln.asc, { size, weight: o.weight || 500, italic: o.italic, color: c });
      } }));
    };
    const tag = (s, c, dx = 0) => (ctx, x, y) => { ctx.font = TS.fontOf({ size, weight: 700 }); ctx.fillStyle = c; ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left'; ctx.fillText(s, x + dx, y); };
    const head = (ctx, x, y) => {
      if (!prac) return tag(num, RED)(ctx, x, y);
      const r = size * .62, lv = { E: GRN, M: '#c26a00', H: RED }[q.level];
      if (lv) { ctx.strokeStyle = lv; ctx.lineWidth = .8; ctx.beginPath(); ctx.arc(x + r + .5, y - size * .33, r, 0, 7); ctx.stroke(); ctx.fillStyle = lv; ctx.font = TS.fontOf({ size: size * .74, weight: 700 }); ctx.textAlign = 'center'; ctx.fillText(q.level, x + r + .5, y - size * .07); }
      tag(num, RED, size * 1.5)(ctx, x, y);
    };
    stem(q, S).forEach((p, i) => text(p.t, col[p.c], i ? {} : { label: head }));
    if (q.figImg) { const im = q.figImg, k = Math.min((CW - ind) * .7 / im.naturalWidth, 120 / im.naturalHeight), w = im.naturalWidth * k, h = im.naturalHeight * k; out.push({ h: h + 6, draw: (ctx, x, y) => ctx.drawImage(im, x + ind, y + 2, w, h) }); }
    const ops = (q.o || []).map(t => optText(t, S.lang, true));
    if (ops.some(Boolean)) {
      const ol = size * 1.95, room = CW - ind;
      const fits = n => { const m = ops.map(t => TS.lay(t, { size, weight: 500, width: room / n - ol - 5 })); return m.every(l => l.lines.length <= 1 && l.lines.every(x => x.it.every(i => i.f === 1))) && m; };
      const n = fits(4) ? 4 : fits(2) ? 2 : 0;
      if (n) { const m = fits(n); for (let r = 0; r < 4 / n; r++) {
        const row = m.slice(r * n, r * n + n).map(l => l.lines[0]), asc = Math.max(size * .82, ...row.map(l => l ? l.asc : 0)), desc = Math.max(size * .3, ...row.map(l => l ? l.desc : 0));
        if (row.some(Boolean)) out.push({ h: asc + desc + size * .22, draw: (ctx, x, y) => row.forEach((ln, c) => { if (!ln) return; const X = x + ind + c * room / n; tag(`(${L[r * n + c]})`, col.o)(ctx, X, y + asc); TS.drawLine(ctx, ln, X + ol, y + asc, { size, weight: 500, color: col.o }); }) });
      } } else ops.forEach((t, i) => t && text(t, col.o, { x: ind + ol, label: tag(`(${L[i]})`, col.o, ind) }));
    }
    if ((kind === 'sheet' || pro) && q.ans) text(w('Ans. ', S) + ansLabel(q), GRN, { weight: 700 });
    if (pro) {
      const sx = ind + size * (S.lang === 'hi' ? 3.1 : 2.6);
      if (q.hint) text(q.hint, BLUE, { x: sx, label: tag(w('Hint', S), BLUE, ind) });
      (q.steps || []).forEach((s, i) => text(s, INK, i ? { x: sx } : { x: sx, label: tag(w('Sol.', S), GRN, ind) }));
      if (q.note) text(q.note, RED, { italic: true, x: sx });
    }
    if (sol) {
      out.push({ h: size * .3, draw() {} });
      if ((q.steps || []).length) { q.steps.forEach((s, i) => text(s, INK, i ? { x: size * 2.35 } : { x: size * 2.35, label: tag(w('Sol.', S), GRN) })); }
      if (q.note) text(q.note, RED, { italic: true, x: size * 2.35 });
      if (q.ans) {
        const v = isLetter(q.ans) ? optText((q.o || [])[L.indexOf(q.ans)], S.lang, false) : '';
        const ln = TS.lay(`${w('Answer: ', S)}${ansLabel(q)}${v ? '  ' + v : ''}`, { size, weight: 700, width: CW - ind - 14 }).lines[0];
        if (ln) { const h = ln.asc + ln.desc + 7; out.push({ h: h + 5, draw: (ctx, x, y) => { ctx.fillStyle = '#e4f6ea'; ctx.fillRect(x + ind, y + 2, ln.w + 14, h); ctx.strokeStyle = GRN; ctx.lineWidth = .9; ctx.strokeRect(x + ind, y + 2, ln.w + 14, h); TS.drawLine(ctx, ln, x + ind + 7, y + 5.5 + ln.asc, { size, weight: 700, color: GRN }); } }); }
      }
    }
    return out;
  }
  const bar = (t, size) => ({ h: size * 2.3, keep: true, draw: (ctx, x, y) => { ctx.fillStyle = '#173f30'; ctx.fillRect(x, y + 1, CW, size * 1.75); TS.drawLine(ctx, TS.lay(t, { size, weight: 700, width: CW - 14 }).lines[0] || { it: [] }, x + 7, y + 1 + size * 1.2, { size, weight: 700, color: '#fff' }); } });
  function byTopic(qs) { const g = new Map(); qs.forEach(q => { const t = (q.topic || '').trim(); if (!g.has(t)) g.set(t, []); g.get(t).push(q); }); return g; }

  function formulaBox(t, size, S) {
    const rows = String(t || '').split('\n').map(s => s.trim()).filter(Boolean); if (!rows.length) return [];
    const bg = (ctx, x, y, h) => { ctx.fillStyle = '#fff6cf'; ctx.fillRect(x, y - .3, CW, h + .6); ctx.fillStyle = '#e0b000'; ctx.fillRect(x, y - .3, 2, h + .6); };
    const out = [], line = (s, w, c) => TS.lay(s, { size, weight: w, width: CW - 18 }).lines.forEach(ln => { const h = ln.asc + ln.desc + size * .35; out.push({ h, draw: (ctx, x, y) => { bg(ctx, x, y, h); TS.drawLine(ctx, ln, x + 9, y + ln.asc + size * .15, { size, weight: w, color: c }); } }); });
    line(w('Key formulas', S), 700, RED); rows.forEach(s => line(s, 500, INK)); out.push({ h: size * .8, draw() {} }); return out;
  }
  function a4(all, kind, S) {
    const qs = all.filter(q => !q.lk); // headings and concepts belong to the lecture only
    const size = +S.aSize || 9.5, pages = [], gap = size * .75; let cur, c, y;
    const sub = kind === 'practice' || kind === 'pro' ? [w('Chapter Practice Sheet', S)] : kind === 'test' ? [[S.time && w('Time: ', S) + S.time, w('Questions: ', S) + qs.length, +S.marks && w('Maximum marks: ', S) + qs.length * S.marks, +S.marks && `${w('Marking: ', S)}+${S.marks}${+S.neg ? `, −${S.neg}` : ''}`].filter(Boolean).join('     '), `${w('Name: ', S)}______________________________     ${w('Date: ', S)}______________`] : [];
    const top = () => pages.length === 1 ? TOP + sub.length * 16 + (sub.length ? 4 : 0) : TOP;
    const newPage = () => { cur = []; pages.push(cur); c = 0; y = top(); };
    const nextCol = () => { if (c === 0) { c = 1; y = top(); } else newPage(); };
    const place = u => { if (y + u.h > BOT && y > top()) nextCol(); cur.push({ u, x: MX + c * (CW + GUT), y }); y += u.h; };
    const block = (us, lead = 0) => { const h = us.reduce((a, u) => a + u.h, 0) + lead, room = BOT - y; if (h > room && (h < (BOT - TOP) * .42 || room < 70)) nextCol(); us.forEach(place); y += gap; };
    newPage();
    if (kind === 'practice' || kind === 'pro' || kind === 'test') {
      const g = kind === 'test' ? new Map([['', qs]]) : byTopic(qs); let n = 0; const key = [];
      for (const [t, list] of g) {
        if (t || g.size > 1) { if (BOT - y < 110) nextCol(); place(bar(topicName(t, S) || w('Mixed', S), size)); key.push(bar(topicName(t, S) || w('Mixed', S), size)); }
        if (kind === 'pro') formulaBox(formulasFor(t, S), size, S).forEach(place);
        const cells = [];
        list.forEach(q => { n++; cells.push([`${n}. ${ansLabel(q) || '–'}`, q]); const us = pieces(q, n, kind, S); us.forEach(u => u.q = q); block(us); });
        for (let i = 0; i < cells.length; i += 5) { const of5 = cells.slice(i, i + 5), row = of5.map(s => TS.lay(s[0], { size, weight: 500, width: CW / 5 - 4 }).lines[0]), a = Math.max(...row.map(l => l.asc)), d = Math.max(...row.map(l => l.desc)); const tap = S.link !== false, sp = tap ? 9 : 5; key.push({ h: a + d + sp, key: of5.map(c => c[1]), kw: row.map(l => l.w), draw: (ctx, x, y) => row.forEach((ln, k) => TS.drawLine(ctx, ln, x + k * CW / 5, y + a + (sp - 5) / 2, { size, weight: 500, color: tap ? BLUE : INK })) }); }
      }
      if (S.key !== false && qs.length) { if (kind === 'test') newPage(); else if (BOT - y < 90) nextCol(); const l = TS.lay(w('Answer key', S), { size: size * 1.35, weight: 700, width: CW }).lines[0]; place({ h: size * 2.2, draw: (ctx, x, y) => TS.drawLine(ctx, l, x, y + size * 1.3, { size: size * 1.35, weight: 700, color: RED }) }); key.forEach(place); }
    } else qs.forEach((q, i) => block(pieces(q, i + 1, kind, S, qs.length)));
    pages.forEach((p, i) => Object.assign(p, { title: S.title || 'Question Sheet', no: i + 1, of: pages.length, sub: i ? [] : sub })); pages.cue = kind === 'practice' && S.key !== false; pages.lv = kind !== 'test';
    return pages;
  }
  /* in the PDF a tap on a question opens its answer in the key, and a tap on an answer goes back to its question */
  function linksOf(pages) {
    if (pages.links) return pages.links; const Q = new Map(), K = new Map(), out = pages.map(() => []);
    pages.forEach((p, i) => p.forEach(({ u, x, y }) => { if (u.q) { const l = Q.get(u.q) || Q.set(u.q, []).get(u.q), z = l[l.length - 1]; if (z && z.i === i && z.x === x) { z.h = y + u.h - z.y; z.y2 ??= y; } else l.push({ i, x, y, w: CW, h: u.h }); } if (u.key) u.key.forEach((q, k) => K.set(q, { i, x: x + k * CW / 5, y, w: CW / 5, h: u.h, x0: x })); }));
    K.forEach((k, q) => { const l = Q.get(q); if (!l) return; l.forEach((r, n) => out[r.i].push({ ...r, cue: !n && r.y2, to: { i: k.i, x: k.x0 - 10, y: k.y - 34 } })); out[k.i].push({ ...k, to: { i: l[0].i, x: l[0].x - 10, y: l[0].y - 12 } }); });
    return pages.links = out;
  }
  function drawA4(cv, pages, i, S, A, scale = 1) {
    cv.width = Math.round(PW * scale); cv.height = Math.round(PH * scale); const ctx = cv.getContext('2d');
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, cv.width, cv.height); ctx.scale(scale, scale);
    if (A.logo && S.aLogo !== false) { const k = Math.min(300 / A.logo.naturalWidth, 300 / A.logo.naturalHeight), w = A.logo.naturalWidth * k, h = A.logo.naturalHeight * k; ctx.globalAlpha = .05; ctx.drawImage(A.logo, (PW - w) / 2, (PH - h) / 2, w, h); ctx.globalAlpha = 1; }
    const t = TS.lay(pages[i].title, { size: 14, weight: 700, width: 380 }).lines[0]; if (t) TS.drawLine(ctx, t, MX, 38, { size: 14, weight: 700, color: '#173f30' });
    ctx.font = TS.fontOf({ size: 10, weight: 700 }); ctx.fillStyle = '#173f30'; ctx.textAlign = 'right'; if (S.aName !== false) ctx.fillText('RS AURIX', PW - MX, 38);
    ctx.fillRect(MX, 46, PW - 2 * MX, 1.2);
    pages[i].sub.forEach((s, k) => { ctx.font = TS.fontOf({ size: 10, weight: k ? 500 : 700 }); ctx.fillStyle = k ? '#333' : RED; ctx.textAlign = 'center'; ctx.fillText(s, PW / 2, 62 + k * 16); });
    const T0 = TOP + pages[i].sub.length * 16;
    ctx.fillStyle = '#c9cfcc'; ctx.fillRect(PW / 2 - .25, T0, .5, BOT - T0);
    ctx.font = TS.fontOf({ size: 8, weight: 500 }); ctx.fillStyle = '#555'; ctx.textAlign = 'center'; ctx.fillText(`${pages[i].no} / ${pages[i].of}`, PW / 2, PH - 14);
    pages[i].forEach(p => p.u.draw(ctx, p.x, p.y));
    if (S.link !== false && pages.cue) { const z = (+S.aSize || 9.5); ctx.font = TS.fontOf({ size: z * .68, weight: 700 }); ctx.fillStyle = BLUE; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic'; linksOf(pages)[i].forEach(l => { if (l.cue) ctx.fillText(w('Ans ›', S), l.x + z * .15, l.cue + z * .85); }); }
  }

  /* ---------- Tap sheet: a PDF in the size of a phone screen. A tap on a question opens its answer with a red laser ring round it, and a tap
     on the answer opens the question with the ring round its number. PDF apps on phones cannot draw anything after a tap, so every ringed
     view is a page of its own; all of them share the pictures of the plain pages, which keeps the file small ---------- */
  async function tapSheet(pages, S, A, tick, pick) { // pick: the page numbers that were chosen, or nothing for all
    const GREEN = '#173f30', size = +S.aSize || 9.5, M = 9, W = Math.round(CW + 2 * M), H0 = 500, FT = 32, SC = 3.4, hi = S.lang === 'hi', T = (en, h) => hi ? h : en;
    const all = pages.flatMap((p, i) => { const k0 = p.findIndex(z => z.u.key); return (!pick || pick.has(i + 1) ? p : k0 < 0 ? [] : p.slice(k0)).map(z => z.u); }), have = new Set(all.map(u => u.q).filter(Boolean)), keyed = new Set(all.flatMap(u => u.key || []));
    // units -> blocks that stay together -> phone pages
    const blocks = []; let head = []; for (const u of all) { const l = blocks[blocks.length - 1]; if (u.q && l && l.q === u.q && !head.length) { l.us.push(u); continue; } if (!u.q && !u.key) { head.push(u); continue; } blocks.push({ q: u.q, key: !!u.key, us: [...head, u] }); head = []; } if (head.length && blocks.length) blocks[blocks.length - 1].us.push(...head);
    const wrap = (c, t, w, font) => { c.font = font; const o = []; let l = ''; for (const x of t.split(' ')) { if (l && c.measureText(l + ' ' + x).width > w) { o.push(l); l = x; } else l += (l ? ' ' : '') + x; } o.push(l); return o; }, F = (z, b) => TS.fontOf({ size: z, weight: b ? 700 : 500 });
    const cv = document.createElement('canvas'), c0 = cv.getContext('2d'), top = []; const line = (t, z, b, col) => wrap(c0, t, W - 2 * M, F(z, b)).forEach(x => top.push([x, z, b, col])); line(pages[0].title, 14, true, GREEN); if (S.aName !== false) line('RS AURIX', 9, true, RED); pages[0].sub.filter(x => !/_{5}/.test(x)).forEach(x => line(x, 8.5, false, INK)); if (!hi) line('Tap a question to see its answer. Tap the answer to come back.', 8.5, false, BLUE); if (S.lang !== 'en') line('प्रश्न पर टैप करें, उत्तर दिखेगा। उत्तर पर टैप करें, वापस प्रश्न पर आएँगे।', 8.5, false, BLUE);
    const topH = top.reduce((a, l) => a + l[1] * 1.5, 0) + 10, P = [{ y: M + topH + 6, l: [] }]; let inKey = false;
    for (const b of blocks) { const h = b.us.reduce((a, u) => a + u.h, 0); let p = P[P.length - 1]; if (p.l.length && (p.y + h > H0 - FT || (b.key && !inKey))) P.push(p = { y: M, l: [] }); if (b.key) inKey = true; for (const u of b.us) { p.l.push({ u, y: p.y }); p.y += u.h; } }
    P.forEach(p => { p.h = Math.max(H0, Math.ceil(p.y + FT + 4)); });
    // where each question and each answer stands
    const Q = new Map(), K = new Map(); P.forEach((p, i) => { p.q = []; p.k = []; for (const { u, y } of p.l) { if (u.q) { const z = p.q[p.q.length - 1]; if (z && z.q === u.q) { z.h = y + u.h - z.y; z.y2 ??= y; } else p.q.push({ q: u.q, y, h: u.h, i }); } if (u.key) u.key.forEach((q, k) => { const r = { q, i, x: M + k * CW / 5 - 2, y, w: CW / 5, h: u.h, cx: M + k * CW / 5 + u.kw[k] / 2, cy: y + u.h * .42, r: Math.max(16, u.kw[k] / 2 + 5) }; K.set(q, r); if (have.has(q)) p.k.push(r); }); } p.q.forEach(r => { if (!Q.has(r.q)) Q.set(r.q, { ...r, cx: M + size * (pages.lv ? 1.9 : 1.1), cy: r.y + size * .85 }); }); });
    const list = [...Q.keys()].filter(q => K.has(q)), no = new Map(list.map((q, n) => [q, n])), B = P.length, total = B + list.length * 2, qPage = q => B + no.get(q) * 2, aPage = q => qPage(q) + 1;
    /* the file */
    const parts = [], off = []; let len = 0; const enc = new TextEncoder(), f = v => Math.round(v * 100) / 100, put = d => { const b = typeof d === 'string' ? enc.encode(d) : d; parts.push(b); len += b.length; }, obj = (id, ...d) => { off[id] = len; put(`${id} 0 obj\n`); d.forEach(put); put('\nendobj\n'); };
    const PG = n => 7 + n * 2, IM = i => 7 + total * 2 + i; let N = 7 + total * 2 + B + 1; const back = IM(B);
    put('%PDF-1.4\n'); put(new Uint8Array([37, 226, 227, 207, 211, 10])); obj(1, `<</Type/Catalog/Pages 2 0 R/PageLayout/SinglePage>>`); obj(2, `<</Type/Pages/Count ${total}/Kids[${Array.from({ length: total }, (_, n) => `${PG(n)} 0 R`).join(' ')}]>>`); [.16, .3, .07].forEach((a, k) => obj(3 + k, `<</Type/ExtGState/CA ${a}/ca ${a}>>`)); obj(6, '<</Producer(AURIX)>>');
    const picture = async (id, w, h) => { const im = await jpg(cv, .86); obj(id, `<</Type/XObject/Subtype/Image/Width ${w}/Height ${h}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${im.length}>>stream\n`, im, '\nendstream'); };
    for (let i = 0; i < B; i++) {
      const p = P[i], c = cv.getContext('2d'); cv.width = Math.round(W * SC); cv.height = Math.round(p.h * SC); c.scale(SC, SC); c.fillStyle = '#fff'; c.fillRect(0, 0, W, p.h); c.textBaseline = 'alphabetic';
      if (!i) { let y = M; for (const [t, z, b, col] of top) { c.font = F(z, b); c.fillStyle = col; y += z * 1.5; c.fillText(t, M, y - z * .4); } c.fillStyle = GREEN; c.fillRect(M, y + 5, W - 2 * M, 1); }
      p.l.forEach(({ u, y }) => u.draw(c, M, y)); c.font = F(size * .68, true); c.fillStyle = BLUE; p.q.forEach(r => { if (r.y2 && no.has(r.q)) c.fillText(w('Ans ›', S), M + size * .15, r.y2 + size * .85); });
      const y = p.h - 11; c.fillStyle = '#dfe6e3'; c.fillRect(0, p.h - FT + 2, W, .8); c.font = F(9.5, true); c.fillStyle = BLUE; if (i) c.fillText(T('‹ Previous', '‹ पिछला'), M, y); if (i < B - 1) { c.textAlign = 'right'; c.fillText(T('Next ›', 'अगला ›'), W - M, y); } c.textAlign = 'center'; c.fillStyle = '#66756e'; c.font = F(8.5); c.fillText(`${i + 1} / ${B}`, W / 2, y); c.textAlign = 'left';
      await picture(IM(i), cv.width, cv.height); tick && tick(i + 1, B); await new Promise(r => setTimeout(r));
    }
    { const c = cv.getContext('2d'); cv.width = Math.round(W * SC); cv.height = Math.round(FT * SC); c.scale(SC, SC); c.fillStyle = '#fff'; c.fillRect(0, 0, W, FT); c.fillStyle = RED; c.beginPath(); c.roundRect(M, 4, W - 2 * M, FT - 8, 7); c.fill(); c.fillStyle = '#fff'; c.font = F(10.5, true); c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.fillText(T('‹ Back to the question', '‹ प्रश्न पर वापस'), W / 2, FT / 2 + 3.8); await picture(back, cv.width, cv.height); }
    const circle = (x, y, r) => { const k = r * .5523; return `${f(x + r)} ${f(y)} m ${f(x + r)} ${f(y + k)} ${f(x + k)} ${f(y + r)} ${f(x)} ${f(y + r)} c ${f(x - k)} ${f(y + r)} ${f(x - r)} ${f(y + k)} ${f(x - r)} ${f(y)} c ${f(x - r)} ${f(y - k)} ${f(x - k)} ${f(y - r)} ${f(x)} ${f(y - r)} c ${f(x + k)} ${f(y - r)} ${f(x + r)} ${f(y - k)} ${f(x + r)} ${f(y)} c h`; };
    const page = (n, i, at, r, q) => { // n: its number in the file, i: the plain page it shows, at: where the ring goes, q: set on an answer page
      const p = P[i], h = p.h, links = [], to = (x, y, w, hh, d, t) => links.push(`<</Type/Annot/Subtype/Link/Rect[${f(x)} ${f(h - y - hh)} ${f(x + w)} ${f(h - y)}]/Border[0 0 0]/Dest[${PG(d)} 0 R/XYZ 0 ${f(t.p.h - Math.max(0, t.cy - 360))} null]>>`), toA = z => ({ ...K.get(z), p: P[K.get(z).i] }), toQ = z => ({ ...Q.get(z), p: P[Q.get(z).i] });
      p.q.forEach(z => { if (no.has(z.q)) to(M - 4, z.y, CW + 8, z.h, aPage(z.q), toA(z.q)); }); p.k.forEach(z => { if (no.has(z.q)) to(z.x, z.y, z.w, z.h, qPage(z.q), toQ(z.q)); });
      if (q) to(0, h - FT, W, FT, qPage(q), toQ(q)); else { if (i) to(0, h - FT, W * .4, FT, i - 1, { cy: 0, p: P[i - 1] }); if (i < B - 1) to(W * .6, h - FT, W * .4, FT, i + 1, { cy: 0, p: P[i + 1] }); }
      let s = `q ${W} 0 0 ${h} 0 0 cm /I Do Q`; if (q) s += ` q ${W} 0 0 ${FT} 0 0 cm /B Do Q`; if (at) { const c = circle(at.cx, h - at.cy, r); s += ` q 1 .14 .09 RG 1 .14 .09 rg /G2 gs ${c} f /G0 gs 9 w ${c} S /G1 gs 5.5 w ${c} S Q q 1 .14 .09 RG 2 w ${c} S Q`; }
      const an = links.map(d => [N++, d]); obj(PG(n), `<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${W} ${h}]/Resources<</XObject<</I ${IM(i)} 0 R/B ${back} 0 R>>/ExtGState<</G0 3 0 R/G1 4 0 R/G2 5 0 R>>>>/Contents ${PG(n) + 1} 0 R${an.length ? `/Annots[${an.map(z => z[0] + ' 0 R').join(' ')}]` : ''}>>`); obj(PG(n) + 1, `<</Length ${s.length}>>stream\n${s}\nendstream`); an.forEach(z => obj(z[0], z[1])); };
    for (let i = 0; i < B; i++) page(i, i); for (const q of list) { const a = Q.get(q), b = K.get(q); page(qPage(q), a.i, a, 17); page(aPage(q), b.i, b, b.r, q); }
    const x = len; put(`xref\n0 ${N}\n0000000000 65535 f \n` + off.slice(1).map(o => String(o).padStart(10, '0') + ' 00000 n \n').join('') + `trailer<</Size ${N}/Root 1 0 R/Info 6 0 R>>\nstartxref\n${x}\n%%EOF`); return new Blob(parts, { type: 'application/pdf' });
  }

  /* ---------- PDF: one picture per page ---------- */
  const jpg = (cv, q) => new Promise((ok, no) => cv.toBlob(b => b ? b.arrayBuffer().then(a => ok(new Uint8Array(a))) : no(new Error('page too large')), 'image/jpeg', q));
  async function pdf(n, w, h, draw, tick, links = []) { // links: for each page, boxes that jump to a place on another page
    const parts = [], off = []; let len = 0; const enc = new TextEncoder();
    const put = d => { const b = typeof d === 'string' ? enc.encode(d) : d; parts.push(b); len += b.length; };
    const obj = (id, ...d) => { off[id] = len; put(`${id} 0 obj\n`); d.forEach(put); put('\nendobj\n'); };
    put('%PDF-1.4\n'); put(new Uint8Array([37, 226, 227, 207, 211, 10]));
    obj(1, '<</Type/Catalog/Pages 2 0 R>>');
    obj(2, `<</Type/Pages/Count ${n}/Kids[${Array.from({ length: n }, (_, i) => `${3 + i * 3} 0 R`).join(' ')}]>>`);
    const cv = document.createElement('canvas'), late = []; let N = 3 + n * 3; const f1 = v => Math.round(v * 10) / 10;
    for (let i = 0; i < n; i++) {
      const an = (links[i] || []).map(l => { late.push([N, `<</Type/Annot/Subtype/Link/Rect[${f1(l.x)} ${f1(h - l.y - l.h)} ${f1(l.x + l.w)} ${f1(h - l.y)}]/Border[0 0 0]/Dest[${3 + l.to.i * 3} 0 R/XYZ ${f1(Math.max(0, l.to.x))} ${f1(h - Math.max(0, l.to.y))} null]>>`]); return `${N++} 0 R`; });
      draw(cv, i); const im = await jpg(cv, .93), a = 3 + i * 3, s = `q ${w} 0 0 ${h} 0 0 cm /I Do Q`;
      obj(a, `<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${w} ${h}]/Resources<</XObject<</I ${a + 2} 0 R>>>>/Contents ${a + 1} 0 R${an.length ? `/Annots[${an.join(' ')}]` : ''}>>`);
      obj(a + 1, `<</Length ${s.length}>>stream\n${s}\nendstream`);
      obj(a + 2, `<</Type/XObject/Subtype/Image/Width ${cv.width}/Height ${cv.height}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${im.length}>>stream\n`, im, '\nendstream');
      tick && tick(i + 1, n); await new Promise(r => setTimeout(r));
    }
    late.forEach(([id, d]) => obj(id, d)); const x = len;
    put(`xref\n0 ${N}\n0000000000 65535 f \n` + off.slice(1).map(o => String(o).padStart(10, '0') + ' 00000 n \n').join('') + `trailer<</Size ${N}/Root 1 0 R>>\nstartxref\n${x}\n%%EOF`);
    return new Blob(parts, { type: 'application/pdf' });
  }
  const boardPdf = (qs, S, A, tick) => { const s = slides(qs, S); return pdf(s.length, 960, 540, (cv, i) => drawBoard(cv, s[i].q, S, A, 1, s[i].sol), tick); };
  const a4Pdf = (pg, S, A, tick) => pdf(pg.length, PW, PH, (cv, i) => drawA4(cv, pg, i, S, A, 220 / 72), tick, S.link !== false ? linksOf(pg) : []);

  /* ---------- AURIX Smart Board file (.ax): the board as page background, question and answer as movable pictures ---------- */
  function trim(cv, box) { // cut a transparent canvas down to what is drawn on it
    const x = cv.getContext('2d'), [bx, by, bw, bh] = box || [0, 0, cv.width, cv.height], d = x.getImageData(bx, by, bw, bh).data; let l = bw, t = bh, r = -1, b = -1;
    for (let y = 0; y < bh; y++) for (let i = 0; i < bw; i++) if (d[(y * bw + i) * 4 + 3] > 8) { if (i < l) l = i; if (i > r) r = i; if (y < t) t = y; if (y > b) b = y; }
    if (r < 0) return null; const c = document.createElement('canvas'), p = 6; l = Math.max(0, l - p); t = Math.max(0, t - p); r = Math.min(bw - 1, r + p); b = Math.min(bh - 1, b + p); c.width = r - l + 1; c.height = b - t + 1; c.getContext('2d').drawImage(cv, bx + l, by + t, c.width, c.height, 0, 0, c.width, c.height);
    const k = 1600 / BW, n = v => Math.round(v * k * 10) / 10; return { t: 'img', src: c.toDataURL('image/png'), x: n(bx + l), y: n(by + t), w: n(c.width), h: n(c.height) };
  }
  async function ax(qs, S, A, tick) {
    const cv = document.createElement('canvas'), bg = document.createElement('canvas'); bg.width = 1600; bg.height = 900; const x = bg.getContext('2d', { willReadFrequently: true }); x.scale(1600 / BW, 900 / BH); if (S.lec) LEC.bg(x, S, A); else boardBg(x, S, A);
    const src = bg.toDataURL('image/jpeg', .9), px = x.getImageData(0, 0, 1600, 900).data; let lum = 0, n = 0; for (let i = 0; i < px.length; i += 1604) { lum += px[i] * .3 + px[i + 1] * .59 + px[i + 2] * .11; n++; }
    let h = 0; for (let i = 0; i < src.length; i += 7) h = (h * 31 + src.charCodeAt(i)) | 0; const id = 'studio' + (h >>> 0).toString(36), sl = slides(qs, S), pages = [];
    for (let i = 0; i < sl.length; i++) {
      const { q, sol } = sl[i], r = boardLayout(q, S, sol, A), items = [], add = f => { cv.width = BW; cv.height = BH; const c = cv.getContext('2d', { willReadFrequently: true }); f(c); const t = trim(cv); if (t) items.push(t); };
      const stems = r.blocks.filter(b => !/^o[a-d]$/.test(b.id) && !b.extra), rest = r.blocks.filter(b => /^o[a-d]$/.test(b.id)); // question, options, figure, answer and added text move separately
      const sh = r.shapes || [], back = sh.filter(s => s.k !== 'opt'), sq = sh.filter(s => s.k === 'opt');
      if (stems.length || back.length) add(c => { back.forEach(s => LEC.paintShape(c, s)); stems.forEach(b => paintBlock(c, b)); }); if (rest.length) add(c => { sq.forEach(s => LEC.paintShape(c, s)); rest.forEach(b => paintBlock(c, b)); }); (r.pics || []).forEach(p => add(c => LEC.paintPic(c, p))); r.blocks.filter(b => b.extra).forEach(b => add(c => paintBlock(c, b)));
      if (r.fig) add(c => paintFig(c, r.fig, q.figImg)); if (r.ans) add(c => answerBox(c, r.ans));
      pages.push({ bg: 'img:' + id, items }); tick && tick(i + 1, sl.length); await new Promise(z => setTimeout(z));
    }
    return new Blob([JSON.stringify({ format: 'aurix-ax', v: 1, app: 'AURIX Studio', created: new Date().toISOString(), pages, cur: 0, custom: null, bgimgs: [{ id, src, dark: lum / n < 130 }], papers: [], pdfs: {} })], { type: 'application/octet-stream' });
  }
  const omrPdf = o => pdf(1, PW, PH, cv => OMR.draw(cv, o, 220 / 72));

  /* ---------- Editable PowerPoint ---------- */
  async function pptx(qs, S, A, tick) {
    const P = new PptxGenJS(); P.defineLayout({ name: 'W', width: 13.3333, height: 7.5 }); P.layout = 'W'; P.title = S.title || (S.lec ? 'Lecture' : 'Q-Board'); P.author = P.company = S.aName !== false && !S.lec ? 'RS AURIX' : ''; P.subject = '';
    const IN = v => v / 144, cv = document.createElement('canvas');
    cv.width = BW; cv.height = BH; if (S.lec) LEC.bg(cv.getContext('2d'), S, A, true); else boardBg(cv.getContext('2d'), S, A);
    const at = (z, c) => ({ image: { data: c.toDataURL('image/png'), x: IN(z.x), y: IN(z.y), w: IN(z.w), h: IN(z.h) } });
    P.defineSlideMaster({ title: 'BOARD', background: S.lec && !A.lbg ? { color: LEC.BGS[S.lBg in LEC.BGS ? S.lBg : 'black'][0].slice(1) } : { data: cv.toDataURL('image/jpeg', .92) }, ...(S.lec ? { objects: [...(S.lMark !== false ? [at(LEC.WM, LEC.mark(S, A))] : []), ...(S.lLogo !== false ? [at(LEC.LG, LEC.logo(S, A))] : [])] } : {}) });
    const hex = c => c.replace('#', ''), pt = px => Math.round(px * 5) / 10;
    const runs = (items, o) => { // words and simple maths -> text runs
      const out = []; const push = (t, x = {}) => { const p = out[out.length - 1], k = JSON.stringify(x); if (p && p.k === k) p.text += t; else out.push({ text: t, k, x }); };
      for (const t of items) {
        if (t.sp && out.length) push(' ');
        if (t.k === 'w') push(t.s);
        else if (t.first) TS.flat(t.tex).forEach(r => push(r.t, { italic: r.it || undefined, superscript: r.pos === 'sup' || undefined, subscript: r.pos === 'sub' || undefined, fontFace: 'Cambria Math', ...(t.c ? { color: hex(t.c) } : {}) }));
      }
      return out.map(r => ({ text: r.text, options: { fontFace: 'Poppins', fontSize: pt(o.size), color: hex(o.color), italic: o.italic || undefined, bold: o.bold || undefined, ...r.x } }));
    };
    const pic = (b, size, color) => { // one complicated formula -> transparent picture
      const k = 4, pad = size * .12, c = document.createElement('canvas'); c.width = Math.ceil((b.w * size + 2 * pad) * k); c.height = Math.ceil(((b.asc + b.desc) * size + 2 * pad) * k);
      const x = c.getContext('2d'); x.scale(k, k); TS.drawBase(x, b, pad, pad + b.asc * size, size, color); return { data: c.toDataURL('image/png'), pad };
    };
    const shift = (o, d) => o.k === 'l' ? { ...o, x1: o.x1 + d, x2: o.x2 + d } : { ...o, x: o.x + d, ...(o.clip ? { clip: [o.clip[0] + d, ...o.clip.slice(1)] } : {}) };
    const isFlat = t => t.k === 'w' || !!TS.flat(t.tex), sl = slides(qs, S), eqs = [];
    for (let n = 0; n < sl.length; n++) {
      const { q, sol } = sl[n], s = P.addSlide({ masterName: 'BOARD' }), r = boardLayout(q, S, sol, A); let gap = +S.bGap;
      const mid = f => '#' + [1, 3, 5].map(i => Math.round((parseInt(f[0].slice(i, i + 2), 16) + parseInt(f[1].slice(i, i + 2), 16)) / 2).toString(16).padStart(2, '0')).join('');
      for (const z of r.shapes || []) { // frames, the red heading band and the option squares stay real shapes that can be recoloured
        if (z.k === 'ln') { s.addShape('line', { x: IN(z.x), y: IN(z.y), w: IN(z.x2 - z.x), h: IN(z.y2 - z.y), line: { color: hex(z.stroke), width: pt(z.lw) } }); continue; }
        const o = { x: IN(z.x), y: IN(z.y), w: IN(z.w), h: IN(z.h), rectRadius: IN(Math.min(z.r, z.h / 2)), ...(z.fill ? { fill: { color: hex(mid(z.fill)) } } : {}), ...(z.lw ? { line: { color: hex(z.stroke || z.fill[2]), width: pt(z.lw) } } : {}) };
        if (z.t) s.addText(z.t, { shape: 'roundRect', ...o, align: 'center', valign: 'middle', margin: 0, bold: true, fontFace: 'Poppins', color: 'FFFFFF', fontSize: pt(z.h * .46) }); else s.addShape('roundRect', o);
      }
      for (const p of r.pics || []) { const c = document.createElement('canvas'); c.width = p.w * 2; c.height = p.h * 2; const x = c.getContext('2d'); x.scale(2, 2); p.draw(x); s.addImage({ data: c.toDataURL('image/png'), x: IN(p.x), y: IN(p.y), w: IN(p.w), h: IN(p.h) }); }
      const box = (rs, x, y, w, h, o = {}) => s.addText(rs, { x: IN(x), y: IN(y - gap * .8), w: IN(w), h: IN(h), margin: 0, valign: 'top', align: 'left', lineSpacing: pt(gap), fit: 'none', ...o });
      for (const b of r.blocks) {
        if (b.gap) gap = b.gap; const o = { size: b.size, color: b.color, italic: b.italic, bold: b.weight === 700 }, F = b.lines[0];
        if (b.label) box([{ text: b.label, options: { fontFace: 'Poppins', bold: true, fontSize: pt(b.size), color: hex(b.color) } }], F.x - b.lw, F.y, b.lw, gap, { wrap: false });
        const all = b.lines.flatMap(l => l.ln.it), tk = TS.tokens(b.text); if (b.mc) LEC.tint(tk, b.mc);
        if (b.even && !b.extra && all.every(isFlat) && !tk.some(t => t.k === 'br')) { const lf = b.al === 'left'; box(runs(tk, o), b.x + b.dx, F.y, b.width + (lf ? 12 : 0), b.lines.length * gap, { wrap: b.lines.length > 1, align: b.al }); continue; }
        for (const { ln, x: X, y } of b.lines) {
          let seg = [];
          const flush = () => { if (!seg.length) return; const x = seg[0].x, e = seg[seg.length - 1]; box(runs(seg, o), X + x, y, (e.x + e.w * e.f - x) * 1.08 + 12, gap, { wrap: false }); seg = []; };
          // a formula split over two lines keeps its pictures, since only its first part carries the text
          const split = new Set(ln.it.filter(i => i.k === 'm' && !i.first && !ln.it.some(j => j.first && j.tex === i.tex)).map(i => i.tex));
          b.lines.forEach(o2 => o2 !== b.lines.find(z => z.ln === ln) && o2.ln.it.forEach(i => i.k === 'm' && !i.first && ln.it.some(j => j.first && j.tex === i.tex) && split.add(i.tex)));
          for (let k = 0; k < ln.it.length; k++) {
            const i = ln.it[k];
            // a whole formula on one line -> a real PowerPoint equation, with its picture as the fallback for other apps
            if (S.eq !== 'pic' && i.k === 'm' && i.first && !split.has(i.tex) && !isFlat(i)) {
              let e = k + 1; while (e < ln.it.length && ln.it[e].k === 'm' && !ln.it[e].first && ln.it[e].tex === i.tex) e++;
              const m = OMML.from(i.tex, pt(b.size * TS.MATH * i.f), hex(i.c || b.color));
              if (m) {
                flush(); const g = ln.it.slice(k, e), last = g[g.length - 1], z = b.size * TS.MATH * i.f, w = last.x + last.b.w * z - i.x;
                const all = { w: w / z, asc: Math.max(...g.map(t => t.b.asc)), desc: Math.max(...g.map(t => t.b.desc)), ops: [] };
                all.ops = g.flatMap(t => t.b.ops.map(op => shift(op, (t.x - i.x) / z)));
                const p = pic(all, z, i.c || b.color); eqs.push(m);
                s.addImage({ data: p.data, x: IN(X + i.x - p.pad), y: IN(y - all.asc * z - p.pad), w: IN(w + 2 * p.pad), h: IN((all.asc + all.desc) * z + 2 * p.pad), altText: 'AXEQ' + (eqs.length - 1) });
                k = e - 1; continue;
              }
            }
            if (isFlat(i) && !(i.k === 'm' && split.has(i.tex))) { seg.push(i); continue; }
            flush(); const z = b.size * TS.MATH * i.f, p = pic(i.b, z, i.c || b.color);
            s.addImage({ data: p.data, x: IN(X + i.x - p.pad), y: IN(y - i.b.asc * z - p.pad), w: IN(i.b.w * z + 2 * p.pad), h: IN((i.b.asc + i.b.desc) * z + 2 * p.pad), altText: i.tex });
          }
          flush();
        }
      }
      if (r.fig) { const c = document.createElement('canvas'); c.width = q.figImg.naturalWidth; c.height = q.figImg.naturalHeight; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(q.figImg, 0, 0); s.addImage({ data: c.toDataURL('image/png'), x: IN(r.fig.x), y: IN(r.fig.y), w: IN(r.fig.w), h: IN(r.fig.h) }); }
      if (r.ans) { const a = r.ans, tk = TS.tokens(a.label); s.addText(tk.every(isFlat) ? runs(tk, { size: a.size, color: a.color, bold: true }) : a.label, { x: IN(a.x), y: IN(a.y), w: IN(a.w), h: IN(a.h), margin: 0, align: 'center', valign: 'middle', fontFace: 'Poppins', bold: true, fontSize: pt(a.size), color: hex(a.color), line: { color: hex(a.color), width: 1.5 }, fill: { color: isLight(S, A) ? 'FFFFFF' : '0A1E16' } }); }
      const notes = sol || q.lk ? '' : [...(loc(q, S).steps || []), loc(q, S).note].filter(Boolean).join('\n'); if (notes) s.addNotes(notes.replace(/\$/g, ''));
      tick && tick(n + 1, sl.length); await new Promise(r => setTimeout(r));
    }
    const blob = await P.write({ outputType: 'blob' });
    return OMML.inject(blob, eqs);
  }
  return { slides, BOARDS, isLight, inks, drawBoard, boardLayout, a4, drawA4, boardPdf, a4Pdf, pages: pdf, ax, omrPdf, pptx, loc, byTopic, tapSheet, ansLabel, isLetter, optText, langOf, optParts, tidy, numbered, missing, side, topicName, formulasFor };
})();
