(() => {
  'use strict';
  if (location.hash.length > 30) {
    sessionStorage.setItem('editor', location.hash.slice(1));
    history.replaceState(null,'',location.pathname + location.search);
  }
  const page = location.pathname.slice(1,-5);
  const key = new URLSearchParams(location.search).get('series') || page;
  const el = (tag, text='') => Object.assign(document.createElement(tag), {textContent:text});
  const main = document.querySelector('main');
  const bar = el('div');
  bar.className = 'editing';
  main.before(bar);
  const note = el('span');
  note.setAttribute('role','status');
  const modal = el('dialog');
  document.body.append(modal);
  function button(label, click, type='') {
    const b = el('button',label);
    b.type='button'; b.className=type;
    b.onclick = async () => {
      b.disabled = true;
      try { await click(); } catch (error) { alert(error.message); }
      finally { b.disabled=false; }
    };
    return b;
  }
  async function api(path, payload) {
    const r = await fetch('/'+path, {
      method:payload?'POST':'GET',headers:{Authorization:'Bearer '+sessionStorage.getItem('editor')},
      body:payload instanceof File ? payload : JSON.stringify(payload)
    });
    const result = await r.json();
    if (!r.ok) throw Error(result.error || 'Reopen the private Extensions editor from the Mac.');
    return result;
  }
  let state;
  async function save(data,restore) {
    await api('save',{tag:state.tag,data,restore});
    location.reload();
  }
  function field(title, value, max=140) {
    const label = el('label',title);
    const input = el('input');
    input.value=value||''; input.maxLength=max;
    label.append(input); modal.append(label);
    return input;
  }
  function open() { if (!modal.open) modal.showModal(); }
  function form(groupId, itemId, category=false) {
    const data = structuredClone(state.data);
    const group = data.groups.find(g=>g.id===groupId);
    const rows = category ? data.groups : group.items;
    const row = rows.find(i=>i.id===itemId) || {id:crypto.randomUUID(), ...(category?{items:[]}: {})};
    const existing = rows.includes(row);
    modal.replaceChildren(el('h2',(existing?'Edit ':'New ')+(category?'series':'resource')));
    const title=field('Classroom title', row.title);
    const caption=field(category?'Subtitle':'Description',category?row.subtitle:row.description,category?240:500);
    const lesson=row.url==='lesson';
    const isFile = row.url && !lesson && !row.url.startsWith('https://');
    const url=category||lesson ? null : field('YouTube or website URL',isFile?'':row.url,1500);
    const file=el('input');
    if (!lesson) {
      const label=el('label',category?'Series logo · PNG or JPEG':isFile?'Replace current file, or enter a URL':'Or choose a PDF, PNG or JPEG · up to 20 MB');
      file.type='file'; file.accept=category?'image/png,image/jpeg':'application/pdf,image/png,image/jpeg';
      label.append(file); modal.append(label);
    }
    if (url) {
      file.onchange=()=>{if(file.files.length) url.value='';};
      url.oninput=()=>{if(url.value) file.value='';};
    }
    const submit=button('Save & preview', async()=>{
      if (!title.value.trim()) throw Error('Enter a title.');
      if (url?.value && file.files.length) throw Error('Choose either a link or a file.');
      if (file.files[0]?.size > 20*1024*1024) throw Error('Choose a file up to 20 MB.');
      const upload=file.files.length ? (await api('upload',file.files[0])).name : '';
      row.title=title.value;
      if (category) { row.subtitle=caption.value; row.logo=upload||row.logo||''; }
      else {
        row.description=caption.value;
        row.url=lesson?'lesson':upload||url.value.trim()||(isFile?row.url:'');
      }
      if (!rows.includes(row)) rows.push(row);
      await save(data);
    },'gold');
    modal.append(submit,button('Cancel',()=>list(groupId)));
    open();
  }
  function list(id) {
    const data=structuredClone(state.data);
    const group=data.groups.find(g=>g.id===id);
    const rows=group ? group.items : data.groups;
    modal.replaceChildren(el('h2',group?.title||'Mathematical extensions'));
    modal.append(button(group?'+ Add resource':'+ Add series',()=>form(id,null,!group),'gold'));
    if (group) modal.append(button('Edit series',()=>form(null,id,true)));
    modal.append(button('Close',()=>modal.close()));
    rows.forEach((row,i)=>{
      const line=el('div'); line.className='edit-row';
      const title=el('strong',(row.removed?'Removed · ':row.hidden?'Hidden · ':'')+row.title);
      line.append(title);
      const change = async fn=>{fn();await save(data);};
      const movable = group || i>=3;
      if (!row.removed) {
        line.append(button('Edit',()=>form(id,row.id,!group)));
        if (movable) {
          for (const d of [-1,1]) {
            if (i+d<(group?0:3)||i+d>=rows.length) continue;
            const move=button(d<0?'↑':'↓',()=>change(()=>rows.splice(i+d,0,...rows.splice(i,1))));
            move.setAttribute('aria-label',(d<0?'Move up ':'Move down ')+row.title);
            line.append(move);
          }
          line.append(button(row.hidden?'Show':'Hide',()=>change(()=>row.hidden=!row.hidden)));
        }
      }
      if (movable) line.append(button(row.removed?'Restore':'Remove',()=>change(()=>row.removed=!row.removed)));
      modal.append(line);
    });
    open();
  }
  function revisions(){
    modal.replaceChildren(el('h2','Published revisions'),el('p','Restore a version as a private draft. Dates are UTC.'));
    modal.append(button('Close',()=>modal.close()));
    for(const stamp of state.history) {
      const row=el('div'); row.className='edit-row';
      row.append(el('strong',stamp.split('.')[0]),button('Restore draft',async()=>{
        if(confirm('Replace the current draft with this revision?')) await save(null,stamp);
      }));
      modal.append(row);
    }
    open();
  }
  function publish(){
    modal.replaceChildren(el('h2','Publish the whole library?'),el('p','All visible entries will be public. Check the links in preview and confirm you have permission to share every file. Hidden entries and drafts remain on this Mac.'));
    for (const g of state.data.groups.filter(g=>!g.hidden&&!g.removed)) {
      modal.append(el('strong',g.title),el('p',g.items.filter(i=>!i.hidden&&!i.removed).map(i=>i.title).join(' · ') || 'No visible entries'));
    }
    const status=el('p');
    modal.append(status,button('Publish now',async()=>{
      status.textContent='Publishing and checking the live library…';
      try {
        state=await api('publish',{tag:state.tag});
        modal.close();note.textContent='Published · verified';
      } catch(error) {status.textContent=error.message;}
    },'gold'),button('Cancel',()=>modal.close()));
    open();
  }
  // Keep course and lesson links on the live host. This server exposes no course content.
  for(const a of document.querySelectorAll('a[href]')){
    const url=new URL(a.href);
    if(url.origin===location.origin&&!/\/(extensions|number-theory|quantitative-finance|matrices-and-vectors)\.html$/.test(url.pathname)){
      a.href='https://fmq-6d9.pages.dev'+url.pathname+url.search+url.hash;
      a.target='_blank';a.rel='noopener';
    }
  }
  api('draft').then(async result=>{
    state=result;
    note.textContent=(await api('library.json')).revision===state.published?'Private preview · up to date':'Private draft · unpublished';
    bar.append(button('✎ Edit',()=>list(key),'gold'),note,button('History',revisions),button('Publish…',publish,'navy'));
  }).catch(err=>{bar.textContent=err.message;});
})();
