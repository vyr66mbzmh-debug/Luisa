const test = require('node:test');
const assert = require('node:assert/strict');
const { prepare } = require('../lesson-controls.js');

function slide(shapes) {
  return { shapes, headerShapes: [], contentHeight: 200 };
}

function cover(id, x, y, h) {
  return { id, box: { x, y, w: 70, h }, cover: true, coverLabel: id };
}

test('paired controls and their answers move together without changing the input deck', () => {
  const source = slide([
    cover('left', 0, 15, 20), cover('right', 80, 20, 28),
    { id: 'working', box: { x: 4, y: 17, w: 62, h: 16 }, answerFor: 'left' },
  ]);
  const result = prepare(source, { height: 200 });
  assert.deepEqual(result.shapes.slice(0, 2).map(s => [s.box.y, s.box.h]), [[20, 28], [20, 28]]);
  assert.equal(result.shapes[2].box.y, 22);
  assert.equal(source.shapes[0].box.h, 20);
  assert.equal(source.shapes[2].box.y, 17);
});

test('a nearby question prevents a paired control from covering it', () => {
  const source = slide([
    cover('left', 0, 10, 20), cover('right', 80, 10, 42),
    { id: 'question', box: { x: 0, y: 33, w: 70, h: 20 } },
  ]);
  assert.equal(prepare(source, { height: 200 }).shapes[0].box.h, 20);
});

test('data-table borders preserve long division and unruled matrices', () => {
  const table = String.raw`\begin{array}{c|cc}x&1&2\\y&3&4\end{array}`;
  const division = String.raw`\begin{array}{r|ll}&x&1\\x&2&3\end{array}`;
  const matrix = String.raw`\begin{array}{cc}1&2\\3&4\end{array}`;
  const shapes = [table, division, matrix].map((tex, i) => ({
    id: String(i), box: { x: 0, y: 0, w: 70, h: 60 }, transcription: { tex },
  }));
  const result = prepare(slide(shapes), { height: 200 }).shapes.map(s => s.transcription.tex);
  assert.match(result[0], /\{\|c\|c\|c\|\}/);
  assert.equal(result[1], division);
  assert.equal(result[2], matrix);
});

test('a source question image presents one structured transcript including its figure description', () => {
  const renderer = require('../lesson-renderer.js');
  const markup = renderer.shape({
    id: 'question', kind: 'pic', box: { x: 0, y: 0, w: 300, h: 180 },
    asset: 'diagram.webp', alt: 'Question',
    accessibleTex: String.raw`Calculate \(\frac{2}{3}\) of the labelled length.`,
    diagramDescription: 'The marked length is 24 cm.',
  }, {});
  assert.match(markup, /class="lesson-question-transcript"/);
  assert.match(markup, /data-math="\\frac\{2\}\{3\}"/);
  assert.match(markup, /marked length is 24 cm/);
  assert.match(markup, /<img [^>]*alt=""/);
});

test('question marks require working for the same part; exam paper codes are not mark allocations', () => {
  const shape = (id, tex) => ({id, box:{x:0,y:0,w:180,h:80}, transcription:{tex}});
  const question = shape('prompt', String.raw`Edexcel M2 June 2005\par (a) Find the speed. (3)\par (b) Find the time. [2 marks]`);
  const answer = shape('work-0', String.raw`(a) Use equation (3) to find the speed. [M1] [A1] [A1]`);
  const bare = prepare(slide([question]), {height:200}).shapes[0].transcription.tex;
  assert.doesNotMatch(bare, /marks|\(3\)/);
  const bundled = prepare(slide([question, answer]), {height:200}).shapes;
  assert.doesNotMatch(bundled[0].transcription.tex, /marks/);
  answer.transcription.tex = String.raw`(a) Use equation (3) to find the speed. [M1]\par Substitute the measured time. [A1]\par Obtain the correct numerical speed. [A1]`;
  const checked = prepare(slide([question, answer]), {height:200}).shapes;
  assert.match(checked[0].transcription.tex, /speed\. \[3 marks\]/);
  assert.doesNotMatch(checked[0].transcription.tex, /2 marks/);
  assert.match(checked[1].transcription.tex, /equation \(3\)/);
});

test('separate mark labels, mixed maths runs and trailing punctuation follow the same rule', () => {
  const p = parts => ({fontSize:20,parts});
  const text = text => ({type:'text',text});
  const math = tex => ({type:'math',tex});
  const shape = {id:'question',box:{x:0,y:0,w:160,h:100},text:{paragraphs:[
    p([text('(a) Find '), math('p'), text('. '), text('(3)')]),
    p([text('(b) Exactly two programmes (2).')]),
    p([text('(5)')]), p([text('Use equation (3).')])
  ]}};
  const rows = prepare(slide([shape]),{height:200}).shapes[0].text.paragraphs;
  const line = i => rows[i].parts.map(r => r.text ?? r.tex).join('');
  assert.equal(line(0).trim(), '(a) Find p');
  assert.equal(line(1), '(b) Exactly two programmes.');
  assert.equal(line(2), '');
  assert.equal(line(3), 'Use equation (3).');
});

test('exam headings recognise paper references across lesson titles and retain textbook exercise banners', () => {
  const { examExample } = require('../lesson-controls.js');
  const cited = {title:'Finding the equation yourself', shapes:[{children:[{transcription:{tex:'Edexcel FP1 (Old), January 2011, Q5'}}]}]};
  assert.equal(examExample(cited), true);
  assert.equal(examExample({title:'Harder Exam Question', shapes:[]}), true);
  assert.equal(examExample({...cited, title:'Exercise 1D Pearson Core Pure 1, p. 7-8'}), false);
  assert.equal(examExample({title:'Iteration — Calculation and Exam Technique', shapes:[]}), false);
});

test('mathematical prose boundaries preserve decimal points and coordinate separators', () => {
  const question = String.raw`Plot \((1.5, 2)\). Given $x$, find \(y\) or draw the pair (\(x\), \(y\)).`;
  const shape = {id:'prompt',box:{x:0,y:0,w:160,h:100},transcription:{tex:question}};
  assert.equal(prepare(slide([shape]),{height:200}).shapes[0].transcription.tex,
    String.raw`Plot \((1.5, 2)\) Given $x$ find \(y\) or draw the pair (\(x\), \(y\)).`);
});

test('Projectiles introduces (b) at label level and keeps prose out of maths in both viewers', () => {
  const deck = require('../resources/teaching/v003/applied-year-2/chapter-06.json');
  const introductions = new Map([
    [14, ['Given the initial speed']],
    [24, ['A particle is projected', 'The particle passes through']],
    [25, ['A particle is projected', 'The particle passes through']],
    [27, ['A boy throws', 'By modelling']],
    [28, ['Given that']],
    [29, ['Given that']],
  ]);
  for (const player of ['v026', 'v003']) {
    const renderer = require('../resources/teaching/' + player + '/player/lesson-renderer.js');
    for (const source of deck.slides) {
      const n = source.sourceSlide;
      const prompt = prepare(source, deck).shapes.find(s => s.id === 'native-1');
      const html = renderer.imageContent(prompt.transcription.tex, {});
      const context = player + ' slide ' + n;
      assert.doesNotMatch(html, /data-math="[^"]*(?:Given that|A boy|The particle)|\\noindent/, context);
      if (introductions.has(n)) {
        const a = html.indexOf('class="luisa-part-label">(a)');
        const b = html.indexOf('class="luisa-part-label">(b)');
        assert.ok(a >= 0 && b > a, context);
        const between = html.slice(a, b);
        const paragraphs = between.split('class="luisa-part-preamble">').slice(1);
        assert.equal(paragraphs.length, introductions.get(n).length, context);
        introductions.get(n).forEach((lead, i) => assert.ok(paragraphs[i].trimStart().startsWith(lead), context));
        assert.doesNotMatch(between, /luisa-part-continuation/, context);
      }
      if (n === 20 || n === 29) {
        assert.equal(html.split('luisa-nested-roman').length - 1, 2, context);
        assert.match(html, /luisa-roman-label">\(i\).*luisa-roman-label">\(ii\)/, context);
      }
      if (n === 29) {
        assert.match(html, /Given that <span [^>]*data-math="AB=R\\,\\mathrm\{m\}"/, context);
        assert.match(html, /data-math="H\\,\\mathrm\{m\}"/, context);
      }
    }
  }
});
