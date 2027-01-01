/* The teacher's camera on the board in Teaching Mode: a phone through DroidCam, or a webcam on a cable. */
const makeCam = ({ $, esc, toast, get, set, N, say, isOpen, pop, rect }) => {
  const C = { src: 'droid', ip: '', port: 4747, name: '', shape: 'circle', mir: false, l: 0, r: 0, t: 0, b: 0, key: '', kc: '#00b140', tol: 45, x: .76, y: .56, w: .2, rot: 0, want: false, ...(get('aurix-cam') || {}) };
  const keep = () => set('aurix-cam', C), box = $('tmCam'), out = box.querySelector('canvas'), work = document.createElement('canvas'), pic = document.createElement('canvas'), vid = document.createElement('video');
  vid.muted = true; vid.playsInline = true; let run = 0, state = 'off', msg = '', list = [], stat = 0, lastT = -1, picked = false, tried = false;
  const droidOK = () => !!N?.droidStart, usbOK = () => !!N?.usbScan, native = !!N, json = f => { try { return JSON.parse(f()); } catch { return {}; } };
  const tell = (s, m) => { state = s; msg = m || ''; const e = $('cmSt'); if (e) e.textContent = msg; if ($('cmGo')) $('cmGo').textContent = goText(); box.hidden = !(s === 'live' && isOpen()); say(); };
  const goText = () => state === 'off' || state === 'bad' ? 'Connect' : 'Disconnect', fit = s => /^(circle|tri|pent|hex)$/.test(s);
  /* ---- pictures ---- */
  function cut() { let w = pic.width, h = pic.height, x = w * C.l, y = h * C.t; w = Math.max(8, w * (1 - C.l - C.r)); h = Math.max(8, h * (1 - C.t - C.b)); if (fit(C.shape)) { const q = Math.min(w, h); x += (w - q) / 2; y += (h - q) / 2; w = h = q; } return [x, y, w, h]; }
  const aspect = () => { if (fit(C.shape) || !pic.width) return 1; const c = cut(); return c[2] / c[3]; };
  function outline(x, w, h, i) { const r = Math.min(w, h) / 2 - i, cx = w / 2, cy = h / 2; x.beginPath(); if (C.shape === 'circle') x.arc(cx, cy, r, 0, 7); else if (C.shape === 'tri') { x.moveTo(cx, i * 2); x.lineTo(w - i * 1.8, h - i); x.lineTo(i * 1.8, h - i); } else if (fit(C.shape)) { const n = C.shape === 'pent' ? 5 : 6, a0 = n === 5 ? -Math.PI / 2 : 0; for (let k = 0; k < n; k++) x.lineTo(cx + r * Math.cos(a0 + k * 2 * Math.PI / n), cy + r * Math.sin(a0 + k * 2 * Math.PI / n)); } else if (x.roundRect) x.roundRect(i, i, w - 2 * i, h - 2 * i, Math.min(w, h) * .05); else x.rect(i, i, w - 2 * i, h - 2 * i); x.closePath(); }
  function clear(x, w, h) { // takes the colour of the cloth behind the teacher away
    const hex = C.key === 'green' ? '#00b140' : C.key === 'blue' ? '#0047bb' : C.kc, n = parseInt(hex.slice(1), 16), cb = (r, g, b) => -.169 * r - .331 * g + .5 * b, cr = (r, g, b) => .5 * r - .419 * g - .081 * b, kb = cb(n >> 16, n >> 8 & 255, n & 255), kr = cr(n >> 16, n >> 8 & 255, n & 255), t = C.tol * 1.2, im = x.getImageData(0, 0, w, h), d = im.data;
    for (let i = 0; i < d.length; i += 4) { const r = d[i], g = d[i + 1], b = d[i + 2], q = Math.hypot(cb(r, g, b) - kb, cr(r, g, b) - kr); if (q < t) d[i + 3] = 0; else { if (q < t + 18) d[i + 3] = 255 * (q - t) / 18; if (C.key === 'green' && g > r && g > b) d[i + 1] = Math.min(g, Math.max(r, b) + 12); if (C.key === 'blue' && b > r && b > g) d[i + 2] = Math.min(b, Math.max(r, g) + 12); } } x.putImageData(im, 0, 0);
  }
  function draw() {
    if (!pic.width || box.hidden) return; place(); const [sx, sy, sw, sh] = cut(), k = Math.min(2, devicePixelRatio || 1), W = Math.round(Math.min(1100, box.offsetWidth * k)), H = Math.round(W * sh / sw), x = out.getContext('2d'); if (out.width !== W || out.height !== H) { out.width = W; out.height = H; }
    let img = pic, a = [sx, sy, sw, sh]; if (C.key) { work.width = Math.min(480, Math.round(sw)); work.height = Math.max(2, Math.round(work.width * sh / sw)); const z = work.getContext('2d', { willReadFrequently: true }); z.drawImage(pic, ...a, 0, 0, work.width, work.height); clear(z, work.width, work.height); img = work; a = [0, 0, work.width, work.height]; }
    x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, W, H); x.save(); outline(x, W, H, 1); x.clip(); if (C.mir) { x.translate(W, 0); x.scale(-1, 1); } x.drawImage(img, ...a, 0, 0, W, H); x.restore();
    if (!C.key) { const i = Math.max(2, Math.min(W, H) * .012); outline(x, W, H, i); x.lineWidth = i * 2; x.lineJoin = 'round'; x.strokeStyle = '#fff'; x.stroke(); }
  }
  function place() { const r = rect(); if (!r) return; const a = aspect(); let w = C.w * r.w, h = w / a; if (h > r.h * .92) { h = r.h * .92; w = h * a; C.w = w / r.w; } C.x = Math.max(0, Math.min(1 - w / r.w, C.x)); C.y = Math.max(0, Math.min(1 - h / r.h, C.y)); Object.assign(box.style, { left: r.l + C.x * r.w + 'px', top: r.t + C.y * r.h + 'px', width: w + 'px', height: h + 'px', transform: C.rot ? `rotate(${C.rot}deg)` : '' }); }
  function took(img, w, h) { if (pic.width !== w || pic.height !== h) { pic.width = w; pic.height = h; } pic.getContext('2d').drawImage(img, 0, 0); if (state !== 'live') { C.want = true; keep(); tell('live', 'Live'); if (T0) panel(); } draw(); }
  let T0 = false; const panel = () => { if (T0) pop('cam'); };
  /* ---- sources ---- */
  async function pull(path, me) { let seq = 0; while (run === me) { try { const r = await fetch(`${path}?after=${seq}&t=${Date.now()}`, { cache: 'no-store' }), s = +(r.headers.get('X-Frame') || 0); if (r.ok && s !== seq) { seq = s; const b = await createImageBitmap(await r.blob()); if (run === me) took(b, b.width, b.height); b.close(); } else await new Promise(z => setTimeout(z, r.ok ? 5 : 150)); } catch { await new Promise(z => setTimeout(z, 300)); } } }
  function off() { run++; clearInterval(stat); if (vid.srcObject) vid.srcObject.getTracks().forEach(t => { t.onended = null; t.stop(); }); vid.srcObject = null; if (droidOK()) N.droidStop(); if (usbOK()) N.usbStop(); pic.width = pic.height = 0; }
  const fail = (m, quiet) => { off(); tell('bad', m); if (!quiet && !$('cmSt')) toast(m); };
  function droid() {
    const ip = C.ip.trim(); if (!droidOK()) return tell('bad', DROIDWEB); if (!/^\d{1,3}(\.\d{1,3}){3}$/.test(ip)) return tell('bad', 'Type the WiFi IP that the DroidCam app shows, such as 192.168.1.5');
    off(); const me = run; tell('wait', 'Connecting… Keep the DroidCam app open on the phone.'); if (!N.droidStart(ip, +C.port || 4747)) return fail('The IP or the port is not right. Copy both from the DroidCam app.');
    pull('/cam/droid', me); stat = setInterval(() => { const j = json(() => N.droidStatus()); if (j.state === 'live' && state === 'live') tell('live', `Live, ${j.fps} pictures a second`); else if (j.state !== 'live') tell('wait', j.err === 'busy' ? 'DroidCam is in use by another device. Disconnect it there.' : j.err ? 'Phone not found. Check the IP and port, and that both are on the same Wi-Fi.' : 'Connecting… Keep the DroidCam app open on the phone.'); }, 1000);
  }
  const DROIDWEB = 'A web page cannot reach DroidCam by its IP. On a computer, install the DroidCam program and choose it under Wired webcam.';
  const BAD = { camperm: 'The camera permission is off. Allow it in Settings, Apps, AURIX Studio, Permissions. Then press Connect.', denied: 'USB permission was not given. Press Connect again and choose OK.', busy: 'Another app is using this camera. Close it and press Connect.', open: 'The camera was found but did not open. Unplug it, plug it in again and press Connect.', nopicture: 'The camera sends no picture. It may need more power: try a USB hub with its own power, or another cable.', unplugged: 'The webcam was unplugged.', none: 'The webcam is not found any more. Check the cable.' };
  async function look() { // the cameras that can be chosen
    let web = []; try { web = (await navigator.mediaDevices.enumerateDevices()).filter(d => d.kind === 'videoinput'); } catch { /* no camera support */ }
    const s = usbOK() ? json(() => N.usbScan()) : {}; if (native) web = web.filter(d => (s.ext || []).includes((/^camera2?\s*(\d+)/i.exec(d.label) || [])[1]) || /external|usb|uvc|webcam/i.test(d.label));
    list = native ? Array.from({ length: Math.max(web.length, (s.cams || []).length) }, (_, i) => ({ name: s.cams?.[i]?.name || web[i]?.label || 'USB camera', dev: s.cams?.[i]?.dev || '', id: web[i]?.deviceId || '' })) : web.map((d, i) => ({ name: d.label || 'Camera ' + (i + 1), id: d.deviceId, dev: '' })); return s;
  }
  const stream = async id => { const s = await navigator.mediaDevices.getUserMedia({ video: { ...(id ? { deviceId: { exact: id } } : {}), width: { ideal: 1280 }, height: { ideal: 720 } } }); return s; };
  function watch(s, me) { vid.srcObject = s; vid.play().catch(() => 0); s.getVideoTracks()[0].onended = () => { if (run === me) fail(BAD.unplugged); }; lastT = -1; const f = () => { if (run !== me) return; if (vid.readyState >= 2 && vid.videoWidth && vid.currentTime !== lastT) { lastT = vid.currentTime; took(vid, vid.videoWidth, vid.videoHeight); } requestAnimationFrame(f); }; f(); }
  function usb(d, me) {
    tell('wait', `Starting ${d.name}…`); if (!N.usbStart(d.dev)) return fail(BAD.open); pull('/cam/usb', me);
    stat = setInterval(() => { const j = json(() => N.usbStatus()); if (run !== me) return; if (j.state === 'error') return fail(BAD[j.err] || BAD.open); if (j.state === 'live' && state === 'live') tell('live', `Live, ${d.name}, ${j.w}×${j.h}`); else if (state !== 'live') tell('wait', j.state === 'camperm' ? 'Allow the camera permission…' : j.state === 'usbperm' ? 'Allow AURIX Studio to use the USB camera…' : `Starting ${d.name}…`); }, 600);
  }
  async function wired() {
    off(); const me = run; tell('wait', 'Looking for the webcam…'); let s = await look(); if (run !== me) return;
    if (native && (s.ext || []).length && !list.some(d => d.id)) { try { (await stream()).getTracks().forEach(t => t.stop()); } catch { /* USB is tried below */ } s = await look(); if (run !== me) return; }
    const d = list.find(z => z.name === C.name) || list[0];
    if (!d) return fail(!native ? 'No camera found. Check the cable.' : s.host === false ? 'This device cannot use a wired webcam: it has no USB host (OTG) support.' : (s.other || []).length ? `USB found: ${s.other.join(', ')}, but no webcam in it. Check that it is a standard USB webcam.` : 'Nothing is on the USB port. Check the OTG adapter and the cable, and turn on OTG in Settings if your device has that switch.');
    if (d.id || !native) try { const t = await stream(d.id); if (run !== me) return t.getTracks().forEach(z => z.stop()); if (!native && !d.id) await look(); watch(t, me); if (!native) { await look(); const n = t.getVideoTracks()[0].label; if (n) C.name = n; } if (T0) panel(); return; }
    catch (e) { if (run !== me) return; if (!d.dev) return fail(e?.name === 'NotAllowedError' ? 'The camera is not allowed here. Allow the camera for this page and press Connect.' : e?.name === 'NotReadableError' ? BAD.busy : BAD.open); }
    usb(d, me);
  }
  const start = () => { tried = true; return C.src === 'droid' ? droid() : wired(); };
  /* something was plugged in or pulled out */
  self.aurixUsb = k => setTimeout(() => { if (!isOpen() || C.src !== 'wired') return; if (k === 'on' && state !== 'live' && state !== 'wait' && (C.want || T0)) start(); }, 700);
  /* ---- moving it on the board ---- */
  const F = new Map(); let g = null; const on = y => { picked = y; box.classList.toggle('on', y); };
  const grab = () => { const r = box.getBoundingClientRect(), p = [...F.values()], cx = r.left + r.width / 2, cy = r.top + r.height / 2; g = { ...g, x0: C.x, y0: C.y, w0: C.w, h: box.offsetHeight / rect().h, cx, cy, p: p.map(z => [...z]), d: Math.max(12, p.length > 1 ? Math.hypot(p[0][0] - p[1][0], p[0][1] - p[1][1]) : Math.hypot(p[0][0] - cx, p[0][1] - cy)) }; };
  box.addEventListener('pointerdown', e => { if (e.button > 0) return; e.preventDefault(); e.stopPropagation(); box.setPointerCapture(e.pointerId); F.set(e.pointerId, [e.clientX, e.clientY]); if (F.size === 1) g = { size: !!e.target.closest('i'), moved: false }; if (F.size <= 2) grab(); });
  box.addEventListener('pointermove', e => { if (!F.has(e.pointerId) || !g) return; F.set(e.pointerId, [e.clientX, e.clientY]); const p = [...F.values()], r = rect(), dx = p[0][0] - g.p[0][0], dy = p[0][1] - g.p[0][1]; if (!g.moved && Math.hypot(dx, dy) < 6 && p.length < 2) return; g.moved = true;
    if (p.length > 1 || g.size) { const d = p.length > 1 ? Math.hypot(p[0][0] - p[1][0], p[0][1] - p[1][1]) : Math.hypot(p[0][0] - g.cx, p[0][1] - g.cy), w = Math.max(.07, Math.min(.95, g.w0 * d / g.d)), k = w / g.w0; C.w = w; C.x = g.x0 + (g.w0 - w) / 2; C.y = g.y0 + g.h * (1 - k) / 2; } else { C.x = g.x0 + dx / r.w; C.y = g.y0 + dy / r.h; } place(); if (p.length > 1 || g.size) draw(); });
  const up = e => { if (!F.delete(e.pointerId)) return; if (F.size) { g.size = false; return grab(); } if (g && !g.moved && e.type === 'pointerup') { picked ? pop('') : pop('camlook'); } else keep(); g = null; }; box.addEventListener('pointerup', up); box.addEventListener('pointercancel', up);
  document.addEventListener('visibilitychange', () => { if (!isOpen()) return; if (document.hidden) { if (state === 'live' || state === 'wait') { off(); tell('off', ''); } } else if (C.want && state === 'off') start(); });
  /* ---- the two panels ---- */
  const seg = (m, v, i, t, on) => `<button data-m="${m}" data-v="${v}" aria-pressed="${on}">${ic(i)}${t}</button>`, rg = (id, t, v, a, z) => `<label class="rg"><span>${t}</span><input type="range" id="${id}" min="${a}" max="${z}" value="${v}"><output>${v}</output></label>`;
  return {
    live: () => state === 'live',
    html(k) {
      if (k === 'cam') return `<b>Webcam</b><div class="seg">${seg('camsrc', 'droid', 'phone', 'DroidCam', C.src === 'droid')}${seg('camsrc', 'wired', 'usb', 'Wired webcam', C.src === 'wired')}</div>${C.src === 'droid' ? `<p>${droidOK() ? 'Open the DroidCam app on your phone and type the WiFi IP and port it shows. Phone and board must be on the same Wi-Fi or hotspot.' : DROIDWEB}</p>${droidOK() ? `<div class="ipr"><label class="fx">WiFi IP<input id="cmIp" inputmode="decimal" autocomplete="off" placeholder="192.168.1.5" value="${esc(C.ip)}"></label><label class="fx">Port<input id="cmPort" inputmode="numeric" autocomplete="off" value="${esc(String(C.port))}"></label></div>` : ''}` : `<p>${native ? 'Plug the USB webcam into this phone, tablet or panel. A phone or tablet needs an OTG adapter.' : 'Plug the webcam into this computer.'}</p>${list.length > 1 ? `<select id="cmSel" aria-label="Camera">${list.map(d => `<option${d.name === C.name ? ' selected' : ''}>${esc(d.name)}</option>`).join('')}</select>` : ''}`}${C.src === 'droid' && !droidOK() ? '' : `<button class="big" id="cmGo" data-m="camgo">${goText()}</button><p id="cmSt" role="status">${esc(msg)}</p>`}${state === 'live' ? `<button data-m="camlook">${ic('sliders')}Shape, crop and background</button>` : ''}`;
      return `<b>Shape</b><div class="shp">${[['circle', 'circle', 'Circle'], ['full', 'rect', 'Full'], ['hex', 'hex', 'Hexagon'], ['pent', 'pent', 'Pentagon'], ['tri', 'tri', 'Triangle']].map(([v, i, t]) => seg('camshape', v, i, t, C.shape === v)).join('')}${seg('cammir', '', 'mirror', 'Mirror', C.mir)}</div><b>Size and turn</b>${rg('cmW', 'Size', Math.round(C.w * 100), 7, 95)}${rg('cmRot', 'Turn', C.rot, -180, 180)}<b>Crop</b>${rg('cm_l', 'Left', Math.round(C.l * 100), 0, 45)}${rg('cm_r', 'Right', Math.round(C.r * 100), 0, 45)}${rg('cm_t', 'Top', Math.round(C.t * 100), 0, 45)}${rg('cm_b', 'Bottom', Math.round(C.b * 100), 0, 45)}<b>Remove the cloth behind me</b><div class="shp">${[['', 'x', 'Off'], ['green', 'img', 'Green'], ['blue', 'img', 'Blue'], ['own', 'palette', 'Other']].map(([v, i, t]) => seg('camkey', v, i, t, C.key === v)).join('')}</div>${C.key === 'own' ? `<label class="rg"><span>Colour</span><input type="color" id="cmKc" value="${C.kc}"></label>` : ''}${C.key ? rg('cmTol', 'Strength', C.tol, 10, 110) : ''}<div class="seg"><button data-m="cam">${ic('webcam')}Setup</button><button data-m="camhide">${ic('x')}Turn off</button></div>`;
    },
    shown(k) { T0 = k === 'cam'; on(k === 'camlook'); const b = $('tmPop'); if (/^cam/.test(k)) { const left = state === 'live' && C.x + C.w / 2 > .5; b.classList.toggle('lf', left); b.classList.toggle('rt', state === 'live' && !left); if (k === 'cam' && C.src === 'wired' && state === 'off') look().then(() => { if (T0 && list.length > 1 && !$('cmSel')) pop('cam'); }); } else b.classList.remove('lf', 'rt'); },
    act(m, b) {
      const v = b.dataset.v; if (m === 'cam') return 0;
      if (m === 'camsrc') { if (v !== C.src) { off(); C.src = v; C.want = false; keep(); state = 'off'; tell('off', ''); } return pop('cam'); }
      if (m === 'camgo') { if (state === 'live' || state === 'wait') { off(); C.want = false; keep(); tell('off', 'Disconnected'); return pop('cam'); } return start(); }
      if (m === 'camlook') return pop('camlook'); if (m === 'camhide') { off(); C.want = false; keep(); tell('off', ''); return pop(''); }
      const y = $('tmPop').scrollTop; if (m === 'camshape') C.shape = v; if (m === 'cammir') C.mir = !C.mir; if (m === 'camkey') C.key = v; keep(); draw(); pop('camlook'); $('tmPop').scrollTop = y;
    },
    input(e) {
      const k = e.target.id, v = e.target.value, o = e.target.parentElement.querySelector('output'); if (k === 'cmIp') C.ip = v.trim().replace(/,/g, '.'); else if (k === 'cmPort') C.port = v.trim(); else if (k === 'cmSel') { C.name = v; keep(); if (e.type === 'change' && state !== 'off') start(); return; }
      else if (k === 'cmKc') C.kc = v; else { let n = +v; if (k === 'cmW') { const r = rect(), h = box.offsetHeight / r.h, w = n / 100, f = w / C.w; C.x += (C.w - w) / 2; C.y += h * (1 - f) / 2; C.w = w; } if (k === 'cmRot') { const s = Math.round(n / 90) * 90; if (Math.abs(n - s) < 6) n = s; C.rot = n; } if (k === 'cmTol') C.tol = n; if (/^cm_/.test(k)) C[k[3]] = n / 100; if (o) o.textContent = n; } keep(); draw(); },
    enter: () => start(), fit: () => { place(); draw(); },
    open() { state = 'off'; msg = ''; box.hidden = true; if (C.want) start(); }, close() { off(); state = 'off'; msg = ''; box.hidden = true; on(false); }
  };
};
