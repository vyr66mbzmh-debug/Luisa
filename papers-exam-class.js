/* Recipient selections are ephemeral. Never add these to paper state or history. */
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const box=$('class-print');
  if (!box) return;
  const meta=document.querySelector('meta[name="luisa-preferences"]');
  const selected=new Map(), checked=new Set(), supplied=new Map();
  let classes=[],mode=0,loading=false,edited=false,lastClass;
  const active=()=>window.LuisaHistory.currentClass();
  const activeYear=()=>active().match(/^[LU]6/i)?.[0].toUpperCase()||'';
  let held=false;
  function summaryClasses(){
    if(held)return [];
    const codes=new Set([...selected.values()].map(p=>p.group));
    if(mode===1)for(const code of checked)codes.add(code);
    if(!mode&&cls())codes.add(cls().code);
    return [...codes].sort();
  }
  function setYear(year){
    // Connecting the owner picker can expand a short label into an ISAMS code.
    // This is still the same class and must keep any manual year.
    const group=!held&&!mode&&cls()&&!direct&&cls().label.toLowerCase()===active().toLowerCase()
      ?active():summaryClasses().join(',')||active();
    document.dispatchEvent(new CustomEvent('luisa-exam-year',{detail:{year,group}}));
  }
  const notice=t=>{$('class-note').textContent=t};
  const on=(id,event,cb)=>$(id).addEventListener(event,cb);
  const cls=()=>classes.find(g=>g.code===$('exam-class').value);
  const visible=()=> (cls()?.members||[]).filter(p=>p.name.toLowerCase().includes($('class-find').value.trim().toLowerCase()));
  function label(text,active,fn) {
    const row=document.createElement('label'), input=document.createElement('input');
    input.type='checkbox';input.checked=active;
    input.onchange=()=>{held=false;edited=true;fn(input.checked);draw()};
    row.append(input,text);$('class-choices').append(row);return input;
  }
  const mark=(group,p,yes)=>{
    if(!yes)selected.delete(p.number);
    else if(!selected.has(p.number))selected.set(p.number,{...p,group:group.code,year:group.year});
  };
  function selectClass(group){
    selected.clear();
    $('exam-class').value=group?.code||'';
    for(const p of group?.members||[])mark(group,p,true);
  }
  let fromPicker=false;
  function syncClass(force=false){
    const code=active();
    if(!force&&lastClass===code)return;
    // Explicit changes of the top class control also retarget a single-class paper.
    if(!force&&lastClass!==undefined&&!mode&&!fromPicker){
      if(cls()&&edited&&selected.size<cls().members.length){
        // Preserve a deliberate subset without silently printing a new batch.
        held=true;
        $('class-personal').checked=false;
      }else{
        edited=false;
        if($('class-personal').checked)$('class-personal').checked=false;
      }
    }
    lastClass=code;
    if(!classes.length){setYear(activeYear());return}
    // Never silently replace a custom list of individuals or multiple classes.
    if(!mode&&!edited){
      const group=classes.find(g=>g.code===code);
      // The public owner edition has short display labels instead of ISAMS codes.
      const matches=!direct&&code?classes.filter(g=>g.label.toLowerCase()===code.toLowerCase()):[];
      selectClass(group||(matches.length===1?matches[0]:null));
    }
    draw();
  }
  function draw(notifyYear=true){
    const scroll=$('class-choices').scrollTop;
    $('class-choices').replaceChildren();$('class-picked').replaceChildren();
    $('exam-class').hidden=mode===1;$('class-find').hidden=mode!==2;
    box.querySelectorAll('[data-class-mode]').forEach((b,i)=>b.setAttribute('aria-pressed',mode===i));
    if(mode===1) {
      for(const group of classes)label(group.label+' ('+group.members.length+')',checked.has(group.code),yes=>{
        if(yes)checked.add(group.code);else checked.delete(group.code);
        selected.clear();
        for(const g of classes)if(checked.has(g.code))for(const p of g.members)mark(g,p,true);
      });
    }else if(cls()){
      const members=visible();
      if(members.length){
        const count=members.filter(p=>selected.has(p.number)).length;
        const all=label($('class-find').value?'Select matches':'Select all',count===members.length,yes=>members.forEach(p=>mark(cls(),p,yes)));
        all.indeterminate=count>0&&count<members.length;
      }
      for(const p of members)label(p.name,selected.has(p.number),yes=>mark(cls(),p,yes));
    }
    for(const p of selected.values()){
      const b=document.createElement('button');b.type='button';b.className='quiet';
      b.textContent=p.name+' · '+p.group+' ×';b.setAttribute('aria-label','Remove '+p.name);
      b.onclick=()=>{held=false;edited=true;selected.delete(p.number);if(mode===1){mode=2;checked.clear()}draw()};
      $('class-picked').append(b);
    }
    $('class-missing').replaceChildren();
    for(const p of selected.values()){
      if(p.surname!=='' || !$('class-personal').checked)continue;
      const row=document.createElement('label'), input=document.createElement('input');
      row.className='field';
      input.type='text';input.maxLength=80;input.autocomplete='off';
      input.value=supplied.get(p.number)||'';
      input.oninput=()=>supplied.set(p.number,input.value.trim());
      row.append('Surname for '+p.preferred+' · '+p.group+' (this paper only)',input);
      $('class-missing').append(row);
    }
    $('class-open').textContent=held?'Review retained pupils · Individual papers off':'Choose classes and pupils';
    const years=new Set([...selected.values()].map(p=>p.year));
    if(mode===1)for(const g of classes)if(checked.has(g.code))years.add(g.year);
    if(!mode&&cls())years.add(cls().year);
    $('exam-year-warning').hidden=years.size<2;
    if(notifyYear)setYear(held?activeYear():years.size>1?'Sixth Form':[...years][0]||activeYear());
    $('class-choices').scrollTop=scroll;
    $('class-total').textContent='Current selection ('+selected.size+')';
    notice($('class-personal').checked?(selected.size?selected.size+' named papers · Choose a pupil in the preview or download the class set.':'Select pupils or untick individual papers.'):'One unnamed paper.');
  }
  function clearSelection(notifyYear=true){
    held=false;selected.clear();checked.clear();supplied.clear();$('class-find').value='';$('exam-class').value='';
    $('class-personal').checked=false;mode=0;edited=false;
    draw(notifyYear);
  }
  const ada = new URL('https://adazmq.marlboroughcollege.org/AL/exam-classes.html');
  const direct = document.querySelector('meta[name="exam-teacher"]');
  let popup, watcher;
  function accept(groups) {
    if(!Array.isArray(groups))return;
    classes=groups.filter(g=>/^(L6|U6)/i.test(g.code)).map(g=>({
      ...g,year:g.code.slice(0,2).toUpperCase(),
      members:g.members.map(p=>({...p,name:[p.preferred,p.surname].filter(Boolean).join(' ')}))
    })).sort((a,b)=>Number(Boolean(b.own))-Number(Boolean(a.own))||a.label.localeCompare(b.label,'en',{numeric:true}));
    if(!classes.length){notice('No A-level classes are available.');return}
    const options=[new Option('Choose a class','')];
    classes.forEach((g,i)=>{
      if(i&&classes[i-1].own&&!g.own){
        const separator=new Option('── Other A-level classes ──','');
        separator.disabled=true;options.push(separator);
      }
      options.push(new Option(g.label,g.code));
    });
    $('exam-class').replaceChildren(...options);
    $('class-controls').hidden=false;
    syncClass(true);
  }
  function disconnect() {
    clearInterval(watcher);
    popup?.close();
    popup=null;
  }
  window.addEventListener('message', event=>{
    if (!popup || event.source!==popup || event.origin!==ada.origin ||
        event.data?.type!=='luisa-exam-classes') return;
    disconnect();
    accept(event.data.classes);
  });
  async function load(){
    if(loading||classes.length)return;
    if(!direct){
      if(location.origin!=='https://fmq-6d9.pages.dev'){
        notice('Open the live Luisa site to connect to your ADA teacher account.');
        return;
      }
      disconnect();
      popup=window.open(ada.href,'_blank','popup,width=560,height=650');
      if(!popup){notice('Allow pop-ups for Luisa, then reopen this panel.');return}
      notice('Confirm your teacher account in the ADA window to load your classes.');
      watcher=setInterval(()=>{
        if(popup?.closed){disconnect();notice('No classes connected. Reopen this panel to try again.')}
      },500);
      return;
    }
    loading=true;
    try{
      const response=await fetch('exam-classes',{cache:'no-store',redirect:'error'});
      if(!response.ok)throw Error();
      accept((await response.json()).classes);
    }catch{notice('Class lists need an online ADA teacher sign-in. Reopen to retry.')}
    finally{loading=false}
  }
  if(direct||meta?.content==='local'){
    box.hidden=false;
    on('class-open','click',()=>{
      const panel=$('class-content');
      panel.hidden=!panel.hidden;
      $('class-open').setAttribute('aria-expanded',String(!panel.hidden));
      if(!panel.hidden)load();
      else disconnect();
    });
    window.addEventListener('pagehide',()=>{
      // Reuse may already have written the incoming paper to session storage.
      disconnect();classes=[];clearSelection(false);
      $('exam-class').replaceChildren();
      $('class-controls').hidden=$('class-content').hidden=true;
      $('class-open').setAttribute('aria-expanded','false');
    });
  }
  box.querySelectorAll('[data-class-mode]').forEach((b,i)=>b.onclick=()=>{
    if(mode===i)return;
    held=false;
    if(i!==2){selected.clear();checked.clear();$('exam-class').value=''}
    $('class-find').value='';mode=i;draw();
  });
  on('exam-class','change',()=>{
    held=false;
    edited=true;
    if(!mode){
      const group=cls();
      selectClass(group);
      fromPicker=true;
      try{document.dispatchEvent(new CustomEvent('luisa-history-class',{detail:group&&{code:group.code,label:group.label}}))}
      finally{fromPicker=false}
    }
    $('class-find').value='';draw();
  });
  on('class-find','input',draw);on('class-personal','change',()=>{held=false;draw()});on('class-clear','click',()=>clearSelection());
  window.LuisaClassPrint={syncClass,summaryClasses,reset(){clearSelection(false);syncClass(true)},recipients(){
    if(!$('class-personal').checked)return [];
    if(!selected.size)throw Error('Choose pupils for individual papers or untick the option.');
    return [...selected.values()].map(p=>{
      const surname=p.surname||supplied.get(p.number);
      if(!surname||!p.preferred)throw Error('Complete the missing surname in Choose classes and pupils before printing.');
      return {...p,surname,name:p.preferred+' '+surname};
    }).sort((a,b)=>a.surname.localeCompare(b.surname,'en')||a.name.localeCompare(b.name,'en'));
  }};
})();
