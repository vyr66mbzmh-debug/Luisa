(async () => {
  'use strict';
  const el = id => document.getElementById(id);
  const status = el('status');
  const records = JSON.parse(el('revision-data').textContent);
  const locations = JSON.parse(el('locations').textContent);
  const formulae = JSON.parse(el('revision-maths').textContent);
  for(const q of records)q.skills.push(...(locations[q.id].extraSkills||[]));
  const items = new Map(records.map(item => [item.id,item]));
  const topic = el('topic'), skill = el('skill'), question = el('question');
  const modal = el('large').closest('dialog');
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
    const box = svg.match(/viewBox="([^"]+)"/)[1].split(' ');
    image.style.aspectRatio=box[2]+' / '+box[3];
    image.onclick = () => enlarge(image);
    host.replaceChildren(image);
  }
  function card(which,from=0,to=current[which][1][3]) {
    const [key,source] = current[which];
    const box=layout.crop ? [46.5,source[1]+from,502,to-from] : [source[0],source[1]+from,source[2],to-from];
    let art=pages[key];
    // In the approved reference these totals move from the title to the printed lines.
    if(which==='q'&&layout.crop)art=art.replace(/<use [^>]*transform="matrix\([^"]*,([\d.]+),([\d.]+)\)" fill="#966e14"\/>/g,
      (tag,x,y)=>Number(x)>300&&Math.abs(Number(y)-source[1]-17.5)<2?'':tag);
    return art.replace(/width="[^"]+" height="[^"]+" viewBox="[^"]+"/,
      'width="'+box[2]+'" height="'+box[3]+'" viewBox="'+box.join(' ')+'"');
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
    'B12-1-17':[
      '(a)(i) Draw the vertical line at $1.5$ [B1].',
      '(a)(ii) Draw the diagonal through $(0,0)$ and $(7,7)$ [B1].',
      '(a)(iii) Draw the line through $(0,6)$ and $(6,0)$ [B1].'],
    'B13-1-13':[
      '(a)(i) Shift 4 right to $(7,-4)$ [B1].',
      '(a)(ii) Triple the height to get $(3,-12)$ [B1].',
      '(a)(iii) Double the horizontal coordinate to get $(6,-4)$ [B1].'],
    'B13-1-14':[
      '(a)(i) Add 5 to the height, giving $(-6,1)$ [B1].',
      '(a)(ii) Divide the horizontal coordinate by 3 to get $(-2,-4)$ [B1].'],
    'B13-1-24':[
      '(a)(i) Shift right 5 to $(9,3)$ [B1].',
      '(a)(ii) Multiply the height by 3 to obtain $(4,9)$ [B1].'],
    'B13-1-27':[
      '(a)(i) Shift 4 left to $(0,6)$ [B1].',
      '(a)(ii) Halve the horizontal coordinate to get $(2,6)$ [B1].'],
    'B13-1-31':[null,
      '(b)(i) $2x=4$, so the minimum is $(2,5)$ [B1].',
      '(b)(ii) Subtract 7 from the minimum height. $(4,-2)$ [B1].'],
    'B13-1-33':[
      '(a)(i) Move 3 left to $(-12,15)$ [B1].',
      '(a)(ii) Divide the height by 3 to give $(-9,5)$ [B1].'],
    'B13-1-34':[
      '(a)(i) Shift left 3 to $(0,5)$ [B1].',
      '(a)(ii) Double the height to get $(3,10)$ [B1].',
      '(a)(iii) Divide the horizontal coordinate by 3 to get $(1,5)$ [B1].'],
    'B13-3-12':[
      '(a)(i) Subtract 3 from the height to obtain $(-3,-1)$ [B1].',
      '(a)(ii) $x/2=-3$ gives $x=-6$, so the image is $(-6,2)$ [B1].'],
    'B09-1-13':[null,
      tex`(b)(i) Measure from $P$ to the hall, about 7.7 cm. Multiply by 20 for the real distance [B1]. $7.7\times20=154$ metres.`,
      tex`(b)(ii) The hall lies about $28^\circ$ west of north from $P$. Measure clockwise, $360^\circ-28^\circ=332^\circ$ [B1].`],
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
  // A second method can restart the table at part (a) on a later page.
  // Boundaries are the original horizontal rules, in that page's pixels.
  const schemeEnd={
    'B01-3-07':425, 'B02-2-62':425, 'B10-2-14':425,
    'B02-3-15':256, 'B07-1-49':550, 'B13-2-28':590
  };
  const alternativeRows={
    'B06-1-50':{2:[0,425,705]},
    'B07-1-41':{1:[0,128,426,849]},
    'B13-1-21':{1:[0,62,474],2:[0,62,532]}
  };
  // Some booklets redistribute marks even when the total is unchanged.
  // Preserve the printed allocation and identify the source credit separately.
  const paperAllocations={
    'B01-1-06':[2,1], 'B02-2-23':[1,2,3,2,1], 'B03-1-14':[2,2],
    'B04-3-43':[1,4], 'B05-1-19':[1,1,1,1], 'B07-1-08':[1,3],
    'B07-1-31':[2,3], 'B13-1-32':[1,2]
  };
  // The printed last line sometimes quotes an earlier answer. Keep that
  // part of the line covered until both responses have been requested.
  // [earlier part, ...rectangles in PDF points relative to the solution]
  const sharedNotes={
    'B01-1-04':[0,[11,85,496,14]],
    'B01-3-01':[0,[332,122,175,14],[11,136,60,13]],
    'B01-3-04':[1,[335,64,172,13],[11,77,21,13]],
    'B01-3-16':[1,[140,141,367,14],[11,155,45,14]],
    'B02-2-50':[1,[249,128,258,14],[11,142,158,13]],
    'B02-2-53':[0,[333,137,174,14],[11,151,53,14]],
    'B05-1-48':[0,[245,154,221,15]],
    'B12-3-44':[0,[245,154,221,15]],
    'B07-1-34':[1,[64,257.8,37,17.7]],
    'B07-1-37':[1,[64,272.3,32,17.7]],
    'B07-1-41':[1,[64,413,35,19]],
    'B07-1-42':[1,[64,259.2,37,17.7]],
    'B07-1-43':[1,[64,243.5,35,17.7]],
    'B07-1-47':[1,[65,285,35,19]]
  };
  function concealNote(svg,i){
    const note=sharedNotes[current.id];
    if(!note||i!==parts.length-1||opened.has(note[0]))return svg;
    const [left,top]=current.s[1];
    const blocks=note.slice(1).map(([x,y,w,h])=>
      `<rect x="${left+x}" y="${top+y}" width="${w}" height="${h}" fill="white"/>`).join('');
    return svg.replace('</svg>',blocks+'</svg>');
  }
  // Most grids have a continuous vertical rule between working and credit.
  // Stack the two cells in criteria view. Original grid keeps their printed order.
  function gridRows(entry,i){
    const grid=layout.grid, start=grid[i]||0;
    const end=Math.min(grid[i+1]??Infinity,schemeEnd[current.id]??Infinity);
    const joint=layout.attachment;
    let offset=0;
    current.rows.forEach(([w,h,data],index)=>{
      const top=offset;
      offset+=h;
      let y=Math.max(0,start-top),bottom=Math.min(h,end-top);
      const alternative=alternativeRows[current.id]?.[index];
      if(alternative){
        y=alternative[i];
        bottom=alternative[i+1];
      }
      if(index&&joint){
        if(i!==joint[0]||!joint.every(j=>opened.has(j)))return;
        y=0;bottom=h;
      }
      if(layout.sharedAfter&&!(opened.has(1)&&opened.has(2)))bottom=Math.min(bottom,layout.sharedAfter-top);
      if(bottom<=y)return;
      // The inequalities scheme prints a finished figure alongside all
      // three rows. Crop that illustration until the region is also open.
      const shared=layout.gridFigure;
      const conceal=shared&&index===0&&opened.size<parts.length&&y<shared[2];
      if(conceal)bottom=Math.min(bottom,shared[3]);
      // Adjacent methods can use different column widths, or run across
      // the full table. Each segment ends at an existing horizontal rule.
      const extra=current.id==='B06-2-18'?[[220,665],[265,0],[h,653]]:
        current.id==='B06-2-27'&&index===1?[[h,924]]:null;
      const segments=isScheme?[[h,0]]:extra||layout.pieces?.[index]||[[h,layout.divider?.[index]]];
      for(const [edge,split] of segments){
        if(edge<=y)continue;
        const height=Math.min(bottom,edge)-y;
        for(const [x,width] of split?[[0,split],[split,w-split]]:[[0,w]]){
          const mask=conceal?'<rect x="'+shared[0]+'" y="0" width="'+(shared[1]-shared[0])+'" height="'+shared[2]+'" fill="white"/>':'';
          const svg='<svg xmlns="http://www.w3.org/2000/svg" width="'+width+'" height="'+height+'" viewBox="'+x+' '+y+' '+width+' '+height+'"><image width="'+w+'" height="'+h+'" href="data:image/png;base64,'+data+'"/>'+mask+'</svg>';
          const crop=document.createElement('div');
          crop.dataset.inkAnchor='grid-'+i+'-'+index+'-'+x+'-'+width+'-'+y;
          draw(crop,svg,'Mark scheme · '+label(parts[i]));
          entry.append(crop);
        }
        if(edge>=bottom)break;
        y=edge;
      }
    });
  }
  const opened=new Set();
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
    const [,[left,top,width0,height]]=current.q;
    const width=layout.crop?502:width0, h=layout.crop?.[1]||layout.height||height;
    const dy=layout.crop?layout.crop[0]-top:0, dx=layout.crop?46.5-left:0;
    const prompt=el('prompt');
    prompt.dataset.inkAnchor='question';
    prompt.classList.toggle('preview',!!layout.crop);
    prompt.classList.toggle('two-columns',parts.some(p=>p[1]>=100&&p[5]));
    draw(prompt,card('q',dy,dy+h),'Question '+current.number+' · '+current.topic+' · '+current.caption);
    parts.forEach((part,i)=>{
      const [,x,y,,,m]=part;
      const button=document.createElement('button');
      button.className='part';
      button.setAttribute('aria-label','Reveal '+label(part)+(m?' · '+marks(m):''));
      const x0=x-dx-2,y0=y-dy-1.5;
      const wide=!!layout.crop;
      button.style.cssText='left:'+x0*100/width+'%;top:'+y0*100/h+'%;width:'+(wide?width-x0-2:part[0]?18:57)*100/width+'%;height:'+14*100/h+'%';
      button.onclick=()=>showPart(i);
      prompt.append(button);
      if(m&&part[0]){
        const badge=document.createElement('span');
        badge.className='allocation';
        badge.style.top=(y+5.5-dy)*100/h+'%';
        const inline=part[0].includes(".")&&parts.some(([,,v],j)=>j<i&&Math.abs(y-v)<2);
        if(inline)badge.style.right=(width-x+2)*100/width+'%';
        else if(x>=100)badge.classList.add('second');
        badge.textContent=layout.crop?marks(m):'['+m+']';
        prompt.append(badge);
      }
    });
    document.querySelector('.paper-scroll').scrollTo(0,0);
    el('pane').scrollTo(0,0);
    clear();
  }
  // Coordinates use the printed question crop in PDF points. Keep the given
  // artwork untouched when a part adds labels, construction lines or shading.
  function transferAnswers(){
    const prompt=el('prompt');
    prompt.querySelector('.answers')?.remove();
    if(!layout.answers||!opened.size)return;
    const [,,width,height]=current.q[1];
    const node=(name,attrs)=>{
      const n=document.createElementNS('http://www.w3.org/2000/svg',name);
      for(const [key,value] of Object.entries(attrs))n.setAttribute(key,value);
      return n;
    };
    const svg=node('svg',{class:'answers',viewBox:[0,0,layout.crop?502:width,layout.crop?.[1]||layout.height||height].join(' '),'aria-hidden':'true'});
    parts.forEach((_,i)=>{
      if(!opened.has(i))return;
      for(const [x,y,text,size] of layout.answers[i]||[]){
        if(size==='math'){
          const box=node('foreignObject',{x,y,width:125,height:20});
          const span=document.createElement('span');
          span.innerHTML=math(text);
          box.append(span);
          svg.append(box);
        }else if(size){
          const n=node('text',{x,y,'font-size':size});
          n.textContent=text;
          svg.append(n);
        }else svg.append(node('path',{d:x,class:y}));
      }
    });
    if(svg.childElementCount)prompt.append(svg);
  }
  function teacher(){
    transferAnswers();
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
    el('working').classList.toggle('reference',!!layout.crop);
    el('prompt').querySelectorAll('.part').forEach((b,i)=>b.setAttribute('aria-pressed',String(opened.has(i))));
    const left=document.querySelector('.paper-scroll');
    const scroll=[left.scrollTop,pane.scrollTop];
    pane.replaceChildren();
    work.replaceChildren();
    if(!any){document.dispatchEvent(new Event('revisionrender'));return;}
    const note=document.createElement('div');
    note.id='guide';
    note.textContent=current.marks?(isScheme?'Original grid':'Suggested booklet credit')+' · ':'Unmarked practice';
    if(all&&isScheme&&layout.paperTotal)note.textContent='Original paper '+marks(layout.paperTotal)+' · Booklet '+marks(current.marks)+' · ';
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
      row.dataset.inkAnchor='work-'+i;
      // The two printed lines overlap vertically in the unmarked arc exercise.
      const arc=current.id==='B06-4-01'&&i>=12?[
        tex`(m) The fence runs along both straight sides and the arc. Its length is $30+\tfrac{130}{360}\times30\pi$ metres. The cost is $\pounds 18.99\times(30+\tfrac{130}{360}\times30\pi)\approx\boxed{\pounds 1216.00}$ to the nearest penny.`,
        tex`(n) One sweep covers $\tfrac{15}{360}\times2\pi(48)=4\pi$ cm. In 60 seconds there are 30 complete cycles, each containing two sweeps. The distance is $60\times4\pi=240\pi$ cm, about $\boxed{7.54\text{ m}}$.`
      ][i-12]:null;
      const split=arc||sharedLines[current.id]?.[i];
      if(split)row.innerHTML=typeset(split);
      else{
        const cuts=layout.crop?.[2],top=current.s[1][1];
        // Combined figures in the printed working may show later answers.
        // Until complete, show just the selected labels on the given diagram.
        const bottom=!all&&layout.sharedFigure?.[0]===i?layout.sharedFigure[1]:to;
        if(layout.sharedFigure?.[0]===i)row.dataset.inkAspect=(to-from)/current.s[1][2];
        const svg=cuts?card('s',cuts[i]-top,cuts[i+1]-top):card('s',from,bottom);
        draw(row,concealNote(svg,i).replaceAll('fill="#966e14"','fill="#ba152c"'),'Working · '+label(part));
      }
      if(i===parts.length-1&&finalSteps[current.id])row.insertAdjacentHTML('beforeend',typeset(finalSteps[current.id]));
      work.append(row);
      if(!current.marks)return;
      const entry=document.createElement('div');
      entry.className='criterion';
      entry.dataset.inkAnchor=(isScheme?'original-':'criterion-')+i;
      const heading=document.createElement('strong'),total=document.createElement('span');
      heading.textContent=(part[0]?'Part ':'')+label(part);
      const official=paperAllocations[current.id]?.[i]??layout.paperTotal;
      total.textContent=official&&official!==m?
        'Booklet '+marks(m)+' · Paper '+marks(official):marks(m);
      entry.append(heading,total);
      pane.append(entry);
      if(example&&!isScheme){
        const item=example.parts[i];
        for(const [code,desc] of item.ms)entry.insertAdjacentHTML('beforeend','<div class="ms">'+red(code)+'<div>'+desc+'</div></div>');
        if(item.note)entry.insertAdjacentHTML('beforeend','<div class="annotation">'+item.note+'</div>');
      }else gridRows(entry,i);
    });
    if(all&&layout.summary){
      const end=document.createElement('div');
      end.dataset.inkAnchor='summary';
      draw(end,card('s',parts.at(-1)[4]),'Complete answer');
      work.append(end);
    }
    left.scrollTop=scroll[0];
    pane.scrollTop=scroll[1];
    document.dispatchEvent(new Event('revisionrender'));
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
    if(location.hash.startsWith('#question=')&&location.hash!=='#question='+item.id){
      history.replaceState(null,'','#question='+item.id);
    }
    window.LuisaRevisionQuestion=()=>({
      id:item.id,number:item.number,topic:item.topic,section:item.topic,caption:item.caption,
      skills:[...item.skills],parts:parts.map(p=>p[0]),maths:[...formulae[item.id]]
    });
    document.dispatchEvent(new CustomEvent('revisionchange',{detail:window.LuisaRevisionQuestion()}));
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
    const frame=document.createElement('div');
    frame.className='enlargement';
    frame.append(copy);
    const answers=image.parentElement.querySelector('.answers');
    if(answers)frame.append(answers.cloneNode(true));
    el('large').replaceChildren(frame);
    let size = 100;
    const zoom = delta => {
      size = Math.max(75,Math.min(300,size+delta));
      frame.style.width = size+'%';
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
  el('method').onclick = () => {
    clear();
    document.dispatchEvent(new Event('revisionreset'));
  };
  el('scheme').onclick = () => switchTab(!isScheme);
  el('zoomQ').onclick = () => enlarge(el('prompt').querySelector('img'));
  el('zoomS').onclick = () => enlarge(el('pane').querySelector('img'));
  el('close').onclick = () => modal.close();
  modal.onclose = () => el('large').replaceChildren();
  topic.onchange = () => { skills();selectSet(); };
  skill.onchange = () => selectSet();
  question.onchange = () => showItem(items.get(question.value));
  function jump(id){
    if(!items.has(id))return;
    inSequence=false;
    topic.value='';
    skills();
    selectSet(id);
    el('books').close();
    el('revision-board').focus({preventScroll:true});
  }
  function filter(){
    const query=el('search').value.trim();
    const {matches,suggestions}=window.LuisaRevisionSearch(query);
    const list=el('choices');
    list.replaceChildren();
    list.scrollTop=0;
    if(suggestions.length){
      const bar=document.createElement('div');
      bar.className='suggestions';
      for(const {name} of suggestions.slice(0,6)){
        const b=document.createElement('button');
        b.textContent=name;
        b.onclick=()=>{el('search').value=name;filter();el('search').focus()};
        bar.append(b);
      }
      list.append(bar);
    }
    for(const {key,code,cover,found} of matches){
      const group=document.createElement('div'),title=document.createElement('a');
      title.className='book-link';
      title.href='../'+key+'/index.html';
      const number=document.createElement('b');
      number.textContent=code;
      title.append(number,cover);
      const local=code===el('book').textContent;
      if(local){
        title.setAttribute('aria-current','page');
        title.onclick=e=>{e.preventDefault();el('books').close()};
      }
      group.append(title);
      if(query)for(const {section,entries} of found){
        const links=document.createElement('div');
        links.className='matches';
        const name=document.createElement('strong');
        name.textContent=section;
        links.append(name);
        for(const {id,label} of entries){
          const a=document.createElement('a');
          a.textContent='Q'+label;
          a.dataset.question=id;
          a.setAttribute('aria-label','Booklet '+code+' · '+section+' · Question '+label);
          a.href=title.href+'#question='+id;
          if(local)a.onclick=e=>{
            if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
            e.preventDefault();
            history.replaceState(null,'','#question='+id);
            jump(id);
          };
          links.append(a);
        }
        group.append(links);
      }
      list.append(group);
    }
    if(!matches.length)list.textContent='No matching booklet.';
  }
  el('book').onclick=()=>{el('search').value='';filter();el('books').showModal();el('search').focus()};
  el('search').oninput=filter;
  el('search').onkeydown=e=>{
    if(e.key==='Enter')el('choices').querySelector('[data-question],.book-link:only-child')?.click();
  };
  el('dismiss').onclick=()=>el('books').close();
  el('slide-calculator').onclick=e=>{
    if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
    e.preventDefault();
    window.open(e.currentTarget.href,'_blank','popup,noopener,noreferrer,width='+Math.round(screen.availWidth/4)+',height='+screen.availHeight+',top='+(screen.availTop||0));
  };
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
    if (modal.open || document.querySelector('dialog[open]') || el("books").open || document.querySelector('iframe') || e.altKey || e.metaKey || e.ctrlKey || e.target.closest('select')) return;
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
  document.addEventListener('wheel',window.LUISA_NAVIGATION.pageSwipe(go),{capture:true,passive:false});
  const main = document.querySelector('main');
  let start;
  main.addEventListener('touchstart',e=>{start=e.touches.length===1?e.touches[0]:null;},{passive:true});
  main.addEventListener('touchend',e=>{
    if (!start) return;
    const last = e.changedTouches[0], dx = last.clientX-start.clientX, dy = last.clientY-start.clientY;
    start = null;
    const paper=e.target.closest('.paper-scroll');
    if(paper&&paper.scrollWidth>paper.clientWidth)return;
    if (Math.abs(dx)>55&&Math.abs(dx)>2*Math.abs(dy)) go(dx>0?-1:1);
  },{passive:true});
  window.addEventListener('pagehide',()=>{ clear();if (modal.open) modal.close(); });
  const target=()=>new URLSearchParams(location.hash.slice(1)).get('question');
  addEventListener('hashchange',()=>jump(target()));
  skills();
  selectSet(target());
  status.hidden = true;
  document.body.dataset.ready = 'true';
  window.LUISA_NAVIGATION.focusLesson(main);
})().catch(error => {
  document.getElementById('status').textContent = 'The teaching view could not open. Reload this page or use the print editions.';
  console.error(error);
});
