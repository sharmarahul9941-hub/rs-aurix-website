#!/usr/bin/env python3
"""Makes learn/ (the student app in the browser) from the Android app's files.
Use: python3 tools/make-learn.py <folder app/src of the rs-aurix branch>"""
import sys,shutil,hashlib,pathlib,json
src=pathlib.Path(sys.argv[1]);root=pathlib.Path(__file__).resolve().parent.parent;out=root/'learn'
icons={p.name:p.read_bytes() for p in out.glob('icon-*.png')} if out.exists() else {}
shutil.rmtree(out,ignore_errors=True);shutil.copytree(src/'main/assets',out);(out/'flavor.js').write_text('const TEACHER = false;\n')
for n,b in icons.items():(out/n).write_bytes(b)
js=(root/'tools/learn-web.js').read_text();a,b=js.split('//--web1\n');(out/'web0.js').write_text(a.replace('//--web0\n',''));(out/'web1.js').write_text(b);shutil.copy(root/'tools/learn.css',out/'web.css')
def edit(f,L):
    p=out/f;s=p.read_text()
    for a,b,*n in L:
        n=n[0] if n else 1
        if s.count(a)!=n:sys.exit(f'{f}: found {s.count(a)} times, not {n}: {a[:90]}')
        s=s.replace(a,b)
    p.write_text(s)
gone='\n'.join(f'<script src="{n}.js"></script>' for n in ('teacher','institute','coach','desk','mock','golive','site','bell','chap'))
Y='&origin=https://app.rsaurix.local'
import re;p=out/'index.html';s,n=re.subn(r'RS AURIX, version [\d.]+<br>','RS AURIX<br>',p.read_text());p.write_text(s)
if n!=1:sys.exit('version line changed')
edit('index.html',[('<title>RS AURIX</title>','<title>RS AURIX: student login</title>\n<meta name="description" content="Log in to RS AURIX to watch your batch lectures, read notes, take tests and ask doubts on a computer, iPhone or iPad."><meta name="theme-color" content="#F7F3E9"><link rel="icon" href="../rs-icon.png"><link rel="manifest" href="manifest.webmanifest"><link rel="apple-touch-icon" href="icon-180.png"><meta name="mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-title" content="RS AURIX">'),
 ('</style>\n</head>','</style>\n<link rel="stylesheet" href="web.css">\n</head>'),
 ('<script src="flavor.js">','<script src="web0.js"></script><script src="flavor.js">'),(gone,'<script src="web1.js"></script>'),
 ("const native = o => { try { return prompt('rsx', JSON.stringify(o)) || ''; } catch (e) { return ''; } };","const native = o => { try { return webNative(o) || ''; } catch (e) { return ''; } };"),
 ("'delme'].includes(c.p) && onTab()","'delme'].includes(c.p) && (onTab() || WIDE.matches && !!S.role && c.p !== 'quiz')"),("here = ['thome', 'phome'].includes(c.p) ? 'home' : c.p,","here = ['thome', 'phome'].includes(c.p) ? 'home' : onTab() ? c.p : stack[1]?.p,"),
 (Y,"&origin=${location.origin}"),("'Same as phone'","'Same as device'",3),("Phone storage is full. This was not saved.","Storage of this browser is full. This was not saved."),
 ("${TEACHER ? '' : li('Class reminders', noteState() === 'on' ? 'On' : 'Off. Tap to turn on', 'noteon')}",''),
 ('JEE Mathematics with Rahul Sir','Learn with Rahul Sir'),
 ('Your saved questions and results on this phone will be deleted.','Your saved questions in this browser will be deleted.')])
edit('plus.js',[(Y,"&origin=${location.origin}"),("from the RS AURIX app.</p>","on RS AURIX.</p>")])
edit('extra.js',[('Your account is open on another phone','Your account is open on another device'),('One account works on one phone at a time. If you use it here, it closes on the other phone.','One account works on one device at a time. If you use it here, it closes on the other one. You can switch any time.'),('Use on this phone','Use on this device'),('Check the time on your phone.','Check the time on your device.')])
(out/'manifest.webmanifest').write_text(json.dumps({"name":"RS AURIX","short_name":"RS AURIX","description":"Batches, lectures, notes and tests of RS AURIX","id":"/learn/","start_url":"./","scope":"./","display":"standalone","background_color":"#0A1022","theme_color":"#F7F3E9","lang":"en","icons":[{"src":f"icon-{s}.png","sizes":f"{s}x{s}","type":"image/png"} for s in (192,512)]}))
files=sorted(p.relative_to(out).as_posix() for p in out.rglob('*') if p.is_file());h=hashlib.sha256()
for f in files:h.update(f.encode()+(out/f).read_bytes())
(out/'sw.js').write_text("""// Opens fast and without internet. Every release has its own name, so old and new files never mix.
const V='learn-%s',KEEP=%s;
addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll(KEEP.map(u=>new Request(u,{cache:'reload'})))).then(()=>skipWaiting())));
addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('learn-')&&x!==V).map(x=>caches.delete(x))))));
addEventListener('fetch',e=>{const r=e.request,u=new URL(r.url);if(r.method!=='GET'||u.origin!==location.origin)return;
 e.respondWith(caches.open(V).then(async c=>await c.match(r.mode==='navigate'?'./':r,{ignoreSearch:true})||fetch(r)))});
"""%(h.hexdigest()[:10],json.dumps(['./']+[f for f in files if f!='index.html'])))
print('learn/ made,',len(files),'files')
