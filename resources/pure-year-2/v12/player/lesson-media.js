'use strict';
let worksheetConnection;
window.mountLessonMedia = function (slide, find) {
  worksheetConnection?.abort();
  worksheetConnection = null;
  for (const shape of slide.shapes) {
    if (!shape.media) continue;
    const host = find(shape.id);
    const {type, id} = shape.media;
    const movie = type === 'youtube';
    if (!host || !(movie ? /^[\w-]{11}$/ : /^[a-z0-9]{8}$/i).test(id)) continue;
    const link = document.createElement('a');
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.className = 'lesson-media-link';
    link.href = movie ? 'https://www.youtube.com/watch?v=' + id : 'https://www.geogebra.org/calculator/' + id;
    link.textContent = movie ? 'Open in YouTube ↗' : 'Open in GeoGebra ↗';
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
      frame.allow = movie ? 'autoplay; encrypted-media; fullscreen' : 'fullscreen';
      frame.referrerPolicy = 'strict-origin-when-cross-origin';
      frame.src = movie ? 'https://www.youtube-nocookie.com/embed/' + id + '?autoplay=1' :
                          'https://www.geogebra.org/calculator/' + id + '?embed';
      if (worksheet) {
        // Keep the worksheet's authored coordinate range at every board size.
        frame.style.width = shape.media.width + 'px';
        frame.style.height = shape.media.height + 'px';
        let scale = shape.box.w / shape.media.width;
        if (shape.media.fit === 'contain') {
          // Leave the worksheet link below the model without cropping its controls.
          scale = Math.min(scale, (shape.box.h - 48) / shape.media.height);
          frame.style.left = (shape.box.w - shape.media.width * scale) / 2 + 'px';
        }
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
