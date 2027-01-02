// Batches, scheduled tests, notices, notes, demo and one-phone checks. Used by both apps.
const DAY = 864e5, GRACE = 180000; // answers are accepted for three minutes after the test ends
const clockT = t => new Date(t).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', hour12: true }).toUpperCase();
const tstEnd = t => t.t + t.d * 60000, tstOpen = t => Date.now() >= t.t && Date.now() < tstEnd(t);
const myTests = () => S.content.tst.filter(mine).sort((a, b) => a.t - b.t);
const scoreOf = (a, key, p, g) => { let r = 0, w = 0; key.forEach((k, i) => { if (a[i] === undefined || a[i] === '') return; isOk(k, a[i]) ? r++ : w++; }); return { r, w, s: r * p - w * g }; };
const ansText = (o, n) => Array.from({ length: n }, (_, i) => o[i] ?? '').join(','), money = n => '₹' + Math.round(n || 0).toLocaleString('en-IN');
const tstCard = t => { const s = S.tsub[t.id], open = tstOpen(t); return `<section class="${open && !s?.f ? 'gold' : 'card'}"><div><span style="font-weight:600;${open ? '' : 'color:var(--yt)'}">${open ? 'Test is open till ' + clockT(tstEnd(t)) : 'Test, ' + when(t.t)}</span><b style="font-size:22px;line-height:27px;font-weight:700;display:block;overflow-wrap:anywhere">${esc(t.n)}</b><span>${t.c} questions, ${t.d} minutes, +${t.p}${t.g ? ', −' + t.g : ''}</span>${t.sc ? `<span style="display:block">${esc(t.sc)}</span>` : ''}</div>${s?.f ? `<p>Submitted${s.sent ? '' : '. Waiting for internet to send it'}. Your result opens at ${clockT(tstEnd(t) + GRACE)}.</p>` : open ? `<button class="btn dk" data-a="tstart" data-v="${t.id}">${s ? 'Continue test' : 'Start test'}</button>` : '<p class="mut">The paper opens by itself at this time.</p>'}</section>`; };
const tstTop = () => myTests().filter(t => Date.now() < tstEnd(t)).map(tstCard).join('');
const tstPast = () => { const L = myTests().filter(t => Date.now() >= tstEnd(t)).reverse().slice(0, 20); return L.length ? `<section><h2>Sir's tests</h2>${L.map(t => li(t.n, when(t.t) + (S.tsub[t.id] ? '' : ', not attempted'), 'tsee', t.id)).join('')}</section>` : ''; };
const tstSlide = () => { const t = myTests().find(t => Date.now() < tstEnd(t) && t.t < Date.now() + 3 * DAY && !S.tsub[t.id]?.f); return t ? `<section class="slide hero" style="border-radius:24px;padding:20px;display:flex;flex-direction:column"><div style="font-size:14px;font-weight:600;color:var(--yt)">${tstOpen(t) ? 'Test is open now' : 'Test, ' + when(t.t)}</div><div><div style="font-size:26px;line-height:30px;font-weight:700;overflow-wrap:anywhere">${esc(t.n)}</div><div style="color:var(--s);margin-top:4px">${t.c} questions, ${t.d} minutes</div></div><button class="btn sm" style="align-self:flex-start" data-a="tab" data-v="tests">Open</button></section>` : ''; };
const myNotices = () => S.content.ntc.filter(mine).sort((a, b) => b.at - a.at);
const ntcCard = n => `<section class="card"><div><b style="font-weight:600;font-size:18px;overflow-wrap:anywhere;display:block">${esc(n.title)}</b><span class="mut">${when(n.at)}</span></div>${n.b ? `<p style="white-space:pre-line;overflow-wrap:anywhere">${esc(n.b)}</p>` : ''}</section>`;
const ntcHome = () => { const n = myNotices()[0]; return n && n.at > Date.now() - 7 * DAY ? `<button class="card" data-a="go" data-v="notices" style="border-left:4px solid var(--yt)"><span class="row sb"><b style="font-weight:600;overflow-wrap:anywhere;min-width:0">${esc(n.title)}</b>${n.at > S.ntcSeen ? '<span style="color:var(--yt);font-weight:600;font-size:14px;flex:none">New</span>' : ''}</span>${n.b ? `<span class="mut" style="display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden">${esc(n.b)}</span>` : ''}</button>` : ''; };
const demoLeft = () => S.demoEnd ? Math.ceil((S.demoEnd - Date.now()) / DAY) : 0;
const demoHome = () => !TEACHER && S.demoEnd ? `<section class="card"><b style="font-weight:600">Free demo, ${demoLeft() <= 1 ? 'last day' : demoLeft() + ' days left'}</b><span class="mut">Talk to Rahul Sir to continue after the demo.</span></section>` : '';
const palette = () => { if (!quiz.tid) return ''; const me = quiz.qs[quiz.i].sb, R = quiz.rv || {}, nr = Object.keys(R).length; return `<div style="display:flex;flex-wrap:wrap;gap:8px">${quiz.qs.map((q, i) => q.sb !== me ? '' : `<button data-a="jump" data-v="${i}" aria-label="Question ${i + 1}${quiz.ans[i] !== undefined ? ', answered' : ''}${R[i] ? ', marked for review' : ''}" style="width:44px;height:44px;border-radius:12px;font-weight:600;text-align:center;border:2px solid ${i === quiz.i ? 'var(--yt)' : 'var(--b)'};background:${quiz.ans[i] !== undefined ? 'var(--dn)' : 'none'}${R[i] ? ';box-shadow:inset 0 -5px 0 var(--or)' : ''}">${i + 1}</button>`).join('')}</div><p class="mut">Filled: answered.${nr ? ' Orange line: marked for review.' : ''}</p>${quiz.i < quiz.qs.length - 1 ? '<button class="btn gh" data-a="submit">Submit test</button>' : ''}`; };
const contact = () => S.content.phone ? `<button class="btn" data-a="contact">Message on WhatsApp</button>` : '';
Object.assign(P, {
  notices() { const L = myNotices(); if (!TEACHER && L[0] && L[0].at > S.ntcSeen) { S.ntcSeen = L[0].at; save(); } return top_('Notices') + (L.map(ntcCard).join('') || zero('Notices from Sir appear here.', TEACHER || S.role === 'parent' ? '' : 'Check for new notices', 'refresh')); },
  demoover() { return `<div style="flex:1"></div><h1 style="text-align:center">Your free demo is over</h1><p style="text-align:center">Talk to Rahul Sir to take admission. The app opens again when he approves you.</p>${contact()}<button class="btn ol" data-a="refresh">Check again</button><button class="link" data-a="logout">Log out</button><button class="link" data-a="go" data-v="delme">Delete my account</button><div style="flex:1"></div>`; },
  elsewhere() { return `<div style="flex:1"></div><h1 style="text-align:center">Your account is open on another device</h1><p style="text-align:center">One account works on one device at a time. If you use it here, it closes on the other one. You can switch any time.</p><button class="btn" data-a="usehere">Use on this device</button><button class="link" data-a="logout">Log out</button><div style="flex:1"></div>`; },
  myfees() { const f = S.fee; if (!f) return top_('My fees') + `${f === null ? '<p>Loading</p>' : zero('No fees are recorded for you yet.') + contact() + payBox(0)}`; const E = feeRows(f), paid = E.reduce((t, x) => t + x.a, 0); return top_('My fees') + `<section class="card"><div class="two"><div><b style="font-size:24px;font-weight:700;display:block">${money(paid)}</b><span class="mut">paid</span></div><div><b style="font-size:24px;font-weight:700;display:block">${money(Math.max(0, (f.total || 0) - paid))}</b><span class="mut">left of ${money(f.total)}</span></div></div>${f.next && f.total > paid ? `<p>Next payment: ${dayT(f.next)}</p>` : ''}</section>${payBox(Math.max(0, (f.total || 0) - paid))}${E.length ? `<section><h2>Payments</h2>${E.map(x => `<div class="li"><span class="g"><b>${money(x.a)}</b><span class="mut">${dayT(x.at)}${x.m ? ', ' + esc(x.m) : ''}</span></span></div>`).join('')}</section>` : ''}`; },
  tres({ id }) { const t = S.content.tst.find(x => x.id === id), R = Tst.res; if (!t) return top_('Result') + '<p>This test was removed.</p>'; if (!R || R.id !== id) return top_(t.n) + '<p>Opening the result</p>';
    if (R.wait) return top_(t.n) + `<p style="font-size:16px">${esc(R.wait)}</p><button class="btn ol" data-a="tsee" data-v="${id}">Try again</button>`;
    const me = R.rank ? R.rank.findIndex(x => x.u === S.uid) : -1, rk = me >= 0 ? rankAt(R.rank, me) : 0;
    return top_(t.n) + (R.mine ? `<section class="gold"><div style="font-size:48px;line-height:50px;font-weight:700">${R.mine.s}/${t.c * t.p}</div><div>${R.mine.r} correct, ${R.mine.w} wrong, ${t.c - R.mine.r - R.mine.w} skipped</div>${rk ? `<div style="font-size:20px;font-weight:700">Rank ${rk} of ${R.rank.length}</div>` : ''}</section>${subMarks(R.qs, R.ans, t)}${timeCard(R.qs, R.ans, R.tm, R.cls)}` : '<p style="font-size:16px">You did not take this test. Practise it with the solutions below.</p>')
      + (R.rank ? `<section><h2>Rank list</h2>${R.rank.slice(0, 10).map((x, i) => rankRow(x, rankAt(R.rank, i), t)).join('')}${me >= 10 ? rankRow(R.rank[me], rk, t) : ''}</section>` : '<p class="mut">The rank list appears here after Sir publishes it.</p>')
      + `<section style="display:flex;flex-direction:column;gap:14px"><h2>Solutions</h2>${R.qs.map((q, i) => tcard(q, R.ans[i] === undefined || R.ans[i] === '' ? undefined : q.num ? R.ans[i] : +R.ans[i], i + 1, R.tm?.[i])).join('')}</section>`; }
});
const rankAt = (L, i) => L.findIndex(x => x.s === L[i].s) + 1; // equal marks share a rank
const rankRow = (x, r, t) => `<div class="li"><b style="width:36px;color:var(--yt)">${r}</b><span class="g"><b>${esc(x.n)}${x.u === S.uid ? ' (you)' : ''}</b></span><b>${x.s}/${t.c * t.p}</b></div>`;
const tcard = (q, a, n, tm) => `<div class="card"><span class="mut">Question ${n}${q.sb ? ', ' + esc(q.sb) : ''}${tm ? '. Your time: ' + secT(tm) : ''}</span><div style="font-size:17px;white-space:pre-line">${tx(q.q)}</div>${qim(q)}<div>${a !== undefined ? `<div class="${isOk(q, a) ? '' : 'err'}">Your answer: ${q.num ? esc(a) : tx(q.o[a])}</div>` : ''}<div style="color:var(--yt);font-weight:600">Answer: ${ansT(q)}</div></div>${q.s ? `<div style="color:var(--s);white-space:pre-line">${tx(q.s)}</div>` : ''}</div>`;
const dayT = t => t ? new Date(t).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '';
const feeRows = f => Object.entries(f?.e || {}).map(([k, x]) => ({ k, ...x })).sort((a, b) => b.at - a.at);
const Tst = {
  res: null, busy: false,
  async paper(id) { const p = await Cloud.get('tp/' + id); if (!p?.q) throw new Error('This paper was not found'); return JSON.parse(p.q); },
  async full(id) { const [q, k] = await Promise.all([this.paper(id), Cloud.get('tk/' + id)]); return q.map((x, i) => ({ ...x, ...JSON.parse(k.k)[i] })); },
  async send(id) { // the copy on the server is the one that counts, so every change goes there
    const s = S.tsub[id]; if (!s || s.sent || this.busy) return; this.busy = true; const a = ansText(s.ans, s.n), f = !!s.f;
    const put = x => Cloud.at('ta/' + id + '/' + S.uid, 'PUT', { n: S.name, a, f, at: Date.now(), ...x }), tm = s.tm && timeText(s.tm, s.n);
    try { try { await put(tm ? { t: tm } : {}); } catch (e) { if (!e.denied || !tm) throw e; await put({}); } // the answers count even where the rules do not know the time yet
      if (a === ansText(s.ans, s.n) && f === !!s.f) { s.sent = 1; save(); if (f && cur().p === 'tests') draw(); } }
    catch (e) { if (e.denied) { s.sent = 1; s.late = 1; save(); } } finally { this.busy = false; }
  },
  soon(id) { clearTimeout(this.t); this.t = setTimeout(() => this.send(id), 1500); },
  async settle() { // after a test ends, put the marks into the results and Sir's report
    for (const t of myTests()) { const s = S.tsub[t.id]; if (!s) continue; if (!s.sent) await this.send(t.id); if (s.done || Date.now() < tstEnd(t) + GRACE + 5000) continue;
      const [k, a] = await Promise.all([Cloud.get('tk/' + t.id), Cloud.get('ta/' + t.id + '/' + S.uid)]).catch(() => []); if (!k) continue; const qs = s.q; s.done = 1; delete s.q; delete s.tm; delete s.rv;
      if (a) { const key = JSON.parse(k.k), an = a.a.split(','), r = scoreOf(an, key, t.p, t.g); qs?.forEach((q, i) => key[i] && learned({ ...q, ...key[i] }, an[i])); S.attempts.push({ name: t.n, s: r.s, m: t.c * t.p, t: t.t }); S.attempts = S.attempts.slice(-60); act('q/T' + t.id, { n: t.n.slice(0, 80), s: r.s, m: t.c * t.p, at: t.t }); } save(); }
    const L = Object.keys(S.tsub); if (L.length > 40) L.filter(id => !S.content.tst.some(t => t.id === id)).forEach(id => delete S.tsub[id]);
  }
};
Object.assign(A, {
  async tstart(id, b) { const t = S.content.tst.find(x => x.id === id); if (!t || TEACHER) return toast(TEACHER ? 'This is only the student view' : 'This test was removed'); if (!tstOpen(t)) return draw(); let s = S.tsub[id]; if (s?.f) return; b.disabled = true;
    try { if (!s?.q) { const q = await Tst.paper(id); s = S.tsub[id] = { ...s, ans: s?.ans || {}, n: q.length, q, sent: s?.sent ?? 0 }; save(); } }
    catch (e) { b.disabled = false; return toast(e.denied ? 'The paper is not open yet. Check the time on your device.' : e.message); }
    quiz = { name: t.n, tid: id, qs: s.q, i: 0, ans: s.ans, end: tstEnd(t) }; endTimer(); timer = setInterval(tick, 500); go('quiz'); Tst.send(id); },
  jump(v) { quiz.i = +v; draw(true); },
  async tsee(id) { const t = S.content.tst.find(x => x.id === id); Tst.res = null; if (cur().p !== 'tres') go('tres', { id }); else draw(); const show = r => { Tst.res = { id, ...r }; if (cur().p === 'tres' && cur().id === id) draw(true); };
    if (Date.now() < tstEnd(t) + GRACE) return show({ wait: 'The result opens at ' + clockT(tstEnd(t) + GRACE) + '.' });
    try { await Tst.settle(); const [qs, a, r] = await Promise.all([Tst.full(id), TEACHER ? null : Cloud.get('ta/' + id + '/' + S.uid), Cloud.get('tr/' + id)]), ans = a ? a.a.split(',') : []; show({ qs, ans, mine: a && scoreOf(ans, qs, t.p, t.g), rank: r?.d ? JSON.parse(r.d) : null, tm: timeOf(a?.t), cls: r?.k ? JSON.parse(r.k) : null }); }
    catch (e) { show({ wait: e.net ? 'No internet connection.' : 'The result is not ready yet. Try again after a minute.' }); } },
  contact() { native({ do: 'open', url: 'https://wa.me/' + S.content.phone + '?text=' + encodeURIComponent('Hello Sir, I am ' + S.name + ', ' + S.cls + '. I want to continue on RS AURIX.') }); },
  usehere(v, b) { b.disabled = true; S.claim = 1; Cloud.slow = 0; Cloud.device().then(() => { S.other = false; save(); tab('home'); Cloud.pull(); }, e => { b.disabled = false; toast(e.message); }); },
  async fees() { S.fee = null; go('myfees'); try { S.fee = await Cloud.get('fee/' + S.uid) || undefined; } catch (e) { toast(e.message); } if (cur().p === 'myfees') draw(); }
});
{ const ans = A.ans; A.ans = v => { ans(v); if (quiz.tid) { const s = S.tsub[quiz.tid]; s.ans = quiz.ans; s.sent = 0; save(); Tst.soon(quiz.tid); } }; }
{ const end = finish; finish = () => { if (!quiz.tid) return end(); endTimer(); const id = quiz.tid, s = S.tsub[id]; s.f = 1; s.sent = 0; quiz = null; study(); stack = [{ p: 'home' }, { p: 'tests' }]; draw(true); toast('Test submitted'); clearTimeout(Tst.t); Tst.send(id); }; }
// A test begun on another phone or on the website goes on from the answers that were already sent. They are never replaced by an empty sheet.
Tst.take = async t => { const x = await Cloud.get('ta/' + t.id + '/' + S.uid); if (!x) return null; const ans = {}; String(x.a || '').split(',').forEach((v, i) => { if (v !== '') ans[i] = v; }); return S.tsub[t.id] = { ...S.tsub[t.id], ans, n: t.c, sent: 1, ...(x.f ? { f: 1 } : {}) }; };
{ const s = A.tstart, fit = y => y.q?.forEach((q, i) => { if (!q.num && y.ans[i] !== undefined) y.ans[i] = +y.ans[i]; }); A.tstart = async (id, b) => { const t = S.content.tst.find(x => x.id === id), m = S.tsub[id];
    if (!TEACHER && t && tstOpen(t) && !m?.f && (!m || m.sent)) { b.disabled = true; try { const y = await Tst.take(t); if (y) { fit(y); save(); if (y.f) { draw(); return toast('You have already submitted this test'); } } } catch (e) { b.disabled = false; return toast(e.net ? 'No internet connection' : 'The test could not open. Try again.'); } }
    await s(id, b); const y = S.tsub[id]; if (quiz?.tid === id && y) { fit(y); quiz.ans = y.ans; draw(); } }; }
let DEV = ''; try { DEV = localStorage.rsdev = localStorage.rsdev || uid() + uid(); } catch (e) {}
Object.assign(Cloud, {
  slow: 0,
  async device() { const d = await this.get('dev/' + S.uid); if (d?.id === DEV) { S.claim = 0; if (S.other) { S.other = false; save(); draw(true); } return; }
    if (!d || S.claim) { await this.at('dev/' + S.uid, 'PUT', { id: DEV, n: (d?.n || 0) + 1, at: Date.now() }); S.claim = 0; save(); return; }
    if (!S.other) { S.other = true; save(); quiz = null; endTimer(); draw(true); } },
  // batch, demo and phone: looked at when the app opens and then every few minutes
  async mineInfo(tell) { if (!tell && Date.now() - this.slow < 60000) return; const [m, set] = await Promise.all([this.get('m/' + S.uid), this.get('set')]); this.slow = Date.now(); S.upi = set?.upi || null;
    const b = m?.b || '', dm = set?.demo, end = dm && !m?.ok && S.at >= dm.at ? S.at + dm.d * DAY : 0, over = !!end && end < Date.now();
    if (b !== S.bat || end !== S.demoEnd || over !== S.demoOver) { const page = over !== S.demoOver; S.bat = b; S.demoEnd = end; S.demoOver = over; save(); if (page || ['home', 'live', 'tests'].includes(cur().p)) draw(page); }
    if (set?.one !== false) await this.device(); else if (S.other) { S.other = false; save(); draw(true); } }
});
