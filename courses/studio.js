/* Classroom viewer and matched print layouts. Solutions arrive only in the
   authenticated lesson pack. No answer data is saved in the browser. */
(() => {
  'use strict';
  const $ = s => document.querySelector(s), main = $('main');
  const topic = window.TOPIC || JSON.parse($('#topic-data').textContent), year = document.documentElement.dataset.year;
  const {groupKey, classCode} = window.IGCSE_ACCESS;
  const key = 'luisa-position:' + groupKey(year) + ':' + topic.key;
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
    return fmt(q[0]).replace(/\[\[(\d+)\]\](\s*<svg\b[\s\S]*?<\/svg>)?/g,(_,i,diagram) =>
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
  topic.pages.forEach((p,i)=>{
    const page=i+1;
    if (p.kind==='Working') return;
    if (p.theory) {
      slides.push({p,page,label:'Theory',n:0},{p,page,label:'I do · We do',n:0});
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
  slides.forEach(s=>select.add(new Option('p. '+s.page+' · '+s.label+' · '+s.p.title)));
  let index=0, start;
  try {const saved=Number(localStorage.getItem(key));if (slides[saved]) index=saved;} catch {}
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
    $('#lesson-title').textContent=p.title;
    $('#context').textContent=[classCode(year),topic.title,s.label].filter(Boolean).join(' · ');
    $('#compact-slide').textContent='p. '+s.page;
    select.selectedIndex=index;
    $('#previous').disabled=!index;
    $('#next').disabled=index===slides.length-1;
    $('#pupil').href='../../courses/pupils/'+topic.key+'.pdf#page='+s.page;
    $('#worked').href='worked.pdf#page='+s.page;
    if(s.ids){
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
    fit(main);
    try {localStorage.setItem(key,String(index));} catch {}
  }
  function go(i) {
    if(slides[i]) {index=i;render();}
  }
  function reveal(i,all=false) {
    const s=slides[index],p=s.p;
    if(s.ids) {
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
    if(s.ids) {
      for(const t of slides) if(t.ids && t.p.cycle===s.p.cycle){
        t.p.counts.fill(0);
        delete t.active;
      }
    } else s.n=0;
    render();
  }
  $('#reset').remove();
  $('#clear').onclick=reset;
  $('#all').onclick=()=>reveal(null,true);
  $('#previous').onclick=()=>go(index-1);
  $('#next').onclick=()=>go(index+1);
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
      lastSwipe=performance.now();go(index+(x<0?1:-1));
    }
  },{passive:true});
  document.addEventListener('keydown',e=>{
    if(e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey ||
      e.target.closest('input,select,textarea,#luisa-picker,[contenteditable]') || $('#luisa-picker:not([hidden])'))return;
    if(e.key===' ' || e.key==='ArrowRight' || e.key==='ArrowLeft') {
      e.preventDefault();
      // On touch laptops the last tapped button may otherwise click again on Space-up.
      if(e.key===' ' && e.target.closest('button,a,[data-q]')) e.target.blur();
      if(!e.repeat) e.key===' '?reveal():go(index+(e.key==='ArrowRight'?1:-1));
    } else if (e.key==='Enter' && e.target.closest('[data-q]'))reveal(Number(e.target.closest('[data-q]').dataset.q));
  });
  window.addEventListener('resize',()=>fit(main));
  window.addEventListener('pageshow',e=>{if(e.persisted)location.reload();});
  render();
  document.fonts.ready.then(()=>fit(main));
  window.printBook=async worked=>{
    document.body.className='printing'+(['11-32','11-9'].includes(topic.key) || (worked && ['11-28','11-38'].includes(topic.key))?' construction':'');
    document.body.innerHTML=topic.pages.map((p,i)=>{
      const model=(q,label,on)=>'<div class="model"><h3>'+label+'</h3><div class="fit">'+problem(q,on?q.length-1:0)+(on?steps(q,q.length-1):'')+'</div></div>';
      let body='';
      if(p.kind==='Working')body='<div class="ruled"></div>';
      else if(p.theory)body='<div class="notepad fit">'+p.theory.map(t=>noteLine(t,worked,true)).join('')+'</div><div class="models">'+model(p.i,'I do',worked)+(worked?model(p.we,'We do',true):'')+'</div>';
      else body='<div class="grid" style="--rows:'+Math.ceil(p.qs.length/2)+'">'+p.qs.map((q,j)=>box(p,j,worked?q.length-1:0,false,true)).join('')+'</div>';
      const nameline=(i===0||p.kind==='Topic revision'&&!p.start)?'<div class="name">Name <span></span> Class <span></span></div>':'';
      const layout = topic.key==='11-9' && p.kind==='Topic revision' && !p.start ? 'bearings' : '';
      return '<article class="'+layout+'"><div class="folio"><b>'+escape(topic.year)+' &nbsp; / &nbsp; '+escape(topic.title)+'</b><span>'+(worked?'Solutions &nbsp; · &nbsp; ':'')+'p. '+(i+1)+'</span></div>'+
        nameline+'<div class="headline"><h2>'+escape(p.kind)+'</h2><h1>'+escape(p.title)+'</h1></div>'+body+'</article>';
    }).join('');
    document.querySelectorAll('.question').forEach(n=>n.classList.add('fit'));
    if(!worked && classCode(year)){
      document.querySelectorAll('.name span:last-child').forEach(n=>{n.textContent=classCode(year);});
    }
    await document.fonts.ready;
    fit(document.body);
  };
  if(classCode(year)) {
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
