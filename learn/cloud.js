// Logins and automatic updates through Rahul Sir's own Firebase project (Authentication + Realtime Database, over REST).
// Fill these two in to connect every install without an invite message. Both are public identifiers; the rules protect the data.
const CLOUD = { key: 'AIzaSyArz7DdE-Kc917m-NW6AiKkQqWOYJ9EH6Q', url: 'https://rs-aurix-default-rtdb.asia-southeast1.firebasedatabase.app' };
const dbok = u => /^https:\/\/[a-z0-9-]+(\.[a-z0-9-]+)?\.(firebaseio\.com|firebasedatabase\.app)$/.test(u || '');
const keyok = k => /^[\w-]{20,60}$/.test(k || '');
const Cloud = {
  err: '', tok: '', exp: 0, busy: null, timer: 0,
  async req(u, o) {
    let r; const c = new AbortController(), t = setTimeout(() => c.abort(), 20000), E = (m, x) => Object.assign(new Error(m), x);
    try { r = await fetch(u, { cache: 'no-store', ...o, signal: c.signal }); } catch (e) { throw E('No internet connection.', { net: true }); } finally { clearTimeout(t); }
    const j = await r.json().catch(() => null);
    if (r.ok) return j;
    const m = String(j && (j.error?.message || j.error) || '');
    if (/EMAIL_EXISTS/.test(m)) throw E('This email already has an account. Log in instead.', { exists: true });
    if (/WEAK_PASSWORD/.test(m)) throw E('Use a password of at least 6 characters.');
    if (/INVALID_EMAIL|MISSING_EMAIL/.test(m)) throw E('Check the email address.');
    if (/INVALID_LOGIN|EMAIL_NOT_FOUND|INVALID_PASSWORD/.test(m)) throw E('Wrong email or password.');
    if (/CONFIGURATION_NOT_FOUND|OPERATION_NOT_ALLOWED|PASSWORD_LOGIN_DISABLED/.test(m)) throw E('Turn on Email/Password in Firebase, under Authentication.');
    if (/TOKEN_EXPIRED|USER_DISABLED|USER_NOT_FOUND|INVALID_REFRESH|INVALID_GRANT/.test(m)) throw E('Please log in again.', { ended: true });
    if (/TOO_MANY/.test(m)) throw E('Too many tries. Wait a few minutes.');
    if (/API.key/i.test(m)) throw E('Firebase did not accept the API key.');
    if (r.status === 401 || r.status === 403) throw E('Firebase refused. Check that the newest rules are published.', { denied: true });
    if (r.status === 404) throw E('Database not found. Check the Realtime Database link.');
    throw E('Firebase error ' + r.status + '. Try again.');
  },
  post(what, body) { return this.req('https://identitytoolkit.googleapis.com/v1/accounts:' + what + '?key=' + S.key, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }); },
  async enter(what, email, password) {
    const j = await this.post(what, { email, password, returnSecureToken: true });
    this.tok = j.idToken; this.exp = Date.now() + (+j.expiresIn - 120) * 1000; this.err = '';
    Object.assign(S, { email: String(j.email || email).toLowerCase(), uid: j.localId, rt: j.refreshToken }); save();
  },
  reset(email) { return this.post('sendOobCode', { requestType: 'PASSWORD_RESET', email }); },
  async token() {
    if (this.tok && Date.now() < this.exp) return this.tok;
    const who = S.uid, j = await this.req('https://securetoken.googleapis.com/v1/token?key=' + S.key, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: 'grant_type=refresh_token&refresh_token=' + encodeURIComponent(S.rt) });
    if (S.uid !== who) throw new Error('Please log in again.');
    this.tok = j.id_token; this.exp = Date.now() + (+j.expires_in - 120) * 1000; S.rt = j.refresh_token; save(); return this.tok;
  },
  async at(p, method, body) { const t = await this.token(); return this.req(S.url + '/rsaurix/' + p + '.json?auth=' + t + (method ? '&print=silent' : ''), method ? { method, body: JSON.stringify(body) } : undefined); },
  get(p) { return this.at(p); },
  async read() { const d = await this.get('c/d'); return typeof d === 'string' ? clean(JSON.parse(d)) : null; },
  async pics() {
    let fresh = false;
    for (const b of S.content.ban) if (b.img && !pic(b.id)) {
      const p = await this.get('img/' + b.id).catch(() => null);
      if (/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(p || '')) { try { localStorage['rsimg_' + b.id] = p; fresh = true; } catch (e) {} }
    }
    const ids = new Set(S.content.ban.map(b => 'rsimg_' + b.id)); Object.keys(localStorage).filter(k => k.startsWith('rsimg_') && !ids.has(k)).forEach(k => localStorage.removeItem(k));
    return fresh;
  },
  leave() { // log out, keeping only the connection to Sir
    const keep = { url: S.url, key: S.key, linked: S.linked, v3: 1, look: S.look };
    Object.keys(localStorage).filter(k => k.startsWith('rsimg_')).forEach(k => localStorage.removeItem(k));
    S = Object.assign(fresh(), keep); this.tok = ''; this.err = ''; form = {}; quiz = null; endTimer(); stack = [{ p: 'home' }]; save(); draw(true); reminders();
  },
  // ---- student
  async profile() { // the row Sir sees in the teacher app
    await this.at('students/' + S.uid, 'PATCH', { name: S.name, cls: S.cls, phone: S.phone, email: S.email, at: S.at, seen: Date.now() });
    S.seenAt = Date.now(); S.profDirty = false; save();
  },
  async pull(tell) {
    if (TEACHER || S.role !== 'student' || !S.uid || this.pulling) return;
    this.pulling = true; const who = S.uid;
    try {
      if (S.profDirty || Date.now() - S.seenAt > 216e5) await this.profile();
      const num = await this.get('num/' + S.uid).catch(() => undefined); if (S.uid !== who) return; // Sir marked the mobile number wrong
      if (num !== undefined) { const bad = num?.s === 'bad' ? String(num.p) : ''; if (bad !== S.badnum) { S.badnum = bad; save(); draw(true); } }
      await this.mineInfo(tell); if (S.uid !== who) return;
      const v = +(await this.get('c/v')) || 0; let news = false;
      if (v && v !== S.content.v) { const c = await this.read(); if (S.uid !== who) return; if (c) { const see = x => JSON.stringify({ ...x, v: 0, live: x.live.filter(mine), lec: x.lec.filter(mine), tst: x.tst.filter(mine), ntc: x.ntc.filter(mine), nts: x.nts.filter(mine), bat: 0 }), old = see(S.content); c.v = v; S.content = c; save(); news = see(c) !== old; } }
      if (await this.pics()) news = true;
      await Tst.settle(); await this.sendAct();
      if (S.stop) { S.stop = false; save(); draw(true); }
      if (news) { if (['home', 'courses', 'live', 'chapter', 'notes', 'tests', 'notices'].includes(cur().p) && document.activeElement?.id !== 'find') draw(); if (cur().p !== 'quiz') toast('New from RS AURIX'); }
      else if (tell) toast('You are up to date');
    } catch (e) {
      if (S.uid !== who) return;
      if (e.ended) { this.leave(); toast('Please log in again'); return; }
      if (e.denied && await this.get('blocked/' + S.uid).catch(() => null)) { if (!S.stop) { S.stop = true; save(); draw(true); } else if (tell) toast('Your access is still stopped'); return; }
      if (e.denied && S.demoOver) { if (tell) toast('Your demo is over. Talk to Rahul Sir.'); return; }
      if (e.denied) { S.profDirty = true; save(); } // Sir deleted the record: sign up again with the next check
      if (tell) toast(e.net ? 'No internet connection' : 'Could not check right now. Try again later.');
    } finally { this.pulling = false; if (S.uid === who || !S.uid) reminders(); }
  },
  async sendAct() { // joined classes, opened lectures and test marks; kept on the phone until they are sent
    if (this.acting || !S.uid || S.role !== 'student') return;
    this.acting = true;
    try {
      if (!S.acted) { for (const l of lectures()) if (S.watched[l.id]) S.act['w/' + l.id] ??= { t: l.title.slice(0, 120), at: S.watched[l.id] }; S.attempts.forEach((a, i) => S.act['q/' + a.t.toString(36) + i] ??= { n: String(a.name).slice(0, 80), s: a.s, m: a.m, at: a.t }); S.acted = 1; save(); }
      const now = { ...S.act }; if (!Object.keys(now).length) return;
      await this.at('act/' + S.uid, 'PATCH', now); for (const k in now) if (S.act[k] === now[k]) delete S.act[k]; save();
      if (Object.keys(S.act).length) setTimeout(() => this.sendAct(), 300); // written while this was on its way
    } catch (e) {} finally { this.acting = false; }
  },
  tick() { if (document.hidden) return; this.pull(); this.more?.(); },
  // the app was opened again: everything that is normally looked at once a minute is looked at now
  wake() { const old = Date.now() - 10000; if (this.slow < old) this.slow = 0; if (this.seen < old) this.seen = 0; if (Par.at < old) Par.at = 0; },
  start() { this.tick(); setInterval(() => this.tick(), 45000); document.addEventListener('visibilitychange', () => { if (!document.hidden) this.wake(); this.tick(); }); addEventListener('online', () => this.tick()); }
};
