// Opening animation: the real logo, cut into its own pieces, builds itself. Tap to skip.
const LOGO = {
  tri: [15.52, 3.39, 52.7, 56.9],
  chev: [41.55, 15.52, 24.66, 19.71],
  wing: [63.05, 26.15, 22.53, 34.14],
  R: [39.54, 28.62, 24.54, 24.83],
  S: [50.17, 36.78, 18.45, 22.64],
  A: [10.17, 62.53, 19.43, 12.87],
  U: [28.51, 62.53, 16.49, 12.87],
  R2: [45.52, 62.53, 17.18, 12.87],
  I: [63.16, 62.53, 4.77, 12.87],
  X: [68.33, 62.53, 20.11, 12.87],
  line1: [16.32, 78.68, 10.57, 1.61],
  line2: [74.31, 78.68, 10.69, 1.61],
  tag: [27.3, 77.7, 46.67, 4.2]
};
// the admin logo says ADMIN in place of STUDENT OR PARENT, so its last line has other sizes
const LOGO_ADMIN = {
  line1: [16.32, 78.68, 18.74, 1.61],
  line2: [65.57, 78.68, 19.43, 1.61],
  tag: [37.59, 77.7, 25.46, 4.37]
};
const Splash = {
  done: false,
  play() {
    const el = document.getElementById('splash'), calm = matchMedia('(prefers-reduced-motion: reduce)').matches, W = 'cubic-bezier(.2,.9,.25,1)', POP = 'cubic-bezier(.3,1.7,.5,1)';
    const css = document.createElement('style'); css.textContent = `
#splash .disc{position:relative;width:min(74vw,46vh,340px);aspect-ratio:1}
#splash .face{position:absolute;inset:0;border-radius:50%;background:#fff;overflow:hidden}
#splash .face:after{content:"";position:absolute;inset:1.2%;border-radius:50%;border:2px solid #E2B04A}
#splash img{position:absolute}
#splash .ring{position:absolute;inset:-7%;width:114%;height:114%;overflow:visible;transform:rotate(-90deg)}
#splash .shine{position:absolute;top:-20%;bottom:-20%;left:0;width:34%;background:linear-gradient(90deg,transparent,rgba(255,255,255,.85),transparent);transform:translateX(-160%) rotate(18deg)}
#splash .sp{position:absolute;left:50%;top:50%;width:7px;height:7px;margin:-3.5px;border-radius:50%;background:#E2BC6A;opacity:0}`;
    document.head.append(css);
    const img = Object.entries(TEACHER ? { ...LOGO, ...LOGO_ADMIN } : LOGO).map(([k, [x, y, w, h]]) => `<img data-k="${k}" src="s-${k}.webp" alt="" style="left:${x}%;top:${y}%;width:${w}%;height:${h}%">`).join('');
    el.innerHTML = `<div class="disc"><svg class="ring" viewBox="0 0 114 114"><circle cx="57" cy="57" r="54" fill="none" stroke="#E2BC6A" stroke-width="1.1" pathLength="1" stroke-dasharray="1" stroke-dashoffset="0"/></svg>${'<i class="sp"></i>'.repeat(16)}<div class="face">${img}<div class="shine"></div></div></div>`;
    el.onclick = () => this.end(180);
    Promise.race([Promise.all([...el.querySelectorAll('img')].map(i => i.decode().catch(() => {}))), new Promise(r => setTimeout(r, 1200))]).then(() => {
      if (this.done) return;
      if (calm) return void setTimeout(() => this.end(250), 900);
      const q = s => el.querySelector(s), k = n => q(`[data-k="${n}"]`), go = (e, f, delay, duration, easing = W) => e.animate(f, { delay, duration, easing, fill: 'both' });
      go(q('.face'), [{ transform: 'scale(0) rotate(-40deg)' }, { transform: 'none' }], 0, 620, POP);
      go(q('.ring circle'), [{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], 180, 1100, 'ease-in-out');
      go(k('tri'), [{ clipPath: 'inset(100% 0 0 0)', transform: 'translateY(8%)' }, { clipPath: 'inset(0 0 0 0)', transform: 'none' }], 420, 620);
      go(k('chev'), [{ opacity: 0, transform: 'translateY(-190%)' }, { opacity: 1, transform: 'none' }], 820, 420, POP);
      go(k('wing'), [{ opacity: 0, transform: 'translate(170%,-60%) rotate(70deg)' }, { opacity: 1, transform: 'none' }], 900, 480);
      go(k('R'), [{ opacity: 0, transform: 'translateX(-60%) scale(.4)' }, { opacity: 1, transform: 'none' }], 1080, 420, POP);
      go(k('S'), [{ opacity: 0, transform: 'rotate(-200deg) scale(.1)' }, { opacity: 1, transform: 'none' }], 1200, 520, POP);
      ['A', 'U', 'R2', 'I', 'X'].forEach((n, i) => go(k(n), [{ opacity: 0, transform: 'translateY(130%) rotateX(90deg)' }, { opacity: 1, transform: 'none' }], 1420 + i * 75, 360, POP));
      go(k('line1'), [{ clipPath: 'inset(0 0 0 100%)' }, { clipPath: 'inset(0)' }], 1880, 320); go(k('line2'), [{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0)' }], 1880, 320);
      go(k('tag'), [{ clipPath: 'inset(0 50% 0 50%)', transform: 'scale(1.2)' }, { clipPath: 'inset(0)', transform: 'none' }], 1900, 440);
      const R = q('.disc').offsetWidth * .5; el.querySelectorAll('.sp').forEach((e, i) => { const a = i / 16 * 6.283, r = R * (1.28 + (i % 3) * .13); e.animate([{ opacity: 1, transform: `translate(${Math.cos(a) * R}px,${Math.sin(a) * R}px) scale(1)` }, { opacity: 0, transform: `translate(${Math.cos(a) * r}px,${Math.sin(a) * r}px) scale(.2)` }], { delay: 1640, duration: 640, easing: 'ease-out' }); });
      go(q('.shine'), [{ transform: 'translateX(-160%) rotate(18deg)' }, { transform: 'translateX(420%) rotate(18deg)' }], 2180, 620, 'ease-in-out');
      this.t = setTimeout(() => this.end(380), 2950);
    });
    setTimeout(() => this.end(200), 6000); // never block the app
  },
  end(ms) {
    if (this.done) return; this.done = true; clearTimeout(this.t);
    const el = document.getElementById('splash'); el.style.pointerEvents = 'none';
    el.querySelector('.disc').animate([{ transform: 'none' }, { transform: 'scale(1.5)' }], { duration: ms, easing: 'ease-in', fill: 'forwards' });
    el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: ms, easing: 'ease-in', fill: 'forwards' }); setTimeout(() => el.remove(), ms);
  }
};
