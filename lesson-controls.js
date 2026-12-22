// Prepare source controls for both the teaching slide and its print rendering.
(function (root) {
  if (root.document?.currentScript?.src && !document.documentElement.dataset.year) {
    const menu = document.createElement('script');
    menu.src = new URL('resources/models/menu.js',document.currentScript.src);
    document.head.append(menu);
  }
  function cleanLabel(value) {
    const clean = value.trim().replace(/^\?\s*/, '').replace(/^((?:\d+[a-z]?|[a-z](?:\([ivx]+\))?|\([ivx]+\)))\s*\?$/i, '$1');
    return value.includes('?') && /^[A-Z]$/.test(clean) ? clean.toLowerCase() : clean;
  }

  function teachingNames(value) {
    return value.replace(/\bfro\s*[-–—]?\s*(tip|animation)\b/gi, (_, name) => name.toLowerCase() === 'tip' ? 'Tip' : 'Animation');
  }

  function prepareParagraph(paragraph) {
    delete paragraph.webStage;
    // Run boundaries can separate the prefix, hyphen and name in PowerPoint.
    const parts = paragraph.parts;
    for (const part of parts) delete part.fontFamily;
    const line = parts.map(r => r.text ?? '\u0000').join('');
    const starts = [];
    let offset = 0;
    for (const part of parts) {
      starts.push(offset);
      offset += (part.text ?? '\u0000').length;
    }
    for (const match of [...line.matchAll(/\bfro\s*[-–—]?\s*(tip|animation)\b/gi)].reverse()) {
      const start = match.index, end = start + match[0].length;
      for (let i = parts.length - 1; i >= 0; i--) {
        const part = parts[i], pos = starts[i];
        if (!part.text || pos >= end || pos + part.text.length <= start) continue;
        const left = Math.max(0, start-pos), right = Math.min(part.text.length, end-pos);
        part.text = part.text.slice(0,left) + (pos <= start ? teachingNames(match[0]) : '') + part.text.slice(right);
      }
    }
    if (paragraph.bullet || /^\s*(?:\d+[.)]|\([a-zivx]+\)|[a-z]\))\s/i.test(line)) {
      const indent = Math.max(paragraph.marginLeft || 0, (paragraph.fontSize || 22) * 1.4);
      paragraph.marginLeft = indent;
      paragraph.indent = -indent;
    }
  }

  // PowerPoint arrays also represent matrices and polynomial division. A table
  // with one labelled first column may safely acquire rules around every cell.
  function ruleDataTables(tex) {
    return tex.replace(/\\begin\{array\}\{([lcr|]+)\}([\s\S]*?)\\end\{array\}/g, (original, spec, body) => {
      if (!/^[lcr]\|[lcr]+$/.test(spec) || /\\(?:multicolumn|cline|begin)/.test(body)) return original;
      const rows = body.split('\\\\').map(row => row.replace(/\\hline\s*/g, '').trim()).filter(Boolean);
      if (rows.length < 2 || rows.some(row => !row.split('&')[0].trim())) return original;
      const columns = spec.replace('|','').split('').join('|');
      return '\\begin{array}{|' + columns + '|}\\hline ' + rows.join('\\\\\\hline ') + '\\\\\\hline\\end{array}';
    });
  }

  function alignRevealRows(shapes, limit) {
    const owns = (shape, id) => [].concat(shape.answerFor || []).includes(id) || shape.revealWith === id;
    const movable = shape => shape.cover && !shape.answerClips && !shape.box.rotation && !shape.box.flipV && !shape.box.flipH;
    const controls = shapes.filter(movable).sort((a,b) => a.box.y-b.box.y || a.box.x-b.box.x);
    const used = new Set();
    const right = r => r.x+r.w, bottom = r => r.y+r.h;
    const intersects = (a,b) => a.x < right(b)-1 && right(a) > b.x+1 && a.y < bottom(b)-1 && bottom(a) > b.y+1;
    for (const first of controls) {
      if (used.has(first)) continue;
      const row = [first];
      for (const other of controls) {
        if (used.has(other) || other === first) continue;
        const a=first.box,b=other.box;
        if (Math.abs(a.y-b.y) > Math.min(a.h,b.h)*.55 || Math.min(a.w,b.w)<Math.max(a.w,b.w)*.55) continue;
        if (row.every(s => right(s.box)<=b.x+1 || right(b)<=s.box.x+1)) row.push(other);
      }
      if (row.length<2) continue;
      const top=Math.max(...row.map(s=>s.box.y)), height=Math.max(...row.map(s=>s.box.h));
      if (top+height>limit+1) continue;
      const fits=row.every(control=>{
        const b=control.box, area={...b,y:top,h:height};
        return !shapes.some(s=>s!==control && !owns(s,control.id) && !row.includes(s) &&
          s.box && intersects(s.box,area) && !intersects(s.box,b));
      });
      if (!fits) continue;
      for (const control of row) {
        const dy=top-control.box.y;
        for (const shape of shapes) if (owns(shape,control.id) && dy) shape.box.y+=dy;
        control.box.y=top;
        control.box.h=height;
        used.add(control);
      }
    }
  }

  function formatSubparts(tex, render) {
    // Preserve explicit source paragraph breaks. A text-box newline can also
    // introduce a labelled part, but a wrapped sentence is still one item.
    const parts = tex.split(/\\par\b|\n(?=[ \t]*(?:\([a-hivx]+\)|[a-h]\)|\\textbf\{\(?[a-h]\)?\}))/);
    const label = /^\s*(?:(\d+)\s+)?(?:\(([a-h])\)|([a-h])\)|\\textbf\{\(?([a-h])\)?[.)]?\})\s+/;
    const roman = /^\s*\((i{1,3}|iv|v|vi{1,3}|ix|x)\)\s+/;
    if (!parts.some(part => label.test(part) || roman.test(part))) return null;
    let inside = false;
    const html = parts.map(part => {
      if (/^\\noindent\b/.test(part)) { inside = false; part = part.replace(/^\\noindent\s*/, ''); }
      const m = part.match(label);
      const subpart = !m && part.match(roman);
      if (subpart) {
        const nesting = inside ? ' luisa-nested-roman' : '';
        return '<span class="luisa-roman-part'+nesting+'"><span class="luisa-roman-label">('+
          subpart[1]+')</span>'+render(part.slice(subpart[0].length))+'</span>';
      }
      if (!m) return '<span class="' + (inside ? 'luisa-part-continuation' : 'luisa-part-preamble') + '">' + render(part) + '</span>';
      const gap = inside ? ' luisa-next-part' : '';
      inside = true;
      const number = m[1] ? '<span class="luisa-question-number">' + m[1] + '</span>' : '';
      return number + '<span class="luisa-lettered-part' + gap + '"><span class="luisa-part-label">(' + (m[2] || m[3] || m[4]) + ')</span>' + render(part.slice(m[0].length)) + '</span>';
    }).join('');
    return '<span class="lesson-image-prose">' + html + '</span>';
  }

  function formatPanel(shape) {
    if (!shape.text || shape.cover || !/^(rect|roundRect|.*Callout.*)$/i.test(shape.geometry || '')) return;
    const fill = String(shape.fill || '').toLowerCase();
    if (!/^(?:#(?:000000|e97738|f79646|ffc000)|rgba?\((?:0,0,0|247,150,70|255,192,0),?[^)]*\))$/.test(fill)) return;
    delete shape.latexInk;
    shape.fill = '#ecf4fa';
    shape.line = {color:'#9eb6c9',width:1};
    for (const paragraph of shape.text.paragraphs || []) {
      paragraph.color = '#183957';
      for (const run of paragraph.parts) run.color = '#183957';
    }
  }

  function markPolicy(slide) {
    const shapes = (slide.shapes || []).flatMap(function flatten(shape) {
      return [shape, ...(shape.children || []).flatMap(flatten)];
    });
    const content = s => [s.transcription?.tex, ...(s.text?.paragraphs || []).map(p => p.parts.map(r => r.text ?? r.tex ?? '').join(''))].filter(Boolean).join('\\par ');
    const earned = new Map();
    const code = /(?:\[(?:D?M|A|B)1\]|\b(?:D?M|A|B)1\b)/gi;
    const individuallyMarked = line => {
      let count = 0, start = 0;
      const matches = [...line.matchAll(code)];
      for (const [index, match] of matches.entries()) {
        const evidence = line.slice(start, match.index).replace(partAtStart, '').trim();
        if (!/[a-zA-Z0-9]/.test(evidence)) return 0;
        if (index && !/[=a-zA-Z]/.test(evidence)) return 0;
        count++;
        start = match.index + match[0].length;
      }
      return count;
    };
    let current = '';
    const partAtStart = /^\s*(?:\d+\.?\s*)?(?:\(([a-h])\)|([a-h])\)|\\textbf\{\(?([a-h])\)?[.)]?\})\s*/;
    for (const shape of shapes) {
      const solution = shape.answerFor || /^(?:work|ans(?:wer)?[-_]|solution)/i.test(shape.id);
      if (shape.cover || (!solution && !/\[(?:D?M|A|B)1\]/i.test(content(shape)))) continue;
      const owner = shapes.find(s => s.cover && s.id === shape.answerFor);
      const named = (owner?.coverLabel || '').match(/(?:^|\()([a-h])\)?$/);
      if (named) current = named[1];
      for (const line of content(shape).split(/\\par\b|\n/)) {
        const m = line.match(partAtStart);
        if (m) current = m[1] || m[2] || m[3];
        const count = individuallyMarked(line.replace(/Edexcel\s+[MAB]\d+/gi,''));
        if (count) earned.set(current, (earned.get(current) || 0) + count);
      }
    }
    return function format(value, question, initialPart = '') {
      if (!value) return value;
      let part = initialPart;
      const chunks = value.split(/(\\par\b|\n|(?=\([a-h]\)\s+[A-Za-z]))/);
      let out = chunks.map(line => {
        const m = line.match(partAtStart);
        if (m) part = m[1] || m[2] || m[3];
        const supported = part ? earned.get(part) : [...earned.values()].reduce((sum, n) => sum + n, 0);
        const allocation = (_, n) => supported === Number(n) ? '[' + n + (n === '1' ? ' mark]' : ' marks]') : '';
        let result = line.replace(/[[(](\d{1,2})\s+marks?[\])]/gi, allocation);
        if (question) {
          // Imported questions can place a total after a TeX spacing command or
          // between two sentences on the same line. Keep numbered references.
          result = result.replace(/(?:\\(?:hfill|qquad|quad)\s*|(?<=\s)|^)(?:\((\d{1,2})\)|\[(\d{1,2})\])(?=[.,;]?\s*\}?\s*$|\s+(?:Find|Give|Show|Hence|Calculate|Determine)\b)/g,
            (match, parens, brackets, offset) => {
              if (/\b(?:equation|formula|expression|identity|statement|relation|from|using|in)\s*$/i.test(result.slice(0,offset))) return match;
              const label = allocation(match, parens || brackets);
              return label && match.startsWith('\\') ? ' ' + label : label;
            });
        }
        if (!question && /(?:^|\s)\[?(?:D?M|A|B)\d+\]?\s*$/i.test(result)) {
          // Detached scheme columns and bundles do not explain individual marks.
          if (!individuallyMarked(result) || /(?:\[?(?:D?M|A|B)\d+\]?\s*){2,}$/i.test(result)) {
            result = result.replace(/(?:\s*\[?(?:D?M|A|B)\d+(?:ft)?\]?)+\s*$/gi, '');
          }
        }
        return result.replace(/ +([.,])/g, '$1');
      }).join('');
      return out.replace(/\\par\s*(?=\\par\b|$)/g, '').trimEnd();
    };
  }

  // Remove sentence punctuation at the boundary of a typeset expression.
  // Keep numeric punctuation, ellipses and separators between mathematical items.
  function mathBoundaryPunctuation(value) {
    const expression = /(\\\([\s\S]*?\\\)|\\\[[\s\S]*?\\\]|(?<!\\)\$\$[\s\S]*?\$\$|(?<!\\)\$(?:\\\$|[^$])*?\$)([ \t]*)([.,])(?![.\d])/g;
    return value.replace(expression, (match, formula, space, punctuation, offset) => {
      const following = value.slice(offset + match.length);
      if (punctuation === ',' && /^\s*(?:\\[([]|\$)/.test(following)) return match;
      return formula;
    });
  }

  function prepare(slide, deck) {
    const copy = JSON.parse(JSON.stringify(slide));
    const marks = markPolicy(copy);
    copy.shapes = copy.shapes.filter(shape => !copy.headerShapes.includes(shape.id));
    if (!copy.flowLayout) alignRevealRows(copy.shapes, copy.contentHeight || deck.height);
    function visit(shape) {
      formatPanel(shape);
      delete shape.printFallback;
      delete shape.webStage;
      const paras = shape.text?.paragraphs || [];
      const isPrompt = !shape.cover && !shape.answerFor && !/^(?:work|ans(?:wer)?[-_]|solution)/i.test(shape.id);
      let previousPart = '';
      for (const p of paras) {
        prepareParagraph(p);
        for (let i = 1; i < p.parts.length; i++) {
          const run = p.parts[i];
          if (p.parts[i-1].type === 'math' && typeof run.text === 'string') {
            const commaBetweenMath = /^\s*,\s*$/.test(run.text) && p.parts[i+1]?.type === 'math';
            if (!commaBetweenMath) run.text = run.text.replace(/^[ \t]*[.,](?![.\d])/, '');
          }
        }
        const line = p.parts.map(run => run.text ?? '\ufffc').join('');
        const label = line.match(/^\s*\(?([a-h])\)\s+/);
        if (label) {
          p.spaceBeforeSubpart = Boolean(previousPart);
          previousPart = label[1];
        } else if (previousPart && !p.bullet) {
          p.marginLeft = Math.max(p.marginLeft || 0, (p.fontSize || 22)*1.4);
        }
        // A label can cross several text runs or occur before a hint. Apply
        // each change to its original characters so maths and font runs survive.
        const offsetByRun = [];
        let offset = 0;
        for (const run of p.parts) {
          offsetByRun.push(offset);
          offset += (run.text ?? '\ufffc').length;
        }
        const candidates = [...line.matchAll(/[ \t]*[[(]\d{1,2}(?:\s+marks?)?[\])]/gi)];
        for (const hit of candidates.reverse()) {
          const start = hit.index, end = start + hit[0].length;
          const after = line.slice(end);
          if (!/marks?/i.test(hit[0]) && !/^[.,;]?\s*$/.test(after)) continue;
          const prefix = line.slice(0,start);
          const test = marks(prefix + hit[0], isPrompt, previousPart);
          const original = (prefix + hit[0]).trimEnd();
          if (test === original) continue;
          // The prefix may contain another allocation. Only its final label
          // belongs to this run interval. Original punctuation follows the hit.
          const label = test.match(/\[\d{1,2} marks?\]$/i);
          const replacement = label ? (start && /^\s/.test(hit[0]) ? ' ' : '') + label[0] : '';
          for (let i=p.parts.length-1; i>=0; --i) {
            const run=p.parts[i], pos=offsetByRun[i];
            if (typeof run.text!=='string' || pos>=end || pos+run.text.length<=start) continue;
            run.text=run.text.slice(0,Math.max(0,start-pos)) + (pos<=start ? replacement : '') + run.text.slice(Math.max(0,end-pos));
          }
        }
      }
      if (shape.transcription) {
        for (const prop of ['tex','printTex']) if (shape.transcription[prop]) shape.transcription[prop] = mathBoundaryPunctuation(marks(shape.transcription[prop], isPrompt));
      }
      for (const p of paras) for (const part of p.parts) if (part.tex) part.tex=ruleDataTables(part.tex);
      if (shape.transcription?.tex) shape.transcription.tex = ruleDataTables(teachingNames(shape.transcription.tex));
      const runs = paras.flatMap(p => p.parts);
      const prompt = paras.map(p => p.parts.map(r => r.text ?? r.tex ?? '').join('')).join(' ').trim();
      const trigger = Object.hasOwn(copy.animation?.triggers || {}, shape.id);
      const caption = prompt || shape.transcription?.tex?.trim() || '';
      const rotation = trigger && /^Rotate through one (degree|radian)$/i.exec(caption);
      const control = rotation || trigger && /^(?:(?:click\s+to(?:\s+start)?|play)\s+)?(?:(?:fro\s*[-–]?\s*)?animation|sketch|plot)$/i.test(caption);
      if (control || shape.cover) {
        const original = deck.sourceCoverLabels ? shape.coverLabel ?? prompt : prompt || shape.coverLabel || '';
        const label = rotation ? 'Animation · '+(rotation[1].toLowerCase()==='degree'?'1°':'1 rad') : control ? (/sketch|plot/i.test(caption) ? 'Sketch' : 'Animation') : cleanLabel(original);
        if (shape.cover) shape.coverLabel = label;
        const maths = !control && runs.some(r => r.type === 'math') && original.replace(/\?|\s/g,'') === prompt.replace(/\?|\s/g,'');
        const size = Math.min(26, Math.max(16, shape.box.h * .62));
        const parts = maths ? runs.filter(r => r.type === 'math' || r.text?.replace(/\?/g,'').trim()).map(r => ({...r, text:r.text?.replace(/\?/g,''),fontSize:size})) : [{type:'text',text:label,fontSize:size}];
        shape.fill = '#d7e9f8';
        shape.line = {color:'#829eb6',width:1};
        shape.text = {insets:[2,0,2,0],anchor:'ctr',wrap:true,paragraphs:[{align:'ctr',fontSize:size,color:'#173b60',parts}]};
        if (control) {
          shape.animationControl = true;
          // The print caption is taken separately from the source shape by the booklet author.
          delete shape.transcription;
        }
      }
      for (const child of shape.children || []) visit(child);
    }
    copy.shapes.forEach(visit);
    return copy;
  }

  function setTitle(element, title) {
    title = title.replace(/^exam[ -]style questions?\s*[.!:]?$/i, 'Exam style question');
    element.replaceChildren();
    for (const fragment of title.split(/(σ²|σ|Σ\s*x²|Σ\s*x|x̄)/g)) {
      const tex = {'σ²':'\\sigma^2','σ':'\\sigma','x̄':'\\bar{x}'}[fragment]
        || (fragment.startsWith('Σ') ? (fragment.endsWith('²') ? '\\sum x^2' : '\\sum x') : '');
      if (!tex) element.append(document.createTextNode(fragment));
      else {
        const math = document.createElement('span');
        root.katex.render(tex, math, {throwOnError:true, trust:false});
        element.append(math);
      }
    }
  }

  function examExample(slide) {
    if (slide.titlePage || /^exercise\b/i.test(slide.title)) return false;
    if (/\b(?:exam(?:ination)?[ -](?:style[ -])?(?:questions?|examples?)|exam[ -]style)\b/i.test(slide.title)) return true;
    if (slide.singlePageExercise) return false;
    function hasExamReference(shape) {
      const text = [shape.transcription?.tex, ...(shape.text?.paragraphs || []).map(p => p.parts.map(r => r.text || '').join(''))].filter(Boolean).join(' ');
      return /\b(?:Edexcel|AQA|OCR)\b.{0,70}(?:\b(?:19|20)\d{2}\b|\bQ\s*\d)/i.test(text)
        || (shape.children || []).some(hasExamReference);
    }
    return (slide.shapes || []).some(hasExamReference);
  }

  function updateToolbar(slide, total, number = slide.sourceSlide) {
    root.LuisaCurrentSlide = () => slide;
    const heading = document.getElementById('lesson-title');
    const extension = slide.extension || /^Extension\b/i.test(slide.title);
    heading.classList.toggle('extension', Boolean(extension));
    const exam = !extension && examExample(slide);
    if (exam) setTitle(heading, 'Exam style question');
    else if (slide.titleTex) root.katex.render(slide.titleTex, heading, {throwOnError:true,trust:false});
    else setTitle(heading, slide.title);
    heading.title = slide.title;
    root.dispatchEvent(new CustomEvent('luisa-slide', {detail: Number(number)}));
    document.getElementById('slide-number').textContent = number;
    document.getElementById('compact-slide').textContent = `${number} / ${total}`;
    document.getElementById('slide-select').title = slide.title;
  }

  function bookletUrl(value) {
    const url = new URL(value, document.baseURI);
    const names = {"resources/pure-year-1/v11/booklets/chapter-01.pdf": "resources/pure-year-1/v11/booklets/Pure1_Ch01_Algebraic_Expressions.pdf", "resources/pure-year-1/v11/booklets/chapter-02.pdf": "resources/pure-year-1/v11/booklets/Pure1_Ch02_Quadratics.pdf", "resources/pure-year-1/v11/booklets/chapter-03.pdf": "resources/pure-year-1/v11/booklets/Pure1_Ch03_Equations_And_Inequalities.pdf", "resources/pure-year-1/v11/booklets/chapter-04.pdf": "resources/pure-year-1/v11/booklets/Pure1_Ch04_Graphs_And_Transformations.pdf", "resources/pure-year-1/v11/booklets/chapter-05.pdf": "resources/pure-year-1/v11/booklets/Pure1_Ch05_Straight_Line_Graphs.pdf", "resources/pure-year-1/v11/booklets/chapter-06.pdf": "resources/pure-year-1/v11/booklets/Pure1_Ch06_Circles.pdf", "resources/pure-year-1/v11/booklets/chapter-07.pdf": "resources/pure-year-1/v11/booklets/Pure1_Ch07_Algebraic_Methods.pdf", "resources/pure-year-1/v11/booklets/chapter-08.pdf": "resources/pure-year-1/v11/booklets/Pure1_Ch08_The_Binomial_Expansion.pdf", "resources/pure-year-1/v11/booklets/chapter-09.pdf": "resources/pure-year-1/v11/booklets/Pure1_Ch09_Trigonometric_Ratios.pdf", "resources/pure-year-1/v11/booklets/chapter-10.pdf": "resources/pure-year-1/v11/booklets/Pure1_Ch10_Trigonometric_Identities_And_Equations.pdf", "resources/pure-year-1/v11/booklets/chapter-11.pdf": "resources/pure-year-1/v11/booklets/Pure1_Ch11_Vectors.pdf", "resources/pure-year-1/v11/booklets/chapter-12.pdf": "resources/pure-year-1/v11/booklets/Pure1_Ch12_Differentiation.pdf", "resources/pure-year-1/v11/booklets/chapter-13.pdf": "resources/pure-year-1/v11/booklets/Pure1_Ch13_Integration.pdf", "resources/pure-year-1/v11/booklets/chapter-14.pdf": "resources/pure-year-1/v11/booklets/Pure1_Ch14_Exponentials_And_Logarithms.pdf", "resources/pure-year-2/v12/booklets/chapter-01.pdf": "resources/pure-year-2/v12/booklets/Pure2_Ch01_Algebraic_Methods.pdf", "resources/pure-year-2/v12/booklets/chapter-02.pdf": "resources/pure-year-2/v12/booklets/Pure2_Ch02_Functions_And_Graphs.pdf", "resources/pure-year-2/v12/booklets/chapter-03.pdf": "resources/pure-year-2/v12/booklets/Pure2_Ch03_Sequences_And_Series.pdf", "resources/pure-year-2/v12/booklets/chapter-04.pdf": "resources/pure-year-2/v12/booklets/Pure2_Ch04_Binomial_Expansion.pdf", "resources/pure-year-2/v12/booklets/chapter-05.pdf": "resources/pure-year-2/v12/booklets/Pure2_Ch05_Radians.pdf", "resources/pure-year-2/v12/booklets/chapter-06.pdf": "resources/pure-year-2/v12/booklets/Pure2_Ch06_Trigonometric_Functions.pdf", "resources/pure-year-2/v12/booklets/chapter-07.pdf": "resources/pure-year-2/v12/booklets/Pure2_Ch07_Trigonometry_And_Modelling.pdf", "resources/teaching/v003/pure-year-2/booklets/chapter-08.pdf": "resources/teaching/v003/pure-year-2/booklets/Pure2_Ch08_Parametric_Equations.pdf", "resources/pure-year-2/v12/booklets/chapter-09.pdf": "resources/pure-year-2/v12/booklets/Pure2_Ch09_Differentiation.pdf", "resources/pure-year-2/v12/booklets/chapter-10.pdf": "resources/pure-year-2/v12/booklets/Pure2_Ch10_Numerical_Methods.pdf", "resources/pure-year-2/v12/booklets/chapter-11.pdf": "resources/pure-year-2/v12/booklets/Pure2_Ch11_Integration.pdf", "resources/teaching/v003/pure-year-2/booklets/chapter-12.pdf": "resources/teaching/v003/pure-year-2/booklets/Pure2_Ch12_Vectors.pdf", "resources/teaching/v003/applied-year-1/booklets/chapter-01.pdf": "resources/teaching/v003/applied-year-1/booklets/Statistics1_Ch01_Data_Collection.pdf", "resources/teaching/v003/applied-year-1/booklets/chapter-02.pdf": "resources/teaching/v003/applied-year-1/booklets/Statistics1_Ch02_Measures_Of_Location_And_Spread.pdf", "resources/teaching/v003/applied-year-1/booklets/chapter-03.pdf": "resources/teaching/v003/applied-year-1/booklets/Statistics1_Ch03_Representations_Of_Data.pdf", "resources/teaching/v003/applied-year-1/booklets/chapter-04.pdf": "resources/teaching/v003/applied-year-1/booklets/Statistics1_Ch04_Correlation.pdf", "resources/teaching/v003/applied-year-1/booklets/chapter-05.pdf": "resources/teaching/v003/applied-year-1/booklets/Statistics1_Ch05_Probability.pdf", "resources/teaching/v003/applied-year-1/booklets/chapter-06.pdf": "resources/teaching/v003/applied-year-1/booklets/Statistics1_Ch06_Statistical_Distributions.pdf", "resources/teaching/v003/applied-year-1/booklets/chapter-07.pdf": "resources/teaching/v003/applied-year-1/booklets/Statistics1_Ch07_Hypothesis_Testing.pdf", "resources/teaching/v003/applied-year-1/booklets/chapter-08.pdf": "resources/teaching/v003/applied-year-1/booklets/Mechanics1_Ch08_Modelling_In_Mechanics.pdf", "resources/teaching/v003/applied-year-1/booklets/chapter-09.pdf": "resources/teaching/v003/applied-year-1/booklets/Mechanics1_Ch09_Constant_Acceleration.pdf", "resources/teaching/v003/applied-year-1/booklets/chapter-10.pdf": "resources/teaching/v003/applied-year-1/booklets/Mechanics1_Ch10_Forces_And_Motion.pdf", "resources/teaching/v003/applied-year-1/booklets/chapter-11.pdf": "resources/teaching/v003/applied-year-1/booklets/Mechanics1_Ch11_Variable_Acceleration.pdf", "resources/teaching/v003/applied-year-2/booklets/chapter-01.pdf": "resources/teaching/v003/applied-year-2/booklets/Statistics2_Ch01_Regression_Correlation_And_Hypothesis_Testing.pdf", "resources/teaching/v003/applied-year-2/booklets/chapter-02.pdf": "resources/teaching/v003/applied-year-2/booklets/Statistics2_Ch02_Conditional_Probability.pdf", "resources/teaching/v003/applied-year-2/booklets/chapter-03.pdf": "resources/teaching/v003/applied-year-2/booklets/Statistics2_Ch03_The_Normal_Distribution.pdf", "resources/teaching/v003/applied-year-2/booklets/chapter-04.pdf": "resources/teaching/v003/applied-year-2/booklets/Mechanics2_Ch04_Moments.pdf", "resources/teaching/v003/applied-year-2/booklets/chapter-05.pdf": "resources/teaching/v003/applied-year-2/booklets/Mechanics2_Ch05_Forces_And_Friction.pdf", "resources/teaching/v003/applied-year-2/booklets/chapter-06.pdf": "resources/teaching/v003/applied-year-2/booklets/Mechanics2_Ch06_Projectiles.pdf", "resources/teaching/v003/applied-year-2/booklets/chapter-07.pdf": "resources/teaching/v003/applied-year-2/booklets/Mechanics2_Ch07_Applications_Of_Forces.pdf", "resources/teaching/v003/applied-year-2/booklets/chapter-08.pdf": "resources/teaching/v003/applied-year-2/booklets/Mechanics2_Ch08_Further_Kinematics.pdf", "resources/teaching/v003/core-pure-1/booklets/chapter-01.pdf": "resources/teaching/v003/core-pure-1/booklets/CorePure1_Ch01_Complex_Numbers.pdf", "resources/teaching/v003/core-pure-1/booklets/chapter-02.pdf": "resources/teaching/v003/core-pure-1/booklets/CorePure1_Ch02_Argand_Diagrams.pdf", "resources/teaching/v003/core-pure-1/booklets/chapter-03.pdf": "resources/teaching/v003/core-pure-1/booklets/CorePure1_Ch03_Series.pdf", "resources/teaching/v003/core-pure-1/booklets/chapter-04.pdf": "resources/teaching/v003/core-pure-1/booklets/CorePure1_Ch04_Roots_Of_Polynomials.pdf", "resources/teaching/v003/core-pure-1/booklets/chapter-05.pdf": "resources/teaching/v003/core-pure-1/booklets/CorePure1_Ch05_Volumes_Of_Revolution.pdf", "resources/teaching/v003/core-pure-1/booklets/chapter-06.pdf": "resources/teaching/v003/core-pure-1/booklets/CorePure1_Ch06_Matrices.pdf", "resources/teaching/v003/core-pure-1/booklets/chapter-07.pdf": "resources/teaching/v003/core-pure-1/booklets/CorePure1_Ch07_Linear_Transformations.pdf", "resources/teaching/v003/core-pure-1/booklets/chapter-08.pdf": "resources/teaching/v003/core-pure-1/booklets/CorePure1_Ch08_Proof_By_Induction.pdf", "resources/teaching/v003/core-pure-1/booklets/chapter-09.pdf": "resources/teaching/v003/core-pure-1/booklets/CorePure1_Ch09_Vectors.pdf", "resources/teaching/v003/core-pure-2/booklets/chapter-01.pdf": "resources/teaching/v003/core-pure-2/booklets/CorePure2_Ch01_Complex_Numbers.pdf", "resources/teaching/v003/core-pure-2/booklets/chapter-02.pdf": "resources/teaching/v003/core-pure-2/booklets/CorePure2_Ch02_Series.pdf", "resources/teaching/v003/core-pure-2/booklets/chapter-03.pdf": "resources/teaching/v003/core-pure-2/booklets/CorePure2_Ch03_Methods_In_Calculus.pdf", "resources/teaching/v003/core-pure-2/booklets/chapter-04.pdf": "resources/teaching/v003/core-pure-2/booklets/CorePure2_Ch04_Volumes_Of_Revolution.pdf", "resources/teaching/v003/core-pure-2/booklets/chapter-05.pdf": "resources/teaching/v003/core-pure-2/booklets/CorePure2_Ch05_Polar_Coordinates.pdf", "resources/teaching/v003/core-pure-2/booklets/chapter-06.pdf": "resources/teaching/v003/core-pure-2/booklets/CorePure2_Ch06_Hyperbolic_Functions.pdf", "resources/teaching/v003/core-pure-2/booklets/chapter-07.pdf": "resources/teaching/v003/core-pure-2/booklets/CorePure2_Ch07_Methods_In_Differential_Equations.pdf", "resources/teaching/v003/core-pure-2/booklets/chapter-08.pdf": "resources/teaching/v003/core-pure-2/booklets/CorePure2_Ch08_Modelling_With_Differential_Equations.pdf"};
    for (const [oldPath,newPath] of Object.entries(names)) {
      if (url.pathname.endsWith("/"+oldPath)) {
        url.pathname = url.pathname.slice(0,-oldPath.length)+newPath;
        break;
      }
    }
    return url.href;
  }

  function setChapterDocuments(value) {
    const booklet = bookletUrl(value);
    document.getElementById('booklet-chapter').href = booklet;
    const link = document.getElementById('chapter-solutions');
    const chapter = Object.values(root.LUISA_TEACHING).flatMap(book => book.chapters)
      .find(item => new URL(item.booklet, document.baseURI).href === booklet);
    link.hidden = !chapter?.solutions;
    if (chapter?.solutions) link.href = chapter.solutions;
    else link.removeAttribute('href');
    return chapter?.solutions;
  }

  function workedPanelUrl(resource, chapterResource, panel, base) {
    if (!resource || !chapterResource) return resource || '';
    const url = new URL(resource, base);
    const chapter = new URL(chapterResource, base);
    if (url.origin !== chapter.origin || url.pathname !== chapter.pathname) return resource;
    const sheet = Math.ceil(panel / 2);
    // ADA's PDF wrapper reads the query. Native PDF viewers read the fragment.
    url.searchParams.set('page', String(sheet));
    url.hash = 'page=' + sheet;
    return url.href;
  }

  // Text fitting measures the initial board before a pupil reveals any answers.
  // A font first requested by a hidden formula must already have its final metrics.
  async function loadBoardFonts() {
    const faces = [...document.fonts].filter(face =>
      /^(?:Lesson|KaTeX_)/.test(face.family.replace(/["']/g, ''))
    );
    await Promise.allSettled(faces.map(face => face.load()));
    await document.fonts.ready;
  }

  // A browser-history restore can revive an iframe with its edited construction.
  root.addEventListener?.('pageshow', event => {
    if (!event.persisted) return;
    for (const frame of document.querySelectorAll('iframe[src^="https://www.geogebra.org/"]')) {
      frame.contentWindow.location.replace(frame.src);
    }
  });

  const api = {loadBoardFonts,examExample,formatSubparts,markPolicy,prepare,setTitle,updateToolbar,bookletUrl,setChapterDocuments,workedPanelUrl};
  if (typeof module !== 'undefined') module.exports = api;
  root.LUISA_CONTROLS = api;
})(typeof window === 'undefined' ? globalThis : window);
