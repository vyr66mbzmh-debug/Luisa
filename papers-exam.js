/* Teacher-only exam paper (PAP-065C). Owner and ADA staff editions only: the pupil
   build removes this file, its stylesheet and the builder controls that load it. */
(() => {
  'use strict';
  const print = window.LUISA_PAPERS_PRINT;
  if (!print?.internals || !window.LUISA_PAPERS_TIMING) return;
  const {element, whileOpen, asset, content, prepare, overflows, wideContent, splitBlock} = print.internals;
  const storageKey = 'luisa-papers-exam-v1';
  const defaultInstructions = [
    'Calculators may be used and a formulae booklet is provided. Where specified, answers relying solely on technology will not receive credit.',
    'Give exact answers where requested and approximate numerical answers to three significant figures unless otherwise stated.',
    'Clearly label all answers, including those on additional paper, with the question number and part.'
  ].join('\n\n');
  // PAP-067-1: paper time within ±2 minutes of the target (shared with papers-timing.js).
  const TOLERANCE = window.LUISA_PAPERS_TIMING?.tolerance ?? 2;
  // PAP-067-2: one print choice; questions only is the default.
  const CONTENTS = ['questions', 'scheme', 'both'];
  const gravityHtml = 'Unless otherwise indicated, wherever a value of <span data-math="g"></span> is required, take <span data-math="g = 9.8\\,\\mathrm{m\\,s^{-2}}"></span>';
  const extraMinutes = minutes => Math.round(minutes * 0.25);
  const plural = (count, word) => `${count} ${word}${count === 1 ? '' : 's'}`;
  // PAP-074-2: only questions with an official (or equivalent source) mark scheme may go in an exam paper.
  const carriesScheme = row => ['official', 'source', 'editorial'].includes(row.markScheme) ||
    (row.sourceKind === 'madas' && row.markScheme === 'worked');
  // Past papers, PMT and adapted MADAS papers store their marking material in steps.
  // For other sources the worked answer and the mark scheme are separate materials.
  function schemeSteps(row) {
    if (row.sourceKind === 'madas') {
      const steps = row.steps;
      if (!Array.isArray(steps) || !steps.some(step => /\[[MAB]\d+\]/.test(step)) ||
          !steps.some(step => step.includes('class="madas-total"'))) return undefined;
      return steps;
    }
    if (row.markSchemeSteps !== undefined) return row.markSchemeSteps;
    return ['past-exam', 'pmt'].includes(row.sourceKind) ? row.steps : undefined;
  }
  function hasMarkScheme(row) {
    const steps = schemeSteps(row);
    if (!carriesScheme(row) || !Array.isArray(steps) || !steps.length ||
        !steps.every(step => typeof step === 'string' && step.trim())) return false;
    if (row.sourceKind !== 'im') return true;
    const awards = steps.flatMap(step => [...step.matchAll(/\[([MAB])(\d+)\]/g)]);
    return row.kind === 'assessment' && awards.length > 0 &&
      awards.reduce((total, award) => total + Number(award[2]), 0) === row.marks;
  }
  // PAP-074-3 / PAP-075: a question page names no source. A context block keeps its content but loses its source label
  // (for example "Reference from 9.5 Q1"), whatever source the row comes from.
  const withoutSourceLabels = node => { node.querySelectorAll('.practice-context-label').forEach(label => label.remove()); return node; };
  // PAP-074-3: the scheme section names each question's exact source and bank ID; question pages never do.
  // PAP-077-5: a PMT question whose original exam was confirmed by sight names that exam in the scheme only.
  const schemeSource = row => `${print.sourceLabel(row)}${row.sourceKind === 'madas' ? ' · Adapted mark scheme · editorial mark allocations' : ''}${row.originalExam ? ` · Original: ${row.originalExam}` : ''} · ID ${row.id}`;
  const monthYear = (date = new Date()) => date.toLocaleDateString('en-GB', {timeZone:'Europe/London', month: 'long', year: 'numeric'});
  // PAP-067-8: today in the teacher's local date (Europe/London), template style "Sunday 22nd November".
  function todayLabel(date = new Date()) {
    const part = type => new Intl.DateTimeFormat('en-GB', {timeZone: 'Europe/London', [type]: type === 'day' ? 'numeric' : 'long'}).format(date);
    const day = Number(part('day'));
    const suffix = day % 10 === 1 && day !== 11 ? 'st' : day % 10 === 2 && day !== 12 ? 'nd' : day % 10 === 3 && day !== 13 ? 'rd' : 'th';
    return `${part('weekday')} ${day}${suffix} ${part('month')}`;
  }
  // Printed date: ordinal suffixes after a day number are superscripted, as in the template.
  function appendDate(doc, parent, text) {
    let last = 0;
    for (const match of text.matchAll(/\b(\d{1,2})(st|nd|rd|th)\b/gi)) {
      parent.append(text.slice(last, match.index) + match[1], element(doc, 'sup', 'exam-ordinal', match[2]));
      last = match.index + match[0].length;
    }
    parent.append(text.slice(last));
  }

  function courseGroup(row) {
    if (row.sourceKind === 'past-exam' && row.paperCode) {
      const part = row.paperCode.split('/').at(-1);
      if (row.paperCode.includes('FM0')) return 'Core';
      if (row.paperCode.startsWith('8MA0/02')) return row.bookTitle?.includes('Mechanics') ? 'Mechanics' : 'Statistics';
      return {'21': 'Statistics', '22': 'Mechanics', '31': 'Statistics', '32': 'Mechanics'}[part] || 'Pure';
    }
    const book = row.printChapter?.bookTitle || row.bookTitle || '';
    if (/mechanic/i.test(book)) return 'Mechanics';
    if (/statistic/i.test(book)) return 'Statistics';
    if (/core/i.test(book)) return 'Core';
    if (/pure/i.test(book)) return 'Pure';
    return book || row.courseTitle || 'Other';
  }
  const hasMechanics = rows => rows.some(row => courseGroup(row) === 'Mechanics');
  function paperTotals(rows) {
    const unknown = rows.filter(row => !Number.isInteger(row.marks) || row.marks <= 0);
    const noScheme = rows.filter(row => !hasMarkScheme(row));
    const marks = rows.reduce((sum, row) => sum + (Number.isInteger(row.marks) ? row.marks : 0), 0);
    const minutes = print.paperMinutes(marks);
    return {unknown, noScheme, marks, minutes, extra: minutes === null ? null : extraMinutes(minutes)};
  }

  function frontPage(doc, rows, options, totals) {
    const sheet = element(doc, 'section', 'print-page exam-front-page');
    sheet.setAttribute('aria-label', 'Front page');
    const name = element(doc, 'p', 'exam-name');
    name.append('Name: ', element(doc, 'span', 'exam-blank exam-name-blank'));
    const heading = element(doc, 'div', 'exam-title-block');
    heading.append(element(doc, 'h1', 'exam-title', [options.yearGroup, options.title].map(v => (v || '').trim()).filter(Boolean).join(' ')),
      element(doc, 'p', 'exam-month', (options.monthYear || '').trim() || monthYear()));
    if ((options.date || '').trim()) {
      const date = element(doc, 'p', 'exam-date');
      date.append(element(doc, 'strong', '', 'Date:'), ' ');
      appendDate(doc, date, options.date.trim());
      heading.append(date);
    }
    const time = element(doc, 'div', 'exam-time-block');
    const line = (label, ...parts) => { const p = element(doc, 'p'); p.append(element(doc, 'strong', '', label), ...parts); time.append(p); return p; };
    line('Time:', ` ${totals.minutes} minutes `, element(doc, 'span', 'exam-extra', `(+${totals.extra} minutes extra time)`)).className = 'exam-time';
    line('Total marks available:', ` ${totals.marks}`).className = 'exam-marks-available';
    line('Total marks achieved:', ' ', element(doc, 'span', 'exam-blank exam-achieved-blank')).className = 'exam-marks-achieved';
    const notes = element(doc, 'div', 'exam-instructions');
    for (const paragraph of (options.instructions ?? defaultInstructions).split(/\n\s*\n/).map(text => text.trim()).filter(Boolean)) {
      const p = element(doc, 'p');
      paragraph.split('\n').forEach((text, index) => { if (index) p.append(element(doc, 'br')); p.append(text); });
      notes.append(p);
    }
    if (hasMechanics(rows)) {
      const gravity = element(doc, 'p', 'exam-gravity');
      gravity.innerHTML = gravityHtml;
      notes.append(gravity);
    }
    sheet.append(name, element(doc, 'hr', 'exam-rule'), heading, element(doc, 'hr', 'exam-rule'), time,
      element(doc, 'div', 'exam-spacer'), element(doc, 'hr', 'exam-rule'), notes);
    return sheet;
  }

  function suggestedPages(row) {
    const prompt=(row.contextHtml||'')+(row.question||'');
    const length=prompt.replace(/<[^>]*>/g,' ').replace(/\s+/g,' ').trim().length;
    return row.marks>=7 || length>650 || (row.marks>=4 && /<(img|svg|table)\b/i.test(prompt)) ? 2 : 1;
  }
  function allowance(row, overrides) {
    const manual=overrides[row.id];
    return manual===1||manual===2 ? manual : suggestedPages(row);
  }

  async function create(rows, options = {}) {
    if (!Array.isArray(rows) || !rows.length) throw Error('Select at least one question first.');
    if (new Set(rows.map(row => row.canonicalId || row.id)).size !== rows.length) throw Error('A paper cannot contain duplicate questions.');
    if (rows.some(row => !row.id || !row.question)) throw Error('Every selected question needs its original prompt.');
    const recipients = options.content==='scheme' ? [] : options.recipients || [];
    const choice = options.content ?? 'questions';
    if (!CONTENTS.includes(choice)) throw Error('Choose Questions only, Mark scheme only or Questions and mark scheme.');
    const withQuestions = choice !== 'scheme', withScheme = choice !== 'questions';
    const totals = paperTotals(rows);
    if (totals.unknown.length) throw Error(`An exam paper needs the marks for every question. Remove the ${plural(totals.unknown.length, 'question')} without known marks, then try again.`);
    if (totals.noScheme.length) throw Error(`Every question in an exam paper needs a mark scheme. Remove the ${plural(totals.noScheme.length, 'question')} marked "No mark scheme", then try again.`);
    const previewURL = new URL('paper-preview.html', document.baseURI);
    const win = window.open(previewURL.href, '_blank');
    if (!win) throw Error('Allow pop-ups for Luisa to open the paper preview.');
    await whileOpen(win, new Promise((resolve, reject) => {
      const loaded = () => {
        try {
          if (!win.document.querySelector('meta[name="luisa-paper-preview"]')) reject(Error('The paper preview could not open. Sign in or reconnect, then try again.'));
          else resolve();
        } catch (_) { reject(Error('The paper preview could not open. Please try again.')); }
      };
      win.addEventListener('load', loaded, {once: true});
      if (win.location.href === previewURL.href && win.document.readyState === 'complete') loaded();
    }));
    const doc = win.document;
    doc.open();
    doc.write(`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${withQuestions ? 'Exam Paper' : 'Mark Scheme'}</title></head><body></body></html>`);
    doc.close();
    const base = element(doc, 'base'); base.href = document.baseURI; doc.head.append(base);
    const toolbar = element(doc, 'aside', 'print-toolbar');
    const status = element(doc, 'p', 'print-status', withQuestions ? 'Preparing the exam paper…' : 'Preparing the mark scheme…'); status.setAttribute('role', 'status');
    const printButton = element(doc, 'button', '', 'Print / Save PDF'); printButton.type = 'button'; printButton.disabled = true;
    const close = element(doc, 'button', 'secondary', 'Close preview'); close.type = 'button'; close.onclick = () => win.close();
    toolbar.append(element(doc, 'strong', '', withQuestions ? 'Luisa · Exam paper' : 'Luisa · Mark scheme'), status, printButton, close); doc.body.append(toolbar);
    const signOut = document.querySelector('header .luisa-session form');
    if (signOut) toolbar.append(doc.importNode(signOut, true));
    const pages = element(doc, 'main', 'print-pages exam-paper marks-pending'); pages.setAttribute('aria-label', 'Exam paper'); doc.body.append(pages);
    let ready = false;
    win.addEventListener('beforeprint', () => doc.body.classList.toggle('not-ready', !ready));
    try {
      await whileOpen(win, Promise.all([asset(doc, 'link', 'papers-print.css'), asset(doc, 'link', 'papers-exam.css'), asset(doc, 'link', 'vendor/katex.min.css'), asset(doc, 'script', 'vendor/katex.min.js')]));
      if (recipients.length) pages.classList.add("exam-personal");
      const front = frontPage(doc, rows, options, totals);
      const staging = element(doc, 'div', 'print-staging exam-staging marks-pending'); doc.body.append(staging);
      const rendered = withQuestions ? rows.map(row => {
        const prompt = print.normaliseMarks(withoutSourceLabels(content(doc, (row.sourceKind === 'past-exam' ? '' : row.contextHtml || '') + row.question)));
        staging.append(prompt);
        return {row, prompt};
      }) : [];
      if (withQuestions) staging.append(front);
      // The paired official (or source) scheme with all its continuations (PAP-074-2).
      const schemes = withScheme ? rows.map((row, index) => {
        const scheme = content(doc, schemeSteps(row).map(html => `<div class="solution-step">${html}</div>`).join(''));
        if (scheme && row.schemeNote) scheme.prepend(element(doc, 'p', 'exam-scheme-note', row.schemeNote));
        if (row.sourceKind === 'madas') scheme.querySelector('.madas-total').textContent = `Total mark for question ${index + 1} is ${row.marks} marks.`;
        staging.append(scheme);
        return {row, scheme};
      }) : [];
      await whileOpen(win, prepare(win, staging, status), 120000);
      if (withQuestions) pages.append(front);
      const warnings = [];
      if (withQuestions && overflows(front)) warnings.push('The front page instructions do not fit on one page. Shorten them, then create a new preview.');
      const questionPages = [];
      function newPage() {
        const sheet = element(doc, 'section', 'print-page exam-page');
        const body = element(doc, 'div', 'page-content');
        const footer = element(doc, 'footer', 'page-footer exam-footer');
        footer.append(element(doc, 'span', 'page-number'));
        sheet.append(body, footer); pages.append(sheet); questionPages.push(sheet);
        return body;
      }
      function heading(row, number, continuation) {
        const head = element(doc, 'header', 'question-heading compact-heading exam-heading');
        // PAP-066-6: exam papers say "Question N"; other printouts keep "QN".
        head.append(element(doc, 'h2', '', 'Question ' + number + (continuation ? ' (continued)' : '')));
        if (!continuation) head.append(element(doc, 'strong', 'question-marks', '[' + row.marks + ' Marks]'));
        return head;
      }
      function answerLines(body) {
        const lines = element(doc, 'div', 'answer-lines'); lines.setAttribute('aria-label', 'Lined answer space');
        // Vector rules exactly 8 mm apart (mm user units avoid pixel snapping), clipped to the space left.
        const svg = doc.createElementNS('http://www.w3.org/2000/svg', 'svg');
        svg.setAttribute('class', 'answer-rules'); svg.setAttribute('aria-hidden', 'true');
        for (let i = 1; i <= 38; i++) {
          const line = doc.createElementNS('http://www.w3.org/2000/svg', 'line');
          line.setAttribute('class', 'answer-line');
          line.setAttribute('x1', '0'); line.setAttribute('x2', '100%');
          line.setAttribute('y1', `${8 * i}mm`); line.setAttribute('y2', `${8 * i}mm`);
          svg.append(line);
        }
        lines.append(svg); body.append(lines);
      }
      for (let i = 0; i < rendered.length; i++) {
        const {row, prompt} = rendered[i], number = i + 1;
        if (win.closed) throw Error('Paper preview was closed.');
        status.textContent = `Laying out questions: ${number} of ${rows.length}…`;
        await new Promise(resolve => window.setTimeout(resolve, 0));
        const queue = [...prompt.childNodes].filter(n => n.nodeType !== 3 || n.textContent.trim());
        const own = [];
        let body, section, holder, hasContent;
        const start = continuation => {
          body = newPage(); own.push(body);
          section = element(doc, 'article', 'print-question exam-question'); section.dataset.questionId = row.id;
          holder = element(doc, 'div', 'math-content');
          section.append(heading(row, number, continuation), holder); body.append(section);
          hasContent = false;
        };
        start(false);
        while (queue.length) {
          const block = queue.shift(); holder.append(block);
          if (!overflows(body) && !wideContent(holder)) { hasContent = true; continue; }
          block.remove();
          if (hasContent) { start(true); queue.unshift(block); continue; }
          const pieces = block.nodeType === 1 && splitBlock(block);
          if (pieces?.length > 1) { queue.unshift(...pieces); continue; }
          if (block.nodeType === 1) block.classList.add('compact');
          holder.append(block);
          if (overflows(body) || wideContent(holder)) warnings.push(`Question ${number} (${row.sourceLabel || row.id}) has an indivisible expression or figure that does not fit a full page at readable size.`);
          hasContent = true;
        }
        // Old direct callers keep their fixed layout. New exams choose per question.
        const stride=options.pageOverrides ? allowance(row,options.pageOverrides) : Number(options.stride)===1 ? 1 : 2;
        const finish = () => {
          while (own.length < stride || (!options.pageOverrides && stride===2 && own.length % 2)) { const blank = newPage(); blank.parentElement.classList.add('exam-blank-page'); own.push(blank); }
          own.forEach((page, index) => { if (index >= own.indexOf(body)) answerLines(page); });
          const last = own.at(-1);
          last.append(element(doc, 'p', 'question-total', `(Total for Question ${number} is ${plural(row.marks, 'mark')})`));
          if (number === rows.length) last.append(element(doc, 'hr', 'paper-end-rule'), element(doc, 'p', 'paper-total', `TOTAL FOR PAPER IS ${totals.marks} MARKS`));
          return last;
        };
        let last = finish();
        if (overflows(last)) {
          // Content filled the final page: provide extra room rather than losing a line.
          last.querySelectorAll('.question-total, .paper-end-rule, .paper-total').forEach(node => node.remove());
          body = own.at(-1);
          for (let k = 0; k < (options.pageOverrides ? 1 : stride); k++) { const blank = newPage(); blank.parentElement.classList.add('exam-blank-page'); own.push(blank); }
          own.forEach(page => page.querySelector('.answer-lines')?.remove());
          last = finish();
          if (overflows(last)) warnings.push(`Question ${number} totals do not fit on its final page.`);
        }
      }
      // PAP-067-2: the mark scheme section, after the whole paper, in exam order.
      const schemePages = [];
      const examName = [[options.yearGroup, options.title].map(v => (v || '').trim()).filter(Boolean).join(' '), (options.monthYear || '').trim() || monthYear()].filter(Boolean).join(', ');
      function schemePage() {
        const sheet = element(doc, 'section', 'print-page exam-scheme-page');
        const body = element(doc, 'div', 'page-content');
        const footer = element(doc, 'footer', 'page-footer exam-footer');
        footer.append(element(doc, 'span', 'page-number'));
        if (!schemePages.length) body.append(element(doc, 'h1', 'exam-scheme-title', `Mark scheme: ${examName}`));
        sheet.append(body, footer); pages.append(sheet); schemePages.push(sheet);
        return body;
      }
      let schemeBody = null;
      for (let i = 0; i < schemes.length; i++) {
        const {row, scheme} = schemes[i], number = i + 1;
        if (win.closed) throw Error('Paper preview was closed.');
        status.textContent = `Laying out the mark scheme: ${number} of ${rows.length}…`;
        await new Promise(resolve => window.setTimeout(resolve, 0));
        if (!schemeBody) schemeBody = schemePage();
        let section;
        const newSection = continuation => {
          section = element(doc, 'article', 'print-solution exam-scheme'); section.dataset.questionId = row.id;
          const head = element(doc, 'header', 'question-heading compact-heading exam-heading');
          head.append(element(doc, 'h2', '', 'Question ' + number + (continuation ? ' (continued)' : '')));
          section.append(head);
          if (!continuation) section.append(element(doc, 'p', 'exam-scheme-source', schemeSource(row)));
          schemeBody.append(section);
        };
        newSection(false);
        const queue = [...scheme.children].map(node => node.cloneNode(true));
        let hasContent = false;
        while (queue.length) {
          const block = queue.shift(); section.append(block);
          if (wideContent(block)) {
            block.classList.add('compact');
            if (wideContent(block)) warnings.push(`Question ${number} (${row.sourceLabel || row.id}) has a mark scheme expression wider than the printable page.`);
          }
          if (!overflows(schemeBody)) { hasContent = true; continue; }
          block.remove();
          if (hasContent || schemeBody.children.length > 1) {
            if (!hasContent) section.remove();
            schemeBody = schemePage(); newSection(hasContent); hasContent = false; queue.unshift(block); continue;
          }
          const pieces = splitBlock(block);
          if (pieces && pieces.length > 1) { queue.unshift(...pieces); continue; }
          block.classList.add('compact'); section.append(block);
          if (overflows(schemeBody)) warnings.push(`Question ${number} (${row.sourceLabel || row.id}) has a mark scheme block too tall for one page; no content has been removed.`);
          hasContent = true;
        }
      }
      staging.remove();
      pages.classList.remove('marks-pending');
      print.placeMarks(pages);
      const total = questionPages.length;
      questionPages.forEach((sheet, index) => {
        sheet.querySelector('.page-number').textContent = `Page ${index + 1} of ${total}`;
        sheet.setAttribute('aria-label', `Exam paper, page ${index + 1} of ${total}`);
      });
      schemePages.forEach((sheet, index) => {
        sheet.querySelector('.page-number').textContent = `Mark scheme page ${index + 1} of ${schemePages.length}`;
        sheet.setAttribute('aria-label', `Mark scheme, page ${index + 1} of ${schemePages.length}`);
      });
      if (warnings.length) {
        doc.body.classList.add('not-ready');
        status.textContent = 'This exam paper cannot be printed completely. Remove or replace the listed questions, then create a new preview.';
        const list = element(doc, 'ul', 'print-errors'); [...new Set(warnings)].forEach(warning => list.append(element(doc, 'li', '', warning))); toolbar.append(list);
        return {window: win, pageCount: total, schemePageCount: schemePages.length, warnings: [...new Set(warnings)], ready: false};
      }
      ready = true;
      const parts = withQuestions ? `front page and ${total} A4 pages${withScheme ? `, then ${schemePages.length} mark scheme pages` : ''}` : `mark scheme only, ${schemePages.length} A4 pages`;
      status.textContent = `${rows.length} questions · ${totals.marks} marks · ${totals.minutes} minutes · ${parts}. Choose A4, 100% scale and turn off browser headers and footers in the print dialog.`;
      if (withQuestions && recipients.length) {
        window.LuisaExamExport.setup(win,pages,recipients,options.title || 'Exam',toolbar,status);
      }
      printButton.disabled = false; printButton.onclick = () => win.print();
      return {window: win, pageCount: total, schemePageCount: schemePages.length, warnings: [], ready: true};
    } catch (error) {
      if (!win.closed) { doc.body.classList.add('not-ready'); status.textContent = `${withQuestions ? 'Exam paper' : 'Mark scheme'} unavailable: ${error.message}`; }
      throw error;
    }
  }

  // ---- PAP-066-1 and PAP-066-5: timed selection and difficulty order (exam paper only) ----
  // PAP-091: the scheduling is shared with the student generator (papers-timing.js). The teacher entry
  // point keeps its own rule: only questions with known marks AND an eligible mark scheme are used.
  const timing = window.LUISA_PAPERS_TIMING;
  const {targetMarks, bandPositions} = timing;
  // Unknown difficulty stays in its original position and never counts as an inversion.
  const difficultyRank = row => ({easy: 0, medium: 1, difficult: 2, 'very-difficult': 3})[row.difficulty] ?? null;
  function orderByBands(rows) {
    const ordered = rows.filter(row => difficultyRank(row) !== null).sort((a, b) => difficultyRank(a) - difficultyRank(b));
    let i = 0;
    return rows.map(row => difficultyRank(row) === null ? row : ordered[i++]);
  }
  function orderProblems(rows) {
    const problems = []; let previous = null;
    rows.forEach((row, index) => {
      const rank = difficultyRank(row);
      if (rank === null) return;
      if (previous !== null && rank < previous) problems.push(`Question ${index + 1} is easier than an earlier classified question.`);
      previous = Math.max(previous ?? rank, rank);
    });
    return problems;
  }
  const allowedExamSource = row => !['practice', 'exam-style'].includes(row.bank);
  const includeInExam = row => allowedExamSource(row) && hasMarkScheme(row);
  function planTimedPaper(pool, minutes, options = {}) {
    const plan = timing.plan(pool, minutes, {...options, eligible: includeInExam, preferDifficultyCoverage: true});
    const report = {...plan, extraTarget: extraMinutes(minutes)};
    if (!plan.available) return {...report, ok: false, rows: [], reasons: ['A timed exam needs questions with a mark scheme and known marks. Choose a past paper or change the selected topics.']};
    const reasons = [];
    if (!plan.timeMet) {
      reasons.push(plan.availableMarks * 6 / 5 < minutes - TOLERANCE
        ? `The chosen topics have ${plural(plan.available, 'question')} with known marks, ${plan.availableMarks} marks in all, which is only ${print.paperMinutes(plan.availableMarks)} minutes.`
        : `No combination of whole questions in the chosen topics gives ${minutes} ± ${TOLERANCE} minutes; the nearest is ${plan.minutes} minutes (${plan.marks} marks).`);
    }
    const rows = orderByBands(plan.rows);
    return {...report, rows, bandProblems: orderProblems(rows).length, problems: orderProblems(rows), ok: !reasons.length, extra: extraMinutes(plan.minutes), reasons};
  }

  window.LUISA_PAPERS_EXAM = Object.freeze({create, hasMarkScheme, schemeSource, courseGroup, extraMinutes, defaultInstructions, todayLabel, tolerance: TOLERANCE, targetMarks, bandPositions, orderProblems, orderByBands, planTimedPaper});

  // Builder controls (present only in owner and staff papers.html).
  const $ = id => document.getElementById(id);
  const builder = window.LUISA_PAPERS_BUILDER;
  if (!$('papers-exam') || !builder) return;
  const fields = {yearGroup: 'papers-exam-year', title: 'papers-exam-title', monthYear: 'papers-exam-month', date: 'papers-exam-date', instructions: 'papers-exam-instructions', targetMinutes: 'papers-exam-minutes'};
  let saved = {};
  const resume = window.LUISA_RESUME;
  // NAV-091: this tab's settings win; a new sign-in or another device starts from the account's exam settings.
  try { saved = JSON.parse(sessionStorage.getItem(storageKey)) || resume?.get('exam') || {}; } catch (_) { saved = resume?.get('exam') || {}; }
  $('papers-exam-title').value = saved.title ?? 'Maths Assessment';
  $('papers-exam-year').value = saved.yearGroup ?? '';
  let titleEdited = saved.titleEdited ?? Boolean(saved.title && saved.title!=='Maths Assessment');
  let yearEdited = saved.yearEdited ?? Boolean(saved.yearGroup);
  let titleTopics=saved.titleTopics, yearClass=saved.yearClass;
  const overrides = new Map(Object.entries(saved.pageOverrides||{}));
  function updateTitle() {
    if(builder.mode()!=='exam')return;
    const key=builder.topicKey();
    if(key===null)return;
    if(titleTopics!==undefined&&key!==titleTopics)titleEdited=false;
    const changed=key!==titleTopics;
    titleTopics=key;
    if(titleEdited)return;
    const topics=builder.topicTitles().map(t=>t.replace(/^\s*(?:chapter\s+)?\d+\s*(?:[.:–—-]\s*|\s+)/i,'').trim());
    $(fields.title).value=topics.length===1 ? topics[0]+' topic test' :
      topics.length===2 ? topics.join(' and ')+' test' : 'Maths Assessment';
    if(changed)save();
  }
  document.addEventListener('luisa-exam-year',event=>{
    if(builder.mode()!=='exam')return;
    const {year,group}=event.detail;
    if(yearClass!==undefined&&group!==yearClass)yearEdited=false;
    yearClass=group;
    if(yearEdited)return;
    $(fields.yearGroup).value=year;
    save();
  });
  function pageOverrides() {
    return Object.fromEntries(builder.snapshot().filter(row=>overrides.has(row.id)).map(row=>[row.id,overrides.get(row.id)]));
  }
  const month = $('papers-exam-month');
  let monthEdited = saved.monthEdited === true && typeof saved.monthYear === 'string';
  function currentMonth() { if (!monthEdited) month.value = monthYear(); }
  if (monthEdited) month.value = saved.monthYear;
  else currentMonth();
  month.addEventListener('input', () => {
    monthEdited = true;
  });
  $('papers-clear').addEventListener('click', () => {
    if (!$('papers-exam').open) return;
    monthEdited = titleEdited = yearEdited = false;
    overrides.clear();
    updateTitle();
    currentMonth();
    window.LuisaClassPrint?.reset();
    save();
  });
  window.addEventListener('pageshow', currentMonth);
  document.addEventListener('visibilitychange', currentMonth);
  $('pupil-mode').onclick = () => { $('papers-exam').open = false; };
  // PAP-067-8: today's date unless the teacher typed or cleared the field in this session.
  let dateEdited = saved.dateEdited === true;
  $('papers-exam-date').value = dateEdited ? saved.date ?? '' : todayLabel();
  $('papers-exam-instructions').value = saved.instructions ?? defaultInstructions;
  $('papers-exam-minutes').value = saved.targetMinutes ?? '60';
  const examPool = () => builder.withoutDuplicateCopies(builder.pool());
  const examSelection = () => builder.snapshot().filter(includeInExam);
  const syncExamBrowse = () => builder.setExamFilter($('papers-exam').open ? carriesScheme : null, undefined, includeInExam);
  // NAV-091: Exam paper is the teacher's exam mode, with its own draft. Opening it opens the exam draft
  // (the first time, the practice paper's questions with a mark scheme); closing it returns to the practice paper.
  $('papers-exam').addEventListener('toggle', async () => {
    syncExamBrowse();
    currentMonth();
    $('pupil-mode').setAttribute('aria-pressed', String(!$('papers-exam').open));
    const wanted = $('papers-exam').open ? 'exam' : 'practice';
    if (builder.mode() !== wanted && !(await builder.switchDraft(wanted, wanted === 'exam' ? includeInExam : null))) {
      $('papers-exam').open = builder.mode() === 'exam';
    }
    refresh();
  });
  builder.restored.then(() => {
    if (builder.mode() !== 'exam') return;
    $('papers-exam').open = true;
    syncExamBrowse();
    // Each restored exam question must still meet the current exam rules; the rest keep their order.
    builder.validateDraft(includeInExam);
    refresh();
  });
  const contentInputs = [...document.querySelectorAll('input[name="papers-exam-content"]')];
  const chosenContent = () => contentInputs.find(input => input.checked)?.value || 'questions';
  if (CONTENTS.includes(saved.printContent)) contentInputs.forEach(input => { input.checked = input.value === saved.printContent; });
  window.LuisaExamSettings = () => {
    const state = Object.fromEntries(Object.entries(fields).map(([key, id]) => [key, $(id).value]));
    state.generationMode=document.querySelector('[name="exam-mode"]:checked').value;
    state.questionCount=$('exam-count').value;
    state.printContent = chosenContent();
    state.pageOverrides = pageOverrides();
    state.titleEdited = titleEdited;
    state.yearEdited = yearEdited;
    state.titleTopics = titleTopics;
    state.yearClass = yearClass;
    state.classCodes = window.LuisaClassPrint?.summaryClasses().join(',')||'';
    state.monthEdited = monthEdited;
    state.dateEdited = dateEdited;
    return state;
  };
  function save() {
    const state=window.LuisaExamSettings();
    try { sessionStorage.setItem(storageKey, JSON.stringify(state)); } catch (_) { /* Optional convenience only. */ }
    if (resume?.touched()) resume.save('exam', state);
  }
  let proposal = null;
  const report = $('papers-exam-target-report'), accept = $('papers-exam-accept');
  function showReport(text, isError) { report.textContent = text; report.classList.toggle('error', Boolean(isError)); report.hidden = !text; }
  const byCount=()=>document.querySelector('[name="exam-mode"]:checked').value==='count';
  function invalidatePlan(){
    proposal=null;accept.hidden=true;showReport('');
  }
  function syncMode(){
    $('exam-count-field').hidden=!byCount();
    $('exam-time-fields').hidden=byCount();
    $('papers-exam-generate').textContent=byCount()?'Generate paper':'Generate timed paper';
    invalidatePlan();
  }
  if(saved.generationMode==='count')document.querySelector('[name="exam-mode"][value="count"]').checked=true;
  $('exam-count').value=saved.questionCount||'10';
  syncMode();
  document.querySelectorAll('[name="exam-mode"]').forEach(input=>input.onchange=()=>{syncMode();save()});
  $('exam-count').oninput=()=>{invalidatePlan();save()};
  document.addEventListener('luisa-pool-changed',invalidatePlan);
  function targetPreview() {
    invalidatePlan();
    document.querySelectorAll('[data-exam-preset]').forEach(button=>{
      button.setAttribute('aria-pressed',String(button.dataset.examPreset===$('papers-exam-minutes').value));
    });
    const minutes = Number($('papers-exam-minutes').value);
    $('papers-exam-target-help').textContent = Number.isInteger(minutes) && minutes > 0
      ? `Target ${minutes} minutes (+${extraMinutes(minutes)} minutes extra time): about ${Math.ceil(minutes * 5 / 6)} marks, within ±${TOLERANCE} minutes.` : 'Enter a whole number of minutes.';
  }
  function refresh() {
    if(builder.mode()==='exam')window.LuisaClassPrint?.syncClass();
    updateTitle();
    const rows = examSelection();
    const totals = paperTotals(rows), busy = builder.busy();
    const candidates = examPool();
    const eligible = candidates.filter(carriesScheme).length;
    $('papers-exam-print').disabled = busy || !rows.length || Boolean(totals.unknown.length) || Boolean(totals.noScheme.length);
    $('papers-exam-generate').disabled = busy || !eligible;
    const total = candidates.length;
    const schemeDescription = 'an eligible mark scheme';
    $('papers-exam-eligible').textContent = `${eligible.toLocaleString()} of ${total.toLocaleString()} question${total === 1 ? '' : 's'} in the chosen sources and topics ${eligible === 1 ? 'has' : 'have'} ${schemeDescription} and can go in an exam paper.`;
    $('papers-exam-order').disabled = busy || rows.length < 2 || Boolean(totals.unknown.length);
    $('papers-exam-summary').textContent = !rows.length ? 'Select questions to build an exam paper.'
      : totals.unknown.length ? `${plural(totals.unknown.length, 'selected question')} without known marks cannot go in an exam paper.`
      : `${plural(rows.length, 'question')} · ${totals.marks} marks · Time: ${totals.minutes} minutes (+${totals.extra} minutes extra time)`;
    if(rows.length&&!totals.unknown.length){
      const settings=pageOverrides();
      const pages=1+rows.reduce((count,row)=>count+allowance(row,settings),0);
      $('papers-exam-summary').textContent += ' · '+pages+' pages per paper including cover (estimated)';
    }
    const selected = builder.snapshot();
    const unmarked = selected.filter(row => !includeInExam(row)).length;
    if (unmarked) $('papers-exam-summary').textContent += ' ' + plural(unmarked, 'practice-paper question') + ' excluded from this exam because of its source or marking status.';
    const problems = totals.unknown.length ? [] : orderProblems(rows);
    const warning = $('papers-exam-order-warning');
    warning.hidden = !problems.length;
    warning.textContent = problems.length ? `This order does not follow the exam difficulty order (easy to difficult). ${problems.join(' ')}` : '';
    decorate(builder.snapshot());
  }
  // Manual reordering: Move up/down on each selected question (teacher editions only).
  function decorate(rows) {
    const items = [...document.querySelectorAll('#papers-selected > li.selected-item')];
    items.forEach((li, index) => {
      const existing=li.querySelector('.exam-move');
      if(existing && Boolean(existing.querySelector('select'))===(builder.mode()==='exam'&&Boolean(includeInExam(rows[index])))){
        const select=existing.querySelector('select');
        if(select)select.disabled=builder.busy();
        return;
      }
      existing?.remove();
      const id = rows[index]?.id; if (!id) return;
      const group = document.createElement('span'); group.className = 'exam-move';
      if(builder.mode()==='exam'&&includeInExam(rows[index])){
        const select=document.createElement('select');
        const suggested=suggestedPages(rows[index]);
        select.setAttribute('aria-label','Answer space for question '+(index+1));
        select.append(new Option('Auto · '+plural(suggested,'page'),''),new Option('1 page','1'),new Option('2 pages','2'));
        select.value=String(overrides.get(id)||'');
        select.disabled=builder.busy();
        select.onchange=()=>{
          if(select.value)overrides.set(id,Number(select.value));else overrides.delete(id);
          save();refresh();
        };
        group.append(select);
      }
      for (const [label, delta] of [['Move up', -1], ['Move down', 1]]) {
        const button = document.createElement('button'); button.type = 'button'; button.className = 'quiet'; button.textContent = label;
        button.dataset.examMove = String(delta); button.dataset.id = id; button.disabled = builder.busy() || (delta < 0 ? index === 0 : index === rows.length - 1);
        button.setAttribute('aria-label', `${label}: question ${index + 1}`);
        group.append(button);
      }
      li.append(group);
      li.querySelector('.exam-no-scheme')?.remove();
      if(!includeInExam(rows[index])){
        const note=document.createElement('small');
        note.className='exam-no-scheme';
        note.textContent=rows[index].markScheme==='worked'&&!schemeSteps(rows[index])?'Solutions only':
          !allowedExamSource(rows[index])?'Practice only':'No mark scheme';
        li.append(note);
      }
    });
  }
  document.addEventListener('click', event => {
    const button = event.target.closest('[data-exam-move]'); if (!button) return;
    const rows = [...builder.snapshot()], index = rows.findIndex(row => row.id === button.dataset.id), to = index + Number(button.dataset.examMove);
    if (index < 0 || to < 0 || to >= rows.length) return;
    [rows[index], rows[to]] = [rows[to], rows[index]];
    builder.arrange(rows, `Question moved to position ${to + 1}. Order is now As selected.`);
  });
  for (const id of Object.values(fields)) $(id).addEventListener('input', () => {
    if(id===fields.title)titleEdited=true;
    if(id===fields.yearGroup)yearEdited=true;
    save();
    if (id === fields.targetMinutes) targetPreview();
  });
  for (const source of document.querySelectorAll('.source-choice input')) {
    source.addEventListener('change', () => { proposal = null; accept.hidden = true; syncExamBrowse(); refresh(); });
  }
  contentInputs.forEach(input => input.addEventListener('change', save));
  $('papers-exam-date').addEventListener('input', () => { dateEdited = true; save(); });
  document.querySelectorAll('[data-exam-preset]').forEach(button => button.addEventListener('click', () => {
    $('papers-exam-minutes').value = button.dataset.examPreset; save(); targetPreview();
  }));
  $('papers-exam-order').addEventListener('click', () => {
    const orderedExam = orderByBands(examSelection())[Symbol.iterator]();
    const rows = builder.snapshot().map(row => includeInExam(row) ? orderedExam.next().value : row);
    builder.arrange(rows, 'Questions ordered for the exam: easy questions first and difficult questions last.');
  });
  $('papers-exam-generate').addEventListener('click', async () => {
    const minutes = Number($('papers-exam-minutes').value);
    const count=Number($('exam-count').value), counted=byCount();
    if(counted&&(!Number.isInteger(count)||count<1)){
      showReport('Enter a whole number of questions greater than zero.',true);return;
    }
    if (!counted && (!Number.isInteger(minutes) || minutes < 2 || minutes > 600)) { showReport('Choose a whole number of minutes from 2 to 600.', true); $('papers-exam-minutes').focus(); return; }
    proposal = null; accept.hidden = true; showReport('Loading the questions in the chosen topics…');
    const signature = () => [byCount(),$('exam-count').value,$('papers-exam-minutes').value,...examPool().map(row=>row.id)].join('|');
    try {
      const work = await builder.exclusive(async () => {
        const before = signature();
        // Only questions with an official mark scheme (PAP-074-2); questions without marks are excluded as before.
        const descriptors = examPool().filter(carriesScheme);
        const pool = await builder.load(descriptors, loaded => showReport(`Loading the questions in the chosen topics… ${loaded} of ${descriptors.length}`));
        if (signature() !== before) return {stale: true};
        if(counted){
          const valid=pool.filter(row=>includeInExam(row)&&Number.isInteger(row.marks)&&row.marks>0);
          return {available:valid.length,rows:orderByBands(builder.sample(valid,count))};
        }
        return {plan: planTimedPaper(pool, minutes, {balance:builder.mixed()}), failed: pool.failed};
      });
      if (!work) { showReport('Luisa is busy with another paper task. Wait for it to finish, then generate again.', true); return; }
      if (work.stale) { showReport('The settings changed while the questions were loading. Generate the paper again.', true); return; }
      if(counted){
        if(work.available<count){showReport('Only '+plural(work.available,'eligible question')+' available. Select fewer or widen your filters.',true);return}
        if(builder.arrange(work.rows,'Exam questions selected.',true))showReport(plural(count,'question')+' selected, ordered easy to difficult.');
        return;
      }
      const {plan, failed} = work;
      const note = failed ? ` ${plural(failed, 'question')} could not be loaded and were left out.` : '';
      const summary = plan.rows.length ? `${plural(plan.rows.length, 'question')} · ${plan.marks} marks · ${plan.minutes} minutes (+${plan.extra} minutes extra time)` : '';
      if (plan.ok) {
        if (!builder.arrange(plan.rows, `Timed exam paper selected: ${summary}. Review it, reorder if needed, or choose Preview exam paper.`,true)) {
          showReport('Luisa is busy with another paper task, so the timed paper was not applied. Generate again when it finishes.', true); return;
        }
        showReport(`Target ${minutes} minutes met: ${summary}, ordered easy to difficult.${note}`);
      } else {
        proposal = plan.rows;
        const timeMet = plan.rows.length && Math.abs(plan.minutes - minutes) <= TOLERANCE;
        showReport(`${timeMet ? `Target ${minutes} minutes met, but not every exam rule.` : `Target ${minutes} minutes cannot be met exactly with these topics.`} ${plan.reasons.join(' ')}${summary ? ` Closest paper: ${summary}.` : ''} Add or change topics and generate again${summary ? ', or use the closest paper' : ''}.${note}`, true);
        accept.hidden = !plan.rows.length;
      }
    } catch (error) { showReport(error.message || 'The timed paper could not be generated.', true); }
    finally { refresh(); }
  });
  accept.addEventListener('click', () => {
    if (!proposal) return;
    if (builder.arrange(proposal, 'Closest timed paper selected. Review it or choose Preview exam paper.',true)) { proposal = null; accept.hidden = true; showReport(''); }
    else showReport('Luisa is busy with another paper task. Try again when it finishes.', true);
  });
  document.addEventListener('luisa-papers-state', refresh);
  $('papers-exam-print').addEventListener('click', () => builder.run(async () => {
    const rows = examSelection();
    const choice = chosenContent();
    builder.status(choice === 'scheme' ? 'Preparing the mark scheme…' : 'Preparing the exam paper…');
    try {
      const options = {...Object.fromEntries(Object.entries(fields).map(([key, id]) => [key, $(id).value])), content: choice, pageOverrides: pageOverrides(),
        recipients: choice==='scheme' ? [] : window.LuisaClassPrint?.recipients() || []};
      save();
      const savePreview = choice === 'scheme' ? null : builder.capturePreview(rows);
      const result = await create(rows, options);
      if (result.ready === false) builder.status(`The ${choice === 'scheme' ? 'mark scheme' : 'exam paper'} needs attention before printing. ${result.warnings.join(' ')}`, true);
      else builder.status(`${choice === 'scheme' ? 'Mark scheme' : choice === 'both' ? 'Exam paper and mark scheme' : 'Exam paper'} ready in a new window. Use its Print / Save PDF button.`);
      if (savePreview) await savePreview(result);
    } catch (error) { builder.status(error.message || 'The exam paper could not be opened. Allow pop-ups for this site and try again.', true); }
  }));
  targetPreview();
  refresh();
})();
