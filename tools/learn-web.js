/* The website copy of the RS AURIX student app (rsaurix.live/learn): what the browser does instead of Android, and the pages that only the website has.
   web0 runs before the app, web1 after all its files. */
//--web0
const APPLE = /iPhone|iPad|Macintosh/.test(navigator.userAgent), SITE = 'https://rsaurix.live';
// on a wide screen the menu stays at the side on every page except a running test
const WIDE = matchMedia('(min-width:1000px) and (min-height:520px)');
const webNative = o => {
  switch (o.do) {
    case 'open': { const u = o.url; if (u.replace(/\/$/, '') === SITE) { location.href = '../'; return 'ok'; } window.open(u, '_blank', 'noopener'); return 'ok'; }
    case 'copy': navigator.clipboard?.writeText(o.text).catch(() => 0); return 'ok';
    case 'night': return matchMedia('(prefers-color-scheme: dark)').matches ? 'yes' : 'no';
    case 'bars': { const m = document.querySelector('meta[name=theme-color]'); if (m) m.content = o.light ? '#F7F3E9' : '#0A1022'; return 'ok'; }
    case 'calendar': { // iPhone, iPad and Mac open a calendar file; others get Google Calendar
      const z = t => new Date(t).toISOString().replace(/[-:]|\.\d{3}/g, '');
      if (!APPLE) { window.open('https://calendar.google.com/calendar/render?action=TEMPLATE&text=' + encodeURIComponent(o.title) + '&dates=' + z(o.start) + '/' + z(o.end) + '&details=' + encodeURIComponent(o.text), '_blank', 'noopener'); return 'ok'; }
      const q = s => String(s).replace(/([\\,;])/g, '\\$1').replace(/\n/g, '\\n'), f = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//RS AURIX//EN', 'BEGIN:VEVENT', 'UID:' + o.start + '@rsaurix.live', 'DTSTAMP:' + z(Date.now()), 'DTSTART:' + z(o.start), 'DTEND:' + z(o.end), 'SUMMARY:' + q(o.title), 'DESCRIPTION:' + q(o.text), 'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + q(o.title), 'TRIGGER:-PT15M', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
      const a = document.createElement('a'), u = URL.createObjectURL(new Blob([f], { type: 'text/calendar' })); a.href = u; a.download = 'RS AURIX class.ics'; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000); return 'ok'; }
  }
  return '';
};
//--web1
// ---- notes and DPP files open inside the page. A Google Drive file has a reading view, other links open in a new tab
const docOf = u => { const m = String(u).match(/^https:\/\/drive\.google\.com\/(?:file\/d\/|open\?(?:.*&)?id=|uc\?(?:.*&)?id=)([\w-]{20,})/); if (m) return 'https://drive.google.com/file/d/' + m[1] + '/preview'; const d = String(u).match(/^https:\/\/docs\.google\.com\/(document|presentation|spreadsheets)\/d\/([\w-]{20,})/); return d ? 'https://docs.google.com/' + d[1] + '/d/' + d[2] + '/preview' : ''; };
P.doc = ({ url, title }) => top_(title || 'Notes') + `<div class="doc"><iframe src="${esc(docOf(url))}" title="${esc(title || 'Notes')}" allow="fullscreen" allowfullscreen></iframe></div><button class="btn ol" data-a="openout" data-v="${esc(url)}">Open in a new tab</button>`;
A.openout = v => { if (good(v)) native({ do: 'open', url: v }); };
{ const o = A.open; A.open = (v, b) => { if (!docOf(v)) return o(v); const t = b?.closest('.card')?.querySelector('b')?.textContent || b?.querySelector('b')?.textContent || cur().p === 'lecture' && lectures().find(l => l.id === cur().id)?.title || ''; go('doc', { url: v, title: t }); }; }
// ---- my batch: everything of the batch on one page
let bv = 'Lectures';
const batchName = () => S.bat ? batName(S.bat) : '';
const batchHome = () => { const L = lectures().length, N = S.content.nts.filter(mine).length, c = (n, a, b) => n + ' ' + (n === 1 ? a : b); return `<button class="card batch" data-a="tab" data-v="batch"><span class="g"><span class="mut">My batch</span><b>${esc(batchName() || S.cls)}</b><span style="color:var(--s)">${[c(L, 'lecture', 'lectures'), c(N, 'note or DPP', 'notes and DPPs'), c(myTests().length, 'test', 'tests')].join(', ')}</span></span>${I(IC.next, 22)}</button>`; };
P.batch = () => {
  const L = lectures(), by = new Map(), v = bv; L.forEach(l => by.has(l.ch) ? by.get(l.ch).push(l) : by.set(l.ch, [l]));
  const own = [...L].reverse().flatMap(l => [['notes', 'Notes'], ['dpp', 'DPP']].filter(k => l[k[0]]).map(k => noteRow({ url: l[k[0]], title: l.title, k: k[1], ch: l.ch }))), N = S.content.nts.filter(mine).sort((a, b) => b.at - a.at).map(noteRow), up = upcoming()[0], seen = L.filter(l => S.watched[l.id]).length;
  const T = myTests(), now = T.filter(t => Date.now() < tstEnd(t));
  return `<h1>${esc(batchName() || S.cls)}</h1>` + (S.bat ? '' : `<p class="mut" style="margin-top:-12px;font-size:16px">Rahul Sir has not put you in a batch yet. Till then you see what is open for ${esc(S.cls)}.</p>`)
    + (up ? `<section class="gold"><div><div style="font-size:14px;font-weight:600">${isLive(up) ? 'Live now' : 'Next live class, ' + when(up.t)}</div><div style="font-size:24px;line-height:29px;font-weight:700;overflow-wrap:anywhere">${esc(up.title)}</div><div>${esc(up.ch)}, ${esc(up.by || 'Rahul Sir')}</div></div><button class="btn dk sm" style="align-self:flex-start" data-a="join" data-v="${up.id}">Join class</button></section>` : '')
    + seg('bv', ['Lectures', 'Notes', 'Tests'], v)
    + (v === 'Lectures' ? L.length ? `<div><div class="row sb"><span>Lectures opened</span><b>${seen} of ${L.length}</b></div><div class="bar" style="margin-top:6px"><i style="width:${seen / L.length * 100}%"></i></div></div>` + [...by].map(([ch, X]) => `<section><h2>${esc(ch)}</h2>${X.map((l, i) => `<button class="li" data-a="lec" data-v="${l.id}"><span class="tile" style="width:44px;height:44px;border-radius:22px">${i + 1}</span><span class="g"><b>${esc(l.title)}</b><span class="mut">${esc(l.by || 'Rahul Sir')}</span></span><span class="mut">${S.watched[l.id] ? 'Watched' : ''}</span></button>`).join('')}</section>`).join('') : zero('No lectures yet. New lectures appear here by themselves.', 'Practice a chapter', 'tab', 'courses')
      : v === 'Notes' ? N.length || own.length ? `<section>${N.join('')}${own.join('')}</section>` : zero('No notes or DPP yet. They appear here when Sir adds them.')
      : T.length ? now.map(tstCard).join('') + tstPast() : zero('No test is scheduled yet.', 'Take a chapter test', 'tab', 'tests'));
};
IC.batch = 'M3 9l9-5 9 5-9 5zM7 12v5c3 2.500 7 2.500 10 0v-5M21 9v6';
{ const s = A.seg; A.seg = (v, b) => { if (b.dataset.n !== 'bv') return s(v, b); bv = v; draw(); }; }
{ const T = TABS; TABS = () => S.role === 'student' ? [['home', 'Home', 'home'], ['batch', 'My batch', 'batch'], ['live', 'Live', 'cam'], ['courses', 'Chapters', 'book'], ['tests', 'Tests', 'test'], ['profile', 'Profile', 'user']] : T(); }
{ const h = P.home; P.home = c => { const s = h(c), i = s.indexOf('<div class="grid">'); return i < 0 ? s : s.slice(0, i) + batchHome() + s.slice(i); }; }
{ const g = A.tab; A.tab = v => { g(v); if (v === 'batch' && !Hw.mine && S.role === 'student') Hw.load().then(() => { if (cur().p === 'batch') draw(); }); }; }
// ---- the same student also uses the Android app: marks, opened lectures and test papers are taken from the server, so nothing starts from zero here
const Back = { uid: '', busy: false,
  async all() { if (S.role !== 'student' || !S.uid || this.uid === S.uid || this.busy) return; this.busy = true; const who = S.uid;
    try { const a = await Cloud.get('act/' + who) || {}; if (S.uid !== who) return; let n = 0; const day = t => { if (t) S.days[dkey(new Date(t))] = 1; };
      for (const [id, x] of Object.entries(a.w || {})) { if (!S.watched[id]) { S.watched[id] = +x.at || 1; n++; } day(+x.at); }
      for (const [k, x] of Object.entries(a.q || {})) { day(+x.at); if (!S.attempts.some(y => y.s === x.s && y.m === x.m && Math.abs(y.t - x.at) < 8000)) { S.attempts.push({ name: String(x.n || 'Test'), s: +x.s || 0, m: +x.m || 1, t: +x.at || 0 }); n++; } if (k[0] === 'C' && !S.cq[k.slice(1)]) S.cq[k.slice(1)] = { s: Math.round((x.s + x.m / 4) / 5), m: x.m / 4 }; }
      for (const x of Object.values(a.h || {})) { const c = S.cs[x.n]; if (!c || c.r + c.w < x.r + x.w) { S.cs[x.n] = { r: +x.r || 0, w: +x.w || 0 }; n++; } }
      for (const x of Object.values(a.j || {})) day(+x.at);
      S.attempts.sort((p, q) => p.t - q.t); S.attempts = S.attempts.slice(-60); S.acted = 1;
      for (const t of myTests().filter(t => t.t <= Date.now() && t.t > Date.now() - 30 * DAY && !S.tsub[t.id])) { if (await this.test(t, a.q?.['T' + t.id])) n++; if (S.uid !== who) return; }
      this.uid = who; save(); if (n && ['home', 'batch', 'tests', 'profile', 'chapter'].includes(cur().p) && !/INPUT|TEXTAREA/.test(document.activeElement?.tagName)) draw();
    } catch (e) {} finally { this.busy = false; } },
  async test(t, done) { const x = await Cloud.get('ta/' + t.id + '/' + S.uid); if (!x) return false; const ans = {}; String(x.a || '').split(',').forEach((v, i) => { if (v !== '') ans[i] = v; }); S.tsub[t.id] = { ...S.tsub[t.id], ans, n: t.c, sent: 1, ...(x.f ? { f: 1 } : {}), ...(done ? { done: 1 } : {}) }; return true; } };
{ const p = Cloud.pull; Cloud.pull = async function (tell) { await p.call(this, tell); if (!S.other && !S.stop) Back.all(); }; }
{ const l = Cloud.leave; Cloud.leave = function () { Back.uid = ''; bv = 'Lectures'; l.call(this); }; }
// A test begun in the app goes on from the answers that were already sent, they are never replaced by an empty sheet
{ const s = A.tstart; A.tstart = async (id, b) => { const t = S.content.tst.find(x => x.id === id), m = S.tsub[id]; if (t && tstOpen(t) && !m?.f && (!m || m.sent)) { b.disabled = true;
    try { if (await Back.test(t)) { const y = S.tsub[id]; if (!y.f && y.q) y.q.forEach((q, i) => { if (y.ans[i] !== undefined && !q.num) y.ans[i] = +y.ans[i]; }); save(); if (y.f) { draw(); return toast('You have already submitted this test'); } } } catch (e) { b.disabled = false; return toast(e.net ? 'No internet connection' : 'The test could not open. Try again.'); } }
    await s(id, b); const y = S.tsub[id]; if (quiz?.tid === id && y) { quiz.qs.forEach((q, i) => { if (!q.num && y.ans[i] !== undefined) y.ans[i] = +y.ans[i]; }); quiz.ans = y.ans; draw(); } }; }
WIDE.addEventListener('change', () => draw());
// ---- keyboard, the Back button of the browser, leaving in the middle of a test
document.addEventListener('keydown', e => { if (e.key !== 'Enter' || e.target.tagName !== 'INPUT' || ['checkbox', 'search'].includes(e.target.type)) return; const b = document.querySelector('main .btn:is([data-a=signin],[data-a=signup],[data-a=saveprof],[data-a=savenum],[data-a=parjoin],[data-a=parnew],[data-a=calcok])'); if (b) { e.preventDefault(); b.click(); } });
document.addEventListener('keydown', e => { if (e.key === 'Escape') A.unzoom(); });
{ const D = draw; draw = s => { D(s); if (stack.length > 1 && !history.state?.rs) history.pushState({ rs: 1 }, ''); }; }
addEventListener('popstate', () => { if (document.getElementById('zoom') || stack.length > 1) { goBack(); if (stack.length > 1 && !history.state?.rs) history.pushState({ rs: 1 }, ''); } else if (!history.state?.rs) history.back(); });
addEventListener('beforeunload', e => { if (quiz && !quiz.done && cur().p === 'quiz') e.preventDefault(); });
// ---- iPhone and iPad have no install button, so the way to keep it on the Home Screen is told once
const inApp = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
const iosTip = () => { let off = ''; try { off = localStorage.rstip; } catch (e) {} return inApp || off || !/iPhone|iPad/.test(navigator.userAgent) && !(APPLE && navigator.maxTouchPoints > 1) ? '' : `<section class="card"><b style="font-weight:600;font-size:18px">Keep RS AURIX on your Home Screen</b><p style="color:var(--s)">In Safari tap Share, then Add to Home Screen. It opens like an app.</p><button class="btn ol sm" style="align-self:flex-start" data-a="tipoff">Got it</button></section>`; };
A.tipoff = () => { try { localStorage.rstip = 1; } catch (e) {} draw(); };
{ const h = P.home; P.home = c => { const s = h(c), i = s.indexOf('<div class="grid">'); return i < 0 ? s : s.slice(0, i) + iosTip() + s.slice(i); }; }
{ const l = P.login; P.login = () => l() + '<button class="link" data-a="back">New here? Create your account</button>'; }
// links from the website: #login opens the log in page, #parent the parent login
if (!S.role && !S.uid) { const g = { '#login': 'login', '#parent': 'psign' }[location.hash]; if (g) stack = [{ p: 'home' }, { p: g }]; }
if (location.hash) history.replaceState(null, '', location.pathname);
// the opening animation plays once in a visit
try { if (sessionStorage.rsin) { Splash.play = () => { Splash.done = true; document.getElementById('splash').remove(); }; } sessionStorage.rsin = 1; } catch (e) {}
if ('serviceWorker' in navigator && location.protocol === 'https:') addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => 0));
