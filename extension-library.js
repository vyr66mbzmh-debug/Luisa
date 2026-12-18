/* Read-only on Luisa. A complete verified revision replaces the previous one atomically. */
(() => {
  'use strict';
  const privateView = location.hostname === '127.0.0.1' && document.body.hasAttribute('data-editor');
  const origin = privateView ? location.origin : 'https://luisa-extension-library.pages.dev';
  const load = (url, opts = {}) => fetch(url, privateView ?
    {...opts, headers: {Authorization: 'Bearer ' + sessionStorage.getItem('editor')}} : opts);
  const pages = ['number-theory', 'matrices-and-vectors', 'quantitative-finance'];
  const page = location.pathname.split('/').pop().replace(/\.html$/, '');
  const key = new URLSearchParams(location.search).get('series') || page;
  const file = /^[0-9a-f]{64}\.(pdf|jpg|png)$/;
  const video = /^https:\/\/www\.youtube-nocookie\.com\/embed\/[a-zA-Z0-9_-]{11}(\?start=\d+)?$/;
  const main = document.querySelector('main');
  const cards = [...main.querySelectorAll('article')];
  const finance = page === 'quantitative-finance' && !!main.querySelector('.finance-course');
  // The original catalogue numbers its video before its lesson.
  if (finance) cards.sort((a, b) => Number(!!a.querySelector('.lessonLink')) - Number(!!b.querySelector('.lessonLink')));
  const links = [...main.querySelectorAll('section:first-child .entry')];
  const make = (tag, text) => Object.assign(document.createElement(tag), {textContent: text || ''});
  const source = name => origin + '/files/' + name;
  let current, running;
  function validate(doc) {
    if (!/^[0-9a-f]{64}$/.test(doc.revision) || !pages.every((p,i) => doc.groups[i]?.id === p)) throw Error('Invalid revision');
    const assets = new Set();
    for (const group of doc.groups) {
      if (!/^[a-z0-9-]+$/.test(group.id) || !group.title) throw Error('Invalid series');
      if (group.logo) {
        if (!file.test(group.logo) || group.logo.endsWith('.pdf')) throw Error('Invalid image');
        assets.add(group.logo);
      }
      for (const item of group.items) {
        if (file.test(item.url)) assets.add(item.url);
        else if (item.url === 'lesson' ? item.id !== 'quantitative-finance-1' :
          !/^https:\/\//.test(item.url) || new URL(item.url).protocol !== 'https:') throw Error('Invalid destination');
      }
    }
    return assets;
  }

  function display(doc, blobs) {
    const showImage = (node, group) => {
      if (!group.logo) return;
      const reader = new FileReader();
      reader.onload = () => node.src = reader.result;
      reader.readAsDataURL(blobs.get(group.logo));
    };
    if (page === 'extensions') {
      const section = main.querySelector('section');
      section.querySelectorAll('.extra-series').forEach(el => el.remove());
      doc.groups.forEach((g, i) => {
        const entry = links[i] || links[0].cloneNode(true);
        if (!links[i]) {
          entry.classList.add('extra-series');
          entry.href = 'number-theory.html?series=' + g.id;
          entry.querySelector('img').src = 'assets/luisa/logo.png';
          section.append(entry);
        }
        const img = entry.querySelector('img');
        img.dataset.original ||= img.getAttribute('src');
        img.src = img.dataset.original;
        showImage(img, g);
        entry.querySelector('h2').textContent = g.title;
        entry.querySelector('p').textContent = g.subtitle;
      });
      return;
    }
    const group = doc.groups.find(g => g.id === key);
    const list = main.querySelector('.episodes');
    const head = main.querySelector('.series-head');
    if (!group && finance) return;
    if (!group) {
      head.querySelector('h1').textContent = 'Series unavailable';
      head.querySelector('p').textContent = 'Return to Extensions to see the current list.';
      list.replaceChildren();
      return;
    }
    if (!finance) head.querySelector('h1').textContent = group.title;
    if (!finance && (key !== pages[1] || group.subtitle !== 'Six chapters from Essence of linear algebra')) {
      head.querySelector('p').textContent = group.subtitle;
    }
    if (!pages.includes(key)) head.querySelector('img').src = 'assets/luisa/logo.png';
    showImage(head.querySelector('img'), group);
    const nodes = group.items.map(item => {
      const index = cards.findIndex((_,i) => item.id === page + '-' + i);
      const card = cards[index] || make('article');
      if (item.url === 'lesson') {
        card.querySelector('h2 a').textContent = item.title;
      } else {
        let h = card.querySelector('h2');
        if (!h) { h = make('h2'); card.append(h); }
        h.textContent = item.title;
        const old = card.querySelector('iframe');
        card.querySelector('.resource-link')?.remove();
        if (video.test(item.url)) {
          const frame = old || make('iframe');
          frame.title = item.title;
          if (frame.src !== item.url) frame.src = item.url;
          frame.loading = 'lazy';
          frame.referrerPolicy = 'strict-origin-when-cross-origin';
          frame.allow = 'encrypted-media; picture-in-picture; fullscreen';
          frame.allowFullscreen = true;
          if (!old) card.append(frame);
        } else {
          old?.remove();
          const link = make('a', file.test(item.url) ? 'Download file ↓' : 'Open website ↗');
          link.className = 'resource-link';
          link.target = '_blank';
          link.rel = 'noopener noreferrer';
          if (file.test(item.url)) {
            link.href = URL.createObjectURL(blobs.get(item.url));
            link.download = item.title.replace(/[^\w .-]/g,'_') + '.' + item.url.split('.')[1];
          } else link.href = item.url;
          card.append(link);
        }
      }
      card.querySelector('.resource-description')?.remove();
      if (item.description) {
        const p = make('p', item.description);
        p.className = 'resource-description';
        card.querySelector('h2').after(p);
      }
      return card;
    });
    if (finance) nodes.sort((a, b) => Number(!!b.querySelector('.lessonLink')) - Number(!!a.querySelector('.lessonLink')));
    // Do not reload an already playing embedded video on an unchanged visit.
    if (nodes.length !== list.children.length || nodes.some((el,i) => el !== list.children[i])) list.replaceChildren(...nodes);
  }

  async function refresh() {
    let cache;
    if (!privateView) {
      try {
        cache = await caches.open('extension-files-v1');
        if (!current) {
          const saved = JSON.parse(localStorage.getItem('luisa-library-v1'));
          const blobs = new Map();
          for (const name of validate(saved)) blobs.set(name, await (await cache.match(source(name))).blob());
          display(saved, blobs);
          current = saved;
        }
      } catch { /* Keep the original offline HTML on a first visit or eviction. */ }
    }
    const response = await load(origin + '/library.json', {cache:'no-store', credentials:privateView?'same-origin':'omit'});
    if (!response.ok) return;
    const doc = await response.json();
    if (current?.revision === doc.revision) return;
    const blobs = new Map();
    let stored = true;
    for (const name of validate(doc)) {
      const url = source(name);
      const saved = await cache?.match(url);
      const res = saved || await load(url, {credentials:privateView?'same-origin':'omit'});
      if (!res.ok) throw Error('Missing file');
      const blob = await res.blob();
      const hash = await crypto.subtle.digest('SHA-256', await blob.arrayBuffer());
      if ([...new Uint8Array(hash)].map(b=>b.toString(16).padStart(2,'0')).join('') !== name.slice(0,64)) throw Error('Incomplete file');
      blobs.set(name,blob);
      if (cache && !saved) {
        try { await cache.put(url, new Response(blob)); } catch { stored = false; }
      }
    }
    display(doc, blobs);
    current = doc;
    if (cache && stored) localStorage.setItem('luisa-library-v1', JSON.stringify(doc));
  }
  function update() {
    if (!running) running = refresh().catch(() => {}).finally(() => running = null);
  }
  update();
  window.addEventListener('online',update);
  window.addEventListener('pageshow', e => { if (e.persisted) update(); });
})();
