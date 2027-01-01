/* Faculty login and the same sets on every device. The app always works from its own copy on the device; this file sends changes to the teacher's account and brings in the changes other devices made. */
const CLOUD = { key: 'AIzaSyBE18VfekEjsq4RrRDfEXyXnuxV7tDTVWc', url: 'https://aurix-studio-b4ca9-default-rtdb.asia-southeast1.firebasedatabase.app', owner: '2swp0u2HeFRqDp2nNqdAufVlC5j1' };
const makeCloud = (() => {
  const LS = 'aurix-login', load = () => { try { return JSON.parse(localStorage.getItem(LS)) || null; } catch { return null; } }, keep = x => { try { x ? localStorage.setItem(LS, JSON.stringify(x)) : localStorage.removeItem(LS); } catch { /* only for this visit */ } };
  const on = () => !!(CLOUD.key && CLOUD.url), who = load, wait = ms => new Promise(z => setTimeout(z, ms));
  const TEXT = { INVALID_LOGIN_CREDENTIALS: 'The email, mobile number or password is not right.', INVALID_PASSWORD: 'The email, mobile number or password is not right.', EMAIL_NOT_FOUND: 'The email, mobile number or password is not right.', INVALID_EMAIL: 'Check the email address.', USER_DISABLED: 'This login has been stopped.', EMAIL_EXISTS: 'This email already has a login.', TOO_MANY_ATTEMPTS_TRY_LATER: 'Too many tries. Wait a few minutes, then try again.', WEAK_PASSWORD: 'Use a password of at least 8 characters.', PASSWORD_DOES_NOT_MEET_REQUIREMENTS: 'Use a longer password with letters and numbers.', offline: 'No internet. Check the connection and try again.', none: 'This login has no access to AURIX Studio. Ask your admin.', stopped: 'Your admin has stopped this login.' };
  const say = e => TEXT[e?.code] || 'That did not work. Try again.';
  async function call(url, opt) { let r; try { r = await fetch(url, { ...opt, signal: AbortSignal.timeout?.(opt?.method === 'PATCH' ? 120000 : 40000) }); } catch { throw { code: 'offline' }; } let j = null; try { j = r.status === 204 ? null : await r.json(); } catch { /* no body */ } if (!r.ok) throw { code: String(j?.error?.message || j?.error || r.status).split(/[ :]/)[0], status: r.status }; return j; }
  const post = (what, b) => call(`https://identitytoolkit.googleapis.com/v1/accounts:${what}?key=${CLOUD.key}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(b) });
  let tok = '', till = 0, asking = null;
  async function token() {
    if (tok && Date.now() < till) return tok; if (asking) return asking; const me = load(); if (!me) throw { code: 'out' };
    asking = (async () => { try { const j = await call(`https://securetoken.googleapis.com/v1/token?key=${CLOUD.key}`, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: 'grant_type=refresh_token&refresh_token=' + encodeURIComponent(me.refresh) }); const now = load(); if (now?.uid !== me.uid) throw { code: 'out' }; tok = j.id_token; till = Date.now() + (+j.expires_in - 300) * 1000; if (j.refresh_token !== now.refresh) keep({ ...now, refresh: j.refresh_token }); return tok; } catch (e) { if (/TOKEN_EXPIRED|USER_DISABLED|USER_NOT_FOUND|INVALID_REFRESH_TOKEN/.test(e?.code || '')) throw { code: 'expired' }; throw e; } finally { asking = null; } })(); return asking;
  }
  const at = async (path, q = '') => `${CLOUD.url}/${path.split('/').map(encodeURIComponent).join('/')}.json?auth=${await token()}${q}`;
  const get = async (path, q) => call(await at(path, q)), patch = async (path, b) => call(await at(path, '&print=silent'), { method: 'PATCH', body: JSON.stringify(b) });
  const mobile = t => { const d = String(t || '').replace(/[^\d+]/g, '').replace(/^\+?(91|0)(?=\d{10}$)/, ''); return /^\+?\d{8,14}$/.test(d) ? d : ''; };
  const hash = async m => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode('aurix-studio:' + m)))].map(b => b.toString(16).padStart(2, '0')).join('');
  async function emailOf(id) { id = id.trim(); if (id.includes('@')) return id.toLowerCase(); const m = mobile(id); if (!m) throw { code: 'INVALID_LOGIN_CREDENTIALS' }; const e = await call(`${CLOUD.url}/login/${await hash(m)}.json`); if (!e) throw { code: 'INVALID_LOGIN_CREDENTIALS' }; return e; }
  async function login(id, pw) {
    const j = await post('signInWithPassword', { email: await emailOf(id), password: pw, returnSecureToken: true }), old = load(); keep({ uid: j.localId, refresh: j.refreshToken, email: j.email }); tok = j.idToken; till = Date.now() + (+j.expiresIn - 300) * 1000;
    try { let s = null; try { s = await get('staff/' + j.localId); } catch (e) { if (e.status !== 401) throw e; } const own = j.localId === CLOUD.owner; if (!s && own) { s = { name: 'Admin', email: j.email, on: true, at: Date.now() }; await patch('staff', { [j.localId]: s }); } if (!s) throw { code: 'none' }; if (!s.on && !own) throw { code: 'stopped' }; keep({ ...load(), name: s.name || '', mobile: s.mobile || '', admin: own }); await ai.refresh().catch(() => 0); return load(); } catch (e) { keep(old); tok = ''; throw e; }
  }
  const forgot = async id => post('sendOobCode', { requestType: 'PASSWORD_RESET', email: await emailOf(id) });
  async function newPassword(old, pw) { const me = load(); await post('signInWithPassword', { email: me.email, password: old, returnSecureToken: true }); const j = await post('update', { idToken: await token(), password: pw, returnSecureToken: true }); if (j.refreshToken) { keep({ ...load(), refresh: j.refreshToken }); tok = j.idToken; till = Date.now() + (+j.expiresIn - 300) * 1000; } }
  const out = () => { keep(null); tok = ''; };
  /* ---- the admin's list ---- */
  const staff = async () => Object.entries(await get('staff') || {}).map(([uid, s]) => ({ uid, ...s })).sort((a, b) => (a.uid === CLOUD.owner ? -1 : b.uid === CLOUD.owner ? 1 : String(a.name).localeCompare(String(b.name))));
  async function setPerson(uid, p, was = {}) { const m = p.mobile ? mobile(p.mobile) : ''; if (p.mobile && !m) throw { code: 'x', msg: 'Check the mobile number.' }; if (m && m !== was.mobile && await get('login/' + await hash(m))) throw { code: 'x', msg: 'This mobile number already belongs to another login.' }; const b = {}; for (const k of ['name', 'email', 'on', 'at']) if (p[k] !== undefined) b[`staff/${uid}/${k}`] = p[k]; b[`staff/${uid}/mobile`] = m || null; if (was.mobile && was.mobile !== m) b['login/' + await hash(was.mobile)] = null; if (m) b['login/' + await hash(m)] = p.email || was.email; await patch('', b); if (uid === load()?.uid) keep({ ...load(), name: p.name ?? load().name, mobile: m }); }
  async function add(p, pw) { if (p.mobile) { const m = mobile(p.mobile); if (!m) throw { code: 'x', msg: 'Check the mobile number.' }; if (await get('login/' + await hash(m))) throw { code: 'x', msg: 'This mobile number already belongs to another login.' }; } const em = p.email.trim().toLowerCase(), H = 'aurix-half'; let h = null; try { h = JSON.parse(localStorage.getItem(H)); } catch { /* none */ } if (h?.email !== em) { const j = await post('signUp', { email: em, password: pw, returnSecureToken: true }); h = { email: em, uid: j.localId }; try { localStorage.setItem(H, JSON.stringify(h)); } catch { /* only needed if the next step fails */ } } await setPerson(h.uid, { ...p, email: em, on: true, at: Date.now() }); try { localStorage.removeItem(H); } catch { /* fine */ } }
  /* reading pages with the login: where the reading server is, and the day's limit, are kept in the account */
  const AI = 'aurix-ai-server'; let aiUrl = ''; try { aiUrl = localStorage.getItem(AI) || ''; } catch { /* asked again */ }
  const setAi = u => { aiUrl = /^https:\/\/[^\s/]+$/.test(u || '') ? u : ''; try { aiUrl ? localStorage.setItem(AI, aiUrl) : localStorage.removeItem(AI); } catch { /* fine */ } };
  const ai = { url: () => load() ? aiUrl : '', refresh: async () => { setAi((await get('ai'))?.url); return aiUrl; }, info: async () => ({ ...(await get('ai')), use: await get('use') || {} }), limit: n => patch('ai', { max: n }), today: () => new Date(Date.now() + 198e5).toISOString().slice(0, 10).replace(/-/g, ''), token };
  const access = (uid, yes) => patch('staff/' + uid, { on: yes });

  /* ---- sync ---- */
  const enc = p => p.replace(/[%.#$/[\]]/g, c => '%' + c.charCodeAt(0).toString(16).toUpperCase().padStart(2, '0')), dec = decodeURIComponent;
  function sync(db, uid, tellState, changed) {
    const base = 'data/' + uid; let timer = 0, running = null, again = false, es = null, live = true, head = -1, st = { s: 'wait', n: 0, at: 0 }, blocked = false, tries = 0, slow = 4000;
    const state = (s, more = {}) => { st = { ...st, ...more, s }; tellState(st); };
    async function pull() {
      const dev = await db.meta('dev') || await (async () => { const d = Math.random().toString(36).slice(2, 10); await db.meta('dev', d); return d; })();
      for (;;) {
        const since = await db.meta('since') || 0, l = Object.entries(await get(base + '/i', `&orderBy="t"&startAt=${since}&limitToFirst=800`) || {}).sort((a, b) => a[1].t - b[1].t); if (!l.length) return;
        const pend = new Set((await db.pending()).map(x => x.p)), seen = await db.meta('seen') || {}, need = l.filter(([k, v]) => v.d !== dev && seen[k] !== v.t && !pend.has(dec(k))), top = l[l.length - 1][1].t, put = [];
        if (need.length > 40) { state('wait', { note: 'Bringing in your sets…' }); let from = need[0][1].t; const want = new Set(need.map(x => x[0])), got = new Set(); for (;;) { const z = Object.entries(await get(base + '/d', `&orderBy="t"&startAt=${from}&endAt=${top}&limitToFirst=150`) || {}).sort((a, b) => a[1].t - b[1].t); let fresh = 0; for (const [k, v] of z) if (!got.has(k)) { got.add(k); fresh++; if (want.has(k)) put.push([dec(k), v.x ? undefined : JSON.parse(v.j)]); } if (z.length < 150 || !fresh) break; from = z[z.length - 1][1].t; } }
        else for (let i = 0; i < need.length; i += 6) put.push(...(await Promise.all(need.slice(i, i + 6).map(async ([k, v]) => { if (v.x) return [dec(k), undefined]; const d = await get(`${base}/d/${k}`); return d && (d.x || d.j) ? [dec(k), d.x ? undefined : JSON.parse(d.j)] : null; }))).filter(Boolean));
        if (put.length) { await db.apply(put); changed(put.map(x => x[0])); }
        const same = {}; l.forEach(([k, v]) => { if (v.t === top) same[k] = v.t; }); await db.meta('seen', same); await db.meta('since', top); if (l.length < 800 || top === since) return;
      }
    }
    async function push() {
      const dev = await db.meta('dev'), T = { '.sv': 'timestamp' };
      for (;;) { const l = await db.pending(); if (!l.length) return; const b = {}, sent = []; let size = 0; for (const x of l) { const v = (await db.doc(x.p).get()), k = enc(x.p), j = v.exists ? JSON.stringify(v.data()) : ''; if (sent.length && (size + j.length > 1.5e6 || sent.length >= 120)) break; size += j.length; b[`d/${k}`] = v.exists ? { j, t: T } : { x: 1, t: T }; b[`i/${k}`] = v.exists ? { t: T, d: dev } : { t: T, d: dev, x: 1 }; sent.push(x); }
        b.h = { t: T, d: dev }; state('send', { n: l.length }); await patch(base, b); await db.sent(sent); }
    }
    async function go() {
      if (blocked || !live) return; if (running) { again = true; return running; }
      running = (async () => { try { state('send', { n: st.n }); await pull(); await push(); tries = 0; state('ok', { n: 0, at: Date.now(), note: '' }); listen(); } catch (e) { const n = await db.pending().then(l => l.length).catch(() => 0); if (e?.code === 'expired' || (e?.status === 401 && /Permission|denied/i.test(e.code))) { let gone = e.code === 'expired'; if (!gone) try { const s = await get('staff/' + uid); gone = !s || !s.on; } catch (z) { gone = z.status === 401; } if (gone) { blocked = true; stop(); state('stopped', { n, why: e.code === 'expired' ? 'expired' : 'stopped' }); return; } } if (e?.status === 401) tok = ''; state('off', { n }); clearTimeout(timer); timer = setTimeout(go, Math.min(120000, 5000 * 2 ** tries++)); } })();
      await running; running = null; if (again) { again = false; return go(); }
    }
    async function listen() { if (es || !live || document.hidden) return; try { const e = es = new EventSource(await at(base + '/h')); const h = async z => { try { const d = JSON.parse(z.data)?.data; if (d?.t && d.t !== head) { head = d.t; slow = 4000; if (d.d !== await db.meta('dev') && d.t > (await db.meta('since') || 0)) go(); } } catch { /* keep-alive */ } }; e.addEventListener('put', h); e.addEventListener('patch', h); const end = () => { e.close(); if (es === e) es = null; }; e.addEventListener('auth_revoked', () => { end(); tok = ''; go(); }); e.addEventListener('cancel', () => { end(); go(); }); e.onerror = () => { end(); if (live && !document.hidden) { clearTimeout(timer); timer = setTimeout(go, slow = Math.min(60000, slow * 2)); } }; } catch { es = null; } }
    const stop = () => { live = false; es?.close(); es = null; clearTimeout(timer); };
    db.onLocal(() => { if (!live) return; if (st.s === 'ok') state('send', { n: 1 }); clearTimeout(timer); timer = setTimeout(go, 2500); });
    const back = () => { if (!live) return; if (document.hidden) { es?.close(); es = null; if (st.n || st.s === 'send') { clearTimeout(timer); go(); } } else { tries = 0; go(); } }; document.addEventListener('visibilitychange', back); addEventListener('online', back); go();
    return { now: () => { tries = 0; clearTimeout(timer); return go(); }, state: () => st, stop };
  }
  /* ---- the common bank, in the shape the app already uses ---- */
  function bank(uid) {
    let subs = [], list = [], held = {}; const names = () => Object.fromEntries(list.map(c => [c.by, { name: c.who || '' }]));
    const pull = async () => { list = Object.entries(await get('common/m') || {}).map(([k, v]) => ({ id: dec(k), by: v.by, who: v.who, ...JSON.parse(v.j) })).sort((a, b) => b.updated - a.updated); subs.forEach(f => f({ docs: list.map(c => ({ id: c.id, exists: true, data: () => c })) })); };
    const doc = p => { const [r, id, , q] = p.split('/'), k = enc(id); if (r !== 'common') return { get: async () => { const v = await get('common/c/' + k); return { exists: !!v, data: () => JSON.parse(v.j) }; }, set: async v => patch('common/c', { [k]: { j: JSON.stringify(v) } }), delete: async () => 0 };
      return q ? { set: async v => { (held[k] ||= {})[enc(q)] = { j: JSON.stringify(v) }; }, delete: async () => { (held[k] ||= {})[enc(q)] = null; }, get: async () => ({ exists: false }) }
        : { get: async () => { const c = list.find(x => x.id === id); return { exists: !!c, data: () => c }; }, set: async v => { const { by, ...m } = v, b = {}; for (const [a, z] of Object.entries(held[k] || {})) b[`q/${k}/${a}`] = z; b['m/' + k] = { by: uid, who: load()?.name || '', j: JSON.stringify(m) }; await patch('common', b); delete held[k]; await pull(); }, delete: async () => { delete held[k]; await patch('common', { ['q/' + k]: null, ['m/' + k]: null }); await pull(); } }; };
    const collection = p => { const [, id] = p.split('/'), q = { orderBy: () => q, limit: () => q, get: async () => ({ docs: Object.entries(await get(`common/q/${enc(id)}`) || {}).map(([a, z]) => ({ id: dec(a), exists: true, data: () => JSON.parse(z.j) })) }), onSnapshot: (f, no) => { subs.push(f); pull().catch(no || (() => 0)); } }; return q; };
    return { doc, collection, refresh: () => pull().catch(() => 0), who: { profiles: async () => names() } };
  }
  return { on, who, say: e => e?.msg || say(e), login, forgot, newPassword, out, staff, setPerson, add, access, sync, bank, mobile, ai };
})();
