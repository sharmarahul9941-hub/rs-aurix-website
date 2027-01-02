// What Rahul Sir changes in the Teacher app (More, Website) is kept in Firebase and put into the page here.
// The page already holds the original text, so it is complete even when Firebase cannot be reached.
{
let first=true;
const DB='https://rs-aurix-default-rtdb.asia-southeast1.firebasedatabase.app/rsaurix/web/',
q=(s,r=document)=>r.querySelector(s),Q=(s,r=document)=>[...r.querySelectorAll(s)],
ok=u=>/^https:\/\/[^\s"'<>]+$/i.test(u||''),arr=x=>Array.isArray(x)?x:[],
// the first wording of the page: the Teacher app may still send it along with a real change, so it never replaces the new text
OLD=new Set(["Learn maths live, practise it daily", "Classes, recorded lectures, tests and doubts with Rahul Sir, all inside one app.", "Mentor of JEE Advanced AIR 2784 and NDA AIR 5", "Author of Fundamental Book on Basic Mathematics and founder of RS AURIX. He takes the live classes himself.", "Author of Fundamental Book on Basic Mathematics. He takes the live classes himself.", "Mathematics Faculty at Physics Wallah (PW)", "5+ years of teaching experience, JEE and NDA", "Concepts first, with clear handwritten notes", "Founder of RS AURIX and AURIX Projects", "From his classroom teaching at coaching institutes, not from RS AURIX batches. RS AURIX is his own platform and is not a part of PW.", "School maths", "JEE maths", "How do I get the app?", "Is there an app for iPhone?", "What if I miss a live class?", "How do I ask a doubt?", "Can my parents follow my progress?"]),old=(L,f)=>arr(L).every(x=>first&&OLD.has(f(x))),
txt=(e,t)=>{if(e&&typeof t==='string'&&t.trim()&&!(first&&OLD.has(t.trim())))e.textContent=t},
// a link or button keeps its icon, only the words change
lab=(e,t)=>{if(!e||typeof t!=='string'||!t.trim())return;for(const n of[...e.childNodes])if(n.nodeType===3)n.remove();e.append(t)},
// makes as many rows as the list has, each one a copy of an old row
rows=(box,L,fill)=>{const o=[...box.children];if(!o.length||!L.length)return;box.replaceChildren(...L.map((x,i)=>{const c=o[i%o.length].cloneNode(true);fill(c,x,i);return c}))};
const show=w=>{first=!(w.v>=2); // from Teacher app 5.2.7 the forms hold the text of today, so everything saved is meant
 const n=w.note,bar=q('#note');if(n&&n.on&&n.t){bar.hidden=false;const a=q('a',bar);a.textContent=n.t;ok(n.u)||/^#[a-z]+$/.test(n.u||'')?a.href=n.u:a.removeAttribute('href')}else bar.hidden=true;
 if(w.hero){txt(q('.hero h1'),w.hero.h);txt(q('.hero h1+p'),w.hero.p)}
 if(w.me){const t=q('#teacher .txt');txt(q('.big',t),w.me.big);txt(q('.big+p',t),w.me.p);if(!old(w.me.li,x=>x))rows(q('ul',t),arr(w.me.li),(c,x)=>c.textContent=x)}
 if(w.res){txt(q('.rh'),w.res.h);txt(q('.src'),w.res.src);rows(q('.won'),arr(w.res.L),(c,x)=>{const s=q('svg',c),b=document.createElement('b');b.textContent=x.a;c.replaceChildren(s,b,x.b||'')})}
 if(w.book){const b=q('#book');txt(q('h2',b),w.book.h);txt(q('.sub',b),w.book.t);txt(q('.cov b',b),w.book.s);rows(q('ul',b),arr(w.book.li),(c,x)=>c.textContent=x);if(ok(w.book.u))q('.btn',b).href=w.book.u}
 if(arr(w.vids).length){window.appVids=1;window.showVids?.(w.vids.map(x=>({v:(String(x.u).match(/(?:youtu\.be\/|[?&]v=|\/live\/|\/shorts\/|\/embed\/)([\w-]{11})/)||[])[1],n:x.t||'',d:x.d||''})).filter(x=>x.v&&x.n))}
 arr(w.crs).forEach((x,i)=>{const c=Q('.cat')[i];if(!c||!x)return;txt(q('h3',c),x.h);const L=String(x.c||'').split(',').map(y=>y.trim()).filter(Boolean);rows(q('.chips',c),L,(e,y)=>e.textContent=y)});
 if(!old(w.faq,x=>x.q))rows(q('.faq'),w.faq,(c,x,i)=>{c.open=!i;txt(q('summary span',c),x.q);q('summary use',c).setAttribute('href','#i-help');const p=q('p',c);p.textContent=x.a+' ';if(/download/i.test(x.a)){const a=document.createElement('a');a.href='https://rsaurix.live/RS-AURIX-Student.apk';a.textContent='Download the app';p.append(a)}});
 arr(w.tls).forEach((x,i)=>{const c=Q('.tools .tool')[i];if(!c||!x)return;lab(q('h3',c),x.h);txt(q('p',c),x.p)});
 const c=w.con;if(c){if(/^\S+@\S+\.\S+$/.test(c.em||''))for(const a of Q('a[href^="mailto:"]')){a.href='mailto:'+c.em;lab(a,' '+c.em)}
  if(ok(c.yt)){for(const a of Q('a[href^="https://www.youtube.com/@"]'))a.href=c.yt+(a.closest('.more')&&/\/@[\w.-]+$/.test(c.yt)?'?sub_confirmation=1':'')}
  q('#soc').replaceChildren(...[['tg','Telegram'],['ig','Instagram']].filter(x=>ok(c[x[0]])).map(([k,t])=>{const a=document.createElement('a');a.href=c[k];a.innerHTML='<svg class="i" aria-hidden="true"><use href="#i-'+k+'"/></svg>';a.append(t);return a}))}
 const H=new Set(arr(w.hide));for(const e of Q('main section[id]')){const id=e.id;if(id==='join'||id==='app')continue;e.hidden=H.has(id);for(const a of Q('a[href="#'+id+'"]'))(a.closest('.doors li')||a).hidden=H.has(id)}
 for(const k of['me','book'])if(w.pic?.[k])photo(k,w.pic[k])
};
const put=(k,p)=>{if(!/^data:image\/(webp|png|jpeg);base64,[A-Za-z0-9+/=]+$/.test(p?.u||''))return;
 if(k==='me')for(const i of Q('#teacher figure img')){i.src=p.u;i.removeAttribute('width');i.removeAttribute('height');i.parentElement.classList.toggle('sq',!p.c)}
 else{const c=q('#book .cov'),i=new Image;i.src=p.u;i.alt='Cover of the book';c.replaceChildren(i);c.classList.add('real');c.removeAttribute('aria-hidden')}};
const photo=async(k,at)=>{const key='rsweb_'+k;try{const o=JSON.parse(localStorage[key]||'null');if(o?.at===at)return put(k,o.p)}catch{}
 try{const p=await(await fetch(DB+'p/'+at+'.json')).json();if(!p)return;put(k,p);try{localStorage[key]=JSON.stringify({at,p})}catch{}}catch{}};
const read=s=>{try{const w=JSON.parse(s);return w&&typeof w==='object'?w:null}catch{return null}};
let was='';try{was=localStorage.rsweb||'';const w=read(was);if(w)show(w)}catch{}
fetch(DB+'d.json',{cache:'no-store'}).then(r=>r.ok?r.json():undefined).then(d=>{if(d===undefined)return;if(d===null){if(was){try{localStorage.removeItem('rsweb')}catch{}location.reload()}return}if(d===was)return;const w=read(d);if(!w)return;
 try{localStorage.rsweb=d}catch{}
 // a page that already shows an older change starts again, once
 if(was)try{if(!sessionStorage.rswebr){sessionStorage.rswebr=1;return location.reload()}}catch{}
 show(w)}).catch(()=>{}).finally(()=>setTimeout(()=>{try{sessionStorage.removeItem('rswebr')}catch{}},3000));
}
