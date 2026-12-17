// Teacher-only class activity. Keep the snapshot in memory and never put it in
// history, the offline pack, a saved paper or the URL.
(() => {
  'use strict';
  const root=new URL('./',document.currentScript.src);
  const teacherSite=new URL('https://adazmq.marlboroughcollege.org/AL/');
  const node=(tag,text='',cls='')=>{
    const el=document.createElement(tag);
    el.textContent=text;
    if(cls)el.className=cls;
    return el;
  };
  function button(text,click,cls=''){
    const b=node('button',text,cls);
    b.type='button';b.onclick=click;
    return b;
  }
  const date=t=>new Date(t).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric',timeZone:'Europe/London'});
  function mount(container,{ada,groups,data,current,describe}){
    const canonical=q=>groups.get(q)?.values().next().value||q;
    const builder=document.getElementById('papers-main');
    const sheet=node('main','','activity-sheet');
    sheet.hidden=true;
    const tab=button('Analytics',open,'activity-tab');
    const note=node('small','','activity-note');
    note.setAttribute('role','status');
    const connect=button('Connect class counts',consent,'activity-tab');
    let snapshot=[],popup,selected='',days=0,controller;
    const view=()=>snapshot.find(c=>c.code===current());
    function count(host){
      host.querySelector('.activity-count')?.remove();
      const group=view();
      if(group&&host.dataset.activityId){
        const n=group.counts.get(canonical(host.dataset.activityId))||0;
        const square=node('span',String(n),'activity-count');
        square.title=group.label+' · '+n+' of '+group.size+' pupils viewed the full solution independently';
        square.setAttribute('aria-label',square.title);
        square.setAttribute('role','img');
        host.prepend(square);
      }
      host.hidden=!host.childElementCount;
    }
    function update(){
      document.querySelectorAll('[data-activity-id]').forEach(count);
      note.textContent=view()?'■ Pupils who viewed the full solution independently':current()&&snapshot.length?'Class counts unavailable':'';
    }
    function collect(seen){
      const latest=new Map();
      for(const [q,value] of Object.entries(seen)){
        const id=canonical(q),stamp=Date.parse(value);
        if(stamp>(latest.get(id)||0))latest.set(id,stamp);
      }
      return latest;
    }
    function prepare(group){
      const counts=new Map();
      const pupils=group.pupils.map(p=>{
        const seen=collect(p.seen);
        for(const id of seen.keys())counts.set(id,1+(counts.get(id)||0));
        return {name:p.name,seen};
      });
      return {...group,pupils,size:pupils.length,counts};
    }
    async function load(){
      controller?.abort();
      const request=controller=new AbortController();
      const timeout=setTimeout(()=>request.abort(),12000);
      try{
        const reply=await fetch(new URL('class-activity',root),{cache:'no-store',redirect:'error',signal:request.signal});
        if(!reply.ok)throw Error();
        const results=await reply.json();
        if(controller!==request)return;
        snapshot=results.classes.map(prepare);
        update();
        document.dispatchEvent(new Event('luisa-activity'));
        if(!sheet.hidden)render();
      }catch{
        if(controller!==request)return;
        snapshot=[];update();
        note.replaceChildren(button('Retry class counts',load));
        if(!sheet.hidden)render();
      }finally{clearTimeout(timeout)}
    }
    function consent(){
      popup?.close();
      popup=window.open(new URL('class-activity.html',teacherSite),'_blank','popup,width=540,height=520');
      note.textContent=popup?'Confirm access on ADA.':'Allow pop-ups to connect to ADA.';
    }
    function receive(event){
      if(!popup||event.source!==popup||event.origin!==teacherSite.origin)return;
      if(event.data?.type==='luisa-counts-ready'){
        popup.postMessage({type:'luisa-question-aliases',groups:[...new Set(groups.values())].map(s=>[...s])},teacherSite.origin);
      }else if(event.data?.type==='luisa-counts'){
        popup.close();popup=null;
        snapshot=[];
        for(const local of data.classes){
          const matches=event.data.classes.filter(c=>c.code===local.code||c.label.toLowerCase()===local.label.toLowerCase());
          if(matches.length===1)snapshot.push({...local,size:matches[0].size,counts:new Map(Object.entries(matches[0].counts))});
        }
        connect.textContent='Refresh counts';
        if(!tab.isConnected)container.append(tab);
        update();
        document.dispatchEvent(new Event('luisa-activity'));
        if(!snapshot.length)note.textContent='No matching classes. Open Analytics on ADA.';
      }
    }
    function open(){
      if(!ada||!builder){
        window.open(new URL('papers.html#analytics',ada?root:teacherSite),'_blank','noopener');
        return;
      }
      selected=current();
      builder.hidden=true;
      sheet.hidden=false;
      if(snapshot.length)render();
      else sheet.replaceChildren(node('h1','Class analytics'),node('p','Loading class activity…'),button('Build a paper',back));
      sheet.scrollIntoView({block:'start'});
      sheet.querySelector('h1').focus({preventScroll:true});
      if(!snapshot.length)load();
    }
    function back(){
      sheet.hidden=true;sheet.replaceChildren();builder.hidden=false;
      if(location.hash==='#analytics')history.replaceState(null,'',location.pathname+location.search);
      tab.focus();
    }
    function render(){
      const heading=node('h1','Class analytics');
      heading.tabIndex=-1;
      const nav=node('div','','history-classes');
      nav.append(button('Build a paper',back),button('Analytics',()=>{},'activity-tab'),button('Refresh',load));
      nav.children[1].setAttribute('aria-pressed','true');
      sheet.replaceChildren(nav,heading);
      const group=snapshot.find(c=>c.code===selected)||snapshot[0];
      if(!group){
        sheet.append(node('p','No verified class data to display. Check your ADA sign-in and class register.'));
        return;
      }
      selected=group.code;
      const filters=node('div','','history-classes');
      for(const c of snapshot){
        const b=button(c.label,()=>{selected=c.code;render()});
        b.setAttribute('aria-pressed',String(c===group));
        filters.append(b);
      }
      const period=node('select');
      period.setAttribute('aria-label','Activity period');
      for(const d of [0,30,7])period.add(new Option(d?'Last '+d+' days':'All recorded activity',String(d),false,days===d));
      period.onchange=()=>{days=Number(period.value);render()};
      filters.append(period);
      const since=days?Date.now()-days*86400000:0;
      const ids=new Set();
      const rows=group.pupils.map(({name,seen})=>{
        const items=[...seen].filter(([,t])=>t>=since).sort((a,b)=>b[1]-a[1]);
        for(const [q] of items)ids.add(q);
        return {name,items};
      });
      const covered=[...collect(group.coverage||{}).values()].filter(t=>t>=since).length;
      const metrics=node('div','','activity-metrics');
      for(const [value,label] of [
        [rows.filter(p=>p.items.length).length+' / '+group.size,'Active pupils'],
        [rows.reduce((sum,p)=>sum+p.items.length,0),'Independent views'],
        [ids.size,'Distinct questions'],
        [covered,'Shown in class this school year']
      ]){
        const stat=node('div');
        stat.append(node('strong',String(value)),node('span',label));
        metrics.append(stat);
      }
      sheet.append(filters,metrics,node('p','Each pupil counts once per question, on their latest full solution view. Views do not measure marks. Class demonstrations are separate.','activity-help'));
      if(!rows.length)sheet.append(node('p','There are no pupils on this class register.'));
      else if(!ids.size)sheet.append(node('p','No independent views recorded for this period.'));
      for(const {name,items} of rows){
        const detail=node('details');
        const summary=node('summary');
        summary.append(node('strong',name),node('span',items.length+(items.length===1?' question':' questions')),node('span',items.length?date(items[0][1]):'—'));
        detail.append(summary);
        detail.ontoggle=()=>{
          if(!detail.open||detail.childElementCount>1)return;
          if(!items.length)detail.append(node('p','No independent views in this period.'));
          const byTopic=new Map();
          for(const [id,stamp] of items){
            const {topic,question}=describe(id);
            if(!byTopic.has(topic))byTopic.set(topic,[]);
            byTopic.get(topic).push(question+' · '+date(stamp));
          }
          for(const [topic,questions] of byTopic){
            detail.append(node('h3',topic+' · '+questions.length));
            for(const q of questions)detail.append(node('p',q));
          }
        };
        sheet.append(detail);
      }
    }
    if(ada){
      if(builder)builder.after(sheet);
      container.append(tab,note);
      if(builder&&location.hash==='#analytics')open();
      else load();
    }else if(location.origin==='https://fmq-6d9.pages.dev'){
      container.append(connect,note);
      window.addEventListener('message',receive);
    }
    window.addEventListener('pagehide',()=>{
      controller?.abort();controller=null;
      popup?.close();popup=null;
      snapshot=[];sheet.replaceChildren();update();
      if(!ada){tab.remove();connect.textContent='Connect class counts'}
    });
    window.addEventListener('pageshow',e=>{if(ada&&e.persisted)load()});
    return {update,count,lookup(id){return view()?.counts.get(canonical(id))??(view()?0:null)}};
  }
  window.LuisaActivity={mount};
})();
