/* Android app only: the same db / sample / downloads the page gets inside Claude, made from the phone itself. */
/* sets kept on this device: the Android app always uses it, the web page only for people who have no space of their own online */
/* with a login the copy belongs to that teacher (its own name), and every change is also noted in “out” until it has reached the account */
const deviceDb = (name = 'aurix-studio', log = false) => { const subs = [], heard = [];
  const open = new Promise((ok, no) => { const r = indexedDB.open(name, 1); r.onupgradeneeded = () => { r.result.createObjectStore('docs'); if (log) { r.result.createObjectStore('out'); r.result.createObjectStore('meta'); } }; r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
  const run = async (mode, f, st = 'docs') => { const d = await open; return new Promise((ok, no) => { const t = d.transaction(st, mode), r = Array.isArray(st) ? f(...st.map(x => t.objectStore(x))) : f(t.objectStore(st)); t.oncomplete = () => ok(r && r.result); t.onerror = t.onabort = () => no({ code: t.error && t.error.name === 'QuotaExceededError' ? 'quota_exceeded' : 'unavailable' }); }); };
  const snap = (p, v) => ({ id: p.split('/').pop(), exists: v !== undefined, data: () => v });
  const ping = p => subs.forEach(s => p.startsWith(s.p + '/') && s.f());
  let tick = Date.now(); const write = async (p, v) => { v = v === undefined ? v : JSON.parse(JSON.stringify(v)); await run('readwrite', (s, o) => { const q = v === undefined ? s.delete(p) : s.put(v, p); o?.put({ p, n: ++tick }, p); return q; }, log ? ['docs', 'out'] : ['docs']); ping(p); if (log) heard.forEach(f => f()); };
  const doc = p => ({ get: async () => snap(p, await run('readonly', s => s.get(p))), set: v => write(p, v), delete: () => write(p) });
  const collection = p => {
    let ord = null; const n = p.split('/').length + 1;
    const q = { orderBy: (f, d) => (ord = [f, d], q), limit: () => q,
      get: async () => { const d = await open, docs = []; await new Promise((ok, no) => { const r = d.transaction('docs').objectStore('docs').openCursor(IDBKeyRange.bound(p + '/', p + '/\uffff')); r.onsuccess = () => { const c = r.result; if (!c) return ok(); if (c.key.split('/').length === n) docs.push(snap(c.key, c.value)); c.continue(); }; r.onerror = no; }); if (ord) docs.sort((a, b) => ((a.data()[ord[0]] > b.data()[ord[0]]) - (a.data()[ord[0]] < b.data()[ord[0]])) * (ord[1] === 'desc' ? -1 : 1)); return { docs }; },
      onSnapshot: (cb, err) => { const f = () => q.get().then(cb, err); subs.push({ p, f }); f(); } };
    return q;
  };
  const all = () => run('readonly', s => s.getAllKeys());
  return { doc, collection, all, onLocal: f => heard.push(f), pending: async () => (await run('readonly', o => o.getAll(), 'out')).sort((a, z) => a.n - z.n),
    sent: l => run('readwrite', o => { l.forEach(x => { const g = o.get(x.p); g.onsuccess = () => { if (g.result?.n === x.n) o.delete(x.p); }; }); }, 'out'),
    meta: (k, v) => v === undefined ? run('readonly', o => o.get(k), 'meta') : run('readwrite', o => o.put(v, k), 'meta'),
    apply: async l => { await run('readwrite', (s, o) => { l.forEach(([p, v]) => { const g = o.get(p); g.onsuccess = () => { if (!g.result) v === undefined ? s.delete(p) : s.put(v, p); }; }); }, ['docs', 'out']); subs.forEach(s => l.some(([p]) => p.startsWith(s.p + '/')) && s.f()); } };
};
const NATIVE = !self.claude && self.AurixNative ? (() => {
  const N = self.AurixNative, me = makeCloud.on() && makeCloud.who(), db = me ? deviceDb('aurix-' + me.uid, true) : deviceDb();
  const b64 = b => new Promise(r => { const f = new FileReader(); f.onload = () => r(f.result.slice(f.result.indexOf(',') + 1)); f.readAsDataURL(b); });
  const key = { get: () => { try { return localStorage.getItem('aurix-key') || ''; } catch { return ''; } }, set: v => { try { v ? localStorage.setItem('aurix-key', v) : localStorage.removeItem('aurix-key'); } catch { /* ignored */ } } };
  async function small(b) { const i = await createImageBitmap(b), k = Math.min(1, 1560 / Math.max(i.width, i.height)); if (k === 1 && b.type === 'image/jpeg') { i.close(); return b; } const c = document.createElement('canvas'); c.width = i.width * k; c.height = i.height * k; c.getContext('2d').drawImage(i, 0, 0, c.width, c.height); return new Promise(r => c.toBlob(r, 'image/jpeg', .88)); }
  /* which service the key belongs to: Claude itself, OpenRouter, or another router that speaks the same common format */
  const ai = { get: () => { try { return JSON.parse(localStorage.getItem('aurix-ai')) || {}; } catch { return {}; } }, set: v => { try { localStorage.setItem('aurix-ai', JSON.stringify(v)); } catch { /* ignored */ } }, kind: k => /^sk-ant-/.test(k) ? 'claude' : /^sk-or-/.test(k) ? 'openrouter' : /^sk-nry-/.test(k) ? 'nara' : /^(AIza|AQ\.)/.test(k) ? 'gemini' : 'other', home: { openrouter: 'https://openrouter.ai/api/v1', nara: 'https://router.bynara.id/v1', gemini: 'https://generativelanguage.googleapis.com/v1beta/openai' } };
  const waits = new Map(), parts = new Map(); let hn = 0; self.aurixPart = (id, b) => parts.get(id)?.(Uint8Array.from(atob(b), c => c.charCodeAt(0))); self.aurixHttp = (id, status, b) => { const w = waits.get(id); waits.delete(id); if (w) w(status, b); };
  const http = (url, body, k, signal, onPart) => new Promise((ok, no) => { const id = 'h' + (++hn); if (signal?.aborted) return no({ code: 'cancelled' }); const end = () => { waits.delete(id); parts.delete(id); }, stop = () => { end(); N.httpStop?.(id); no({ code: 'cancelled' }); }; signal?.addEventListener('abort', stop); if (onPart) parts.set(id, onPart);
    waits.set(id, (status, b) => { end(); signal?.removeEventListener('abort', stop); if (status === -1) return no({ code: 'slow' }); if (!status) return no({ code: 'offline' }); let j = null; try { j = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(b), c => c.charCodeAt(0)))); } catch { /* not a normal answer */ } ok({ status, j }); }); (onPart ? N.httpStream : N.http).call(N, id, url, k, body ? JSON.stringify(body) : ''); });
  const wrong = (status, j) => { const m = String(j?.error?.message || j?.message || (typeof j?.error === 'string' ? j.error : '') || '').slice(0, 200); return { code: status === 401 || status === 403 || (status === 400 && /api key/i.test(m)) ? 'bad_key' : status === 402 || /insufficient|credit|balance|payment|top.?up/i.test(m) ? 'no_credit' : status === 429 ? 'rate_limited' : status >= 500 ? 'busy' : 'upstream_error', msg: m || `answer ${status}` }; };
  /* the models of a router that can look at pictures, best guess first, then the free ones */
  async function models(base, k) {
    const b0 = base.trim().replace(/\/(chat\/completions|models|messages)?\/*$/, '').replace(/\/+$/, ''); let bad = null;
    for (const b of /\/v\d/.test(b0) ? [b0] : [b0 + '/v1', b0 + '/api/v1', b0]) { const { status, j } = await http(b + '/models', null, k); let l = Array.isArray(j?.data) ? j.data : Array.isArray(j) ? j : null; if (status !== 200 || !l) { if (!bad || status === 401) bad = wrong(status, j); if (status === 401) break; continue; }
      if (/googleapis\.com/.test(b)) { // Google lists many kinds; the Flash models read pages well and have a free allowance
        const f = l.map(m => String(m.id || '')).filter(i => /^(models\/)?gemini-[\d.]+-flash(-lite)?$/.test(i)).sort((a, c) => parseFloat(c.split('gemini-')[1]) - parseFloat(a.split('gemini-')[1]) || a.length - c.length).slice(0, 5); if (!f.length) throw { code: 'no_model' };
        return { base: b, list: f.map((id, i) => ({ id, name: id.replace(/^models\//, '').replace(/-/g, ' ').replace(/\b[a-z]/g, c => c.toUpperCase()), free: true, r: 0, t: 0, v: 0, wait: i })) }; }
      if (/bynara\.id/.test(b)) try { // NaraRouter says in its price list which models see pictures and which are free
        const p = (await http('https://router.bynara.id/api/pricing', null, '')).j, a = [p, p?.data, p?.models, p?.data?.models, p?.items].find(Array.isArray) || [], by = new Map(a.map(m => [m.alias || m.id, m]));
        if (by.size) l = l.filter(m => by.has(m.id)).map(m => { const z = by.get(m.id), out = z.supports_image_generation || z.supports_video_generation || !(+z.input_credit_per_1k) ? ['other'] : ['text']; return { id: m.id, name: z.display_name, architecture: { input_modalities: z.supports_vision ? ['text', 'image'] : ['text'], output_modalities: out }, free: !!z.is_free, wait: (+z.latency?.ms || 4000) / 1000 + 3000 / (+z.speed?.tokens_per_second || 80) }; });
      } catch { /* the names have to do */ }
      const sees = m => { const t = m.architecture?.input_modalities || m.input_modalities; return t ? t.includes('image') : /claude|gemini|gpt-[4-9]|grok-[4-9]|vl|vision|pixtral|llava|mistral-(medium|large)|glm-[\d.]+(v|-flash)|kimi|mimo/i.test(m.id); }, makes = m => (m.architecture?.output_modalities || ['text']).includes('text'), free = m => m.free === true || /[:-]free$/.test(m.id) || (m.pricing && +m.pricing.prompt === 0 && +m.pricing.completion === 0), num = m => +(/(\d+(?:[.-]\d{1,2})?)(?!\d)/.exec(m.id.split('/').pop())?.[1] || '0').replace('-', '.');
      const rank = m => [/claude.*sonnet/i, /claude.*opus/i, /gemini.*pro/i, /gpt-[5-9]/i, /gemini/i, /claude/i].findIndex(x => x.test(m.id)), out = l.filter(m => m && m.id && sees(m) && makes(m)).map(m => ({ id: String(m.id), name: String(m.name || m.id).slice(0, 80), free: !!free(m), r: (x => x < 0 ? 9 : x)(rank(m)), v: num(m), t: +m.created || 0, wait: m.wait || 0 }));
      out.sort((a, c) => a.free - c.free || a.r - c.r || c.t - a.t || c.v - a.v); if (!out.length) throw { code: 'no_model' }; return { base: b, list: out }; }
    throw bad?.code === 'bad_key' ? bad : { code: 'bad_base' };
  }
  const textOf = m => String(Array.isArray(m) ? m.map(x => x.text || '').join('') : m || '').replace(/<think>[\s\S]*?(<\/think>|$)/g, '').replace(/^```.*$/gm, '');
  /* copying a page needs no long thinking, so it is switched off there; a service that does not know the switch is asked again without it */
  const calm = k => k === 'openrouter' ? { reasoning: { enabled: false } } : { reasoning_effort: 'none' };
  async function viaRouter(text, o) {
    const c = { ...ai.get(), ...(o.model ? { model: o.model } : {}), ...(o.base ? { base: o.base } : {}) }, content = []; for (const i of o.images || []) content.push({ type: 'image_url', image_url: { url: 'data:image/jpeg;base64,' + await b64(await small(i)) } }); content.push({ type: 'text', text });
    const url = c.base + '/chat/completions', body = { model: c.model, max_tokens: o.max || 16000, messages: [{ role: 'user', content }] }, odd = c.odd || [], mark = c.model + (o.quick ? ' q' : ''); let live = !!N.httpStream && !odd.includes(mark), res, got = '', raw = '', why = '', bad = null;
    const read = () => { const dec = new TextDecoder(); let rest = ''; got = raw = why = ''; bad = null; return b => { const t = dec.decode(b, { stream: true }); raw += raw.length < 3e6 ? t : ''; rest += t; const l = rest.split('\n'); rest = l.pop(); let new_ = false; for (const x of l) { const m = /^data:\s*(\{.*)$/.exec(x.trim()); if (!m) continue; try { const j = JSON.parse(m[1]), z = j.choices?.[0]; if (j.error) bad = j; if (z?.delta?.content) { got += Array.isArray(z.delta.content) ? z.delta.content.map(y => y.text || '').join('') : z.delta.content; new_ = true; } if (z?.finish_reason) why = z.finish_reason; } catch { /* half a line */ } } if (new_ && o.onText) o.onText({ text: textOf(got) }); }; };
    if (live) { res = await http(url, { ...body, stream: true, ...(o.quick ? calm(ai.kind(key.get())) : {}) }, key.get(), o.signal, read()); if (/^(400|404|405|422|501)$/.test(res.status)) { live = false; const z = await http(url, body, key.get(), o.signal); if (z.status === 200 && !z.j?.error && !o.model) ai.set({ ...ai.get(), odd: [...odd, mark].slice(-20) }); res = z; } }
    else res = await http(url, body, key.get(), o.signal);
    let { status, j } = res; if (live && status === 200) { if (bad) j = bad; else if (got || !/^\s*\{/.test(raw)) j = { choices: [{ message: { content: got }, finish_reason: why }] }; else try { j = JSON.parse(raw); } catch { j = null; } }
    if (status !== 200 || j?.error) { const e = wrong(status === 200 ? +j.error.code || 500 : status, j); throw status === 403 ? { code: 'no_access', msg: e.msg } : status === 504 ? { code: 'slow' } : e; }
    const m = j?.choices?.[0], t = textOf(m?.message?.content); if (o.onText) o.onText({ text: t }); return { text: t, truncated: m?.finish_reason === 'length' };
  }
  /* with a faculty login the page goes to the app's own reading server, so no key is needed on the device */
  const own = { get: () => { try { return localStorage.getItem('aurix-own') === '1' && !!key.get(); } catch { return false; } }, set: v => { try { v ? localStorage.setItem('aurix-own', '1') : localStorage.removeItem('aurix-own'); } catch { /* ignored */ } } };
  const mine = () => !!me && !!makeCloud.ai.url() && !own.get(), ready = () => mine() || !!key.get();
  async function viaLogin(text, o) {
    const strong = o.strong || o.modelTier === 'complex', parts = []; for (const i of o.images || []) parts.push({ inline_data: { mime_type: 'image/jpeg', data: await b64(await small(i)) } }); parts.push({ text });
    const err = (code, msg) => ({ code, msg, mine: true }); let token; try { token = await makeCloud.ai.token(); } catch (e) { throw err(e?.code === 'offline' ? 'offline' : 'login'); }
    const once = async (tier, plain) => {
      const a = new AbortController(), stop = () => a.abort(); if (o.signal?.aborted) throw err('cancelled'); o.signal?.addEventListener('abort', stop); let quiet = 0, slow = false; const alive = () => { clearTimeout(quiet); quiet = setTimeout(() => { slow = true; a.abort(); }, 90000); };
      try {
        alive(); const cfg = { maxOutputTokens: tier === 'strong' ? 32000 : 20000, ...(tier === 'strong' && o.quick && !plain ? { thinkingConfig: { thinkingLevel: 'low' } } : {}) };
        const r = await fetch(`${makeCloud.ai.url()}/read/${tier}`, { method: 'POST', signal: a.signal, headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token }, body: JSON.stringify({ contents: [{ role: 'user', parts }], generationConfig: cfg }) });
        if (!r.ok) { const j = await r.json().catch(() => null); throw err(j?.error?.code || (r.status >= 500 ? 'busy' : 'upstream_error'), j?.error?.message); }
        const rd = r.body.getReader(), dec = new TextDecoder(); let rest = '', got = '', why = '';
        for (;;) { const { done, value } = await rd.read(); if (done) break; alive(); rest += dec.decode(value, { stream: true }); const l = rest.split('\n'); rest = l.pop(); let more = false;
          for (const x of l) { const m = /^data:\s*(\{.*)$/.exec(x.trim()); if (!m) continue; let j; try { j = JSON.parse(m[1]); } catch { continue; } if (j.error) throw err(j.error.code === 429 ? 'rate_limited' : 'busy', j.error.message); if (j.promptFeedback?.blockReason) why = 'BLOCK'; const c = j.candidates?.[0]; for (const p of c?.content?.parts || []) if (p.text && !p.thought) { got += p.text; more = true; } if (c?.finishReason) why = c.finishReason; }
          if (more && o.onText) o.onText({ text: textOf(got) }); }
        if (!why) throw err('slow'); if (why !== 'STOP' && why !== 'MAX_TOKENS') throw err('refused'); return { text: textOf(got), truncated: why === 'MAX_TOKENS' };
      } catch (e) { throw e?.mine ? e : err(slow ? 'slow' : o.signal?.aborted ? 'cancelled' : navigator.onLine === false ? 'offline' : 'no_server'); } finally { clearTimeout(quiet); o.signal?.removeEventListener('abort', stop); }
    };
    const first = strong ? 'strong' : 'fast'; try { return await once(first); } catch (e) { if (o.signal?.aborted || !/^(busy|slow|refused|upstream_error)$/.test(e.code)) throw e; return once(first === 'fast' ? 'strong' : o.images ? 'strong' : 'fast', true); }
  }
  async function sample(text, o = {}) {
    if (!o.own && !o.model && mine()) return viaLogin(text, o); if (!key.get()) throw { code: 'no_key' }; if (ai.kind(key.get()) !== 'claude') return viaRouter(text, o);
    const content = []; for (const i of o.images || []) content.push({ type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: await b64(await small(i)) } }); content.push({ type: 'text', text });
    let r; try { r = await fetch('https://api.anthropic.com/v1/messages', { method: 'POST', signal: o.signal, headers: { 'content-type': 'application/json', 'x-api-key': key.get(), 'anthropic-version': '2023-06-01', 'anthropic-dangerous-direct-browser-access': 'true' }, body: JSON.stringify({ model: o.modelTier === 'complex' ? 'claude-opus-5-6' : 'claude-sonnet-5-6', max_tokens: o.max || 32000, messages: [{ role: 'user', content }] }) }); }
    catch (e) { throw { code: e && e.name === 'AbortError' ? 'cancelled' : 'offline' }; }
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw { code: r.status === 401 ? 'bad_key' : r.status === 429 ? 'rate_limited' : /credit/i.test(j.error?.message || '') ? 'no_credit' : r.status === 529 || r.status >= 500 ? 'busy' : 'upstream_error', msg: String(j.error?.message || '').slice(0, 200) };
    const t = (j.content || []).filter(c => c.type === 'text').map(c => c.text).join(''); if (o.onText) o.onText({ text: t }); return { text: t, truncated: j.stop_reason === 'max_tokens' };
  }
  sample.limits = async () => ({ images: { maxCount: 5 } });
  const downloads = { save: async ({ filename, data }) => {
    N.save(data, filename); return { status: 'saved' }; const id = N.begin(filename); if (!id) throw { code: 'unavailable' };
    for (let i = 0; i < data.size; i += 393216) if (!N.chunk(id, await b64(data.slice(i, i + 393216)))) throw { code: 'unavailable' };
    const where = N.finish(id); if (!where) throw { code: 'unavailable' }; return { status: 'saved', where };
  } };
  const board = async (blob, name) => { const id = N.begin(name); if (!id) return 'fail'; for (let i = 0; i < blob.size; i += 393216) if (!N.chunk(id, await b64(blob.slice(i, i + 393216)))) return 'fail'; return N.openBoard(id) || 'fail'; };
  const incoming = () => { if (!N.incoming) return null; const parts = []; let at = 0; for (;;) { const p = N.incoming(at); if (!p) break; const b = Uint8Array.from(atob(p), c => c.charCodeAt(0)); parts.push(b); at += b.length; } if (!at) return null; N.incomingDone(); return new File(parts, 'set.json', { type: 'application/json' }); };
  return { key, ai, own, mine, ready, models, sample, board, incoming, use: async n => ({ db, sample, downloads })[n] || null };
})() : null;
