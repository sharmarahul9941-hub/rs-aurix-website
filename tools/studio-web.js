/* The website copy of AURIX Studio: does in the browser what the Android app does for the page (calls to the AI service, saving files, full screen). */
self.AurixNative = (() => {
  const live = new Map(), b64 = u => { let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(s); };
  async function line(id, url, key, body, parts) {
    const a = new AbortController(); live.set(id, a); let status = 0, out = '', late = false, t; const alive = () => { clearTimeout(t); t = setTimeout(() => { late = true; a.abort(); }, parts ? 75000 : 300000); };
    try {
      alive(); const r = await fetch(url, { method: body ? 'POST' : 'GET', signal: a.signal, cache: 'no-store', credentials: 'omit', referrerPolicy: 'no-referrer', headers: { ...(key ? { Authorization: 'Bearer ' + key } : {}), ...(body ? { 'Content-Type': 'application/json' } : {}) }, body: body || undefined });
      if (parts && r.status === 200) { const rd = r.body.getReader(); for (;;) { const { done, value } = await rd.read(); if (done) break; alive(); self.aurixPart?.(id, b64(value)); } } else out = b64(new Uint8Array(await r.arrayBuffer())); status = r.status;
    } catch { status = late ? -1 : 0; } finally { clearTimeout(t); }
    if (live.delete(id)) self.aurixHttp?.(id, status, out);
  }
  const box = () => document.getElementById('tm');
  return { web: true, http: (id, u, k, b) => { line(id, u, k, b, false); }, httpStream: (id, u, k, b) => { line(id, u, k, b, true); }, httpStop: id => { const a = live.get(id); live.delete(id); a?.abort(); },
    save: (blob, name) => { const a = document.createElement('a'), u = URL.createObjectURL(blob); a.href = u; a.download = name.replace(/[\\/:*?"<>|]/g, '_'); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 120000); },
    fullscreen: on => { if (on) box().requestFullscreen?.().catch(() => 0); else if (document.fullscreenElement) document.exitFullscreen().catch(() => 0); } };
})();
/* sets are kept in this browser: ask it not to clear them when space runs low */
navigator.storage?.persist?.().catch(() => 0);
if ('serviceWorker' in navigator && location.protocol === 'https:') addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => 0));
