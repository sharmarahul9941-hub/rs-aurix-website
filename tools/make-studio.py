#!/usr/bin/env python3
"""Makes studio/app from the Android app's files. Use: python3 tools/make-studio.py <folder app/src/main/assets of the aurix-studio branch>"""
import sys,shutil,hashlib,pathlib,re
src=pathlib.Path(sys.argv[1]);root=pathlib.Path(__file__).resolve().parent.parent;out=root/'studio/app';icons={p.name:p.read_bytes() for p in out.glob('icon-*.png')} if out.exists() else {}
shutil.rmtree(out,ignore_errors=True);shutil.copytree(src,out)
for n,b in icons.items():(out/n).write_bytes(b)
shutil.copy(root/'tools/studio-web.js',out/'web.js')
def edit(f,L):
    p=out/f;s=p.read_text()
    for a,b,*n in L:
        n=n[0] if n else 1
        if s.count(a)!=n:sys.exit(f'{f}: found {s.count(a)} times, not {n}: {a[:90]}')
        s=s.replace(a,b)
    p.write_text(s)
s=(out/'index.html').read_text();m=re.search(r'<meta name="claude:search"[^>]*>',s)
edit('index.html',[(m[0],'<meta name="robots" content="noindex"><link rel="icon" href="logo.png"><link rel="manifest" href="manifest.webmanifest"><link rel="apple-touch-icon" href="icon-180.png"><meta name="mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-title" content="AURIX Studio"><meta name="theme-color" content="#1d4a38">'),
 ('<script src="cloud.js"></script>','<script src="web.js"></script>\n<script src="cloud.js"></script>'),
 ('<p>With an API key this app reads pages and writes solutions by itself. A key from NaraRouter, OpenRouter, Claude or another router works. It stays only on this phone.</p>','<p>With your own API key, AURIX Studio reads pages and writes solutions by itself. Make a key at <a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener">Google AI Studio</a> and paste it here. OpenRouter and Claude keys also work. The key stays only in this browser.</p>'),
 ('Your pages are sent to the service the key belongs to, and it bills you, so use one you trust.','Your pages go straight to the service the key belongs to, and its limits and charges apply. Do not save a key on a shared computer.')])
edit('native.js',[("status === 401 || status === 403 ? 'bad_key'","status === 401 || status === 403 || (status === 400 && /api key/i.test(m)) ? 'bad_key'"),("/^sk-nry-/.test(k) ? 'nara' :","/^sk-nry-/.test(k) ? 'nara' : /^(AIza|AQ\\.)/.test(k) ? 'gemini' :"),("nara: 'https://router.bynara.id/v1' }","nara: 'https://router.bynara.id/v1', gemini: 'https://generativelanguage.googleapis.com/v1beta/openai' }"),
 ('      if (/bynara\\.id/.test(b)) try {','''      if (/googleapis\\.com/.test(b)) { // Google lists many kinds; the Flash models read pages well and have a free allowance
        const f = l.map(m => String(m.id || '')).filter(i => /^(models\\/)?gemini-[\\d.]+-flash(-lite)?$/.test(i)).sort((a, c) => parseFloat(c.split('gemini-')[1]) - parseFloat(a.split('gemini-')[1]) || a.length - c.length).slice(0, 5); if (!f.length) throw { code: 'no_model' };
        return { base: b, list: f.map((id, i) => ({ id, name: id.replace(/^models\\//, '').replace(/-/g, ' ').replace(/\\b[a-z]/g, c => c.toUpperCase()), free: true, r: 0, t: 0, v: 0, wait: i })) }; }
      if (/bynara\\.id/.test(b)) try {'''),
 ("    const id = N.begin(filename); if (!id) throw { code: 'unavailable' };","    N.save(data, filename); return { status: 'saved' }; const id = N.begin(filename); if (!id) throw { code: 'unavailable' };")])
edit('app.js',[("name + '.ax.json'","name + '.ax'"),("if (NATIVE) Object.assign(COPY, {","if (NATIVE) Object.assign(COPY, { offline: 'The AI service did not answer. Check your internet. If it is fine, this service does not work on a website: use a Google AI Studio or OpenRouter key.',"),
 ("'Saved on this phone.'","'Saved in this browser.'"),("'The phone could not save the file. Check free space.'","'The file could not be saved. Check free space.'"),
 ("if (NATIVE && self.AurixNative.openBoard)","if (self.AurixNative?.openBoard)"),
 ("if (!document.fullscreenElement && !NATIVE && !$('tm').hidden)","if (!document.fullscreenElement && !$('tm').hidden)"),
 ("if (!NATIVE) $('dlAx')","if (!self.AurixNative?.openBoard) $('dlAx')"),("N: NATIVE ? self.AurixNative : null","N: null"),
 ("nara: 'NaraRouter key',","nara: 'NaraRouter key. It does not work on a website, only in the Android app.', gemini: 'Google AI Studio key',"),
 ("    $('setY').disabled = true; say.textContent = 'Checking the key…';","    if (kind === 'nara') { say.textContent = 'NaraRouter does not answer websites, so this key works only in the Android app. Here, use a Google AI Studio or OpenRouter key.'; return; }\n    $('setY').disabled = true; say.textContent = 'Checking the key…';"),
 ("NATIVE.ai.kind(NATIVE.key.get()) === 'nara' ? 3 : 4","NATIVE.ai.kind(NATIVE.key.get()) === 'gemini' ? 2 : 4"),
 ("`This phone reads pages with ${used} now.` : 'The key works. This phone can read pages now.'","`Pages are read with ${used} now.` : 'The key works. Pages can be read now.'"),
 ("if (!x) note('Sign in to Claude to read files.');","if (!x) note('Files cannot be read in this browser.');"),("this app reads pages and writes solutions","AURIX Studio reads pages and writes solutions",0)])
edit('cam.js',[(' Use the AURIX Studio Android app. On a computer, install the DroidCam program and choose',' On a computer, install the DroidCam program and choose'),(' If it stays off, use the AURIX Studio Android app.','')])
# The website copy is for trying: it makes Lecture PPT, Practice Sheet and Solution. Teaching Mode, tests, OMR, the bank and the other formats are only in the Android app.
def cut(s,a,b):
    i=s.find(a);j=s.find(b,i)
    if i<0 or j<0 or s.count(a)!=1:sys.exit('cut: '+a[:80])
    return s[:i]+s[j+len(b):]
s=(out/'index.html').read_text()
for a,b in [('\n  <button data-go="bank">','</button>'),('\n  <button data-go="test"><i class="tl" style="--c:#d63a3a" data-ic="test"></i>Tests','</button>'),('\n  <button id="teach">','</button>'),('<button id="teach2"','</button>'),
 ('\n    <button data-go="test"><i class="tl" style="--c:#d63a3a" data-ic="test"></i><div>','</button>'),('\n    <button data-go="test"><i class="tl" style="--c:#e07a14" data-ic="scan"></i>','</button>'),('\n    <button data-fmt="board">','</button>'),('\n    <button data-fmt="pro">','</button>'),
 ('\n    <button data-go="bank">','</button>'),('\n    <button id="teach3">','</button>'),('\n    <button id="tBoard">','</button>'),('<button id="dlNotes"','</button>')]:s=cut(s,a,b)
(out/'index.html').write_text(s)
edit('index.html',[('    <button id="blank">','    <button data-fmt="sheet"><i class="tl" style="--c:#2766d8" data-ic="sheet"></i><div><b>Practice sheet</b><span>A4 pages from your questions</span></div></button>\n    <button data-fmt="solution"><i class="tl" style="--c:#c99700" data-ic="bulb"></i><div><b>Solutions</b><span>Step by step, ready to print</span></div></button>\n    <button id="blank">'),
 ('<i class="tl" style="--c:#2766d8" data-ic="pen"></i><div><b>Type questions','<i class="tl" style="--c:#12805c" data-ic="pen"></i><div><b>Type questions'),
 ('.fmt{display:grid;grid-template-columns:repeat(4,minmax(0,1fr))','.fmt{display:grid;grid-template-columns:repeat(3,minmax(0,1fr))')])
s=(out/'app.js').read_text();i=s.index('const TABS = {');j=s.index('\n',i);L=s[i:j]
rows=dict(re.findall(r"(\w+): (\[[^\]]*\])",L))
if len(rows)!=7:sys.exit('TABS changed')
rows['sheet']=rows['sheet'].replace("'Q-Sheet'","'Practice Sheet'");rows['lecture']=rows['lecture'].replace('as PowerPoint, PDF or in Teaching Mode','as PowerPoint or PDF')
s=s[:i]+'const TABS = { '+', '.join(f'{k}: {rows[k]}' for k in('lecture','sheet','solution'))+' };'+s[j:]
i=s.index('const FEATS = [');j=s.index('\n',i);rows=re.findall(r"\['(\w+)', '[^\n]*?'\](?=, \[|\];)",s[i:j]);keep=[m for m in re.findall(r"\['\w+', '#\w+', '[^']*', '[^']*'\]",s[i:j]) if re.match(r"\['(scan|notes|users)'",m)]
if len(keep)!=3:sys.exit('FEATS changed')
keep[2:2]=["['sheet', '#2766d8', 'Practice sheets', 'A4 pages, two columns, ready to print']","['bulb', '#c99700', 'Solutions', 'Step by step, in English or Hindi']"]
s=s[:i]+'const FEATS = ['+', '.join(keep)+'];'+s[j:];(out/'app.js').write_text(s)
edit('app.js',[("tab = 'board', page = 0","tab = 'sheet', page = 0"),("bdTab = () => tab === 'lecture' || hasLk() ? 'lecture' : 'board'","bdTab = () => 'lecture'"),
 ("tab = s.kind === 'test' ? 'test' : hasLk() ? 'lecture' : tab === 'test' || tab === 'lecture' ? 'board' : tab;","tab = hasLk() ? 'lecture' : tab === 'lecture' ? 'sheet' : tab;"),
 ("if (tab === 'test' || tab === 'lecture') tab = 'board'","if (tab === 'lecture') tab = 'sheet'",2),
 ("$('teach').onclick = $('teach2').onclick = $('teach3').onclick = openTeach; $('tBoard').onclick = () => { xReset(); tab = bdTab(); page = 0; go('out'); $('dlAx').click(); }; ",""),
 ("function openTeach() {","function openTeach() { return;"),("$('dlNotes').onclick = () => classNotes($('dlMsg'));\n","\n"),("tab = d.tab","tab = TABS[d.tab] ? d.tab : 'sheet'")])
(out/'manifest.webmanifest').write_text('''{"name":"AURIX Studio","short_name":"AURIX Studio","description":"Question pages into lecture slides, practice sheets and solutions.","id":"/studio/app/","start_url":"./","scope":"./","display":"standalone","background_color":"#f4f7f5","theme_color":"#1d4a38","lang":"en",
"icons":[{"src":"icon-192.png","sizes":"192x192","type":"image/png"},{"src":"icon-512.png","sizes":"512x512","type":"image/png"},{"src":"icon-mask.png","sizes":"512x512","type":"image/png","purpose":"maskable"}]}''')
files=sorted(str(p.relative_to(out)) for p in out.rglob('*') if p.is_file() and not re.search(r'nowasm|icon-(512|mask)|index\.html',str(p)))
h=hashlib.sha1(b''.join(p.read_bytes() for p in sorted(out.rglob('*')) if p.is_file())).hexdigest()[:10]
(out/'sw.js').write_text("""// Keeps AURIX Studio working without internet. Every release has its own name, so old and new files never mix.
const V='studio-%s',KEEP=%s;
addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll(KEEP.map(u=>new Request(u,{cache:'reload'})))).then(()=>skipWaiting())));
addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('studio-')&&x!==V).map(x=>caches.delete(x))))));
addEventListener('fetch',e=>{const r=e.request,u=new URL(r.url);if(r.method!=='GET'||u.origin!==location.origin)return;
 e.respondWith(caches.open(V).then(async c=>await c.match(r.mode==='navigate'?'./':r,{ignoreSearch:true})||fetch(r)))});
"""%(h,str(['./']+files).replace("'",'"')))
left=[l for f in('app.js','index.html','cam.js','native.js','outputs.js','lecture.js') for l in re.findall(r'[^\n]{0,60}(?:this phone|claude\.ai|with Claude)[^\n]{0,50}',(out/f).read_text())]
print('made',h,len(files),'files');print('\n'.join(left))
