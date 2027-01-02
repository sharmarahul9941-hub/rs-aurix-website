// Opening animation: the real logo, cut into its own pieces, builds itself. Tap to skip.
const LOGO = {
  tri: [18.12, 3.57, 48.08, 56.52],
  chev: [43.16, 16.71, 21.47, 19.74],
  wing: [64.25, 29.31, 16.82, 30.72],
  R: [39.64, 29.75, 22.12, 23.74],
  S: [49.49, 38.02, 16.77, 21.31],
  A: [13.30, 63.17, 16.93, 11.14],
  U: [29.85, 63.17, 15.04, 11.14],
  R2: [46.24, 63.17, 15.31, 11.14],
  I: [62.90, 63.17, 3.52, 11.14],
  X: [68.04, 63.17, 16.55, 11.14],
  line1: [15.09, 79.02, 16.39, 1.08],
  line2: [67.44, 79.02, 17.52, 1.08],
  by: [33.42, 77.83, 32.50, 3.35],
  way: [22.93, 83.45, 54.25, 4.06]
};
const Splash = {
  done: false,
  play() {
    const el = document.getElementById('splash'), calm = matchMedia('(prefers-reduced-motion: reduce)').matches, W = 'cubic-bezier(.2,.9,.25,1)', POP = 'cubic-bezier(.3,1.7,.5,1)';
    const css = document.createElement('style'); css.textContent = `
#splash .disc{position:relative;width:min(74vw,46vh,340px);aspect-ratio:1}
#splash .face{position:absolute;inset:0;border-radius:50%;background:#EEEDE8;overflow:hidden}
#splash .face:after{content:"";position:absolute;inset:1.2%;border-radius:50%;border:1.5px solid #0B0B0B;opacity:.85}
#splash img{position:absolute}
#splash .ring{position:absolute;inset:-7%;width:114%;height:114%;overflow:visible;transform:rotate(-90deg)}
#splash .shine{position:absolute;top:-20%;bottom:-20%;left:0;width:34%;background:linear-gradient(90deg,transparent,rgba(255,255,255,.85),transparent);transform:translateX(-160%) rotate(18deg)}
#splash .sp{position:absolute;left:50%;top:50%;width:7px;height:7px;margin:-3.5px;border-radius:50%;background:#E2BC6A;opacity:0}
#splash .who{color:#E2BC6A;font-weight:600;font-size:17px;letter-spacing:.34em;text-indent:.34em;height:24px}`;
    document.head.append(css);
    const img = Object.entries(LOGO).map(([k, [x, y, w, h]]) => `<img data-k="${k}" src="s-${k}.webp" alt="" style="left:${x}%;top:${y}%;width:${w}%;height:${h}%">`).join('');
    el.innerHTML = `<div class="disc"><svg class="ring" viewBox="0 0 114 114"><circle cx="57" cy="57" r="54" fill="none" stroke="#E2BC6A" stroke-width="1.1" pathLength="1" stroke-dasharray="1" stroke-dashoffset="0"/></svg>${'<i class="sp"></i>'.repeat(16)}<div class="face">${img}<div class="shine"></div></div></div><div class="who">${TEACHER ? 'ADMIN' : ''}</div>`;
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
      go(k('by'), [{ opacity: 0 }, { opacity: 1 }], 1900, 300); go(k('way'), [{ opacity: 0, transform: 'scaleX(1.18)' }, { opacity: 1, transform: 'none' }], 1980, 340);
      go(q('.who'), [{ opacity: 0, letterSpacing: '.8em' }, { opacity: 1, letterSpacing: '.34em' }], 1900, 420);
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
