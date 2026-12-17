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
  const local=()=>JSON.parse(localStorage.getItem(key)||'[]').map((item,i)=>({...item,number:item.number||i+1}));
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
  registerAliases([['further-maths-a-level/pure-core-2/further-calculus/2.30/q4',
    'further-maths-a-level/pure-core-2/hyperbolic-functions/2.20/q13']]);
  const questionURL=new URL('question-history',base);
  const questionKey=key+':questions';
  const overrideKey=key+':class';
  const scope=ada?meta.dataset.scope:'owner';
  const empty=()=>({personal:{},coverage:{},positions:{},classes:[],lesson:'local'});
  let data=empty(), active='', questionFailed=false;
  const aliases=id=>groups.get(id)||[id];
  const owned=(obj,k)=>obj&&Object.hasOwn(obj,k)?obj[k]:undefined;
  function last(map,id){
    let latest='';
    for(const q of aliases(id))latest=Math.max(0,Date.parse(owned(map,q))||0,latest);
    return latest;
  }
  const covered=id=>last(data.coverage[active],id);
  const viewed=id=>!active&&last(data.personal,id);
  function used(id){
    if(viewed(id)||active&&covered(id))return true;
    for(const q of aliases(id))for(const paper of references.get(q)||[]){
      if((paper.state.historyClass||'')===active)return true;
    }
    return false;
  }
  const validClass=code=>!code||data.classes.some(c=>c.code===code);
  async function loadQuestions(){
    try {
      if(ada){
        const r=await fetch(questionURL,{cache:'no-store',redirect:'error',signal:AbortSignal.timeout(6000)});
        if(!r.ok)throw Error();
        const state=await r.json();
        if(!Array.isArray(state.classes))throw Error();
        data=state;
      }else{
        Object.assign(data,JSON.parse(localStorage.getItem(questionKey)||'{}'));
        const roster=document.querySelector('script[data-roster]')?.dataset.roster;
        if(roster)try{
          const r=await fetch(roster,{signal:AbortSignal.timeout(4000)});
          const labels=Object.keys(await r.json()).filter(k=>/^[LU]6/i.test(k));
          data.classes=labels.map(code=>({code,label:code}));
        }catch{/* General stays available offline. */}
        data.lesson=new Date().toLocaleDateString('en-GB');
      }
      const manual=JSON.parse(sessionStorage.getItem(overrideKey)||'null');
      const code=manual&&manual.scope===scope&&manual.lesson===data.lesson?manual.code:data.suggested;
      active=validClass(code)?code||'':'';
    }catch{questionFailed=true}
  }
  let activity;
  function mountClasses(container,refresh,catalogue=[],sourceLabel){
    if(!container||!data.classes.length)return;
    container.hidden=false;
    container.classList.add('history-classes');
    container.setAttribute('role','group');
    container.setAttribute('aria-label','Question history');
    const buttons=new Map();
    function choose(code){
      if(!validClass(code))return;
      active=code;
      activity?.update();
      try{sessionStorage.setItem(overrideKey,JSON.stringify({scope,lesson:data.lesson,code}))}catch{}
      for(const [k,b] of buttons)b.setAttribute('aria-pressed',String(k===active));
      refresh();
    }
    container.replaceChildren();
    for(const {code,label} of [{code:'',label:'General'},...data.classes]){
      const b=document.createElement('button');
      b.type='button';b.textContent=label;b.setAttribute('aria-pressed',String(code===active));
      b.onclick=()=>choose(code);
      buttons.set(code,b);container.append(b);
    }
    const lookup=new Map(catalogue.map(q=>[q.id,q]));
    function describe(id){
      const row=[...aliases(id)].map(k=>lookup.get(k)).find(Boolean);
      if(row)return {topic:row.bookTitle+' · '+row.topicTitle,question:sourceLabel(row).replace(/^Source: /,'')};
      const parts=id.split('/');
      return {topic:(parts[2]||'Other questions').replaceAll('-',' '),question:parts.slice(-2).join(' · ')};
    }
    activity=window.LuisaActivity.mount(container,{ada,groups,data,current:()=>active,describe});
    document.addEventListener('luisa-history-class',event=>{
      const match=data.classes.find(c=>c.code===event.detail?.code)||
        (!ada&&data.classes.find(c=>c.label.toLowerCase()===event.detail?.label?.toLowerCase()));
      choose(match?.code||'');
    });
  }
  async function changeQuestion(action,code,ids=[],position=''){
    if(questionFailed)throw Error('Question history unavailable');
    let seen=new Date().toISOString();
    if(ada){
      const body=new URLSearchParams({_csrf:meta.dataset.csrf,action,code,position});
      for(const q of ids)body.append('question',q);
      const response=await fetch(questionURL,{method:'POST',body,keepalive:true,redirect:'error'});
      if(!response.ok)throw Error('History unavailable');
      seen=(await response.json()).seen;
    }else Object.assign(data,JSON.parse(localStorage.getItem(questionKey)||'{}'));
    const {positions,personal,coverage}=data;
    const shared=coverage[code]??=Object.create(null);
    if(action==='position')positions[code]=position;
    else if(action==='complete')(code?shared:personal)[ids[0]]=seen;
    else for(const q of ids){
      delete shared[q];
      if(!code)delete personal[q];
    }
    if(!ada)localStorage.setItem(questionKey,JSON.stringify({personal,coverage,positions}));
  }
  function complete(id){
    if(!id)return Promise.resolve();
    const code=active;
    return pending=pending.catch(()=>{}).then(()=>changeQuestion('complete',code,[id]));
  }
  function rememberPosition(value){
    const code=active;
    if(!value||data.positions[code]===value)return Promise.resolve();
    return pending=pending.catch(()=>{}).then(()=>changeQuestion('position',code,[],value)).catch(()=>{});
  }
  const position=()=>data.positions[active]||null;
  function previous(id,except){
    const papers=new Set();
    for(const alias of groups.get(id)||[id])for(const item of references.get(alias)||[]){
      if(item.id!==except&&(item.state.historyClass||"")===active)papers.add(item);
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
  const ready=Promise.all([read(),loadQuestions()]);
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
    pending=pending.catch(()=>{}).then(async()=>{
      let n;
      if(ada){
        const response=await post(new URLSearchParams({paper:payload}));
        n=Number(response.headers.get('X-Paper-Number'));
      }else writeLocal(merged=>{
        n=merged.get(id)?.number||Math.max(Number(localStorage.getItem(key+':last'))||0,
          ...Array.from(merged.values(),paper=>paper.number))+1;
        merged.set(id,{...item,number:n});
      });
      if(n)item.number=n;
      store.set(id,item);rebuild();
    });
    return pending;
  }
  function edit(id,action,title=''){
    title=title.trim();
    if(!['rename','delete'].includes(action)||(action==='rename'&&(!title||title.length>160)))return Promise.reject(Error('Invalid edit'));
    const change=items=>{
      const paper=items.get(id);
      if(!paper)throw Error('Paper unavailable');
      if(action==='delete'){
        items.delete(id);
      }else{
        paper.label=title;
        if(paper.exam)Object.assign(paper.exam,{title,titleEdited:true});
      }
    };
    pending=pending.catch(()=>{}).then(async()=>{
      if(ada)await post(new URLSearchParams({action,id,title}));
      else writeLocal(items=>{
        if(action==='delete')localStorage.setItem(key+':last',String(Math.max(
          Number(localStorage.getItem(key+':last'))||0,items.get(id)?.number||0)));
        change(items);
      });
      change(store);
      rebuild();
    });
    return pending;
  }
  function reset(id){
    const code=active,keys=groups.get(id)||new Set([id]);
    const clear=items=>{
      for(const item of items.values())if((item.state.historyClass||"")===code)item.used=item.used.filter(q=>!keys.has(q));
    };
    pending=pending.catch(()=>{}).then(async()=>{
      await changeQuestion('reset',code,[...keys]);
      if(ada)await post(new URLSearchParams([['historyClass',code],...[...keys].map(q=>['reset',q])]));
      else writeLocal(clear);
      clear(store);rebuild();
    });
    return pending;
  }
  function open(item){
    const s=item.state;
    if(s.fromSkill&&!s.selected[0].startsWith('im/')){
      const [course,book,topic,skill,q]=s.selected[0].split('/');
      location.assign(new URL('by-skill.html#'+new URLSearchParams({course,book,topic,skill,question:q?.slice(1)}),base));
    }else reuse(item);
  }
  function badge(host,actions,id,refresh,except){
    const items=id?previous(id,except):[];
    host.replaceChildren();
    actions.querySelector('.reset-history')?.remove();
    const seen=id&&viewed(id),shown=id&&covered(id);
    const has=Boolean(items.length||seen||shown);
    host.hidden=!has&&!failed&&!questionFailed;
    host.closest('.selected-item,.question-card,.past-choice')?.classList.toggle('has-history',has);
    const date=d=>new Date(d).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric',timeZone:'Europe/London'});
    function indicator(type,text){
      const tag=document.createElement('span');
      tag.className='history-tag history-'+type;
      tag.textContent=text;host.append(tag);return tag;
    }
    if(failed||questionFailed)indicator('paper','History unavailable');
    if(activity&&id){
      host.dataset.activityId=id;
      activity.count(host);
    }else delete host.dataset.activityId;
    if(!has)return;
    host.hidden=false;
    if(shown)indicator('class','Covered in class on '+date(shown));
    if(seen)indicator('view',(host.id==='used-state'?'Solution viewed on ':'Seen in Questions on ')+date(seen));
    if(items.length){
      const tag=indicator('paper','Previously selected on '+date(Math.max(...items.map(p=>Date.parse(p.date))))+' in ');
      items.forEach((item,i)=>{
        if(i)tag.append(i===items.length-1?' and ':', ');
        const link=document.createElement('button');
        link.type='button';link.className='paper-ref';link.textContent=number(item);
        link.onclick=()=>open(item);
        tag.append(link);
      });
    }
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
    const previewKey='luisa-preview-v130';
    try{
      const keep=JSON.parse(sessionStorage.getItem(previewKey)||'[]').filter(([draft])=>draft!==state.draft);
      sessionStorage.setItem(previewKey,JSON.stringify(keep));
    }catch{}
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
    const hide=document.getElementById('exclude-previous');
    ready.then(()=>{hide.disabled=failed||questionFailed});
    hide.onchange=refresh;
  }
  window.LuisaHistory={complete,position,rememberPosition,mountClasses,independent:id=>activity?.lookup(id)??null,classLabel:code=>data.classes.find(c=>c.code===code)?.label||code,currentClass:()=>active,ready,newId,used,number,registerAliases,badge,markPicker,list,save,edit,reuse,picker,failed:()=>failed,flush:()=>pending};
})();
