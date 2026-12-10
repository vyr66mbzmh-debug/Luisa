// All teaching players expose the same three toolbar actions.
(() => {
  const region = document.getElementById('slide-region');
  if (!region) return;
  document.getElementById('slide-calculator')?.addEventListener('click', event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    const width = Math.round(screen.availWidth / 4);
    window.open(event.currentTarget.href, '_blank',
      `popup,noopener,noreferrer,width=${width},height=${screen.availHeight},top=${screen.availTop || 0}`);
  });
  region.style.touchAction = 'pan-y pinch-zoom';
  region.tabIndex = -1;
  // Once a slide control fires, Space should continue the teaching sequence.
  // Capture before its listener stops propagation; move focus after that listener.
  const returnFocus = event => {
    if (event.target.closest('[role="button"],button') && !event.target.closest('a,input,select,textarea')) {
      queueMicrotask(() => region.focus({preventScroll:true}));
    }
  };
  region.addEventListener('click', returnFocus, true);
  region.addEventListener('keydown', event => {
    // Native buttons dispatch click after their keyboard activation; keep focus until then.
    if (!event.target.closest('button') && (event.key === 'Enter' || event.key === ' ')) returnFocus(event);
  }, true);
  for (const id of ['previous', 'next', 'next-step', 'reset']) {
    document.getElementById(id)?.addEventListener('click', () => region.focus({preventScroll:true}));
  }
  const controls = 'td:has([data-slot]), [data-slot], button, a, input, select, textarea, summary, [role="button"], [contenteditable="true"]';
  let start;
  let mouseStart;
  const onControl = event => Boolean(event.target.closest(controls));
  let suppressDragClick = false;

  function horizontalAction(dx, dy) {
    if (Math.abs(dx) < 45 || Math.abs(dx) <= 1.5 * Math.abs(dy)) return;
    return dx < 0 ? 'next' : 'previous';
  }

  region.addEventListener('pointerdown', event => {
    if (event.pointerType !== 'mouse' || event.button !== 0 || onControl(event)) return;
    suppressDragClick = false;
    mouseStart = { x: event.clientX, y: event.clientY };
  });
  window.addEventListener('pointercancel', () => { mouseStart = null; });
  window.addEventListener('blur', () => { mouseStart = null; });
  window.addEventListener('pointerup', event => {
    if (!mouseStart || event.pointerType !== 'mouse') return;
    const action = horizontalAction(event.clientX - mouseStart.x, event.clientY - mouseStart.y);
    mouseStart = null;
    if (!action || !window.getSelection()?.isCollapsed) return;
    suppressDragClick = true;
    document.getElementById(action).click();
    window.getSelection()?.removeAllRanges();
  });
  region.addEventListener('dragstart', event => {
    if (mouseStart) event.preventDefault();
  });
  region.addEventListener('click', event => {
    if (suppressDragClick && event.isTrusted) {
      suppressDragClick = false;
      event.preventDefault();
      event.stopImmediatePropagation();
    }
  }, true);

  region.addEventListener('click', event => {
    if (!event.defaultPrevented && !onControl(event) && window.getSelection()?.isCollapsed) document.getElementById('next-step').click();
  });

  // A horizontal wheel gesture can continue delivering momentum after navigation.
  let wheelDistance = 0, wheelUsed = false, lastWheel = -Infinity;
  region.addEventListener('wheel', event => {
    const now = performance.now();
    if (now - lastWheel > 250) {
      wheelDistance = 0;
      wheelUsed = false;
    }
    lastWheel = now;
    if (onControl(event) || event.ctrlKey || Math.abs(event.deltaX) <= 1.5 * Math.abs(event.deltaY)) return;
    if (!event.cancelable) return;
    event.preventDefault();
    if (wheelUsed) return;
    const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? region.clientWidth : 1;
    wheelDistance += event.deltaX * unit;
    if (Math.abs(wheelDistance) >= 45) {
      wheelUsed = true;
      document.getElementById(wheelDistance > 0 ? 'next' : 'previous').click();
    }
  }, { passive: false });

  region.addEventListener('touchstart', event => {
    start = !onControl(event) && event.touches.length === 1 ? event.changedTouches[0] : null;
  }, { passive: true });
  document.addEventListener('touchstart', event => {
    if (event.touches.length > 1) start = null;
  }, { passive: true });
  region.addEventListener('touchcancel', () => { start = null; });
  region.addEventListener('touchend', event => {
    const first = start;
    start = null;
    const last = event.changedTouches[0];
    if (!first || event.touches.length || first.identifier !== last.identifier) return;
    const dx = last.clientX - first.clientX;
    const dy = last.clientY - first.clientY;
    let action = horizontalAction(dx, dy);
    if (!action && (Math.hypot(dx, dy) <= 10 && !event.target.closest(controls))) {
      action = 'next-step';
    }
    if (!action) {
      return;
    }
    if (event.cancelable) event.preventDefault(); // Suppress the extra click generated after a handled touch.
    document.getElementById(action).click();
  }, { passive: false });
})();

// Keep the next action visible on classroom screens, including the first reveal.
window.luisaTeachingProgress = function (slide, animationIndex, counts, detail) {
  const button = document.getElementById('next-step');
  if (!button) return;
  const groups = slide.animation.triggers || {};
  const covers = new Set(slide.covers);
  let total = slide.animation.steps.length + covers.size;
  let current = animationIndex;
  for (const id of covers) current += counts[id] ? 1 : 0;
  for (const [id, steps] of Object.entries(groups)) {
    if (covers.has(id)) continue;
    const alternatives = slide.alternativeTriggers?.find(group => group.includes(id));
    if (alternatives && (alternatives.find(other => counts[other]) || alternatives[0]) !== id) continue;
    total += steps.length;
    current += counts[id] || 0;
  }
  if (detail) ({current, total} = detail);
  let status = button.querySelector('.teaching-step-count');
  if (total < 2) {
    status?.remove();
    button.removeAttribute('data-counted');
    return;
  }
  if (!status) {
    status = document.createElement('span');
    status.className = 'teaching-step-count';
    status.setAttribute('aria-live', 'polite');
    button.append(status);
  }
  button.dataset.counted = '';
  status.textContent = current ? current + '/' + total : total + ' steps';
  status.setAttribute('aria-label', 'Step ' + current + ' of ' + total);
};

window.luisaPearsonActivities = (() => {
  let activeSlide, panel, launch, animationButton;
  const animations = new Map([
    ['rotation', 'Rotations in three dimensions'],
    ['standings', 'Premier League standings'],
    ['coffi-lab', 'Coffi Lab'],
    ['determinant', 'The determinant and the inverse'],
    ['inverse', 'Find an inverse'],
    ['transpose', 'Transpose a matrix']
  ]);
  function close() {
    panel?.close();
    panel?.remove();
    panel = null;
  }
  function open(activities) {
    close();
    panel = document.createElement('dialog');
    panel.className = 'pearson-activity';
    panel.setAttribute('aria-label', activities[0].local || 'Pearson GeoGebra activity');
    const bar = document.createElement('header');
    const worksheet = document.createElement('a');
    worksheet.target = '_blank';
    worksheet.rel = 'noopener noreferrer';
    const picker = document.createElement('select');
    picker.setAttribute('aria-label', 'Choose Pearson activity');
    for (const [i, activity] of activities.entries()) picker.add(new Option(activity.title, i));
    const done = document.createElement('button');
    done.type = 'button';
    done.textContent = 'Return to slide';
    done.onclick = close;
    bar.append(activities.length > 1 ? picker : document.createTextNode(activities[0].title), worksheet, done);
    const area = document.createElement('div');
    function show() {
      const activity = activities[picker.selectedIndex];
      if (activity.path) {
        worksheet.hidden = true;
        done.style.marginLeft = 'auto';
        const frame = document.createElement('iframe');
        frame.title = activity.title;
        frame.src = activity.path;
        area.replaceChildren(frame);
        return;
      }
      worksheet.href = 'https://www.geogebra.org/m/' + activity.worksheet;
      worksheet.textContent = 'Worksheet ↗';
      if (!navigator.onLine) {
        area.textContent = 'The interactive activity needs an internet connection. The slide and its worked diagram are available offline.';
        return;
      }
      const frame = document.createElement('iframe');
      frame.title = activity.title;
      frame.src = 'https://www.geogebra.org/calculator/' + activity.material + '?embed';
      frame.allowFullscreen = true;
      area.replaceChildren(frame);
    }
    picker.onchange = show;
    const connection = new AbortController();
    for (const event of (activities[0].path ? [] : ['online', 'offline'])) window.addEventListener(event, show, {signal: connection.signal});
    const dialog = panel;
    const sourceSlide = activeSlide;
    dialog.addEventListener('close', () => {
      connection.abort();
      dialog.remove();
      if (panel === dialog) panel = null;
      if (!panel && activeSlide === sourceSlide) {
        document.getElementById('slide-region')?.focus({preventScroll:true});
      }
    }, {once:true});
    dialog.addEventListener('keydown', event => event.stopPropagation());
    dialog.append(bar, area);
    document.body.append(dialog);
    show();
    dialog.showModal();
  }
  return function (slide) {
    if (slide === activeSlide) return;
    activeSlide = slide;
    close();
    launch?.remove();
    animationButton?.remove();
    const key = slide.matrixActivity?.mode;
    if (animations.has(key)) {
      const file = ['inverse', 'transpose'].includes(key) ? 'operations' : key;
      const asset = 'animations/' + file + '.html';
      if (slide.matrixActivity.asset !== asset) return;
      const page = new URLSearchParams(location.search).get('slide');
      const query = new URLSearchParams({page, mode:key});
      const path = 'resources/teaching/v003/core-pure-1/' + asset + '?' + query;
      animationButton = document.createElement('button');
      animationButton.type = 'button';
      animationButton.className = 'pearson-launch';
      animationButton.textContent = 'Animation';
      const title = animations.get(key);
      animationButton.onclick = () => open([{title, local:title, path}]);
      document.querySelector('.slide-actions').prepend(animationButton);
    }
    const activities = (slide.pearsonActivities || []).filter(item =>
      /^[a-z0-9]{8}$/i.test(item.material) && /^[a-z0-9]{8}$/i.test(item.worksheet));
    if (!activities.length) return;
    launch = document.createElement('button');
    launch.type = 'button';
    launch.className = 'pearson-launch';
    launch.textContent = 'Pearson activity';
    launch.onclick = () => open(activities);
    document.querySelector('.slide-actions').prepend(launch);
  };
})();
