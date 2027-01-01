/* LaTeX -> native PowerPoint equations (OMML), read from KaTeX's MathML. */
const OMML = (() => {
  const x = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const BIG = /^[∑∫∏∬∭∮⋃⋂]$/, ACC = { '⃗': '\u20d7', '→': '\u20d7', '^': '\u0302', 'ˆ': '\u0302', '~': '\u0303', '˜': '\u0303', '˙': '\u0307', '¨': '\u0308', 'ˉ': '\u0305' };
  function from(tex, size, color) {
    try {
      const d = document.createElement('div');
      d.innerHTML = katex.renderToString('\\displaystyle ' + tex, { throwOnError: true, strict: false, trust: false, output: 'mathml' });
      const root = d.querySelector('semantics').firstElementChild;
      const rp = it => `<a:rPr lang="en-US" sz="${Math.round(size * 100)}" b="0" i="${it ? 1 : 0}"><a:solidFill><a:srgbClr val="${color}"/></a:solidFill><a:latin typeface="Cambria Math"/><a:ea typeface="Cambria Math"/></a:rPr>`;
      const ctrl = `<m:ctrlPr>${rp(1)}</m:ctrlPr>`;
      const run = (t, plain) => t ? `<m:r>${plain ? '<m:rPr><m:sty m:val="p"/></m:rPr>' : ''}${rp(!plain)}<m:t>${x(t)}</m:t></m:r>` : '';
      const el = (n, c) => `<m:${n}>${c}</m:${n}>`, txt = e => e.textContent.replace(/[\u2061\u2062\u2063\u200b]/g, '');
      const isFence = e => e && e.localName === 'mo' && e.getAttribute('fence') === 'true';
      const bigOf = e => /^(msub|msup|msubsup|munder|mover|munderover)$/.test(e.localName) && BIG.test(txt(e.firstElementChild).trim()) ? txt(e.firstElementChild).trim() : '';
      const kids = (e, list = [...e.children]) => {
        if (list.length > 1 && isFence(list[0]) && isFence(list[list.length - 1])) {
          const ch = c => ({ '∣': '|', '∥': '‖' }[c] ?? c), a = ch(txt(list[0]).trim()), b = ch(txt(list[list.length - 1]).trim());
          return el('d', `<m:dPr><m:begChr m:val="${x(a)}"/><m:endChr m:val="${x(b)}"/>${ctrl}</m:dPr>` + el('e', kids(e, list.slice(1, -1))));
        }
        let out = '';
        for (let i = 0; i < list.length; i++) {
          const k = list[i], b = bigOf(k);
          if (b) { let n = i + 1; while (n < list.length && list[n].localName === 'mspace') n++; out += nary(k, b, list[n] && !/^mo$/.test(list[n].localName) ? one(list[n]) : ''); if (list[n] && !/^mo$/.test(list[n].localName)) i = n; }
          else out += one(k);
        }
        return out;
      };
      function nary(k, chr, body) {
        const c = [...k.children].slice(1), n = k.localName, sub = /sub|under/.test(n) ? kidsOf(c[0]) : '', sup = /subsup|underover/.test(n) ? kidsOf(c[1]) : /^(msup|mover)$/.test(n) ? kidsOf(c[0]) : '';
        return el('nary', `<m:naryPr><m:chr m:val="${chr}"/><m:limLoc m:val="${/under|over/.test(n) ? 'undOvr' : 'subSup'}"/><m:subHide m:val="${sub ? 0 : 1}"/><m:supHide m:val="${sup ? 0 : 1}"/>${ctrl}</m:naryPr>` + el('sub', sub) + el('sup', sup) + el('e', body));
      }
      const kidsOf = e => e ? one(e) : '';
      function one(e) {
        const c = [...e.children], t = txt(e);
        switch (e.localName) {
          case 'mrow': case 'mstyle': case 'mpadded': case 'semantics': case 'math': return kids(e);
          case 'mi': return run(t, t.length > 1 || e.getAttribute('mathvariant') === 'normal');
          case 'mn': return run(t, true);
          case 'mo': return run(t.replace('∣', '|'), true);
          case 'mtext': return run(t.replace(/\u00a0/g, ' '), true);
          case 'mspace': return parseFloat(e.getAttribute('width')) > .25 ? run('\u2003', true) : '';
          case 'mfrac': return el('f', (e.getAttribute('linethickness') === '0px' ? `<m:fPr><m:type m:val="noBar"/>${ctrl}</m:fPr>` : el('fPr', ctrl)) + el('num', one(c[0])) + el('den', one(c[1])));
          case 'msqrt': return el('rad', `<m:radPr><m:degHide m:val="1"/>${ctrl}</m:radPr><m:deg/>` + el('e', kids(e)));
          case 'mroot': return el('rad', el('radPr', ctrl) + el('deg', one(c[1])) + el('e', one(c[0])));
          case 'msup': { const b = bigOf(e); return b ? nary(e, b, '') : el('sSup', el('sSupPr', ctrl) + el('e', one(c[0])) + el('sup', one(c[1]))); }
          case 'msub': { const b = bigOf(e); return b ? nary(e, b, '') : el('sSub', el('sSubPr', ctrl) + el('e', one(c[0])) + el('sub', one(c[1]))); }
          case 'msubsup': { const b = bigOf(e); return b ? nary(e, b, '') : el('sSubSup', el('sSubSupPr', ctrl) + el('e', one(c[0])) + el('sub', one(c[1])) + el('sup', one(c[2]))); }
          case 'munder': return bigOf(e) ? nary(e, bigOf(e), '') : el('limLow', el('limLowPr', ctrl) + el('e', one(c[0])) + el('lim', one(c[1])));
          case 'munderover': return bigOf(e) ? nary(e, bigOf(e), '') : el('limUpp', el('limUppPr', ctrl) + el('e', el('limLow', el('limLowPr', ctrl) + el('e', one(c[0])) + el('lim', one(c[1])))) + el('lim', one(c[2])));
          case 'mover': {
            const o = txt(c[1]).trim();
            if (/^[‾―¯_]$/.test(o)) return el('bar', `<m:barPr><m:pos m:val="top"/>${ctrl}</m:barPr>` + el('e', one(c[0])));
            if (ACC[o]) return el('acc', `<m:accPr><m:chr m:val="${ACC[o]}"/>${ctrl}</m:accPr>` + el('e', one(c[0])));
            return el('limUpp', el('limUppPr', ctrl) + el('e', one(c[0])) + el('lim', one(c[1])));
          }
          case 'mtable': { const rows = c.map(r => [...r.children]), n = Math.max(...rows.map(r => r.length)), al = /left/.test(e.getAttribute('columnalign') || '') ? 'left' : 'center'; return el('m', `<m:mPr><m:mcs><m:mc><m:mcPr><m:count m:val="${n}"/><m:mcJc m:val="${al}"/></m:mcPr></m:mc></m:mcs>${ctrl}</m:mPr>` + rows.map(r => el('mr', Array.from({ length: n }, (_, i) => el('e', r[i] ? kids(r[i]) : '')).join(''))).join('')); }
          default: throw 0; // anything unusual stays a picture
        }
      }
      return `<a14:m><m:oMathPara xmlns:m="http://schemas.openxmlformats.org/officeDocument/2006/math"><m:oMathParaPr><m:jc m:val="left"/></m:oMathParaPr><m:oMath>${one(root)}</m:oMath></m:oMathPara></a14:m>`;
    } catch { return null; }
  }
  async function inject(blob, eqs) {
    const z = await JSZip.loadAsync(blob);
    for (const f of Object.keys(z.files).filter(n => /^ppt\/slides\/slide\d+\.xml$/.test(n))) {
      const s = await z.file(f).async('string');
      z.file(f, s.replace(/<p:pic>(?:(?!<\/p:pic>)[\s\S])*?descr="AXEQ(\d+)"[\s\S]*?<\/p:pic>/g, (pic, n) => {
        const id = /<p:cNvPr id="(\d+)"/.exec(pic)[1], xf = /<a:xfrm>[\s\S]*?<\/a:xfrm>/.exec(pic)[0], p = pic.replace(/ descr="AXEQ\d+"/, ' descr="Equation"');
        return `<mc:AlternateContent xmlns:mc="http://schemas.openxmlformats.org/markup-compatibility/2006"><mc:Choice xmlns:a14="http://schemas.microsoft.com/office/drawing/2010/main" Requires="a14"><p:sp><p:nvSpPr><p:cNvPr id="${id}" name="Equation ${id}"/><p:cNvSpPr txBox="1"/><p:nvPr/></p:nvSpPr><p:spPr>${xf}<a:prstGeom prst="rect"><a:avLst/></a:prstGeom><a:noFill/></p:spPr><p:txBody><a:bodyPr wrap="none" lIns="0" tIns="0" rIns="0" bIns="0" rtlCol="0" anchor="ctr"><a:noAutofit/></a:bodyPr><a:lstStyle/><a:p><a:pPr algn="l"/>${eqs[+n]}</a:p></p:txBody></p:sp></mc:Choice><mc:Fallback>${p}</mc:Fallback></mc:AlternateContent>`;
      }));
    }
    const out = new JSZip(); // without folder entries, which some cloud viewers reject
    for (const [n, f] of Object.entries(z.files)) if (!f.dir) out.file(n, await f.async('uint8array'), { createFolders: false });
    return out.generateAsync({ type: 'blob', mimeType: 'application/vnd.openxmlformats-officedocument.presentationml.presentation', compression: 'DEFLATE' });
  }
  return { from, inject };
})();
