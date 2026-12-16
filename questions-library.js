'use strict';
// Index references, never copies of the questions. The source skill supplies
// the paper/history ID even when Edexcel places a question in another book.
window.buildQuestionLibrary = function (library, textbook, practice) {
  const skills = new Map(), entries = new Map(), books = textbook.books;
  const aliases = Object.entries(practice.migrations || {});
  // These two source exercises ask for the same two integrals. Keep each
  // source route and its own working, sharing one history and mixed-pool ID.
  const duplicates = new Map([['2.30:4', '2.20:13']]);
  for (const course of library.courses) for (const book of course.books) {
    for (const topic of book.topics) for (const skill of topic.skills) {
      skills.set(skill.id, {course, book, topic, skill, rows: []});
    }
  }
  for (const book of books) {
    book.rows = [];
    book.skills = [...skills.values()].filter(s => s.book.id === book.id);
    for (const chapter of book.chapters) {
      chapter.rows = [];
      chapter.sets = new Map();
      for (const section of chapter.subtopics) section.rows = [];
    }
  }
  function index(row) {
    entries.set(row.entry, row);
    const indexedBooks = new Set();
    for (const target of row.targets) {
      const book = books.find(b => b.id === target.book);
      const chapter = book.chapters.find(c => c.id === target.chapter);
      if (!indexedBooks.has(book)) book.rows.push(row);
      indexedBooks.add(book);
      chapter.rows.push(row);
      // A skill match alone is never evidence for a numbered section.
      for (const section of chapter.subtopics) {
        if (target.subtopics.includes(section.id)) section.rows.push(row);
      }
      if (row.practice && !target.subtopics.length) {
        const {subchapterId: id, subchapterLabel: title} = row.practice;
        if (!chapter.sets.has(id)) chapter.sets.set(id, {id, title, rows: []});
        chapter.sets.get(id).rows.push(row);
      }
    }
  }
  const mapped = new Map(textbook.questions.map(q => [q.skill + ':' + q.question, q]));
  function skillRow(skill, number, reference = false) {
    const key = skill + ':' + number, item = mapped.get(key);
    const meta = textbook.skills[skill];
    const id = item?.eligibility === 'integral' ? item.id :
      [meta.course, meta.book, meta.topic, skill, 'q' + number].join('/');
    const original = entries.get(duplicates.get(key));
    if (original) aliases.push([id, original.id]);
    const row = {id: original?.id || id, entry: item?.id || key, skill, number, reference,
      label: item?.label || (reference ? 'Reference tables' : 'Question ' + number),
      skillIds: [skill], targets: item?.targets || []};
    skills.get(skill)?.rows.push(row);
    index(row);
  }
  for (const {skill} of skills.values()) {
    for (const q of skill.questions) skillRow(skill.id, q.number, !!q.reference);
  }
  for (const q of textbook.questions) if (!skills.has(q.skill)) skillRow(q.skill, q.question);
  for (const q of practice.questions) {
    const subtopics = /^\d+\.\d+$/.test(q.subchapterId) ? [q.subchapterId] : [];
    index({id: q.id, entry: q.id, practice: q, skillIds: q.skillIds,
      label: /^\d/.test(q.questionLabel) ? 'Question ' + q.questionLabel : q.questionLabel,
      targets: [{book: q.bookId, chapter: String(q.chapterNumber), subtopics}]});
  }

  const themes = {
    'maths-pure-year-1': {algebra: [1,2,3,7], graphs: [4,5,6], trigonometry: [9,10], calculus: [12,13]},
    'maths-pure-year-2': {algebra: [1,2,3,4], trigonometry: [5,6,7], calculus: [9,11]},
    'maths-mechanics-year-1': {kinematics: [9,11]},
    'maths-mechanics-year-2': {forces: [4,5,7], kinematics: [6,8]},
    'maths-statistics-year-1': {data: [1,2,3,4], probability: [5,6,7]},
    'maths-statistics-year-2': {'hypothesis testing': [1,3]},
    'pure-core-1': {'complex numbers': [1,2], matrices: [6,7]},
    'pure-core-2': {calculus: [3,4,7,8], 'differential equations': [7,8]},
    'further-mechanics-1': {collisions: [1,4,5], energy: [2,3]},
    'further-statistics-1': {distributions: [1,2,3], 'hypothesis testing': [4,6,8]}
  };
  // Round robin by chapter or source group. Multi-chapter targets occur once.
  function interleave(groups) {
    const seen = new Set(), rows = [];
    for (let i = 0; groups.some(g => i < g.length); i++) for (const group of groups) {
      const row = group[i];
      if (row && !seen.has(row.id)) { seen.add(row.id); rows.push(row); }
    }
    return rows;
  }
  for (const book of books) {
    for (const chapter of book.chapters) {
      const groups = new Map();
      for (const row of chapter.rows) {
        const key = row.skill || row.practice.subchapterId;
        if (!groups.has(key)) groups.set(key, []);
        groups.get(key).push(row);
      }
      chapter.mixed = interleave([...groups.values()]);
    }
    book.mixes = new Map();
    for (const [name, numbers] of Object.entries(themes[book.id] || {})) {
      const chapters = book.chapters.filter(c => numbers.includes(Number(c.id)));
      book.mixes.set(name, {title: 'Mixed ' + name, chapters, rows: interleave(chapters.map(c => c.mixed))});
    }
    book.mixes.set('book', {title: 'Mixed book exercises', chapters: book.chapters,
      rows: interleave(book.chapters.map(c => c.mixed))});
  }

  const skillTitle = id => textbook.skills[id]?.title || practice.skills.find(s => s.id === id)?.title;
  function select(input = {}) {
    const skillId = input.skill || input.fromSkill;
    const number = Number(input.question || input.fromQuestion) || 1;
    const legacy = skills.get(skillId);
    const wanted = entries.get(input.entry) || legacy?.rows[number - 1] || mapped.get(skillId + ':' + number);
    const target = wanted?.targets.find(t => t.book === input.book) || wanted?.targets[0];
    const bookId = legacy?.book.id || (input.chapter ? input.book : target?.book || input.book);
    const book = books.find(b => b.id === bookId) || books.find(b => b.course === input.course) || books[0];
    const chapter = book.chapters.find(c => c.id === (input.chapter || target?.chapter)) || book.chapters[0];
    const base = {course: book.course, book: book.id};
    const state = {...base, chapter: chapter.id};
    let rows, title, groupChoices = [];
    if (legacy && !input.chapter && (!input.fromSkill || !target)) {
      return {book, chapter, legacy, rows: legacy.rows, title: legacy.skill.code + ' ' + legacy.skill.title,
        state: {...base, topic: legacy.topic.id, skill: skillId}, wanted: legacy.rows[number - 1]};
    }
    const mix = book.mixes.get(input.mix);
    const section = chapter.subtopics.find(s => s.id === input.subtopic);
    const set = chapter.sets.get(input.set);
    if (mix) {
      rows = mix.rows; title = mix.title; state.mix = input.mix;
    } else if (set) {
      rows = set.rows; title = set.title; state.set = set.id;
    } else if (section) {
      rows = section.rows; title = section.id + ' ' + section.title; state.subtopic = section.id;
    } else {
      rows = chapter.mixed; title = 'Mixed exercises';
    }
    if (!mix && !set) {
      const groupRows = section ? rows : chapter.rows;
      groupChoices = [...new Set(groupRows.flatMap(r => r.skillIds))].filter(id => textbook.skills[id]);
      if (groupChoices.includes(input.group)) {
        state.group = input.group;
        rows = groupRows.filter(r => r.skillIds.includes(input.group));
        if (!section) title = skillTitle(input.group);
      }
    }
    const row = entries.get(wanted?.entry || wanted?.id);
    if (row && !rows.includes(row) && !state.group) {
      rows = rows.map(r => r.id === row.id ? row : r);
    }
    return {book, chapter, rows, title, state, groupChoices, wanted: row};
  }
  return {books, skills, entries, aliases, skillTitle, select};
};
