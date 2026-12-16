// A reference contains search parameters and question IDs. Print recipients never enter this store.
(() => {
  'use strict';
  const meta=document.querySelector('meta[name="luisa-preferences"]');
  const base=new URL('./',document.currentScript.src), ada=meta?.content==='ada';
  const key='luisa-history-v1:'+base.pathname;
  const endpoint=new URL('paper-history',base);
  // Numbers follow first insertion, independently of the date used to sort recent papers.
  const store=new Map(), references=new Map(), groups=new Map();
  const number=item=>'Paper '+String(item.number).padStart(3,'0');
  const local=()=>JSON.parse(localStorage.getItem(key)||'[]').map((item,i)=>({...item,number:i+1}));
  function rebuild(){
    references.clear();
    for(const item of store.values())for(const id of item.used){
      if(!references.has(id))references.set(id,new Set());
      references.get(id).add(item);
    }
  }
  function registerAliases(pairs){
    for(const [id,original] of pairs){
      if(!original||id===original)continue;
      const group=new Set([...(groups.get(id)||[id]),...(groups.get(original)||[original])]);
      for(const key of group)groups.set(key,group);
    }
  }
  function used(id){
    if(references.has(id))return true;
    for(const alias of groups.get(id)||[])if(references.has(alias))return true;
    return false;
  }
  function previous(id,except){
    const papers=new Set();
    for(const alias of groups.get(id)||[id])for(const item of references.get(alias)||[]){
      if(item.id!==except)papers.add(item);
    }
    return [...papers].sort((a,b)=>a.number-b.number);
  }
  let failed=false;
  async function read(){
    try {
      let items;
      if(ada){
        const response=await fetch(endpoint,{cache:'no-store',redirect:'error',signal:AbortSignal.timeout(6000)});
        if(!response.ok)throw Error();
        items=(await response.json()).papers;
      }else items=local();
      store.clear();
      items.forEach(item=>store.set(item.id,item));
      rebuild();failed=false;
    }catch{failed=true}
  }
  const ready=read();
  let pending=ready;
  const list=()=>[...store.values()].sort((a,b)=>b.date.localeCompare(a.date)||b.number-a.number);
  const newId=()=>Array.from(crypto.getRandomValues(new Uint8Array(16)),n=>n.toString(16).padStart(2,'0')).join('');
  async function post(body){
    body.set('_csrf',meta.dataset.csrf);
    const response=await fetch(endpoint,{method:'POST',body,keepalive:body.toString().length<48000,redirect:'error'});
    if(!response.ok)throw Error('Could not update your paper history.');
    return response;
  }
  function writeLocal(change){
    if(failed)throw Error('Storage unavailable');
    const merged=new Map(local().map(item=>[item.id,item]));
    change(merged);
    localStorage.setItem(key,JSON.stringify([...merged.values()]));
  }
  function save(state,label,exam=null,id=newId(),aliases=[]){
    const prior=store.get(id);
    // Keep resets when an edit simply moves an existing question or adds another.
    const muted=new Set(prior?.state.selected.filter(q=>!prior.used.includes(q)));
    const active=state.selected.flatMap((q,i)=>muted.has(q)?[]:[q,aliases[i]||q]);
    const item=JSON.parse(JSON.stringify({id,date:new Date().toISOString(),state,label,exam,
      used:[...new Set([...(prior?.used||[]),...active])]}));
    const payload=JSON.stringify(item);
    item.number=prior?.number||Math.max(0,...list().map(p=>p.number))+1;
    store.set(id,item);rebuild();
    pending=pending.catch(()=>{}).then(async()=>{
      let n;
      if(ada){
        const response=await post(new URLSearchParams({paper:payload}));
        n=Number(response.headers.get('X-Paper-Number'));
      }else writeLocal(merged=>{
        n=merged.get(id)?.number||merged.size+1;
        merged.set(id,{...item,number:n});
      });
      if(n)store.get(id).number=n;
    });
    return pending;
  }
  function reset(id){
    const keys=groups.get(id)||new Set([id]);
    const clear=items=>{
      for(const item of items.values())item.used=item.used.filter(q=>!keys.has(q));
    };
    pending=pending.catch(()=>{}).then(async()=>{
      if(ada)await post(new URLSearchParams([...keys].map(q=>['reset',q])));
      else writeLocal(clear);
      clear(store);rebuild();
    });
    return pending;
  }
  function open(item){
    const s=item.state;
    if(s.fromSkill&&!s.selected[0].startsWith('im/')){
      const [course,book,topic,skill,q]=s.selected[0].split('/');
      location.assign(new URL('./#'+new URLSearchParams({course,book,topic,skill,question:q?.slice(1)}),base));
    }else reuse(item);
  }
  function badge(host,actions,id,refresh,except){
    const items=id?previous(id,except):[];
    host.replaceChildren();
    actions.querySelector('.reset-history')?.remove();
    host.hidden=!items.length&&!failed;
    host.closest('.selected-item,.question-card,.past-choice')?.classList.toggle('has-history',!!items.length);
    if(!items.length){
      if(failed)host.textContent='History unavailable';
      return;
    }
    host.append('Previously selected in ');
    items.forEach((item,i)=>{
      if(i)host.append(i===items.length-1?' and ':', ');
      const link=document.createElement('button');
      link.type='button';link.className='paper-ref';link.textContent=number(item);
      link.onclick=()=>open(item);
      host.append(link);
    });
    const button=document.createElement('button');
    button.type='button';button.className='reset-history';button.textContent='↺ Reset';
    button.setAttribute('aria-label','Reset selection history for this question');
    button.onclick=async()=>{
      button.disabled=true;
      try{await reset(id);refresh()}
      catch{button.disabled=false;button.textContent='Reset failed · Retry'}
    };
    actions.append(button);
  }
  function markPicker(id,refresh){
    const host=document.getElementById('used-state');
    badge(host,host.parentElement,id,refresh);
  }
  function reuse(item,filters=false){
    const state={...item.state};
    if(filters){state.selected=[];state.selectionOrder=[]}
    const existing=JSON.parse(sessionStorage.getItem('luisa-papers-v1')||'null');
    if(existing?.version===4){
      const other=state.draft==='practice'?'exam':'practice';
      const {selected,selectionOrder,order}=existing;
      state.drafts={[other]:existing.draft===other?{selected,selectionOrder,order}:existing.drafts?.[other]};
    }
    if(item.exam){
      // A copy starts a new exam period without changing the archived original.
      sessionStorage.setItem('luisa-papers-exam-v1',JSON.stringify({...item.exam,monthEdited:false}));
    }
    sessionStorage.setItem('luisa-papers-v1',JSON.stringify(state));
    location.assign(new URL('papers.html',base));
  }
  function picker(current,refresh){
    const button=document.getElementById('use-question'), hide=document.getElementById('exclude-previous');
    if(!button)return;
    ready.then(()=>{hide.disabled=failed});
    hide.onchange=refresh;
    button.onclick=async()=>{
      const {id,label,fromSkill}=current();
      if(!id)return;
      button.disabled=true;
      try{
        await save({version:4,draft:'practice',fromSkill,selected:[id],selectionOrder:[id],order:'selection',count:'1'},label);
        refresh();
      }catch{button.textContent='Could not save · Retry';button.disabled=false}
    };
  }
  window.LuisaHistory={ready,newId,used,number,registerAliases,badge,markPicker,list,save,reuse,picker,failed:()=>failed,flush:()=>pending};
})();
