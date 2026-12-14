(() => {
  'use strict';
  const tau = Math.PI * 2,
    sin = Math.sin,
    cos = Math.cos;
  const navy = '#12344d',
    gold = '#aa762a',
    line = '#91a8b6',
    ivory = '#fffdf8';
  const many = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join('');
  const ease = (t) => 0.5 - 0.5 * cos(Math.PI * Math.min(1, Math.max(0, t)));
  const tween = (t, a, b) => ease((t - a) / (b - a));
  const dot = (x, y, r, c, attr = '') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" ${attr}/>`;
  const path = (d, c = navy, w = 1, a = '') => `<path d="${d}" stroke="${c}" stroke-width="${w}" ${a}/>`;
  const txt = (x, y, str, size, c = navy, attrs = '') =>
    `<text x="${x}" y="${y}" fill="${c}" font-size="${size}" text-anchor="middle" ${attrs}>${str}</text>`;
  const ring = (x, y, r, c, w = 1) => dot(x, y, r, 'none', `stroke="${c}" stroke-width="${w}"`);
  const defs = (id) => `<defs>
<linearGradient id="g${id}" x2=".88" y2=".55"><stop stop-color="#956119"/><stop offset=".32" stop-color="#dfb66a"/><stop offset=".48" stop-color="#f3d798"/><stop offset=".8" stop-color="#ba8733"/><stop offset="1" stop-color="#80541b"/></linearGradient>
<linearGradient id="n${id}" x2=".68" y2="1"><stop stop-color="#51728a"/><stop offset=".32" stop-color="#214763"/><stop offset=".82" stop-color="#0b2d46"/><stop offset="1" stop-color="#1d465d"/></linearGradient>
</defs>`;
  const curve = (n, fn) =>
    'M' +
    Array.from({ length: n + 1 }, (_, i) =>
      fn(i / n)
        .map((u) => u.toFixed(2))
        .join(' '),
    ).join('L');
  const flip = (s, p) => tween(s, p, p + 0.115) - tween(s, 0.875, 1);
  const pair = (fn) => many(2, (i) => fn(i, i === 0 ? 1 : -1, i === 0 ? 49 : 33, i === 0 ? g : n));
  const bow = (c, solid = false) => `<g>
 ${path('M26 -5H115Q118 -5 118 -2V4H112V17H102V9H96V21H86V12H78V5H26Z', c, 1, `fill="${c}"`)}
 ${path('M30 -2H115', '#fff', 1, 'opacity=".68"')}
 ${many(3, (j) => path(`M${[37, 43, 71][j]} -8v16`, c, j === 0 ? 5 : 3))}
 ${dot(0, 0, 30, solid ? navy : ivory)}${ring(0, 0, 31, c, 7)}${ring(0, 0, 25, c, 1.4)}
 </g>`;
  function ribbon(rx, ry, w) {
    return many(14, (j) => {
      const q = (j - 6.5) / 6.5;
      return path(
        curve(228, (u) => [
          250 - (rx + q * w * 0.75) * cos(u * tau),
          79 - (ry - q * w * 0.48) * sin(2 * u * tau + q * 0.17),
        ]),
        j < 7 ? navy : gold,
        j === 6 || j === 7 ? 2 : 0.85,
        `opacity="${j === 6 || j === 7 ? 0.92 : 0.5}" class="thread"`,
      );
    });
  }

  const host = document.querySelector('.preview .scene');
  if (!host) return;
  const g = 'url(#g0)',
    n = 'url(#n0)';
  host.innerHTML = `<svg viewBox="0 0 500 158" width="100%" height="100%" aria-hidden="true"
 fill="none" stroke-linecap="round" stroke-linejoin="round" font-family="Lesson,Georgia,serif">${defs(0)}</svg>`;
  const svg = host.firstChild;
  svg.innerHTML +=
    `${path('M5 79H495', line, 0.7)}${ribbon(139, 45, 8)}
 ${pair(
   (i, d, v, c) => `<g transform="translate(${250 - 151 * d} 79)">
 ${dot(0, 0, 75, ivory)}${ring(0, 0, 74, c, 2)}${ring(0, 0, 62, c, 1.1)}
 <g class="ticks">${many(59, (j) => path(`M0 -71v${j % 5 === 0 ? 8 : 3.6}`, j % 5 === 0 ? navy : gold, j % 5 === 0 ? 1.8 : 0.9, `transform="rotate(${(360 * j) / 59})"`))}${dot(0, -67, 4, c)}</g>
 ${dot(0, 0, 59, n)}${ring(0, 0, 55, g, 0.85)}${txt(0, 5, v, 49, ivory, 'class="value"')}
 ${txt(26, -18, i ? 17 : 36, 19, '#fada92', 'class="privatePower"')}
 <g transform="translate(-21 29) scale(.36)"><g class="key">${bow(g, true)}</g></g>
 </g>`,
 )}
 ${dot(250, 79, 32, ivory)}${ring(250, 79, 30, g, 1)}${txt(250, 74, 'mod', 17, navy)}${txt(250, 94, '59', 22, gold)}` +
    pair(
      (i, d, v, c) => `<g class="motion">
 ${many(10, (j) => dot(0, 0, 4.7 - 0.36 * j, i ? navy : gold, `class="comet" opacity="${1 - j * 0.095}"`))}
 <g class="message">${dot(0, 0, 17, i ? navy : '#f4d08a')}${ring(0, 0, 17, i ? '#edca81' : '#99651e', 1.5)}${txt(0, 6, v, 18, i ? ivory : navy, 'font-weight="bold"')}</g>
 </g>`,
    );
  const list = (q) => [...svg.querySelectorAll('.' + q)];

  const threads = list('thread'),
    keys = list('key'),
    vals = list('value'),
    ticks = list('ticks');
  const packets = list('message'),
    trails = list('comet'),
    powers = list('privatePower');
  function route(i, u) {
    const d = i ? -1 : 1;
    return [250 - d * 126 * cos(Math.PI * u), 79 - 45 * d * sin(Math.PI * u)];
  }
  function draw(t) {
    const a = flip(t, 0.625),
      rot = sin(a * Math.PI);
    threads.forEach((el, i) =>
      el.setAttribute(
        'transform',
        `translate(0 79) scale(1 ${1 + 0.07 * sin(tau * t + i * 0.33)}) translate(0 -79)`,
      ),
    );
    keys.forEach((k) => k.setAttribute('transform', `scale(1 ${1 - 0.86 * rot})`));
    ticks.forEach((el, i) =>
      el.setAttribute('transform', `rotate(${(i ? -1 : 1) * 360 * tween(t, 0.19, 0.69)})`),
    );

    // Receive the other public value before applying the local exponent.
    const stage = tween(t, 0.443, 0.488) - tween(t, 0.615, 0.673);
    vals.forEach((e, i) => {
      powers[i].setAttribute('opacity', stage);
      e.setAttribute('x', -9 * stage);
      e.setAttribute('font-size', 49 - 11 * stage);
      e.textContent = a > 0.5 ? 51 : t >= 0.465 && t < 0.82 ? (i ? 49 : 33) : i ? 33 : 49;
      e.setAttribute('transform', `scale(1 ${Math.max(0.01, Math.abs(cos(a * Math.PI)))})`);
      e.setAttribute('fill', a > 0.5 ? '#ffdb93' : ivory);
    });
    packets.forEach((e, i) => {
      const p = tween(t, 0.06, 0.455);
      const alpha = Math.min(1, p * 9, (1 - p) * 9);
      const [x, y] = route(i, p);
      e.setAttribute('transform', `translate(${x} ${y}) scale(${0.7 + 0.3 * alpha})`);
      e.setAttribute('opacity', alpha);
      for (let j = 0; j < 10; j++) {
        const k = trails[10 * i + j],
          v = Math.max(0, p - 0.026 - j * 0.009);
        let [tx, ty] = route(i, v);
        k.setAttribute('transform', `translate(${tx} ${ty}) scale(${alpha})`);
      }
    });
  }
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let start, frame;
  function animate(now) {
    start ??= now;
    draw(((now - start) % 6000) / 6000);
    frame = requestAnimationFrame(animate);
  }
  function update() {
    cancelAnimationFrame(frame);
    if (reduced.matches) draw(0.77);
    else if (!document.hidden) frame = requestAnimationFrame(animate);
  }
  reduced.addEventListener('change', update);
  document.addEventListener('visibilitychange', update);
  update();
})();
