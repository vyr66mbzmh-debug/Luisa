/* One parent link, including on touchscreens. Preserve the page's navigation handlers. */
(() => {
  'use strict';
  const header = document.querySelector('body > header');
  const link = header?.querySelector('a:has(img[src$="/logo.png"]), a:has(img.luisa-logo), button.home-logo');
  if (!link) return;
  const logo = link.querySelector('img');
  if (!logo) return;
  link.classList.add('luisa-parent');
  const icon = document.createElementNS('http://www.w3.org/2000/svg','svg');
  icon.setAttribute('viewBox','0 0 14 24');
  icon.setAttribute('aria-hidden','true');
  icon.classList.add('luisa-chevron');
  const path = document.createElementNS(icon.namespaceURI,'path');
  path.setAttribute('d','M11.5 2.5 2.5 12l9 9.5');
  icon.append(path);
  link.prepend(icon);
  const labels = {
    'extensions':'Extensions','teaching-chapters':'Teaching Resources',
    'quantitative-finance':'Quantitative Finance','practice':'Past papers',
    'training':'Training','index':'Maths Challenges'
  };
  function destination() {
    if (link.id === 'up') return link.getAttribute('aria-label') || 'Home';
    if (link.id === 'return') return 'previous page';
    if (link.classList.contains('home-logo')) return link.getAttribute('aria-label');
    const url = new URL(link.href);
    const year = {'#year9':'Shell', '#year10':'Remove', '#year11':'Hundred'}[url.hash];
    if (year) return year;
    const slug = url.pathname.split('/').pop().replace(/\.html$/,'');
    return labels[slug] || 'Home';
  }
  function update() {
    const label = destination();
    const title = link.classList.contains('home-logo') ? label : 'Back to ' + label;
    if (link.id !== 'up') link.setAttribute('aria-label',label === 'Home' ? 'Home' : title);
    link.removeAttribute('title');
    link.dataset.parentLabel = title;
  }
  update();
  new MutationObserver(update).observe(link,{attributes:true,attributeFilter:link.id==='up'?['href','aria-label']:['href']});
  // Keep the tooltip clear of sticky and horizontally scrolling toolbars.
  const hint = document.createElement('span');
  hint.className='luisa-parent-tip';
  hint.setAttribute('aria-hidden','true');
  hint.hidden=true;
  document.body.append(hint);
  function show() {
    const bounds=link.getBoundingClientRect();
    hint.textContent=link.dataset.parentLabel;
    hint.style.left=Math.max(4,bounds.left)+'px';
    hint.style.top=Math.max(bounds.bottom,header.getBoundingClientRect().bottom)+6+'px';
    hint.hidden=false;
  }
  function hide(){hint.hidden=true;}
  link.addEventListener('pointerenter', e=>{if(e.pointerType==='mouse')show();});
  link.addEventListener('focus',()=>{if(link.matches(':focus-visible'))show();});
  for(const type of ['pointerleave','blur','click'])link.addEventListener(type,hide);
  window.addEventListener('scroll',hide,{passive:true});
  window.addEventListener('keydown',e=>{if(e.key==='Escape')hide();});
})();
