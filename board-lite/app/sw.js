// Keeps AURIX Board Lite working without internet.
// The page itself is asked for from the internet first, so an update shows on the next opening.
const V='blite-1',KEEP=['./','lib/jspdf.umd.min.js','lib/jszip.min.js','lib/pptxgen.bundle.js','pdfjs/pdf.min.js','pdfjs/pdf.worker.min.js','manifest.webmanifest','icon-180.png','icon-192.png'];
addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll(KEEP)).then(()=>skipWaiting())));
addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('blite-')&&x!==V).map(x=>caches.delete(x)))).then(()=>clients.claim())));
const page=async r=>{const c=await caches.open(V),old=await c.match('./');
 const net=fetch(r,{cache:'no-cache'}).then(x=>{if(x.ok&&!x.redirected)c.put('./',x.clone());return x});
 if(!old)return net;
 // a weak network should not keep the teacher waiting
 return Promise.race([net.then(x=>x.ok?x:old),new Promise(q=>setTimeout(()=>q(old),4000))]).catch(()=>old)};
addEventListener('fetch',e=>{const r=e.request,u=new URL(r.url);if(r.method!=='GET')return;
 if(r.mode==='navigate')return e.respondWith(page(r));
 const font=/^fonts\.(googleapis|gstatic)\.com$/.test(u.host);if(u.origin!==location.origin&&!font)return;
 e.respondWith(caches.open(V).then(async c=>{const m=await c.match(r);if(m)return m;const x=await fetch(r);if(x.ok||x.type==='opaque')c.put(r,x.clone());return x}))});
