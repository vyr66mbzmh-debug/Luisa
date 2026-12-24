(() => {
  'use strict';
  const grid=document.getElementById('pirate-grid'),letters='ABCDEFG';
  // Session-only: no pupil names, scores or account data are collected.
  let history=[],busy=false;
  const coord=i=>letters[i%7]+(Math.floor(i/7)+1);
  grid.append(document.createElement('span'));
  for(const l of letters){const e=document.createElement('span');e.className='axis';e.textContent=l;grid.append(e);}
  for(let r=0;r<7;r++){const e=document.createElement('span');e.className='axis';e.textContent=r+1;grid.append(e);for(let c=0;c<7;c++){const i=r*7+c,b=document.createElement('button');b.type='button';b.className='square';b.dataset.cell=i;grid.append(b);}}
  const squares=[...grid.querySelectorAll('button')],random=document.getElementById('random-location'),undo=document.getElementById('undo'),reset=document.getElementById('reset');
  function render(){squares.forEach((b,i)=>{const n=history.indexOf(i);b.textContent=n<0?'':n+1;b.dataset.called=n>=0;b.dataset.latest=n>=0&&n===history.length-1;b.disabled=busy||n>=0;b.setAttribute('aria-label',coord(i)+(n<0?', not yet called':', called on turn '+(n+1)));});document.getElementById('last-location').textContent=history.length?coord(history.at(-1)):'—';document.getElementById('call-status').textContent=history.length===49?'All 49 squares called':history.length?'Called on turn '+history.length:'Ready to set sail';document.getElementById('next-number').textContent=history.length===49?'Full':history.length+1;random.disabled=busy||history.length===49;undo.disabled=busy||!history.length;reset.disabled=busy;}
  function call(i){if(busy||history.includes(i))return;history.push(i);render();}
  grid.addEventListener('click',e=>{const b=e.target.closest('button');if(b&&!b.disabled)call(Number(b.dataset.cell));});
  random.addEventListener('click',()=>{if(busy||history.length===49)return;const remaining=squares.map((_,i)=>i).filter(i=>!history.includes(i));const v=new Uint32Array(1),limit=Math.floor(4294967296/remaining.length)*remaining.length;do{crypto.getRandomValues(v);}while(v[0]>=limit);const winner=remaining[v[0]%remaining.length];if(matchMedia('(prefers-reduced-motion: reduce)').matches){call(winner);return;}busy=true;render();let tick=0,last;const timer=setInterval(()=>{if(last!==undefined)squares[last].classList.remove('flash');last=remaining[Math.floor(Math.random()*remaining.length)];squares[last].classList.add('flash');if(++tick>=11){clearInterval(timer);squares[last].classList.remove('flash');busy=false;call(winner);}},65);});
  undo.addEventListener('click',event=>{
    if(busy)return;
    history.pop();
    // A tap should leave Enter ready for the next draw. Preserve keyboard focus.
    if(event.detail>0)undo.blur();
    render();
  });
  document.addEventListener('keydown',event=>{
    const space=event.key===' ';
    const action=event.key==='Enter'||space?random:event.key==='Backspace'?undo:null;
    if(!action||event.defaultPrevented)return;
    const target=event.target;
    const blocked=event.isComposing||event.keyCode===229||event.altKey||event.ctrlKey||event.metaKey||event.shiftKey||
      document.querySelector('#reset-confirm:not([hidden]), #luisa-picker:not([hidden]), dialog[open]');
    if(blocked){
      // A focused game button would otherwise still receive a native Enter click.
      if(action===random&&(target===random||target===undo||target.matches('.square')))event.preventDefault();
      return;
    }
    if(target.isContentEditable||target.closest('input,textarea,select,[role="textbox"]'))return;
    // Enter and Space still activate a focused square, link or other keyboard control.
    if(action===random&&target!==random&&target.closest('button,a,summary,[role="button"]')){
      if(event.repeat)event.preventDefault();
      return;
    }
    event.preventDefault();
    if(!event.repeat&&!action.disabled)action.click();
  });
  const rules=document.getElementById('rules');
  document.getElementById('open-rules').addEventListener('click',()=>{
    rules.showModal();
    rules.scrollTop=0;
  });
  reset.addEventListener('click',()=>{document.getElementById('reset-confirm').hidden=false;});
  document.getElementById('cancel-reset').addEventListener('click',()=>{document.getElementById('reset-confirm').hidden=true;});
  document.getElementById('confirm-reset').addEventListener('click',()=>{if(busy)return;history=[];document.getElementById('reset-confirm').hidden=true;render();});
  render();
})();
