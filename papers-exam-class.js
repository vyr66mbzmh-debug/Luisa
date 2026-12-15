/* Recipient selections are ephemeral. Never add these to paper state or history. */
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const box=$('class-print');
  if (!box) return;
  const meta=document.querySelector('meta[name="luisa-preferences"]');
  const selected=new Map(), checked=new Set();
  let classes=[],mode=0,loading=false;
  const notice=t=>{$('class-note').textContent=t};
  const on=(id,event,cb)=>$(id).addEventListener(event,cb);
  const cls=()=>classes.find(g=>g.code===$('exam-class').value);
  const visible=()=> (cls()?.members||[]).filter(p=>p.name.toLowerCase().includes($('class-find').value.trim().toLowerCase()));
  function label(text,active,fn) {
    const row=document.createElement('label'), input=document.createElement('input');
    input.type='checkbox';input.checked=active;
    input.onchange=()=>{fn(input.checked);draw()};
    row.append(input,text);$('class-choices').append(row);return input;
  }
  const mark=(group,p,yes)=>{
    if(!yes)selected.delete(p.number);
    else if(!selected.has(p.number))selected.set(p.number,{...p,group:group.code});
  };
  function draw(){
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
      b.onclick=()=>{selected.delete(p.number);if(mode===1){mode=2;checked.clear()}draw()};
      $('class-picked').append(b);
    }
    $('class-choices').scrollTop=scroll;
    $('class-total').textContent='Current selection ('+selected.size+')';
    notice($('class-personal').checked?(selected.size?selected.size+' named papers · Download the ZIP from the preview.':'Select pupils or untick individual papers.'):'One unnamed paper.');
  }
  function reset(){
    selected.clear();checked.clear();$('class-find').value='';$('exam-class').value='';
    $('class-personal').checked=false;mode=0;draw();
  }
  const ada = new URL('https://adazmq.marlboroughcollege.org/AL/exam-classes.html');
  const direct = document.querySelector('meta[name="exam-teacher"]');
  let popup, watcher;
  function accept(groups) {
    if(!Array.isArray(groups)||!groups.length){notice('No classes are assigned to this teacher.');return}
    classes=groups;
    $('exam-class').replaceChildren(new Option('Choose a class',''),...classes.map(g=>new Option(g.label,g.code)));
    $('class-controls').hidden=false;
    draw();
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
      disconnect();classes=[];reset();
      $('exam-class').replaceChildren();
      $('class-controls').hidden=$('class-content').hidden=true;
      $('class-open').setAttribute('aria-expanded','false');
    });
  }
  box.querySelectorAll('[data-class-mode]').forEach((b,i)=>b.onclick=()=>{
    if(mode===i)return;
    if(i!==2){selected.clear();checked.clear();$('exam-class').value=''}
    $('class-find').value='';mode=i;draw();
  });
  on('exam-class','change',()=>{
    if(!mode){selected.clear();for(const p of cls()?.members||[])mark(cls(),p,true)}
    $('class-find').value='';draw();
  });
  on('class-find','input',draw);on('class-personal','change',draw);on('class-clear','click',reset);
  window.LuisaClassPrint={reset,recipients(){
    if(!$('class-personal').checked)return [];
    if(!selected.size)throw Error('Choose pupils for individual papers or untick the option.');
    return [...selected.values()];
  }};
})();
