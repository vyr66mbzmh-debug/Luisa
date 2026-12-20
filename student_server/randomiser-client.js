/* Shared wheel presentation. ADA and the Cloudflare owner edition provide distinct draw services. */
(() => {
  'use strict';
  const documentDialog = /\/document-viewer(?:\.html)?\/?$/.test(location.pathname)
    && window.frameElement?.matches('iframe[role="dialog"]');
  if (window !== window.top && !documentDialog) return;
  if (document.getElementById('luisa-picker-toggle')) return;
  const banner = document.querySelector('body > header, [role="banner"], .library-header, .slide-toolbar, .extension-header, header');
  if (!banner || banner.classList.contains('pirate-header')) return;
  const ownerAsset = document.currentScript?.dataset.roster;
  const local = ownerAsset ? window.luisaOwnerWheel(new URL(ownerAsset, document.baseURI)) : null;
  const config = local ? null : JSON.parse(document.getElementById('luisa-picker-config').textContent);
  const root = config && new URL(config.root, location.href);
  const geo = banner.querySelector('a[href*="geogebra.org"]');
  const style = document.createElement('style');
  style.textContent = `
  #luisa-picker-toggle{display:inline-flex;align-items:center;justify-content:center;width:42px;height:42px;padding:8px;background:transparent;color:#e1bb76;border:1px solid transparent;border-radius:6px;cursor:pointer;flex-shrink:0}
  #luisa-picker-toggle.picker-entrance{position:fixed;top:max(8px,env(safe-area-inset-top));right:max(12px,env(safe-area-inset-right));z-index:20;color:#193b56}
  .pirate-controls #luisa-picker-toggle{width:32px;padding:4px}
  @media(max-width:550px){#luisa-picker-toggle{width:30px;height:32px;padding:3px}.pirate-controls #luisa-picker-toggle{width:26px}}
  @media print{#luisa-picker-toggle,#luisa-picker{display:none!important}}
  #luisa-picker-toggle:hover,#luisa-picker-toggle[aria-expanded=true]{border-color:#b99960;background:#ffffff12}
  #luisa-picker-toggle svg{width:25px;height:25px;stroke:currentColor;fill:none;stroke-width:1.5}
  #luisa-picker{box-sizing:border-box;position:fixed;margin:0;z-index:10050;width:min(352px,calc(100vw - 24px));padding:18px;border:1px solid #cbd7df;border-radius:10px;background:#fff;color:#193b56;box-shadow:0 10px 32px #102b4326;font:15px/1.45 Arial,sans-serif;max-height:calc(100dvh - 90px);overflow-y:auto;text-align:left}
  #luisa-picker *{box-sizing:border-box}#luisa-picker[hidden]{display:none}#luisa-picker h2{font:22px Georgia,serif;margin:0 0 14px;color:#193b56}#luisa-picker label{display:flex;align-items:center;gap:10px;font:14px Arial,sans-serif;color:#193b56;margin:0}
  #luisa-picker select{min-width:0;flex:1;background:#f6f8fa;border:1px solid #cbd7df;border-radius:5px;color:#193b56;padding:9px;font:16px Arial,sans-serif}
  #luisa-picker .picker-wheel-wrap{height:286px;position:relative;display:flex;align-items:center;justify-content:center;margin:5px 0}
  #luisa-picker .picker-pointer{position:absolute;top:1px;left:calc(50% - 9px);border-left:9px solid transparent;border-right:9px solid transparent;border-top:18px solid #bc9553;z-index:1}
  #luisa-picker .picker-wheel{width:280px;height:280px;max-width:100%;overflow:visible}
  #luisa-picker .picker-result{font:29px/1.3 Georgia,serif;min-height:42px;text-align:center;margin:4px 0 12px;overflow-wrap:anywhere;color:#193b56}
  #luisa-picker .picker-spin{display:block;width:100%;padding:12px;background:#123047;color:white;border:1px solid #123047;border-radius:6px;font:15px Arial,sans-serif;cursor:pointer}
  #luisa-picker .picker-spin:disabled{opacity:.6;cursor:wait}#luisa-picker .picker-bottom{display:flex;align-items:center;justify-content:space-between;gap:12px;border-top:1px solid #dde5eb;margin-top:13px;padding-top:12px}
  #luisa-picker .picker-bottom a{font:13px Arial,sans-serif;color:#193b56;text-decoration:underline}#luisa-picker .picker-bottom input{width:18px;height:18px;accent-color:#193b56;margin:0}
  #luisa-picker .picker-error{color:#923d30;font:14px Arial,sans-serif;margin:10px 0 0;overflow-wrap:anywhere}
  #luisa-picker :focus-visible,#luisa-picker-toggle:focus-visible{outline:3px solid #bc9553;outline-offset:3px}
  @media(max-height:650px){#luisa-picker .picker-wheel-wrap{height:210px}#luisa-picker .picker-wheel{width:206px;height:206px}}
  @media(prefers-reduced-motion:reduce){#luisa-picker .picker-wheel{transition:none!important}}
  `;
  document.head.append(style);
  const button = document.createElement('button');
  button.id = 'luisa-picker-toggle'; button.type = 'button'; button.title = 'Class randomiser';
  button.setAttribute('aria-label', 'Class randomiser'); button.setAttribute('aria-expanded', 'false');
  button.setAttribute('aria-controls', 'luisa-picker');
  button.innerHTML = '<svg aria-hidden="true" viewBox="0 0 28 28"><circle cx="14" cy="14" r="10"/><circle cx="14" cy="14" r="2"/><path d="M14 4v8m0 4v8M4 14h8m4 0h8M7 7l6 6m2 2l6 6M7 21l6-6m2-2l6-6"/><path d="M11 1h6l-3 5z" fill="currentColor"/></svg>';
  const narrowBanner = matchMedia('(max-width: 800px)');
  const libraryToolbar = banner.querySelector('.library-toolbar');
  function placeButton() {
    const entrance = document.body.dataset.view === 'entrance';
    button.classList.toggle('picker-entrance', entrance);
    if (entrance) document.body.append(button);
    else if (libraryToolbar && narrowBanner.matches) libraryToolbar.before(button);
    else if (geo) geo.before(button);
    else {
      const controls = banner.querySelector('.extension-account, .controls, nav[aria-label="Document pages"]') || banner;
      const account = controls.querySelector(':scope > .luisa-session');
      controls.insertBefore(button, account);
    }
  }
  placeButton();
  narrowBanner.addEventListener('change', placeButton);
  if (banner.querySelector('#up')) {
    new MutationObserver(placeButton).observe(document.body, {attributes:true, attributeFilter:['data-view']});
  }
  const menu = document.createElement('section'); menu.id = 'luisa-picker'; menu.hidden = true;
  menu.setAttribute('aria-label', 'Class randomiser');
  menu.innerHTML = '<h2>Class randomiser</h2><label>Class<select aria-label="Class"></select></label><div class="picker-wheel-wrap"><span class="picker-pointer"></span><svg class="picker-wheel" viewBox="0 0 280 280" role="img" aria-label="Pupil selection wheel"></svg></div><p class="picker-result" role="status" aria-live="polite">Loading…</p><button class="picker-spin" type="button">Spin the wheel</button><div class="picker-bottom"><label><input type="checkbox">Allow repeats</label><a>Edit class</a></div><p class="picker-error" role="alert" hidden></p>';
  document.body.append(menu);
  const select = menu.querySelector('select'), wheel = menu.querySelector('svg'), result = menu.querySelector('.picker-result');
  const spin = menu.querySelector('.picker-spin'), repeats = menu.querySelector('input'), edit = menu.querySelector('a'), error = menu.querySelector('.picker-error');
  if (local) edit.remove();
  else if (documentDialog) edit.target = '_top';
  let meta, pupils = [], angle = 0, busy = false, epoch = 0;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
  const paint = () => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  function position() {
    const rect = button.getBoundingClientRect();
    menu.style.right = Math.max(12, Math.min(innerWidth-menu.offsetWidth-12, innerWidth - rect.right)) + 'px';
    menu.style.top = Math.min(Math.max(12, rect.bottom + 9), Math.max(12, innerHeight - 300)) + 'px';
    menu.style.maxHeight = Math.max(160, innerHeight - parseFloat(menu.style.top) - 12) + 'px';
  }
  function fail(message) { error.textContent = message; error.hidden = false; }
  async function api(path, options) {
    const response = await fetch(new URL(path, root), {cache:'no-store', redirect:'error', ...options});
    if (!response.ok) throw Error(response.status === 403 ? 'Your account cannot use this class. Sign in again or contact the administrator.' : 'Connect to Luisa to choose a pupil. Shared selections require a connection.');
    return response.json();
  }
  function svg(tag, attributes, text) {
    const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for (const [key,value] of Object.entries(attributes)) el.setAttribute(key, value);
    if (text) el.textContent = text;
    return el;
  }
  function drawWheel() {
    wheel.replaceChildren();
    const n = pupils.length;
    for (let i=0;i<n;i++) {
      const a = -Math.PI/2 + i*2*Math.PI/n, b=a+2*Math.PI/n, middle=(a+b)/2;
      const path = n===1 ? 'M140 8 A132 132 0 1 1 139.99 8 Z' : `M140 140 L${140+132*Math.cos(a)} ${140+132*Math.sin(a)} A132 132 0 ${n===2?0:Number(b-a>Math.PI)} 1 ${140+132*Math.cos(b)} ${140+132*Math.sin(b)} Z`;
      wheel.append(svg('path',{d:path, fill:i%2?'#e7eff5':'#f7f3e9',stroke:'#fff','stroke-width':2}));
      const rotation=middle*180/Math.PI;
      const label=svg('text',{x:218,y:145,transform:`rotate(${rotation} 140 140)`,'text-anchor':'middle','font-family':'Georgia,serif','font-size':n>20?12:14,fill:'#193b56'},pupils[i].name);
      wheel.append(label);
    }
    wheel.append(svg('circle',{cx:140,cy:140,r:22,fill:'#123047'}),svg('circle',{cx:140,cy:140,r:7,fill:'#d4af6f'}));
  }
  async function loadClass() {
    const data = local ? await local.roster(select.value) : await api('roster?class='+encodeURIComponent(select.value)); pupils=data.members;
    wheel.style.transition='none'; angle=0; wheel.style.transform='rotate(0deg)'; drawWheel();
    if (!local) edit.href=meta.editor+'?code='+encodeURIComponent(select.value);
    spin.disabled=true;
    result.textContent=pupils.length?'Who’s next?':'This class is empty';
  }
  async function choose() {
    if (busy || !select.value || !pupils.length) return;
    busy=true; spin.disabled=true; select.disabled=true; repeats.disabled=true; error.hidden=true;
    const thisEpoch=epoch;
    try {
      await paint();
      wheel.getBoundingClientRect();
      if (!reduced.matches) { angle+=1440; wheel.style.transition='transform 4s linear'; wheel.style.transform=`rotate(${angle}deg)`; }
      result.textContent='Spinning…';
      const data=local ? await local.draw(select.value, repeats.checked) : await api('draw',{method:'POST',body:new URLSearchParams({_csrf:meta.csrf,class:select.value,repeats:repeats.checked?'1':'0'})});
      const initial=JSON.stringify(pupils);pupils=data.members;if(JSON.stringify(pupils)!==initial)drawWheel();
      const index=pupils.findIndex(p=>p.id===data.chosen.id);
      if (index<0) throw Error('The class changed. Reopen the randomiser.');
      await wait(reduced.matches?0:300);
      const computed=getComputedStyle(wheel).transform;
      let visible=angle;
      if(computed!=='none'){const matrix=new DOMMatrixReadOnly(computed);visible=Math.atan2(matrix.b,matrix.a)*180/Math.PI;}
      wheel.style.transition='none';wheel.style.transform=`rotate(${visible}deg)`;wheel.getBoundingClientRect();
      angle=visible+1080+((-(index+.5)*360/pupils.length-visible)%360+360)%360;
      wheel.style.transition=reduced.matches?'none':'transform 2.4s cubic-bezier(.12,.65,.2,1)';wheel.style.transform=`rotate(${angle}deg)`;
      await wait(reduced.matches?0:2450);
      if(thisEpoch===epoch)result.textContent=data.chosen.name;
    } catch(e){wheel.style.transition='none';result.textContent='Unable to draw';fail(e.message);}
    finally {busy=false;spin.disabled=!pupils.length;select.disabled=false;repeats.disabled=false;}
  }
  button.onclick=async()=>{
    if(!menu.hidden){epoch++;menu.hidden=true;button.setAttribute('aria-expanded','false');return;}
    const opening=++epoch;menu.hidden=false;button.setAttribute('aria-expanded','true');position();error.hidden=true;spin.disabled=true;
    if(busy)return;
    try{
      meta=local ? await local.meta() : await api('meta');if(opening!==epoch)return;select.replaceChildren();
      for(const row of meta.classes){const option=document.createElement('option');option.value=row.code;option.textContent=row.label;select.append(option);}
      if(!meta.classes.length){result.textContent='No classes assigned';edit.href=meta.editor;return;}
      let saved='',savedLesson='';try{const raw=sessionStorage.getItem('luisa-picker-class')||'';try{const record=JSON.parse(raw);saved=record.code||'';savedLesson=record.lesson||'';}catch{saved=raw;}}catch{}
      const validSaved=meta.classes.some(c=>c.code===saved);
      const year = document.documentElement.dataset.year || location.hash.match(/^#year(9|10|11)$/)?.[1];
      const group = year && window.IGCSE_ACCESS?.classCode(year);
      const matched = group && meta.classes.filter(c => [c.code,c.label].some(v =>
        v?.trim().toUpperCase().replace('-MA-', '') === group));
      if(matched?.length===1)select.value=matched[0].code;
      else if(validSaved&&savedLesson===meta.lesson)select.value=saved;
      else if(meta.suggested)select.value=meta.suggested;
      else if(validSaved&&(!savedLesson||savedLesson===meta.lesson))select.value=saved;
      else {const placeholder=document.createElement('option');placeholder.value='';placeholder.textContent='Choose class';select.prepend(placeholder);select.value='';pupils=[];wheel.replaceChildren();result.textContent='Choose a class';edit.href=meta.editor;return;}
      await loadClass();await paint();await wait(180);if(!menu.hidden&&opening===epoch)choose();
    }catch(e){result.textContent='Unable to load classes';fail(e.message);}
  };
  spin.onclick=choose;
  select.onchange=async()=>{if(busy||!select.value)return;select.disabled=true;try{sessionStorage.setItem('luisa-picker-class',JSON.stringify({code:select.value,lesson:meta.lesson}));}catch{}epoch++;try{await loadClass();select.disabled=false;await paint();choose();}catch(e){select.disabled=false;fail(e.message);}};
  document.addEventListener('click',event=>{if(!menu.contains(event.target)&&!button.contains(event.target)){menu.hidden=true;button.setAttribute('aria-expanded','false');}});
  document.addEventListener('keydown',event=>{if(event.key==='Escape'&&!menu.hidden){menu.hidden=true;button.setAttribute('aria-expanded','false');button.focus();}});
  addEventListener('resize',()=>{if(!menu.hidden)position();});
})();
