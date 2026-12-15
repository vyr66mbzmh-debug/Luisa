// A reference contains search parameters and question IDs. Print recipients never enter this store.
(() => {
  'use strict';
  const meta=document.querySelector('meta[name="luisa-preferences"]');
  const base=new URL('./',document.currentScript.src), ada=meta?.content==='ada';
  const key='luisa-history-v1:'+base.pathname;
  const endpoint=new URL('paper-history',base);
  const store=new Map(), seen=new Set();
  const index=item=>{
    store.set(item.id,item);
    for(const id of [...item.used,...item.state.selected])seen.add(id);
  };
  let failed=false;
  const ready=(async()=>{
    try {
      if(ada){
        const response=await fetch(endpoint,{cache:'no-store',redirect:'error',signal:AbortSignal.timeout(6000)});
        if(!response.ok)throw Error();
        (await response.json()).papers.forEach(index);
      } else JSON.parse(localStorage.getItem(key)||'[]').forEach(index);
    }catch{ failed=true; }
  })();
  let pending=ready;
  const list=()=>[...store.values()].sort((a,b)=>b.date.localeCompare(a.date));
  const newId=()=>Array.from(crypto.getRandomValues(new Uint8Array(16)),n=>n.toString(16).padStart(2,'0')).join('');
  function save(state,label,exam=null,id=newId(),aliases=[]){
    const item=JSON.parse(JSON.stringify({id,date:new Date().toISOString(),state,label,exam,
      used:[...new Set([...(store.get(id)?.used||[]),...state.selected,...aliases])]}));
    index(item);
    pending=pending.catch(()=>{}).then(async()=>{
      if(ada){
        const body=new URLSearchParams({_csrf:meta.dataset.csrf,paper:JSON.stringify(item)});
        const response=await fetch(endpoint,{method:'POST',body,keepalive:body.toString().length<48000,redirect:'error'});
        if(!response.ok)throw Error('Cannot save this paper to your account.');
      }else{
        if(failed)throw Error('Storage unavailable');
        const combined=new Map(JSON.parse(localStorage.getItem(key)||'[]').map(r=>[r.id,r]));
        combined.set(item.id,item);
        localStorage.setItem(key,JSON.stringify([...combined.values()]));
      }
    });
    return pending;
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
  window.LuisaHistory={ready,newId,used:id=>seen.has(id),list,save,reuse,picker,failed:()=>failed,flush:()=>pending};
})();
