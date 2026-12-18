(() => {
  "use strict";
  const bank = new Image(),
    land = window.luisaFinanceLand || [];
  // Course artwork studies. Land outlines from Natural Earth, 1:110m. All quotes are illustrative.
  const { sin, cos, PI, exp, abs, sqrt, round, max, min, floor } = Math,
    rad = PI / 180,
    tau = 2 * PI;
  const gold = "#ffcf78",
    ice = "#76e9ee",
    blue = "#4dbbff",
    coral = "#ff886e",
    snow = "#f5fbff",
    ink = "#102d43",
    brass = "#966521";
  let c, t;
  const frac = (n) => n - floor(n),
    rand = (i) => frac(sin(i * 42.517 + 34.9) * 28743.81);
  function rect(x, y, w, h, f) {
    c.fillStyle = f;
    c.fillRect(x, y, w, h);
  }
  function bg(f) {
    rect(0, 0, 1200, 348, f);
  }
  function grad(x, y, X, Y, ...cs) {
    const g = c.createLinearGradient(x, y, X, Y);
    cs.forEach((s, i) =>
      Array.isArray(s)
        ? g.addColorStop(...s)
        : g.addColorStop(i / (cs.length - 1), s),
    );
    return g;
  }
  function dot(x, y, r, f, stroke, w = 1) {
    c.beginPath();
    c.arc(x, y, r, 0, tau);
    if (f) {
      c.fillStyle = f;
      c.fill();
    }
    if (stroke) {
      c.strokeStyle = stroke;
      c.lineWidth = w;
      c.stroke();
    }
  }
  function glow(x, y, r, col) {
    let g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, col);
    g.addColorStop(1, col.slice(0, 7) + "00");
    rect(x - r, y - r, r * 2, r * 2, g);
  }
  function line(pts, col, w = 1, fill) {
    c.beginPath();
    pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
    if (fill) {
      c.fillStyle = fill;
      c.fill();
    }
    if (col) {
      c.strokeStyle = col;
      c.lineWidth = w;
      c.stroke();
    }
  }
  function txt(
    s,
    x,
    y,
    size,
    col,
    align = "left",
    bold = 500,
    font = "Menlo,monospace",
  ) {
    c.fillStyle = col;
    c.font = bold + " " + size + "px " + font;
    c.textAlign = align;
    c.textBaseline = "middle";
    c.fillText(s, x, y);
  }
  function scope(x, y, w, h, fn) {
    c.save();
    c.beginPath();
    c.rect(x, y, w, h);
    c.clip();
    fn();
    c.restore();
  }
  function node(x, y, col = gold, i = 0) {
    const u = frac(t * 0.49 + i * 0.31);
    dot(
      x,
      y,
      4 + u * 11,
      null,
      col +
        Math.round((1 - u) * 190)
          .toString(16)
          .padStart(2, "0"),
      1.4,
    );
    glow(x, y, 16, col + "88");
    dot(x, y, 3.3, col);
    dot(x, y, 1.6, "white");
  }
  function grid(x, y, w, h, n, m, col = "#99d3ed20") {
    for (let i = 0; i <= n; i++) rect(x + (i * w) / n, y, 0.75, h, col);
    for (let i = 0; i <= m; i++) rect(x, y + (i * h) / m, w, 0.75, col);
  }
  function photo(x, y, w, h, alpha = 1) {
    if (!bank.naturalWidth) return;
    c.save();
    c.globalAlpha = alpha;
    const r = max(w / bank.width, h / bank.height);
    scope(x, y, w, h, () =>
      c.drawImage(
        bank,
        x + (w - bank.width * r) / 2,
        y,
        w === 0 ? 0 : bank.width * r,
        bank.height * r,
      ),
    );
    c.restore();
  }
  function tradePath(P, Q, r, i, col = gold) {
    const at = (a) => [
      P[0] + a * (Q[0] - P[0]),
      P[1] + a * (Q[1] - P[1]) - 4 * r * a * (1 - a),
    ];
    line(
      Array.from({ length: 65 }, (_, j) => at(j / 64)),
      col + "82",
      1.15,
    );
    let p = frac(t * 0.16 + i * 0.229);
    for (let j = 0; j < 12; j++)
      line(
        [at(max(0, p - (12 - j) / 95)), at(max(0, p - (11 - j) / 95))],
        col + ((j + 1) * 20).toString(16).padStart(2, "0"),
        1.8,
      );
    const [x, y] = at(p);
    glow(x, y, 12, col + "a0");
    dot(x, y, 2.5, snow);
  }
  const cities = [
    ["LONDON", -0.13, 51.5],
    ["NEW YORK", -74, 40.7],
    ["TOKYO", 139.7, 35.7],
    ["SINGAPORE", 103.8, 1.3],
    ["SYDNEY", 151.2, -33.9],
    ["DUBAI", 55.3, 25.2],
    ["SÃO PAULO", -46.6, -23.5],
    ["HONG KONG", 114.2, 22.3],
  ];
  const atlas = document.createElement("canvas");
  atlas.width = 1440;
  atlas.height = 720;
  const pen = atlas.getContext("2d");
  land.forEach((r) => {
    pen.beginPath();
    r.forEach(([a, b], i) =>
      i
        ? pen.lineTo(720 + 4 * a, 360 - 4 * b)
        : pen.moveTo(720 + 4 * a, 360 - 4 * b),
    );
    pen.fill();
  });
  const mask = pen.getImageData(0, 0, 1440, 720).data,
    isLand = (a, b) =>
      mask[(1440 * floor(360 - 4 * b) + floor(720 + 4 * a)) * 4 + 3] > 100;
  const mapdots = [];
  for (let b = -65; b < 84; b += 2)
    for (let a = -180; a < 180; a += 2)
      if (isLand(a, b)) mapdots.push([a, b, rand(a * 99 + b)]);
  function atlasMap(x, y, k, alpha = 1) {
    const pt = (a, b) => [x + k * a, y - k * b];
    c.save();
    for (const [a, b, l] of mapdots) {
      let [u, v] = pt(a, b);
      c.globalAlpha = alpha * (0.38 + 0.45 * l + 0.16 * sin(0.05 * a - t));
      rect(u, v, k * 1.31, k * 1.31, "#5bdaeb");
    }
    c.restore();
    return cities.map(([n, a, b]) => pt(a, b));
  }
  // Illustrated derivatives, with synthetic prices. The option model assumes zero rates and dividends.
  const amber = "#ffad36",
    up = "#50e6ac",
    down = "#ff8578",
    muted = "#99b4c8";
  const timeStr = (n) =>
    new Date((35426 + floor(n)) * 1000).toISOString().slice(11, 19);
  const phi = (x) => exp(-0.5 * x * x) / sqrt(2 * PI);
  function normal(x) {
    const a = abs(x),
      k = 1 / (1 + 0.2316419 * a);
    const q =
      phi(a) *
      k *
      (0.31938153 +
        k *
          (-0.356563782 +
            k * (1.781477937 + k * (-1.821255978 + k * 1.330274429))));
    return x < 0 ? q : 1 - q;
  }
  function model(s, k = 100, vol = 0.215, T = 0.25) {
    const z = vol * sqrt(T),
      d = Math.log(s / k) / z + z / 2;
    const delta = normal(d),
      call = s * delta - k * normal(d - z);
    return {
      call,
      put: call + k - s,
      delta,
      gamma: phi(d) / (s * z),
      vega: (s * phi(d) * sqrt(T)) / 100,
    };
  }
  function noise(i, j) {
    return (
      0.55 * sin(1.77 * i + 1.15 + j * 0.095) +
      0.26 * sin(8 * i + j * 0.33) +
      0.2 * (rand(71 * i + j) - 0.5)
    );
  }
  const contracts = [
    ["FTSE FUT", (j) => Math.round((8231 + noise(1, j) * 37) * 2) / 2, 0.5, 1],
    [
      "GOLD CALL",
      (j) => model(2440 + noise(2, j) * 32, 2450, 0.19, 0.125).call,
      0.1,
      2,
    ],
    [
      "BRENT PUT",
      (j) => model(81 + noise(3, j) * 2, 80, 0.32, 0.125).put,
      0.01,
      2,
    ],
    ["S&P FUT", (j) => Math.round((5660 + noise(4, j) * 23) * 4) / 4, 0.25, 2],
    [
      "NKY FUT",
      (j) => Math.round((38260 + noise(5, j) * 180) / 10) * 10,
      10,
      0,
    ],
    [
      "SILVER FUT",
      (j) => Math.round((29.3 + noise(6, j) * 0.35) * 200) / 200,
      0.005,
      3,
    ],
    [
      "GAS FUT",
      (j) => Math.round((3.14 + noise(7, j) * 0.09) * 1000) / 1000,
      0.001,
      3,
    ],
  ];
  function market(i, at = t) {
    const [name, value, tick, d] = contracts[i],
      clock = at * (1.08 + 0.48 * rand(i)) + i * 8.44,
      j = floor(clock);
    const price = (n) => round(value(n) / tick) * tick;
    const bid = price(j),
      offer = bid + tick,
      prev = price(j - 1);
    return {
      name,
      j,
      d,
      bid,
      offer,
      prev,
      price: bid.toFixed(d),
      clock,
      priceAt: price,
    };
  }
  function ticker(y) {
    rect(0, y, 1200, 36, "#03111ef8");
    rect(0, y, 1200, 1, "#a6deee4d");
    for (let j = 0; j < 8; j++) {
      let i = (j + floor(t / 7)) % contracts.length,
        q = market(i),
        x = 14 + 198 * (j - frac(t / 7)),
        rise = q.bid >= q.prev;
      txt(q.name, x, y + 18, 13, "#e3dac5");
      txt(
        q.price + (rise ? " ▲" : " ▼"),
        x + 176,
        y + 18,
        13,
        rise ? ice : coral,
        "right",
        650,
      );
    }
  }
  function candles(x, y, w, h, n, opacity = 1) {
    scope(x, y, w, h, () => {
      c.globalAlpha = opacity;
      let step = w / n,
        s = t * 1.8;
      const price = (i) =>
        y +
        h *
          (0.54 +
            0.14 * sin(i * 0.27) +
            0.08 * sin(i * 0.48) +
            0.12 * cos(i * 0.124) +
            0.14 * (rand(i) - 0.5));
      for (let i = 0; i < n + 1; i++) {
        let j = i + floor(s),
          X = x + (i - frac(s)) * step,
          a = price(j),
          b = price(j + 1),
          col = b < a ? ice : coral;
        rect(
          X,
          min(a, b) - rand(j + 2) * h * 0.105,
          1.4,
          abs(a - b) + h * 0.16,
          col,
        );
        rect(X - step * 0.26, min(a, b), step * 0.52, max(2, abs(a - b)), col);
        rect(
          X - step * 0.36,
          y + h,
          step * 0.72,
          -h * 0.15 * rand(j),
          col + "75",
        );
      }
    });
  }
  function strip(title, w, colour = amber) {
    rect(0, 0, w, 27, colour);
    txt(title, 11, 14, 13, "#06121e", "left", 750);
    txt(timeStr(t), w - 11, 14, 12, "#06121e", "right", 700);
  }
  const options = [
    "Derivatives desk",
    "Option chain",
    "Expiry payoffs",
    "The Greeks",
    "Volatility smiles",
    "Index futures",
  ];
  const labels = options,
    headers = [
      "DERIVATIVES",
      "OPTIONS  /  3M",
      "PAYOFF  /  K = 100",
      "CALL  /  K = 100",
      "IMPLIED VOLATILITY",
      "INDEX FUTURES",
    ];
  const palette = [ice, gold, "#b3acff"];
  function priceBox(x, y, w, title, value, old, clock, col, shade) {
    rect(x, y, w, 49, shade);
    const changed =
      old != null && Number.parseFloat(value) !== Number.parseFloat(old);
    if (changed) {
      const colour =
        Number.parseFloat(value) > Number.parseFloat(old) ? up : down;
      c.save();
      c.globalAlpha = 0.39 * max(0, 1 - frac(clock) * 2.2) ** 2;
      rect(x, y, w, 49, colour);
      c.restore();
      txt(
        colour === up ? "▲" : "▼",
        x + w - 6,
        y + 12,
        9,
        colour,
        "right",
        600,
      );
    }
    txt(title, x + 7, y + 12, 11.7, col, "left", 650);
    txt(value, x + w / 2, y + 32, 15.5, snow, "center", 650);
  }
  function cells(y, a, b, clock, style = 0) {
    const colours = style
      ? [
          [ice, "#0b3040"],
          [gold, "#342b1e"],
        ]
      : [
          ["#91dfff", "#0b3049"],
          ["#ffaeac", "#381e2a"],
        ];
    [a, b].forEach((v, i) =>
      priceBox(140 + i * 84, y + 21, 79, ...v, clock, ...colours[i]),
    );
  }
  function endpoint(x, y, col) {
    glow(x, y, 9, col + "a6");
    dot(x, y, 2.5, snow, col, 0.9);
  }
  function history(y, clock, f, col, count = 42, fill = true, range = null) {
    const x = 13,
      w = 112,
      h = 34,
      top = y + 43,
      k = floor(clock),
      offset = frac(clock);
    const sample = Array.from({ length: count + 1 }, (_, n) =>
      f(k + n - count),
    );
    const [low, high] = range || [min(...sample), max(...sample)],
      Y = (v) => top + h - (h * (v - low)) / (high - low || 1);
    const pts = sample.map((v, j) => [x + ((j - offset) * w) / count, Y(v)]);
    pts.push([x + w, pts.at(-1)[1]]);
    scope(x, top - 2, w + 1, h + 4, () => {
      if (fill)
        line(
          [[x, top + h], ...pts, [x + w, top + h]],
          null,
          0,
          grad(0, top, 0, top + h, col + "55", col + "00"),
        );
      line(pts, col, 1.55);
    });
    endpoint(...pts.at(-1), col);
  }
  function row(y, s, flag) {
    rect(11, y + 91, 294, 0.8, "#54728b66");
    if (flag)
      txt(
        flag,
        12,
        y + 23,
        17,
        snow,
        "left",
        400,
        "Apple Color Emoji, sans-serif",
      );
    txt(s, flag ? 40 : 12, y + 23, 14, snow, "left", 650);
  }
  function dealing(y, r, indices) {
    const i = (indices ? [0, 3, 4] : [0, 1, 2])[r],
      q = market(i);
    row(
      y,
      (indices
        ? ["FTSE 100", "S&P 500", "Nikkei 225"]
        : ["FTSE future", "Gold call", "Brent put"])[r],
      indices ? ["🇬🇧", "🇺🇸", "🇯🇵"][r] : null,
    );
    const tick = contracts[i][2],
      fmt = (n) => n.toFixed(q.d);
    history(y, q.clock, q.priceAt, palette[r], indices ? 55 : 38);
    cells(
      y,
      ["BID", fmt(q.bid), fmt(q.prev)],
      ["OFFER", fmt(q.offer), fmt(q.prev + tick)],
      q.clock,
    );
  }
  function chain(y, r) {
    const K = [95, 100, 105][r],
      clock = t * 1.4,
      j = floor(clock);
    const item = (n) => model(100 + noise(1, n) * 5, K);
    const v = item(j),
      old = item(j - 1);
    row(y, "Strike " + K);
    history(y, clock, (k) => item(k).call, ice, 44, false, [0, 12]);
    history(y, clock, (k) => item(k).put, gold, 44, false, [0, 12]);
    cells(
      y,
      ["CALL", v.call.toFixed(2), old.call.toFixed(2)],
      ["PUT", v.put.toFixed(2), old.put.toFixed(2)],
      clock,
      1,
    );
  }
  function plot(y, fn, lo, hi, xpos, col, centre = 0.5) {
    const X = (u) => 13 + u * 112,
      Y = (v) => y + 78 - ((v - lo) / (hi - lo)) * 40;
    const pts = Array.from({ length: 81 }, (_, k) => [
      X(k / 80),
      Y(fn(k / 80)),
    ]);
    line(
      [
        [X(0), Y(lo)],
        [X(1), Y(lo)],
      ],
      "#56728a",
      0.8,
    );
    c.setLineDash([2, 3]);
    line(
      [
        [X(centre), Y(hi)],
        [X(centre), Y(lo)],
      ],
      "#839bad99",
      1,
    );
    c.setLineDash([]);
    line(
      [...pts, [X(1), Y(lo)], [X(0), Y(lo)]],
      null,
      0,
      grad(0, y + 38, 0, y + 79, col + "52", col + "00"),
    );
    line(pts, col, 1.8);
    const x = X(xpos),
      v = Y(fn(xpos));
    line(
      [
        [x, y + 36],
        [x, y + 81],
      ],
      "#e4f1ff8a",
      1,
    );
    endpoint(x, v, col);
  }
  function payoffs(y, r) {
    const f = (x) => [max(0, x - 100), max(0, 100 - x), abs(x - 100)][r],
      s = 100 + 18 * sin(t * 0.8);
    row(y, ["Long call", "Long put", "Straddle"][r]);
    plot(y, (u) => f(80 + 40 * u), 0, 20, (s - 80) / 40, palette[r]);
    cells(
      y,
      ["SPOT", s.toFixed(2), null],
      ["PAYOFF", f(s).toFixed(2), null],
      t,
      1,
    );
  }
  function risk(y, r) {
    const name = ["Delta", "Gamma", "Vega"][r],
      key = name.toLowerCase();
    const s = 100 + 23 * sin(t * 0.65),
      sigma = 0.224 + 0.025 * sin(t * 0.74);
    const f = (x) => model(x, 100, sigma)[key];
    row(y, name);
    plot(
      y,
      (u) => f(70 + 60 * u),
      0,
      [1, 0.044, 0.21][r],
      (s - 70) / 60,
      palette[r],
    );
    cells(
      y,
      ["SPOT", s.toFixed(2), null],
      [name.toUpperCase(), f(s).toFixed(4), null],
      t,
      1,
    );
  }
  function smile(y, r) {
    const f = (u) =>
      17 +
      1.75 * r +
      (36 - 8 * r) * (u - 0.52 - 0.04 * cos(t * 0.7 + r)) ** 2 +
      0.7 * sin(t * 0.8 + r + u * 3);
    const u = 0.5 + 0.44 * sin(t * 0.67);
    row(y, ["1 month", "3 months", "6 months"][r]);
    plot(y, f, 15, 31, u, palette[r]);
    cells(
      y,
      ["STRIKE", (80 + 40 * u).toFixed(2), null],
      ["IV", f(u).toFixed(2) + "%", null],
      t,
      1,
    );
  }
  function terminal(i, w) {
    rect(0, 0, w, 312, "#050f1c");
    strip(headers[i], w, amber);
    for (let r = 0; r < 3; r++) {
      const y = 28 + 94 * r;
      if (i === 0 || i === 5) dealing(y, r, i === 5);
      else [null, chain, payoffs, risk, smile][i](y, r);
    }
  }
  function london(i) {
    const W = 316,
      end = 1200 - W;
    bg(grad(0, 0, 1040, 280, "#061625", "#102e47", "#061525"));
    const origin = 631,
      k = 1.43;
    photo(159, 0, 520, 354, 0.94);
    bg(
      grad(
        165,
        0,
        668,
        0,
        "#061625",
        [0.25, "#061625f0"],
        [0.48, "#15293638"],
        [0.6, "#0b29434d"],
        "#061b30",
      ),
    );
    bg(grad(0, 0, 0, 320, "#081b363a", "#08193300", "#051828e0"));
    glow(origin + 60, 115, 235, "#097b9855");
    grid(499, 0, 504, 320, 11, 8, "#b9dfef10");
    const p = atlasMap(origin, 168, k, 0.97);
    for (const n of [1, 2, 3, 6, 5]) {
      let col = n === 6 || n === 3 ? ice : gold;
      tradePath(p[0], p[n], [0, 39, 60, 23, 0, 8, 12][n], n, col);
      node(...p[n], col, n);
    }
    node(...p[0]);
    [
      [0, 0, -21],
      [1, -9, 20],
      [2, 0, -19],
      [3, -8, 20],
    ].forEach(([n, x, y]) => {
      c.shadowColor = "#031426";
      c.shadowBlur = 5;
      txt(cities[n][0], p[n][0] + x, p[n][1] + y, 13, snow, "center", 700);
      c.shadowBlur = 0;
    });
    candles(337, 177, 640, 144, 50, 0.87);
    bg(grad(235, 0, 435, 0, "#041628da", "#04162800"));
    c.save();
    c.translate(end, 0);
    rect(-1, 0, 1, 312, "#bd9f67");
    screen(i, W);
    c.restore();
    ticker(312);
  }
  const duration = 4,
    fade = 0.32,
    motion = matchMedia("(prefers-reduced-motion: reduce)");
  const layers = document.createElement("canvas");
  layers.width = 632;
  layers.height = 624;
  const overlay = layers.getContext("2d");
  function screen(i, w) {
    terminal(i, w);
    const fraction = ((phase % duration) - duration + fade) / fade;
    if (fraction <= 0 || paused) return;
    const main = c;
    c = overlay;
    c.save();
    c.scale(2, 2);
    c.lineJoin = "round";
    terminal((i + 1) % labels.length, w);
    c.restore();
    c = main;
    c.save();
    c.globalAlpha = (1 - cos(PI * fraction)) / 2;
    c.drawImage(layers, 0, 0, w, 312);
    c.restore();
  }
  let paused = motion.matches,
    clock = 1.8,
    phase = 0,
    last = null,
    selected = -1;
  const canvas = document.querySelector(".finance-course canvas");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  function draw() {
    selected = floor(phase / duration) % labels.length;
    c = ctx;
    t = clock;
    c.save();
    c.scale(2, 2);
    c.lineJoin = "round";
    london(selected);
    c.restore();
  }
  function playback(stop) {
    paused = stop;
    last = null;
    if (stop) phase = 0;
    draw();
    schedule();
  }
  let pending = 0;
  function schedule() {
    if (!paused && !document.hidden && !pending)
      pending = requestAnimationFrame(frame);
  }
  function frame(now) {
    pending = 0;
    if (paused || document.hidden) return;
    if (last === null) last = now;
    if (now - last >= 32) {
      const dt = (now - last) / 1000;
      last = now;
      clock += dt;
      phase = (phase + dt) % (duration * labels.length);
      draw();
    }
    schedule();
  }

  document.addEventListener("visibilitychange", () => {
    last = null;
    schedule();
  });
  motion.addEventListener("change", (e) => playback(e.matches));
  bank.onload = draw;
  bank.src = "assets/luisa/finance-london.webp";
  playback(paused);
})();
