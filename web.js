// What Rahul Sir changes in the Teacher app (More, Website) is kept in Firebase and put into the page here.
// The page already holds the original text, so it is complete even when Firebase cannot be reached.
{
let first=true;
const PAGE=document.currentScript?.dataset.page||'home',HOME=PAGE==='home';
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
// ---- any words and pictures of any page. The Teacher app reads the page in the same way (site.js, WSKIP and wnodes), so keep both alike
const SKIP='script,style,svg,noscript,select,#note,#soc,a[href^="mailto:"]'+(HOME?',.hero h1,.hero h1+p,#teacher .txt .big,#teacher .txt .big+p,#teacher .txt ul,.rh,.won,.src,#book h2,#book .sub,#book .cov,#book ul,.cat,#vids,.tools .tool h3,.tools .tool p,.faq':''),
words=s=>s.trim().replace(/\s+/g,' '),
fold=e=>{while(e&&e!==document.body&&!/^(SECTION|MAIN|HEADER|FOOTER|DIALOG|FORM|LABEL|BUTTON)$/.test(e.tagName)&&!e.textContent.trim()&&!e.querySelector('img')){e.hidden=true;e=e.parentElement}},
alltext=m=>{if(!m||typeof m!=='object')return;const W=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT),L=[];for(let n;n=W.nextNode();)if(!n.parentElement.closest(SKIP)&&Object.hasOwn(m,words(n.nodeValue)))L.push(n);
 for(const n of L){const s=n.nodeValue,v=m[words(s)];if(typeof v!=='string')continue;n.nodeValue=v.trim()?s.match(/^\s*/)[0]+v+s.match(/\s*$/)[0]:'';if(!v.trim())fold(n.parentElement)}},
shot=(i,p)=>{if(!/^data:image\/(webp|png|jpeg);base64,[A-Za-z0-9+/=]+$/.test(p?.u||''))return;const small=i.getBoundingClientRect().width<110||+i.getAttribute('width')<110;i.src=p.u;i.alt='';i.removeAttribute('height');if(small)i.style.objectFit='contain'},
pics=m=>{for(const i of Q('img')){const s=i.getAttribute('src')||'';if(!s||/^data:|ytimg/.test(s)||i.closest('#vids,#teacher figure'))continue;const id=m[new URL(s,location.href).pathname.slice(1)];if(id)photo('i_'+id,id,p=>shot(i,p))}},
// colour sets: the same names of colours as in style.css
COL={green:'#0F3D2E,#0A2A20,#E2B04A,#80590B,#F5F5EC,#E9EBCF,#DEE0CB,#0E2C22',maroon:'#5A1420,#3B0C15,#E9B44C,#8A5310,#FAF4EC,#F6E3CC,#EADCCB,#35101A',purple:'#3A1E6D,#26124B,#F0B93A,#7A5600,#F7F4FB,#E9DFF7,#E2D9EF,#2A1650',teal:'#0B4F5C,#07363F,#F2A541,#8A4D05,#F2F8F8,#D6ECEC,#CFE2E2,#0A3640',dark:'#23272F,#14171C,#F2B632,#7D5700,#F6F5F2,#ECE8DC,#E0DCD0,#1C1F25'},
paint=k=>{const c=COL[k]?.split(',');if(!c)return;['navy','deep','gold','goldt','bg','sel','line','ink'].forEach((n,i)=>document.documentElement.style.setProperty('--'+n,c[i]));document.documentElement.style.setProperty('--pale',c[5]);
 const s=document.createElement('style');s.textContent='#teacher .show{background:var(--navy)}.vid{background:var(--navy)}.cols a .i,#teacher .txt .big,.join .side a .i,.cov span{color:var(--gold)}.bk li,.chips li{border-color:var(--line)}';document.head.append(s);const m=q('meta[name="theme-color"]');if(m)m.content=c[0]},
el=(n,t,c)=>{const e=document.createElement(n);if(t)e.textContent=t;if(c)e.className=c;return e},
// own sections and the order of all sections
place=(add,ord)=>{const J=q('#join');if(!J)return;
 if(add.length){const s=el('style');s.textContent='.xs{display:grid;gap:clamp(24px,5vw,56px);align-items:center}.xs.two{grid-template-columns:repeat(2,minmax(0,1fr))}.xs p{white-space:pre-line;font-size:18px;margin-top:14px;max-width:62ch}.xs ul{list-style:none;padding:0;margin-top:16px}.xs li{position:relative;padding:8px 0 8px 42px;font-size:18px}.xs li::before{content:"✓";position:absolute;left:0;top:8px;width:28px;height:28px;border-radius:50%;background:var(--navy);color:#fff;display:grid;place-items:center;font-size:15px;font-weight:700}.xs .btn{margin-top:22px}.xs img{width:100%;border-radius:22px}@media(max-width:760px){.xs.two{grid-template-columns:minmax(0,1fr)}.xs .btn{width:100%}}';document.head.append(s)}
 for(const x of add){if(!x?.h||!/^x[a-z0-9]+$/.test(x.id||''))continue;const s=el('section','','sec'),w=el('div','','wrap'),g=el('div','','xs'),d=el('div');s.id=x.id;d.append(el('h2',x.h));if(x.p)d.append(el('p',x.p));if(arr(x.li).length){const u=el('ul');for(const l of x.li)u.append(el('li',l));d.append(u)}if(x.b&&(ok(x.u)||/^#[a-z]+$/.test(x.u||''))){const a=el('a',x.b,'btn');a.href=x.u;d.append(a)}g.append(d);if(x.pic){const i=new Image;i.alt='';i.hidden=true;g.append(i);g.classList.add('two');photo('i_'+x.pic,x.pic,p=>{shot(i,p);i.hidden=false})}w.append(g);s.append(w);J.before(s)}
 let S=Q('main section[id]').filter(e=>e!==J);if(ord.length){const at=e=>{const i=ord.indexOf(e.id);return i<0?999:i};S=S.map((e,i)=>[e,at(e),i]).sort((a,b)=>a[1]-b[1]||a[2]-b[2]).map(x=>x[0]);for(const e of S)J.before(e)}
 return S};
const show=w=>{if(w.col)paint(w.col);alltext(w.tx?.[PAGE]);if(w.ln)for(const a of Q('a[href]')){const u=w.ln[a.getAttribute('href')];if(ok(u))a.href=u}if(w.im)pics(w.im);contact(w.con);if(HOME)home(w)};
const contact=c=>{if(!c)return;if(/^\S+@\S+\.\S+$/.test(c.em||''))for(const a of Q('a[href^="mailto:"]')){const o=a.textContent.includes('@');a.href='mailto:'+c.em+(a.href.includes('?')?a.href.slice(a.href.indexOf('?')):'');if(o)lab(a,(q('svg',a)?' ':'')+c.em)}
  if(ok(c.yt))for(const a of Q('a[href^="https://www.youtube.com/@"]'))a.href=c.yt+(a.closest('.more')&&/\/@[\w.-]+$/.test(c.yt)?'?sub_confirmation=1':'');
  q('#soc')?.replaceChildren(...[['tg','Telegram'],['ig','Instagram']].filter(x=>ok(c[x[0]])).map(([k,t])=>{const a=document.createElement('a');a.href=c[k];a.innerHTML='<svg class="i" aria-hidden="true"><use href="#i-'+k+'"/></svg>';a.append(t);return a}))};
const home=w=>{first=!(w.v>=2); // from Teacher app 5.2.7 the forms hold the text of today, so everything saved is meant
 const n=w.note,bar=q('#note');if(n&&n.on&&n.t){bar.hidden=false;const a=q('a',bar);a.textContent=n.t;ok(n.u)||/^#[a-z]+$/.test(n.u||'')?a.href=n.u:a.removeAttribute('href')}else bar.hidden=true;
 if(w.hero){txt(q('.hero h1'),w.hero.h);txt(q('.hero h1+p'),w.hero.p)}
 if(w.me){const t=q('#teacher .txt');txt(q('.big',t),w.me.big);txt(q('.big+p',t),w.me.p);if(!old(w.me.li,x=>x))rows(q('ul',t),arr(w.me.li),(c,x)=>c.textContent=x)}
 if(w.res){txt(q('.rh'),w.res.h);txt(q('.src'),w.res.src);rows(q('.won'),arr(w.res.L),(c,x)=>{const s=q('svg',c),b=document.createElement('b');b.textContent=x.a;c.replaceChildren(s,b,x.b||'')})}
 if(w.book){const b=q('#book');txt(q('h2',b),w.book.h);txt(q('.sub',b),w.book.t);txt(q('.cov b',b),w.book.s);rows(q('ul',b),arr(w.book.li),(c,x)=>c.textContent=x);if(ok(w.book.u))q('.btn',b).href=w.book.u}
 if(arr(w.vids).length){window.appVids=1;window.showVids?.(w.vids.map(x=>({v:(String(x.u).match(/(?:youtu\.be\/|[?&]v=|\/live\/|\/shorts\/|\/embed\/)([\w-]{11})/)||[])[1],n:x.t||'',d:x.d||''})).filter(x=>x.v&&x.n))}
 arr(w.crs).forEach((x,i)=>{const c=Q('.cat')[i];if(!c||!x)return;txt(q('h3',c),x.h);const L=String(x.c||'').split(',').map(y=>y.trim()).filter(Boolean);rows(q('.chips',c),L,(e,y)=>e.textContent=y)});
 if(!old(w.faq,x=>x.q))rows(q('.faq'),w.faq,(c,x,i)=>{c.open=!i;txt(q('summary span',c),x.q);q('summary use',c).setAttribute('href','#i-help');const p=q('p',c);p.textContent=x.a+' ';if(/download/i.test(x.a)){const a=document.createElement('a');a.href='https://rsaurix.live/RS-AURIX-Student.apk';a.textContent='Download the app';p.append(a)}});
 arr(w.tls).forEach((x,i)=>{const c=Q('.tools .tool')[i];if(!c||!x)return;lab(q('h3',c),x.h);txt(q('p',c),x.p)});
 const S=place(arr(w.lay?.add),arr(w.lay?.ord))||[],H=new Set(arr(w.lay?.hide||w.hide));for(const e of Q('main section[id]')){const id=e.id;if(id==='join')continue;e.hidden=H.has(id);if(H.has(id))for(const a of Q('a[href="#'+id+'"]'))(a.closest('.doors li')||a).hidden=true}
 if(w.lay?.ord?.length||w.lay?.add?.length)S.filter(e=>!e.hidden).forEach((e,i)=>{e.style.background=i%2?'var(--bg)':'#fff';e.style.paddingBlock='clamp(48px,7vw,80px)'});
 for(const k of['me','book'])if(w.pic?.[k])photo(k,w.pic[k])
};
const put=(k,p)=>{if(!/^data:image\/(webp|png|jpeg);base64,[A-Za-z0-9+/=]+$/.test(p?.u||''))return;
 if(k==='me')for(const i of Q('#teacher figure img')){i.src=p.u;i.removeAttribute('width');i.removeAttribute('height');i.parentElement.classList.toggle('sq',!p.c)}
 else{const c=q('#book .cov'),i=new Image;i.src=p.u;i.alt='Cover of the book';c.replaceChildren(i);c.classList.add('real');c.removeAttribute('aria-hidden')}};
const photo=async(k,at,use=p=>put(k,p))=>{const key='rsweb_'+k;try{const o=JSON.parse(localStorage[key]||'null');if(o?.at===at)return use(o.p)}catch{}
 try{const p=await(await fetch(DB+'p/'+at+'.json')).json();if(!p)return;use(p);try{localStorage[key]=JSON.stringify({at,p})}catch{}}catch{}};
const read=s=>{try{const w=JSON.parse(s);return w&&typeof w==='object'?w:null}catch{return null}};
let was='';try{was=localStorage.rsweb||'';const w=read(was);if(w)show(w)}catch{}
fetch(DB+'d.json',{cache:'no-store'}).then(r=>r.ok?r.json():undefined).then(d=>{if(d===undefined)return;if(d===null){if(was){try{localStorage.removeItem('rsweb')}catch{}location.reload()}return}if(d===was)return;const w=read(d);if(!w)return;
 try{localStorage.rsweb=d}catch{}
 // a page that already shows an older change starts again, once
 if(was)try{if(!sessionStorage.rswebr){sessionStorage.rswebr=1;return location.reload()}}catch{}
 show(w)}).catch(()=>{}).finally(()=>setTimeout(()=>{try{sessionStorage.removeItem('rswebr')}catch{}},3000));
}
