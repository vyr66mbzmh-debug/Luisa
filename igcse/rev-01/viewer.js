(async () => {
  'use strict';
  const el = id => document.getElementById(id);
  const status = el('status');
  const records = JSON.parse(el('revision-data').textContent);
  const items = new Map(records.map(item => [item.id,item]));
  const topic = el('topic'), skill = el('skill'), question = el('question');
  const modal = document.querySelector('dialog');
  const sequence = new Set();
  let current, filtered, inSequence = false, bookmark, isScheme = false;
  const packed = Uint8Array.from(atob(el('artwork').textContent), c => c.charCodeAt(0));
  const decoded = new Blob([packed]).stream().pipeThrough(new DecompressionStream('gzip'));
  const pages = await new Response(decoded).json();
  function options(select, entries) {
    select.replaceChildren(...entries.map(([value,title]) => new Option(title,value)));
  }
  function choices(list,getter) {
    return [...new Set(list.flatMap(getter))].map(text => [text,text]);
  }
  options(topic,[['','All topics'],...choices(records,x=>x.topic)]);
  const matchingTopic = () => records.filter(x=>!topic.value||x.topic===topic.value);
  function skills() {
    options(skill,[['','All skills'],...choices(matchingTopic(),x=>x.skills).sort(([a],[b])=>a.localeCompare(b,'en-GB'))]);
  }
  function selectSet(preferred) {
    filtered = inSequence ? [...sequence].map(id=>items.get(id)) :
      matchingTopic().filter(x=>!skill.value||x.skills.includes(skill.value));
    options(question,filtered.map(x=>[x.id,'Q'+x.number+' · '+x.topic]));
    showItem(filtered.find(x=>x.id===preferred)||filtered[0]);
  }
  function draw(host, svg, alt) {
    const image = document.createElement('img');
    image.alt = alt;
    image.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    image.onclick = () => enlarge(image);
    host.replaceChildren(image);
  }
  function card(which,from=0,to=current[which][1][3]) {
    const [key,source] = current[which];
    const box=[source[0],source[1]+from,source[2],to-from];
    return pages[key].replace(/width="[^"]+" height="[^"]+" viewBox="[^"]+"/,
      'width="'+box[2]+'" height="'+box[3]+'" viewBox="'+box.join(' ')+'"');
  }
  function table() {
    let top = 0;
    const images = current.rows.map(([width,height,data]) => {
      const size = Math.min(1400,width), h = height*size/width;
      const image = '<image x="'+((1400-size)/2)+'" y="'+top+'" width="'+size+'" height="'+h+'" href="data:image/png;base64,'+data+'"/>';
      top += h+12;
      return image;
    });
    return '<svg xmlns="http://www.w3.org/2000/svg" width="1400" height="'+top+'" viewBox="0 0 1400 '+top+'">'+images.join('')+'</svg>';
  }
const tex=String.raw;
const math=expression=>katex.renderToString(expression,{throwOnError:true,strict:'error',output:'htmlAndMathml',trust:false});
const red=code=>'<span class="red">'+math(tex`\mathrm{${code}}`)+'</span>';
function typeset(text){
 return text.split(/(?<!\\)\$/).map((piece,i)=>i%2?math(piece):piece.replace(/\[(B[12]|A1|M1)\]/g,(_,c)=>red(c))).join('');
}
const examples=[
{paper:'June 2018 · Paper 1 · Question 14',parts:[
{intro:tex`The function $\mathrm f$ is such that`,given:tex`$\mathrm f(x)=\dfrac{3x-5}{4}$`,q:tex`Find $\mathrm f(-7)$`,m:1,
 ms:[['B1',tex`$-6.5$ or equivalent.`]]},
{q:tex`Express the inverse function $\mathrm f^{-1}$ in the form $\mathrm f^{-1}(x)=\ldots$`,m:2,
 ms:[['M1',tex`Obtain $4y=3x-5$ or $4x=3y-5$.`],['A1',tex`$\dfrac{4x+5}{3}$ or equivalent.`]]},
{intro:tex`The function $\mathrm g$ is such that`,given:tex`$\mathrm g(x)=\sqrt{19-x}$`,q:tex`Find $\mathrm{fg}(3)$`,m:2,
 ms:[['M1',tex`Use $\sqrt{19-3}$ or equivalent, $\mathrm f(4)$, $\dfrac{3\sqrt{19-3}-5}{4}$ or $\dfrac{3\sqrt{19-x}-5}{4}$ or equivalent.`],['A1',tex`$1.75$ or equivalent, with no other solution.`]]},
{q:tex`Which values of $x$ cannot be included in any domain of $\mathrm g$?`,m:2,
 ms:[['B2',tex`$x>19$ or an equivalent statement in words.`],['B1',tex`If B2 is not earned, allow one mark for $x\geq19$.`]]}
]},
{paper:'November 2021 · Paper 2 · Question 15',parts:[
{intro:tex`The functions $\mathrm f$ and $\mathrm g$ are such that`,given:tex`$\mathrm f(x)=2x-3\qquad \mathrm g(x)=\dfrac{x}{3x+1}$`,q:tex`State the value of $x$ that cannot be included in any domain of $\mathrm g$`,m:1,
 ms:[['B1',tex`$-\dfrac{1}{3}$ or equivalent. Allow $-0.\dot{3}$, $-0.33$ or better. Accept $x=-\dfrac{1}{3}$ or $x\ne-\dfrac{1}{3}$.`]]},
{q:tex`Find $\mathrm{gf}(x)$<br>Simplify your answer.`,m:2,
 ms:[['M1',tex`Substitute $\mathrm f(x)$ into $\mathrm g(x)$. Allow $\dfrac{\mathrm f}{3\mathrm f+1}$.`],
 ['A1',tex`$\dfrac{2x-3}{6x-8}$ or equivalent. Do not ignore incorrect cancellation.`]],note:'A correct answer earns full marks unless obtained from obviously incorrect working.'},
{q:tex`Express the inverse function $\mathrm g^{-1}$ in the form $\mathrm g^{-1}(x)=\ldots$`,m:3,
 ms:[['M1',tex`Clear the denominator and expand correctly, e.g. $3xy+y=x$ or $3xy+x=y$.`],
 ['M1',tex`Collect and factorise the variable on one side of a correct equation, e.g. $x(1-3y)=y$.`],
 ['A1',tex`$\dfrac{x}{1-3x}$ or equivalent, such as $\dfrac{-x}{3x-1}$.`]],note:'A correct answer earns full marks unless obtained from obviously incorrect working.'}
]}];
for(const example of examples)for(const part of example.parts){
 for(const key of ['intro','given','q','note'])if(part[key])part[key]=typeset(part[key]);

 part.ms=part.ms.map(([code,desc])=>[code,typeset(desc)]);
}

  // Some printed solutions share a line. Split these before rendering so the
  // teacher can select either part without disclosing its neighbour.
  const sharedLines={
    'B10-1-02':[
      tex`Half of 0.01 kg is 0.005 kg. (a) $2.75-0.005=2.745$ kg [B1].`,
      tex`Half of 0.01 kg is 0.005 kg. (b) $2.75+0.005=2.755$ kg [B1].`,
      tex`(c) Round the numbers before squaring, $\frac{80\times60}{2^2}$ [M1] $=\frac{4800}4=1200$ [A1]. Penny's answer is more than ten times the estimate.`],
    'B10-1-03':['(a) $33.8-0.05=33.75$ cm [B1]','(b) $33.8+0.05=33.85$ cm [B1]'].map(s=>'The rounding interval has width 0.1 cm. Subtract or add half of this, 0.05 cm. '+s),
    'B10-1-06':[
      'The weight is rounded to the nearest 0.1 kg. (a) $4.3+0.05=4.35$ kg [B1].',
      'The weight is rounded to the nearest 0.1 kg. (b) $4.3-0.05=4.25$ kg [B1].',
      '(c) The difference approaches its upper bound as $e$ approaches $17.5$ from below with $f=9.35$ [M1]. $17.5-9.35=8.15$ [A1]']
  };
  const finalSteps={
    'B06-1-16':tex`$\mathord{\$}62\,500\times100=\mathord{\$}6\,250\,000$ [A1]`,
    'B10-1-07':'78 to 2 significant figures [A1]',
    'B08-2-19':'$2(13+19.5)=65$ cm [A1]',
    'B08-3-01':tex`$5.5\times10^7$ [A1]`,
    'B08-3-13':tex`$3.2\times10^{125}$ [A1]`,
    'B08-3-16':tex`$9.393\times10^4$ km [A1]`,
    'B08-3-17':tex`$4\times10^{28}$ molecules [A1]`,
    'B08-3-18':'$1:400$ [A1]',
    'B08-3-22':'$k=11$ to the nearest whole number [B1]',
    'B08-3-23':tex`$2.9\times10^7$ [A1]`,
    'B09-3-07':'$22$ [A1]',
    'B09-3-21':'Since $k^2+k$ is an integer, the square is one more than a multiple of 4, giving remainder 1 [A1].'
  };
  function gridRows(entry,i){
    // Boundaries are measured in the original consecutive scans, before scaling.
    const start=layout.grid[i],end=layout.grid[i+1];
    let offset=0;
    for(const [w,h,data] of current.rows){
      const y=Math.max(0,start-offset),height=Math.min(h,end-offset)-y;
      offset+=h;
      if(height<=0)continue;
      const svg='<svg xmlns="http://www.w3.org/2000/svg" width="'+w+'" height="'+height+'" viewBox="0 '+y+' '+w+' '+height+'"><image width="'+w+'" height="'+h+'" href="data:image/png;base64,'+data+'"/></svg>';
      const crop=document.createElement('div');
      draw(crop,svg,'Mark scheme · '+label(parts[i]));
      entry.append(crop);
    }
  }
  const locations=JSON.parse(el('locations').textContent), opened=new Set();
  let parts,layout;
  const label=part=>part[0]?'('+part[0].replace(/^\./,'').replace('.',')(')+')':'Question '+current.number;
  const marks=n=>n?n+(n===1?' mark':' marks'):'';
  function showPart(i){
    if(opened.has(i))return;
    opened.add(i);
    teacher();
  }
  function clear(){
    opened.clear();
    isScheme=false;
    teacher();
  }
  function resetSheet(){
    layout=locations[current.id];
    parts=layout.parts;
    const [,,width,height]=current.q[1],h=layout.height||height;
    const prompt=el('prompt');
    draw(prompt,card('q',0,h),'Question '+current.number+' · '+current.topic+' · '+current.caption);
    parts.forEach((part,i)=>{
      const [,x,y,,,m]=part;
      const button=document.createElement('button');
      button.className='part';
      button.setAttribute('aria-label','Reveal '+label(part));
      button.style.cssText='left:'+(x-2)*100/width+'%;top:'+(y-1.5)*100/h+'%;width:'+(part[0]?18:57)*100/width+'%;height:'+14*100/h+'%';
      button.onclick=()=>showPart(i);
      prompt.append(button);
      if(m&&parts.length>1){
        const badge=document.createElement('span');
        badge.className='allocation';
        badge.style.top=(y+5.5)*100/h+'%';
        if(x>=100)badge.style.right=(width-x+4)*100/width+'%';
        badge.textContent='['+m+']';
        prompt.append(badge);
      }
    });
    document.querySelector('.paper-scroll').scrollTop=0;
    clear();
  }
  function teacher(){
    const all=opened.size===parts.length,any=!!opened.size;
    const pane=el('pane'),work=el('working');
    const grid=all||layout.grid.length===parts.length+1;
    el('scheme').disabled=!any||!current.marks||!grid;
    el('scheme').setAttribute('aria-pressed',String(isScheme));
    el('scheme').textContent=isScheme?'Criteria':'Original grid';
    el('toggle').textContent=all?'Hide':'Reveal all';
    el('toggle').setAttribute('aria-expanded',String(any));
    el('zoomS').disabled=true;
    el('progress').textContent=opened.size+' / '+parts.length;
    document.querySelector('main').classList.toggle('revealed',any);
    el('prompt').querySelectorAll('.part').forEach((b,i)=>b.setAttribute('aria-pressed',String(opened.has(i))));
    pane.replaceChildren();
    work.replaceChildren();
    if(!any)return;
    const note=document.createElement('div');
    note.id='guide';
    note.textContent=current.marks?(isScheme?'Original grid':'Suggested booklet credit')+' · ':'Unmarked practice';
    const credit=document.createElement('span');
    credit.id='credit';
    credit.textContent=all?current.codes:parts.filter((_,i)=>opened.has(i)).map(p=>p[6]).join('  ');
    note.append(credit);
    pane.append(note);
    const example=/^B13-1-0[12]$/.test(current.id)?examples[Number(current.number)-1]:null;
    parts.forEach((part,i)=>{
      if(!opened.has(i))return;
      const [, , ,from,to,m,codes]=part;
      const row=document.createElement('div');
      row.className='working-row';
      // The two printed lines overlap vertically in the unmarked arc exercise.
      const arc=current.id==='B06-4-01'&&i>=12?[
        tex`(m) The fence runs along both straight sides and the arc. Its length is $30+\tfrac{130}{360}\times30\pi$ metres. The cost is $\pounds 18.99\times(30+\tfrac{130}{360}\times30\pi)\approx\boxed{\pounds 1216.00}$ to the nearest penny.`,
        tex`(n) One sweep covers $\tfrac{15}{360}\times2\pi(48)=4\pi$ cm. In 60 seconds there are 30 complete cycles, each containing two sweeps. The distance is $60\times4\pi=240\pi$ cm, about $\boxed{7.54\text{ m}}$.`
      ][i-12]:null;
      const split=arc||sharedLines[current.id]?.[i];
      if(split)row.innerHTML=typeset(split);
      else draw(row,card('s',from,to).replaceAll('#966e14','#ba152c'),'Working · '+label(part));
      if(i===parts.length-1&&finalSteps[current.id])row.insertAdjacentHTML('beforeend',typeset(finalSteps[current.id]));
      work.append(row);
      if(!current.marks||isScheme&&all)return;
      const entry=document.createElement('div');
      entry.className='criterion';
      entry.textContent=[label(part),marks(m)].filter(Boolean).join(' · ');
      pane.append(entry);
      if(example&&!isScheme){
        const item=example.parts[i];
        for(const [code,desc] of item.ms)entry.insertAdjacentHTML('beforeend','<div class="ms">'+red(code)+'<div>'+desc+'</div></div>');
        if(item.note)entry.insertAdjacentHTML('beforeend','<div class="annotation">'+item.note+'</div>');
      }else if(layout.grid.length){
        gridRows(entry,i);
      }else if(!all){
        const hint=document.createElement('p');
        hint.textContent=(codes?codes+' · ':'')+'The source grid covers several parts. Reveal all to open it.';
        entry.append(hint);
      }
    });
    if(all&&layout.summary){
      const end=document.createElement('div');
      draw(end,card('s',parts.at(-1)[4]),'Complete answer');
      work.append(end);
    }
    if(all&&current.marks&&(isScheme||!layout.grid.length)){
      const original=document.createElement('div');
      draw(original,table(),'Mark scheme · '+current.topic+' Q'+current.number);
      pane.append(original);
    }
    el('zoomS').disabled=!pane.querySelector('img');
  }
  function updateSelection() {
    el('add').textContent = sequence.has(current.id)?'Remove':'Add';
    el('add').title = (sequence.has(current.id)?'Remove from':'Add to')+' teaching sequence';
    el('add').setAttribute('aria-pressed',String(sequence.has(current.id)));
    el('run').textContent = 'Teach ('+sequence.size+')';
    el('run').disabled = !sequence.size;
    el('queue').hidden = !inSequence;
    topic.disabled = skill.disabled = inSequence;
    el('add').hidden = el('run').hidden = inSequence;
  }
  function showItem(item) {
    if (modal.open) modal.close();
    current = item;
    resetSheet();
    const index = filtered.indexOf(item);
    question.value = item.id;
    document.body.dataset.id = item.id;
    el('previous').disabled = index===0;
    el('next').disabled = index===filtered.length-1;
    el('position').textContent = (index+1)+' / '+filtered.length;
    el('heading').textContent = item.topic+' · Q'+item.number;
    el('source').textContent = [item.caption,'Student p. '+item.student,'Solutions p. '+item.worked].join(' · ');
    el('scale').hidden = !item.scale;
    el('pupil').hash = 'page='+item.student;
    el('worked').hash = 'page='+item.worked;
    updateSelection();
  }
  function go(delta) {
    const item = filtered[filtered.indexOf(current)+delta];
    if (item) showItem(item);
  }
  function switchTab(value) {
    isScheme = value;
    teacher();
  }
  function enlarge(image) {
    if (!image) return;
    const copy = image.cloneNode();
    el('detail').textContent = image.alt;
    el('large').replaceChildren(copy);
    let size = 100;
    const zoom = delta => {
      size = Math.max(75,Math.min(300,size+delta));
      copy.style.width = size+'%';
      el('less').disabled = size===75;
      el('more').disabled = size===300;
    };
    el('more').onclick = () => zoom(25);
    el('less').onclick = () => zoom(-25);
    zoom(0);
    modal.showModal();
    el('large').scrollTo(0,0);
  }
  el('previous').onclick = () => go(-1);
  el('next').onclick = () => go(1);
  el('toggle').onclick = () => { if(opened.size===parts.length)clear();else {parts.forEach((_,i)=>opened.add(i));teacher()} };
  el('method').onclick = clear;
  el('scheme').onclick = () => switchTab(!isScheme);
  el('zoomQ').onclick = () => enlarge(el('prompt').querySelector('img'));
  el('zoomS').onclick = () => enlarge(el('pane').querySelector('img'));
  el('close').onclick = () => modal.close();
  modal.onclose = () => el('large').replaceChildren();
  topic.onchange = () => { skills();selectSet(); };
  skill.onchange = () => selectSet();
  question.onchange = () => showItem(items.get(question.value));
  function filter(){
    const query=el('search').value.trim().toLowerCase();
    const list=el('choices');
    list.replaceChildren();
    for(const [key,topic] of Object.entries(window.IGCSE_TOPICS)){
      if(!key.startsWith('rev-'))continue;
      const code=key.slice(4);
      if(!(code+' '+topic.topics).toLowerCase().includes(query))continue;
      const a=document.createElement('a');
      a.href='../'+key+'/index.html';
      const number=document.createElement('b');
      number.textContent=code;
      a.append(number,topic.topics);
      if(code===el('book').textContent){
        a.setAttribute('aria-current','page');
        a.onclick=e=>{e.preventDefault();el('books').close()};
      }
      list.append(a);
    }
    if(!list.children.length)list.textContent='No matching booklet.';
  }
  el('book').onclick=()=>{el('search').value='';filter();el('books').showModal();el('search').focus()};
  el('search').oninput=filter;
  el('search').onkeydown=e=>{if(e.key==='Enter')el('choices').querySelector('a')?.click()};
  el('dismiss').onclick=()=>el('books').close();
  el('add').onclick = () => {
    if (sequence.has(current.id)) sequence.delete(current.id);
    else sequence.add(current.id);
    updateSelection();
  };
  el('run').onclick = () => {
    bookmark = current.id;
    inSequence = true;
    selectSet();
  };
  el('leave').onclick = () => { inSequence = false;selectSet(bookmark); };
  el('clear').onclick = () => { sequence.clear();el('leave').click(); };
  const full = el('fullscreen');
  full.hidden = !document.fullscreenEnabled;
  full.onclick = () => document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen();
  document.onfullscreenchange = () => { full.textContent = document.fullscreenElement?'Exit full screen':'Full screen'; };
  document.addEventListener('keydown', e => {
    if (modal.open || el("books").open || document.querySelector('iframe') || e.altKey || e.metaKey || e.ctrlKey || e.target.closest('select')) return;
    if (e.key==='ArrowLeft'||e.key==='ArrowRight') {
      e.preventDefault();
      if(!e.repeat)go(e.key==='ArrowLeft'?-1:1);
    } else if(e.key==='Escape')clear();
    else if(e.code==='Space'&&(!e.target.closest('a,button')||e.target.matches('.part[aria-pressed=true]'))){
      e.preventDefault();
      const i=parts.findIndex((_,i)=>!opened.has(i));
      if(!e.repeat&&i>=0)showPart(i);
    }
  });
  document.addEventListener('wheel',window.LUISA_NAVIGATION.pageSwipe(go),{passive:false});
  const main = document.querySelector('main');
  let start;
  main.addEventListener('touchstart',e=>{start=e.touches.length===1?e.touches[0]:null;},{passive:true});
  main.addEventListener('touchend',e=>{
    if (!start) return;
    const last = e.changedTouches[0], dx = last.clientX-start.clientX, dy = last.clientY-start.clientY;
    start = null;
    if (Math.abs(dx)>55&&Math.abs(dx)>2*Math.abs(dy)) go(dx>0?-1:1);
  },{passive:true});
  window.addEventListener('pagehide',()=>{ clear();if (modal.open) modal.close(); });
  skills();
  selectSet();
  status.hidden = true;
  document.body.dataset.ready = 'true';
})().catch(error => {
  document.getElementById('status').textContent = 'The teaching view could not open. Reload this page or use the print editions.';
  console.error(error);
});
