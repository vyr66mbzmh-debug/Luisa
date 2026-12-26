'use strict';
const $ = selector => document.querySelector(selector);
const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const main = $('#main');
const names = {9:'Shell',10:'Remove',11:'Hundred'};
const {teacher, bookletOnly, classCode, groupKey} = window.IGCSE_ACCESS;
const records = new Map();
function announce(text){$('#status').textContent=text;setTimeout(()=>{if($('#status').textContent===text)$('#status').textContent=''},2300)}
function group(n) {
  if (!records.has(n)) {
    let saved;
    try {
      saved = JSON.parse(localStorage.getItem('luisa-scheme:' + groupKey(n)));
      if (!saved && window.IGCSE_ACCESS.owner && classCode(n)) {
        // Retain the Cloudflare teacher's ticks from before group matching.
        saved = JSON.parse(localStorage.getItem('luisa-scheme:public:2026-27:' + n + ':'));
      }
    } catch { /* Use memory when browser storage is unavailable. */ }
    records.set(n, {
      name: [names[n], classCode(n)].filter(Boolean).join(' '),
      taught: {...saved?.taught},
      bookmark: saved?.bookmark || null,
      further: n > 9 && Boolean(saved?.further)
    });
  }
  return records.get(n);
}
function persist(n) {
  const {taught, bookmark, further} = group(n);
  try {
    localStorage.setItem('luisa-scheme:' + groupKey(n), JSON.stringify({taught, bookmark, further}));
    return true;
  } catch {
    announce('Browser storage unavailable');
    return false;
  }
}
function nav(parent,label,context){$('#up').href=parent;$('#up').setAttribute('aria-label',label);$('#up').title=label;$('#location').textContent=context;document.title='Luisa'}
let showDetail = false;
function detail(fields) {
  return fields.filter(([,value]) => value)
    .map(([key,value]) => `<div class="detail"><b>${key}</b>${esc(value)}</div>`).join('');
}
function route(n, row, col) {
  return row.revision || (col === 'fm' ? 'fm-' : '') + n + '-' + row.row;
}
function resource(n, row, col = 'main') {
  const topic = window.IGCSE_TOPICS?.[route(n,row,col)];
  return topic || {};
}
function destination(topic) {
  return bookletOnly ? topic.pupil : topic.slides;
}
// ADA keeps its lesson pack online. The Cloudflare edition has its own offline pack.
function slidesOffline() {
  return !bookletOnly && !window.IGCSE_ACCESS.owner && !navigator.onLine;
}
function showConnectionNotice() {
  $('#status').textContent = 'IGCSE teaching slides need a connection. Reconnect and try again.';
}
main.addEventListener('click', event => {
  if (event.target.closest('a[data-start]') && slidesOffline()) {
    event.preventDefault();
    showConnectionNotice();
  }
});
addEventListener('online', () => { $('#status').textContent = ''; });
function href(url) {
  // The entrance is served at the deployment root, including /AL/ on ADA.
  return esc(url.replace(/^\/+/, ''));
}
function topicCell(n, row, col, topic) {
  const value = row[col];
  if (!value) return esc(row[col === 'main' ? 'event' : 'fmEvent']);
  const label = topic.title && value.startsWith('Revision') ? topic.title : (n === 10 && row.row === 41 ? value.replace(/\s*\n\s*/g, ' ') : value.split('\n')[0]).trim();
  const id = row.revision || col + row.row;
  const cls = group(n);
  const url = destination(topic);
  const slide = !bookletOnly && url ? ' title="Teaching slides" aria-label="Teaching slides · '+esc(label)+'"' : '';
  const action = url
    ? `<a href="${href(url)}" data-start="${route(n,row,col)}"${slide}>${esc(label)}</a>`
    : `<span class="off" aria-disabled="true">${esc(label)}</span>`;
  const notes = showDetail ? detail(col === 'main' ? [
    ['Notes', value.includes('\n') ? value.slice(value.indexOf('\n')).trim() : ''],
    ['Textbook',row.details.B], ['Specification',row.details.D], ['QFT / SEND',row.details.E],
    ['Retrieval',row.details.F], ['Further maths reference',n === 9 ? row.details.G : '']
  ] : [['Reference',row.details.G], ['Specification',row.details.I], ['Retrieval',row.details.J]]) : '';
  return `<div class="track">
    <input type="checkbox" data-topic="${id}" title="Mark done" aria-label="Done: ${esc(label)}" ${cls.taught[id] ? 'checked' : ''}>
    ${topic.topics ? `<div>${action} <span class="revision-topics"> · ${esc(topic.topics)}</span></div>` : action}
    </div>${notes}`;
}
function bookletCell(topic, key, label) {
  const link = topic[key];
  const title = topic.title || 'Graphs';
  return `<td class="booklet">${link ? `<a href="${href(link)}" aria-label="${label} · ${esc(title)}">${label}</a>` : ''}</td>`;
}
function yearView(n) {
  nav('#home','Courses','');
  const cls = group(n);
  const further = cls.further;
  const count = 3 + Number(teacher) + Number(further);
  const ids = [];
  let ready = 0;
  function schemeRow(row) {
    if (row.break) return `<tr class="event"><td colspan="${count}">${esc(row.break)}</td></tr>`;
    if (!row.main && !row.event && !further) return '';
    const topic = row.main ? resource(n, row) : {};
    const parallel = further && row.fm ? resource(n,row,'fm') : {};
    if (destination(parallel)) ready++;
    if (row.main) ids.push(row.revision || 'main' + row.row);
    if (further && row.fm) ids.push('fm' + row.row);
    if (destination(topic)) ready++;
    return `<tr>
      <td class="week">${esc(row.weeks)}</td>
      <td class="maths">${topicCell(n,row,'main',topic)}</td>
      ${bookletCell(topic,'pupil','Student booklet')}
      ${teacher ? bookletCell(topic,'solutions','Solutions') : ''}
      ${further ? `<td class="further">${topicCell(n,row,'fm',parallel)}
        ${parallel.pupil ? `<div class="fm-links"><a href="${href(parallel.pupil)}">Student booklet</a>${teacher ? `<a href="${href(parallel.solutions)}">Solutions</a>` : ''}</div>` : ''}</td>` : ''}
    </tr>`;
  }
  const timetable = [...SCHEMES[n].terms];
  if (n === 11) {
    const rows = Object.entries(window.IGCSE_TOPICS || {}).filter(([id]) => id.startsWith('rev-'))
      .sort(([a],[b]) => a.localeCompare(b))
      .map(([revision,topic]) => ({revision, main: topic.title, weeks: revision.slice(4), details:{}}));
    if (rows.length) timetable.push({name:'Revision booklets', rows});
  }
  const terms = timetable.map(term => `
    <section class="term"><h2 class="term-title">${esc(term.name)}</h2>
      <table aria-label="${esc(term.name)}"><thead><tr>
        <th scope="col" class="week">${term.rows[0]?.revision ? 'No.' : 'Weeks'}</th>
        <th scope="col">${bookletOnly ? 'IGCSE Mathematics' : 'Teaching slides'}</th>
        <th scope="col" class="booklet">Student booklet</th>
        ${teacher ? '<th scope="col" class="booklet">Solutions</th>' : ''}
        ${further ? `<th scope="col">AQA Further Maths <span class="meta">· ${n === 10 ? 'Sets 1–2' : 'Set 1'}</span></th>` : ''}
      </tr></thead><tbody>${term.rows.map(schemeRow).join('')}</tbody></table>
    </section>`).join('');
  return `<section class="page scheme">
    <div class="year-head">
      <div><h1>${esc(cls.name)}</h1><p class="muted">Year ${n} · 2026–27</p></div>
      ${n > 9 ? `<label><input type="checkbox" id="further" ${further ? 'checked' : ''}> AQA Further Maths</label>` : ''}
    </div>
    <div class="overview">
      <span><b>${ready} / ${ids.length}</b> available</span>
      <span><b><span id="done">${ids.filter(id => cls.taught[id]).length}</span> / ${ids.length}</b> done</span>
      <button id="details" aria-pressed="${showDetail}">Scheme details</button>
    </div>${terms}
  </section>`;
}
function bindYear(n) {
  const tabs = $('.view-tabs');
  tabs.hidden = false;
  for (const link of tabs.children) {
    if (link.hash === location.hash) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }
  if ($('#further')) $('#further').onchange = e => {
    group(n).further = e.target.checked;
    persist(n);
    refresh('further');
  };
  $('#details').onclick = () => { showDetail = !showDetail; refresh('details'); };
  for (const box of main.querySelectorAll('[data-topic]')) {
    box.onchange = () => {
      group(n).taught[box.dataset.topic] = box.checked;
      persist(n);
      $('#done').textContent = main.querySelectorAll('[data-topic]:checked').length;
    };
  }
}
function refresh(focus){render();if(focus)document.getElementById(focus)?.focus({preventScroll:true})}
function render(){
 releaseLogo();
 $('.view-tabs').hidden = true;
 document.body.classList.toggle('igcse-reader', !teacher);
 const hash=location.hash.slice(1)||'home';
 if (/^(?:home|year(?:9|10|11)|teach\/(?:Core|Higher|Advanced)|graphs)$/.test(hash)) window.LUISA_RESUME?.save('courses', {...(window.LUISA_RESUME?.get('courses') || {}), route: hash.startsWith('teach/') || hash === 'graphs' ? '#year9' : '#' + hash});
 if (/^[^&=]+=/u.test(hash)) {
   location.replace('by-skill.html'+location.search+location.hash);
   return;
 }
 const match=/^year(9|10|11)$/.exec(hash);
 document.body.dataset.view=hash==='alevel'?'library':'course';
 if(match){const n=+match[1];main.innerHTML=yearView(n);bindYear(n);return}
 if ((hash === 'graphs' || hash.startsWith('teach/')) && window.IGCSE_TOPICS?.['9-28']) {
   const url = destination(window.IGCSE_TOPICS['9-28']);
   if (slidesOffline()) {
     history.replaceState(history.state, '', '#year9');
     render();
     showConnectionNotice();
   } else if (bookletOnly && url && window.LUISA_NAVIGATION) {
     history.replaceState(history.state, '', '#year9');
     render();
     window.LUISA_NAVIGATION.openDocument(url, 'Student booklet');
   } else location.replace(url ? url.replace(/^\/+/, '') : '#year9');
   return;
 }
 if(hash==='alevel/graphs'){location.replace('#alevel');return}
 if(hash==='alevel'){
   const library='teaching-chapters.html';
   location.replace(library);
   return;
 }
 nav('#home','Courses','');document.body.dataset.view='entrance';mountEntrance();
}
addEventListener('hashchange', () => {
  render();
  window.scrollTo(0,0);
});
render();

// BOARD-04/06. Keep this measurement in sync on the two standalone pages.
// Inset the layout viewport, without counting reported system bars twice.
(() => {
  const view = window.visualViewport;
  const android = navigator.userAgentData?.platform === 'Android' ||
    /Android|iiyama|iiware|TE[0-9]{4}MIS/i.test(navigator.userAgent);
  function fitScreen() {
    const {style} = document.body;
    const top = Math.max(0, view?.offsetTop || 0);
    const left = Math.max(0, view?.offsetLeft || 0);
    const right = innerWidth - left - (view?.width || innerWidth);
    const bottom = innerHeight - top - (view?.height || innerHeight);
    // Some Android boards report the whole display despite overlaying both
    // system bars. Allow up to 72 device pixels, limited on smaller windows.
    if (android && navigator.maxTouchPoints) {
      style.setProperty('--android-bars', (72 / devicePixelRatio) + 'px');
    }
    style.setProperty('--screen-height', innerHeight + 'px');
    style.setProperty('--screen-top', top + 'px');
    style.setProperty('--screen-left', left + 'px');
    style.setProperty('--screen-right', Math.max(0, right) + 'px');
    style.setProperty('--screen-bottom', Math.max(0, bottom) + 'px');
  }
  for (const event of ['resize', 'pageshow', 'focus', 'orientationchange', 'load']) {
    window.addEventListener(event, fitScreen);
  }
  document.addEventListener('visibilitychange', fitScreen);
  document.addEventListener('fullscreenchange', fitScreen);
  view?.addEventListener('resize', fitScreen);
  view?.addEventListener('scroll', fitScreen);
  fitScreen();
})();
