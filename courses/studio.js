/* Classroom viewer and matched print layouts. Solutions arrive only in the
   authenticated lesson pack. No answer data is saved in the browser. */
(() => {
  'use strict';
  const $ = s => document.querySelector(s), main = $('main');
  const topic = window.TOPIC || JSON.parse($('#topic-data').textContent), year = document.documentElement.dataset.year;
  const {groupKey, classCode} = window.IGCSE_ACCESS;
  const key = 'luisa-inquiry-v1:' + groupKey(year) + ':' + topic.key;
  const slides = [], cache = new Map();
  const escape = t => String(t).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
  function fmt(s) {
    if (typeof s !== 'string') throw Error('Invalid mathematical text');
    if (cache.has(s)) return cache.get(s);
    const html = s.split(/(<svg\b[\s\S]*?<\/svg>|\$[^$]+\$)/g).map(x =>
      x.startsWith('<svg') ? x : x.startsWith('$') ?
        katex.renderToString(x.slice(1,-1), {output:'html',strict:'ignore',trust:false,throwOnError:true})
        : escape(x).replaceAll('\n','<br>')).join('');
    cache.set(s,html);
    return html;
  }
  const final = line => Array.isArray(line) ? line[1] : line;
  const working = line => Array.isArray(line) ? line[0] : line;
  function problem(q,n) {
    const entries=q.slice(1,n+1).filter(Array.isArray);
    return fmt(q[0]).replace(/<g data-phase="([0-9]+)">(.*?)<\/g>/g,(_,i,s)=>n>=Number(i)?s:'').replace(/\[\[(\d+)\]\](\s*<svg\b[\s\S]*?<\/svg>)?/g,(_,i,diagram) =>
      entries[i] ? '<span class="answer">'+fmt(final(entries[i]))+'</span>' :
        diagram || '<span class="slot"></span>');
  }
  function answer(q,n) {
    return n === q.length-1 && (!q[0].includes('[[') || !Array.isArray(q.at(-1))) ? '<div class="answer">'+fmt(final(q.at(-1)))+'</div>' : '';
  }
  function steps(q,n) {
    return q.slice(1,n+1).map((line,i) => '<div class="step'+(i===q.length-2?' answer':'')+'">'+fmt(working(line))+'</div>').join('');
  }
  function noteLine(line, on, paper) {
    const [hint,text] = Array.isArray(line) ? line : ['',line];
    return '<div class="note">'+(hint?'<b>'+fmt(hint)+'</b> ':'')+(on?fmt(text):paper?'<span class="rule"></span>':'')+'</div>';
  }
  function colour(p,i) {
    return p.kind==='Topic revision' ? 'navy' : ['rose','gold','green'][Math.min(2,Math.floor(3*(p.start+i)/p.total))];
  }
  function box(p,i,n,active=false,print=false) {
    const q=p.qs[i], index=p.start+i+1;
    return '<div class="box '+colour(p,i)+(active?' active':'')+'" '+(print?'':'tabindex="0" role="button" data-q="'+i+'" aria-label="Question '+index+'"')+'><b class="num">'+index+'</b><div class="question">'+problem(q,n)+
      (print && n ? steps(q,n) : answer(q,n))+'</div></div>';
  }

  const noteText=t=>Array.isArray(t)?'<strong>'+fmt(t[0])+'</strong> '+fmt(t[1]):fmt(t);
  function teachTest(d,n){
    const count=d.notes.length;
    if(d.mode==='bearing'){
      const face='<div class="stage-label">From A</div><div class="challenge">'+fmt(d.lead)+'</div><div class="picture">'+d.art[Math.min(3,n)]+'</div>';
      return '<section class="discovery teaching"><div class="experiment fit">'+face+'</div><div class="reasoning fit"><div class="stage-label">The three rules</div><ol class="teach-list">'+d.notes.map((r,i)=>'<li><span><strong>'+fmt(r[0])+'</strong>'+(n>i?' '+fmt(r[1]):'')+'</span></li>').join('')+'</ol>'+d.reasons.map((r,i)=>n<=count+i?'':i===2?'<div class="takeaway"><div>'+fmt(r)+'</div></div>':'<div class="reason">'+fmt(r)+'</div>').join('')+'</div></section>';
    }
    const left='<div class="stage-label">Key ideas</div><ol class="teach-list">'+d.notes.map((note,i)=>'<li class="'+(i>=n?'pending':'')+'"><span>'+noteText(note)+'</span></li>').join('')+'</ol>';
    const q='<div class="stage-label">Test the idea</div><div class="challenge">'+fmt(d.lead)+'</div>';
    return '<section class="discovery teaching"><div class="experiment fit">'+left+'</div><div class="reasoning fit">'+q+d.reasons.map((r,i)=>n<=count+i?'':i===2?'<div class="takeaway"><b>Conclusion</b><div>'+fmt(r)+'</div></div>':'<div class="reason">'+fmt(r)+'</div>').join('')+'</div></section>';
  }
  function printTest(d,sol){
    if(d.mode==='bearing')return '<div class="investigation"><h3>Three rules of bearings</h3><ol class="teach-list">'+d.notes.map(r=>'<li>'+(sol?noteText(r):'<span class="blanknote"></span>')+'</li>').join('')+'</ol><div class="printstudy"><div class="small-art">'+d.art[sol?3:0]+'</div><div>'+fmt(d.lead)+'</div></div>'+(sol?d.reasons.map(r=>'<div>'+fmt(r)+'</div>').join(''):'<div class="copy-lines"></div>')+'</div>';
    return '<div class="investigation teaching"><h3>Key ideas</h3><ol class="teach-list">'+d.notes.map(t=>'<li>'+(sol?noteText(t):'<span class="blanknote"></span>')+'</li>').join('')+'</ol><h3>Test the idea</h3><div>'+fmt(d.lead)+'</div>'+(sol?d.reasons.map((t,i)=>'<div class="'+(i===2?'identity':'')+'">'+fmt(t)+'</div>').join(''):'<div class="copy-lines"></div>')+'</div>'
  }



  const options=topic.more||[];
  const chosen=options.find(item=>item.id===new URLSearchParams(location.search).get('practice'));
  const pagesForClass=chosen?.pages||topic.pages;
  function openPracticeSelector(){
    const back=chosen?'<a class="back-main" href="?slide='+Number(jump.get('back')||0)+'">Back to lesson</a>':'';
    const where=chosen?Number(jump.get('back')||0):index;
    let rows='',book='';
    for(const [i,page] of topic.pages.entries()){
      if(page.kind!=='You do')continue;
      const colours=[...new Set((page.layout?.bands||page.bands||[]).map(t=>t.colour).filter(c=>c!=='navy'&&c!=='table'))];
      const swatches=colours.map(c=>'<span class="'+c+'" aria-label="'+c+'" title="'+c+'"></span>').join('');
      const standalone=page.id&&page.id!=='rough'?'<button class="printlink" data-print="'+page.id+'" data-page="'+(page.sheet?.endsWith('-2.svg')?2:1)+'" aria-label="Print '+escape(page.title)+'">Print</button>':'';
      book+='<div class="book-choice"><a class="choice" href="?page='+(i+1)+'" data-ref="'+(i+1)+'"><strong>p. '+(i+1)+' &nbsp; '+escape(page.title)+'</strong><span class="palette">'+swatches+'</span></a>'+standalone+'</div>';
    }
    const section=options.length?'<div class="subnav"><button data-bank="1" aria-pressed="true">Extra</button><button data-bank="0" aria-pressed="false">Booklet</button></div>':'';
    for(const item of options){
      const bands=item.levels.map(c=>'<span class="'+c+'" title="'+c+'" aria-label="'+c+'"></span>').join('');
      const current=item===chosen?' aria-current="true"':'';
      const link='?practice='+encodeURIComponent(item.id)+'&back='+where;
      rows+='<a class="choice"'+current+' href="'+link+'"><strong>'+escape(item.title)+'</strong><span class="palette">'+bands+'</span></a>';
    }
    dialog.classList.add('extras');
    dialog.innerHTML='<form method="dialog"><button>Close</button></form><h2>'+escape(topic.title)+'</h2>'+back+section+'<div class="choices">'+(rows||book)+'</div>';
    dialog.onclick=e=>{
      const tab=e.target.closest('[data-bank]'),ref=e.target.closest('[data-ref]');
      const item=e.target.closest('.printlink');
      if(item){
        dialog.close();
        window.LUISA_NAVIGATION.openHandout(item.dataset.print,item.dataset.page,item.getAttribute('aria-label'));
        return;
      }
      if(tab){
        dialog.querySelector('.choices').innerHTML=tab.dataset.bank==='1'?rows:book;
        for(const t of dialog.querySelectorAll('[data-bank]'))t.setAttribute('aria-pressed',String(tab===t));
      }
      if(ref&&!chosen){e.preventDefault();dialog.close();go(slides.findIndex(t=>t.page===Number(ref.dataset.ref)))}
    };
    dialog.onclose=()=>{dialog.classList.remove('extras');dialog.onclick=null;dialog.onclose=null};
    dialog.showModal();
  }
  function nav(delta){
    const s=slides[index];
    if(s.set&&s.only!=null&&!s.full){
      const next=s.only+delta;
      if(s.p.bands[next]){
        const j=slides.findIndex(t=>t.p===s.p&&t.half===Number(next>=s.p.cut));
        slides[j].only=next;slides[j].full=false;slides[j].active=null;go(j);return;
      }
    }
    go(index+delta);
  }



  function sizeOf(d){if(d.mode==="test"||d.mode==="bearing")return d.notes.length+3;return (d.frames ? d.frames.length : 2*d.rows.length-1)+d.why.length+2}
  function table(d,rows,count,partial=0,print=false){
    const cells=(r,i)=>r.map((t,j)=>'<td'+(i===rows.length-1&&d.mode==='polygon'?' class="symbol"':'')+'>'+
      (i<count || i===count&&j<partial || print&&j===0 ? fmt(t):'<span class="unknown">'+(!(d.mode!=="polygon"&&partial===0)&&i===count&&j===partial?'?':'&nbsp;')+'</span>')+'</td>').join('');
    return '<table class="observations"><thead><tr>'+d.headers.map(t=>'<th>'+fmt(t)+'</th>').join('')+'</tr></thead><tbody>'+rows.map((r,i)=>'<tr>'+cells(r,i)+'</tr>').join('')+'</tbody></table>';
  }
  function discovery(d,n){
    if(d.mode==="test"||d.mode==="bearing")return teachTest(d,n);
    const fan=d.mode==='polygon', k=fan?d.frames.length:2*d.rows.length-1, row=Math.floor((n+1)/2);
    const f=fan?d.frames[Math.min(n,k-1)]:null;
    const show=n>=(fan?k:k+1), end=n===sizeOf(d);
    let visual=fan?f.art:d.art?.[Math.min(row,d.art.length-1)]||'';
    let right=fan?table(d,d.rows,n>=k?5:f.rows,n>=k?end?3:n>=k+2?2:1:f.cells):
       table(d,d.rows,row,n%2===0?1:0);
    const why=d.why.map((item,i)=>n>=(fan?k+1+2*i:k+2+i)?'<div class="reason">'+fmt(item)+'</div>':'').join('');
    const ask='<div class="predict">'+fmt(d.ask)+'</div>';
    const rule=end?'<div class="takeaway"><b>Rule</b><div>'+fmt(d.rule)+'</div></div>':'';
    const head='<div class="stage-label">'+(fan&&n<k?'Construct':show?'Explain':'Explore')+'</div>';
    const question='<div class="challenge">'+fmt(d.lead)+'</div>';
    return '<section class="discovery'+(fan?' fan':'')+'"><div class="experiment fit">'+head+question+
       (visual?'<div class="picture">'+visual+'</div>':right)+
       (fan&&n<k?'<div class="caption">'+fmt(f.caption)+'</div>':show?ask:'')+'</div>'+
       '<div class="reasoning fit">'+(visual?right:'<div class="stage-label">'+(show?'Why?':'What do you notice?')+'</div>')+why+rule+'</div></section>';
  }
  function printDiscovery(d,sol){
    if(d.mode==="test"||d.mode==="bearing")return printTest(d,sol);
    const fan=d.mode==='polygon';
    const art=fan?'<div class="fans">'+[3,4,5,6,7].map((n,i)=>d.frames.filter(f=>f.rows===i).at(sol?-1:0).art).join('')+'</div>':
      (d.art?'<div class="small-art">'+d.art[sol?d.art.length-1:0]+'</div>':'');
    const answer=sol?d.why.map(w=>'<div>'+fmt(w)+'</div>').join('')+'<div class="identity">'+fmt(d.rule)+'</div>':'<div class="copy-lines"></div>';
    return '<div class="investigation"><h3>'+escape(d.title)+'</h3><div>'+fmt(d.lead)+'</div><div class="printstudy'+(fan?' wideart':'')+'">'+art+table(d,d.rows,sol?d.rows.length:0,0,true)+'</div><strong>'+fmt(d.ask)+'</strong>'+answer+'</div>';
  }
  function fitStable(){
    main.querySelectorAll('.fit').forEach(node=>{
      node.style.fontSize='';
      node.classList.remove('split-work');
      // Fit diagrams to the height remaining after their own working.
      // Reset on every reveal/resize so a larger screen can use the full area.
      const figures=[...node.querySelectorAll(':scope.scratchpad .step svg:not(.katex svg)')];
      for(const figure of figures)figure.style.maxHeight='';
      if(figures.length && node.scrollHeight>node.clientHeight){
        const heights=figures.map(f=>f.getBoundingClientRect().height);
        const total=heights.reduce((sum,h)=>sum+h,0);
        const free=total-(node.scrollHeight-node.clientHeight)-4;
        if(total>0)figures.forEach((f,i)=>{
          f.style.maxHeight=Math.min(heights[i],Math.max(94,free*heights[i]/total))+'px';
        });
      }
      const px=parseFloat(getComputedStyle(node).fontSize);
      function fitSteps(){
        node.style.fontSize='';
        let size=px;
        while(size>13&&(node.scrollWidth>node.clientWidth+2||node.scrollHeight>node.clientHeight+2)){
          node.style.fontSize=(size=Math.max(13,size-1))+'px';
        }
      }
      fitSteps();
      if(node.matches('.scratchpad') && node.clientWidth>=520 && node.scrollHeight>node.clientHeight+2){
        node.classList.add('split-work');
        fitSteps();
        if(node.scrollWidth>node.clientWidth+2){
          node.classList.remove('split-work');
          fitSteps();
        }
      }
    });
  }



  function prepareSet(p,page){
    p.items=[];
    for(const b of p.bands){
      const cols=b.columns||1;
      let r=0;
      for(const q of b.questions){
        q.idx=p.items.length;q.n=0;q.band=p.bands.indexOf(b);p.items.push(q);
        r+=q.span||1;
      }
      b.r=Math.ceil(r/cols);
      b.w=b.weight||((b.table?b.table.length*.8:0)+(b.intro?.length?0.58:0)+(b.questions[0].cell?0:b.r*(cols>2?1.52:1))+.1);
    }
    const total=p.bands.reduce((s,b)=>s+b.w,0);
    let a=0,best=Infinity;
    for(let i=1;i<p.bands.length;i++){
      a+=p.bands[i-1].w;
      if(Math.abs(a-total/2)<best){best=Math.abs(a-total/2);p.cut=i}
    }
    if(p.id==='1.7.12')p.cut=1;
    for(let half=0;half<2;half++)
      slides.push({p,page,label:p.kind+' · '+(half?'Lower':'Upper'),half,n:0,set:true});
  }
  const onHalf=(s,q)=>s.full||(s.only!=null?q.band===s.only:Number(q.band>=s.p.cut)===s.half);
  function stepSet(s,i,all){
    const list=s.p.items.filter(q=>onHalf(s,q));
    if(all){for(const q of list)q.n=q.steps.length;s.active??=list[0].idx;return}
    const q=i==null?list.find(t=>t.n<t.steps.length):s.p.items[i];
    if(!q)return;
    s.active=q.idx;
    q.n=Math.min(q.steps.length,q.n+1);
  }
  function setMarkup(p,filter,mode){
    const sol=mode==='solutions',live=mode==='live';
    const cell=(q,b,gap=false)=>{
      const reached=q.results?.slice(0,q.n).filter(Boolean).at(-1);
      const shown=sol||live&&(q.n===q.steps.length||reached);
      const work=(sol?q.steps:[reached||q.steps.at(-1)]).map((t,i,a)=>'<span class="'+(i===a.length-1?'ruby':'')+'">'+fmt(t)+'</span>').join(' <span class="arrow">→</span> ');
      const prompt=gap?'':(q.label?'<b>'+fmt(q.label)+'</b> ':'')+fmt(q.prompt);
      return '<div class="source-cell" style="grid-column:span '+(q.span||1)+'" '+(live?'role="button" tabindex="0" data-q="'+q.idx+'" aria-label="'+escape(b.colour+' '+(q.label||'row '+(q.cell?.[0]||q.idx+1)))+'"':'')+'>'+
        '<div class="cell-body">'+prompt+(shown?'<div class="result">'+work+'</div>':'')+'</div></div>';
    };
    return p.bands.filter(filter).map(b=>{
      const gap=!!b.questions[0].cell;
      const grid=b.table?'<table class="source-table">'+b.table.map((row,i)=>'<tr>'+row.map((v,j)=>{
        const q=b.questions.find(t=>t.cell?.[0]===i&&t.cell?.[1]===j);
        return '<td>'+(q?cell(q,b,true):fmt(v))+'</td>';
      }).join('')+'</tr>').join('')+'</table>':'';
      return '<div class="set-band '+b.colour+(gap?' gaps':grid?' supplied':'')+'" style="--weight:'+b.w+';--cols:'+(b.columns||1)+';--nrows:'+b.r+'">'+
      (b.intro?'<div class="directions">'+(b.label?'<b>'+fmt(b.label)+'</b> ':'')+fmt(b.intro)+'</div>':'')+grid+
      (gap?'':'<div class="source-grid">'+b.questions.map(q=>cell(q,b)).join('')+'</div>')+(b.marks?'<div class="marks">['+escape(b.marks)+' marks]</div>':'')+'</div>';
    }).join('');
  }
  function renderSet(s){
    const p=s.p,q=p.items[s.active],b=q?p.bands[q.band]:null;
    main.innerHTML='<section class="projection"><div class="paper-frame"><div class="source-page '+(s.full?'entire':'portion')+'" data-id="'+p.id+'">'+
       setMarkup(p,(_,i)=>s.full||(s.only!=null?i===s.only:Number(i>=p.cut)===s.half),'live')+'</div></div></section>'+
       '<section class="work"><h2>Working'+(q?' · '+escape(b.label||b.colour)+' '+escape(q.label)+' <small>'+q.n+' / '+q.steps.length+'</small>':'')+'</h2>'+
       '<div class="body fit">'+(q?'<div class="task">'+fmt(q.prompt)+'</div>'+steps([q.prompt,...q.steps],q.n):'')+'</div></section>';
    if(q)main.querySelector('[data-q="'+q.idx+'"]')?.classList.add('selected');
  }
  function fitCells(node){
    node.querySelectorAll('.cell-body').forEach(el=>{
      el.style.fontSize='';
      let x=parseFloat(getComputedStyle(el).fontSize);
      while(x>8&&(el.scrollHeight>el.clientHeight+1||el.scrollWidth>el.clientWidth+1)){
        x-=.35; el.style.fontSize=x+'px';
      }
    });
  }
  function resizeSet(){
    fitSource();
    const frame=main.querySelector('.paper-frame');if(!frame)return;
    const el=frame.firstElementChild,zone=frame.parentElement;
    const s=slides[index],p=s.p;
    const total=p.bands.reduce((x,b)=>x+b.w,0), w=p.bands.reduce((x,b,i)=>x+(s.full||(s.only!=null?i===s.only:Number(i>=p.cut)===s.half)?b.w:0),0);
    const single=s.only!=null&&!s.full;
    const height=Math.max(single?Math.min(790,Math.max(505,(zone.clientHeight-12)*700/(zone.clientWidth-12))):0,940*w/total);
    el.classList.toggle('zoom-band',single);
    el.style.height=height+'px';
    const ratio=Math.min((zone.clientWidth-12)/700,(zone.clientHeight-12)/height);
    frame.style.width=700*ratio+'px';frame.style.height=height*ratio+'px';el.style.transform='scale('+ratio+')';
    fitCells(el);
  }
  function printSet(p,sol){
    return '<div class="source-page '+(sol?'key':'blank')+'" data-id="'+p.id+'">'+setMarkup(p,()=>true,sol?'solutions':'blank')+'</div>'
  }
  function fitPrint(){fitCells(document.body);fitKeys()}


  function prepareOriginal(p,page){
    const bands=p.layout.bands;
    if(!bands.length)slides.push({p,page,original:true,label:'You do',n:0,full:true});
    else bands.forEach((b,i)=>slides.push({p,page,original:true,label:'You do · '+(b.colour||'Part '+(i+1)),n:0,b,i,full:false}));
  }
  // Keep the artwork and scale handouts inside the same permission and offline boundary as the lesson.
  const drawings=new Map();
  function sheetURL(p){
    if(!drawings.has(p.sheet)){
      const raw=document.getElementById('sheet-'+p.sheet).textContent;
      drawings.set(p.sheet,'data:image/svg+xml;base64,'+raw.replace(/\s/g,''));
    }
    return drawings.get(p.sheet);
  }
  function clipSheet(p,box,extra=''){
    const l=p.layout;
    const style='position:absolute;max-width:none;width:'+10000/box.w+'%;height:auto;left:'+(-100*box.x/box.w)+'%;top:'+(-100*box.y/box.h)+'%';
    return '<div class="crop '+extra+'" style="--aspect:'+l.width*box.w/(l.height*box.h)+'"><img alt="'+escape(p.title)+'" src="'+sheetURL(p)+'" style="'+style+'"></div>';
  }

  const visibleTargets=s=>(s.p.layout.targets||[]).filter(t=>s.full||t.band===s.i);
  const limitTarget=t=>t.work?.length||1;
  const done=t=>(t.n||0)>=limitTarget(t);
  function stepOriginal(s,i,all){
    const list=visibleTargets(s);
    if(!list.length){if(!s.full&&slides[index+1]?.p===s.p)go(index+1);return}
    if(all){list.forEach(t=>t.n=limitTarget(t));s.active??=list[0].idx;return}
    let t=i==null?list.find(t=>!done(t)):list.find(t=>t.idx===i);
    if(!t)return;
    s.active=t.idx;t.n=Math.min(limitTarget(t),(t.n||0)+1);
  }

  function drawTargets(s,box,list){
    const host=main.querySelector('.data-crop');
    function mount(t,r,word,field=false){
      if(r.x==null)return;
      const button=document.createElement('button');
      button.setAttribute('aria-label',t.label+' · '+(t.colour||'Answer'));
      button.dataset.q=t.idx;button.className='hit-area'+(t.idx===s.active?' current':'')+(field?' field':'');
      button.style.cssText='left:'+(r.x-box.x)*100/box.w+'%;top:'+(r.y-box.y)*100/box.h+'%;width:'+r.w*100/box.w+'%;height:'+r.h*100/box.h+'%';
      if(word)button.innerHTML='<span class="in-answer">'+fmt(word)+'</span>';
      host.append(button);
    }
    for(const t of list){
      for(const r of t.plot||[]){
        if((t.n||0)<r.step)continue;
        const fill=document.createElement('div');
        fill.className=r.graph?'drawn plot-graph':'drawn';
        fill.style.cssText='left:'+(r.x-box.x)*100/box.w+'%;top:'+(r.y-box.y)*100/box.h+'%;width:'+r.w*100/box.w+'%;height:'+r.h*100/box.h+'%';
        fill.innerHTML=r.graph?fmt(t.work[r.step-1]):'<span class="in-answer">'+fmt(r.answer)+'</span>';
        host.append(fill);
      }
      const result=t.work.at(-1);
      if(t.fills?.length){
        t.fills.forEach(r=>mount(t,r,(t.n||0)>=r.step?r.answer:null,true));
      }else{
        mount(t,t,!t.plot?.length&&!t.strip&&!t.table&&done(t)&&!result.includes('<svg')&&result.length<95?result:null);
      }
    }
  }
  function renderOriginal(s){
    const p=s.p,l=p.layout;
    const header=p.id==='3.12.10'&&s.i===1?{...l.header,h:30.6}:l.header;
    const top=!s.full&&header&&header.h>0.5?clipSheet(p,header,'shared'):'';
    const box=s.full?l.content:s.b;
    const cuts=clipSheet(p,box,'data-crop');
    const list=visibleTargets(s);
    const current=list.find(t=>t.idx===s.active);
    const detail=current?steps(['',...current.work],current.n):'';
    const label=current?' · '+escape(current.label)+' &nbsp; '+(current.n||0)+' / '+current.work.length:'';
    const table=list.some(t=>t.fills?.length);
    main.classList.toggle('wide-table',table);
    const cells=list.map(t=>{
      // A strip displays only a short result. The full explanation stays in Working.
      const value=t.work.at(-1).replace(/^About (\d{3}°)\. A protractor reading .*$/, '≈ $1');
      const result=done(t)&&t.strip&&!s.full&&value.length<72&&!value.includes('<svg')?fmt(value):'';
      return '<button type="button" data-q="'+t.idx+'" class="pick '+t.colour+(done(t)?' finished':'')+'" aria-pressed="'+(current===t)+'">'+escape(t.label)+(result?'<span class="in-answer">'+result+'</span>':'')+'</button>'
    }).join('');
    const rail='<div class="answers'+(list.some(t=>t.strip)&&!s.full?' strips':'')+'">'+cells+'</div>';
    main.innerHTML='<section class="original"><div class="cropArea">'+top+cuts+'</div>'+(table?'':rail)+'</section><section class="scratch"><h2>Working'+label+'</h2><div class="scratchpad fit'+(current?' used':'')+'">'+detail+'</div></section>';
    drawTargets(s,box,list);
    $('#all').hidden=!list.length;
    fitSource();
  }
  function fitSource(){
    const area=main.querySelector('.cropArea');if(!area)return;
    const figures=[...area.children],aspects=figures.map(f=>Number(f.style.getPropertyValue('--aspect')));
    let width=Math.min(area.clientWidth-8,(area.clientHeight-12)/aspects.reduce((k,a)=>k+1/a,0));
    figures.forEach((el,i)=>{el.style.width=width+'px';el.style.height=width/aspects[i]+'px'});
    for(const el of main.querySelectorAll('.in-answer')){
      const parent=el.parentElement;
      el.hidden=false;
      const scale=Math.min(1,(parent.clientWidth-(parent.matches('.pick')?34:4))/el.scrollWidth,parent.clientHeight*(parent.matches('.field,.drawn,.pick')?.9:.43)/el.scrollHeight);
      if(parent.matches('.pick') && (scale<.65 || scale*el.scrollHeight<14)){
        el.hidden=true;
        continue;
      }
      el.style.transform='translateX(-50%) scale('+Math.max(.01,scale)+')';
    }
  }
  function printWorked(p){
    const list=p.layout.targets;
    const rows=list.map(t=>'<div class="derivation '+t.colour+'"><b>'+escape(t.label)+'</b> '+t.work.map((u,i)=>'<span class="'+(i===t.work.length-1?'outcome':'')+'">'+fmt(u)+'</span>').join(' <span class="sep">›</span> ')+'</div>');
    return '<div class="typeset-key"><div>'+rows.join('')+'</div></div>';
  }
  function fitKeys(){
    document.querySelectorAll('.typeset-key').forEach(panel=>{
      const el=panel.firstElementChild;
      let best={size:0}, height=panel.clientHeight-4;
      for (let columns of (el.childElementCount<5?[1,2]:[2,1,3])){
        el.style.columnCount=columns;el.style.height=height+'px';
        let low=5,hi=19;
        for(let i=0;i<7;i++){
          let mid=(hi+low)/2;
          el.style.fontSize=mid+'px';
          const ok=el.scrollWidth<=el.clientWidth+1&&el.scrollHeight<=el.clientHeight+1&&![...el.children].some(x=>x.scrollWidth>x.clientWidth+2);
          if(ok)low=mid;else hi=mid;
        }
        if(low>best.size)best={size:low,columns};
      }
      el.style.columnCount=best.columns;el.style.fontSize=best.size+'px';
    })
  }
  function navigationBands(s){
    const nav=$('#colours');
    nav.innerHTML='';nav.hidden=true;
    if(!s.original&&!s.set)return;
    const rows=s.original?s.p.layout.bands:s.p.bands;
    const bands=rows.map((r,i)=>[r.colour,i]).filter(([c])=>c&&c!=='table'&&c!=='navy');
    if(!bands.length)return;
    nav.hidden=false;
    const seen=new Map();
    for(const [colour,i] of bands){
      const count=(seen.get(colour)||0)+1;seen.set(colour,count);
      const button=document.createElement('button');button.className=colour;
      button.textContent=colour[0].toUpperCase()+colour.slice(1)+(count>1?' '+count:'');
      button.setAttribute('aria-pressed',String(!s.full&&(s.original?s.i===i:s.only!=null?s.only===i:Number(i>=s.p.cut)===s.half)));
      button.onclick=()=>{
        const j=slides.findIndex(t=>t.p===s.p&&(s.original?t.i===i:t.half===Number(i>=s.p.cut)));
        if(j<0)return;
        const to=slides[j];to.full=false;
        if(s.set){to.only=to.only===i?null:i;to.active=null;}
        go(j);
      };
      nav.append(button);
    }
  }

  function printOriginal(p,sol){
    if(sol)return printWorked(p);
    if(p.layout.width/p.layout.height < .52) return '<div class="strip-copy"><div class="vector-sheet"><img alt="'+escape(p.title)+'" src="'+sheetURL(p)+'"></div><div class="ruled"></div></div>';
    return '<div class="vector-sheet '+(p.layout.width>p.layout.height?'landscape':'')+'"><img alt="'+escape(p.title)+'" src="'+sheetURL(p)+'"></div>';
  }


  pagesForClass.forEach((p,i)=>{
    const page=i+1;
    if (p.kind==='Working') return;
    if (p.theory) {
      if(p.discover?.length) for(const d of p.discover)slides.push({p,page,label:'Theory',d,n:0});
      else slides.push({p,page,label:'Theory',n:0});
      if(!p.noPair)slides.push({p,page,label:'I do · We do',n:0});
    } else if(p.sheet){prepareOriginal(p,page);
    } else if(p.bands){
      prepareSet(p,page);
    } else {
      p.counts=p.qs.map(()=>0);
      const parts=Math.ceil(p.qs.length/(topic.key==='11-32' && p.kind==='Topic revision'?1:p.qs.some(q=>q[0].split('<svg').length>2 || (q[0].includes('<svg') && q[0].split('\n').length>4))?1:p.qs.some(q=>q[0].includes('<svg') || q[0].length>150)?2:4));
      for(let j=0;j<parts;j++){
        const ids=p.qs.map((_,i)=>i).slice(Math.floor(j*p.qs.length/parts),Math.floor((j+1)*p.qs.length/parts));
        slides.push({p,page,label:p.kind+(parts>1?' · '+(p.start+ids[0]+1)+'–'+(p.start+ids.at(-1)+1):''),ids});
      }
    }
  });
  const select=$('#slide-select');
  $('#more').textContent=options.length?'More practice':'Practice';$('#more').hidden=false;
  $('#more').onclick=openPracticeSelector;
  slides.forEach(s=>select.add(new Option((chosen?'Extra ':'p. ')+s.page+' · '+s.label+' · '+(s.d?.title||s.p.title))));
  let index=0, start;
  try {const saved=Number(localStorage.getItem(key));if (!chosen&&slides[saved]) index=saved;} catch {}
  const jump=new URLSearchParams(location.search);
  const initial=slides.findIndex(s=>s.page===Number(jump.get('page')));
  if(initial>=0)index=initial;
  if(jump.has('slide'))index=Math.max(0,Math.min(slides.length-1,Number(jump.get('slide'))||0));
  function fit(root) {
    root.querySelectorAll('.fit').forEach(node=>{
      node.style.fontSize='';
      let px=parseFloat(getComputedStyle(node).fontSize);
      while(px>12 && (node.scrollWidth>node.clientWidth+2 || node.scrollHeight>node.clientHeight+2)){
        px=Math.max(12,px-1);
        node.style.fontSize=px+'px';
      }
    });
  }
  function render() {
    const s=slides[index], p=s.p;
    $('#lesson-title').textContent=s.d?.title||p.title;
    $('#notes').hidden=!s.d||s.n<sizeOf(s.d)||!p.theory?.length||s.d!==p.discover.at(-1)||slides.some(t=>t.p===p&&t.d&&t.n<sizeOf(t.d));
    $('#view').hidden=!(s.set||s.original&&s.b);
    $('#view').textContent=s.full?(s.original?'Band':'Half'):'Full';
    $('#all').hidden=false;

    main.classList.remove('wide-table');
    navigationBands(s);
    $('#clear').textContent=s.original&&!visibleTargets(s).length?'Clear ink':'Reset exercise';
    main.classList.toggle('has-source',!!s.original);
    $('.counter').textContent=s.d?s.n+' / '+sizeOf(s.d):'';
    main.dataset.inkId=index+'-'+(s.full||false)+'-'+(s.only??'');
    main.classList.toggle('has-set',!!s.set);
    $('#context').textContent=[classCode(year),innerWidth<=900?(s.d?.title||p.title):topic.title,s.label].filter(Boolean).join(' · ');
    $('#compact-slide').textContent=(chosen?'Extra ':'p. ')+s.page;
    select.selectedIndex=index;
    $('#previous').disabled=!index;
    $('#next').disabled=index===slides.length-1;
    $('#pupil').href='../../courses/pupils/'+topic.key+'.pdf#page='+s.page;
    $('#worked').href='worked.pdf#page='+s.page;
    if(chosen){
      $('#worked').textContent='Print sheet';
      $('#worked').href='#print-sheet';
      $('#worked').onclick=e=>{
        e.preventDefault();
        window.LUISA_NAVIGATION.openHandout(chosen.id,s.page,chosen.title);
      };
      $('#pupil').textContent='Back to lesson';
      $('#pupil').href='?slide='+Number(jump.get('back')||0);
    }
    if(s.d)main.innerHTML=discovery(s.d,s.n);
    else if(s.original)renderOriginal(s);
    else if(s.set)renderSet(s);
    else if(s.ids){
      const i=s.active, q=p.qs[i];
      main.innerHTML='<section class="sheet" style="--rows:'+s.ids.length+'">'+s.ids.map(j=>box(p,j,p.counts[j],i===j)).join('')+
        '</section><section class="work"><h2>Working'+(q?' · '+(p.start+i+1):'')+'</h2><div class="body fit">'+(q?steps(q,p.counts[i]):'')+'</div></section>';
      main.querySelectorAll('.question').forEach(n=>{
        n.classList.add('fit');
        if(n.querySelectorAll('svg').length>1)n.classList.add('multiple');
      });
    } else if(s.label==='Theory'){
      main.innerHTML='<section class="theory"><h2>Theory</h2><div class="body fit">'+p.theory.map((x,i)=>i<=s.n?noteLine(x,i<s.n,false):'').join('')+'</div></section>';
    } else {
      const panel=(title,q,n)=>'<section><h2>'+title+'</h2><div class="body fit"><div class="task">'+problem(q,n)+'</div>'+steps(q,n)+'</div></section>';
      main.innerHTML=panel('I do',p.i,Math.min(s.n,p.i.length-1))+(s.n>=p.i.length?panel('We do',p.we,s.n-p.i.length):'<section></section>');
    }
    fitStable();if(s.set)resizeSet();window.dispatchEvent(new Event('luisa-changed'));
    if(!chosen)try {localStorage.setItem(key,String(index));} catch {}
  }
  function go(i) {
    if(slides[i]) {index=i;render();}
  }
  function reveal(i,all=false) {
    const s=slides[index],p=s.p;
    if(s.original){stepOriginal(s,i,all);render();return}
    if(s.d)s.n=all?sizeOf(s.d):Math.min(sizeOf(s.d),s.n+1);
    else if(s.set)stepSet(s,i,all);
    else if(s.ids) {
      const unfinished=j=>p.counts[j]<p.qs[j].length-1;
      if(all){
        for (const j of s.ids) p.counts[j]=p.qs[j].length-1;
        s.active=s.ids.at(-1);
      } else {
        const j=i??s.ids.find(unfinished);
        if(j==null)return;
        s.active=j;
        if(unfinished(j))p.counts[j]++;
      }
    } else {
      const limit=s.label==='Theory'?p.theory.length:
        s.n<p.i.length-1?p.i.length-1:s.n===p.i.length-1?p.i.length:p.i.length+p.we.length-1;
      s.n=all?limit:Math.min(limit,s.n+1);
    }
    render();
  }
  function reset() {
    const s=slides[index];
    if(s.original){
      for(const t of s.p.layout.targets||[])t.n=0;
      for(const slide of slides)if(slide.p===s.p)slide.active=null;
    } else if(s.set){
      for(const q of s.p.items)q.n=0;
      for(const slide of slides)if(slide.p===s.p)slide.active=null;
    } else if(s.ids) {
      for(const t of slides) if(t.ids && t.p.cycle===s.p.cycle){
        t.p.counts.fill(0);
        delete t.active;
      }
    } else s.n=0;
    render();
  }
  $('#reset').remove();
  $('#view').onclick=()=>{const s=slides[index];s.full=!s.full;s.only=null;s.active=null;render();main.focus()};
  const dialog=$('.note-dialog');
  $('#notes').onclick=()=>{
    const {p}=slides[index];
    dialog.innerHTML='<form method="dialog"><button>Close</button></form><h2>'+escape(p.title)+'</h2>'+p.theory.map(x=>noteLine(x,true,false)).join('');
    dialog.showModal();
  };
  $('#clear').onclick=reset;
  $('#all').onclick=()=>reveal(null,true);
  $('#previous').onclick=()=>nav(-1);
  $('#next').onclick=()=>nav(1);
  $('#next-step').onclick=()=>reveal();
  $('#fullscreen').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen?.();
  select.onchange=()=>{go(select.selectedIndex);select.blur();};
  let lastSwipe=-Infinity;
  main.onclick=e=>{
    if(performance.now()-lastSwipe<420)return;
    const cell=e.target.closest('[data-q]');
    reveal(cell?Number(cell.dataset.q):undefined);
  };
  main.addEventListener('touchstart',e=>{start=e.touches.length===1?e.touches[0]:null;},{passive:true});
  main.addEventListener('touchend',e=>{
    if(!start)return;
    const x=e.changedTouches[0].clientX-start.clientX,y=e.changedTouches[0].clientY-start.clientY;
    start=null;
    if(Math.abs(x)>54 && Math.abs(x)>1.45*Math.abs(y)){
      lastSwipe=performance.now();nav(x<0?1:-1);
    }
  },{passive:true});
  document.addEventListener('keydown',e=>{
    if(dialog.open||e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey ||
      e.target.closest('input,select,textarea,#luisa-picker,[contenteditable]') || $('#luisa-picker:not([hidden])'))return;
    if(e.key===' ' || e.key==='ArrowRight' || e.key==='ArrowLeft') {
      e.preventDefault();
      // On touch laptops the last tapped button may otherwise click again on Space-up.
      if(e.key===' ' && e.target.closest('button,a,[data-q]')) e.target.blur();
      if(!e.repeat) e.key===' '?reveal():nav(e.key==='ArrowRight'?1:-1);
    } else if (e.key==='Enter' && e.target.closest('[data-q]'))reveal(Number(e.target.closest('[data-q]').dataset.q));
  });
  window.addEventListener('resize',()=>{fitStable();resizeSet()});
  window.addEventListener('pageshow',e=>{if(e.persisted)location.reload();});
  render();
  document.fonts.ready.then(()=>{fitStable();resizeSet()});
  window.printBook=async worked=>{
    document.body.className='printing'+(['11-32','11-9'].includes(topic.key) || (worked && ['11-28','11-38'].includes(topic.key))?' construction':'');
    document.body.innerHTML=topic.pages.map((p,i)=>{
      const model=(q,label,on)=>'<div class="model"><h3>'+label+'</h3><div class="fit">'+problem(q,on?q.length-1:0)+(on?steps(q,q.length-1):'')+'</div></div>';
      let body='';
      if(p.kind==='Working')body='<div class="ruled"></div>';
      else if(p.sheet)body=printOriginal(p,worked);
      else if(p.bands)body='<div class="printset">'+printSet(p,worked)+'</div>';
      else if(p.discover?.length)body='<div class="study-wrap"><div class="discoverprint">'+p.discover.map(d=>printDiscovery(d,worked)).join('')+'</div></div>'+(p.noPair?'':'<div class="models">'+model(p.i,'I do',worked)+(worked?model(p.we,'We do',true):'')+'</div>');
      else if(p.theory)body='<div class="notepad fit">'+p.theory.map(t=>noteLine(t,worked,true)).join('')+'</div><div class="models">'+model(p.i,'I do',worked)+(worked?model(p.we,'We do',true):'')+'</div>';
      else body='<div class="grid" style="--rows:'+Math.ceil(p.qs.length/2)+'">'+p.qs.map((q,j)=>box(p,j,worked?q.length-1:0,false,true)).join('')+'</div>';
      const nameline=(i===0||p.kind==='Topic revision'&&!p.start)?'<div class="name">Name <span></span> Class <span></span></div>':'';
      const layout = topic.key==='11-9' && p.kind==='Topic revision' && !p.start ? 'bearings' : '';
      return '<article class="'+layout+'"><div class="folio"><b>'+escape(topic.year)+' &nbsp; / &nbsp; '+escape(topic.title)+'</b><span>'+(worked?'Solutions &nbsp; · &nbsp; ':'')+'p. '+(i+1)+'</span></div>'+
        nameline+'<div class="headline"><h2>'+escape(p.kind)+'</h2><h1>'+escape(p.title)+'</h1></div>'+body+'</article>';
    }).join('');
    document.querySelectorAll('.question').forEach(n=>n.classList.add('fit'));
    if(!worked && classCode(year)&& !new URLSearchParams(location.search).has('generic')){
      document.querySelectorAll('.name span:last-child').forEach(n=>{n.textContent=classCode(year);});
    }
    await Promise.all([...document.images].map(i=>i.decode()));
    await document.fonts.ready;
    fit(document.body);fitPrint();
    document.querySelectorAll('.investigation').forEach(el=>{
      let size=parseFloat(getComputedStyle(el).fontSize);
      while(size>11&&(el.scrollHeight>el.clientHeight+1||el.scrollWidth>el.clientWidth+1)){size-=.25;el.style.fontSize=size+'px'}
    });
  };
  if(classCode(year)&&!chosen&& !new URLSearchParams(location.search).has('generic')) {
    const link = document.createElement('a');
    link.href='?print=1';
    link.target='_blank';
    link.rel='noopener';
    link.textContent='Print '+classCode(year);
    $('.bar').append(link);
    if(new URLSearchParams(location.search).get('print')==='1'){
      window.printBook(false).then(()=>window.print());
    }
  }
})();
