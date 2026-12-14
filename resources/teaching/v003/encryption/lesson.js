'use strict';
const page = Number(new URLSearchParams(location.search).get('page')) || 1;
const stage = document.querySelector('main'),
  steps = document.querySelector('nav');
const raw = String.raw;
let last = 0,
  current = 0,
  total = 0,
  notes = [],
  uncovered = new Set();
const at = (n, content, cls = '') => `<div data-at="${n}" class="${cls}">${content}</div>`;
const eq = (s) => `<div class="eq">$${s}$</div>`;
const actor = (id) => `<i aria-hidden="true" class="actor ${id}"></i>`;
const cast = (size = 235) =>
  `<div class="cast" style="--size:${size}px">${['Woody', 'Zurg', 'Buzz'].map((s, i) => `<figure>${actor('wzb'[i])}<figcaption>${s}</figcaption></figure>`).join('<span class="wire"></span>')}</div>`;
const person = (i) =>
  `<div class="person">${actor('wzb'[i])}<div><strong>${['Woody', 'Zurg', 'Buzz'][i]}</strong><span class="caption">${i === 1 ? 'Public channel' : 'Private'}</span></div></div>`;
const lanes = (list, cls) =>
  `<div class="lanes ${cls}">${list.map((x, i) => `<div class="lane">${person(i)}${x}</div>`).join('')}</div>`;
const answer = (i, body, label = 'Solution') =>
  `<div class="answer"><button class="cover" data-cover="${i}">${label}</button>${at(i, body)}</div>`;
const transfer = (i, s, reverse = false) =>
  at(
    i,
    `<i class="path"></i><span class="packet" style="--from:${reverse ? 310 : -310}px">${s}</span><i class="path"></i>`,
    'transfer' + (reverse ? ' reverse' : ''),
  );
function intro() {
  return `<div class="center"><h1>Diffie–Hellman key exchange</h1><div class="sep"></div><p class="lead">How can two people agree on a secret while someone listens?</p></div>${cast(282)}`;
}
function technology() {
  const tech = [
    ['Casio fx-CG50', 7, 'Out of Domain', 11],
    ['Excel', 5, '#NUM!', 15],
    ['GeoGebra', 6, '?', 18],
  ];
  return raw`<p class="lead center">Use technology to find $7^{26}\bmod 11$</p><div class="three tech">${tech.map(([t, k, err, p], i) => `<figure><h3>${t}</h3>${at(i + 1, raw`<img src="image${k}.png" alt="${t} showing ${err}"><p><b class="red">${err}</b> beyond $7^{${p}}\bmod 11$</p>`)}</figure>`).join('')}</div>
 <p class="center">These versions struggled with the full power. How could we keep the numbers small and still get the right remainder?</p>`;
}
function squares() {
  return raw`<p class="lead">Find $7^{26}\bmod 11$ by repeated squaring.</p>
 <div class="workings"><div><h3>Reduce after each square</h3>
 ${[
   [2, '49', 5],
   [4, '5^2', 3],
   [8, '3^2', 9],
   [16, '9^2', 4],
 ]
   .map(([e, x, r], i) =>
     at(
       i + 1,
       raw`<b>${i ? 'Square' : 'Start'}</b><span>$7^{${e}}\equiv ${x}\equiv ${r}\pmod{11}$</span>`,
       'power',
     ),
   )
   .join('')}</div>
 <div class="stack"><h3>Choose the powers we need</h3>
 ${at(5, raw`$26=2+8+16$`, 'eq')}
 ${at(6, raw`$7^{26}=7^2\times7^8\times7^{16}$`, 'eq')}
 ${at(7, raw`$\equiv 5\times 9\times 4\pmod{11}$`, 'eq blue')}
 ${at(8, raw`$\equiv 180\equiv \mathbf{4}\pmod{11}$`, 'eq blue')}</div></div>
 ${at(8, raw`We can check the remainder directly. $180=16\times11+4$`, 'center line')}`;
}
function practice() {
  const rows = [
    [
      raw`Use repeated squaring to find, modulo $13$<br><b>(a)</b> $6^4$ &emsp; <b>(b)</b> $6^{32}$ &emsp; <b>(c)</b> $6^{36}$`,
      raw`<b>(a)</b> $6^2\equiv10$ so $6^4\equiv100\equiv9$<br><b>(b)</b> $6^8\equiv3$ then $6^{16}\equiv9$ and $6^{32}\equiv3$<br><b>(c)</b> $6^{32}6^4\equiv3\times9\equiv1$`,
    ],
    [
      raw`Find $\left(7^{18}\right)^4\bmod11$`,
      raw`$7^{18}=7^{16}7^2\equiv4\times5\equiv9$<br>Square twice. $9^2\equiv4$ and $4^2\equiv5$<br>The remainder is $5$`,
    ],
    [
      raw`Find the last two digits of $3^{33}$ by hand.`,
      raw`Work modulo $100$<br>$3^4\equiv81,\quad3^8\equiv61,\quad3^{16}\equiv21$<br>$3^{32}\equiv41$ so $3^{33}\equiv41\times3\equiv23$`,
    ],
    [
      raw`Find $m$ if $6^m\equiv5\pmod{17}$`,
      raw`Multiply by $6$ and reduce each time.<br>$6,2,12,4,7,8,14,16,11,15,5$<br>The first match is at $m=11$`,
    ],
  ];
  return `<div class="practice">${rows.map(([q, a], i) => `<div class="exercise"><div><strong>${i + 1}.</strong> ${q}</div>${answer(i + 1, a, 'Solution ' + (i + 1))}</div>`).join('')}</div>`;
}
function problem() {
  return `<p class="lead center">Woody and Buzz need the same secret key to decrypt messages.<br>They cannot meet in person.</p>${cast(208)}
 <p class="center">Zurg intercepts every message. How can they agree on a number in secret?</p>
 ${at(1, 'Diffie–Hellman lets them calculate the same secret independently. Only the ingredients they agree to make public travel between them.', 'blue center line')}`;
}
function oneWay() {
  return `<h2>What is easy to do but hard to undo?</h2>
 <div class="stack">${[
   ['Scramble eggs', 'Separate the yolks and whites again.'],
   ['Squeeze toothpaste', 'Put it back through the opening of the tube.'],
   ['Grind coffee beans', 'Rebuild each bean from the powder.'],
   ['Mix two colours', 'Recover both original paints and their quantities.'],
 ]
   .map(([x, y], i) => at(i + 1, `<strong>${x}</strong><span>→</span><p>${y}</p>`, 'example line'))
   .join('')}</div>
 ${at(4, 'We’ll use paint to model a one-way operation.', 'blue center')}`;
}
const colours = {
  Yellow: '#f9dc36',
  Orange: '#f08121',
  Teal: '#0aa99c',
  Peach: '#f6b881',
  Blue: '#83cadd',
  Ochre: '#a88532',
};
function jar(col, mix = false) {
  const c = colours[col];
  return `<span class="flask ${mix ? 'mix' : ''}"><svg viewBox="0 0 92 81" aria-hidden="true">
 <path d="M6 12V65A40 10 0 0 0 86 65V12" fill="#fff" stroke="#14374c" stroke-width="2"/>
 <path class="liquid" d="M7 27V65A39 9 0 0 0 85 65V27Z" fill="${c}"/>
 <ellipse class="top" cx="46" cy="27" rx="39" ry="9" fill="${c}" stroke="#17374a" stroke-width="1.2"/>
 <ellipse cx="46" cy="27" rx="38" ry="8" fill="white" opacity=".22"/>
 <ellipse cx="46" cy="12" rx="40" ry="10" fill="none" stroke="#17374a" stroke-width="2"/>
 <path d="M15 23V61" opacity=".48" stroke="#fff" stroke-width="4" stroke-linecap="round"/></svg>${col === 'Blue' ? 'Light blue' : col}</span>`;
}
function paint(n) {
  const heads = [
    'Can they make the same colour in secret?',
    'Woody and Buzz agree on yellow in public.',
    'Each secretly chooses a colour and an amount.',
    'Each mixes their own paint with the yellow.',
    'They exchange their mixtures in public.',
    'Each adds their secret paint to the mixture they received.',
  ];
  const captions = [
    'Woody and Buzz can send paint to each other. Zurg can inspect anything they send.',
    'Everyone knows the starting colour, including Zurg.',
    'Woody keeps orange private. Buzz keeps teal private. Neither sees the other’s choice.',
    'Woody makes peach and Buzz makes light blue. At this point Zurg still knows only yellow.',
    'Zurg sees both mixtures and the original yellow. Can he separate the ingredients?',
    'Both now have the same quantities of yellow, orange and teal. Zurg never receives either private paint on its own.',
  ];
  if (!n)
    return `<h2 class="center">${heads[n]}</h2>${cast(235)}<p class="center">${captions[0]}</p>${at(1, 'In this model, mixing is easy and separating the original paints is hard.', 'blue center')}`;
  function side(isBuzz) {
    const secret = isBuzz ? 'Teal' : 'Orange',
      own = isBuzz ? 'Blue' : 'Peach',
      other = isBuzz ? 'Peach' : 'Blue';
    if (n === 1) return at(1, jar('Yellow'), 'mixrow');
    if (n === 2)
      return `<div class="mixrow">${jar('Yellow')} + ${at(1, jar(secret), 'secret')}</div>${at(1, 'Keep ' + secret.toLowerCase() + ' private', 'result')}`;
    if (n === 4)
      return `<div class="mixrow">${jar(own)}</div>${at(isBuzz ? 1 : 2, 'Receives ' + (isBuzz ? 'peach' : 'light blue'), 'result')}`;
    return `<div class="mixrow">${jar(n === 5 ? other : 'Yellow')} + ${jar(secret)}</div>${at(1, jar(n === 5 ? 'Ochre' : own, true), 'result')}`;
  }
  let middle =
    n === 4
      ? transfer(1, 'Peach') + transfer(2, 'Light blue', true)
      : (n === 1
          ? at(1, jar('Yellow'), 'mixrow')
          : `<div class="mixrow">${jar('Yellow')}${n === 5 ? jar('Peach') + jar('Blue') : ''}</div>`) +
        `<div class="caption small">${n === 5 ? 'Three public colours' : 'Shared colour'}</div>`;
  const k = n === 4 ? 2 : 1;
  notes =
    n === 4
      ? ['Which colours will Zurg see?', 'Woody sends peach to Buzz.', captions[n]]
      : ['What can Zurg see at this stage?', captions[n]];
  return `<h2 class="center">${heads[n]}</h2>${lanes([side(false), middle, side(true)], 'paint')}<div class="note"></div>`;
}
function exchange(numbers) {
  const pair = numbers ? ['2', '59', '36', '17', '49', '33', '51'] : ['a', 'p', 'm', 'n', 'A', 'B', 'K'];
  const [a, p, m, n, A, B, K] = pair;
  const W = raw`\textcolor{#af4317}{${m}}`,
    Bz = raw`\textcolor{#007366}{${n}}`;
  notes = [
    'Which ingredients can Woody and Buzz share in public?',
    raw`<span><b>1.</b> They agree on ${numbers ? 'base $a=2$ and prime $p=59$' : 'a base $a$ and a prime modulus $p$'}</span>`,
    raw`<span><b>2.</b> Woody secretly chooses $${numbers ? 'm=36' : 'm'}$ and calculates the remainder when $${a}^{${W}}$ is divided by $${p}$</span>`,
    raw`<span>Woody sends $${A}$ to Buzz. Zurg sees this value too.</span>`,
    raw`<span><b>3.</b> Buzz secretly chooses $${numbers ? 'n=17' : 'n'}$ and calculates his public value in the same way.</span>`,
    raw`<span>Buzz sends $${B}$ to Woody. The two private exponents stay where they are.</span>`,
    raw`<span><b>4.</b> Woody raises the value he received to his own private power and reduces modulo $${p}$</span>`,
    raw`<span><b>5.</b> Buzz does the same with Woody’s value and his own private exponent.</span>`,
    numbers
      ? 'Woody never needs to know that Buzz chose $17$'
      : 'Woody has raised a power to another power, so the exponents multiply.',
    numbers
      ? 'Buzz never needs to know that Woody chose $36$'
      : 'Both have the same secret because $a^{nm}=a^{mn}$',
    numbers
      ? raw`<span>To recover an exponent, Zurg must solve $2^m\equiv49\pmod{59}$ or $2^n\equiv33\pmod{59}$</span>`
      : raw`<span>Zurg sees both public values. Recovering either exponent is a discrete logarithm problem.</span>`,
  ];
  const side = (b) => {
    const power = b ? Bz : W,
      other = b ? W : Bz,
      send = b ? B : A,
      received = b ? A : B,
      idx = b ? 4 : 2;
    return (
      at(idx, raw`Private exponent $${numbers ? (b ? 'n=' : 'm=') : ''}${power}$`, 'small') +
      at(
        idx,
        numbers ? raw`$2^{${power}}\equiv ${send}\pmod{59}$` : raw`$${send}=a^{${power}}\bmod p$`,
        'eq blue',
      ) +
      at(b ? 3 : 5, raw`Received $${received}$`, 'small') +
      at(
        b ? 7 : 6,
        numbers
          ? raw`$${received}^{${power}}\equiv51\pmod{59}$`
          : raw`$${received}^{${power}}\equiv a^{${other}${power}}\pmod p$`,
        'eq',
      ) +
      at(
        b ? 9 : 8,
        numbers ? '<strong>Shared secret &ensp; $51$</strong>' : raw`$K=a^{${W}${Bz}}\bmod p$`,
        'result',
      )
    );
  };
  return raw`<div class="center lead">${numbers ? 'Can they agree on a number without sending it?' : 'Each private colour now stands for a secret exponent.'}</div>
 ${lanes([side(false), at(1, numbers ? '$a=2\\qquad p=59$' : 'Base $a$ &emsp; Prime $p$', 'blue') + transfer(3, '$' + A + '$') + transfer(5, '$' + B + '$', true) + at(10, 'Can Zurg recover either exponent?', 'small'), side(true)], 'mathscene')}
 <div class="note" aria-live="polite"></div>`;
}
function reminder() {
  return raw`<div class="ref">
 <h3>Worked example</h3>
 <p>Base $a=2$ &emsp; Prime $p=59$</p>
 <div class="three"><div>${actor('w')}<b>Woody</b><br>$m=36$</div><div>${actor('z')}<b>Public</b><br>$49\ \ 33$</div><div>${actor('b')}<b>Buzz</b><br>$n=17$</div></div>
 <div>$2^{36}\equiv49$ &emsp; $2^{17}\equiv33$</div>
 <div class="blue">$33^{36}\equiv49^{17}\equiv51\pmod{59}$</div></div>`;
}
function activity(crack) {
  return raw`<div class="columns task" style="--size:113px"><div>
 ${
   crack
     ? raw`<h2>You are the eavesdroppers.</h2><br><p>Woody and Buzz use base $2$ and prime $59$</p>
 <p>Woody sends $52$ and Buzz sends $55$</p>
 <p>Organise the class to find their shared secret as efficiently as possible. You may use any technology.</p>
 ${answer(1, raw`$2^{47}\equiv52$ and $2^{31}\equiv55\pmod{59}$<br>So $m=47$ and $n=31$ work.<br>$55^{47}\equiv52^{31}\equiv\mathbf{10}\pmod{59}$`, 'Reveal the secret key')}`
     : raw`<h2>Work in pairs.</h2><br><p>Use base $2$ and prime $59$ to agree on a secret key.</p>
 <p><b>1.</b> Each choose a private exponent between $1$ and $57$</p>
 <p><b>2.</b> Raise $2$ to your exponent and divide by $59$</p>
 <p><b>3.</b> Exchange only your remainders.</p>
 ${at(1, raw`<b>4.</b> Raise the number you received to your own exponent, then reduce modulo $59$ again. Do your answers match?`, 'blue')}`
 }
 </div>${reminder()}</div>`;
}
function discussion() {
  return raw`<div class="discussion stack">
 <div><h3>1. How could you find one of the private exponents?</h3>
 ${eq(raw`2^m\equiv49\pmod{59}\qquad\text{or}\qquad 2^n\equiv33\pmod{59}`)}
 ${at(1, raw`Double the last remainder, reducing modulo $59$ each time. The first matches are $n=17$ and $m=36$`, 'solution')}</div>
 <div class="line"><h3>2. How much work does a search take?</h3>
 ${at(2, raw`The powers of $2$ repeat after $58$ steps. For one uniformly chosen target, a search takes $(1+58)/2=29.5$ trials on average. With a prime above $100^{100}$ a full search through a comparably large cycle would be impractical. The choice of base matters too.`, 'solution')}</div>
 <div class="line"><h3>3. Why use a prime? Would a coprime base be enough?</h3>
 ${at(3, raw`For prime $p$ every non-zero residue has an inverse. A base coprime to a composite modulus also has an inverse. Neither fact alone guarantees a long cycle.`, 'solution')}</div></div>`;
}
function conclusions() {
  return raw`<p class="lead">In 1976, Whitfield Diffie and Martin Hellman published a way to agree on a secret over a public channel.</p>
 <div class="columns implications"><div><h3>Where does it appear?</h3>
 ${at(
   1,
   `<p>A VPN can agree on fresh keys as it connects over the internet.</p>
 <p>Messaging systems such as <a href="https://signal.org/docs/specifications/x3dh/" target="_blank" rel="noopener">Signal</a>, WhatsApp and Messenger use related key agreement techniques.</p>
 <p>Some password protocols also use key agreement. In blockchain and cryptocurrency, related mathematics supports digital signatures.</p>`,
 )}
 </div><div><h3>What else matters?</h3>
 ${at(2, `<p><b>Identity.</b> How do you know who holds the other key? Certificates or verified identity keys can help. A CAPTCHA checks for automation. A one-time password can help secure a login.</p>`)}
 ${at(3, `<p><b>Efficiency.</b> <a href="https://csrc.nist.gov/pubs/sp/800/56/a/r3/final" target="_blank" rel="noopener">Elliptic curves</a> can give comparable security with smaller keys and often faster calculations.</p><p><b>Quantum computing.</b> A powerful enough quantum computer could break both approaches. <a href="https://www.nist.gov/cybersecurity/what-post-quantum-cryptography" target="_blank" rel="noopener">New standards</a> address that risk.</p>`)}</div></div>`;
}
function rsa() {
  const items = [
    'Modular inverses, Euclid’s algorithm and Bézout’s identity',
    raw`Fermat’s little theorem and corollary $x^{-1}=x^{p-2}\pmod{p}$`,
    'The cancellation theorem for solving congruences',
    'The Chinese remainder theorem',
    'Euler’s totient function',
    'Taking $n$th roots',
    'The RSA encryption mechanism',
  ];
  return raw`<p>RSA takes its name from Rivest, Shamir and Adleman. It also uses modular arithmetic. Anyone can use your public key to encrypt a message for you. Only the holder of the private key can decrypt it.</p>
 <p class="blue">What would you need to study beyond Further Pure 2 to understand RSA?</p>
 <table><thead><tr><th>Recommended topic</th><th>Covered in FP2?</th></tr></thead><tbody>${items.map((x, i) => `<tr><td>${x}</td>${i < 2 ? '<td>Yes</td>' : i === 2 ? '<td rowspan="5">Some elements are covered. Allow time for additional private study.</td>' : ''}</tr>`).join('')}</tbody></table>`;
}
const build = [
  intro,
  technology,
  squares,
  practice,
  problem,
  oneWay,
  ...Array.from({ length: 6 }, (_, i) => () => paint(i)),
  () => exchange(false),
  () => exchange(true),
  () => activity(false),
  () => activity(true),
  discussion,
  conclusions,
  rsa,
];
stage.innerHTML = build[page - 1]();
const blocks = Array.from(stage.querySelectorAll('[data-at]'));
total = Math.max(0, ...blocks.map((d) => +d.dataset.at), notes.length - 1);
function renderMath(root) {
  const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT),
    nodes = [];
  while (walk.nextNode()) if (walk.currentNode.data.includes('$')) nodes.push(walk.currentNode);
  for (const node of nodes) {
    const parts = node.data.split('$');
    node.replaceWith(
      ...parts.map((x, i) => {
        if (!(i % 2)) return document.createTextNode(x);
        const span = document.createElement('span');
        katex.render(x, span, { throwOnError: true, trust: false });
        return span;
      }),
    );
  }
}
renderMath(stage);
const covers = [...stage.querySelectorAll('[data-cover]')];
const open = (i) => (covers.length ? uncovered.has(i) : current >= i);
function motion() {
  if (matchMedia('(prefers-reduced-motion:reduce)').matches) return;
  const centre = (e) => {
    const b = e.getBoundingClientRect();
    return [b.left + b.width / 2, b.top + b.height / 2];
  };
  function fly(element, from, to, dip, duration, delay = 0) {
    document.body.appendChild(element);
    element.style.left = from[0] - element.offsetWidth / 2 + 'px';
    element.style.top = from[1] - element.offsetHeight / 2 + 'px';
    const x = to[0] - from[0],
      y = to[1] - from[1];
    const a = element.animate(
      [
        { transform: 'scale(.5)', opacity: 0 },
        { opacity: 1, offset: 0.13 },
        { transform: 'translate(' + x / 2 + 'px,' + (y / 2 + dip) + 'px)', opacity: 1, offset: 0.5 },
        { opacity: 1, offset: 0.87 },
        { transform: 'translate(' + x + 'px,' + y + 'px) scale(.45)', opacity: 0 },
      ],
      { duration, delay, fill: 'both', easing: 'ease-in-out' },
    );
    a.onfinish = () => element.remove();
  }
  if ([10, 12].includes(page) && current === 1) {
    for (const lane of document.querySelectorAll('.lane:has(.mix)')) {
      const dest = centre(lane.querySelector('.mix svg'));
      for (const glass of lane.querySelectorAll('.mixrow svg')) {
        const src = centre(glass);
        for (let i = 0; i < 4; i++) {
          const drop = document.createElement('span');
          drop.className = 'flying paintdrop';
          drop.style.background = glass.querySelector('.liquid').getAttribute('fill');
          fly(drop, src, dest, -23, 585, i * 72);
        }
      }
    }
  }
  const pass = stage.querySelector('.transfer[data-at="' + current + '"]');
  if (pass) {
    const rev = pass.classList.contains('reverse');
    const [left, , right] = document.querySelectorAll('.lane');
    const item = pass.querySelector('.packet').cloneNode(true);
    item.className = 'flying';
    if (page === 11) {
      item.style.background = rev ? colours.Blue : colours.Peach;
      item.textContent = '';
      item.style.borderColor = 'white';
    }
    const y = centre(pass)[1],
      a = centre(left)[0],
      b = centre(right)[0];
    fly(item, [rev ? b : a, y], [rev ? a : b, y], rev ? 25 : -25, 1040);
  }
}
function refresh() {
  document.querySelectorAll('.flying').forEach((e) => e.remove());
  for (const d of blocks) {
    const visible = open(+d.dataset.at),
      was = d.classList.contains('pending');
    d.classList.toggle('pending', !visible);
    d.setAttribute('aria-hidden', String(!visible));
    if (!visible) d.classList.remove('arrive');
    else if (was) d.classList.add('arrive');
  }
  covers.forEach((c) => (c.hidden = open(+c.dataset.cover)));
  if (notes.length) {
    const note = stage.querySelector('.note');
    note.innerHTML = notes[current];
    renderMath(note);
  }
  if (page === 3)
    stage
      .querySelectorAll('.power')
      .forEach((e, i) => e.classList.toggle('selectedPower', current >= 5 && i !== 1));
  if (total) {
    steps.innerHTML = `<button aria-label="Previous step" ${current ? '' : 'disabled'}>‹</button><span aria-live="polite">${current} / ${total}</span><button>${current < total ? 'Next ›' : page < 19 ? 'Next slide ›' : 'Done'}</button>`;
    steps.firstChild.onclick = () => {
      if (current) {
        if (covers.length) uncovered.delete([...uncovered].pop());
        current--;
        refresh();
      }
    };
    steps.lastChild.onclick = () => {
      if (!advance() && window.parent !== window) parent.document.getElementById('next').click();
    };
  }
  if (current > last) motion();
  last = current;
  document.dispatchEvent(new Event('teaching-step'));
}
function advance() {
  if (current >= total) return false;
  if (covers.length) uncovered.add(+covers.find((d) => !d.hidden).dataset.cover);
  current++;
  refresh();
  return true;
}
for (const c of covers)
  c.onclick = () => {
    uncovered.add(+c.dataset.cover);
    current = uncovered.size;
    refresh();
  };
document.addEventListener('click', (e) => {
  if (e.target.closest('button')) document.activeElement?.blur();
});
window.luisaActivity = { progress: () => ({ current, total }), advance };
refresh();
