'use strict';
const $=id=>document.getElementById(id),library=window.FMQ_LIBRARY;
const mathMacros={"\\p":"\\mathrm P(#1)",'\\cosec':'\\operatorname{cosec}','\\cosech':'\\operatorname{cosech}','\\sech':'\\operatorname{sech}','\\coth':'\\operatorname{coth}','\\arcosech':'\\operatorname{arcosech}','\\arcsech':'\\operatorname{arcsech}','\\arsech':'\\operatorname{arsech}','\\arcoth':'\\operatorname{arcoth}','\\arsinh':'\\operatorname{arsinh}','\\arcosh':'\\operatorname{arcosh}','\\artanh':'\\operatorname{artanh}','\\Real':'\\operatorname{Re}','\\Imag':'\\operatorname{Im}','\\ssum':'\\sum_{r=1}^{#1}#2','\\arraystretch':'1'};
function renderMath(root){for(const node of root.querySelectorAll('[data-math]'))katex.render(node.dataset.math,node,{displayMode:node.dataset.display==='true',throwOnError:true,strict:'error',macros:{...mathMacros}});}
function openPrintout(path,title='Question booklet'){if(!path)return;path=library.printDownloads?.[path]||path;if(window.LUISA_NAVIGATION?.openDocument(path,title))return;const link=document.createElement('a');link.href=path;link.target='_blank';link.rel='noopener';link.click();}
const log = window.LuisaHistory, resume = window.LUISA_RESUME;
const cache = new Map(), played = new Set();
let catalogue, current, selected, source, stage = 0, steps = [], view = 'split', revision = 0;
const hashOf = state => new URLSearchParams(state).toString();
const parse = hash => Object.fromEntries(new URLSearchParams(hash.replace(/^#/, '')));
const node = (tag, text, name) => {
  const el = document.createElement(tag);
  if (text) el.textContent = text;
  if (name) el.className = name;
  return el;
};
async function json(path) {
  const response = await fetch(new URL(path, document.baseURI));
  if (!response.ok) throw Error('Could not load ' + path);
  return response.json();
}
async function content(row) {
  const path = row.practice?.dataPath || 'content/' + row.skill.split('/').map(encodeURIComponent).join('/') + '.json';
  let data = cache.get(path) || window.FMQ_CONTENT?.[row.skill];
  if (!data) data = await json(path);
  cache.set(path, data);
  const q = row.practice ? data.questions.find(q => q.id === row.id) : data[row.number - 1];
  if (!q?.question || (!q.reference && !q.steps?.length)) throw Error('Missing question ' + row.id);
  return q;
}

function routeFor(book, chapter = book.chapters[0]) {
  const section = chapter.subtopics.find(s => s.rows.length);
  return {book: book.id, chapter: chapter.id, subtopic: section?.id};
}
function browse(on) {
  $('browse-library').setAttribute('aria-expanded', String(on));
  $('browse-library').textContent = on ? '← Back to question' : 'Choose book or skill';
}
function choose(input) {
  $('question-search').value = '';
  search();
  browse(false);
  navigate(input, {push: true});
}
function menuButton(parent, title, input, {code, note, active} = {}) {
  const button = node('button', '', 'skill-button');
  if (code) button.append(node('span', code, 'skill-code'));
  const label = node('span', title);
  if (note) label.append(node('small', note));
  button.append(label);
  if (active) button.setAttribute('aria-current', 'page');
  button.onclick = () => choose(input);
  parent.append(button);
  return button;
}
function populate(id, items, selected) {
  $(id).replaceChildren(...items.map(x => new Option(x.title, x.id)));
  $(id).value = selected;
}
function search() {
  const results = $('matches'), term = $('question-search').value.trim().toLowerCase();
  $('browse').hidden = !!term;
  results.hidden = !term;
  results.replaceChildren();
  if (!term || !catalogue) return;
  const matches = [];
  function add(title, code, input, note) {
    const full = [code, title, note].join(' ').toLowerCase();
    if (term.split(/\s+/).every(word => full.includes(word))) {
      const score = code?.toLowerCase() === term ? 0 : title.toLowerCase().includes(term) ? 1 : 2;
      matches.push({title, code, input, note, score});
    }
  }
  for (const book of catalogue.books) {
    for (const chapter of book.chapters) {
      const base = {book: book.id, chapter: chapter.id};
      add(chapter.title, chapter.id, base, book.title + ' · Mixed exercises');
      for (const s of chapter.subtopics) add(s.title, s.id, {...base, subtopic: s.id}, book.title + ' · ' + chapter.title);
      for (const set of chapter.sets.values()) add(set.title, '', {...base, set: set.id}, book.title + ' · ' + chapter.title);
    }
    for (const [mix, group] of book.mixes) add(group.title, '', {book: book.id, chapter: group.chapters[0].id, mix}, book.title);
    for (const {skill} of book.skills) add(skill.title, skill.code, {skill: skill.id}, book.title + ' · Skill');
  }
  results.append(node('div', matches.length ? matches.length + ' matches' : 'No matches', 'skill-heading'));
  for (const match of matches.sort((a,b) => a.score - b.score)) menuButton(results, match.title, match.input, match);
}
function skillMenu(topicId) {
  const {book, legacy} = current;
  const course = library.courses.find(c => c.id === book.course);
  const filter = $('edexcel-only');
  filter.closest('label').hidden = course.supportsEdexcelFilter === false;
  const topics = course.books.find(b => b.id === book.id).topics;
  const eligible = skill => !filter.checked || course.supportsEdexcelFilter === false || skill.edexcel;
  const options = topics.filter(t => t.skills.some(eligible));
  const topic = options.find(t => t.id === topicId) || options[0];
  populate('course', library.courses, book.course);
  populate('topic', options, topic?.id);
  $('skills').replaceChildren();
  for (const s of topic?.skills.filter(eligible) || []) {
    const button = menuButton($('skills'), s.title, {skill: s.id}, {
      code: s.code, active: legacy?.skill.id === s.id, note: s.reference ? 'Reference tables' : s.questionCount + ' questions'
    });
    button.dataset.skill = s.id;
  }
}
function menu() {
  const {book, chapter, state, groupChoices, legacy} = current;
  populate('book', catalogue.books, book.id);
  populate('chapter', book.chapters.map(c => ({id: c.id, title: c.id + '. ' + c.title})), chapter.id);
  const sections = $('sections'), mixed = $('mixed'), filters = $('skill-options');
  sections.replaceChildren(); mixed.replaceChildren(); filters.replaceChildren();
  const base = {book: book.id, chapter: chapter.id};
  if (chapter.subtopics.length) sections.append(node('div', 'Edexcel sections', 'skill-heading'));
  for (const s of chapter.subtopics) {
    menuButton(sections, s.title, {...base, subtopic: s.id}, {code: s.id, active: state.subtopic === s.id});
  }
  menuButton(mixed, 'Mixed exercises', base, {active: !legacy && !state.subtopic && !state.set && !state.mix && !state.group});
  for (const [name, mix] of book.mixes) if (mix.chapters.includes(chapter)) {
    const numbers = name === 'book' ? '' : ' · ' + mix.chapters.map(c => c.id).join(', ');
    menuButton(mixed, mix.title + numbers, {...base, mix: name}, {active: state.mix === name});
  }
  if (chapter.sets.size) mixed.append(node('div', 'Practice Booklet', 'skill-heading'));
  for (const set of chapter.sets.values()) menuButton(mixed, set.title, {...base, set: set.id}, {active: state.set === set.id});
  const ids = [...new Set(chapter.rows.map(r => r.skill).filter(Boolean))];
  if (ids.length) {
    const details = node('details');
    details.open = !!state.group && !state.subtopic || !chapter.subtopics.length;
    details.append(node('summary', 'Chapter skills'));
    for (const group of ids) menuButton(details, catalogue.skillTitle(group), {...base, group}, {active: !state.subtopic && state.group === group});
    mixed.append(details);
  }
  if (state.subtopic && groupChoices.length > 1) {
    for (const group of ['', ...groupChoices]) {
      const b = node('button', group ? catalogue.skillTitle(group) : 'All skills');
      b.setAttribute('aria-pressed', String(group === (state.group || '')));
      b.onclick = () => choose({...state, group});
      filters.append(b);
    }
  }
  const skill = state.group || (state.subtopic && groupChoices.length === 1 && groupChoices[0]);
  if (skill && catalogue.skills.has(skill)) {
    const link = node('button', 'Practise skill · ' + catalogue.skillTitle(skill));
    link.onclick = () => choose({skill});
    filters.append(link);
  }
  $('all-skills').open = !!legacy;
  if (legacy && !legacy.skill.edexcel) $('edexcel-only').checked = false;
  skillMenu(legacy?.topic.id);
  $('library-status').textContent = current.rows.length + (current.rows.length === 1 ? ' entry' : ' entries') + ' in this selection';
}

function printPath(kind) {
  if (!source || source.skill.id.startsWith('im/')) return null;
  const {skill, course, topic, book} = source;
  if (kind === 'solutions') return skill.solutionsResource;
  if (course.id === 'maths-a-level') return kind === 'topic' ? topic.printoutPath : skill.printoutPath;
  if (kind === 'topic') return topic.edexcelPrintoutPath;
  return 'printouts/' + book.id + '/' + topic.id + '/skills/' + skill.id + (skill.code === '1.28' ? '_v03.pdf' : '_v02.pdf');
}
function resources() {
  source = catalogue.skills.get(selected?.skill) || current.legacy;
  const {book, chapter, legacy, state} = current;
  $('lesson-resources').hidden = true;
  $('chapter-resources').replaceChildren();
  if (legacy) window.FMQ_LESSONS?.update(legacy);
  else {
    const mapped = selected?.targets.find(t => t.book === book.id && t.chapter === chapter.id)
      || selected?.targets.find(t => t.book === book.id);
    const number = mapped?.chapter || chapter.id;
    const key = book.id.replace(/^pure-core-/, 'further-core-pure-').replace(/^maths-(statistics|mechanics)-/, 'maths-applied-');
    const lesson = window.LUISA_TEACHING?.[key]?.chapters.find(c => String(c.number) === number);
    const titles = {slides: 'Teaching slides', pdf: 'Book chapter', booklet: 'Student handout', solutions: 'Solutions', practice: 'Practice Chapter'};
    for (const [type, title] of Object.entries(titles)) {
      const url = lesson?.[type] || book.chapters.find(c => c.id === number)?.resources.find(r => r.type === type && r.access === 'available')?.url;
      if (!url) continue;
      const a = node('a', title);
      a.href = url;
      a.title = 'Chapter ' + number + ' · ' + title;
      $('chapter-resources').append(a);
    }
    if (state.mix) $('breadcrumbs').textContent = book.title + ' › Chapter ' + number;
  }
  $('print-topic').closest('.context-actions').hidden = !source || source.skill.id.startsWith('im/');
  for (const [id, kind] of [['print-topic','topic'], ['print-skill','skill'], ['skill-solutions','solutions']]) {
    $(id).disabled = !printPath(kind);
    $(id).title = source ? (kind === 'topic' ? source.topic.title : source.skill.title) : '';
  }
}
function reference(row, q) {
  const parent = $('reference');
  const p = row.practice;
  if (p) {
    const text = ['Practice Booklet', 'Chapter ' + p.chapterNumber, p.subchapterLabel || p.subchapterTitle, row.label];
    if (q.source?.printedBookPage) text.push('Book page ' + String(q.source.printedBookPage).replaceAll('--', '–'));
    parent.append(node('span', text.join(' · ')));
  } else {
    const label = catalogue.skillTitle(row.skill) + ' · ' + row.label;
    if (source && !current.legacy) {
      const a = node('a', label);
      a.href = '#' + hashOf({course: source.course.id, book: source.book.id, topic: source.topic.id, skill: row.skill, question: row.number});
      parent.append(a);
    } else parent.append(node('span', label));
  }
  for (const t of row.targets) {
    if (!current.legacy && row.targets.length < 2) continue;
    const book = catalogue.books.find(b => b.id === t.book);
    const parts = t.parts?.length ? ' · ' + t.parts.join(', ') : '';
    const a = node('a', book.title + ' · Chapter ' + t.chapter + parts);
    a.href = '#' + hashOf({course: book.course, book: book.id, chapter: t.chapter, entry: row.entry});
    parent.append(a);
  }
}
function optionLabel(row) {
  if (current.legacy) return row.label;
  const p = row.practice;
  return (p ? 'Booklet ' + (p.bank === 'practice' ? p.subchapterId : p.subchapterLabel) :
    catalogue.skillTitle(row.skill)) + ' · ' + row.label;
}
const eligible = row => !$('exclude-previous').checked || row.reference || !log.used(row.id);
function choices() {
  const picker = $('choose');
  const rows = current.rows.filter(r => r === selected || eligible(r));
  const options = rows.map(row => {
    const label = optionLabel(row) + (log.used(row.id) ? ' · Used' : '');
    const count=log.independent(row.id);
    return new Option(label+(row.reference||count===null?'':' · '+count+' viewed'), current.legacy ? row.number : row.entry);
  });
  picker.replaceChildren(...options);
  picker.selectedIndex = rows.indexOf(selected);
  picker.disabled = rows.length < 2;
  for (const id of ['skip','random','previous']) $(id).disabled = rows.length < 2;
  const index = rows.indexOf(selected);
  $('qtitle').textContent = $('focus-question-number').textContent = selected ?
    (selected.reference ? 'Reference tables' : 'Question ' + (index + 1) + ' of ' + rows.length) :
    (current.rows.length ? 'No new questions' : 'Chapter practice available');
  if (selected && !selected.reference) {
    const {rating, chillies} = window.LuisaDifficulty;
    const level = selected.practice?.difficulty || rating(selected.id, selected.skill, selected.number);
    for (const target of ['qtitle', 'focus-question-number']) $(target).append(chillies(level));
  }
  log.markPicker(selected && !selected.reference ? selected.id : null, choices);
}
function savePosition({push, remember}) {
  const state = {...current.state};
  if (selected) {
    if (current.legacy) state.question = selected.number;
    else state.entry = selected.entry;
  }
  const hash = hashOf(state);
  if (location.hash !== '#' + hash) {
    try { window.history[push ? 'pushState' : 'replaceState'](null, '', '#' + hash); } catch {}
  }
  if (remember && !resume?.leaving && selected) {
    log.rememberPosition(hash);
    if (!log.currentClass()) resume?.save('skill', state);
  }
}
function navigate(input, {push = false, remember = true} = {}) {
  // Early bookmarks sometimes stopped at the topic, before the skill.
  if (input.topic && !input.skill && !input.chapter) {
    const first = catalogue.books.find(b => b.id === input.book)?.skills.find(s => s.topic.id === input.topic);
    if (first) input = {...input, skill: first.skill.id};
  }
  const next = catalogue.select(input);
  if (!current || hashOf(current.state) !== hashOf(next.state)) {
    played.clear();
    current = next;
    const {book, chapter, legacy} = current;
    $('breadcrumbs').textContent = book.title + ' › ' + (legacy ? legacy.topic.title : chapter.id + '. ' + chapter.title);
    $('skilltitle').textContent = current.title;
    menu();
  } else current = next;
  const row = current.rows.find(r => r === next.wanted && eligible(r)) || current.rows.find(eligible);
  display(row, {push, remember});
}
async function display(row, settings = {remember: true}) {
  const token = ++revision;
  selected = row;
  steps = []; stage = 0;
  $('question').textContent = 'Loading question…';
  $('reference').replaceChildren(); $('solution').replaceChildren();
  $('hints').hidden = true; $('hints').open = false;
  $('hint-content').replaceChildren();
  renderSolution();
  resources();
  choices();
  if (!row) {
    $('question').removeAttribute('aria-busy');
    $('question').textContent = current.rows.length ?
      'Clear “Only show new questions” to practise these questions again.' :
      'These questions are mapped to the chapter as a whole. Choose Mixed exercises or a chapter skill.';
    if (!current.rows.length) menuButton($('reference'), 'Mixed exercises', {book: current.book.id, chapter: current.chapter.id});
    savePosition(settings);
    return;
  }
  $('question').setAttribute('aria-busy','true');
  try {
    const q = await content(row);
    if (token !== revision) return;
    $('question').innerHTML = (q.contextHtml || '') + q.question;
    $('question').parentElement.scrollTop = 0;
    reference(row, q);
    if (q.hints?.length) {
      $('hint-content').innerHTML = q.hints.join('<br>');
      $('hints').hidden = false;
    }
    for (const [i, html] of (q.steps || []).entries()) {
      const step = node('div', '', 'solution-step');
      step.dataset.step = i;
      step.innerHTML = html;
      $('solution').append(step);
    }
    for (const id of ['question','solution','hint-content']) renderMath($(id));
    steps = q.steps || [];
    $('solutionclip').parentElement.scrollTop = 0;
    renderSolution();
    savePosition(settings);
  } catch (error) {
    if (token !== revision) return;
    console.error(error);
    $('question').textContent = 'This question could not be loaded. Check your connection or offline downloads and try again.';
    const retry = node('button', 'Retry');
    retry.onclick = () => display(row, settings);
    $('question').append(retry);
  } finally {
    if (token === revision) $('question').removeAttribute('aria-busy');
  }
}
function renderSolution() {
  $('solutionempty').textContent = selected?.reference ? 'Reference tables do not have worked solutions.' :
    selected ? 'Choose Reveal next or Show full solution.' : 'Choose a question to see its solution.';
  $('solutionempty').hidden = stage > 0;
  $('solutionclip').hidden = $('stepbar').hidden = !stage;
  for (const [i, step] of [...$('solution').children].entries()) step.hidden = i >= stage;
  $('stepcount').textContent = stage === steps.length ? 'Complete solution' : 'Step ' + stage + ' of ' + steps.length;
  $('nextstep').disabled = $('full').disabled = stage >= steps.length;
  for (const id of ['hide','reset','backstep']) $(id).disabled = !stage;
}
async function reveal(count) {
  if (!steps.length || count === stage) return;
  const token = revision;
  stage = Math.max(0, Math.min(count, steps.length));
  renderSolution();
  if (!stage || stage !== steps.length || selected.reference) return;
  try {
    await log.complete(selected.id);
    // Completion can finish after Skip. Refresh the new pool without moving its selection.
    choices();
  } catch {
    if (token === revision) $('used-state').textContent = 'History could not be saved. Check your connection.';
  }
}

function move(direction) {
  const index = current.rows.indexOf(selected), size = current.rows.length;
  for (let i = 1; i <= size; i++) {
    const row = current.rows[(index + direction * i + size) % size];
    if (eligible(row)) return display(row);
  }
  display(null);
}
function random() {
  const others = current.rows.filter(row => row !== selected && eligible(row));
  if (!others.length) return;
  played.add(selected.id);
  let pool = others.filter(row => !played.has(row.id));
  if (!pool.length) { played.clear(); pool = others; }
  display(pool[Math.floor(Math.random() * pool.length)]);
}
function setView(next) {
  view = next;
  document.body.classList.toggle('focus-view', next !== 'split');
  document.body.classList.toggle('view-question', next === 'question');
  document.body.classList.toggle('view-solution', next === 'solution');
  for (const name of ['split','question','solution']) $('view-' + name).setAttribute('aria-pressed', String(name === next));
  if (next === 'solution' && !stage) reveal(steps.length);
  window.scrollTo({top: 0, behavior: 'auto'});
}
function initial(first) {
  if (first && location.hash.length > 1) return parse(location.hash);
  const saved = log.position();
  if (saved) return parse(saved);
  const previous = first && !log.currentClass() && (resume?.get('skill') || resume?.get('textbook'));
  if (previous && catalogue.books.some(book => book.id === previous.book)) return previous;
  return routeFor(catalogue.books.find(b => b.course === resume?.defaultCourse) || catalogue.books[0]);
}
async function start() {
  const [textbook, practice] = await Promise.all([json('textbook-catalogue.json'), json('practice-catalogue.json'), log.ready]);
  catalogue = window.buildQuestionLibrary(library, textbook, practice);
  log.registerAliases(catalogue.aliases);
  log.mountClasses($('question-classes'), () => {
    played.clear();
    $('exclude-previous').checked = false;
    navigate(initial(false), {remember: false});
  });
  document.addEventListener('luisa-activity',()=>{if(current?.rows)choices()});
  $('browse-library').onclick = () => browse($('browse-library').getAttribute('aria-expanded') !== 'true');
  $('question-search').oninput = search;
  $('question-search').onkeydown = e => { if (e.key === 'Enter') $('matches').querySelector('button')?.click(); };
  // Allow phone users to finish selecting the chapter and section before closing the menu.
  function changeList(input) {
    const opened = $('browse-library').getAttribute('aria-expanded') === 'true';
    choose(input);
    if (opened) browse(true);
  }
  $('book').onchange = e => changeList(routeFor(catalogue.books.find(b => b.id === e.target.value)));
  $('chapter').onchange = e => changeList(routeFor(current.book, current.book.chapters.find(c => c.id === e.target.value)));
  $('course').onchange = e => changeList(routeFor(catalogue.books.find(b => b.course === e.target.value)));
  $('topic').onchange = e => skillMenu(e.target.value);
  $('edexcel-only').onchange = () => skillMenu($('topic').value);
  $('print-topic').onclick = () => openPrintout(printPath('topic'));
  $('print-skill').onclick = () => openPrintout(printPath('skill'));
  $('skill-solutions').onclick = () => openPrintout(printPath('solutions'), 'Skill solutions');
  log.picker(null, () => display(selected && eligible(selected) ? selected : current.rows.find(eligible)));
  $('choose').onchange = e => {
    const row = current.legacy ? current.rows[Number(e.target.value) - 1] : catalogue.entries.get(e.target.value);
    display(row && eligible(row) ? row : current.rows.find(eligible));
  };
  $('previous').onclick = () => move(-1);
  $('skip').onclick = () => move(1);
  $('random').onclick = random;
  $('nextstep').onclick = () => {
    reveal(stage + 1);
    $('solution').children[stage - 1]?.scrollIntoView({block:'nearest', behavior:'smooth'});
  };
  $('full').onclick = () => reveal(steps.length);
  $('backstep').onclick = () => reveal(stage - 1);
  $('hide').onclick = $('reset').onclick = () => reveal(0);
  $('view-split').onclick = () => { setView('split'); if (document.fullscreenElement) document.exitFullscreen(); };
  document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement) setView('split'); });
  $('view-question').onclick = () => enterFocusedFullscreen('question');
  $('view-solution').onclick = () => enterFocusedFullscreen('solution');
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && view !== 'split') setView('split'); });
  window.addEventListener('hashchange', () => navigate(parse(location.hash)));
  navigate(initial(true), {remember: location.hash.length > 1});
}
start().catch(error => {
  $('library-status').textContent = $('skilltitle').textContent = 'The question library could not be loaded. Please reload.';
  console.error(error);
});
if('serviceWorker' in navigator&&location.protocol!=='file:')navigator.serviceWorker.register('sw.js').catch(()=>{});

async function enterFocusedFullscreen(next){
 setView(next);
 // iPhone browsers without Fullscreen API still show the focused question/solution.
 if(!document.fullscreenElement && document.documentElement.requestFullscreen){
  try{await document.documentElement.requestFullscreen();}catch(error){console.info('Fullscreen unavailable; focused view remains active.');}
 }
}
