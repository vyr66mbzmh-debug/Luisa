/* Teacher only. All rendering, PDF assembly and ZIP packaging stay in the current browser. */
(() => {
  'use strict';
  const utf = s => new TextEncoder().encode(s);
  const bytes = list => {
    const out = new Uint8Array(list.reduce((n, a) => n + a.length, 0));
    let pos = 0;
    for (const a of list) { out.set(a, pos); pos += a.length; }
    return out;
  };
  // ISO/IEC 15417 widths in symbol order. Code B keeps all five digits, including leading zeroes.
  const widths = ('212222 222122 222221 121223 121322 131222 122213 122312 132212 221213 221312 231212 112232 122132 122231 113222 123122 123221 223211 221132 221231 213212 223112 312131 311222 321122 321221 312212 322112 322211 212123 212321 232121 111323 131123 131321 112313 132113 132311 211313 231113 231311 112133 112331 132131 113123 113321 133121 313121 211331 231131 213113 213311 213131 311123 311321 331121 312113 312311 332111 314111 221411 431111 111224 111422 121124 121421 141122 141221 112214 112412 122114 122411 142112 142211 241211 221114 413111 241112 134111 111242 121142 121241 114212 124112 124211 411212 421112 421211 212141 214121 412121 111143 111341 131141 114113 114311 411113 411311 113141 114131 311141 411131 211412 211214 211232 2331112').split(' ');
  function bars(id,vector=false) {
    if (!/^[0-9]{5}$/.test(id)) throw Error('A pupil needs a five-digit school number.');
    const values = [104,...Array.from(id, c => Number(c) + 16)];
    const check = values.reduce((s,x,i) => s+x*(i||1),0)%103;
    const symbols = [...values,check,106].map(x=>widths[x]).join('');
    let x=0;
    return [...symbols].map((n,i)=>{
      const rect = i%2 ? '' : vector ? (457+x)+' 20 '+n+' 25 re f\n' : '<rect x="'+x+'" width="'+n+'" height="26"/>';
      x+=Number(n); return rect;
    }).join('');
  }
  function personalise(page, pupil) {
    const name = page.querySelector('.exam-name-blank');
    if (name) name.textContent = pupil.name;
    const box = page.ownerDocument.createElement('div');
    box.className = 'exam-code';
    box.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="-12 0 114 26" aria-label="School number" preserveAspectRatio="none">'+bars(pupil.number)+'</svg>';
    page.append(box);
  }
  const asURL = blob=>new Promise((resolve,reject)=>{
    const f=new FileReader(); f.onload=()=>resolve(f.result); f.onerror=reject; f.readAsDataURL(blob);
  });
  async function local(url) {
    const u=new URL(url,document.baseURI);
    if (u.protocol==='data:') return u.href;
    if (u.origin!==location.origin) throw Error('A print asset is outside Luisa.');
    const r=await fetch(u);
    if (!r.ok || !/^(image|font|application)/.test(r.headers.get('Content-Type')||'')) throw Error('Cannot load a print asset. Reconnect and retry.');
    return asURL(await r.blob());
  }
  async function styles(doc) {
    let css='';
    for (const sheet of doc.styleSheets) {
      for (const rule of sheet.cssRules) {
        if (rule.type===CSSRule.FONT_FACE_RULE) {
          const source=rule.style.getPropertyValue('src').split(',')[0];
          const match=source.match(/url\(["']?([^"')]+)/);
          if (!match) continue;
          const embedded=await local(new URL(match[1],sheet.href));
          css+=rule.cssText.replace(/src:[^;]+;/,'src:url('+embedded+');');
        } else if (rule.type===CSSRule.STYLE_RULE) css+=rule.cssText;
      }
    }
    return css+' .print-page {margin:0;box-shadow:none}';
  }
  // Serialize only an already measured, trusted Luisa A4 page. Images and fonts must be self-contained.
  async function raster(sheet,css,pupil) {
    const clone=sheet.cloneNode(true);
    if (pupil) clone.querySelector('.exam-name-blank').textContent=pupil.name;
    for (const img of clone.querySelectorAll('img')) {
      img.removeAttribute('srcset'); img.removeAttribute('loading');
      img.setAttribute('src',await local(img.src));
    }
    const box=document.createElement('div'); box.className='exam-paper print-pages exam-personal';
    const rules=document.createElement('style');rules.textContent=css;box.append(rules,clone);
    const xml=new XMLSerializer().serializeToString(box);
    const svg='<svg xmlns="http://www.w3.org/2000/svg" width="2382" height="3369" viewBox="0 0 794 1123"><foreignObject width="794" height="1123">'+xml+'</foreignObject></svg>';
    const img=new Image();
    img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);
    await img.decode();
    const c=document.createElement('canvas'); c.width=2382;c.height=3369;
    const ctx=c.getContext('2d'); ctx.fillStyle='#fff';ctx.fillRect(0,0,c.width,c.height);ctx.drawImage(img,0,0);
    const jpeg=await new Promise(resolve=>c.toBlob(resolve,'image/jpeg',0.948));
    c.width=c.height=0;
    if (!jpeg) throw Error('The browser ran out of print memory. Try a smaller group.');
    return new Uint8Array(await jpeg.arrayBuffer());
  }
  // Reuse each shared question image across all pupils in a combined PDF.
  function pdf(pages) {
    const chunks=[],offsets=[0]; let length=0;
    function write(value){const part=typeof value==='string'?utf(value):value;chunks.push(part);length+=part.length}
    function obj(id,body){offsets[id]=length;write(id+' 0 obj\n'+body)}
    write('%PDF-1.4\n');
    obj(1,'<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');
    const images=new Map();
    obj(2,'<< /Type /Pages /Count '+pages.length+' /Kids ['+pages.map((_,i)=>(3+i*2)+' 0 R').join(' ')+'] >>\nendobj\n');
    pages.forEach(({image,number},i)=>{
      if(image&&!images.has(image))images.set(image,3+pages.length*2+images.size);
      const n=3+i*2;
      const resources=image?' /XObject << /P '+images.get(image)+' 0 R >>':'';
      const commands=(image?'q 595.28 0 0 841.89 0 0 cm /P Do Q\n':'')+(number?bars(number,true):'');
      obj(n,'<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595.28 841.89] /Resources <<'+resources+' >> /Contents '+(n+1)+' 0 R >>\nendobj\n');
      obj(n+1,'<< /Length '+commands.length+' >>\nstream\n'+commands+'endstream\nendobj\n');
    });
    for(const [image,id] of images){
      obj(id,'<< /Type /XObject /Subtype /Image /Width 2382 /Height 3369 /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length '+image.length+' >>\nstream\n');
      write(image); write('\nendstream\nendobj\n');
    }
    const xref=length;
    write('xref\n0 '+offsets.length+'\n0000000000 65535 f \n');
    for(const pos of offsets.slice(1)) write(String(pos).padStart(10,'0')+' 00000 n \n');
    write('trailer\n<< /Root 1 0 R /Size '+offsets.length+' >>\nstartxref\n'+xref+'\n%%EOF\n');
    return bytes(chunks);
  }
  const crcTable=Uint32Array.from({length:256},(_,c)=>{
    for(let n=0;n<8;n++)c=(c&1)?0xedb88320^(c>>>1):c>>>1;
    return c;
  });
  // Stored ZIP entries. PDF images are already JPEG compressed.
  function zip(){
    const entries=[],index=[];let offset=0;
    const short=n=>new Uint8Array([n,n>>>8]),long=n=>new Uint8Array([n,n>>>8,n>>>16,n>>>24]);
    return {add(name,body){
      const path=utf(name);let crc=-1;
      for(const byte of body)crc=(crc>>>8)^crcTable[(crc^byte)&255];
      const common=bytes([short(20),short(2048),short(0),short(0),short(33),long(~crc),long(body.length),long(body.length),short(path.length),short(0)]);
      const header=bytes([long(0x04034b50),common,path]);
      index.push(bytes([long(0x02014b50),short(20),common,new Uint8Array(10),long(offset),path]));
      offset+=header.length+body.length;
      if(offset>0xf0000000)throw Error('The ZIP is too large. Select fewer pupils.');
      entries.push(new Blob([header,body]));
    },finish(){
      const directory=bytes(index);
      return new Blob([...entries,directory,long(0x06054b50),long(0),short(index.length),short(index.length),long(directory.length),long(offset),short(0)],{type:'application/zip'});
    }};
  }
  const safe=s=>s.normalize('NFC').replace(/[^\p{L}\p{N}-]+/gu,' ').trim().slice(0,45)||'Paper';
  function setup(win,root,recipients,title,toolbar,status) {
    const doc=win.document;
    const sheets=[...root.querySelectorAll('.exam-front-page,.exam-page')];
    const schemes=[...root.querySelectorAll('.exam-scheme-page')];
    const picker=doc.createElement('select');
    picker.setAttribute('aria-label','Preview pupil');
    recipients.forEach((p,i)=>picker.add(new win.Option(p.name+' · '+p.group,String(i))));
    picker.add(new win.Option('All selected pupils','all'));
    const actions=doc.createElement('div');
    actions.className='exam-downloads';
    actions.append('Preview ',picker);
    toolbar.append(actions);
    function preview(){
      const all=picker.value==='all';
      const copies=all?recipients:[recipients[Number(picker.value)]];
      const batch=doc.createDocumentFragment();
      for(const [i,pupil] of copies.entries()){
        for(const sheet of sheets){
          const page=sheet.cloneNode(true);
          personalise(page,pupil);
          batch.append(page);
        }
        if(sheets.length%2 && (i+1<copies.length||schemes.length)){
          const blank=doc.createElement('section');
          blank.className='print-page exam-separator';batch.append(blank);
        }
      }
      root.replaceChildren(batch,...schemes);
      status.textContent=copies.length+' of '+recipients.length+' selected · '+sheets.length+' A4 pages per pupil'+
        (schemes.length?' · One mark scheme at the end':'')+'. Print this preview or download the full set below.';
      win.scrollTo(0,0);
    }
    picker.onchange=preview;preview();
    function download(blob,filename){
      const link=doc.createElement('a');
      link.href=win.URL.createObjectURL(blob);link.download=filename;link.click();
      win.setTimeout(()=>win.URL.revokeObjectURL(link.href),60000);
    }
    async function prepare(kind){
      const controls=actions.querySelectorAll('button,select');
      controls.forEach(c=>c.disabled=true);
      try{
        const css=await styles(doc), archive=kind==='zip'?zip():null, names=new Set();
        const output=[],shared=[];
        const copies=kind==='blank'?[null]:recipients;
        for(const [i,pupil] of copies.entries()){
          const paper=[];
          for(const [j,sheet] of sheets.entries()){
            if(win.closed)return;
            status.textContent='Preparing paper '+(i+1)+' of '+copies.length+' · Page '+(j+1)+' of '+sheets.length;
            const image=j===0?await raster(sheet,css,pupil):(shared[j] ||= await raster(sheet,css));
            paper.push({image,number:pupil?.number});
          }
          if(archive){
            const stem=[pupil.group,pupil.name,title].map(safe).join('_');
            let name=stem+'.pdf',n=2;
            while(names.has(name.toLowerCase()))name=stem+' ('+(n++)+').pdf';
            names.add(name.toLowerCase());archive.add(name,pdf(paper));
          }else{
            if(output.length%2)output.push({});
            output.push(...paper);
          }
        }
        if(kind==='combined'&&schemes.length){
          if(output.length%2)output.push({});
          for(const sheet of schemes)output.push({image:await raster(sheet,css)});
        }
        if(archive)download(archive.finish(),safe(title)+'.zip');
        else download(new Blob([pdf(output)],{type:'application/pdf'}),safe(title)+'_'+kind+'.pdf');
        status.textContent=archive?'Individual papers prepared. The ZIP contains questions only.':
          kind==='blank'?'One unnamed paper prepared without barcodes.':
          'Class PDF prepared · '+output.length+' pages. Print double-sided, flipping on the long edge.';
      }catch(e){status.textContent='Download unavailable. '+e.message}
      finally{controls.forEach(c=>c.disabled=false)}
    }
    for(const [kind,text] of [['combined','Download class PDF'],['zip','Download individual PDFs (.zip)'],['blank','Download blank copy']]){
      const button=doc.createElement('button');
      button.type='button';button.textContent=text;button.onclick=()=>prepare(kind);actions.append(button);
    }
  }
  window.LuisaExamExport={setup};
})();
