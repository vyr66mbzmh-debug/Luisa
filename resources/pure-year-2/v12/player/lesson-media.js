'use strict';
let worksheetConnection;
window.mountLessonMedia = function (slide, find) {
  worksheetConnection?.abort();
  worksheetConnection = null;
  for (const shape of slide.shapes) {
    if (!shape.media) continue;
    const host = find(shape.id);
    const {type, id} = shape.media;
    if (type === 'cardioid' && host) {
      if (!new URLSearchParams(location.search).has('printPanels')) {
        const frame = document.createElement('iframe');
        frame.title = 'Build the cardioid from the table of values';
        frame.className = 'cardioid-construction';
        frame.src = 'resources/teaching/v003/core-pure-2/assets/cardioid.html';
        host.append(frame);
        host.classList.add('cardioid-host');
      }
      continue;
    }
    const movie = type === 'youtube';
    if (!host || !(movie ? /^[\w-]{11}$/ : /^[a-z0-9]{8}$/i).test(id)) continue;
    const link = document.createElement('a');
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.className = 'lesson-media-link';
    link.href = movie ? 'https://www.youtube.com/watch?v=' + id : 'https://www.geogebra.org/classic/' + id;
    if (movie) link.textContent = 'Open in YouTube ↗';
    else {
      link.classList.add('geogebra-activity-link');
      link.setAttribute('aria-label', 'Open in GeoGebra');
      link.innerHTML = 'Open in <img src="assets/luisa/geogebra-gold.png" alt="">';
    }
    const worksheet = !movie && /^[a-z0-9]{8}$/i.test(shape.media.worksheet || '');
    if (worksheet) {
      host.classList.add('lesson-worksheet-media');
      link.href = 'https://www.geogebra.org/m/' + shape.media.worksheet;
    }
    const mount = () => {
      const frame = document.createElement('iframe');
      frame.className = 'lesson-media-frame';
      frame.title = movie ? 'Film clip from 21' : shape.media.title || 'Newton–Raphson interactive diagram';
      frame.allowFullscreen = true;
      if (!movie) frame.setAttribute('sandbox', 'allow-scripts allow-same-origin');
      frame.allow = movie ? 'autoplay; encrypted-media; fullscreen' : 'fullscreen';
      frame.referrerPolicy = 'strict-origin-when-cross-origin';
      if (movie) {
        frame.src = 'https://www.youtube-nocookie.com/embed/' + id + '?autoplay=1';
      } else {
        const width = shape.media.width || 1060;
        const height = shape.media.height || 663;
        frame.src = 'https://www.geogebra.org/material/iframe/id/' + id +
          '/width/' + width + '/height/' + height + '/stb/false/smb/false/asb/false/ai/false/rc/false/ld/false/sdz/false/sfsb/true';
        frame.style.width = width + 'px';
        frame.style.height = height + 'px';
        const scale = Math.min(shape.box.w / width, (shape.box.h - 48) / height);
        frame.style.left = (shape.box.w - width * scale) / 2 + 'px';
        frame.style.transformOrigin = 'top left';
        frame.style.transform = 'scale(' + scale + ')';
      }
      host.append(frame);
      return frame;
    };
    if (movie) {
      const play = document.createElement('button');
      play.className = 'lesson-media-play';
      play.type = 'button';
      play.textContent = '▶  Play clip';
      play.setAttribute('aria-label', 'Play film clip in full screen');
      play.addEventListener('click', () => {
        play.remove();
        const frame = mount();
        frame.requestFullscreen?.().catch(() => frame.focus());
      });
      host.append(play);
    } else if (worksheet) {
      const hint = document.createElement('span');
      hint.className = 'lesson-worksheet-hint';
      hint.textContent = shape.media.hint || '';
      host.append(hint);
      const offline = document.createElement('p');
      offline.className = 'lesson-media-offline';
      offline.textContent = 'Connect to the internet to use the GeoGebra animation.';
      host.append(offline);
      let frame;
      function updateConnection() {
        offline.hidden = navigator.onLine;
        hint.hidden = !navigator.onLine;
        link.hidden = !navigator.onLine;
        if (navigator.onLine && !frame) frame = mount();
        if (!navigator.onLine && frame) {
          frame.remove();
          frame = null;
        }
      }
      worksheetConnection ||= new AbortController();
      for (const event of ['online', 'offline']) {
        window.addEventListener(event, updateConnection, {signal: worksheetConnection.signal});
      }
      updateConnection();
    } else if (navigator.onLine) {
      mount();
    }
    host.append(link);
  }
};
