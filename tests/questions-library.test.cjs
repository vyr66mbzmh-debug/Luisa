const {test} = require('node:test');
const assert = require('node:assert/strict');
global.window = {};
require('../data.js');
require('../questions-library.js');
const textbook = require('../textbook-catalogue.json');
const practice = require('../practice-catalogue.json');
const catalogue = window.buildQuestionLibrary(window.FMQ_LIBRARY, textbook, practice);

test('legacy skill and textbook routes resolve to their original question', () => {
  for (const {skill, rows} of catalogue.skills.values()) {
    for (const row of rows) {
      const route = catalogue.select({skill: skill.id, question: row.number});
      assert.equal(route.wanted, row);
      assert.ok(route.rows.includes(row));
    }
  }
  for (const q of textbook.questions) {
    for (const {book, chapter} of q.targets) {
      const route = catalogue.select({book, chapter, entry: q.id});
      assert.equal(route.wanted.entry, q.id);
      assert.ok(route.rows.includes(route.wanted));
    }
  }
});

test('all Practice Booklet entries retain their source IDs in numbered sections and review sets', () => {
  for (const q of practice.questions) {
    const {bookId: book, chapterNumber, subchapterId, id} = q;
    const field = q.bank === 'practice' ? 'subtopic' : 'set';
    const route = catalogue.select({book, chapter: String(chapterNumber), [field]: subchapterId, entry: id});
    assert.equal(route.state[field], subchapterId);
    assert.equal(route.wanted.id, id);
    assert.ok(route.rows.includes(route.wanted));
  }
});

test('every chapter has mixed practice, every mixed pool is unique and sections require evidence', () => {
  function unique(rows) {
    assert.ok(rows.length);
    assert.equal(new Set(rows.map(r => r.id)).size, rows.length);
  }
  for (const book of catalogue.books) {
    for (const mix of book.mixes.values()) unique(mix.rows);
    for (const chapter of book.chapters) {
      unique(chapter.mixed);
      for (const section of chapter.subtopics) for (const row of section.rows) {
        assert.ok(row.targets.some(t => t.book === book.id && t.chapter === chapter.id && t.subtopics.includes(section.id)));
      }
    }
  }
  const a = catalogue.select({skill:'2.20', question:13}).wanted;
  const b = catalogue.select({skill:'2.30', question:4}).wanted;
  assert.equal(a.id, b.id);
  assert.notEqual(a.entry, b.entry);
  for (const book of ['maths-pure-year-1', 'maths-pure-year-2']) {
    for (const mix of ['trigonometry','calculus','book']) {
      const result = catalogue.select({book, mix});
      assert.equal(result.state.mix, mix);
      assert.ok(new Set(result.rows.flatMap(r => r.targets.map(t => t.chapter))).size > 1);
    }
  }
});

test('P133-01 every non-reference exercise has a single rating across its routes', () => {
  require('../difficulty-data.js');
  require('../difficulty.js');
  const {levels, rating} = window.LuisaDifficulty;
  const seen = new Map();
  function check(row) {
    if (row.reference) return;
    const value = row.practice?.difficulty || rating(row.id, row.skill, row.number);
    assert.ok(levels.includes(value), row.id);
    if (seen.has(row.id)) assert.equal(seen.get(row.id), value, row.id);
    seen.set(row.id, value);
  }
  for (const row of catalogue.entries.values()) check(row);
  for (const book of catalogue.books) {
    for (const mix of book.mixes.values()) mix.rows.forEach(check);
    for (const chapter of book.chapters) chapter.mixed.forEach(check);
  }
  assert.equal(seen.size, 9659);
  assert.equal(rating('', '2.30', 4), rating('', '2.20', 13));
  assert.throws(() => rating('absent', 'missing', 55), /Missing difficulty/);
});
