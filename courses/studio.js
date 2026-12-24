/* Classroom viewer and matched print layouts. Solutions arrive only in the
   authenticated lesson pack. No answer data is saved in the browser. */
(() => {
  'use strict';
  const $ = s => document.querySelector(s), main = $('main');
  const topic = window.TOPIC || JSON.parse($('#topic-data').textContent), year = document.documentElement.dataset.year;
  const {groupKey, classCode} = window.IGCSE_ACCESS;
  const key = 'luisa-inquiry-v1:' + groupKey(year) + ':' + topic.key;
  const slides = [], cache = new Map();
  const escape = t => String(t).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
  function fmt(s) {
    if (typeof s !== 'string') throw Error('Invalid mathematical text');
    if (cache.has(s)) return cache.get(s);
    const html = s.split(/(<svg\b[\s\S]*?<\/svg>|\$[^$]+\$)/g).map(x =>
      x.startsWith('<svg') ? x : x.startsWith('$') ?
        katex.renderToString(x.slice(1,-1), {output:'html',strict:'ignore',trust:false,throwOnError:true})
        : escape(x).replaceAll('\n','<br>')).join('');
    cache.set(s,html);
    return html;
  }
  const final = line => Array.isArray(line) ? line[1] : line;
  const working = line => Array.isArray(line) ? line[0] : line;
  // A slot before an illustration can request a formula or a drawing.
  // Keep every original SVG element and add only the new ink. A shaded
  // region authored underneath the grid must stay underneath it.
  const layers=new Map();
  function annotate(original,solution){
    const id=original+'\n'+solution;
    if(layers.has(id))return layers.get(id);
    const read=art=>new DOMParser().parseFromString(art,'image/svg+xml').documentElement;
    const source=read(original),result=read(solution);
    if(source.localName!=='svg'||result.localName!=='svg'||source.getAttribute('viewBox')!==result.getAttribute('viewBox'))throw Error('Mismatched diagram');
    const given=new Set(Array.from(source.children,child=>child.outerHTML));
    const base=source.firstElementChild;
    let behind=true;
    for(const child of Array.from(result.children)){
      if(given.has(child.outerHTML)){behind=false;continue}
      source.insertBefore(child,behind?base:null);
    }
    const art=source.outerHTML;
    layers.set(id,art);
    return art;
  }
  function diceTable(prompt,n){
    const [question,a,b]=prompt.split('\n');
    const table=(raw,mark,symbol)=>{
      let i=0;
      return fmt(raw.replace(/\\quad/g,()=>{
        const row=1+Math.floor(i/6),col=1+i++%6;
        return mark(row,col)?symbol:'\\phantom{'+symbol+'}';
      }));
    };
    const ticks='\\color{#087572}{\\checkmark}',crosses='\\color{#ab2431}{\\times}';
    return fmt(question)+'<div class="dice-tables">'+
      '<div>'+table(a,(x,y)=>n>=1&&x!==4&&y!==4,ticks)+'<div class="answer">'+(n>=1?'(a) '+fmt('$25/36$'):'&nbsp;')+'</div></div>'+
      '<div>'+table(b,(x,y)=>n>=2&&x+y===11,crosses)+'<div class="answer">'+(n>=3?'(b) '+fmt('$17/18$'):'&nbsp;')+'</div></div></div>';
  }
  function dicePrompt(q){
    return topic.key==='9-58'&&q[0].startsWith('Two fair, six-sided dice are thrown.')&&q[0].includes('\\begin{array}');
  }
  function problem(q,n) {
    const entries=q.slice(1,n+1).filter(Array.isArray);
    return fmt(q[0]).replace(/\[\[(\d+)\]\](\s*<svg\b[\s\S]*?<\/svg>)?/g,(_,i,diagram='')=>{
      if(!entries[i])return diagram||'<span class="slot"></span>';
      const ink=fmt(final(entries[i]));
      if(diagram&&ink.startsWith('<svg'))return annotate(diagram.trim(),ink);
      return '<span class="answer">'+ink+'</span>'+diagram;
    }).replace(/<g data-phase="([0-9]+)">(.*?)<\/g>/g,(_,i,s)=>n>=Number(i)?s:'');
  }
  function answer(q,n) {
    return n === q.length-1 && (!q[0].includes('[[') || !Array.isArray(q.at(-1))) ? '<div class="answer">'+fmt(final(q.at(-1)))+'</div>' : '';
  }
  function steps(q,n) {
    return q.slice(1,n+1).map((line,i) => '<div class="step'+(i===q.length-2?' answer':'')+'">'+fmt(working(line))+'</div>').join('');
  }
  function noteLine(line, on, paper) {
    const [hint,text] = Array.isArray(line) ? line : ['',line];
    return '<div class="note">'+(hint?'<b>'+fmt(hint)+'</b> ':'')+(on?fmt(text):paper?'<span class="rule"></span>':'')+'</div>';
  }
  function colour(p,i) {
    return p.kind==='Topic revision' ? 'navy' : ['rose','gold','green'][Math.min(2,Math.floor(3*(p.start+i)/p.total))];
  }
  function box(p,i,n,active=false,print=false) {
    const q=p.qs[i], index=p.start+i+1;
    const dice=!print&&dicePrompt(q);
    const histogram=!print&&topic.key==='10-26'&&q[0].startsWith('4. This histogram shows');
    let content=dice?diceTable(q[0],n):problem(q,n);
    if(histogram){
      if(n>=1)content=content.replace(' (b) ',' <strong class="answer">3.1</strong> (b) ');
      if(n>=2)content=content.replace(' (c) ',' <strong class="answer">31 calls</strong> (c) ');
    }
    return '<div class="box '+colour(p,i)+(active?' active':'')+'" '+(print?'':'tabindex="0" role="button" data-q="'+i+'" aria-label="Question '+index+'"')+'><b class="num">'+(p.singleLabel?'':index)+'</b><div class="question">'+content+
      (print && n ? steps(q,n) : dice?'':answer(q,n))+'</div></div>';
  }

  const noteText=t=>Array.isArray(t)?'<strong>'+fmt(t[0])+'</strong> '+fmt(t[1]):fmt(t);
  function teachTest(d,n){
    const count=d.notes.length;
    if(d.mode==='bearing'){
      const face='<div class="stage-label">From A</div><div class="challenge">'+fmt(d.lead)+'</div><div class="picture">'+d.art[Math.min(3,n)]+'</div>';
      return '<section class="discovery teaching"><div class="experiment fit">'+face+'</div><div class="reasoning fit"><div class="stage-label">The three rules</div><ol class="teach-list">'+d.notes.map((r,i)=>'<li><span><strong>'+fmt(r[0])+'</strong>'+(n>i?' '+fmt(r[1]):'')+'</span></li>').join('')+'</ol>'+d.reasons.map((r,i)=>n<=count+i?'':i===2?'<div class="takeaway"><div>'+fmt(r)+'</div></div>':'<div class="reason">'+fmt(r)+'</div>').join('')+'</div></section>';
    }
    const question='<div class="stage-label">Predict</div><div class="challenge">'+fmt(d.lead)+'</div>';
    const notes=d.notes.map((t,i)=>'<li class="'+(i>=n-d.reasons.length?'pending':'')+'"><span>'+noteText(t)+'</span></li>').join('');
    return '<section class="discovery teaching"><div class="experiment fit">'+question+reasonRows(d,n)+'</div><div class="reasoning fit"><div class="stage-label">Key ideas</div><ol class="teach-list">'+notes+'</ol></div></section>';
  }
  // A calculation and its reason advance together. The same sequence is
  // printed ahead of the summary, with an empty row for each pupil step.
  const workedChecks={
    "10-11": {
      "Lengths, areas and volumes": ["100\\times100", "100^2\\times100", "10^4,\\ 10^6"],
      "Speed and average speed": ["60/60,\\ 60/30", "1+2=3", "120/3=40"],
      "Density and pressure": ["\\text{Mass and volume}", "\\text{Force per area}", "\\text{Pressure rises}"]
    },
    "10-14": {
      "Prisms and cylinders": ["\\tfrac12\\times6\\times4", "A=12", "V=12\\times10"],
      "Cones and spheres": ["3V_{\\rm cone}=V_{\\rm cyl}", "V_{\\rm cyl}=\\pi r^2h", "V_{\\rm cone}=\\tfrac13\\pi r^2h"],
      "Adding exposed faces": ["6+6=12", "1+1=2", "12-2=10"]
    },
    "10-16": {
      "The original is 100%": ["50-40=10", "10/40,\\ 10/50", "25\\%,\\ 20\\%"],
      "Recovering the starting value": ["72\\div9=8", "10\\times8=80", "80-8=72"],
      "Repeated change": ["100\\times1.1", "110+11", "100(1.1)^2"]
    },
    "10-19": {
      "One list, four descriptions": ["3\\to3", "80-8=72", "78-6=72"],
      "Combining groups": ["3(10),\\ 7(20)", "170/10", "17"],
      "Values and frequencies": ["2+5=7", "2(1)+5(4)", "22/7"],
      "Grouped data": ["6(11),\\ 6(19)", "(10+20)/2", "6(15)=90"]
    },
    "10-21": {
      "Choosing factors": ["(-2)(-5)=10", "-2x-5x", "(x-2)(x-5)"],
      "Using the zero product rule": ["x=0", "x-4=0", "x\\in\\{0,4\\}"],
      "Rearranging and modelling": ["x(x+3)=40", "(x+8)(x-5)=0", "5\\times8=40"]
    },
    "10-26": {
      "Plotting unequal classes": ["wh=20", "20/5,\\ 20/10", "4:2=2:1"],
      "Estimates inside a bar": ["25-20=5", "5/15=1/3", "30/3=10"]
    },
    "10-28": {
      "What belongs in a set?": ["2,\\ 3", "\\{2,3\\}", "\\lvert\\{2,3\\}\\rvert=2"],
      "One region per person": ["15+14=29", "29>24", "29-24=5"],
      "Defining sets with conditions": ["x\\in\\mathbb Z", "x\\in\\mathbb R", "x^2<5"]
    },
    "10-31": {
      "Place value and percentages": ["45/1000", "0.045\\times100", "4.5\\%"],
      "The repeating block": ["10x=2.\\overline{72}", "100x=27.\\overline{27}", "99x=27"],
      "When the repeat starts later": ["x=0.1\\overline6", "100x-10x", "x=15/90"]
    },
    "10-33": {
      "Working exactly": ["\\sqrt{25}=5", "3+4=7", "5\\ne7"],
      "Expanding brackets": ["-3\\sqrt5+3\\sqrt5", "9-5", "4"],
      "Rationalising a denominator": ["(2-\\sqrt3)/(2-\\sqrt3)", "2^2-(\\sqrt3)^2", "2-\\sqrt3"]
    },
    "10-37": {
      "Estimating before calculating": ["4.070\\times10^{-3}", "4,0,7,0", "4.1\\times10^{-3}"],
      "What could the measurement be?": ["3.2-0.05", "3.2+0.05", "[3.15,3.25)"],
      "Combining positive measurements": ["d/t", "10/2=5", "d/t<5"]
    },
    "10-39": {
      "A constant ratio": ["(1,5),\\ (2,8)", "5/1\\ne8/2", "y(0)=2"],
      "Powers and roots": ["y=k\\sqrt x", "k\\sqrt{9x}", "3k\\sqrt x"],
      "A constant product": ["4\\times18=72", "6t=72", "t=12"]
    },
    "10-41": {
      "Factorising non-monic quadratics": ["2x^2,\\ 3", "2x+3x", "6x+x"],
      "Completing the square": ["(x+3)^2", "3^2=9", "(x+3)^2-9"],
      "Using the quadratic formula": ["-b=3", "9+8=17", "\\frac{3\\pm\\sqrt{17}}4"],
      "Plotting a quadratic": ["x=2", "2+2=4", "(4-2)^2-4"]
    },
    "10-45": {
      "Splitting an ordered list": ["3+3=6", "7,\\ 9", "(7+9)/2"],
      "Running totals": ["17\\to29", "29-17", "17+12=29"],
      "Plotting cumulative frequency": ["75\\%", "0.75(80)=60", "Q_3"]
    },
    "10-48": {
      "Plotting and reading a line": ["(4,2),\\ (4,7)", "\\text{Run}=0", "x=4"],
      "Equal gradients": ["2y=6x-8", "y=3x-4", "1-(-4)=5"],
      "Negative reciprocals": ["(3,2)", "(-2,3)", "\\tfrac23(-\\tfrac32)=-1"]
    },
    "10-52": {
      "Building two equations": ["2p+r=7,\\ p+r=4", "p=7-4", "r=4-3"],
      "One point on both lines": ["5\\ne6", "2x+1=8-x", "(7/3,17/3)"]
    },
    "10-55": {
      "How many terms?": ["(67-7)/5", "12+1", "13\\times37"],
      "Working backwards": ["1+l", "145/5=29", "29-1=28"]
    },
    "10-58": {
      "A quadratic from a rectangle": ["w(w+2)=48", "(w+8)(w-6)", "6\\times8"],
      "Volume, density and units": ["8\\ \\mathrm{g/cm^3}", "250(8)=2000", "2000\\ \\mathrm g=2\\ \\mathrm{kg}"],
      "The missing group": ["180-76", "12-4", "104/8=13"]
    },
    "10-62": {
      "Restricting the sample space": ["12", "5", "5/12"],
      "Trees without replacement": ["\\tfrac23\\times\\tfrac12", "\\tfrac13\\times\\tfrac22", "\\tfrac13+\\tfrac13"]
    },
    "10-7": {
      "Marking the solution set": ["2<3", "2.9,\\ 2.99,\\ldots", "x<3"],
      "Isolating the variable": ["0<6", "-6<2x", "x>-3"],
      "Two conditions at once": ["-4<2x\\le6", "-2<x\\le3", "(-2,3]"]
    },
    "10-9": {
      "Choosing a ratio": ["h/10", "\\sin30^\\circ=1/2", "h=5"],
      "Finding the angle": ["4/5=0.8", "\\tan\\theta=0.8", "\\theta\\approx38.7^\\circ"],
      "Three-figure bearings": ["3,\\ 4", "\\tan\\theta=3/4", "037^\\circ"],
      "Looking up and down": ["\\text{Two horizontals}", "\\text{Alternate angles}", "25^\\circ"]
    },
    "11-11": {
      "Horizontal and vertical boundaries": ["2\\ngtr2", "3>2", "y>2"],
      "Oblique lines and common regions": ["2(3)+0=6", "2(0)+0\\le6", "2x+y\\le6"]
    },
    "11-13": {
      "Squares and intervals": ["(-4)^2=16", "x=\\pm3", "\\lvert x\\rvert>3"],
      "Find the critical values": ["-3,\\ 2", "+,\\ -,\\ +", "[-3,2]"],
      "Compare expressions": ["x^2-2x-3<0", "(x-3)(x+1)<0", "-1<x<3"]
    },
    "11-14": {
      "Factor before cancelling": ["(x-3)(x+3)", "x\\ne3", "(3,6)\\ \\text{excluded}"],
      "Multiply and divide": ["x\\ne0", "\\tfrac x2\\times\\tfrac3x", "3/2"],
      "Add and subtract": ["x(x+1)", "(x+1)+x", "\\frac{2x+1}{x(x+1)}"],
      "Clear denominators": ["x\\ne2", "x+2=4", "x=2\\ \\text{excluded}"]
    },
    "11-15": {
      "Substitution": ["3+2x,\\ 7+x", "x=4", "(4,11)"],
      "Substitute into a quadratic": ["x^2=x+2", "(x-2)(x+1)=0", "(2,4),\\ (-1,1)"],
      "Lines, circles and curves": ["x^2+25=25", "x^2=0", "(0,5)"]
    },
    "11-16": {
      "Collect and factor": ["ax-cx=d-b", "x(a-c)=d-b", "\\frac{d-b}{a-c}"],
      "A subject in the denominator": ["x\\ne-2", "x+2=3/y", "y\\ne0"]
    },
    "11-23": {
      "The tangent and the power rule": ["2xh+h^2", "2x+h", "2x"],
      "Sums, products and target gradients": ["3x^2", "3x^2=12", "(2,8),\\ (-2,-8)"],
      "Stationary points and sketching": ["3x^2=0", "3x^2>0\\ (x\\ne0)", "(0,0)"],
      "Rates of change and motion": ["10/2=5", "v=2t+3", "v(2)=7"]
    },
    "11-28": {
      "Diameters and cyclic quadrilaterals": ["78^\\circ,\\ 96^\\circ", "360^\\circ/2", "180^\\circ-78^\\circ"],
      "Angles from a chord": ["\\text{Same arc}", "\\text{Opposite angles}", "90^\\circ+90^\\circ"],
      "Tangents and equal chords": ["OA\\perp PA", "OP,\\ OA=OB", "PA=PB"],
      "Products of lengths": ["\\text{Similar triangles}", "3(8)=4PD", "PD=6"]
    },
    "11-30": {
      "Time and average speed": ["60+20=80", "400/80", "5\\times3.6=18"],
      "Distance from the start": ["3-8=-5", "-5/1", "5\\ \\mathrm{km/h}"],
      "Speed against time": ["4(3)=12", "\\tfrac12(3)(6)=9", "12+9=21"],
      "Curves and estimates": ["2\\le t\\le6", "t=4", "\\Delta v/\\Delta t"]
    },
    "11-32": {
      "Bisect lines and angles": ["PA=PB", "r=AB/2", "r>AB/2"],
      "Construct a triangle": ["3+4=7", "7<8", "3+4<8"],
      "Two triangles and four sides": ["\\text{Ray}", "\\text{Circle}", "\\text{Two intersections}"],
      "Scale drawings": ["PA=PB", "200\\,000/50\\,000", "PC=4\\ \\mathrm{cm}"]
    },
    "11-36": {
      "Inputs and outputs": ["3^2=9", "(-3)^2=9", "f(3)=f(-3)"],
      "Composition": ["f(g(4))", "g(f(4))", "14\\ne11"],
      "Inverse functions": ["y=3x-6", "3x=y+6", "f^{-1}(x)=(x+6)/3"],
      "Domain and range": ["(x-2)^2\\ge0", "y(2)=1", "y\\ge1"]
    },
    "11-38": {
      "Shapes and intercepts": ["x=0", "y=0", "xy=1"],
      "The intersection method": ["(3-3)^2=0", "(x-3)^2\\ge0", "(3,0)"],
      "Sine and cosine": ["\\cos0^\\circ=1", "\\sin0^\\circ=0", "\\sin90^\\circ=1"],
      "Translations and reflections": ["f(3)=5", "x+2=3", "(1,5)"],
      "Horizontal and vertical stretches": ["2\\sin90^\\circ", "\\sin180^\\circ", "2\\ne0"]
    },
    "11-41": {
      "From one point to another": ["(1-4,3+2)", "(4-1,-2-3)", "(-3,5)"],
      "Bearing of a vector": ["(-4,3)", "\\tan\\theta=4/3", "360^\\circ-53.13^\\circ"],
      "Vector algebra and parallelism": ["6/(-2)", "-9/3", "-3(-2,3)"],
      "Prove a straight line": ["\\text{Parallel lines}", "\\overrightarrow{AB}=2\\overrightarrow{BC}", "\\text{Common point B}"]
    },
    "11-43": {
      "Show an identity or a bound": ["n=1,\\ldots,10", "\\tfrac14<\\tfrac12", "n(n-1)\\ge0"],
      "Consecutive integers and factors": ["(n-2)+(n+2)", "(n-1)+(n+1)", "5n"],
      "Odd and even integers": ["(2a+1)(2b+1)", "4ab+2a+2b+1", "2(2ab+a+b)+1"]
    },
    "11-47": {
      "Common factors and restrictions": ["x(x-1)", "x\\ne0", "(0,-1)\\ \\text{excluded}"],
      "The subject on both sides": ["y(x-3)=2x+1", "x(y-2)=3y+1", "y\\ne2"],
      "Proof by factorisation": ["(n+1)^2-n^2", "(n+1-n)(2n+1)", "2n+1"]
    },
    "11-50": {
      "Two sides and the included angle": ["h\\le6", "\\tfrac12(10)(6)", "A\\le30"],
      "Chords, arcs and sectors": ["\\pi(6^2)/4", "\\tfrac12(6)(6)", "9\\pi-18"],
      "From a triangle to a solid": ["l^2=3^2+4^2", "l=5", "\\pi(3)(5)"]
    },
    "11-53": {
      "Area as a count": ["8\\times3", "5\\times4", "24-20=4"],
      "Conditions and overlaps": ["7/15", "7/12", "7/15<7/12"],
      "Without replacement": ["\\tfrac46\\times\\tfrac25", "\\tfrac26\\times\\tfrac45", "16/30"]
    },
    "11-56": {
      "Order of composition": ["(x+1)^2,\\ x^2+1", "2x=0", "x=0"],
      "Stationary points": ["2x-6=0", "(x-3)^2-5", "(3,-5)"],
      "Displacement, velocity and acceleration": ["2t-6=0", "a=2", "t=3"]
    },
    "11-59": {
      "Displacement between two points": ["(4,6)-(1,2)", "(-2,1)+(3,4)", "(3,4)"],
      "Dividing a segment": ["2+3=5", "\\tfrac25(10,5)", "(5,4)"],
      "The perpendicular bisector": ["0/6", "(4,3)", "x=4"]
    },
    "11-9": {
      "Obtuse angles and the cosine rule": ["5^2+8^2", "-80\\cos120^\\circ", "89+40=129"],
      "The sine rule and two possible angles": ["\\sin^{-1}(0.6)", "180^\\circ-36.87^\\circ", "36.87^\\circ,\\ 143.13^\\circ"],
      "Area and mixed problems": ["\\tfrac12(4)(7)", "\\sin30^\\circ=\\sin150^\\circ", "14/2=7"],
      "Bearings": ["065^\\circ+180^\\circ", "245^\\circ-140^\\circ", "105^\\circ"],
      "Angles in three dimensions": ["\\sqrt{6^2+8^2}", "5/10", "\\tan^{-1}(0.5)"]
    },
    "9-11": {
      "The longest side": ["8^2", "5^2+6^2", "64\\ne61"],
      "A shorter side": ["13^2-5^2", "144", "\\sqrt{144}=12"]
    },
    "9-13": {
      "Choosing a ratio": ["3/4", "\\sqrt{3^2+4^2}", "3/5"]
    },
    "9-15": {
      "Like terms and formulae": ["3(2)+2(1)", "5(2)(1)", "8\\ne10"],
      "Substitution": ["-(-3)^2", "(-(-3))^2", "-9\\ne9"],
      "Expanding brackets": ["-2(x-3)", "-2x+6", "5-2x+6"]
    },
    "9-19": {
      "Balance the equation": ["3x+1=10", "6x+2=10", "6x+2=20"],
      "Form an equation": ["0,\\ 1", "3(x+2)=3x+6", "\\text{All inputs}"]
    },
    "9-21": {
      "Undo operations in reverse": ["y=10", "2(-1)+6=4", "x=(y-6)/2"],
      "Fractions and powers": ["r^2=A/\\pi", "r^2=9", "r=3"]
    },
    "9-23": {
      "Angles and parallel lines": ["68^\\circ,\\ 72^\\circ", "68^\\circ\\ne72^\\circ", "\\text{Not parallel}"],
      "Angles in polygons": ["4(180^\\circ)", "720^\\circ-600^\\circ", "120^\\circ"],
      "Perimeter and area": ["8,\\ 3", "8\\times3", "24"],
      "Congruence, symmetry and solids": ["3,\\ 5", "180^\\circ", "\\text{Two axes}"]
    },
    "9-26": {
      "Position and membership": ["4n+1=63", "n=62/4", "61<63<65"],
      "Finding the rule": ["8+5(0)", "n-1", "5n+3"]
    },
    "9-31": {
      "Sharing a quantity": ["2+3=5", "60/5=12", "2(12)=24"],
      "Combining and changing ratios": ["2:3,\\ 4:5", "8:12,\\ 12:15", "8:15"],
      "Percentage multipliers": ["100-30", "80(70/100)", "0.7(80)=56"]
    },
    "9-33": {
      "Read and draw a bearing": ["40^\\circ", "360^\\circ-40^\\circ", "040^\\circ,\\ 320^\\circ"],
      "Return bearings and intersections": ["195^\\circ+180^\\circ", "375^\\circ-360^\\circ", "015^\\circ"]
    },
    "9-36": {
      "A common denominator": ["\\tfrac12=\\tfrac36", "\\tfrac13=\\tfrac26", "\\tfrac56"],
      "Multiply and divide": ["\\tfrac12=\\tfrac24", "3(2)", "6"],
      "Clear the fractions": ["x+6=15", "x+2=15", "9,\\ 13"]
    },
    "9-40": {
      "Product of prime factors": ["1,\\ 2", "1\\times2", "2"],
      "Which factors count?": ["6<12", "12,\\ 24,\\ 36", "36"]
    },
    "9-42": {
      "Take out a common factor": ["3(4x+6)", "3(2)(2x+3)", "6(2x+3)"],
      "Two brackets": ["-12,\\ -1", "3,\\ -4", "(x+3)(x-4)"]
    },
    "9-45": {
      "Translations and reflections": ["5-2=3", "2-3=-1", "(-1,1)"],
      "Rotation and enlargement": ["(3,4)-(1,1)", "2(2,3)", "(5,7)"]
    },
    "9-47": {
      "Circumference and area": ["\\tfrac12(2\\pi)(4)", "2(4)", "4\\pi+8"],
      "Sectors and arcs": ["L\\to2L", "L+2r", "2L+2r"]
    },
    "9-50": {
      "Eliminate a matching term": ["2y-2y=0", "4x=12", "x=3,\\ y=2"],
      "Make the coefficients match": ["2x+2y=10", "x=2", "y=3"]
    },
    "9-53": {
      "Lengths and maps": ["4(25\\,000)", "100\\,000\\ \\mathrm{cm}", "1\\ \\mathrm{km}"],
      "Areas and volumes": ["k^3=27", "k=3", "k^2=9"]
    },
    "9-55": {
      "Probability and its complement": ["1-0.35", "\\text{No rain}", "0.65"],
      "When can we add?": ["2,\\ 4,\\ 6", "5,\\ 6", "4/6"]
    },
    "9-58": {
      "Independent events": ["HH,\\ HT,\\ TH,\\ TT", "HT,\\ TH", "2/4>1/4"],
      "Draw the routes": ["3-1=2", "2/4", "\\tfrac35\\times\\tfrac24"]
    },
    "9-60": {
      "From perimeter to area": ["l+w=10", "2(8),\\ 4(6)", "16\\ne24"],
      "Two percentage changes": ["100\\to80", "80+16", "20/80"],
      "Which scale factor?": ["12:75", "4:25", "2:5"]
    },
    "9-65": {
      "Distance on a grid": ["4,\\ -3", "4^2+(-3)^2", "5"],
      "Two right triangles": ["3^2+4^2=25", "5^2+12^2=169", "13"]
    },
    "9-9": {
      "Powers and prime factors": ["2+2+2", "2\\times2\\times2", "8"],
      "Multiplication of powers": ["4+8", "(2^2)(2^3)", "12\\ne32"],
      "Division and brackets": ["(x^3)^2", "x^8/x^2", "x^6"],
      "Powers of products": ["(2x^3)(2x^3)", "2^2x^6", "4x^6"],
      "Zero and negative powers": ["9/9", "3^{2-2}", "3^0=1"],
      "Reciprocals and coefficients": ["2^{-2}", "(1/2)^{-2}", "1/4<4"],
      "Fractional powers": ["\\sqrt[3]{27}=3", "3^2", "9"],
      "Combine the operations": ["8^{2/3}=4", "1/4", "4(1/4)=1"],
      "Algebraic indices": ["x=-4", "\\sqrt{16}=4", "\\lvert x\\rvert"],
      "Writing large and small numbers": ["0.00072", "7.2/10^4", "7.2\\times10^{-4}"],
      "Correcting standard form": ["46=4.6(10)", "10\\times10^5", "4.6\\times10^6"],
      "Comparing": ["9\\times10^{-4}", "11\\times10^{-4}", "9<11"],
      "Products and quotients": ["10^8/10^{-3}", "8-(-3)=11", "3\\times10^{11}"],
      "Combining powers of ten": ["20\\times10^5", "23\\times10^5", "2.3\\times10^6"],
      "Using standard form": ["2\\times10^{-3}", "0.5\\times10^2", "50"]
    }
  };
  function reasonRows(d,n){
    const maths=workedChecks[topic.key]?.[d.title];
    return d.reasons.map((r,i)=>'<div class="reason paired-step"'+(i<n?'':' style="visibility:hidden" aria-hidden="true"')+'>'+
      (maths?'<div>'+fmt('$'+maths[i]+'$')+'</div>':'')+'<div>'+fmt(r)+'</div></div>').join('');
  }
  function printTest(d,sol){
    if(d.mode==='bearing')return '<div class="investigation"><h3>Three rules of bearings</h3><ol class="teach-list">'+d.notes.map(r=>'<li>'+(sol?noteText(r):'<span class="blanknote"></span>')+'</li>').join('')+'</ol><div class="printstudy"><div class="small-art">'+d.art[sol?3:0]+'</div><div>'+fmt(d.lead)+'</div></div>'+(sol?d.reasons.map(r=>'<div>'+fmt(r)+'</div>').join(''):'<div class="copy-lines"></div>')+'</div>';
    return '<div class="investigation teaching"><h3>'+escape(d.title)+'</h3><div>'+fmt(d.lead)+'</div>'+
      (sol?reasonRows(d,d.reasons.length):'<div class="copy-lines check-lines"></div>')+
      '<h3>Key ideas</h3><ol class="teach-list">'+d.notes.map(t=>'<li>'+(sol?noteText(t):'<span class="blanknote"></span>')+'</li>').join('')+'</ol></div>';
  }



    // Keep the board and matching paper on the same page reference.
  const activity=$('#activity');
  const scenes=(...names)=>names.map((title,part)=>({title,part,interactive:true}));
  const sample=(title,lead,lines,art='')=>({title,lead,lines,art,example:true});
  const p0=topic.pages[0];
  let optional;
  if(topic.key==='10-26'){
    p0.discover=scenes('Pablo’s party','Guests per year of age');
  }
  if(['9-58','11-53'].includes(topic.key))topic.pages.forEach(noteTree);
  if(topic.key==='10-62'){
    topic.pages.forEach(noteTree);
    topic.pages[1].discover.splice(0,1,...scenes('Do we put it back?','The bag after one draw'));
  }
  if(topic.key==='fm-11-38'){
    p0.discover.unshift(...scenes('From the unit circle to the graph'));
    const exercise=topic.pages.find(p=>p.ref==='E15.7');
    exercise.qs=[['7. Write down three angles that have the same tan as 132°.\n[[0]]  [[1]]  [[2]]',
      'Tangent repeats every $180^\\circ$.',
      ['$132^\\circ-180^\\circ=-48^\\circ$','$-48^\\circ$'],
      ['$132^\\circ+180^\\circ=312^\\circ$','$312^\\circ$'],
      ['$132^\\circ+360^\\circ=492^\\circ$','$492^\\circ$']]];
    exercise.singleLabel=true;
  }
  if(topic.key==='9-19'){
    const balance=sample('Balance the equation','What undoes subtracting 4?',[
      ['$9w$','$= $','$24$','The $-4$ and $+4$ cancel.'],
      ['$\\dfrac{9w}{9}$','$=$','$\\dfrac{24}{9}$','Divide both sides by 9 to leave one $w$.'],
      ['$w$','$=$','$\\dfrac{8}{3}$','Simplify the fraction. This is exact.'],
      ['$9(\\tfrac{8}{3})-4$','$=$','$20$','Check the left side. $24-4$ matches the right side.']
    ]);
    balance.given=['$9w-4$','$=$','$20$'];
    balance.lines.unshift(['$9w-4+4$','$=$','$20+4$','Add 4 to both sides to keep them equal.']);
    p0.discover=[balance,...p0.discover.slice(1)];
    p0.i=[p0.i[0],...balance.lines.map(([l,m,r,why])=>l+m+r+'  '+why)];
    p0.discover.push(sample('Unknowns on both sides','Which term would you subtract first?',[
      ['$7w+28$','$=$','$4+3w$','There are terms in $w$ on both sides.'],
      ['$4w+28$','$=$','$4$','Subtract $3w$ from both sides.'],
      ['$4w$','$=$','$-24$','Subtract 28 from both sides.'],
      ['$w$','$=$','$-6$','Divide both sides by 4.']
    ]));
    const both=p0.discover.at(-1);
    both.given=both.lines.shift().slice(0,3);
  }
  if(topic.key==='9-11'){
    optional=p0.discover.shift();
    optional.title='Optional proof · A square with a hole';
    optional.lead='The legs have lengths $a$ and $b$. Each hypotenuse has length $c$. '+optional.lead;
    const rule='In a right-angled triangle, $(\\text{short})^2+(\\text{medium})^2=(\\text{long})^2$.';
    p0.discover.unshift(sample('Squares and square roots','Which side is opposite the right angle?',[
      ['$3^2$','$=$','$9$','Squaring means multiplying a number by itself.'],
      ['$\\sqrt{9}$','$=$','$3$','Use the positive root for a length.'],
      ['$7^2+4^2$','$=$','$65$','The two sides meeting at the right angle can swap roles, even when equal.'],
      ['$w$','$=$','$\\sqrt{65}$','The hypotenuse faces the right angle. It is always longest, even in a rotated sketch.'],
      ['','','',rule]
    ],p0.i[0].slice(p0.i[0].indexOf('<svg'))));
    p0.theory=[rule,'The hypotenuse faces the right angle. Add the two smaller squares, then take the positive square root.'];
    const short=topic.pages[2];
    short.theory=[rule,'Subtract the known shorter side’s square from the long side’s square. Take the positive square root.'];
    short.discover[0].rule=short.theory[1];
    for(const page of [p0,short]){
      page.discover.at(-1).notes=page.theory;
      for(const q of [page.i,page.we])q.splice(1,0,page===p0?'$w$ is the long side. Add the squares.':'$w$ is a shorter side. Subtract the known square.');
    }
  }
  if(topic.key==='9-13'){
    p0.i=p0.i.map((v,i)=>i?v.replace(/\by\b/g,'x'):v.replace('>?</text>','>x</text>'));
    const triangle=p0.i[0].slice(p0.i[0].indexOf('<svg'))
      .replace('x="111" y="116"','x="97" y="118" font-size="13"')
      .replace('x="142" y="146"','x="142.5" y="146"');
    const tri=sample('Opposite and adjacent','Which sides change names if we move the marked angle?',[
      ['','','','Find the right angle. The hypotenuse is opposite it.'],
      ['','','','From 40°, the height $x$ is opposite and the 11 cm side is adjacent.'],
      ['$\\tan 40^\\circ$','$=$','$\\dfrac{x}{11}$','Opposite divided by adjacent.'],
      ['$x$','$=$','$11\\tan 40^\\circ$','Multiply both sides by 11.'],
      ['$x$','$\\approx$','$9.23\\,\\mathrm{cm}$','Use degree mode. Round to 3 significant figures.'],
      ['','','','From the other acute angle, opposite and adjacent swap. The hypotenuse stays put.']
    ],triangle);
    tri.triangle=true;p0.discover[1]=tri;
  }
  function exampleMarkup(d,n,paper=false){
    let art=d.art;
    if(d.triangle){
      const swap=n===d.lines.length;
      if(swap)art=art.replace(/<text[^>]*>40°<\/text>/,'').replace(/<path d="M83 [^>]+\/>/,'') .replace('</svg>','<path d="M235 48 A28 28 0 0 1 211 34" fill="none" stroke="#af7e33"/></svg>');
      // Project each name from its side's midpoint, even when the angle changes.
      const [,left,base,right,top]=art.match(/M(\d+) (\d+)H(\d+)V(\d+)Z/).map(Number);
      const midX=(left+right)/2,midY=(base+top)/2;
      const slope=Math.atan2(top-base,right-left);
      const tag=(x,y,label,angle=0)=>'<text transform="translate('+x+' '+y+') rotate('+angle*180/Math.PI+')" x="0" y="0" fill="#086665" stroke="none" font-size="12" text-anchor="middle" dominant-baseline="central">'+label+'</text>';
      const hyp=n?tag(midX+12*Math.sin(slope),midY-12*Math.cos(slope),'hypotenuse',slope):'';
      const legs=n>1?tag(midX,base-16,swap?'opposite':'adjacent')+tag(right-32,midY,swap?'adjacent':'opposite'):'';
      art=art.replace('</svg>',hyp+legs+'</svg>');
    }
    const line=(a,on)=>'<div class="ex-line"'+(on?'':' style="visibility:hidden" aria-hidden="true"')+'>'+a.concat(a.length===3?['']:[]).map(v=>'<span>'+fmt(v)+'</span>').join('')+'</div>';
    const html='<div class="ex-lead">'+(art||'')+fmt(d.lead)+'</div><div class="ex-lines">'+(d.given?line(d.given,true):'')+d.lines.map((a,i)=>line(a,i<n)).join('')+'</div>';
    return paper?'<div class="investigation example">'+html+'</div>':'<section class="example fit">'+html+'</section>';
  }
  function interactive(s){
    const frame=document.createElement('iframe');
    frame.title=s.d.title;
    frame.className='lesson-animation';
    frame.onload=()=>{
      if(!frame.isConnected)return;
      const w=frame.contentWindow;
      w.turn=nav;
      w.document.addEventListener('wheel',e=>{
        e.stopImmediatePropagation();wheelPage(e);
      },{capture:true,passive:false});
      w.report=(i,n,count)=>{if(frame.isConnected){s.n=n;$('.counter').textContent=n+' / '+count}};
      w.lesson.open(s.d.part,s.n,s.graph);
      if(topic.key==='fm-11-38'){
        // Reserve the circle and graph for direct dragging.
        let origin;
        w.document.addEventListener('touchstart',e=>{
          origin=e.touches.length===1&&!e.target.closest('input,select,svg')?e.touches[0]:null;
        },{passive:true});
        w.document.addEventListener('touchend',e=>{
          if(!origin)return;
          const t=e.changedTouches[0],dx=t.clientX-origin.clientX,dy=t.clientY-origin.clientY;
          origin=null;
          if(Math.abs(dx)>54&&Math.abs(dx)>1.45*Math.abs(dy))nav(dx<0?1:-1);
        },{passive:true});
        // Capture the actual angle on exit, including playback, drag, steps and reset.
        frame.saveGraph=()=>{s.graph=w.lesson.snapshot()};
      }
    };
    frame.srcdoc=JSON.parse(activity.textContent);
    main.replaceChildren(frame);
  }

  const options=topic.more||[];
  const chosen=options.find(item=>item.id===new URLSearchParams(location.search).get('practice'));
  const pagesForClass=chosen?.pages||topic.pages;
  function openPracticeSelector(){
    const back=chosen?'<a class="back-main" href="'+returnUrl()+'">Back to lesson</a>':'';
    const where=chosen?Number(jump.get('back')||0):index;
    const anchor=chosen?jump.get('anchor'):bookmark(slides[index]);
    let rows='',book='';
    for(const [i,page] of topic.pages.entries()){
      if(page.kind!=='You do')continue;
      const colours=[...new Set((page.layout?.bands||page.bands||[]).map(t=>t.colour).filter(c=>c!=='navy'&&c!=='table'))];
      const swatches=colours.map(c=>'<span class="'+c+'" aria-label="'+c+'" title="'+c+'"></span>').join('');
      const standalone=page.id&&page.id!=='rough'?'<button class="printlink" data-print="'+page.id+'" data-page="'+(page.sheet?.endsWith('-2.svg')?2:1)+'" aria-label="Print '+escape(page.title)+'">Print</button>':'';
      book+='<div class="book-choice"><a class="choice" href="?page='+(i+1)+'" data-ref="'+(i+1)+'"><strong>p. '+(i+1)+' &nbsp; '+escape(page.title)+'</strong><span class="palette">'+swatches+'</span></a>'+standalone+'</div>';
    }
    const section=options.length?'<div class="subnav"><button data-bank="1" aria-pressed="true">Extra</button><button data-bank="0" aria-pressed="false">Booklet</button></div>':'';
    for(const item of options){
      const bands=item.levels.map(c=>'<span class="'+c+'" title="'+c+'" aria-label="'+c+'"></span>').join('');
      const current=item===chosen?' aria-current="true"':'';
      const link='?practice='+encodeURIComponent(item.id)+'&back='+where+'&anchor='+encodeURIComponent(anchor||'');
      rows+='<a class="choice"'+current+' href="'+link+'"><strong>'+escape(item.title)+'</strong><span class="palette">'+bands+'</span></a>';
    }
    dialog.classList.add('extras');
    dialog.innerHTML='<form method="dialog"><button>Close</button></form><h2>'+escape(topic.title)+'</h2>'+back+section+'<div class="choices">'+(rows||book)+'</div>';
    dialog.onclick=e=>{
      const tab=e.target.closest('[data-bank]'),ref=e.target.closest('[data-ref]');
      const item=e.target.closest('.printlink');
      if(item){
        dialog.close();
        window.LUISA_NAVIGATION.openHandout(item.dataset.print,item.dataset.page,item.getAttribute('aria-label'));
        return;
      }
      if(tab){
        dialog.querySelector('.choices').innerHTML=tab.dataset.bank==='1'?rows:book;
        for(const t of dialog.querySelectorAll('[data-bank]'))t.setAttribute('aria-pressed',String(tab===t));
      }
      if(ref&&!chosen){e.preventDefault();dialog.close();go(slides.findIndex(t=>t.page===Number(ref.dataset.ref)))}
    };
    dialog.onclose=()=>{dialog.classList.remove('extras');dialog.onclick=null;dialog.onclose=null};
    dialog.showModal();
  }
  // A Full sheet already includes every colour or half. Neither arrows nor
  // swipes should present one of those same groups as a new exercise.
  function adjacent(delta){
    const s=slides[index];
    let j=index+delta;
    if(s.full)while(slides[j]?.p===s.p)j+=delta;
    return j;
  }
  function nav(delta){
    const s=slides[index];
    if(s.set&&s.only!=null&&!s.full){
      const next=s.only+delta;
      if(s.p.bands[next]){
        const j=slides.findIndex(t=>t.p===s.p&&t.half===Number(next>=s.p.cut));
        slides[j].only=next;slides[j].full=false;slides[j].active=null;go(j);return;
      }
    }
    const j=adjacent(delta);
    if(!slides[j])return;
    // Keep one canonical Full state per exercise when returning by arrow.
    if(s.full&&(slides[j].original||slides[j].set)){
      const previous=slides.findIndex(t=>t.p===slides[j].p&&t.full);
      if(previous>=0){go(previous);return}
      slides[j].only=null;
      slides[j].full=true;
    }
    go(j);
  }



  // Graphs are drawn as separate branches. Never connect a jump or a hole.
  function functionLab(s){
    const pick=(name,domain,range,paths,reason,at=0,open=[])=>({name,domain,range,paths,reason,at,open});
    function trace(a,b,f,count=400) {
      return Array.from({length:count+1},(_,i)=>f(a+(b-a)*i/count));
    }
    const half=sign=>trace(-3,3,x=>[x,sign*Math.sqrt(Math.max(0,9-x*x))]);
    const circle=[half(1),half(-1)], tick=Math.PI*2;
    const ecg=[[0,0],[.6,0],[.9,.5],[1.2,0],[1.55,0],[1.7,-.55],[1.85,3.5],[2.05,-1.1],[2.22,0],[2.5,0],[2.9,.8],[3.3,0],[4,0]];
    const graphs=[
      pick('Circle','−3 ≤ x ≤ 3','−3 ≤ y ≤ 3',circle,'At x = 0 both −3 and 3 occur. Neither direction gives a function.'),
      pick('Upper semicircle','−3 ≤ x ≤ 3','0 ≤ y ≤ 3',[half(1)],'One y per x. Two inputs can still share a height.'),
      pick('ECG','0 ≤ t ≤ 4','−1.1 ≤ V ≤ 3.5',[ecg],'Each instant gives one voltage, even on the steep rise. The same voltage can occur again.',1.85),
      pick('Sideways parabola','x ≥ 0','all real y',[trace(-3,3,y=>[y*y,y],600)],'At x = 4, y = −2 or 2. Using y as input gives one square. Restricting y to non-negative values also works for x ≥ 0.',4),
      pick('Right semicircle','0 ≤ x ≤ 3','−3 ≤ y ≤ 3',[trace(-3,3,y=>[Math.sqrt(Math.max(0,9-y*y)),y])],'At x = 1 the two outputs are ±√8. Taking y as input gives only the right-hand point.',1),
      pick('Sideways cubic','all real x','all real y',[trace(-2,2,y=>[y*y*y,y])],'At x = −8, 0 and 8, the cube roots are −2, 0 and 2. A vertical tangent is still one point. Both directions work.'),
      pick('Wheel · height over time','0 ≤ t ≤ 8','0 ≤ h ≤ 6',[trace(0,8,x=>[x,3-3*Math.cos(tick*x/8)])],'A seat has one height per instant. The same height occurs on the way up and down.',2),
      pick('Wheel · height over position','−3 ≤ x ≤ 3','0 ≤ h ≤ 6',circle.map(p=>p.map(([x,y])=>[x,3+y])),'A seat can be directly above or below the centre at the same horizontal position.'),
      pick('Bouncing ball','0 ≤ t ≤ 7','0 ≤ h ≤ 4',[[0,4],[4,2],[6,1]].map(([a,w])=>trace(a,a+w,x=>[x,(x-a)*(a+w-x)])),'Height is unique at each instant. The same height can occur at several different times.',1),
      pick('Tent roof','−4 ≤ x ≤ 4','0 ≤ y ≤ 4',[[[-4,0],[0,4],[4,0]]],'The sides share the single point (0, 4). A corner does not break the rule.'),
      pick('Reciprocal','x ≠ 0','y ≠ 0',[-1,1].map(q=>trace(.2,5,t=>[q*t,q/t],480)),'Zero is excluded. Every permitted input has one output. Including zero would fail the test.'),
      pick('Car park · £2 per hour started','0 < t ≤ 4','£2, £4, £6 or £8',[1,2,3,4].map(i=>[[i-1,2*i],[i,2*i]]),'At one hour the fee is £2. Just beyond it the fee is £4. An open endpoint is excluded.',1,[0,1,2,3]),
      pick('Sideways figure of eight','−3 ≤ x ≤ 3','−1.5 ≤ y ≤ 1.5',[trace(0,tick,t=>[3*Math.sin(t),1.5*Math.sin(2*t)],800)],'The crossing counts once. Move either way to find two heights. One counterexample is enough.'),
      pick('Washing line','−3 ≤ x ≤ 3','y = 2',[[[-3,2],[3,2]]],'Every x gives the same height. A horizontal test at 2 meets a whole segment.'),
      pick('Plumb line','x = 0','−3 ≤ y ≤ 3',[[[0,-3],[0,3]]],'One x gives every height on this segment. Taking y as input gives the constant 0.')
    ];
    const state=s.lab??={id:0,y:false,v:0};
    const g=graphs[state.id],axis=Number(state.y),points=g.paths.flat();
    const max=i=>Math.max(4,...points.map(p=>Math.ceil(Math.abs(p[i]))));
    const sx=205/max(0),sy=155/max(1),scale=Math.min(sx,sy);
    const X=x=>240+x*scale,Y=y=>180-y*scale;
    const pt=p=>X(p[0])+','+Y(p[1]);
    const axisLabel=g.name==='ECG'?['t','V']:g.name.includes('time')||g.name==='Bouncing ball'?['t','h']:g.name.includes('over position')?['x','h']:g.name.startsWith('Car park')?['t','£']:['x','y'];
    const coord=axisLabel[axis], bound=max(axis);
    function picture(){
      const v=state.v, hits=[],eps=1e-7;
      const segments=[];
      let svg='<path d="M16 180H464M240 10V350" stroke="#788a9c"/><text x="462" y="202">'+axisLabel[0]+'</text><text x="250" y="19">'+axisLabel[1]+'</text>';
      for(let a=-max(0);a<=max(0);a++)if(a)svg+='<text x="'+X(a)+'" y="198" text-anchor="middle">'+a+'</text>';
      g.paths.forEach((path,j)=>{
        svg+='<polyline points="'+path.map(pt).join(' ')+'" stroke="#163b5c" stroke-width="3.3" fill="none"/>';
        if(g.open.includes(j))for(const [x,y] of path)svg+='<circle cx="'+X(x)+'" cy="'+Y(y)+'" r="4.5" stroke="#163b5c" stroke-width="2" fill="'+(x===path[0][0]?'white':'#163b5c')+'"/>';
        for(let i=1;i<path.length;i++){
          const a=path[i-1],b=path[i],delta=b[axis]-a[axis];
          if(Math.abs(delta)<eps){if(Math.abs(v-a[axis])<eps)segments.push([a,b]);continue}
          const f=(v-a[axis])/delta;
          if(f< -eps||f>1+eps||g.open.includes(j)&&i===1&&f<=eps)continue;
          const hit=a.map((n,l)=>n+f*(b[l]-n));
          if(!hits.some(h=>Math.abs(h[1-axis]-hit[1-axis])<eps))hits.push(hit);
        }
      });
      svg+='<path d="'+(axis?'M8 '+Y(v)+'H472':'M'+X(v)+' 6V354')+'" stroke="#b77c23" stroke-width="2.4" stroke-dasharray="7 4"/>';
      for(const segment of segments)svg+='<polyline points="'+segment.map(pt).join(' ')+'" stroke="#b52638" stroke-width="5"/>';
      for(const [x,y] of hits)svg+='<circle r="5.5" cx="'+X(x)+'" cy="'+Y(y)+'" fill="#ad2638" stroke="white"/>';
      const outsideView=!hits.length && (g.name==='Reciprocal' && v!==0 ||
          axis && g.name==='Sideways cubic' && Math.abs(v)>2 ||
          axis && g.name==='Sideways parabola' && Math.abs(v)>3);
      const noInput=!outsideView&&!segments.length&&!hits.length;
      const box=main.querySelector('.lab-graph');
      box.innerHTML=svg;
      main.querySelector('output').textContent=coord+' = '+v+' · '+(outsideView?'1 intersection outside this view':segments.length?'Whole segment':hits.length+' intersection'+(hits.length===1?'':'s'))+(noInput?' · excluded input':'');
    }
    main.innerHTML='<section class="discovery lab"><div class="experiment fit"><select aria-label="Example">'+graphs.map((a,i)=>'<option '+(i===state.id?'selected':'')+'>'+a.name+'</option>').join('')+'</select><svg class="lab-graph" viewBox="0 0 480 360" aria-label="Drag the test line"></svg><input aria-label="Test line" type="range" min="'+(-bound)+'" max="'+bound+'" step=".05" value="'+state.v+'"><output aria-live="polite"></output></div><div class="reasoning fit"><div class="stage-label">Input · '+(axis?g.range:g.domain)+'</div><button type="button">Swap input</button><div class="challenge">Is this a function of '+coord+'?</div><div class="predict">Vote. Where could you place a line to disprove your answer?</div>'+(s.n?'<div class="reason">'+g.reason+(axis?' A horizontal line tests whether an output came from more than one input.':'')+'</div>':'')+(s.n>1?'<div class="takeaway">Every permitted input needs exactly one output. Different inputs may share an output.</div>':'')+'</div></section>';
    const range=main.querySelector('input'), graph=main.querySelector('.lab-graph');
    main.querySelector('select').onchange=e=>{state.id=e.target.selectedIndex;state.y=false;state.v=graphs[state.id].at;s.n=0;render()};
    main.querySelector('button').onclick=()=>{state.y=!state.y;state.v=state.id===13&&state.y?2:0;s.n=0;render()};
    range.oninput=()=>{state.v=+range.value;picture()};
    const drag=e=>{
      const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(graph.getScreenCTM().inverse());
      range.value=(axis?180-p.y:p.x-240)/scale;range.oninput();
    };
    graph.onpointerdown=e=>{graph.setPointerCapture(e.pointerId);drag(e)};
    graph.onpointermove=e=>{if(graph.hasPointerCapture(e.pointerId))drag(e)};
    picture();
  }

  function penLab(s) {
    const state=s.lab??={will:false, dot:false, line:true, progress:1};
    const points=state.will?[[0,28],[24,116],[48,44],[72,116],[96,28],[109,112],[120,73],[126,111],[146,101],[165,18],[172,110],[190,99],[207,18],[213,107],[233,96]]:
      [[0,112],[26,100],[48,72],[55,47],[45,31],[26,42],[20,65],[31,93],[56,111],[85,104]];
    // A monotone change in paper x keeps each non-looping stroke single-valued.
    const test=state.will?120:35, end=points.at(-1)[0];
    main.innerHTML='<section class="discovery lab pen"><div class="experiment fit"><div><button data-switch>Try '+(state.will?'a loop':'Will')+'</button> <label><input type="checkbox" data-line '+(state.line?'checked':'')+'> Test line</label> '+(state.will?'<label><input type="checkbox" data-dot '+(state.dot?'checked':'')+'> Dot</label>':'')+'</div><svg class="ink-trace" viewBox="0 0 360 160"></svg><input type="range" aria-label="Trace progress" min="0" max="1000" value="'+Math.round(state.progress*1000)+'"><div><button data-play>Replay</button> <output></output></div></div><div class="reasoning fit"><div class="challenge">Whose name can you write as a function?</div><div class="predict">The paper moves left. Can one horizontal position have two heights?</div>'+(s.n?'<div class="reason">'+(state.will?'The leaning strokes keep moving right on the paper. A dot directly above the i gives two heights.':'The loop doubles back. The test line crosses the same stroke more than once.')+'</div>':'')+(s.n>1?'<div class="takeaway">Check every stroke, join and pen lift. Try another name.</div>':'')+'</div></section>';
    const box=main.querySelector('.ink-trace'),slider=main.querySelector('input[type=range]'),play=main.querySelector('[data-play]');
    function draw(){
      const u=state.progress*(points.length-1);
      // A constant paper speed puts a stationary pen above the current
      // paper coordinate on the single-valued trace, including the joins.
      const i=state.will?points.findIndex((a,j)=>points[j+1]?.[0]>=state.progress*end):Math.min(points.length-2,Math.floor(u));
      const a=points[i],b=points[i+1];
      const fraction=state.will?(state.progress*end-a[0])/(b[0]-a[0]):u-i;
      const last=a.map((v,j)=>v+(b[j]-v)*fraction);
      const part=points.slice(0,i+1).concat([last]), hits=new Set();
      for(let j=1;j<part.length;j++){
        const [x,y]=part[j-1],[xx,yy]=part[j];
        if(xx!==x&&(x-test)*(xx-test)<=0)hits.add(+(y+(yy-y)*(test-x)/(xx-x)).toFixed(3));
      }
      const dotted=state.will&&state.dot&&state.progress===1;
      if(dotted)hits.add(47);
      const offset=290-end*state.progress;
      let marks='';
      for(const y of hits)marks+='<circle cx="'+test+'" cy="'+y+'" r="3.5" fill="#b82233"/>';
      box.innerHTML='<g transform="translate('+offset+' 0)"><rect x="-300" y="4" width="680" height="140" fill="#fffdf6"/>'+Array.from({length:25},(_,n)=>'<path stroke="#d5e0e9" stroke-width=".6" d="M'+(n*24-300)+' 5v138"/>').join('')+'<path stroke="#cfaf72" d="M-300 117H380"/><polyline fill="none" points="'+part.join(' ')+'" stroke="#133452" stroke-width="2.6" stroke-linejoin="round"/>'+(dotted?'<circle cx="120" cy="47" r="3" fill="#133452"/>':'')+(state.line?'<path stroke="#b67a31" stroke-dasharray="4 3" d="M'+test+' 6V143"/>'+marks:'')+'<path fill="#b67a31" d="M'+last.join(' ')+'l3 -15 7 4Z"/></g>';
      main.querySelector('output').textContent=state.line?hits.size+' height'+(hits.size===1?'':'s'):'';
      slider.value=state.progress*1000;
    }
    let frame;
    const pause=()=>{cancelAnimationFrame(frame);frame=0;play.textContent=state.progress===1?'Replay':'Play'};
    function run(){
      if(frame){pause();return}
      if(state.progress>=1)state.progress=0;
      if(matchMedia('(prefers-reduced-motion: reduce)').matches){
        state.progress=Math.min(1,state.progress+.25);draw();play.textContent=state.progress===1?'Replay':'Next frame';return;
      }
      const begin=performance.now()-state.progress*6000;
      play.textContent='Pause';
      function animate(now){
        if(!box.isConnected)return;
        state.progress=Math.max(0,Math.min(1,(now-begin)/6000));draw();
        if(state.progress<1)frame=requestAnimationFrame(animate);else pause();
      }
      frame=requestAnimationFrame(animate);
    }
    play.onclick=run;
    slider.oninput=()=>{state.progress=slider.value/1000;pause();draw()};
    main.querySelector('[data-switch]').onclick=()=>{pause();state.will=!state.will;state.progress=1;state.dot=false;s.n=0;render()};
    main.querySelector('[data-line]').onchange=e=>{state.line=e.target.checked;draw()};
    const dot=main.querySelector('[data-dot]');
    if(dot)dot.onchange=e=>{state.dot=e.target.checked;draw()};
    draw();
  }

  function sizeOf(d){
    if(d.example)return d.lines.length;
    if(d.interactive)return topic.key==='fm-11-38'?0:(topic.key==='10-26'?[3,6]:[2,6])[d.part];
    if(['cursor','pen'].includes(d.mode))return 2;if(d.mode==='venn')return d.rows.length+3;if(d.mode==="test"||d.mode==="bearing")return d.notes.length+3;return (d.frames ? d.frames.length : 2*d.rows.length-1)+d.why.length+2}
  function table(d,rows,count,partial=0,print=false){
    const cells=(r,i)=>r.map((t,j)=>'<td'+(i===rows.length-1&&d.mode==='polygon'?' class="symbol"':'')+'>'+
      (i<count || i===count&&j<partial || print&&j===0 ? fmt(t):'<span class="unknown">'+(!(d.mode!=="polygon"&&partial===0)&&i===count&&j===partial?'?':'&nbsp;')+'</span>')+'</td>').join('');
    return '<table class="observations"><thead><tr>'+d.headers.map(t=>'<th>'+fmt(t)+'</th>').join('')+'</tr></thead><tbody>'+rows.map((r,i)=>'<tr>'+cells(r,i)+'</tr>').join('')+'</tbody></table>';
  }
  function discovery(d,n){
    if(d.example)return exampleMarkup(d,n);
    if(d.mode==="test"||d.mode==="bearing")return teachTest(d,n);
    const fan=d.mode==='polygon', k=fan?d.frames.length:2*d.rows.length-1, row=Math.floor((n+1)/2);
    if(d.mode==='venn')return '<section class="discovery"><div class="experiment fit"><div class="challenge">'+fmt(d.lead)+'</div><div class="picture">'+d.art[Math.min(d.rows.length,n)]+'</div><div class="predict">'+fmt(d.ask)+'</div></div><div class="reasoning fit">'+table(d,d.rows,n,n<d.rows.length?1:0)+d.why.map((v,i)=>n>d.rows.length+i?'<div class="reason">'+fmt(v)+'</div>':'').join('')+(n===sizeOf(d)?'<div class="takeaway">'+fmt(d.rule)+'</div>':'')+'</div></section>';
    const f=fan?d.frames[Math.min(n,k-1)]:null;
    const show=n>=(fan?k:k+1), end=n===sizeOf(d);
    let visual=fan?f.art:d.art?.[Math.min(row,d.art.length-1)]||'';
    let right=fan?table(d,d.rows,n>=k?5:f.rows,n>=k?end?3:n>=k+2?2:1:f.cells):
       table(d,d.rows,row,n%2===0?1:0);
    const why=d.why.map((item,i)=>n>=(fan?k+1+2*i:k+2+i)?'<div class="reason">'+fmt(item)+'</div>':'').join('');
    const ask='<div class="predict">'+fmt(d.ask)+'</div>';
    const rule=end?'<div class="takeaway"><b>Rule</b><div>'+fmt(d.rule)+'</div></div>':'';
    const head='<div class="stage-label">'+(fan&&n<k?'Construct':show?'Explain':'Explore')+'</div>';
    const question='<div class="challenge">'+fmt(d.lead)+'</div>';
    return '<section class="discovery'+(fan?' fan':'')+'"><div class="experiment fit">'+head+question+
       (visual?'<div class="picture">'+visual+'</div>':right)+
       (fan&&n<k?'<div class="caption">'+fmt(f.caption)+'</div>':show?ask:'')+'</div>'+
       '<div class="reasoning fit">'+(visual?right:'<div class="stage-label">'+(show?'Why?':'What do you notice?')+'</div>')+why+rule+'</div></section>';
  }
  function printDiscovery(d,sol){
    if(d.example)return printedExample(d,sol);
    if(d.interactive)return activityNotes(d,sol);

    if(d.mode==="test"||d.mode==="bearing")return printTest(d,sol);
    const fan=d.mode==='polygon';
    const art=fan?'<div class="fans">'+[3,4,5,6,7].map((n,i)=>d.frames.filter(f=>f.rows===i).at(sol?-1:0).art).join('')+'</div>':
      (d.art?'<div class="small-art">'+d.art[sol?d.art.length-1:0]+'</div>':'');
    const answer=sol?d.why.map(w=>'<div>'+fmt(w)+'</div>').join('')+'<div class="identity">'+fmt(d.rule)+'</div>':'<div class="copy-lines"></div>';
    return '<div class="investigation"><h3>'+escape(d.title)+'</h3><div>'+fmt(d.lead)+'</div><div class="printstudy'+(fan?' wideart':'')+'">'+art+table(d,d.rows,sol?d.rows.length:0,0,true)+'</div><strong>'+fmt(d.ask)+'</strong>'+answer+'</div>';
  }
  // Scale each original question together with its entire answer, including
  // concealed rows. The strips share a common width at every reveal. Size
  // from the actual panels, since viewport height and zoom can change.
  function fitStrips(panel, strips){
    if(!strips.length)return;
    const ratios=strips.map(({viewBox:{baseVal:r}})=>r.height/r.width);
    const gap=strips.length===2?Math.min(18,panel.clientHeight*.04):Math.min(6,panel.clientHeight*.1/strips.length);
    const available=panel.clientHeight-gap*(strips.length-1)-2;
    const width=Math.min(panel.clientWidth,available/ratios.reduce((a,b)=>a+b));
    panel.style.gap=gap+'px';
    strips.forEach((strip,i)=>{
      strip.style.setProperty('height',width*ratios[i]+'px','important');
      strip.style.flex='none';
    });
  }
  function fitStable(){
    for(const panel of main.querySelectorAll('.question:has(svg.source),.work .body:has(svg.line)')){
      fitStrips(panel,[...panel.querySelectorAll('svg.source,svg.record,svg.line')]);
    }
    main.querySelectorAll('.fit').forEach(node=>{
      node.style.fontSize='';
      node.classList.remove('split-work');
      // Fit diagrams to the height remaining after their own working.
      // Reset on every reveal/resize so a larger screen can use the full area.
      const figures=[...node.querySelectorAll(':scope.scratchpad .step svg:not(.katex svg)')];
      for(const figure of figures)figure.style.maxHeight='';
      if(figures.length && node.scrollHeight>node.clientHeight){
        const heights=figures.map(f=>f.getBoundingClientRect().height);
        const total=heights.reduce((sum,h)=>sum+h,0);
        const free=total-(node.scrollHeight-node.clientHeight)-4;
        if(total>0)figures.forEach((f,i)=>{
          f.style.maxHeight=Math.min(heights[i],Math.max(94,free*heights[i]/total))+'px';
        });
      }
      const px=parseFloat(getComputedStyle(node).fontSize);
      function fitSteps(){
        node.style.fontSize='';
        let size=px;
        while(size>13&&(node.scrollWidth>node.clientWidth+2||node.scrollHeight>node.clientHeight+2)){
          node.style.fontSize=(size=Math.max(13,size-1))+'px';
        }
      }
      fitSteps();
      if(node.matches('.scratchpad') && node.clientWidth>=360 && node.scrollHeight>node.clientHeight+2){
        node.classList.add('split-work');
        fitSteps();
        if(node.scrollWidth>node.clientWidth+2){
          node.classList.remove('split-work');
          fitSteps();
        }
      }
    });
  }



  function prepareSet(p,page){
    p.items=[];
    for(const b of p.bands){
      const cols=b.columns||1;
      let r=0;
      for(const q of b.questions){
        q.idx=p.items.length;q.n=0;q.band=p.bands.indexOf(b);p.items.push(q);
        r+=q.span||1;
      }
      b.r=Math.ceil(r/cols);
      b.w=b.weight||((b.table?b.table.length*.8:0)+(b.intro?.length?0.58:0)+(b.questions[0].cell?0:b.r*(cols>2?1.52:1))+.1);
    }
    const total=p.bands.reduce((s,b)=>s+b.w,0);
    let a=0,best=Infinity;
    for(let i=1;i<p.bands.length;i++){
      a+=p.bands[i-1].w;
      if(Math.abs(a-total/2)<best){best=Math.abs(a-total/2);p.cut=i}
    }
    if(p.id==='1.7.12')p.cut=1;
    for(let half=0;half<2;half++)
      slides.push({p,page,label:p.kind+' · '+(half?'Lower':'Upper'),half,n:0,set:true});
  }
  const onHalf=(s,q)=>s.full||(s.only!=null?q.band===s.only:Number(q.band>=s.p.cut)===s.half);
  function stepSet(s,i,all){
    const list=s.p.items.filter(q=>onHalf(s,q));
    if(all){for(const q of list)q.n=q.steps.length;s.active??=list[0].idx;return}
    const q=i==null?list.find(t=>t.n<t.steps.length):s.p.items[i];
    if(!q)return;
    s.active=q.idx;
    q.n=Math.min(q.steps.length,q.n+1);
  }
  function setMarkup(p,filter,mode){
    const sol=mode==='solutions',live=mode==='live';
    const cell=(q,b,gap=false)=>{
      const reached=q.results?.slice(0,q.n).filter(Boolean).at(-1);
      const shown=sol||live&&(q.n===q.steps.length||reached);
      const work=(sol?q.steps:[reached||q.steps.at(-1)]).map((t,i,a)=>'<span class="'+(i===a.length-1?'ruby':'')+'">'+fmt(t)+'</span>').join(' <span class="arrow">→</span> ');
      const prompt=gap?'':(q.label?'<b>'+fmt(q.label)+'</b> ':'')+fmt(q.prompt);
      return '<div class="source-cell" style="grid-column:span '+(q.span||1)+'" '+(live?'role="button" tabindex="0" data-q="'+q.idx+'" aria-label="'+escape(b.colour+' '+(q.label||'row '+(q.cell?.[0]||q.idx+1)))+'"':'')+'>'+
        '<div class="cell-body">'+prompt+(shown?'<div class="result">'+work+'</div>':'')+'</div></div>';
    };
    return p.bands.filter(filter).map(b=>{
      const gap=!!b.questions[0].cell;
      const grid=b.table?'<table class="source-table">'+b.table.map((row,i)=>'<tr>'+row.map((v,j)=>{
        const q=b.questions.find(t=>t.cell?.[0]===i&&t.cell?.[1]===j);
        return '<td>'+(q?cell(q,b,true):fmt(v))+'</td>';
      }).join('')+'</tr>').join('')+'</table>':'';
      return '<div class="set-band '+b.colour+(gap?' gaps':grid?' supplied':'')+'" style="--weight:'+b.w+';--cols:'+(b.columns||1)+';--nrows:'+b.r+'">'+
      (b.intro?'<div class="directions">'+(b.label?'<b>'+fmt(b.label)+'</b> ':'')+fmt(b.intro)+'</div>':'')+grid+
      (gap?'':'<div class="source-grid">'+b.questions.map(q=>cell(q,b)).join('')+'</div>')+(b.marks?'<div class="marks">['+escape(b.marks)+' marks]</div>':'')+'</div>';
    }).join('');
  }
  function renderSet(s){
    const p=s.p,q=p.items[s.active],b=q?p.bands[q.band]:null;
    main.innerHTML='<section class="projection"><div class="paper-frame"><div class="source-page '+(s.full?'entire':'portion')+'" data-id="'+p.id+'">'+
       setMarkup(p,(_,i)=>s.full||(s.only!=null?i===s.only:Number(i>=p.cut)===s.half),'live')+'</div></div></section>'+
       '<section class="work"><h2>Working'+(q?' · '+escape(b.label||b.colour)+' '+escape(q.label)+' <small>'+q.n+' / '+q.steps.length+'</small>':'')+'</h2>'+
       '<div class="body fit">'+(q?'<div class="task">'+fmt(q.prompt)+'</div>'+fixedSteps([q.prompt,...q.steps],q.n):'')+'</div></section>';
    if(q)main.querySelector('[data-q="'+q.idx+'"]')?.classList.add('selected');
  }
  function fitCells(node){
    node.querySelectorAll('.cell-body').forEach(el=>{
      el.style.fontSize='';
      let x=parseFloat(getComputedStyle(el).fontSize);
      while(x>8&&(el.scrollHeight>el.clientHeight+1||el.scrollWidth>el.clientWidth+1)){
        x-=.35; el.style.fontSize=x+'px';
      }
    });
  }
  function resizeSet(){
    fitSource();
    const frame=main.querySelector('.paper-frame');if(!frame)return;
    const el=frame.firstElementChild,zone=frame.parentElement;
    const s=slides[index],p=s.p;
    const total=p.bands.reduce((x,b)=>x+b.w,0), w=p.bands.reduce((x,b,i)=>x+(s.full||(s.only!=null?i===s.only:Number(i>=p.cut)===s.half)?b.w:0),0);
    const single=s.only!=null&&!s.full;
    const height=Math.max(single?Math.min(790,Math.max(505,(zone.clientHeight-12)*700/(zone.clientWidth-12))):0,940*w/total);
    el.classList.toggle('zoom-band',single);
    el.style.height=height+'px';
    const ratio=Math.min((zone.clientWidth-12)/700,(zone.clientHeight-12)/height);
    frame.style.width=700*ratio+'px';frame.style.height=height*ratio+'px';el.style.transform='scale('+ratio+')';
    fitCells(el);
  }
  function printSet(p,sol){
    return '<div class="source-page '+(sol?'key':'blank')+'" data-id="'+p.id+'">'+setMarkup(p,()=>true,sol?'solutions':'blank')+'</div>'
  }
  function fitPrint(){fitCells(document.body);fitKeys()}


  const combined={"1.6.24": [2, 2, 679], "3.7.04": [2, 2, 663], "3.7.06": [2, 2, 671], "3.7.11": [1, 2, 690], "3.7.16": [2, 1, 677], "3.8.12": [2, 1, 671], "2.1.40": [2, 2, 675], "2.2.30": [2, 2, 679], "1.11.04": [2, 2, 679], "2.2.03": [3, 2, 672], "2.3.26": [2, 1, 673], "2.3.27": [2, 1, 673], "2.3.10": [2, 1, 655], "2.3.15": [2, 1, 677], "2.3.24": [2, 1, 656], "2.1.25": [2, 2, 657], "2.1.26": [2, 2, 657], "2.1.27": [2, 1, 681], "2.1.30": [2, 1, 673], "3.5.19": [2, 1, 665], "3.5.04": [2, 1, 671], "3.5.06": [2, 1, 663], "3.5.08": [2, 1, 676], "3.5.10": [2, 1, 663], "3.5.11": [2, 1, 676], "3.5.21": [2, 1, 677], "2.7.25": [2, 2, 677], "2.7.30": [2, 1, 677], "1.1.23": [2, 1, 671], "2.3.19": [1, 2, 677], "1.1.25": [2, 2, 679], "2.3.17": [2, 1, 677], "1.4.06": [2, 2, 671], "1.4.31": [2, 1, 677], "2.2.25": [3, 2, 672], "2.2.23": [3, 2, 672], "2.2.31": [2, 2, 679], "2.6.07": [2, 2, 675], "2.6.14": [2, 2, 675], "3.1.14": [2, 2, 671], "3.1.17": [2, 2, 671], "3.1.27": [2, 1, 676], "3.1.30": [2, 1, 676], "3.1.20": [2, 2, 673], "3.1.26": [2, 1, 669], "2.5.15": [2, 1, 661], "3.4.16": [2, 1, 688], "5.2.01": [2, 2, 690], "5.2.10": [2, 1, 669], "3.4.05": [2, 1, 669], "2.3.28": [2, 2, 651], "2.3.36": [2, 1, 665], "2.3.29": [2, 2, 667], "2.3.33": [2, 2, 668], "2.3.47": [2, 1, 647], "3.8.15": [2, 1, 678], "3.10.20": [1, 2, 687], "3.10.26": [2, 1, 674], "3.2.10": [2, 1, 676], "5.1.10": [2, 1, 671], "1.8.04": [2, 1, 665], "1.8.09": [2, 1, 681], "1.8.10": [2, 2, 652], "1.8.13": [2, 1, 652], "1.8.21": [2, 1, 677], "1.12.01": [2, 2, 679], "1.9.06": [3, 2, 669], "1.9.07": [2, 3, 668], "1.9.22": [2, 1, 677], "2.6.15": [2, 2, 669], "2.6.18": [2, 2, 668], "2.6.20": [2, 1, 685], "2.6.40": [2, 1, 673], "3.10.32": [2, 2, 679], "2.9.14": [2, 1, 673], "3.9.13": [2, 1, 688], "2.4.16": [2, 2, 683], "2.5.23": [2, 1, 676], "3.6.09": [2, 1, 664], "3.6.08": [2, 1, 664], "3.6.17": [2, 1, 685], "3.6.05": [2, 1, 664], "3.6.06": [2, 1, 664], "3.6.10": [2, 1, 667], "3.6.11": [2, 1, 663], "3.6.12": [2, 1, 673], "3.6.13": [2, 1, 667], "3.6.15": [2, 1, 675], "3.6.16": [2, 1, 667], "3.13.04": [1, 2, 671], "3.13.05": [1, 2, 677], "3.13.01": [2, 1, 671], "3.13.02": [2, 1, 671], "2.1.35": [2, 1, 665], "2.1.38": [2, 1, 683], "2.1.41": [2, 1, 684], "3.2.28": [2, 1, 677], "2.8.26": [2, 2, 679], "2.12.09": [2, 1, 684], "3.12.12": [2, 2, 9999]};
  // Printed examples use the same equations and explanations as the board.
  function printedExample(d,sol){
    const data={...d};
    if(d.triangle && sol){
      // Keep the original 40° angle next to its calculation.
      const tagged=exampleMarkup(d,2,true).match(/<svg[\s\S]*?<\/svg>/);
      if(tagged){data.art=tagged[0];data.triangle=false}
    }
    if(!sol){data.lines=[];data.triangle=false}
    const body=exampleMarkup(data,data.lines.length,true);
    return body.replace('<div class="ex-lead">','<h3>'+escape(d.title)+'</h3><div class="ex-lead">')
      .replace(/<\/div>$/,sol?'</div>':'<div class="copy-lines"></div></div>');
  }
  function proofNotes(d,sol){
    return '<div class="ruled"></div><div class="proof-notes">'+printDiscovery(d,sol)+'</div>';
  }
  // Leave the tip for the outcome. Separate the forks far enough to fit
  // both stacked fractions, then place each at its own branch midpoint.
  function treeFraction(x,y,value,scale=1){
    const [a,b]=value.split('/');
    return `<g transform="translate(${x} ${y}) scale(${scale})" text-anchor="middle" font-size="14" stroke="none" fill="#a72837"><rect x="-14" y="-16" width="28" height="32" fill="white"/><text y="-3">${a}</text><path d="M-10 0H10" stroke="#a72837"/><text y="14">${b}</text></g>`;
  }
  function noteTree(page){
    for(const t of page.layout?.targets||[]){
      t.work=t.work.map(value=>{
        if(!value.includes('paint-order:stroke'))return value;
        // Several banks use a 32-unit leaf spacing. Stretch only the
        // vertical coordinates so even adjacent leaves have room.
        const scale=2;
        return value.replace(/viewBox="0 0 (\d+) (\d+)"/,(_,w,h)=>`class="tree-working" viewBox="0 0 ${w} ${h*scale}"`)
          .replace(/<path d="M([\d.]+) ([\d.]+)L([\d.]+) ([\d.]+)"([^>]*)\/><text x="([\d.]+)" y="([\d.]+)">([^<]+)<\/text><text [^>]*>([\d./]+)<\/text>/g,
            (_,x,y,u,v,stroke,tx,ty,c,f)=>{
              const branch=`<path d="M${x} ${y*scale}L${u} ${v*scale}"${stroke}/><text x="${tx}" y="${v*scale+5}" font-size="15">${c}</text>`;
              if(!f.includes('/')){
                const denominator=10**f.split('.')[1].length;
                f=Math.round(Number(f)*denominator)+'/'+denominator;
              }
              return branch+treeFraction((+x + +u)/2,(+y + +v)*scale/2,f,.9);
            });
      });
    }
    // The ordered-pairs investigation has a separate frame for each path.
    for(const d of page.discover||[]){
      if(d.title==='Does the first draw change the second?'){
        const initial=d.art[0].replace(/<text [^>]*>\d+\/\d+<\/text>/g,'');
        const coords=[[93,86.5,'2/3'],[93,145.5,'1/3'],[251,40.5,'1/2'],[251,74.5,'1/2'],[251,158.5,'2/2'],[251,193,'0/2']];
        d.art=[2,4,6].map(n=>initial.replace('</svg>',coords.slice(0,n).map(([x,y,f])=>treeFraction(x,y,f)).join('')+'</svg>'));
      }
      if(d.title!=='One of each colour')continue;
      d.art=d.art.map((art,i)=>art.replace(/<line x1="(\d+)" y1="(\d+)" x2="(\d+)" y2="(\d+)"([^>]*)\/><text [^>]*>([RG]) (\d+\/\d+)<\/text>/g,
        (_,x,y,u,v,stroke,c,f)=>{
          const start=+x===130?164:+x;
          return `<line x1="${start}" y1="${y}" x2="${u}" y2="${v}"${stroke}/><text x="${+u+16}" y="${+v+6}" fill="#133450" text-anchor="middle" font-size="18">${c}</text>`+
            (i?treeFraction((start + +u)/2,(+y + +v)/2,f,.9):'');
        }));
    }
    const coords=[[4,90,124,45],[4,90,124,135],[151,45,271,10],[151,45,271,80],[151,135,271,100],[151,135,271,170]];
    const update=markup=>markup.replace(/<svg [^>]*viewBox="0 0 (?:300 160|280 190)"[^>]*><line x1="(?:8|28)" y1="(?:80|95)" x2="(?:97|120)"[\s\S]*?<\/svg>/g,art=>{
      const entries=Array.from(art.matchAll(/<text [^>]*>([^<]+)<\/text>/g),m=>m[1]);
      const tree=coords.map(([x,y,u,v],i)=>
        `<line x1="${x}" y1="${y}" x2="${u}" y2="${v}" stroke="#163752" stroke-width="1.5"/>`+
        (entries.length?`<text x="${u+12}" y="${v+5}" fill="#163752">${entries.length===6?entries[i]:entries[2*i]}</text>`+(entries.length>6?treeFraction((x+u)/2,(y+v)/2,entries[2*i+1]):''):'')).join('');
      return `<svg class="branch-tree" viewBox="0 0 300 180" text-anchor="middle" font-size="15">${tree}</svg>`;
    });
    for(const q of page.qs||[page.i,page.we]){
      if(!q)continue;
      q[0]=update(q[0]);
      for(const step of q)if(Array.isArray(step))step[1]=update(step[1]);
    }
  }
  function activityNotes(d,sol){
    const heading='<h3>'+escape(d.title)+'</h3>';
    const copy='<div class="copy-lines"></div>';
    const wrap=(style,body)=>'<div class="investigation activity-notes '+style+'">'+heading+body+'</div>';
    const grid=(labels,rows)=>'<table class="observations"><thead><tr>'+labels.map(t=>'<th>'+t+'</th>').join('')+'</tr></thead><tbody>'+
      rows.map(row=>'<tr>'+row.map(t=>'<td>'+fmt(t)+'</td>').join('')+'</tr>').join('')+'</tbody></table>';
    const svg=(w,h,body)=>`<svg viewBox="0 0 ${w} ${h}" fill="#163752" font-size="15" text-anchor="middle">${body}</svg>`;
    const label=(x,y,t)=>`<text x="${x}" y="${y}">${t}</text>`;
    const line=(x,y,u,v,c='#c6d5df')=>`<path d="M${x} ${y}L${u} ${v}" stroke="${c}" fill="none"/>`;
    if(topic.key==='10-26'){
      const density=d.part===1;
      const cols=['Age (years)','Frequency'];
      if(density)cols.push('Width (years)','Guests per year');
      const rows=[['$15\\le a<20$','15'],['$20\\le a<50$','15']];
      if(density){
        rows[0].push(...(sol?['$20-15=5$','$15\\div5=3$']:['','']));
        rows[1].push(...(sol?['$50-20=30$','$15\\div30=0.5$']:['','']));
      }
      let graph=label(120,15,density?'Guests per year of age':'Frequency')+label(201,201,'Age (years)');
      for(let i=0;i<=35;i++){
        const x=41+i*9;
        graph+=line(x,22,x,162,i%5?'#e1eaf0':'#b2c5d3');
        if(i%5===0)graph+=label(x,179,15+i);
      }
      for(let i=0;i<=6;i++){
        const y=162-i*22;
        graph+=line(41,y,356,y)+label(21,y+5,density?i/2:i*2.5);
      }
      if(!density||sol){
        graph+='<rect x="41" y="30" width="45" height="132" fill="#16a59e" fill-opacity=".64" stroke="#086963"/>';
        graph+=`<rect x="86" y="${density?140:30}" width="270" height="${density?22:132}" fill="#eb9e25" fill-opacity=".64" stroke="#a2600b"/>`;
      }
      const art='<div class="party-graph"><div class="party-key"><span>15 ≤ a &lt; 20</span><span>20 ≤ a &lt; 50</span></div>'+svg(370,205,graph)+'</div>';
      const prompt=density?'Let’s presume that within each age group, the ages are evenly spread.':'Pablo is hosting a party. He counts how many people are between 15 and 20, and 20 and 50.';
      const question=density?'Show each calculation and explain what the area of each bar represents.':'Why is below graph somewhat unhelpful.<br>How could we fix it?';
      const result=density?fmt('$5\\times3=15$ and $30\\times0.5=15$. Both areas give the frequency. The height is the frequency density.')+'<div class="identity">'+fmt('$\\text{Frequency density}=\\dfrac{\\text{frequency}}{\\text{class width}}$')+'</div>':'Both groups have 15 guests. The second bar is six times as wide, so equal heights give it six times the area.';
      return wrap('party',prompt+'<div class="party-pair"><div>'+grid(cols,rows)+'<strong>'+question+'</strong>'+(sol?'<div>'+result+'</div>':copy)+'</div>'+art+'</div>'+(density?'':'How many guests are there per year of age in each group, on average?'));
    }
    if(topic.key==='10-62'){
      if(!d.part){
        const counters=s=>'<span class="bag">'+Array.from(s,c=>'<b class="ball-'+c+'">'+c+'</b>').join('')+'</span>';
        return wrap('bag-notes','<div>A bag holds four red counters and two green counters. '+counters('RRRRGG')+'</div>'+
          '<strong>Suppose the first counter is red. What is the chance of drawing red next?</strong>'+
          '<div class="bag-pair"><div><b>With replacement</b><br>Put the counter back and mix the bag.'+
          (sol?'<div>'+counters('RRRRGG')+fmt('$P(\\text{red next})=\\dfrac46$')+'</div>':copy)+'</div>'+
          '<div><b>Without replacement</b><br>Keep the counter out of the bag.'+
          (sol?'<div>'+counters('RRRGG')+fmt('$P(\\text{red next})=\\dfrac35$')+'</div>':copy)+'</div></div>');
      }
      function draw(replace){
        const values=replace?['4/6','2/6','4/6','2/6','4/6','2/6']:['4/6','2/6','3/5','2/5','4/5','1/5'];
        const fraction=i=>sol?'$\\dfrac{'+values[i].replace('/','}{')+'}$':'';
        const table=grid(['In the bag','Red (R)','Green (G)'],['Start','After red','After green'].map((t,i)=>[t,fraction(2*i),fraction(2*i+1)]));
        const branches=[[4,90,124,45],[4,90,124,135],[151,45,271,10],[151,45,271,80],[151,135,271,100],[151,135,271,170]];
        const tree=branches.map(([x,y,u,v],i)=>line(x,y,u,v,'#163752')+label(u+12,v+5,i%2?'G':'R')+(sol?treeFraction((x+u)/2,(y+v)/2,values[i]):'')).join('');
        return '<div><b>'+(replace?'With':'Without')+' replacement</b>'+svg(300,180,tree)+table+'</div>';
      }
      return wrap('tree-notes','<div>A bag holds four red counters and two green counters. Draw twice at random without replacement.</div>'+
        '<strong>Which branches would change if we put the first counter back?</strong><div class="bag-pair">'+draw(false)+draw(true)+'</div>'+
        (sol?'<div class="identity">Only the second draw changes. Replacing the first counter restores both starting probabilities. The probabilities at each fork add up to 1.</div>':copy));
    }
    // Match the blue and gold points to their heights at 30°. Plot
    // tangent in separate intervals to avoid joining across a pole.
    const blue='#215780',gold='#aa6d19',teal='#00796e',navy='#17354c';
    const graph=tangent=>{
      const scale=tangent?22:42;
      const radius=scale;
      let art=line(15,57,131,57,navy)+line(73,4,73,110,navy)+`<circle cx="73" cy="57" r="${radius}" fill="none" stroke="${navy}"/>`;
      if(tangent)art+=line(95,4,95,110,teal);
      for(let i=-4;i<=4;i++){
        const x=420+60*i;
        art+=line(x,5,x,110,i===0?navy:'#c6d5df')+label(x,127,String(i*90).replace('-','−')+'°');
      }
      for(let i=tangent?-2:-1;i<=(tangent?2:1);i++){
        const y=57-scale*i;
        art+=line(180,y,660,y,i?undefined:navy)+label(161,y+5,String(i).replace('-','−'));
      }
      if(sol){
        const a=Math.PI/6;
        const point=(x,y,c)=>line(73,57,x,y,c)+`<circle cx="${x}" cy="${y}" r="3.5" fill="${c}"/>`;
        const px=73+radius*Math.cos(a),py=57-radius*Math.sin(a);
        art+=point(px,py,blue);
        const projection=(x,y,c)=>`<path d="M${x} ${y}H440V57" stroke="${c}" stroke-dasharray="4 4" fill="none"/><circle cx="440" cy="${y}" r="3" fill="${c}"/>`;
        if(tangent){
          const h=57-scale*Math.tan(a);
          art+=line(73,57,95,h,teal)+projection(95,h,teal);
          for(let i=-3;i<=3;i+=2)art+=`<path d="M${420+60*i} 5v105" stroke="${teal}" stroke-dasharray="4 4"/>`;
        }else{
          const qx=73-radius*Math.sin(a),qy=57-radius*Math.cos(a);
          art+=point(qx,qy,gold)+projection(px,py,blue)+projection(qx,qy,gold);
        }
        for(const [f,c] of tangent?[[Math.tan,teal]]:[[Math.sin,blue],[Math.cos,gold]]){
          let path='',pen='M';
          for(let i=-360;i<=360;i++){
            const y=57-scale*f(i*Math.PI/180);
            if(y<4||y>110){pen='M';continue}
            path+=pen+(420+i*2/3).toFixed(1)+' '+y.toFixed(1);
            pen='L';
          }
          art+=`<path d="${path}" fill="none" stroke="${c}" stroke-width="2"/>`;
        }
      }
      return svg(684,132,art);
    };
    return wrap('traces','<div>Mark the point for 30° and a second point a quarter-turn ahead. Trace sine in blue and cosine in gold.</div>'+graph(false)+
      '<div>Extend the radius line to the vertical tangent. Where is tangent undefined?</div>'+graph(true)+
      (sol?'<div class="identity">'+fmt('The blue point’s horizontal coordinate gives the gold point’s height. At $\\pm90^\\circ$ and $\\pm270^\\circ$ the radius is parallel to the tangent and $\\cos x=0$. We cannot divide by zero.')+'</div>':copy));
  }

  // Origin and pixels per unit measured on each original sheet rendered at
  // 90 dpi. Use the printed scale, including unused space beyond the data.
  const calibration={
    '2.11.16':{
      0:[161.9,285.5,19.57,19.57],1:[460.1,261.6,.421,20.55],
      6:[210.6,921.3,23.71,23.5],7:[517.8,901,.498,24.19]
    },
    '2.11.17':[[206.3,293,19,18.6],[511.4,293.6,12.27,27.9],[211.6,539.6,24.24,21.18],[516.5,542,1,12]],
    '2.11.15':[
      [211.6,275.9,24.29,24.24],[520.4,276.8,24.13,24.1],
      [211,574.9,.507,24.7],[520,574.6,24.05,23.85],
      [210.9,873.5,24.68,24.57],[522.4,875.2,.502,24.61]
    ],
    '3.11.10':[
      [159,261.6,23.48,23.54],[371.5,261.8,23.25,23.25],[583.6,263.6,23.31,23.31],
      [160.4,552.9,23.23,23.1],[371.3,555.2,23.25,23.37],[583.4,509.9,23.59,23.48],
      [70,913.3,22.9,22.88],[282.6,913.2,22.83,22.79],[583.2,847.6,23.31,23.32]
    ],
    '3.11.13':[
      [159.3,247.2,23.29,23.42],[373.6,239.2,22.39,22.43],[583.7,242.4,22.98,23.01],
      [160.6,553.9,23.59,23.64],[370.3,556.3,23.49,23.54],[583.8,535.8,23.13,23.41],
      [160,844.3,23.07,23.18],[371.5,843.8,22.52,22.57],[584.2,848.7,23.24,23.24]
    ],
    '3.11.16':[
      [71.7,329.4,22.72,22.61],[283.5,330,22.55,22.47],[494.1,333.4,22.83,22.72],
      [206.7,531.2,23.48,23.34],[420.4,537,23.62,23.47],[584,555.2,23.81,23.95],
      [159,844.4,23.11,23.2],[371.2,845.6,23.26,23.53],[584.3,849.5,23.24,23.49]
    ],
    '3.11.21':[
      [71.3,327.9,22.29,22.26],[281.8,328.5,22.78,22.72],[494.5,332.5,22.86,22.76],
      [70.9,621.7,22.72,22.69],[282,625.3,22.83,22.76],[582.8,556.2,23.16,23.37],
      [159.5,846.6,23.83,23.81],[370.7,844.2,23.24,23.45],[585,848,23.18,23.19]
    ],
    '3.11.24':[
      [160,260.2,23.47,23.51],[370.3,258.2,22.78,23.05],[495.3,326.7,22.71,22.61],
      [69.9,619.2,22.84,22.73],[282.6,621.3,22.96,22.88],[583.5,555.2,23.53,23.71],
      [160,841.5,23.14,23.33],[372.1,844.5,23.49,23.73],[583.4,842.7,23.39,23.27]
    ],
    '3.11.14':[
      [74.5,292.6,22.04,22.1],[286.4,291.3,21.77,21.62],[499.8,291.3,21.6,21.55],
      [78.7,523.1,20.73,20.65],[290.9,523.5,20.77,20.59],[503.8,523.4,20.8,20.77],
      [159,692.6,21.91,21.76],[372,693,22,21.84],[584,692.5,22.04,22],
      [159.6,920.2,21.93,21.83],[371.6,920.7,22.18,21.99],[583.5,921.3,22.04,22.11]
    ],
    '3.11.11':[
      [77.5,291.2,21.1,21.1],[288.6,292.3,21.25,21.27],[503.2,293.3,20.82,20.97],
      [157.5,459.7,22.29,22.28],[367,481.4,22.58,22.69],[583.8,461.7,22.2,22.34],
      [158,707.5,23.1,23.07],[344.2,734.2,23.06,23.16],[559.7,710.9,23.39,23.45],
      [157.5,939,22.55,22.91],[367.9,869.5,23.17,23.28],[582.6,880.3,23.75,23.87]
    ],
    '3.11.18':[
      [69.4,295.2,22.36,22.4],[283,298,22.04,22.05],[494.5,296,22.41,22.52],
      [71.6,521.9,22.29,22.15],[282.5,525.5,22.49,22.43],[495.6,522.6,22.31,22.15],
      [136.2,713.6,22.23,22.17],[347.9,711.1,23.56,23.55],[581.7,707.8,22.96,22.97],
      [158.5,940.3,23.71,23.66],[348.7,948.9,22.8,22.85],[559.8,971.1,23.84,23.73]
    ],
    '3.11.19':[
      [66,296.6,22.46,22.66],[279.8,299.4,23.49,23.49],[498.3,297.3,22.55,22.43],
      [157.9,481.4,23.19,23.19],[372.3,457.3,23.87,23.68],[502.6,520.8,22.22,22.12],
      [74.1,751.5,21.39,21.44],[290.9,750.3,21.14,21.21],[588.3,687.3,23.26,23.17],
      [156,890.1,23.24,23.05],[373,920.2,21.95,22.01],[588.5,896.2,22.59,22.63]
    ],
    '3.11.22':[
      [158.8,238.7,22.24,22.42],[348.5,272.1,22.71,22.66],[498.5,289.3,21.77,21.86],
      [159.9,454.8,22.56,22.88],[372.2,455.5,22.42,22.59],[583.8,431.7,22.34,22.27],
      [158.5,658.3,22.09,22.13],[371.4,641,21.94,21.96],[585.5,664.4,22.16,22.22],
      [159.3,894.4,22.81,22.74],[371.2,935.5,22.78,23.02],[582.9,939.4,23.17,23.34]
    ],
    // Symmetry cells use the top left corner and count downwards.
    '3.11.02':[
      [85.5,177.2,24.37,24.48],[298.6,177.7,24.33,24.39],[511.2,177.2,24.27,24.41],
      [86.4,393.5,24.3,24.38],[298.4,393.5,24.5,24.51],[511.4,394.2,24.16,24.27],
      [85.5,611.5,24.32,24.51],[297.6,611.5,24.48,24.51],[511.3,610.9,24.5,24.7],
      [85.6,828.1,24.34,24.42],[298,829.4,24.53,24.49],[511.7,828.5,24.35,24.38]
    ],
    '3.11.04':[
      [85.7,177,24.46,24.39],[298.6,177,24.54,24.49],[511.7,177,24.13,24.23],
      [86.2,393.9,24.32,24.39],[298.7,394.5,24.3,24.33],[510.8,393.4,24.41,24.48],
      [86.4,612.5,24.43,24.39],[299.4,611.8,24.29,24.43],[512.4,611.9,24.11,24.29],
      [86.4,828.9,24.24,24.3],[298.8,829.6,24.2,24.38],[510.8,829.2,24.26,24.34]
    ],
    '3.11.07':[
      [82,286.5,20.25,20.2],[294.5,287.8,20.4,20.3],[515.2,290.1,20.6,20.6],
      [160.2,460.1,21.95,21.95],[372.6,461,22.55,22.67],[562.4,484.1,21.75,21.7],
      [137.6,712.1,21.7,21.67],[415.5,668.2,21.85,21.75],[506.1,748.2,20.4,20.35],
      [202.8,897.4,21.77,21.65],[293.5,976.2,20.35,20.25],[639.7,963,22.15,22]
    ],
    '4.2.21':[[96,645,2.79,141,[0,20,40,80,90],[1.2,1.6,1.1,1.4]],[426,644,3.05,154.8,[0,10,35,50,70],[.5,1.2,1.6,.8]],[735.3,632,8.887,84.33,[0,4,8,16,22,25],[.75,1.25,2.75,2.5,2]]],
    '4.2.22':[[103.5,625,2.42,148.3,[0,20,60,90,100],[.8,1.2,1.5,1],[0,3]],[419.2,649.5,4.903,144,[0,5,15,30,50],[.4,1.7,1.8,1.1],[0,1]],[737,652,8.738,97.7,[0,4,10,18,24,28],[.5,1.5,3,2.5,1.25],[2,3,4]]],
    '4.2.17':[[304,344,2.83,5.5],[791,349.5,3.22,4.6],[305,647,6.5,2.81],[789,642,1.395,4.3]],
    '2.11.01':[[214.5,433.5,43.2,21.65],[531.5,481,43.3,21.6],[213,842.5,43.7,21.9],[530,953.5,42.1,16.85],[213,257.5,42.4,21.25],[513.5,331.5,30.4,21.32],[127.5,904,33.23,23.25],[530.5,956.5,31.92,22.34]],
    '2.11.06':[[211,470.5,65.7,21.8],[489.5,416,54.5,18.85],[808,531.5,49.9,10.95]],
    '2.11.07':[[211,463.5,32.1,32.1],[512,465,27,26.4],[822,548.5,27.65,26.9]],
    '2.11.08':[[89.9,646.5,69.4,24.95],[393,628,155.5,15.05],[948.5,643.5,64,30.42]],
    '2.11.09':[[331.2,253.5,.931,115.3],[331,555.5,.931,115.3],[329.4,859,.939,57.7]],
    '2.11.12':[[339.5,350.3,68.6,21.2],[235.5,894.5,68.5,26],[302.5,412.5,68.7,26.1],[372,806,72.6,59.7]],
    '2.11.13':[[290,614.5,72.1,72],[760.5,596.5,99.1,67.8],[104,632.5,65.4,65.3],[779,489.5,73.8,74]]
  };
  // Location of each written answer in the blank space on its source sheet.
  function addField(t,x,y,w,h,step=t.work.length,answer=t.work[step-1]){
    t.plot.push({x:x/7.4415,y:y/10.524,w:w/7.4415,h:h/10.524,step,answer});
  }
  const descriptions=['3.11.10','3.11.13','3.11.16','3.11.21','3.11.24'];
  for(const p of pagesForClass){
    if(descriptions.includes(p.id)){
      for(const t of p.layout.targets){
        t.plot=[{graph:true}];
        const x=58+212.5*(t.idx%3),y=342+292*Math.floor(t.idx/3);
        let answer=t.work.at(-1);
        if(p.id==='3.11.10'&&t.idx===6)answer='Reflect in $y=x$.';
        if(p.id==='3.11.10'&&t.idx===8)answer='Reflect in $y=-x$.';
        if(t.work[1].startsWith('$k=')){
          addField(t,x,y,201,26,2);
          addField(t,x,y+26,201,28,t.work.length,answer.replace(/k=.*?=\(/,'C=('));
        }else addField(t,x,y,201,54,t.work.length,answer);
      }
      continue;
    }
    if(p.id==='2.11.16'||p.id==='2.11.17'){
      for(const t of p.layout.targets){
        const i=t.idx;
        t.plot=calibration[p.id][i]?[{graph:true}]:[];
        if(p.id==='2.11.16'){
          if(i<2)addField(t,251+303*i,228,104,56);
          else if(i<6)addField(t,66+(i%2)*310,i<4?473:644,290,39);
          else addField(t,118+(i%2)*310,709,215,28);
        }else if(i<2){
          addField(t,i?376:67,225,101,41,2,i?'$(3,-2)$':'$(1,2)$');
        }else if(i<4){
          addField(t,205+(i%2)*310,653,149,35,2);
          addField(t,205+(i%2)*310,702,149,35,4);
        }else addField(t,65+(i%2)*310,922,290,56);
      }
    }
    if(p.id==='2.11.15'||p.id?.startsWith('3.11.')&&calibration[p.id]){
      for(const t of p.layout.targets)t.plot=[{graph:true,step:t.work.length}];
    }
    if(p.id==='4.2.22'){
      // Part (b) establishes 2/5 and (c) establishes 5/4 in the first line.
      for(const t of p.layout.targets)for(const r of t.plot){
        if(t.label==='(b)'&&r.answer==='0.4'||t.label==='(c)'&&r.answer==='1.25')r.step=1;
      }
    }
    if(p.id==='2.11.13'){
      // Gradient answers belong under the two original prompts above the graph.
      const second=p.sheet.endsWith('-2.svg');
      const slopes=second?[[0.6,2.1],[-1.5,0]]:[[2,-1],[3,-2]];
      for(const t of p.layout.targets)slopes[t.idx].forEach((m,i)=>{
        t.plot.push({x:8+t.idx*44.6,y:(second?18:22)+i*10.5,w:34,h:7,step:3+i,answer:'$m'+(m?'\\approx ':'=')+m+'$'});
      });
    }
  }
  function plotConclusion(p,t){
    if(p.id==='3.11.02')return 'Check each dashed line. Every shaded square must have a matching reflection.';
    if(p.id==='3.11.04')return 'Turn the grid about its centre to check the required order.';
    if(p.id==='3.11.07')return 'Join the reflected vertices in order. Close the shape.';
    if(p.id.startsWith('3.11.'))return 'Join the image vertices in order. Close the shape.';
    if(p.id==='4.2.21'&&t.idx===2)return 'Third bar area $8\\times2.75=22.$';
    if(p.id.startsWith('4.2.2'))return 'Check each area. Width × density gives the frequency.';
    if(p.id==='4.2.17')return 'Check the final height against the total frequency.';
    if(p.id==='2.11.15')return 'Draw the transformed curve on the original axes.';
    if(p.id==='2.11.13')return 'Read two points on each tangent.';
    if(p.id==='2.11.12')return 'Read the intersections on the original grid.';
    return 'Trace the curve through the plotted points. Keep separate branches apart.';
  }
  function plotOnSource(host,p,t,box){
    const key=p.id,n=t.n,step=t.plot.find(r=>r.graph).step;
    const idx=t.label.startsWith('(')?t.label.charCodeAt(1)-97:t.idx;
    const [ox,oy,sx,sy,edges,density,given=[]]=calibration[key][idx];
    const width=p.layout.width*1.25,height=p.layout.height*1.25;
    const X=x=>ox+sx*x,Y=y=>oy-sy*y;
    const point=(x,y)=>'<circle cx="'+X(x)+'" cy="'+Y(y)+'" r="3.2" fill="#b01c35"/>';
    const guide=([a,b],[c,d])=>'<path d="M'+X(a)+' '+Y(b)+'L'+X(c)+' '+Y(d)+'" stroke="#096e69" stroke-dasharray="5 3" stroke-width="1.8" fill="none"/>';
    const curve=points=>'<polyline points="'+points.map(([x,y])=>X(x)+','+Y(y)).join(' ')+'" stroke-width="2.2" fill="none" stroke="#b01c35"/>';
    let ink='';
    if(key==='2.11.16'){
      if(idx===0)ink=guide([0,-2],[0,1])+point(0,-2)+point(0,1);
      if(idx===1)ink=point(90,1)+(n>1?guide([90,1],[90,4])+point(90,4):'');
      if(idx===6)ink=point(0,4);
      if(idx===7)ink=guide([-180,1],[180,1])+(n>1?guide([0,2],[120,2])+point(0,2)+point(120,2):'');
    }else if(key==='2.11.17'){
      // The sketches are unnumbered. Use the labelled point to set the scale.
      // In (c)(ii) x = -7 lies outside the supplied axes. Keep it beside (ii).
      if(n>=2)ink=point(...[[1,2],[3,-2],[-1,2],[0,1.5]][idx]);
      if(idx===3&&n>=4)ink+=point(0,3);
    }else if(descriptions.includes(key)){
      for(const line of t.work.slice(0,n)){
        const centre=line.match(/C=\((-?\d+),(-?\d+)\)/);
        if(centre)ink+=point(+centre[1],+centre[2]);
        const pair=line.match(/\((-?\d+),(-?\d+)\)\\mapsto\((-?\d+),(-?\d+)\)/);
        if(pair){
          const [a,b,c,d]=pair.slice(1).map(Number);
          ink+=point(a,b)+point(c,d)+guide([a,b],[c,d]);
        }
      }
      const mirror=key==='3.11.10'?[
        [[0,-3],[0,4]],[[-4,0],[4,0]],[[1,-3],[1,4]],
        [[-4,-1],[4,-1]],[[-2,-3],[-2,4]],[[-4,-2],[4,-2]],
        [[0,0],[7,7]],[[0,3.5],[8,3.5]],[[-4,4],[3,-3]]
      ][idx]:key==='3.11.24'?{1:[[-1,-3],[-1,4]],6:[[-4,1],[4,1]]}[idx]:null;
      if(mirror&&n>=(key==='3.11.10'&&(idx===6||idx===8)?3:2))ink+=guide(...mirror);
      if(n>=3&&t.work[1].startsWith('$k=')){
        const [centre,p1,p2]=key==='3.11.21'?[
          [[0,0],[4,6],[6,2]],[[0,0],[3,3],[6,3]],[[0,0],[4,2],[8,6]],
          [[8,1],[0,3],[0,7]],[[1,6],[4,0],[7,3]],[[-4,2],[0,-2],[4,-2]],
          [[0,1],[1,-2],[3,4]],[[3,2],[-3,0],[-2,2]],[[3,-2],[-3,-2],[3,4]]
        ][idx]:{2:[[0,3],[6,1],[8,5]],7:[[-2,3],[-2,-3],[4,3]]}[idx];
        ink+=guide(centre,p1)+guide(centre,p2);
      }
    }else if(key==='3.11.02'||key==='3.11.04'){
      for(const line of t.work.slice(0,Math.min(n,step-1))){
        for(const [,row,col] of line.matchAll(/row (\d+) column (\d+)/g)){
          ink+='<rect x="'+(X(col-1)+1)+'" y="'+(Y(1-row)+1)+'" width="'+(sx-2)+'" height="'+(sy-2)+'" fill="#b01c35" fill-opacity=".65" stroke="#9b1532"/>';
        }
      }
    }else if(key.startsWith('3.11.')){
      const vertices=[];
      for(const line of t.work.slice(0,Math.min(n,step-1))){
        const centre=line.match(/C=\((-?[\d.]+),(-?[\d.]+)\)/);
        if(centre)ink+='<circle cx="'+X(+centre[1])+'" cy="'+Y(+centre[2])+'" r="4" fill="none" stroke="#096e69" stroke-width="1.7"/>';
        const pair=line.match(/\\mapsto\((-?[\d.]+),(-?[\d.]+)\)/);
        if(pair)vertices.push([+pair[1],+pair[2]]);
      }
      // (a)–(c) have printed mirror lines. (d) and (e) use the axes.
      const mirror=key==='3.11.07'?[
        [[1,-2],[1,5]],[[-2,2],[5,2]],[[-2,-4],[-2,3]],[[0,3],[8,3]],
        [[-6,-1],[2,-1]],[[0,0],[7,7]],[[-6,6],[1,-1]]
      ][idx-5]:key==='3.11.22'?{
        1:[[2,-1],[2,5]],5:[[-4,-1],[4,-1]],10:[[-2,-2],[4,4]]
      }[idx]:null;
      if(mirror)ink+=guide(...mirror);
      ink+=vertices.map(a=>point(...a)).join('');
      if(n>=step&&vertices.length)ink+=curve([...vertices,vertices[0]]);
    }else if(density){
      density.forEach((d,i)=>{
        if(!given.includes(i)&&n>=i+(key==='4.2.21'?2:4))ink+='<rect x="'+X(edges[i])+'" y="'+Y(d)+'" width="'+(edges[i+1]-edges[i])*sx+'" height="'+d*sy+'" fill="#08847f" fill-opacity=".23" stroke="#096e69" stroke-width="1.8"/>';
      });
    }else if(key==='4.2.17'){
      const dots=t.work.slice(0,8).flatMap((s,i)=>{
        const pair=s.match(/\((\d+),(\d+)\)/);
        return pair&&n>i?[[+pair[1],+pair[2]]]:[];
      });
      ink=dots.map(a=>point(...a)).join('')+(n>=9?curve(dots):'');
    }else{
      // Read the data coordinates from the two labelled scales, never
      // superimpose a second set of axes, text or a white background.
      const source=new DOMParser().parseFromString(t.work[step-1],'image/svg+xml');
      const scale=(selector,attr,offset)=>{
        const labels=[...source.querySelectorAll(selector)],a=labels[0],b=labels.at(-1);
        const slope=(Number(b.textContent)-Number(a.textContent))/(b.getAttribute(attr)-a.getAttribute(attr));
        return v=>Number(a.textContent)+(v+offset-a.getAttribute(attr))*slope;
      };
      const x=scale('text[y="245"]','x',0),y=scale('text[x="28"]','y',4);
      const dots=[...source.querySelectorAll('circle')];
      const equations=key==='2.11.12',gradient=key==='2.11.13';
      if(key==='2.11.15'){
        if(idx===1)ink+=point(-2,0)+point(-1,0);
        if(n>=2)for(const [,a,b] of t.work[1].matchAll(/\\mapsto\((-?\d+),(-?\d+)\)/g))ink+=point(+a,+b);
      }
      if(equations&&n>=step-1){
        // The first line(s) supply points on the curve. The subsequent
        // equation readings establish the intersections separately.
        const samples=[
          [[0,6],[1,6],[2,4]],[[0,3],[2,-1],[4,3]],
          [[-2,0],[0,8],[1,9],[2,8],[4,0]],[[-2,-2],[-1,2],[0,0],[1,-2],[2,2]]
        ];
        ink+=samples[idx].map(a=>point(...a)).join('');
      }
      if(gradient){
        const readings=[
          [[[1,0],[3,4]],[[-2.5,2],[-.5,0]]],
          [[[-2,.25],[-1,3.25]],[[.5,4],[2,1]]],
          [[[1,.2],[3,1.4]],[[3,1.1],[4.8,4.88]]],
          [[[1,2/3],[2.5,-19/12]],[[-2,-5/6],[0,-5/6]]]
        ];
        readings[idx].forEach(([[a,b],[c,d]],i)=>{
          if(n<step+i+1)return;
          ink+=point(a,b)+point(c,d);
          if(d!==b)ink+='<path d="M'+X(a)+' '+Y(b)+'H'+X(c)+'V'+Y(d)+'" fill="none" stroke="#096e69" stroke-dasharray="4 3" stroke-width="1.6"/>';
        });
      }
      dots.forEach((el,i)=>{
        const a=x(+el.getAttribute('cx')),b=y(+el.getAttribute('cy'));
        let at=i+1;
        if(key==='2.11.09')at=2+Math.round(a/30);
        if(key==='2.11.07')at=1+(idx===0?[-4,-2,-1,0,1,2,4]:[-5,-2,-1,0,1,2,5]).indexOf(Math.round(a));
        if(gradient)at=step;
        if(equations)at=step+(i<(idx===3?3:2)?1:2);
        if(n>=at)ink+=point(a,b);
      });
      if(n>=step)source.querySelectorAll('polyline').forEach((el,i)=>{
        if((gradient||key==='2.11.15')&&!i)return;
        if(equations&&i&&n<step+i+(idx<2?1:0))return;
        const pts=el.getAttribute('points').trim().split(/\s+/).map(pair=>pair.split(',').map(Number)).map(([u,v])=>[x(u),y(v)]);
        // The printed grids end inside the reference diagrams for these two curves.
        if(equations&&i)ink+=guide(pts[0],pts.at(-1));
        else if(equations&&idx===3)ink+=curve(pts.filter(([,y])=>y>=-2.48));
        else if(key==='2.11.07'&&idx===2)ink+=curve(pts.filter(([,y])=>y<=10.4));
        else ink+=curve(pts);
      });
    }
    const view=[box.x*width/100,box.y*height/100,box.w*width/100,box.h*height/100];
    host.insertAdjacentHTML('beforeend','<svg class="worksheet-ink" data-target="'+t.idx+'" viewBox="'+view.join(' ')+'" aria-label="Work on the original graph">'+ink+'</svg>');
  }

  // Blank entries on the three printed frequency worksheets. Positions
  // refer to the full page, with the first printed example left intact.
  function prepareFrequencies(p){
    if(!['4.2.01','4.2.03','5.2.10'].includes(p.id))return;
    for(const t of p.layout.targets){
      const i=t.idx;
      const blank=(x,y,step,value,width=48)=>{
        t.fills.push({x:(x-width/2)*100/740,y:(y-7.5)*100/524,w:width*100/740,h:15*100/524,step,answer:'$'+value+'$'});
      };
      t.fills=[];
      if(p.id==='5.2.10'){
        const cols=[[126,176,226],[345,398,448],[566,622,668],
          [108,150,192,234],[328,370,412,454],[548,590,632,674],
          [107,153,195,235],[328,370,412,454],[548,590,632,674]];
        // Row/column pairs in the order established by the working.
        const order=['12 32 23 21 31','22 32 13 11 31','22 11 32 13 33',
          '13 21 33 24 22 32','34 12 23 24 11 21','12 24 11 23 31 33',
          '22 41 11 32 33 14 34','33 42 13 11 44 21 24','41 21 12 13 24 33 34'];
        order[i].split(' ').forEach(([r,c],j)=>{
          const value=t.work[j].match(/=(\d+)\$$/)[1];
          blank(cols[i][c-1],[137,270,403][Math.floor(i/3)]+(r-1)*18,j+1,value,36);
        });
      }else if(p.id==='4.2.03'||i<3){
        const grouped=p.id==='4.2.03';
        const x=(grouped?[197,406,649,193,417,640]:[185,412,632])[i];
        for(let j=i%3===0?1:0;j<(i<3?4:5);j++){
          blank(x,(i<3?209.5:397.5)+18*j,j+1,t.work[j].match(/(\d+)\s*\$$/)[1]);
        }
      }else{
        blank([185,422,632][i-3],[452,398,452][i-3],1,[4,5,6][i-3]);
        const slots=i===3?[6,10,11,13,15]:i===4?[3,4,8,9,11,12,13,16]:Array.from({length:18},(_,j)=>j);
        slots.forEach((slot,j)=>{
          const step=i===5?3+Math.floor(j/6):3;
          blank([59,282,506][i-3]+(slot%6)*35,326+Math.floor(slot/6)*15.5,step,
            t.work[step-1].match(/\d+/g)[i===5?j%6:j],29);
        });
      }
    }
  }


  // Additional white space measured within each printed target. Coordinates
  // are percentages of that cell. Key by sheet, as page 2 can restart at (a).
  const extraSpace={
    "1.11.04-1.svg":[null,null,null,null,null,null,null,null,null,null,null,null,null,[2,37,96,19],null,null],
    "1.12.01-1.svg":[null,null,null,null,null,null,null,null,null,null,null,null,[71,49,27,47],[72,49,26,47]],
    "1.9.11-1.svg":[[46,3,14,95],[74,61,13,37],[74,3,13,95],[46,3,14,95],[46,3,14,95],[46,3,14,95],[46,3,14,93]],
    "2.3.27-1.svg":[null,null,null,null,[60,29,38,21],null,[66,31,32,39],null,null,[2,81,36,17],null],
    "2.3.28-1.svg":[[75,47,23,27],[53,47,21,21],[53,47,27,21],[70,47,28,27],[2,49,42,27],[2,49,44,27],[71,47,27,29],[53,47,45,29],[68,47,30,29],[2,49,42,25],null,null,null,null,null,null,null,null,null,null],
    "2.3.29-1.svg":[null,null,null,null,[61,33,37,29],[61,33,37,27],[31,41,40,25],[61,33,37,27],null,null,null,null,null,null,null,null],
    "2.3.41-1.svg":[[2,81,96,17],[2,81,96,17],[2,83,96,15],[2,83,96,15],[2,83,96,15],[2,83,96,15],[2,83,96,15],[2,83,96,15],[2,83,96,15],[2,83,96,15],[2,81,96,17],[2,83,96,15]],
    "2.3.42-1.svg":[[2,85,96,13],[2,83,96,15],[2,83,96,15],[2,83,96,15],[2,83,96,15],[2,83,96,15],[2,83,96,15],[2,83,96,15],[2,83,96,15],[2,81,96,17],[2,81,96,17],[2,83,96,15]],
    "2.5.17-1.svg":[[80,61,18,19],[79,59,19,21],[80,61,18,19],[80,61,18,19],[80,85,18,13]],
    "2.6.20-1.svg":[null,null,null,null,[2,25,96,59],[2,25,96,59],[2,25,96,59],[1,25,97,59],null,null,null,null],
    "2.6.27-1.svg":[[2,53,96,21],[2,57,96,19],[2,55,96,19],null,null,null],
    "2.9.03-1.svg":[[43,3,19,79],[43,3,19,81],[43,3,19,87],[1,29,93,67],[1,29,93,67],[1,29,93,67],[1,29,95,67]],
    "2.9.09-1.svg":[[43,3,19,79],[43,3,19,81],[43,3,19,87],[1,27,92,69],[1,27,91,69],[1,27,92,69],[1,27,95,69]],
    "3.1.26-1.svg":[null,null,null,null,null,null,null,null,[66,47,32,51]],
    "3.1.30-1.svg":[null,null,null,null,null,null,null,null,null,[2,85,43,13],null,null,null,null],
    "3.12.04-1.svg":[[2,45,96,53],[2,47,96,51],null,null,null,null],
    "3.12.05-1.svg":[[46,73,52,25],[46,73,52,25],[37,29,61,37],[45,29,53,27],[47,73,51,25],[2,73,53,25],[2,13,58,35],[2,25,58,25],[2,59,49,19]],
    "3.12.12-1.svg":[[2,33,96,65],[2,33,96,65],[2,33,96,65],[2,33,96,65],[2,33,96,65],[2,33,96,65],[2,33,96,65],[2,33,96,65],[2,33,96,65],[2,33,96,65],[2,33,96,65],[2,33,96,65]],
    "3.13.04-1.svg":[[83,77,15,21],[83,77,15,21],null,[56,63,42,35],[55,63,43,35],null,null,null,null,null],
    "3.13.05-1.svg":[null,null,[2,43,62,55],[2,49,63,49],null,null,null,null,null,null],
    "3.13.06-1.svg":[[70,83,28,15],[20,81,31,17],[65,37,33,15]],
    "3.13.09-1.svg":[[63,55,35,43],[63,57,35,41],[15,39,35,41],[63,49,35,31]],
    "3.13.11-1.svg":[[63,63,35,35],[64,59,34,39],[2,43,57,19],[63,61,35,37]],
    "3.13.12-1.svg":[null,null,null,[8,31,90,21]],
    "3.2.01-1.svg":[null,null,null,null,null,null,null,null,null,[54,33,45,63],[30,77,68,19],[30,75,67,21]],
    "3.2.09-1.svg":[null,null,null,null,null,null,null,null,null,[52,33,47,65],[51,33,47,65],[48,33,49,65]],
    "3.2.14-1.svg":[null,null,null,null,null,null,null,null,null,[35,33,64,65],[39,33,59,65],[1,79,96,19]],
    "3.2.25-1.svg":[[51,25,47,27],[1,25,38,17],[65,27,33,25],[1,39,38,19],[1,85,97,13],[72,85,26,13]],
    "3.2.26-1.svg":[null,[51,83,47,15],null,null,null,[84,85,14,13]],
    "3.4.05-1.svg":[null,[52,37,46,15],[61,27,37,17],[2,35,44,13],[47,37,51,15],[2,85,96,13],[54,29,44,13],[2,29,50,17],null],
    "3.5.04-1.svg":[null,null,[2,19,45,29],null,null,null,null,[66,17,32,35],[19,85,56,13],null,null,null],
    "3.5.06-1.svg":[[69,37,29,17],[40,85,58,13],null,[61,61,37,17],null,[14,85,47,13],[35,63,32,35],[68,17,30,17],null,[43,73,28,23],[27,83,61,13],null],
    "3.5.08-1.svg":[null,null,null,null,null,null,null,null,null,null,null,[2,85,67,13]],
    "3.5.10-1.svg":[null,null,null,[55,85,43,13],null,[2,85,96,13],null,null,null,[34,57,34,19],null,null],
    "3.5.11-1.svg":[null,null,null,[2,81,96,17],null,null,null,null,null,[59,85,39,13],[62,17,36,33],null],
    "3.5.19-1.svg":[[2,19,54,13],[26,61,47,13],[21,61,47,13],null,[24,55,55,13],[26,63,52,13],[30,63,42,13],null,[37,83,35,15],null,null,null],
    "3.5.21-1.svg":[null,null,null,[43,17,28,33],null,[28,83,70,15],null,[1,81,97,17],null,null,null,[28,45,44,13]],
    "3.6.04-1.svg":[null,null,[63,27,35,29],[35,69,32,13],[34,41,35,13],[69,85,29,13],[61,85,37,13],[58,85,40,13],[65,23,33,13],null,[2,85,96,13],[70,85,28,13]],
    "3.6.05-1.svg":[[63,85,35,13],[60,85,38,13],[60,85,38,13],[64,79,34,19],null,[68,85,30,13],[23,67,44,13],[60,85,38,13],[59,85,39,13],[65,57,33,41],null,null],
    "3.6.06-1.svg":[[19,65,39,19],[69,65,29,33],[69,63,29,35],[16,69,43,13],[13,37,46,13],[68,61,30,37],[70,67,28,31],[65,79,33,19],[67,21,31,37],[69,63,29,35],null,[70,63,28,35]],
    "3.6.07-1.svg":[[20,63,53,13],null,null,[79,85,19,13],[41,77,22,15],[75,85,23,13],[74,85,24,13],[77,85,21,13],[37,31,29,13],[25,63,51,13],[32,69,37,13],[73,85,25,13]],
    "3.6.08-1.svg":[[59,85,39,13],[63,85,35,13],[16,39,44,13],[68,65,30,33],[12,61,51,13],[70,63,28,35],[68,61,30,37],[61,85,37,13],[70,63,28,35],[69,17,29,13],null,null],
    "3.6.09-1.svg":[[69,63,29,35],[70,67,28,31],[69,53,29,35],[68,61,30,37],[63,85,35,13],[70,65,28,33],[77,73,21,25],[66,59,32,39],[70,65,28,33],[26,59,39,15],null,null],
    "3.6.10-1.svg":[[64,79,34,19],[68,83,30,15],[65,79,33,19],[65,57,33,41],[67,61,31,37],[68,61,30,37],[69,65,29,33],[62,83,36,15],[67,65,31,33],[68,61,30,37],null,null],
    "3.6.11-1.svg":[[64,79,34,19],[67,61,31,37],[68,63,30,35],[66,59,32,39],[68,61,30,37],[59,85,39,13],[67,61,31,37],[11,43,50,13],[64,79,34,19],[69,63,29,35],null,[59,27,39,29]],
    "3.6.12-1.svg":[[63,79,35,19],[17,67,44,13],[69,63,29,35],[66,29,32,39],[68,65,30,33],[55,17,43,13],[65,17,33,35],[13,65,46,13],[78,73,20,25],[76,21,22,27],[67,27,31,33],[59,31,39,47]],
    "3.6.13-1.svg":[[67,47,31,37],[69,63,29,35],[68,63,30,35],[70,67,28,31],[70,83,28,15],[67,73,31,25],[65,57,33,41],[71,69,27,29],[66,39,32,39],[58,17,40,13],null,null],
    "3.6.15-1.svg":[[75,59,23,27],[75,59,23,27],[60,85,38,13],[70,27,28,15],[75,73,23,25],[82,85,16,13],[74,85,24,13],[38,73,33,13],[41,71,32,15],[74,57,24,29],[70,77,28,21],[77,73,21,25]],
    "3.6.16-1.svg":[null,null,[49,19,49,27],null,null,null,null,null,[45,27,53,37]],
    "3.6.17-1.svg":[null,[70,85,28,13],[77,73,21,25],[2,79,37,19],[76,23,22,13],null,null,[66,85,32,13],[70,83,28,15],[2,85,39,13],[61,79,37,19],[71,83,27,15]],
    "3.8.15-1.svg":[[40,21,58,17],null,null,null,null,null,null,null],
    "4.2.18-1.svg":[[86,69,12,13],[85,55,13,13],[2,85,96,13]],
    "4.2.25-1.svg":[[64,27,34,53],[73,41,25,39],[72,57,26,41],[68,37,30,47]],
    "5.1.16-1.svg":[[2,79,96,19],[1,85,48,13],[2,85,47,13]],
    "5.2.11-1.svg":[[84,75,14,23],[81,71,17,27],[81,71,17,27],[82,57,16,27]],
    "5.3.17-1.svg":[[51,85,47,13],[2,19,96,45],[2,45,96,53]],
    "6.0.12-1.svg":[null,null,null,null,null,null,[2,43,36,27],[2,45,96,53],null,[21,23,77,23],[46,57,52,19],[69,21,29,13]],
    "6.0.18-1.svg":[null,[62,67,36,31],[22,85,5,13],[49,85,49,13],[40,51,58,15],null],
  };
  // Local coordinates in the printed cell. Keep the transparent overlay on
  // the source, so toggling Full changes only the crop transform.
  function prepareInk(p,t){
    const key=p.id,i=t.idx;
    const field=(step,x,y,w,h,answer)=>{
      (t.plot??=[]).push({x:t.x+t.w*x/100,y:t.y+t.h*y/100,w:t.w*w/100,h:t.h*h/100,step,answer});
    };
    if(key==='3.10.20'&&i<8){
      // (a) and (e) are worked in print. The first distance in the
      // second row of (b) and (f) is already supplied too.
      t.space=null;
      if(i%4===0){t.printed=true;return}
      const times=i<4?['1 hour','1 minute','1 second']:['1 minute','1 hour','1 hour'];
      const values=[null,[90000,1500,25],[45000,750,12.5],[126000,2100,35],
        null,[150,9000,9],[1800,108000,108],[450,27000,27]][i];
      const left=[0,524,i===2?882:893,1262][i%4];
      const top=i<4?244:595;
      function entry(step,col,j,answer){
        (t.plot??=[]).push({step,answer,x:(left+col*136+2)/16.84,y:(top+j*46.4+2)/11.91,w:132/16.84,h:42/11.91});
      }
      // The initial time is printed in (d) and (h). Fill only the three rows beneath it.
      values.forEach((v,j)=>{
        if(j||i%4!==1)entry(j+1,0,j+1,v+(i>=4&&j===2?' km':' m'));
        if(i%4===3)entry(j+1,1,j+1,times[j]);
      });
    }
    if(key==='3.10.21'){
      const rows=[
        [[1,53,'1.5 hours'],[2,66,'40 km/h'],[3,78.2,'1 hour'],[4,91,'30 km/h']],
        [[1,58,'30 minutes'],[3,75,'12 km'],[4,88,'50 minutes'],[5,94,'7.2 km/h']],
        [[1,55,'15 km/h'],[3,67,'18 km/h'],[4,71.7,'20 min stop'],[5,76.5,'24 km/h'],[6,91,'48 minutes']]
      ][i];
      for(const [step,y,answer] of rows)field(step,3,y,94,i===2&&step>=3&&step<=5?4.7:6,answer);
    }
    if(key==='4.2.24'){
      const [step,first,last]=[[3,'74 leaves','19 leaves'],[4,'$11/40$','30 seconds'],[3,'30 people','45 years']][i];
      field(step,3,74,94,8,first);
      field(t.work.length,3,89,94,10,last);
    }
    if(key==='3.12.11'){
      // The printed bedroom and park are reference sketches. Register a
      // second, uniformly scaled plan *inside* each outline. In particular
      // the printed 100 m and 80 m edges look equal, so tracing them or
      // fitting a solution SVG to the bounding box would teach a false scale.
      const park=i===1;
      const plan=new DOMParser().parseFromString(t.work.at(-1),'image/svg+xml').documentElement;
      const paths=[...plan.querySelectorAll('path')];
      paths[0].setAttribute('stroke','#ac1935');
      const objects=[...plan.querySelectorAll('rect,circle')];
      const rows=park?[0,1,2,3,4,5,5,6]:[0,6,1,2,3,4,5];
      const revealAt=row=>row<4?3:4;
      const sizes=park?['10 × 8','8 × 4','3 × 2','6 × 4.5','2 × 2','5 × 1','r = 2.5']:['6 × 8','7 × 3','4 × 2','4 × 2','3 × 3','4 × 7','2 × 2'];
      const text=(x,y,value,size=22)=>'<text x="'+x+'" y="'+y+'" fill="currentColor" text-anchor="middle" stroke="none" font-size="'+size+'">'+value+'</text>';
      t.ink=n=>{
        const x=park?65:69,top=park?605:586;
        const scale=park?text(79,157,'1 cm')+text(79,184,'= 10 m'):text(72,179,'19 × 16')+text(72,207,'cm');
        const labels=scale+text(x,top-47,'cm')+sizes.map((size,j)=>n>=revealAt(j)?
          text(x,top+46.5*j,size)+text(park?723:696,top+46.5*j,String(j+1),28):'').join('');
        // Convert the model coordinates to the source cell. Leave a gap
        // around the supplied dimensions and keep the door swing visible.
        const transform=park?'translate(245 129) scale(1.22)':'translate(250 129)';
        const outline=n>=(park?2:1)?paths[0].outerHTML:'';
        const door=!park&&n>=2?text(71,351,'Door 3')+text(71,382,'Window 8',21):'';
        const items=objects.map((obj,j)=>{
          if(n<revealAt(rows[j]))return '';
          const label=obj.nextElementSibling;
          const small=park&&rows[j]===5;
          const number=text(+label.getAttribute('x'),+label.getAttribute('y')+(small?0:3),String(rows[j]+1),small?10:18);
          return obj.outerHTML+(obj.localName==='circle'?number.replace('currentColor','white'):number);
        }).join('');
        const fittings=!park&&n>=2?paths.slice(1).map(path=>path.outerHTML).join(''):'';
        return labels+door+'<g transform="'+transform+'" stroke-width="1" stroke="none">'+outline+fittings+items+'</g>';
      };
    }
    if(key==='6.0.06'&&i===13){
      t.ink=n=>'<circle cx="144" cy="144" r="11"/>'+(n>=2?arrow(133,144,57,144):'');
    }
    if(key==='6.0.12'&&i===3){
      field(1,1,59,22,8,'Sector');
      t.ink=n=>n>1?line(103,211,270,211):'';
    }
    if(key==='6.0.12'&&i===7){
      t.space=null;
      t.ink=()=>line(69,167,307,167);
    }
    if(key==='6.0.18'&&i===0){
      t.ink=n=>n>=2?line(116,351,138,373)+line(138,351,116,373):'';
    }
    if(key==='6.0.18'&&i===2){
      [5,7,2,2,4].forEach((v,j)=>field(j<2?1:2,80,39+j*11.7,17,10,String(v)));
      t.ink=n=>[5,7,2,2,4].slice(0,n===1?2:5).map((count,j)=>{
        let marks='';
        const y=181+52*j;
        for(let k=0;k<count;k++){
          const x=489+k*13;
          marks+=k===4?line(x-59,y+24,x-5,y+3):line(x,y,x,y+30);
        }
        return marks;
      }).join('');
    }
    if(key==='6.0.18'&&i===3){
      field(1,56,38,40,8,'Starling');
      field(4,72,85,19,9,'13');
      t.ink=n=>n<2?'':Array.from({length:9},(_,k)=>{
        const x=155+51*Math.floor(k/4)+22*(k%2),y=354+22*Math.floor((k%4)/2);
        return '<rect x="'+x+'" y="'+y+'" width="22" height="22" stroke-width="2"/>';
      }).join('');
    }
    if(key==='2.9.14'&&i===4){
      t.ink=n=>n<2?'':'<g stroke="none" transform="translate(63,113)">'+
        t.work.at(-1).replace(/<svg[^>]*>|<\/svg>/g,'').replace(/<polyline [^>]*\/>/,shape=>n>=3?shape:'')+'</g>';
    }
    if(key==='3.11.03'&&i>=9){
      t.ink=n=>n<3?'':'<rect x="'+(i===9?178:98)+'" y="'+(i===9?112:147)+'" width="33" height="33" stroke="none" fill="currentColor" opacity=".58"/>';
    }
    if(key==='1.4.20'&&(i===6||i===7)){
      if(i===6){
        field(3,33,71,20,19,'2');field(3,68,71,20,19,'5');
      }else{
        field(1,21,35,20,15,'10');
        [2,5,3,3].forEach((v,j)=>field(3,[10,34.5,53,77][j],70,16,19,String(v)));
      }
    }
    if(key==='5.1.16'){
      const entries=i===0?[[7,'6','x-6',8],[2,2,1,2]]:i===1?
        [['19-x','12',2,'15-x','x-4',0,4,0],[2,3,1,3,1,3,1,3]]:
        [['x-7','x-8','30-x','x+20','15-x','21-x','x',6],[2,3,1,4,1,1,1,1]];
      const centers=i===0?[[114,516],[226,516],[345,516],[421,608]]:
        [[174,509],[348,509],[261,487],[261,663],[206,584],[318,584],[261,549],[436,698]];

      centers.forEach(([x,y],j)=>{
        const w=i===0?67:j===6?36:i===2&&[2,4,5].includes(j)?51:76;
        field(entries[1][j],(x-w/2)*100/[454,533,533][i],(y-16+(i===2&&j===2?11:0))/9.72,w*100/[454,533,533][i],3.3,'$'+entries[0][j]+'$');
      });
      field(t.work.length,14,87,72,10,['$x=15$','$x=8$','$x=13$'][i]);
    }
    if(key==='5.3.17'&&i===0){
      for(const [x,y,value] of [[9,45,.55],[50,36,.55],[50,41,.45],[50,54,.55]])field(1,x,y,16,3.3,String(value));
      field(3,20,70,60,6,'0.3025');
      field(5,20,89,60,6,'0.495');
    }
    if(key==='5.3.09'&&i===0){
      for(const [x,y,value] of [[18,65,.4],[52,54,.4],[52,60,.6],[52,77,.4]])field(1,x,y,13,5,String(value));
      field(3,69,91,23,6,'0.16');
    }
    if(key==='5.3.13'&&i===0){
      t.ink=n=>n<2?'':treeFraction(181,284,'3/10',1.2)+treeFraction(320,229,'3/9',1.2)+
        treeFraction(320,301,'7/9',1.2)+treeFraction(320,342,'2/9',1.2);
      field(4,68,90,24,8,'$1/15$');
    }
    if(key==='2.5.19'&&i===0){
      t.space=null;
      t.ink=n=>line(64,404,210,502)+(n>=2?line(64,307,356,502):'');
      field(4,53,37,33,9,'No solution');
    }
    if(key==='3.12.05'||key==='3.12.07'&&i<6){
      const measuring=key==='3.12.05';
      const [x,y]=measuring?[[131,357],[139,367],[117,325],[152,287],[207,304],[205,346],[228,365],[218,308],[201,368]][i]:
        [[24,247],[42,245],[188,251],[208,234],[80,176],[214,238]][i];
      const degree=Number(t.work.at(-1).match(/\d+/)[0]);
      const a=degree*Math.PI/180,r=measuring?42:29;
      const arc='<path d="M'+x+' '+(y-r)+'A'+r+' '+r+' 0 '+Number(degree>180)+' 1 '+[x+r*Math.sin(a),y-r*Math.cos(a)].join(' ')+'"/>';
      t.ink=n=>n<2?'':arc;
      t.space=null;
      const dx=Math.sin(a/2)*r*1.9,dy=-Math.cos(a/2)*r*1.9;
      const width=p.layout.width*t.w/50,height=p.layout.height*t.h/50;
      const left=Math.min(width-64,Math.max(2,x+dx-31));
      field(2,left/width*100,(y+dy-12)/height*100,62/width*100,24/height*100,String(degree).padStart(3,'0')+'°');
    }
    if(key==='3.12.15'||key==='3.12.16'){
      // The reference solutions use a 6 cm by 4 cm rectangle. Register its
      // mathematical boundaries to the four corners of each printed frame.
      const harder=key==='3.12.16';
      const [x,y]=(harder?[[82,175],[81,174],[80,170],[85,174],[89,173],[77,175]]:
        [[83,150],[81,145],[80,145],[82,172],[84,158],[74,158]])[i];
      const edge=['M3 0A3 3 0 0 1 0 3','M0 1A3 3 0 0 1 3 4','M0 2H6','M3 0V4','M0 0L4 4','M3 0V4'];
      const rules=harder?[
        [edge[0],edge[2]],['M3 0A3 3 0 0 0 6 3','M6 0L2 4'],[edge[4],edge[2]],
        [edge[3],edge[2]],[edge[5],'M4 0A4 4 0 0 1 0 4'],[edge[1],'M2 0A4 4 0 0 0 6 4']
      ][i]:[edge[i]];
      const [a,b]=harder?[[0,0],[6,0],[0,0],[0,0],[0,0],[0,4]][i]:[0,0];
      const inside=harder?[
        (x,y)=>y>2&&x*x+y*y<9,(x,y)=>x+y<6&&(x-a)**2+y*y>9,(x,y)=>y>x&&y<2,
        (x,y)=>x>3&&y>2,(x,y)=>x<3&&x*x+y*y>16,(x,y)=>x*x+(y-b)**2>9&&(x-6)**2+y*y>16
      ][i]:[(x,y)=>x*x+y*y<9,(x,y)=>x*x+(y-4)**2>9,(x,y)=>y>2,x=>x>3,(x,y)=>y<x,x=>x<3][i];
      let shade='';
      for(let j=0;j<240;j++){
        const cells=[];
        for(let k=0;k<160;k++)if(inside((j+.5)/40,(k+.5)/40))cells.push(k);
        if(cells.length)shade+='M'+j/40+' '+cells[0]/40+'h.025v'+cells.length/40+'h-.025Z';
      }
      t.ink=n=>'<g transform="translate('+x+' '+y+') scale(55.35)" stroke-width=".047">'+
        rules.map(d=>'<path stroke-dasharray=".1 .07" d="'+d+'"/>').join('')+
        (n>=2?'<path d="'+shade+'" fill="#057a74" fill-opacity=".33" stroke="none"/>':'')+'</g>';
    }
    if(key==='3.12.13'){
      const [x,y,a,b,r]=[[248,302,248,302,109],[241,284,241,284,110],[236,268,236,268,138],
        [169,280,339,318,83],[162,289,340,289,110],[262,206,244,347,83]][i];
      const outside=i===1||i===4,dx=a-x,dy=b-y;
      const angle=Math.atan2(dy,dx)*180/Math.PI,length=Math.hypot(dx,dy);
      const capsule='M0 '+(-r)+'H'+length+'a'+r+' '+r+' 0 0 1 0 '+(2*r)+'H0a'+r+' '+r+' 0 0 1 0 '+(-2*r)+'Z';
      const transform='translate('+x+' '+y+') rotate('+angle+')';
      t.ink=n=>n<2?'':'<g transform="'+transform+'"><path d="'+capsule+'" stroke-width="2.5" stroke-dasharray="6 4"/>'+
        (n>=3?'<path fill="#087572" fill-opacity=".28" stroke="none" fill-rule="evenodd" d="'+
          (outside?(i===1?'M-219 -121h445v270h-445Z':'M-130 -125h446v263h-446Z'):'')+capsule+'"/>':'')+'</g>';
    }
    if(['3.12.01','3.12.02','3.12.14'].includes(key)){
      const shade=key==='3.12.14';
      const points={
        '3.12.01':[[123,345,420,261],[126,171,360,397],[101,265,405,319],[95,327,382,123,419,384],[412,385,258,98,99,412],[304,426,18,355,483,221]],
        '3.12.02':[[60,340,403,169,354,554],[87,329,431,459],[51,347,465,448],[60,456,466,311]],
        '3.12.14':[[132,356,410,277],[132,194,355,410],[109,257,397,309],[105,365,375,176,409,418],[402,418,258,152,109,446],[405,399,109,399,405,125]]
      };
      const [x,y,a,b,c,d]=points[key][i];
      const ang=Math.atan2(b-y,a-x),deg=ang*180/Math.PI;
      const group=(x,y,angle,s)=>'<g transform="translate('+x+' '+y+') rotate('+angle+')" stroke-width="2.5">'+s+'</g>';
      const arc=(x,y,r,start,end)=>'<path stroke="#926625" d="M'+(x+r*Math.cos(start))+' '+(y+r*Math.sin(start))+'A'+r+' '+r+' 0 0 1 '+(x+r*Math.cos(end))+' '+(y+r*Math.sin(end))+'"/>';
      if(c!=null){
        const delta=Math.atan2(d-y,c-x)-ang;
        const half=Math.atan2(Math.sin(delta),Math.cos(delta))/2;
        const u=107*Math.cos(half),v=107*Math.sin(half);
        const r=Math.hypot(u-174,v);
        const q=Math.atan2(v,174-u);
        const side=i===4?-v:v;
        t.ink=n=>group(x,y,deg+half*180/Math.PI,
          arc(0,0,107,-Math.abs(half)-.1,Math.abs(half)+.1)+
          (n>=2?arc(u,v,r,-q-.29,-q+.29)+arc(u,-v,r,q-.29,q+.29)+line(0,0,248,0):'')+
          (n>=3&&shade?'<path fill="#087572" stroke="none" fill-opacity=".28" d="M0 0H225L'+(u*2)+' '+(-2*side)+'Z"/>':''));
      }else{
        const length=Math.hypot(a-x,b-y);
        const span=length/2,theta=Math.atan2(81,span),r=Math.hypot(span,81);
        const perp=key==='3.12.02'&&i>=2;
        if(perp){
          const [px,py]=i===2?[175,532]:[183,412];
          const distance=(px-x)*Math.sin(ang)-(py-y)*Math.cos(ang);
          const tilt=Math.atan2(distance,79);
          t.ink=n=>group(px,py,deg,arc(0,0,Math.hypot(79,distance),tilt-.15,tilt+.15)+
            arc(0,0,Math.hypot(79,distance),Math.PI-tilt-.15,Math.PI-tilt+.15)+
            (n>=2?arc(-79,distance,Math.hypot(79,108),-1.15,-.68)+arc(79,distance,Math.hypot(79,108),Math.PI+.68,Math.PI+1.15):'')+
            (n>=3?line(0,distance-141,0,Math.max(distance+68,20)):''));
        }else{
          const pair=(origin,a)=>arc(origin,0,r,a-theta-.15,a-theta+.15)+arc(origin,0,r,a+theta-.15,a+theta+.15);
          t.ink=n=>group((x+a)/2,(y+b)/2,deg,pair(-span,0)+
            (n>=2?pair(span,Math.PI)+line(0,-115,0,115):'')+
            (shade&&n>=3?'<rect x="'+(i===1?-span:0)+'" y="-82" width="'+span+'" height="164" fill="#087572" fill-opacity=".25" stroke="none"/>':''));
        }
      }
    }
    if(key==='5.2.11'){
      const xs=[[370,455,545,642,733],[393,496,580,666,751],[342,435,537,642,735],[330,444,554,662,755]][i];
      const cw=i%2?767:746;
      const order=['12 24 11 23 31 33','22 34 23 31 11 13','11 22 13 24 33 34','32 24 21 33 11 13'];
      order[i].split(' ').forEach(([r,c],j)=>{
        field(j+1,(xs[c-1]+2)*100/cw,(i<2?114:111)/4.81+(r-1)*9.8,
          (xs[c]-xs[c-1]-4)*100/cw,8.9,t.work[j].match(/=(\d+)\$$/)[1]);
      });
      field(8,83,63,15,10,['$1/4$','$55/129$','$13/53$','$46/155$'][i]);
      field(9,83,85,15,10,['$19/180$','$101/258$','$6/25$','$54/127$'][i]);
    }
    if(key==='2.5.17'){
      const lines=[
        [[0,5,5,0],[0,3,9,0]],[[0,7,7,0],[0,10,4,0]],
        [[0,1,9,10],[0,9,9,0]],[[0,0,6,12],[0,12,6,0]],
        [[0,8,8,0],[0,0,12,12],[0,5,12,11],[0,11,11,0]]
      ][i];
      const intersections=[[[3,2]],[[2,5]],[[4,5]],[[3,6]],[[4,4],[2,6],[5.5,5.5]]][i];
      const scale=[27.1,27.1,27.1,22.8,31.15][i];
      const X=x=>[120,122,120,122,41][i]+scale*x;
      const Y=y=>(i===4?437:395)-scale*y;
      t.ink=n=>lines.slice(0,n).map(([a,b,c,d],j)=>
        '<g stroke="'+['#ad1632','#087569','#4c51bb','#a65802'][j]+'">'+line(X(a),Y(b),X(c),Y(d))+'</g>').join('')+
        intersections.slice(0,Math.max(0,n-lines.length)).map(([x,y])=>
          '<circle cx="'+X(x)+'" cy="'+Y(y)+'" r="6" fill="currentColor"/>').join('');
      if(i===4)intersections.forEach(([x,y],j)=>field(6+j,56,50+21*j,35,7,'$('+x+','+y+')$'));
      else field(4,80,60,19,15,'$('+intersections[0].join(',')+')$');
    }
    if(key==='3.13.04'&&i<5){
      const [x,y,a,b]=[[83,313,311,132],[357,175,128,222],[20,312,68,117],[29,313,277,214],[22,313,170,165]][i];
      t.ink=n=>{
        if(i===2)return (n>=2?arrow(x,y,a,b):'')+(n>=3?arrow(x,y,264,214):'');
        const tail=i===3?arrow(79,165,a,b):i===4?arrow(268,214,a,b):'';
        return tail+(n>=2?arrow(x,y,a,b):'');
      };
      if(i<3)t.space=null;
    }
    if(key==='3.13.05'&&i<4){
      t.space=null;
      const [x,y,w]=[[55,42,43],[55,42,43],[3,41,58],[3,53,59]][i];
      field(t.work.length,x,y,w,21,['$\\sqrt{13}\\approx 3.6$','$2\\sqrt{5}$','$\\sqrt{26}\\approx 5.1$','$\\sqrt{41}$'][i]);
    }
    if(key==='3.13.05'&&(i===2||i===3)){
      t.ink=n=>n<2?'':i===2?arrow(502,302,732,256):arrow(738,302,554,72);
    }
    if(key==='5.1.08'){
      if(i<3){
        const values=[[5,11,8,23],[23,21,25,2],[0,9,22,5]][i];
        values.forEach((v,j)=>field(j+1,73,60+9.5*j,22,8,String(v)));
      }else{
        const values=[[8,5,3,4],[6,7,3,4],[5,10,3,2],[4,6,10,5],[5,5,2,8],[4,4,7,10]][i-3];
        const times=[[1,1,2,3],[1,2,2,3],[3,1,1,2],[2,1,1,3],[2,1,2,3],[3,2,3,1]][i-3];
        t.ink=n=>'<g font-size="24" stroke="none" text-anchor="middle" fill="currentColor">'+
          '<g stroke="#183b55" stroke-width="2" fill="none"><rect x="14" y="290" width="307" height="172"/><circle cx="116" cy="376" r="67"/><circle cx="204" cy="376" r="67"/></g>'+
          '<text x="39" y="319">A</text><text x="275" y="319">B</text>'+
          values.map((v,j)=>times[j]<=n?'<text x="'+[87,160,232,297][j]+'" y="'+(j===3?438:385)+'">'+v+'</text>':'').join('')+'</g>';
      }
    }
    if(key==='5.1.10'||key==='5.1.14'){
      const triple=key==='5.1.14';
      // Bit 0 denotes A, bit 1 B, bit 2 C. Shade precisely the requested
      // regions, with the original borders and labels visible through them.
      const regions=(triple?[[3,7],[0,1],[2,6],[0,1,2,3,4,5,6],[0],[5],[2,4,6],[0,2,3,4,5,6,7]]:
        [[0,2],[3],[1,2,3],null,null,[1],[0],null,[0,2,3],[0],null,null])[i];
      if(regions){
        const y=i===9?199:201;
        const circles=triple?[[220,200,59],[300,200,59],[260,257,59]]:[[145,y,65],[246,y,65]];
        const rect=triple?'<rect x="112" y="127" width="299" height="215"/>':'<rect x="61" y="'+(y-109)+'" width="280" height="202"/>';
        t.ink=n=>{
          if(n<2)return '';
          const masks=circles.map(([x,y,r],j)=>[0,1].map(k=>
            '<mask maskUnits="userSpaceOnUse" x="0" y="0" width="501" height="360" id="region-'+i+'-'+j+'-'+k+'"><rect width="501" height="360" fill="'+(k?'black':'white')+'"/><circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+(k?'white':'black')+'"/></mask>').join('')).join('');
          return '<g stroke="none" fill="currentColor" opacity=".35"><defs>'+masks+'</defs>'+
            regions.map(bits=>circles.reduce((s,_,j)=>'<g mask="url(#region-'+i+'-'+j+'-'+((bits>>j)&1)+')">'+s+'</g>',rect)).join('')+'</g>';
        };
      }else field(3,25,1,73,11,t.work.at(-1));
    }
    if(key==='3.11.01'&&i!==5){
      if(i>=10)t.ink=n=>n<3?'':'<rect x="'+(i===10?141:117)+'" y="'+(i===10?70:131)+'" width="30" height="30" stroke="none" fill="currentColor" opacity=".65"/>';
      else{
        const [x,y,r,angle,count]=[[112,103,105,0,1],[139,73,95,90,1],[118,79,81,0,4],
          [144,69,100,0,1],[123,83,75,90,1],null,[122,83,86,0,6],[139,81,91,0,4],[127,105,91,90,3],[139,86,83,0,8]][i];
        t.ink=n=>n<t.work.length?'':Array.from({length:count},(_,k)=>
          '<path transform="translate('+x+' '+y+') rotate('+(angle+180*k/count)+')" d="M-'+r+' 0H'+r+'" stroke-dasharray="7 4" stroke-width="2.8"/>').join('');
      }
    }
    if(key==='3.12.04'){
      const svg=t.work.find(w=>w.includes('<svg'));
      const parts=[...svg.matchAll(/<path [^>]+\/>/g)].map(m=>m[0]);
      t.ink=n=>{
        const steps=i<2?[1,2,2]:i<4?[1,3,2]:[1,3,3];
        return '<g stroke="none" transform="translate(70,211)">'+parts.filter((_,j)=>n>=(steps[j]||t.work.length)).join('')+'</g>';
      };
      t.space=null;
    }
    if(key==='3.10.29'){
      for(let j=0;j<6;j++)field(j+2,3,22.7+14.63*j,94,3.9,t.work[j+1].replace(/^\$\\text\{\([iv]+\) \}/,'$'));
    }
    if(key==='5.2.09'){
      const xs=[[8,110,212,314,416],[12,109,199,324,432,511],[14,127,241,354,468,553]][i];
      const ys=i===1?[493,540,594,649,696]:[500,547,594,641,688];
      const cw=[425,524,567][i];
      const values=[
        [[11,21,32],[12,19,31],[23,40,63]],
        [[11,19,6,36],[33,9,22,64],[44,28,28,100]],
        [[9,11,8,28],[18,5,7,30],[27,16,15,58]]
      ][i];
      const order=[
        [[1,1,1],[2,1,3],[2,5,4]],
        [[3,2,3,1],[4,2,4,1],[5,2,5,1]],
        [[3,1,2,1],[4,5,2,1],[6,6,2,6]]
      ][i];
      const cell=(row,col,step,v)=>field(step,(xs[col]+1)*100/cw,(ys[row]+1)/9.74,
        (xs[col+1]-xs[col]-2)*100/cw,(ys[row+1]-ys[row]-2)/9.74,String(v));
      if(i===2){
        ['A','B','C','Total'].forEach((v,j)=>cell(0,j+1,1,v));
        ['X','Y','Total'].forEach((v,j)=>cell(j+1,0,1,v));
      }
      values.forEach((row,r)=>row.forEach((v,c)=>cell(r+1,c+1,order[r][c],v)));
      field(t.work.length-1,[63,80,57][i],79.4,[34,19,41][i],4.1,['$23/63$','$1/4$','$19/28$'][i]);
      field(t.work.length,30,94.4,66,5,['$21/40$','$3/4$','$43/58$'][i]);
    }
    if(key==='2.1.22')t.space=[4,i>=12?56:43,92,i>=12?41:54];
    if(key==='3.13.01'){
      const x=[56,60,58,58,60,98,92,90,94,96,98,92,96,94,96][i];
      const y=[294,292,296,296,298,296,292,294,292,294,288,292,292,290,292][i];
      const [dx,dy]=t.work.slice(0,2).map(w=>Number(w.match(/is ([-.\d]+)/)[1]));
      const start=x+39*(dx<0?Math.ceil(-dx):0),base=y-39*(dy<0?Math.ceil(-dy):0);
      t.ink=n=>{
        const end=start+dx*39,top=base-dy*39;
        const horizontal=line(start,base,end,base,true);
        if(n<2)return horizontal;
        const guides=horizontal+line(end,base,end,top,true);
        return n<3?guides:guides+arrow(start,base,end,top);
      };
    }
    if(key==='3.12.06'){
      const [x,y]=[[140,313],[133,311],[143,305],[144,300],[196,300],[198,300],[201,300],[133,300],[204,301]][i];
      const degree=Number(t.work.at(-1).match(/\d+/)[0]),a=degree*Math.PI/180;
      const point=r=>[x+r*Math.sin(a),y-r*Math.cos(a)];
      const arc='<path d="M'+x+' '+(y-52)+'A52 52 0 '+Number(degree>180)+' 1 '+point(52).join(' ')+'"/>';
      t.ink=n=>n<2?'':arc+(n>=3?arrow(x,y,...point(137)):'');
    }
    if(key==='2.3.28'&&i>=10||key==='2.3.29'&&i>=8){
      const two=key==='2.3.29';
      const j=i-(two?8:10);
      const negative=j>=(two?4:5);
      const zero=(two?[42,42,46,40,39,44,45,43]:[16,16,16,16,16,21,24,23,26,22])[j];
      const scale=two?(negative?48:49):(negative?42.6:43.6);
      const X=v=>zero+scale*(Number(v)+(negative?3:0));
      const y=(two?[182,185,182,185,186,184,188,188]:[180,180,180,180,180,194,191,194,195,194])[j]-28;
      const endpoints=t.work.at(-1).match(/-?\d+/g).map(X);
      const circle=k=>'<circle cx="'+endpoints[k]+'" cy="'+y+'" r="9" fill="'+(t.work[k].startsWith('Open')?'none':'currentColor')+'"/>';
      t.ink=n=>{
        const [a,b]=endpoints;
        if(two)return circle(0)+(n>1?circle(1):'')+(n>2?line(a+9,y,b-9,y):'');
        const right=t.work[1].includes('right');
        return circle(0)+(n>1?arrow(a+(right?9:-9),y,right?zero+scale*6:zero,y):'');
      };
    }
    function line(x,y,a,b,guide=false){
      return '<path d="M'+x+' '+y+'L'+a+' '+b+'"'+(guide?' stroke="#08726f" stroke-dasharray="7 4"':'')+'/>';
    }
    function arrow(x,y,a,b){
      return line(x,y,a,b)+'<path transform="translate('+a+' '+b+') rotate('+Math.atan2(b-y,a-x)*180/Math.PI+')" d="M-14 -7L0 0L-14 7"/>';
    }
  }
  function drawInk(host,p,t,box){
    const ink=t.ink(t.n);
    if(!ink)return;
    const sx=p.layout.width/50,sy=p.layout.height/50;
    const view=[(box.x-t.x)*sx,(box.y-t.y)*sy,box.w*sx,box.h*sy];
    host.insertAdjacentHTML('beforeend','<svg class="worksheet-ink" data-target="'+t.idx+'" viewBox="'+view.join(' ')+'" aria-label="Work on '+escape(t.label)+'"><g color="#ac1935" fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="4">'+ink+'</g></svg>');
  }

  function prepareOriginal(p,page){
    prepareFrequencies(p);
    for(const t of p.layout.targets){
      t.space=extraSpace[p.sheet]?.[t.idx]??(t.strip?lineEnds:writingSpace)[p.id]?.[t.idx];
      prepareInk(p,t);
      if(['3.7.04','3.7.06','2.6.07'].includes(p.id)&&t.idx===0)t.printed=true;
    }
    marginRows(p);
    const bands=p.layout.bands;
    // A second crop can be entirely contained in a larger group of
    // the same colour. Retain the old band number for saved links.
    const grouped=new Map();
    for(const [i,b] of bands.entries()){
      if(p.layout.targets.some(t=>t.band===i))continue;
      const parent=bands.findIndex((r,j)=>j!==i&&r.colour===b.colour&&
        p.layout.targets.some(t=>t.band===j)&&r.x<=b.x+.01&&r.y<=b.y+.01&&
        r.x+r.w>=b.x+b.w-.01&&r.y+r.h>=b.y+b.h-.01);
      if(parent>=0)grouped.set(i,parent);
    }
    const proposal=combined[p.id];
    if(proposal&&bands.length===proposal[0]+proposal[1]){
      const fit=innerHeight-235>=proposal[2]*innerWidth*.00059;
      const first=fit?bands.length:proposal[0];
      for(const ids of [bands.slice(0,first),bands.slice(first)]){
        if(!ids.length)continue;
        const i=bands.indexOf(ids[0]),x=Math.min(...ids.map(r=>r.x)),y=Math.min(...ids.map(r=>r.y));
        const b={x,y,w:Math.max(...ids.map(r=>r.x+r.w))-x,h:Math.max(...ids.map(r=>r.y+r.h))-y};
        slides.push({p,page,original:true,label:'You do · '+ids.map(r=>r.colour).join(' / '),n:0,b,i,group:ids.map(r=>bands.indexOf(r)),full:false});
      }
      return;
    }
    if(!bands.length)slides.push({p,page,original:true,label:'You do',n:0,full:true});
    else bands.forEach((b,i)=>{
      if(grouped.has(i))return;
      const aliases=[...grouped.keys()].filter(j=>grouped.get(j)===i);
      slides.push({p,page,original:true,label:'You do · '+(b.colour||'Part '+(i+1)),n:0,b,i,aliases,full:false});
    });
  }
  // Keep the artwork and scale handouts inside the same permission and offline boundary as the lesson.
  const drawings=new Map();
  function sheetURL(p){
    if(!drawings.has(p.sheet)){
      const raw=document.getElementById('sheet-'+p.sheet).textContent;
      drawings.set(p.sheet,'data:image/svg+xml;base64,'+raw.replace(/\s/g,''));
    }
    return drawings.get(p.sheet);
  }
  function clipSheet(p,box,extra=''){
    const l=p.layout;
    const style='position:absolute;max-width:none;width:'+10000/box.w+'%;height:auto;left:'+(-100*box.x/box.w)+'%;top:'+(-100*box.y/box.h)+'%';
    return '<div class="crop '+extra+'" style="--aspect:'+l.width*box.w/(l.height*box.h)+'"><img alt="'+escape(p.title)+'" src="'+sheetURL(p)+'" style="'+style+'"></div>';
  }

  const visibleTargets=s=>(s.p.layout.targets||[]).filter(t=>s.full||(s.group?s.group.includes(t.band):t.band===s.i));
  const limitTarget=t=>t.work?.length||1;
  const done=t=>(t.n||0)>=limitTarget(t);
  function stepOriginal(s,i,all){
    const list=visibleTargets(s);
    if(!list.length){if(!s.full&&slides[index+1]?.p===s.p)go(index+1);return}
    if(all){list.forEach(t=>t.n=limitTarget(t));s.active??=list[0].idx;return}
    let t=i==null?list.find(t=>!done(t)):list.find(t=>t.idx===i);
    if(!t)return;
    s.active=t.idx;t.n=Math.min(limitTarget(t),(t.n||0)+1);
  }

  // Clip each half-plane against the result so far, in the printed grid's units.
  function shadeGrid(t) {
    let region=[[-4.27,-4.27],[4.27,-4.27],[4.27,4.27],[-4.27,4.27]];
    let lines='', test='', shaded=false;
    t.gridTest.tests.forEach(([axis,m,c,sign],i)=>{
      if(t.n<2*i+1)return;
      const x=axis==='x', strict=sign==='<'||sign==='>';
      const path=x?'M'+c+' -5V5':'M-5 '+(c-5*m)+'L5 '+(c+5*m);
      lines+='<path d="'+path+'" stroke="#92213b" stroke-width=".087"'+(strict?' stroke-dasharray=".23 .18"':'')+'/>';
      if(t.n<2*i+2)return;
      const f=([a,b])=>(x?a-c:b-m*a-c)*(sign==='>'||sign==='≥'?1:-1);
      const next=[];
      region.forEach((a,j)=>{
        const b=region[(j+1)%region.length], u=f(a),v=f(b);
        if(u>=0)next.push(a);
        if((u<0)!==(v<0))next.push(a.map((z,l)=>z+(b[l]-z)*u/(u-v)));
      });
      region=next;shaded=true;
      const one=Number(c===0);
      if(t.n===2*i+2)test='<circle cx="'+(x?one:0)+'" cy="'+(x?0:one)+'" r=".145" fill="#102e48"/>';
    });
    return '<svg viewBox="-4.27 -4.27 8.54 8.54" aria-label="Boundary and common region" preserveAspectRatio="none"><g transform="scale(1,-1)">'+
        (shaded?'<polygon fill="#ad2345" fill-opacity=".31" points="'+region.join(' ')+'"/>':'')+lines+test+'</g></svg>';
  }
  // Keep the complete layout for measurement. Unrevealed lines are inaccessible.
  function fixedSteps(q,n){
    return q.slice(1).map((line,i)=>'<div class="step'+(i===q.length-2?' answer':'')+'"'+
        (i>=n?' aria-hidden="true" style="visibility:hidden"':'')+'>'+fmt(working(line))+'</div>').join('');
  }

  // Clear writing rectangles measured inside the original cells. Values
  // are left, top, width and height as percentages of the cell. Null keeps
  // printed examples and artwork out of the calculation layer.
  const writingSpace={
    "1.1.23":[[4,35,93,61],[4,46,93,50],[4,35,93,61],[4,63,93,32],[4,52,93,44],[4,54,93,41],[4,47,93,48],[4,60,93,36],[4,57,93,39],[4,51,93,45],[4,46,93,50],[4,41,93,55]],
    "1.1.25":[[4,57,93,39],[4,51,93,44],[4,51,93,44],[4,51,93,44],[5,71,50,24],[4,51,93,45],[5,65,50,31],[4,42,93,54],[4,63,93,32],[4,63,93,32],[4,61,93,34],[4,42,93,54],[4,38,93,57],[4,38,93,57]],
    "1.11.04":[[4,48,93,47],[4,48,93,47],[4,48,93,47],[4,48,93,47],[4,48,93,47],[4,50,93,45],[4,48,93,47],[4,50,93,45],[4,48,93,47],[4,54,93,42],[4,66,93,30],[45,68,50,28],[23,69,71,26],null,[4,79,93,16],[4,80,93,15]],
    "1.12.01":[[4,56,93,39],[4,40,93,55],[4,50,93,45],[4,56,93,39],[4,60,93,36],[4,43,93,52],[4,48,93,48],[4,36,93,60],[4,49,93,46],[15,56,70,40],[45,63,50,32],[4,49,93,46],null,null],
    "1.4.06":[[4,53,93,43],[4,50,93,45],[4,53,93,43],[4,50,93,45],[4,48,93,48],[4,48,93,48],[4,48,93,48],[4,59,93,36],[4,46,93,50],[4,57,93,38],[4,57,93,38],[4,46,93,50],[4,58,93,38],[4,50,93,46],[4,49,93,47],[4,59,93,36]],
    "1.4.31":[[4,48,93,48],[4,36,93,60],[45,52,50,43],[4,32,93,63],[4,32,93,63],[4,32,93,63],[4,31,93,64],[4,36,93,59],[4,28,93,68],[4,38,93,58]],
    "1.6.24":[[4,41,93,54],[4,47,93,48],[4,44,93,52],[4,47,93,48],[4,36,93,59],[4,69,93,27],[4,36,93,59],[4,47,93,48],[4,48,93,47],[4,48,93,47],[4,37,93,59],[4,61,93,35],[4,55,93,40],[4,39,93,57],[4,40,93,56],[4,62,93,33]],
    "1.8.04":[[4,47,93,48],[4,48,93,48],[4,48,93,48],[4,47,93,48],[4,44,93,51],[4,58,93,37],[4,43,93,53],[4,58,93,37],[4,32,93,64],[4,32,93,64],[4,31,93,64],[4,31,93,64]],
    "1.8.09":[[4,30,93,65],[4,30,93,65],[4,43,93,53],[4,43,93,53],[4,50,93,46],[4,31,93,65],[4,31,93,64],[4,50,93,46],[4,42,93,53],[4,42,93,53],[4,39,93,56],[4,37,93,58]],
    "1.8.10":[[4,41,93,54],[4,41,93,54],[4,41,93,54],[4,56,93,40],[4,41,93,54],[4,40,93,56],[4,40,93,55],[4,40,93,56],[4,55,93,41],[4,55,93,41],[4,54,93,41],[4,39,93,56],[4,39,93,56],[4,40,93,55],[4,39,93,56],[4,55,93,40],[4,56,93,40],[4,56,93,40],[4,47,93,49],[4,47,93,49]],
    "1.8.13":[[4,35,93,60],[4,35,93,60],[4,35,93,60],[4,36,93,60],[4,34,93,62],[4,33,93,62],[4,33,93,62],[4,33,93,62],[4,28,93,68],[4,30,93,66],[4,30,93,66],[4,30,93,65]],
    "1.8.21":[[4,34,93,62],[4,48,93,48],[4,48,93,48],[4,35,93,60],[4,39,93,56],[4,39,93,56],[4,39,93,56],[4,59,93,37],[4,48,93,47],[4,42,93,54],[4,48,93,47],[4,39,93,57]],
    "1.9.06":[[59,50,36,45],[59,50,36,45],[59,63,36,33],[59,62,36,34],[59,50,36,45],[59,63,36,33],[59,63,36,33],[59,63,36,33],[59,62,36,33],[59,51,36,45],[59,62,36,33],[59,51,36,45],[59,50,36,45],[4,64,93,31],[4,64,93,31],[59,62,36,34],[4,50,93,45],[4,61,93,35],[4,61,93,35],[4,61,93,35]],
    "1.9.07":[[4,65,93,30],[4,65,93,30],[4,65,93,30],[4,50,93,45],[4,65,93,30],[4,65,93,30],[4,65,93,30],[4,65,93,30],[4,65,93,30],[4,65,93,30],[4,65,93,30],[4,65,93,30],[4,50,93,45],[4,65,93,31],[4,65,93,31],[4,65,93,31],[4,65,93,30],[4,65,93,30],[4,65,93,30],[4,65,93,30]],
    "1.9.19":[[4,41,93,55],[4,40,93,55],[4,39,93,56],[4,43,93,53],[4,51,93,45],[4,39,93,56],[4,46,93,50],[4,52,93,43],[4,58,93,38],[4,43,93,53],[4,51,93,45],[4,39,93,56]],
    "1.9.22":[[4,54,93,42],[4,54,93,42],[4,55,93,41],[4,55,93,41],[4,45,93,51],[4,45,93,51],[4,54,93,42],[4,54,93,42],[4,52,93,44],[4,65,93,30],[4,60,93,35],[4,60,93,35]],
    "2.1.25":[[4,41,93,54],[4,41,93,54],[4,47,93,48],[4,47,93,48],[4,41,93,54],[4,41,93,54],[4,41,93,54],[4,41,93,54],[4,41,93,55],[4,41,93,55],[4,43,93,53],[4,43,93,53],[4,40,93,56],[4,40,93,56],[4,41,93,55],[4,41,93,55]],
    "2.1.26":[[4,41,93,54],[4,41,93,54],[4,41,93,54],[4,41,93,54],[4,54,93,41],[4,51,93,44],[4,51,93,44],[4,51,93,44],[4,41,93,55],[4,41,93,55],[4,41,93,55],[4,41,93,55],[4,51,93,45],[4,40,93,56],[4,43,93,52],[4,55,93,40]],
    "2.1.27":[[4,36,93,59],[4,39,93,56],[4,28,93,67],[4,49,93,46],[4,36,93,60],[4,29,93,67],[4,30,93,66],[4,38,93,57],[4,29,93,66],[4,37,93,58],[4,35,93,60],[4,38,93,57]],
    "2.1.30":[[4,30,93,65],[4,30,93,65],[4,45,93,51],[4,32,93,63],[4,41,93,54],[4,41,93,54],[4,28,93,67],[4,28,93,67],[4,35,93,60],[4,28,93,68],[4,36,93,59],[4,38,93,57]],
    "2.1.31":[[4,77,93,19],[4,77,93,19],[4,77,93,19],[4,77,93,19],[4,77,93,19]],
    "2.1.35":[[4,37,93,58],[4,37,93,58],[4,38,93,58],[4,46,93,49],[4,46,93,49],[4,46,93,49],[4,46,93,49],[4,46,93,49],[4,46,93,49]],
    "2.1.38":[[4,38,93,57],[4,38,93,57],[4,38,93,57],[4,38,93,57],[4,38,93,57],[4,38,93,57],[4,36,93,60],[4,43,93,52],[4,44,93,52]],
    "2.1.40":[[4,49,93,46],[4,48,93,48],[4,60,93,35],[4,60,93,35],[4,46,93,49],[4,48,93,47],[23,58,71,37],[23,57,71,38],[4,43,93,53],[4,45,93,51],[4,55,93,40],[4,43,93,53],[5,37,50,58],[4,39,70,57]],
    "2.1.41":[[4,40,93,55],[4,61,93,35],[4,40,93,55],[4,40,93,55],[4,32,93,63],[4,32,93,63],[4,56,93,39],[4,42,93,54],[4,30,93,65],[4,45,93,51],[4,39,93,57]],
    "2.10.46":[[4,50,93,45],[4,45,93,50],[4,52,93,44],[4,50,93,46],[4,47,93,48],[4,56,93,40]],
    "2.11.16":[null,[59,62,36,34],[4,54,93,42],[4,54,93,42],[4,54,93,42],[4,54,93,42],null,null],
    "2.11.17":[[5,75,36,21],[5,75,36,20],[45,71,50,24],[45,71,50,24],[23,61,71,34],[4,69,93,27]],
    "2.12.09":[[4,53,93,42],[4,53,93,42],[4,42,93,53],[4,40,93,55],[4,50,93,45],[4,54,93,42],[4,44,93,52],[4,60,93,35],[4,39,93,57],[4,38,93,58],[4,55,93,41]],
    "2.2.03":[[4,49,93,46],[4,49,93,46],[4,49,93,46],[4,49,93,46],[4,49,93,46],[4,47,93,48],[4,49,93,46],[4,49,93,46],[4,49,93,46],[4,49,93,46],[4,49,93,46],[4,49,93,46],[4,44,93,51],[4,44,93,51],[4,45,93,50],[5,57,50,38],[4,57,93,38],[4,57,93,38],[4,57,93,38],[4,57,93,38]],
    "2.2.23":[[4,47,93,49],[4,47,93,49],[4,47,93,49],[4,47,93,49],[4,47,93,49],[4,46,93,49],[4,46,93,50],[4,46,93,50],[4,46,93,49],[4,46,93,50],[4,46,93,50],[4,46,93,50],[4,46,93,50],[4,46,93,50],[4,46,93,50],[4,44,93,51],[4,44,93,51],[4,44,93,51],[4,42,93,53],[4,44,93,51],[4,41,93,54],[4,41,93,54],[4,57,93,38],[4,45,93,51],[4,55,93,40]],
    "2.2.25":[[4,46,93,49],[4,49,93,47],[4,49,93,47],[4,46,93,49],[4,49,93,47],[4,46,93,49],[4,46,93,49],[4,46,70,49],[4,46,93,49],[4,46,93,49],[4,46,93,50],[4,46,93,50],[4,46,93,50],[4,46,93,50],[4,46,93,50],[4,42,93,53],[4,44,93,51],[4,42,93,53],[4,44,93,51],[4,42,93,53],[4,43,93,53],[4,45,93,50],[4,58,93,37],[4,55,93,40],[4,58,93,37]],
    "2.2.30":[[4,47,93,48],[4,47,93,48],[4,47,93,48],[4,47,93,48],[4,36,93,60],[4,47,93,49],[4,47,93,49],[4,47,93,49],[4,47,93,48],[4,46,93,49],[4,47,93,48],[4,46,93,49],[4,39,93,56],[4,39,93,56],[4,39,93,56],[4,51,93,45]],
    "2.2.31":[[4,44,93,52],[4,44,93,52],[4,46,93,49],[4,46,93,49],[4,45,93,50],[4,45,93,50],[4,47,93,48],[4,45,93,50],[4,47,93,48],[4,44,93,51],[4,44,93,51],[4,44,93,51],[4,39,93,56],[4,38,93,58],[4,38,93,58],[4,38,93,58]],
    "2.3.10":[[4,37,93,59],[4,46,93,49],[4,48,93,48],[4,49,93,47],[4,37,93,59],[4,37,93,59],[4,37,93,59],[4,37,93,59],[4,37,93,59],[4,36,93,59],[4,48,93,48],[4,48,93,48]],
    "2.3.15":[[4,40,93,56],[4,39,93,56],[4,39,93,56],[4,38,93,57],[4,40,93,56],[4,40,93,56],[4,40,93,56],[4,40,93,56],[4,36,93,60],[4,36,93,59],[4,45,93,51],[4,45,93,51]],
    "2.3.17":[[4,52,93,44],[4,52,93,44],[4,50,93,46],[4,52,93,44],[4,52,93,44],[4,52,93,44],[4,52,93,44],[4,52,93,44],[4,47,93,48],[4,47,93,49],[4,47,93,49],[4,47,93,49]],
    "2.3.19":[[4,48,93,48],[4,48,93,48],[4,48,93,48],[4,48,93,48],[4,48,93,48],[4,48,93,48],[4,48,93,48],[4,48,93,48],[4,48,93,48]],
    "2.3.24":[[4,34,93,62],[4,34,93,62],[4,34,93,62],[4,31,93,64],[4,31,93,64],[4,31,93,64],[4,31,93,64],[4,31,93,64],[4,31,93,64]],
    "2.3.26":[[45,40,50,55],[59,40,36,55],[59,40,36,55],[59,40,36,55],[59,41,36,55],[45,75,50,20],[59,40,36,55],[59,40,36,55],[4,77,93,18],[45,78,50,17],[45,78,50,17],[45,76,50,20]],
    "2.3.27":[[5,42,36,53],[4,74,93,21],[5,77,36,18],[5,78,36,17],null,[59,64,36,32],null,[5,75,36,21],[4,78,93,18],null,[45,28,50,68]],
    "2.3.29":[[4,61,93,34],[4,61,93,34],[4,61,93,34],[4,61,93,35],null,null,null,null,null,null,null,null,null,null,null,null],
    "2.3.33":[[4,46,93,50],[4,46,93,49],[4,46,93,50],[4,55,93,41],[4,40,93,55],[4,41,93,54],[4,48,93,47],[4,41,93,54],[4,35,93,60],[4,35,93,61],[4,35,93,61],[4,36,93,59],[4,36,93,59],[4,37,93,58],[4,32,93,64],[4,38,93,58]],
    "2.3.36":[[4,32,93,63],[4,33,93,63],[4,33,93,63],[4,33,93,63],[4,32,93,64],[4,28,93,68],[4,28,93,68],[4,32,93,63],[4,28,93,68],[4,32,93,63],[4,28,93,68],[4,28,93,68]],
    "2.3.47":[[4,28,93,68],[4,28,93,68],[4,28,93,68],[4,28,93,68],[4,28,93,68],[4,28,93,68],[4,36,93,60],[4,29,93,67],[4,28,93,68],[4,28,93,68],[4,36,93,60],[4,36,93,60]],
    "2.4.16":[[4,53,93,42],[4,55,93,41],[4,55,93,41],[4,55,93,41],[4,46,93,49],[4,46,93,49],[4,63,93,32],[4,62,93,34],[4,59,93,37],[4,58,93,37],[4,58,93,37],[4,58,93,37],[4,35,93,60],[4,36,93,60],[4,36,93,60]],
    "2.5.15":[[4,42,93,54],[4,42,93,54],[4,42,93,54],[4,42,93,54],[4,41,93,54],[4,41,93,54],[4,41,93,54],[4,41,93,54],[4,41,93,55],[4,63,93,33],[4,53,93,43],[4,58,93,38]],
    "2.5.20":[[4,33,93,63],[4,33,93,63],[4,33,93,63],[4,33,93,63],[4,32,93,63],[4,32,93,63],[4,32,93,63],[4,32,93,63]],
    "2.5.23":[[4,39,93,56],[4,39,93,56],[4,39,93,57],[4,39,93,56],[4,37,93,59],[4,37,93,59],[4,37,93,59],[4,37,93,59],[4,51,93,45],[4,35,93,60],[4,36,93,60],[4,54,93,41]],
    "2.6.07":[null,[4,72,93,23],[4,70,93,26],[4,70,93,26],[4,35,93,60],[4,35,93,60],[4,37,93,58],[4,37,93,58],[4,35,93,61],[4,35,93,61],[4,35,93,61],[4,35,93,61],[4,37,93,58],[4,37,93,58],[4,35,93,60],[4,35,93,60]],
    "2.6.14":[[4,33,93,62],[4,36,93,60],[4,33,93,62],[4,33,93,62],[4,34,93,61],[4,34,93,61],[4,36,93,59],[4,36,93,59],[4,33,93,62],[4,33,93,62],[4,33,93,62],[4,33,93,62],[4,37,93,58],[4,37,93,58],[4,34,93,61],[4,34,93,61]],
    "2.6.15":[[4,44,93,51],[4,44,93,51],[4,44,93,51],[4,44,93,51],[4,44,93,51],[4,44,93,51],[4,44,93,51],[4,44,93,51],[4,44,93,51],[4,44,93,51],[4,44,93,51],[4,44,93,51],[4,44,93,51],[4,44,93,51],[4,44,93,51],[4,44,93,51],[4,44,93,51],[4,44,93,51],[4,44,93,51],[4,44,93,51],[4,44,93,51],[4,44,93,52],[4,44,93,52],[4,44,93,52]],
    "2.6.18":[[23,64,71,31],[23,64,71,31],[23,64,71,31],[23,64,71,31],[4,37,93,58],[4,37,93,58],[4,37,93,58],[4,37,93,58],[4,35,93,60],[4,35,93,60],[4,35,93,60],[4,35,93,60],[4,37,93,58],[4,37,93,58],[4,36,93,59],[4,36,93,59]],
    "2.6.20":[[59,76,36,20],[23,62,71,33],[23,47,71,49],[4,59,93,37],null,null,null,null,[45,60,50,36],[4,28,93,68],[4,28,93,68],[4,28,93,68]],
    "2.6.27":[null,null,null,[4,75,93,21],[4,74,93,22],[4,70,93,25]],
    "2.6.28":[[4,77,93,18],[4,80,93,16],[23,78,71,18],[5,76,50,19]],
    "2.6.40":[[4,29,93,66],[4,29,93,66],[4,29,93,66],[4,29,93,66],[4,28,93,67],[4,28,93,67],[4,28,93,67],[4,28,93,67],[4,28,93,68],[4,39,93,57],[4,39,93,57],[4,38,93,58]],
    "2.6.45":[[45,76,50,19],[45,76,50,19],[4,63,93,33],[4,49,93,47]],
    "2.7.25":[[4,54,93,41],[4,54,93,41],[4,64,93,31],[5,66,50,30],[4,65,93,30],[4,50,93,45],[4,52,70,43],[5,66,50,30],[4,69,93,27],[4,59,93,37],[4,58,70,37],[4,49,93,46],[4,54,93,41],[4,61,93,34],[4,62,93,34],[4,61,93,34]],
    "2.7.30":[[4,52,93,43],[4,52,93,43],[4,52,93,43],[4,52,93,43],[4,44,93,52],[4,45,93,51],[4,53,93,42],[4,61,93,35],[4,48,93,47],[4,40,93,56],[4,50,93,46],[4,32,93,64]],
    "2.8.26":[[4,59,93,37],[4,68,93,27],[4,59,93,37],[59,57,36,38],[4,62,93,33],[4,51,93,44],[5,73,36,23],[4,51,93,44],[4,54,93,42],[4,48,93,47],[5,57,50,39],[4,53,93,42],[4,58,93,37],[4,56,93,39]],
    "2.9.14":[[4,46,93,49],[4,45,93,50],[4,56,93,40],[4,47,93,49],null,[4,46,93,49],[4,44,93,51],[4,44,93,51],[10,48,82,48],[45,55,50,41]],
    "3.1.14":[[4,57,93,39],[4,57,93,39],[4,57,93,39],[4,57,93,39],[4,49,93,47],[4,62,93,34],[4,49,93,47],[4,49,93,47],[4,49,93,47],[4,49,93,47],[4,49,93,47],[4,49,93,47],[59,78,36,18],[59,78,36,18],[4,79,93,17],[4,78,93,17]],
    "3.1.17":[[4,57,93,39],[4,57,93,39],[4,57,93,39],[4,57,93,39],[4,49,93,47],[4,49,93,47],[4,49,93,47],[4,49,93,47],[4,49,93,47],[4,49,93,47],[4,49,93,47],[4,49,93,47],[4,79,93,17],[4,79,93,17],[4,79,93,17],[59,78,36,17]],
    "3.1.20":[[4,51,93,45],[4,51,93,45],[4,51,93,45],[4,51,93,45],[4,51,93,45],[4,51,93,45],[4,63,93,32],[4,51,93,45],[5,66,50,30],[5,42,50,54],[5,42,36,54],[5,68,50,28],[5,29,50,67],[5,29,36,67],[5,62,50,33]],
    "3.1.26":[[45,28,50,68],[45,36,50,59],[45,45,50,51],[59,36,36,59],[59,35,36,60],[45,45,50,51],[45,42,50,53],[45,44,50,52],null],
    "3.1.27":[[4,74,93,21],[5,30,50,66],[4,78,93,17],[5,70,50,26],[5,67,50,28],[4,69,93,27],[4,70,93,26],[5,76,50,19],[4,76,93,19],[5,78,50,18],[5,60,50,36],[4,69,93,27],[5,45,36,50],[5,46,36,49]],
    "3.1.30":[[5,28,50,67],[5,66,50,30],[5,59,50,36],[59,71,36,25],[5,78,50,18],[4,72,70,23],[4,69,93,26],[45,78,50,17],[4,70,93,26],null,[5,28,36,68],[5,56,50,40],[5,63,50,33],[23,54,71,42]],
    "3.10.20":[null,null,null,null,null,null,null,null,[59,48,36,48],[5,46,50,49]],
    "3.10.23":[[4,77,93,19],[4,80,93,16],[4,81,93,15],[4,71,93,24],[4,77,93,19],[4,65,93,30],[4,74,93,21]],
    "3.10.26":[[4,52,93,44],[4,61,93,35],[4,61,93,35],[4,61,93,35],[4,61,93,35],[5,62,50,34],[4,54,93,42],[4,63,93,32],[23,63,71,33]],
    "3.10.32":[[4,44,93,52],[4,44,93,52],[4,46,93,49],[23,44,71,52],[4,64,93,32],[4,51,93,44],[45,69,50,26],[4,61,93,34],[59,59,36,37],[4,49,93,47],[4,49,93,47],[4,63,70,32],[4,56,93,40]],
    "3.11.10":[[4,78,93,17],[4,78,93,18],[4,78,93,17],[4,78,93,18],[4,78,93,17],[4,80,93,16],[4,80,93,15],[4,80,93,16],[4,78,93,17]],
    "3.11.13":[[4,73,93,22],[4,69,93,26],[4,71,93,25],[4,70,93,25],[4,71,93,25],[4,72,93,24],[4,77,93,18],[4,76,93,19],[4,78,93,17]],
    "3.11.16":[[4,80,93,16],[4,80,93,15],[4,81,93,15],[4,78,93,17],[4,81,93,15],[4,79,93,17],[4,77,93,18],[4,78,93,18],[4,79,93,16]],
    "3.11.21":[[4,80,93,16],[4,80,93,16],[4,81,93,15],[4,81,93,15],[4,81,93,15],[4,79,93,17],[4,79,93,17],[4,77,93,18],[4,78,93,17]],
    "3.11.24":[[4,78,93,18],[4,76,93,19],[4,79,93,17],[4,78,93,17],[4,80,93,16],[4,79,93,17],[4,76,93,19],[4,78,93,18],[4,76,93,19]],
    "3.13.02":[[4,78,93,18],[4,77,93,18],[4,77,93,18],[4,78,93,18],[4,77,93,18],[4,78,93,17],[4,78,93,17],[4,78,93,17],[4,78,93,17],[4,78,93,17],[4,78,93,17],[4,77,93,18],[4,78,93,18],[4,78,93,18],[4,77,93,18]],
    "3.13.04":[null,null,null,null,null,[4,48,93,48],[4,49,93,46],[4,48,93,48],[4,51,93,44],[4,53,93,43]],
    "3.13.05":[[59,35,36,60],[59,35,36,61],null,null,[4,43,93,53],[4,50,93,45],[4,54,93,42],[4,52,93,43],[4,52,93,43],[4,52,93,43]],
    "3.13.08":[[59,45,36,51],[59,45,36,51],[59,37,36,58],[59,37,36,58],[59,46,36,49],[59,47,36,49]],
    "3.13.12":[[5,43,50,53],[5,28,50,68],[15,52,70,43],null],
    "3.13.13":[[5,49,50,47],[5,34,36,62],[45,39,50,56],[5,31,36,64]],
    "3.13.15":[[4,54,93,41],[4,55,93,40],[4,58,93,38]],
    "3.2.10":[[45,74,50,22],[45,75,50,21],[45,67,50,29],[4,64,93,31],[59,72,36,23],[45,65,50,30],[45,55,50,40],[59,28,36,68],[45,76,50,19],[45,76,50,20],[45,75,50,20],[59,79,36,17]],
    "3.2.22":[[45,70,50,25],[45,75,50,21],[59,55,36,40],[59,56,36,39],[45,47,50,48],[45,67,50,29],[45,67,50,29],[45,78,50,17],[45,62,50,33],[5,59,50,37],[5,67,50,29]],
    "3.2.23":[[45,71,50,24],[45,70,50,26],[45,55,50,41],[45,57,50,38],[45,56,50,40],[45,71,50,24],[45,67,50,29],[45,72,50,23],[45,55,50,41],[5,64,50,31],[5,65,50,30]],
    "3.2.26":[[4,77,93,19],null,[4,71,93,25],[5,74,36,22],[45,74,50,22],null],
    "3.2.27":[[4,49,93,46],[4,37,93,58],[4,50,93,46],[4,43,93,53],[4,50,93,46],[4,43,93,52],[4,59,93,37],[4,62,93,33]],
    "3.2.28":[[4,51,93,44],[4,35,93,60],[45,76,50,20],[45,73,50,22],[45,73,50,22],[45,73,50,23],[4,44,93,52],[59,43,36,52],[45,41,50,54],[45,51,50,44],[4,50,93,45]],
    "3.4.05":[[5,81,36,15],null,null,null,null,null,null,null,[59,79,36,17]],
    "3.4.16":[[5,68,50,27],[5,72,36,23],[5,44,36,52],[5,59,36,36],[5,73,36,23],[5,74,36,22],[4,54,93,42],[5,67,50,29],[4,64,70,31]],
    "3.5.04":[[45,76,50,20],[5,71,50,24],null,[59,75,36,21],[23,70,71,26],[4,69,70,27],[45,73,50,22],null,null,[15,67,70,29],[5,81,36,15],[5,77,50,19]],
    "3.5.06":[null,null,[45,70,50,25],null,[45,71,50,25],null,null,null,[5,80,36,16],null,null,[5,77,36,18]],
    "3.5.08":[[4,65,70,31],[59,71,36,24],[45,72,50,24],[5,71,50,24],[4,69,93,26],[5,75,36,21],[23,58,71,37],[5,63,50,32],[4,67,70,28],[5,74,50,21],[4,74,93,22],null],
    "3.5.10":[[5,81,36,14],[5,57,50,38],[59,81,36,15],null,[45,62,50,34],null,[59,74,36,21],[5,78,36,17],[59,81,36,15],null,[59,79,36,16],[59,73,36,22]],
    "3.5.11":[[5,67,50,29],[5,72,36,24],[5,75,50,21],null,[5,72,50,24],[23,66,71,29],[5,68,50,28],[5,54,50,42],[4,78,93,17],null,null,[5,69,50,27]],
    "3.5.19":[null,null,null,[59,76,36,20],null,null,null,[59,75,36,21],null,[59,70,36,25],[4,61,93,35],[4,66,93,30]],
    "3.5.21":[[4,80,93,16],[45,73,50,23],[5,75,50,20],null,[5,73,50,22],null,[59,76,36,19],null,[59,75,36,21],[45,74,50,22],[5,69,50,27],null],
    "3.6.04":[[4,78,93,17],[5,78,36,17],null,null,null,null,null,null,null,[5,81,36,15],null,null],
    "3.6.05":[null,null,null,null,[59,76,36,20],null,null,null,null,null,[59,32,36,63],[59,45,36,50]],
    "3.6.06":[null,null,null,null,null,null,null,null,null,null,[59,28,36,68],null],
    "3.6.07":[null,[59,78,36,17],[5,74,50,21],null,null,null,null,null,null,null,null,null],
    "3.6.08":[null,null,null,null,null,null,null,null,null,null,[59,28,36,68],[59,28,36,68]],
    "3.6.09":[null,null,null,null,null,null,null,null,null,null,[59,28,36,68],[59,28,36,68]],
    "3.6.10":[null,null,null,null,null,null,null,null,null,null,[59,28,36,68],[59,28,36,68]],
    "3.6.11":[null,null,null,null,null,null,null,null,null,null,[59,28,36,68],null],
    "3.6.13":[null,null,null,null,null,null,null,null,null,null,[59,65,36,31],[59,75,36,21]],
    "3.6.16":[[59,28,36,68],[59,28,36,68],null,[59,29,36,67],[59,28,36,68],[59,28,36,68],[59,28,36,68],[45,70,50,25],null],
    "3.6.17":[[5,76,36,20],null,null,null,null,[5,72,36,24],[59,80,36,16],null,null,null,null,null],
    "3.7.04":[null,[45,39,50,56],[45,41,50,54],[45,28,50,68],[45,28,50,68],[45,54,50,41],[59,28,36,68],[45,28,50,68],[45,28,50,68],[45,28,50,68],[59,28,36,68],[45,28,50,68]],
    "3.7.06":[null,[45,59,50,36],[45,53,50,43],[45,28,50,68],[45,28,50,68],[45,28,50,68],[45,28,50,68],[45,28,50,68],[45,58,50,38],[45,28,50,68],[45,28,50,68],[45,28,50,68]],
    "3.7.11":[[5,57,50,39],[45,41,50,54],[5,41,50,54],[45,40,50,56],[5,57,50,39],[5,56,50,40],[4,45,93,50],[4,45,93,50],[4,53,93,43]],
    "3.7.16":[[45,77,50,19],[59,39,36,56],[4,57,93,38],[45,67,50,28],[4,48,93,47],[45,76,50,20],[59,37,36,58],[4,62,93,33],[4,73,93,23],[45,39,50,57],[4,67,93,29]],
    "3.8.12":[[4,71,93,24],[4,74,93,21],[45,65,50,31],[45,75,50,20],[4,60,93,36],[5,62,50,34],[23,61,71,34],[4,64,93,31],[4,60,93,35],[4,62,93,34],[45,66,50,29],[4,62,93,34]],
    "3.8.15":[null,[59,47,36,48],[45,57,50,39],[59,28,36,68],[59,28,36,68],[5,65,36,31],[4,52,93,44],[45,28,50,68]],
    "3.8.19":[[4,62,93,33],[4,62,93,33],[5,51,50,44],[5,51,50,44]],
    "3.9.13":[[5,71,50,24],[4,69,93,27],[4,71,93,24],[4,68,93,28],[5,52,50,43],[5,69,50,26],[4,76,93,20],[5,53,50,42],[4,66,93,30],[4,69,93,26],[4,70,93,26],[4,63,93,33]],
    "5.1.08":[[45,72,50,24],[59,55,36,41],[59,55,36,40],null,null,null,null,null,null],
    "5.2.01":[[4,70,93,26],[4,70,93,26],[4,70,93,26],[45,68,50,27],[45,66,50,30],[4,67,93,29],[4,67,93,29],[59,66,36,30],[4,67,93,29],[4,69,93,27],[45,67,50,29],[4,68,93,28],[45,65,50,30],[4,67,93,28],[4,60,93,35],[4,67,93,28]],
    "6.0.06":[[4,36,93,60],[4,36,93,60],[4,34,93,62],[4,74,93,22],[4,36,93,60],[4,58,93,37],[4,36,93,60],[4,36,93,60],[4,62,93,33],[4,36,93,60],[45,79,50,17],[4,34,93,62],[4,34,93,62],null],
    "6.0.12":[[45,67,50,29],[4,46,93,50],[4,45,93,51],null,[59,55,36,40],[4,47,93,48],null,null,[4,45,93,51],null,null,null],
    "6.0.18":[null,null,null,null,null,[4,75,93,20]],
  };
  // Blank ends of individual lines on compact worksheets, measured
  // relative to the original question. Null leaves the source untouched.
  const lineEnds={
    "1.1.03":[null,null,null,null,[60,6,36,88],null,null,null,null,[57,6,39,88],[57,6,39,88],null,null,null,null],
    "1.1.04":[null,[65,6,27,88],null,[65,6,27,88],null,null,null,[65,6,27,88],null,null,null,null,null,null,null,null,null,null,null,null,null,null,[48,6,48,88],[48,8,46,80]],
    "1.1.06":[[60,6,36,88],[60,6,32,88],[49,8,45,80],null,[50,6,46,88],[49,6,43,88],[49,6,47,88],[49,6,43,88],[49,8,45,80],[47,8,47,80],[50,6,46,88],[55,6,37,88],[49,6,47,88],[49,6,43,88],[49,8,45,80],[47,8,47,80],[55,6,41,88],[54,6,38,88],[53,6,43,88],[55,6,37,88],null,[47,8,47,80],null,null,null,null],
    "1.1.14":[[50,6,46,88],[48,6,44,88],[55,8,39,80],[49,8,45,80],[49,6,47,88],[42,6,50,88],[48,6,48,88],[42,6,50,88],[49,8,45,80],[40,8,54,80],[51,6,45,88],[43,6,49,88],[50,8,44,80],[43,8,51,80],[50,6,46,88],[41,6,51,88],[49,6,47,88],[41,6,51,88],[49,8,45,80],[39,8,55,80],null,[63,6,29,88],null,null,null,null],
    "1.1.16":[[49,6,47,88],[42,6,50,88],[48,8,46,80],[43,8,51,80],[50,6,46,88],[47,6,45,88],[55,8,39,80],[48,8,46,80],[50,6,46,88],[43,6,49,88],[49,8,45,68],[42,8,52,68],[50,6,46,88],[43,6,49,88],[51,8,43,80],[44,8,50,80],null,null,null,null,null,[62,6,30,88],null,null],
    "1.1.21":[null,null,[52,6,40,88],null,null,null,null,null,[49,6,43,88],null,null,null,null,[57,6,39,88],null,[60,6,36,88],null,[51,6,45,88],null,[57,8,37,68],[66,6,30,88],[57,6,39,88],null,[52,6,44,88],null,[57,6,39,88],null,[57,6,39,88],null,null,null,null],
    "1.1.22":[[68,6,28,88],[70,6,26,88],[74,6,22,88],[72,8,22,80],[78,6,18,88],[76,6,20,88],[78,6,18,88],null,null,[68,6,28,88],[67,8,27,80],null,null,null,null,null],
    "1.10.01":[[64,6,32,88],[50,6,46,88],[63,6,33,88],[58,6,38,88],null,[68,8,26,68],[56,6,40,88],[59,6,37,88],[59,6,37,88],[60,8,34,68],[49,6,47,88],[49,6,47,88],[57,6,39,88],[61,8,33,68],[50,6,46,88],[50,6,46,88],[53,6,43,88],[69,8,25,68],[59,6,37,88],[66,6,30,88],null,null],
    "1.10.04":[null,null,null,null,null,null,null,null,null,[69,6,23,88],null,[69,6,23,88],null,[69,6,23,88],null,null,[66,6,30,88],[61,6,35,88],[66,6,30,88],[61,6,35,88],null,[70,6,26,88],null,null,null,null,null,null,null,null,null,null,[53,6,43,88],[61,6,35,88],[44,6,52,88],[55,6,41,88],[59,6,37,88],[61,8,33,68]],
    "1.10.09":[null,[65,6,27,88],null,[65,6,27,88],null,[72,6,20,88],[72,6,24,88],[62,6,30,88],null,[66,8,28,68],null,[73,6,19,88],null,[73,6,19,88],null,null,null,null,null,null,null,[67,6,25,88],null,null,null,null,null,[70,6,22,88],null,null,null,null,null,null,null,null,null,null,null,null,[72,6,24,88],[60,6,36,88],[58,8,36,80]],
    "1.10.11":[[72,6,24,88],[66,6,26,88],null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,[70,6,22,88],null,null,null,[70,6,22,88],null,null,null,[60,8,34,68],null,[70,6,22,88],null,null,null,null,null,null,[59,6,37,88],[65,6,31,88],[51,6,45,88],null],
    "1.11.01":[[42,6,54,88],[42,6,54,88],[45,6,51,88],[49,6,47,88],[49,6,47,88],[49,8,45,68],[34,6,62,88],[34,6,62,88],[45,6,51,88],[48,6,48,88],[34,6,62,88],[37,8,57,68],[47,6,49,88],[54,6,42,88],[64,6,32,88],[64,6,32,88],[63,6,33,88],[65,8,29,68],[58,6,38,88],[74,6,22,88],[60,6,36,88],[66,8,28,68],[60,6,36,88],[67,6,29,88],[74,8,20,68]],
    "1.11.06":[[53,6,43,88],[53,6,43,88],[53,6,43,88],[50,6,46,88],[60,6,36,88],[57,8,37,68],[73,6,23,88],[60,6,36,88],[66,6,30,88],[66,6,30,88],null,[59,6,37,88],[66,6,30,88],[70,6,26,88],null,null,null],
    "1.2.08":[null,null,[48,6,44,88],[32,6,60,88],[48,6,44,88],[36,6,56,88],null,null,[47,6,45,88],[37,6,55,88],[42,8,52,80],[34,8,60,80],null,null,[47,6,45,88],[37,6,55,88],[48,6,44,88],[35,6,57,88],null,null,[47,6,45,88],[36,6,56,88],[53,8,41,80],[40,8,54,80],null,[59,6,33,88],null,null,null,null,null,null,null,null,null,null,null,null,null],
    "1.2.12":[null,null,null,null,null,null,null,null,null,null,[45,6,47,88],null,[51,6,41,88],null,null,null,null,null,null,[53,6,39,88],null,null,[47,6,45,88],null,null,null,null,null,null,null,null,null],
    "1.2.14":[null,null,null,null,null,null,null,[49,6,47,88],null,[49,6,47,88],null,[55,6,41,88],null,null,null,[53,6,43,88],null,[58,6,38,88],null,null,null,null,null,null],
    "1.2.16":[null,null,null,null,null,null,[43,6,53,88],[35,6,57,88],[48,6,48,88],[41,6,51,88],[49,6,47,88],[44,6,48,88],null,[47,8,47,68],[48,6,48,88],[39,6,53,88],[46,6,50,88],[39,6,53,88],null,[49,6,43,88],null,null,[44,6,52,88],[46,6,50,88],[37,8,57,68],null],
    "1.2.17":[[68,6,28,88],[71,6,25,88],null,[74,6,22,88],null,[71,6,25,88],null,null],
    "1.3.01":[null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,[47,6,49,88],[48,6,48,88],[49,6,47,88],[46,6,50,88],[50,6,46,88],[46,6,50,88],[48,6,48,88],[47,8,47,68],null,null,null],
    "1.3.20":[[74,6,22,88],[60,6,32,88],null,[58,6,34,88],null,null,null,null,null,null,null,null,null,null],
    "1.4.01":[null,null,null,null,[66,6,30,88],[66,6,30,88],[66,6,30,88],[66,6,30,88],[67,8,27,68],null,null,null,null,null,null,null,null,null,null,null],
    "1.4.20":[null,null,[46,6,46,88],null,null,null,null,null,null,null,null,null,null,null,[43,6,53,88],[40,6,56,88],[40,6,56,88],[60,8,34,68],null,null,null,null],
    "1.4.23":[null,null,[40,6,52,88],null,null,null,null,null,null,null,null,null,null,null,null,null,null,[46,6,50,88],null,null],
    "1.4.30":[[48,6,48,88],null,[47,8,47,68],null,[47,6,49,88],null,null,null,[70,6,26,88],[70,6,26,88],null,null,[67,6,29,88],[66,6,30,88],null,null,null],
    "1.6.01":[[50,6,46,88],[43,6,49,88],[50,6,46,88],[43,6,49,88],[50,6,46,88],[43,6,49,88],[50,6,46,88],[43,6,49,88],[49,8,45,68],[42,8,52,68],[53,6,43,88],[59,6,33,88],[60,6,36,88],[59,6,33,88],[60,6,36,88],[47,6,45,88],[60,6,36,88],[53,6,39,88],null,[59,8,35,68],null,null,null,null,null,null],
    "1.6.21":[null,[70,6,22,88],null,[61,6,31,88],null,null,[56,6,40,88],null,null,null,[60,8,34,80],null,[65,6,31,88],null,[64,6,32,88],null,null,null,[62,6,34,88],null,[64,6,32,88],null,[68,8,26,68],null,null,null,null],
    "1.6.22":[[62,6,34,88],null,[72,6,24,88],[50,6,42,88],null,[49,8,45,80],null,null,null,null,null,null,[68,6,28,88],[65,6,31,88],[56,6,40,88],[46,6,50,88],[42,6,54,88],[45,8,49,80],[65,6,31,88],[55,6,41,88],[40,6,56,88],[51,6,45,88],[40,8,54,80]],
    "1.6.23":[[77,6,19,88],null,null,null,null,[71,6,25,88],[71,6,25,88],[71,6,25,88],[60,6,36,88],[60,8,34,80],[72,6,24,88],[75,6,21,88],null,[75,6,21,88],[71,8,23,80],null,[64,6,32,88],null,[75,6,21,88],null],
    "1.8.11":[null,[72,6,24,88],null,[65,6,31,88],null,null,null,null,[66,6,30,88],null,[73,6,23,88],null,null,null,[60,6,36,88],[60,6,36,88],[67,6,29,88],[71,6,25,88],[67,6,29,88],null,null],
    "1.8.12":[null,[67,6,25,88],null,null,null,[59,6,33,88],null,null,null,null,null,null,null,[67,6,25,88],null,null,null,null,[50,6,46,88],[51,6,45,88],[50,6,46,88],[51,6,45,88],[53,6,43,88],[55,8,39,68],null,null,null],
    "1.8.15":[null,null,null,null,null,null,null,null,null,[48,6,48,88],[58,6,38,88],[57,6,39,88],[57,6,39,88],null],
    "1.8.16":[[61,6,35,88],null,null,null,null,null,null,null],
    "1.8.18":[[37,6,59,88],[35,6,57,88],[43,6,53,88],[35,6,57,88],null,[38,8,56,68],[43,6,53,88],null,null,null,null,null,null,null,null,null,[51,6,45,88],[47,6,45,88],null,[47,6,45,88],null,null,null,null],
    "1.9.01":[[53,6,43,88],[49,6,43,88],[59,6,37,88],[44,6,48,88],[59,6,37,88],[49,6,43,88],[66,6,30,88],[54,6,38,88],[60,8,34,68],[60,8,34,68],[60,6,36,88],[55,6,37,88],[60,6,36,88],[49,6,43,88],[60,6,36,88],[55,6,37,88],[72,6,24,88],[65,6,27,88],null,[55,8,39,68],[66,6,30,88],[55,6,37,88],[66,6,30,88],[59,6,33,88],[66,6,30,88],[55,6,37,88],null,[60,6,32,88],null,[60,8,34,68],[50,6,46,88],[50,6,46,88],[53,6,43,88],[50,6,46,88],[50,6,46,88],[50,8,44,68],null,null],
    "1.9.04":[[56,6,40,88],[48,6,44,88],[63,6,33,88],[54,6,38,88],[63,6,33,88],[59,6,33,88],null,[43,6,49,88],[60,8,34,68],[46,8,48,68],[56,6,40,88],[48,6,44,88],[63,6,33,88],[54,6,38,88],[63,6,33,88],[59,6,33,88],null,[43,6,49,88],null,[52,8,42,68],[63,6,33,88],[54,6,38,88],[63,6,33,88],[59,6,33,88],null,[48,8,46,68],[56,6,40,88],[54,6,38,88],[63,6,33,88],[59,6,33,88],null,[52,6,40,88],[60,6,36,88],[52,6,40,88],null,[68,8,26,68],[56,6,40,88],[54,6,38,88],[63,6,33,88],[59,6,33,88],null,[52,6,40,88],[60,6,36,88],[52,6,40,88],null,[68,8,26,68]],
    "1.9.08":[[72,6,24,88],[74,6,22,88],[74,6,22,88],null,[74,6,22,88],[77,6,19,88],[77,6,19,88],null,[64,6,32,88],[68,6,28,88],[69,6,27,88],null,[61,6,35,88],[71,6,25,88],[66,8,28,68],null,null],
    "1.9.10":[null,[70,6,22,88],[62,6,34,88],[58,6,34,88],[63,8,31,80],[38,8,56,80],null,null,null,null,null,null,null,null],
    "2.1.01":[[44,6,52,88],[67,6,29,88],[40,6,56,88],[36,6,60,88],[48,6,48,88],[56,8,38,68],[55,6,41,88],[56,6,40,88],[40,6,56,88],[40,6,56,88],[53,6,43,88],[48,8,46,68],[67,6,29,88],[55,6,41,88],[69,6,27,88],[46,6,50,88],[50,6,46,88],[43,8,51,68],[54,6,42,88],[40,6,56,88],[77,6,19,88],[61,6,35,88],[64,6,32,88],[56,6,40,88],[64,6,32,88],[63,8,31,68]],
    "2.1.02":[[52,6,44,88],[47,6,45,88],[57,6,39,88],[53,6,39,88],[58,6,38,88],[51,6,41,88],[59,6,37,88],[62,6,30,88],[62,8,32,68],[55,8,39,68],[45,6,51,88],[41,6,55,88],[51,6,45,88],[39,6,57,88],[52,6,44,88],[49,6,47,88],[51,8,43,80],[49,8,45,80],[49,6,47,88],[54,6,42,88],[59,6,37,88],[63,8,31,68],null,null],
    "2.1.04":[[47,6,49,88],[58,6,38,88],[60,6,36,88],[53,6,43,88],[56,6,40,88],[66,8,28,68],[68,6,28,88],[58,6,38,88],[59,6,37,88],[60,6,36,88],[60,6,36,88],[62,8,32,68],null,[66,6,30,88],[64,6,32,88],[52,8,42,68],null,null,null],
    "2.1.11":[[73,6,23,88],null,[48,6,48,88],null,[44,6,52,88],null,[34,6,62,88],[45,6,51,88],[42,8,52,68],[43,6,53,88],[39,6,53,88],[45,6,51,88],[42,6,50,88],[51,6,45,88],[50,6,42,88],[53,8,41,68],[51,8,43,68],[67,6,29,88],[57,6,35,88],null,[65,6,27,88],[45,6,51,88],[48,6,44,88],[46,8,48,68],[50,8,44,68],[57,6,39,88],[48,6,44,88],[56,6,40,88],[48,6,44,88],[57,8,37,68],[52,8,42,68],null],
    "2.1.13":[[64,6,32,88],[53,6,39,88],[64,6,32,88],[48,6,44,88],[64,6,32,88],[51,6,41,88],null,[63,8,31,68],[38,6,58,88],[61,6,31,88],[41,6,55,88],[30,6,62,88],null,[33,6,59,88],[42,8,52,68],null,[56,6,40,88],[41,6,51,88],[52,6,44,88],[43,6,49,88],null,[46,6,46,88],[60,8,34,68],[53,8,41,68],null,[70,6,22,88],[55,6,41,88],[47,6,45,88],[66,6,30,88],[48,6,44,88],[68,6,28,88],null,[57,8,37,80],null],
    "2.1.17":[[67,6,29,88],[55,6,37,88],[52,6,44,88],[60,6,32,88],[44,6,52,88],[41,6,51,88],[74,6,22,88],[65,6,27,88],null,[65,8,29,68],[67,6,29,88],[55,6,37,88],[52,6,44,88],[61,6,31,88],[44,6,52,88],[41,6,51,88],[74,6,22,88],[59,6,33,88],null,[65,8,29,68],[67,6,29,88],[53,6,39,88],[73,6,23,88],[72,6,20,88],[74,6,22,88],[72,6,20,88],[73,6,23,88],[65,6,27,88],[50,8,44,68],[48,8,46,68],[52,6,44,88],[42,6,50,88],[52,6,44,88],[42,6,50,88],[51,8,43,68],[44,8,50,68]],
    "2.1.21":[[65,6,31,88],[66,6,30,88],[65,8,29,68],[61,6,35,88],[65,6,31,88],[66,8,28,68],[65,6,31,88],[59,6,37,88],[67,8,27,68],null,null,null,[65,6,31,88],[74,8,20,68],[60,6,36,88],[65,8,29,68]],
    "2.1.29":[[51,6,45,88],[57,6,39,88],[64,6,32,88],[58,6,38,88],[50,6,46,88],[59,8,35,68],[56,6,40,88],[55,6,41,88],[61,6,35,88],[68,6,28,88],null,null,[62,6,34,88],null,[45,6,51,88],[46,6,50,88],[42,6,54,88],null],
    "2.1.34":[[48,6,48,88],[48,6,48,88],[58,6,38,88],[59,6,37,88],[58,8,36,68],[40,6,56,88],[40,6,56,88],[40,6,56,88],[43,8,51,80],[63,6,33,88],[68,6,28,88],[43,6,53,88],[39,8,55,68],[44,8,50,80],[48,6,48,88],[50,8,44,80],[51,8,43,80]],
    "2.1.36":[[70,6,26,88],[67,6,29,88],null,null,null,null,null,null,null,null,null,null,null,null,null,null],
    "2.10.15":[[54,6,42,88],[54,6,42,88],[54,6,42,88],[54,6,42,88],[54,6,42,88],[54,6,42,88],[56,6,40,88],[56,6,40,88],[59,6,37,88],null,null,null,null,null,null,null],
    "2.10.40":[[56,6,40,88],[56,6,40,88],[56,6,40,88],[56,6,40,88],[56,6,40,88],[56,8,38,68],[56,6,40,88],[56,6,40,88],[56,6,40,88],[58,6,38,88],[61,6,35,88],[59,8,35,68],null,null],
    "2.10.41":[[56,6,40,88],[59,6,37,88],[63,6,33,88],[60,6,36,88],[56,6,40,88],[58,6,38,88],[58,6,38,88],[63,6,33,88],null,null,[56,6,40,88],[58,6,38,88],[61,6,35,88],[58,6,38,88],[56,6,40,88],[58,6,38,88],[58,6,38,88],null,null,null,null],
    "2.11.05":[[46,6,50,88],[50,6,46,88],[47,6,49,88],null,null,[50,6,46,88],[47,6,49,88],[50,6,46,88],[53,6,43,88],null,null,null,null,null,null],
    "2.12.01":[null,null,null,null,null,null,[38,6,58,88],[38,6,58,88],[41,6,55,88],[38,6,58,88],[38,6,58,88],[38,6,58,88],[42,6,54,88],[42,8,52,68],[48,6,48,88],[55,6,41,88],[51,6,45,88],null,[51,6,45,88],[53,6,43,88],null,null,null,null],
    "2.12.02":[[52,6,44,88],null,[65,6,31,88],[71,6,25,88],null,null,[50,6,46,88],[54,6,42,88],[54,6,42,88],[51,6,45,88],[52,8,42,68],null,null,null,null,null,null,null,null,null],
    "2.2.02":[[69,6,27,88],[67,6,25,88],[69,6,27,88],[60,6,32,88],null,[63,6,29,88],null,[61,6,31,88],null,[64,6,28,88],null,null,[61,6,35,88],[62,6,34,88],[61,6,35,88],[61,6,35,88],[61,6,35,88],[63,6,33,88],[65,6,31,88],[64,8,30,68],null,null,null,[43,6,53,88],[43,6,53,88],[41,8,53,68],null,null],
    "2.2.13":[[48,6,48,88],[48,6,48,88],[48,6,48,88],[48,6,48,88],[48,8,46,68],[48,6,48,88],[48,6,48,88],[48,6,48,88],[48,6,48,88],[48,8,46,68],[48,6,48,88],[48,6,48,88],[51,6,45,88],[52,6,44,88],[48,8,46,68],null,[58,6,34,88],null,[58,6,34,88],null,null,[52,6,44,88],[55,6,41,88],[51,6,45,88],[55,6,41,88],[52,6,44,88],[54,6,42,88],[36,6,60,88],[55,8,39,68]],
    "2.2.16":[[66,6,30,88],[56,6,40,88],[73,6,23,88],[73,6,23,88],[56,8,38,68],[73,6,23,88],[54,6,42,88],[68,6,28,88],[71,6,25,88],[64,8,30,68],null,[75,6,21,88],null,null,null,null,null,null,[78,6,18,88],[77,6,19,88],null],
    "2.2.22":[[66,6,30,88],[66,6,26,88],[66,6,30,88],null,[67,6,29,88],[64,6,28,88],null,[60,6,32,88],[63,8,31,68],[64,8,30,68],[66,6,30,88],null,[64,6,32,88],null,null,null,null,null,null,null,[66,6,30,88],null,[72,6,24,88],null,null,null,null,null,null,null,[62,6,34,88],[69,6,27,88],[69,6,27,88],[66,8,28,68],[47,6,49,88],[40,6,56,88],[66,6,30,88],null],
    "2.2.26":[[51,6,45,88],[47,6,49,88],[45,6,51,88],[44,8,50,68],[56,6,40,88],[57,6,39,88],[51,6,45,88],[59,8,35,68],[59,6,37,88],[55,6,41,88],[60,6,36,88],null,null,null,null,null,null,[62,6,34,88],null],
    "2.3.01":[null,null,null,null,null,null,null,null,null,[72,6,20,88],null,null,null,null,null,null,[65,6,31,88],[66,6,26,88],[71,6,25,88],null,[74,6,22,88],null,null,null,[63,6,33,88],[51,6,41,88],[64,6,32,88],[59,6,33,88],[65,6,31,88],[57,6,35,88],null,[61,8,33,80],null,null,[74,6,22,88],[65,6,27,88],null,null,[69,6,27,88],null,[49,8,45,68],null],
    "2.3.03":[null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,[68,6,28,88],null,null,null,null,[68,6,28,88],[61,6,35,88],[68,6,28,88],[70,6,26,88],null,[65,6,31,88],null,[75,6,21,88],null,null,[74,6,22,88],null,null,null,null,[71,6,21,88],null,null,null,null],
    "2.3.04":[null,[72,6,20,88],null,null,null,[69,6,23,88],null,null,[72,6,24,88],[61,6,31,88],null,[63,6,29,88],[56,6,40,88],[45,6,47,88],[64,8,30,68],[64,8,30,68],null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null],
    "2.3.08":[null,null,null,null,null,null,null,null,null,null,[55,6,41,88],null,[55,6,41,88],null,[62,6,34,88],null,[57,6,39,88],null,[51,8,43,80],null,null,[68,6,24,88],null,null,null,[66,6,26,88],null,null,null,null,null,null,[70,6,26,88],null,[71,6,25,88],null,null,null],
    "2.3.11":[[48,6,48,88],[45,6,51,88],[48,6,48,88],[48,6,48,88],[48,8,46,68],[48,6,48,88],[45,6,51,88],[41,6,55,88],[45,6,51,88],[46,8,48,68],[45,6,51,88],[48,6,48,88],[47,6,49,88],[48,6,48,88],[41,8,53,68],[46,6,50,88],[43,6,53,88],[47,6,49,88],[46,6,50,88],[55,6,41,88],[46,6,50,88],[55,6,41,88],[43,6,53,88],[45,6,51,88],[50,8,44,68]],
    "2.3.12":[[52,6,44,88],[53,6,43,88],[52,6,44,88],[52,6,44,88],[52,6,44,88],[55,8,39,68],[55,6,41,88],[55,6,41,88],[49,6,47,88],[55,6,41,88],[52,6,44,88],[48,8,46,68],[55,6,41,88],[56,6,40,88],[52,6,44,88],[52,6,44,88],[61,6,35,88],[58,8,36,68],null,null],
    "2.3.13":[[51,6,45,88],[51,6,45,88],[47,6,49,88],[51,6,45,88],[48,6,48,88],[50,8,44,68],[51,6,45,88],[51,6,45,88],[58,6,38,88],[62,6,34,88],[58,6,38,88],[64,8,30,68],[67,6,29,88],[67,6,29,88],[67,6,29,88],[67,6,29,88],[71,6,25,88],[66,6,30,88],[67,6,29,88],null,null,[66,6,30,88],[65,6,31,88],null,null,null],
    "2.3.31":[[45,6,51,88],[45,6,51,88],[49,6,47,88],[49,6,47,88],[49,6,47,88],[48,8,46,68],[62,6,34,88],[59,6,37,88],[60,6,36,88],[63,8,31,68],[54,6,42,88],[59,6,37,88],[63,6,33,88],null,null,null],
    "2.3.32":[[59,6,37,88],[56,6,40,88],[52,6,44,88],null,[72,6,24,88],null,null,null,[46,6,50,88],[61,6,35,88],[65,6,31,88],[65,8,29,68],[76,6,20,88],null,null,null,null,null],
    "2.4.02":[[58,6,38,88],[53,6,39,88],[64,6,32,88],null,null,null,null,null,null,[62,6,30,88],null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null],
    "2.4.08":[[61,6,35,88],[56,6,36,88],null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null],
    "2.4.09":[[68,6,28,88],null,[67,6,29,88],null,null,null,[62,6,34,88],null,[62,6,34,88],null,null,null,null,null,[66,6,30,88],null,null,null,[59,6,37,88],[54,6,42,88],[59,6,37,88],[60,8,34,80]],
    "2.4.11":[null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,[50,6,46,88],[55,6,41,88],null],
    "2.4.12":[null,null,null,null,null,null,[64,6,32,88],null,[68,6,28,88],null,null,null,null,null,null,null,null,null,null,null,[56,6,40,88],[57,6,39,88],[47,6,49,88],null],
    "2.4.14":[null,null,null,null,[66,6,30,88],null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null],
    "2.4.15":[null,null,null,null,null,null,null,null,null,null,[54,6,42,88],[54,6,42,88],[59,6,37,88],[56,6,40,88],[57,8,37,80]],
    "2.5.03":[null,[72,6,20,88],null,null,null,[72,6,20,88],null,null,[76,6,20,88],[72,6,20,88],null,null,[70,6,26,88],null,null,null,null,null,null,null],
    "2.5.06":[null,[72,6,24,88],null,null,null,[73,6,19,88],null,null,null,[73,6,19,88],null,null,null,null,null,[71,6,21,88],null,null,null],
    "2.5.14":[[49,6,47,88],[52,6,44,88],[57,8,37,80],[52,6,44,88],[53,6,43,88],[59,8,35,80],[52,6,44,88],[50,6,46,88],[59,6,37,88],null,[53,6,43,88],[60,6,36,88],null],
    "2.6.09":[null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,[50,6,46,88],[50,6,46,88],[46,6,50,88],[47,6,49,88],[50,6,46,88],[49,8,45,68]],
    "2.6.12":[[54,6,42,88],[54,6,42,88],[54,6,42,88],[54,6,42,88],[54,6,42,88],null,[51,6,45,88],[54,6,42,88],[54,6,42,88],[58,6,38,88],[54,6,42,88],null,[54,6,42,88],[54,6,42,88],[54,6,42,88],null,[54,6,42,88],[58,6,38,88],[58,6,38,88],null],
    "2.6.13":[null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,[41,6,55,88],[38,6,58,88],[47,6,49,88],[44,6,52,88],[50,6,46,88],null],
    "2.6.16":[[43,6,53,88],[40,6,56,88],[40,6,56,88],[50,6,46,88],[50,6,46,88],[50,8,44,68],[40,6,56,88],[40,6,56,88],[50,6,46,88],[50,6,46,88],[50,6,46,88],null,[46,6,50,88],[43,6,53,88],[43,6,53,88],[53,6,43,88],[53,6,43,88],[53,8,41,68],[53,6,43,88],[53,6,43,88],[57,6,39,88],[57,6,39,88],[57,6,39,88],[57,8,37,68]],
    "2.6.22":[[68,6,28,88],[68,6,28,88],[68,6,28,88],null,[60,6,36,88],[60,6,36,88],[60,6,36,88],[67,6,29,88],null,[60,6,36,88],[60,6,36,88],[60,6,36,88],[64,6,32,88],[67,8,27,68],[60,6,36,88],[60,6,36,88],[57,6,39,88],[60,6,36,88],[63,8,31,68],[53,6,43,88],[56,6,40,88],[50,6,46,88],[53,6,43,88],[49,6,47,88],null],
    "2.6.26":[[46,6,50,88],[49,6,47,88],[46,6,50,88],[46,6,50,88],[49,8,45,68],[63,6,33,88],[73,6,23,88],[63,6,33,88],[69,6,27,88],null,[51,6,45,88],[61,6,35,88],[64,6,32,88],null,null,null,null],
    "2.6.29":[null,null,null,null,null,null,[49,6,47,88],[49,6,47,88],[56,6,40,88],[53,8,41,68],[49,6,47,88],[53,6,43,88],[53,6,43,88],[53,8,41,68],[53,6,43,88],[56,6,40,88],[50,6,46,88],null,null,null],
    "2.6.34":[[59,6,37,88],[59,6,37,88],null,null,[59,6,37,88],null,[51,6,45,88],[48,6,48,88],[55,6,41,88],null,null,null,null,null,null,null,null],
    "2.6.42":[[69,6,27,88],[69,6,27,88],[69,6,27,88],[69,6,27,88],[53,6,43,88],null,[65,6,31,88],[65,6,31,88],[65,6,31,88],[65,6,31,88],[51,6,45,88],[51,8,43,68],[54,6,42,88],[54,6,42,88],null,[58,8,36,68],[47,6,49,88],null,[52,6,44,88],null],
    "2.7.01":[[52,6,44,88],[45,6,51,88],[42,6,54,88],[49,6,47,88],[52,6,44,88],[53,6,43,88],[45,6,51,88],[45,8,49,68],null,null,null,null],
    "2.7.02":[[56,6,40,88],[53,6,43,88],[59,6,37,88],[56,6,40,88],[52,6,44,88],[67,8,27,68],[46,6,50,88],[56,6,40,88],[66,6,30,88],[59,8,35,68],[43,6,53,88],[50,6,46,88],[50,6,46,88],[59,8,35,68],[50,6,46,88],[53,6,43,88],[46,6,50,88],[50,6,46,88],[62,6,34,88],[50,8,44,68],null,null,null],
    "2.7.03":[[71,6,25,88],[75,6,21,88],[76,6,20,88],null,null,[78,6,18,88],null,null,null,null,[70,6,26,88],[77,6,19,88],[72,6,24,88],null,null,null,[71,6,25,88],null,null,null],
    "2.7.06":[[48,6,48,88],[43,6,53,88],[40,6,56,88],[46,6,50,88],[49,6,47,88],[52,6,44,88],[43,6,53,88],[42,8,52,68],[53,6,43,88],null,[51,6,45,88],null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null],
    "2.7.09":[null,null,null,null,null,null,null,[55,6,37,88],null,null,[52,6,44,88],[52,6,44,88],[52,6,44,88],[52,6,44,88],[48,6,48,88],[45,6,51,88],[48,6,48,88],[53,6,43,88],[48,6,48,88],[67,8,27,68],[54,6,42,88],[63,6,33,88],[54,6,42,88],null,[51,6,45,88],[49,6,47,88],[54,6,42,88],[49,6,47,88],[45,6,51,88],null],
    "2.7.12":[[59,6,37,88],[62,6,34,88],[62,6,34,88],[66,8,28,68],[63,6,33,88],[60,6,36,88],[66,6,30,88],[63,6,33,88],[51,6,45,88],[63,6,33,88],[56,6,40,88],[56,6,40,88],[60,6,36,88],[63,6,33,88],[50,6,46,88],[64,8,30,68],null,[72,6,24,88],null,null,null,null,null],
    "2.7.14":[null,[75,6,21,88],null,[71,8,23,68],[51,6,45,88],[60,6,36,88],[66,6,30,88],[66,6,30,88],[60,6,36,88],[66,6,30,88],[66,6,30,88],[63,6,33,88],[63,6,33,88],[77,6,19,88],[75,6,21,88],null,null,[72,6,24,88],null,null,null,[75,6,21,88],null],
    "2.7.24":[null,null,null,null,[51,6,45,88],[50,6,46,88],[61,6,35,88],[53,6,43,88],[52,6,44,88],[42,6,54,88],[51,6,45,88],[46,8,48,68],null,null,null,null,null,null,null,null,null,null,null,null,null,null,null],
    "2.7.28":[[60,6,36,88],[60,6,36,88],[63,6,33,88],[63,6,33,88],[68,6,28,88],[66,6,30,88],[69,6,27,88],[73,8,21,68],null,null,null,null,null,null,null,null,null],
    "2.8.08":[[62,6,34,88],[56,6,36,88],[62,8,32,68],null,[63,6,33,88],[56,6,36,88],[62,8,32,68],null,[62,6,34,88],[65,6,27,88],[62,8,32,68],null],
    "2.8.10":[null,null,null,[40,6,56,88],[36,6,60,88],null,[39,6,57,88],[43,6,53,88],[43,8,51,68],[42,6,54,88],[51,6,45,88],[50,8,44,68],[58,6,38,88],[56,8,38,68]],
    "2.8.22":[[51,6,45,88],[51,6,45,88],[50,6,46,88],[50,6,46,88],[56,6,40,88],[47,6,49,88],null,[55,8,39,68],[43,6,53,88],[41,8,53,68],[43,6,53,88],null,[43,6,53,88],null,[62,6,34,88]],
    "3.1.15":[null,null,null,null,null,null,null,null,null,null,[55,6,41,88],null,null],
    "3.10.06":[[54,6,42,88],[54,6,42,88],[59,6,37,88],[60,6,36,88],null,null,[49,6,47,88],[49,6,47,88],[54,6,42,88],null,null,null,[54,6,42,88],[58,6,38,88],[57,6,39,88],[60,6,36,88],null,null,[49,6,47,88],[54,6,42,88],[52,6,44,88],null,null,null,[53,6,43,88],[59,6,37,88],[59,6,37,88],[56,6,40,88],null],
    "3.10.11":[null,null,null,null,null,null,null,null,null,null,null,null,[63,6,33,88],[61,6,35,88],[60,6,36,88],[64,6,32,88],[63,6,33,88],[62,6,34,88],null,null,null,null,null,null,null,null,null,null,null],
    "3.11.17":[[50,6,46,88],[50,6,46,88],[50,6,46,88],[47,6,49,88],[54,6,42,88],[52,6,44,88],[57,6,39,88],[27,6,69,88],[20,6,76,88],[22,8,72,68],null,null,null,null,null,null,null,null,null,null,null,null,null],
    "3.12.10":[null,null,null,null,[56,6,40,88],[56,8,38,80],null,null,null],
    "3.13.14":[[60,6,36,88],[64,6,32,88],null,null,null,null,null,null,null],
    "3.2.01":[[50,6,46,88],[40,6,56,88],[49,6,47,88],[51,6,45,88],[44,6,52,88],[57,6,39,88],[47,6,49,88],[42,6,54,88],[56,6,40,88],null,null,null],
    "3.2.09":[[58,6,38,88],[57,6,39,88],[55,6,41,88],[47,6,49,88],[53,6,43,88],[48,6,48,88],[53,6,43,88],[50,6,46,88],[34,6,62,88],null,null,null],
    "3.2.14":[[37,6,59,88],[40,6,56,88],[28,6,68,88],[39,6,57,88],[39,6,57,88],[51,6,45,88],[36,6,60,88],[37,6,59,88],[39,6,57,88],null,null,null],
    "3.4.13":[[72,6,24,88],[70,6,26,88],null,null,null,null,null,null,null,null,null,null],
    "3.5.07":[null,null,null,null,null,null,null,null,[54,6,42,88],null],
    "3.6.03":[null,[41,6,51,88],null,[40,6,52,88],null,null,[63,6,33,88],null,null,[40,6,52,88],null,[41,6,51,88],null,null,null,null],
    "3.8.04":[null,null,null,null,null,null,null,[49,6,47,88],null,null,null],
    "4.1.01":[[52,6,44,88],[63,6,33,88],null,[70,6,26,88],[45,6,51,88],null,null,null,null,null],
    "4.1.05":[[45,6,51,88],[59,6,37,88],[65,6,31,88],[54,6,42,88],null,null,null,null,null,null,null,null,null,null,null,null,null,null],
    "4.1.07":[[61,6,35,88],[60,6,36,88],[58,6,38,88],[43,6,53,88],[65,6,31,88],null,[55,6,41,88],[54,6,42,88],null,[43,6,53,88],[52,6,44,88],[49,8,45,68],null,null,null,null,null,null],
    "4.1.19":[[61,6,35,88],null,null,null,[72,6,24,88],null,null,null,null],
    "5.1.01":[null,null,null,null,[75,6,21,88],[58,6,38,88],[43,8,51,68],[64,6,32,88],null,null,[53,6,43,88],[53,6,43,88],[51,6,45,88],[52,8,42,68],null,null,null,null,null,null],
    "5.1.02":[[75,6,21,88],[75,6,21,88],[35,6,61,88],[46,6,50,88],null,null,null,[75,6,21,88],null,[46,6,50,88],[77,6,19,88],null,null,[66,6,30,88],[46,6,50,88],null,null,null,[48,6,48,88],null],
    "5.1.06":[null,[76,6,20,88],[66,6,30,88],null,null,[76,6,20,88],[66,6,30,88],null,null,null,null,null,null,null],
    "5.1.11":[null,null,null,null,null,null,null,null,null,null,[51,6,45,88],[61,8,33,68]],
    "5.2.05":[[43,6,53,88],null,[54,6,42,88],[45,6,51,88],[43,8,51,68],null,[54,6,42,88],[65,6,31,88],[31,6,65,88],[68,6,28,88],null,[47,6,49,88],null,[59,6,37,88],[53,8,41,68],null,null,null,null,null,null],
    "7.3.12":[null,null,null,null,[61,6,35,88],[74,6,22,88],[70,6,26,88],null,null,[75,6,21,88],null,null],
    "7.3.22":[[38,6,58,88],[38,6,58,88],[38,6,58,88],[38,6,58,88],[42,6,54,88],null,null,null,null,null,null,null,null],
    "7.4.01":[null,[64,6,32,88],null,[64,6,32,88],[71,6,25,88],[67,6,29,88],[38,6,58,88],[38,6,58,88],[41,6,55,88],[38,6,58,88],[38,6,58,88],[38,6,58,88],[42,6,54,88],[42,6,54,88],[48,6,48,88],[54,6,42,88],[51,6,45,88],[65,6,31,88],[52,6,44,88],[53,6,43,88],[65,6,31,88],null,null,null],
    "7.5.05":[null,null,null,null,null,[28,6,68,88],null,null,null,null],
    "7.6.06":[null,null,null,null,null,null,null,[75,6,21,88]],
  };
  function writeInCell(host,box,cell,steps,n){
    const div=document.createElement('div');
    div.className='drawn box-working';
    div.style.cssText='left:'+(cell.x-box.x)*100/box.w+'%;top:'+(cell.y-box.y)*100/box.h+'%;width:'+cell.w*100/box.w+'%;height:'+cell.h*100/box.h+'%';
    div.innerHTML='<div>'+fixedSteps(['',...steps],n)+'</div>';
    host.append(div);
  }
  // Keep derivations in Working. In short answer spaces retain an
  // explicit variable and the final value, including its unit.
  function shortResult(line){
    const parts=line.match(/^\$([^$]+)\$$/);
    if(!parts||/\\(?:begin|text|quad|Rightarrow|implies|iff)|[,;](?!\d)|[<>≤≥]/.test(parts[1].replaceAll('\\,','')))return line;
    const chain=parts[1].split('=');
    if(chain.length<2)return line;
    const lhs=chain[0].trim(),rhs=chain.at(-1).trim();
    if(!rhs||/\{[^}]*$|^[^{]*\}/.test(rhs)||/\\(left|right|iff|implies|to|Rightarrow)/.test(rhs))return line;
    if(/^\\angle\s*[A-Z]{3}$/.test(lhs)&&/^\d+(?:\.\d+)?\^\\circ$/.test(rhs))return '$'+rhs+'$';
    if(/^[a-zA-Z]$/.test(lhs))return '$'+lhs+'='+rhs+'$';
    if(/^[\d. +*/^-]+(\\(div|times|cdot|,|,\s*)[\d. +*/^-]+)*$/.test(lhs))return '$'+rhs+'$';
    return line;
  }
  function writeCalculation(host,box,t,rect){
    const [x,y,w,h]=rect;
    const cell={x:t.x+x*t.w/100,y:t.y+y*t.h/100,w:w*t.w/100,h:h*t.h/100};
    // Preserve the original steps and timing. Prose stays in Working.
    const maths=t.work.map((line,i)=>[line,i]).filter(([line,i])=>i===t.work.length-1||/^\s*\$[^$]+\$\s*$/.test(line));
    const rows=(!t.strip||t.label.startsWith('R'))&&h>=33&&w>=48?maths:maths.slice(-1);
    writeInCell(host,box,cell,rows.map(([line])=>rows.length===1?shortResult(line):line),rows.filter(([,i])=>i<t.n).length);
    host.lastElementChild.dataset.answerFor=t.idx;
  }
  // Narrow practice sheets have no blank beside many lines. Continue the
  // same row into the margin on its own side of the page. Keep all printed
  // columns at a single scale and give neighbouring rows disjoint regions.
  function marginRows(p){
    if(p.layout.width/p.layout.height>=.5)return;
    const groups={left:[],right:[]};
    for(const t of p.layout.targets){
      if(!t.strip||t.plot?.length||t.fills?.length||t.ink||t.gridTest)continue;
      const illustration=t.work.findIndex(w=>w.includes('<svg'));
      if(illustration>=0)t.figureStep=illustration+1;
      const side=t.x+t.w/2<42?'left':'right';
      t.margin=side;
      groups[side].push(t);
    }
    for(const group of Object.values(groups)){
      group.sort((a,b)=>a.y-b.y||a.x-b.x);
      for(const [i,t] of group.entries()){
        const prev=group[i-1],next=group[i+1];
        const center=t.y+t.h/2;
        const before=prev?(prev.y+prev.h/2+center)/2:0;
        const after=next?(next.y+next.h/2+center)/2:100;
        // A request to draw may occupy only one printed line. Use the
        // available gap after the preceding answer for the actual diagram.
        t.marginBox={y:t.figureStep?before:Math.max(before,t.y-t.h*.3),bottom:Math.min(after,t.y+t.h*1.3)};
      }
    }
  }
  function writeMargin(t,box){
    const {y,bottom}=t.marginBox;
    const line=document.createElement('div');
    line.className='drawn margin-answer '+t.margin;
    line.dataset.q=t.idx;
    if(t.space)line.classList.add('repeat-small');
    line.dataset.at=((t.figureStep?(y+bottom)/2:t.y+t.h/2)-box.y)/box.h;
    line.dataset.size=(bottom-y)/box.h;
    const value=shortResult(t.work.at(-1));
    if(t.figureStep&&t.n>=t.figureStep){
      const art=t.work[t.figureStep-1];
      line.innerHTML=art.slice(art.indexOf('<svg'),art.lastIndexOf('</svg>')+6);
    }else if(done(t)&&!value.includes('<svg')){
      line.innerHTML='<span class="in-answer">'+(t.label?'<b>'+escape(t.label)+'</b> ':'')+fmt(value)+'</span>';
    }
    main.querySelector('.row-notes').append(line);
  }

  function drawTargets(s,box,list){
    const host=main.querySelector('.data-crop');
    // Hit boxes may overlap. Keep all focus feedback outside the artwork.
    const heading=main.querySelector('.scratch h2');
    const cue=document.createElement('span');
    cue.className='target-cue';
    heading.append(cue);
    function indicate(){
      const target=host.querySelector('.hit-area:focus-visible')||host.querySelector('.hit-area:hover');
      const pick=target&&main.querySelector('.pick[data-q="'+target.dataset.q+'"]');
      main.querySelector('.pick.indicated')?.classList.remove('indicated');
      pick?.classList.add('indicated');
      cue.textContent=target&&!pick&&!target.classList.contains('current')?' → '+target.getAttribute('aria-label').split(' · ')[0]:'';
    }
    function mount(t,r,word,field=false){
      // The five red diagrams interlock. Their selectable regions follow
      // the original band, so the same boundaries work in Full view too.
      if(s.p.id==='3.9.06'&&t.colour==='red'){
        const band=s.p.layout.bands[t.band];
        const [x,y,w,h]=[[1,8,51,31],[47,8,52,34],[22,39,50,27],[1,66,53,33],[54,65,45,34]][t.idx];
        r={x:band.x+x*band.w/100,y:band.y+y*band.h/100,w:w*band.w/100,h:h*band.h/100};
      }
      if(r.x==null)return;
      const button=document.createElement('button');
      button.setAttribute('aria-label',t.label+' · '+(t.colour||'Answer'));
      button.dataset.q=t.idx;button.className='hit-area'+(t.idx===s.active?' current':'')+(field?' field':'');
      button.style.cssText='left:'+(r.x-box.x)*100/box.w+'%;top:'+(r.y-box.y)*100/box.h+'%;width:'+r.w*100/box.w+'%;height:'+r.h*100/box.h+'%';
      if(s.p.id==='3.9.06'&&t.idx===1)button.style.clipPath='polygon(0 0,100% 0,100% 100%,52% 100%,52% 91%,0 91%,0 49%,10% 49%,10% 26%,0 26%)';
      if(word)button.innerHTML='<span class="in-answer">'+fmt(word)+'</span>';
      for(const event of ['pointerenter','pointerleave','focus','blur'])button.addEventListener(event,indicate);
      host.append(button);
    }
    for(const t of list){
      if(t.margin&&(!t.space||s.full))writeMargin(t,box);
      if(t.n&&t.ink)drawInk(host,s.p,t,box);
      if(t.gridTest && t.n){
        const r=t.gridTest,layer=document.createElement('div');
        layer.className='drawn plot-graph grid-solution';
        layer.style.cssText='left:'+(r.x-box.x)*100/box.w+'%;top:'+(r.y-box.y)*100/box.h+'%;width:'+r.w*100/box.w+'%;height:'+r.h*100/box.h+'%';
        layer.innerHTML=shadeGrid(t);
        host.append(layer);
      }
      if(t.n&&t.plot?.some(r=>r.graph))plotOnSource(host,s.p,t,box);
      for(const r of t.plot||[]){
        if(r.graph)continue;
        if((t.n||0)<r.step)continue;
        const fill=document.createElement('div');
        fill.dataset.answerFor=t.idx;
        fill.className=r.graph?'drawn plot-graph':'drawn';
        fill.style.cssText='left:'+(r.x-box.x)*100/box.w+'%;top:'+(r.y-box.y)*100/box.h+'%;width:'+r.w*100/box.w+'%;height:'+r.h*100/box.h+'%';
        fill.innerHTML=r.graph?fmt(t.work[r.step-1]):'<span class="in-answer">'+fmt(r.answer)+'</span>';
        host.append(fill);
      }
      const result=t.work.at(-1);
      const rect=t.space;
      if(t.printed){
        mount(t,t,null); // Already worked in print.
        continue;
      }
      if(rect&&!t.fills?.length&&!t.plot?.length&&!t.gridTest){
        mount(t,t,null);
        if(t.n)writeCalculation(host,box,t,rect);
        continue;
      }
      if(t.box&&t.table&&!t.fills?.length&&t.n){
        // The bottom five prompts include the shared heading and three lines
        // of conditions. Start their working below all of the printed text.
        const cap=s.p.id==='2.6.32'?(t.idx>=15?.49:.23):.31;
        const r=t.box;
        writeInCell(host,box,{...r,y:r.y+cap*r.h,h:(1-cap)*r.h},t.work,t.n);
        host.lastElementChild.dataset.answerFor=t.idx;
      }
      if(t.fills?.length){
        t.fills.forEach(r=>mount(t,r,(t.n||0)>=r.step?r.answer:null,true));
      }else{
        const tight=s.p.layout.cells?.length&&!rect;
        mount(t,t,!t.ink&&!t.gridTest&&!t.plot?.length&&!t.strip&&!t.table&&done(t)&&!result.includes('<svg')&&result.length<95&&!tight?result:null);
      }
    }
  }
  // Keep the worksheet at its printed scale. Reuse only the lines which
  // have actually appeared on it. In particular, do not read the final
  // answer from a target whose table is only partly filled in.
  function answerReader(s,list){
    const scratch=main.querySelector('.scratch'),pad=scratch.querySelector('.scratchpad');
    const heading=scratch.querySelector('h2');
    const tools=document.createElement('div');
    tools.className='read-tools';
    tools.innerHTML='<button type="button" class="read-toggle" aria-controls="read-answers">Answers</button>'+
      '<span hidden><button type="button" aria-label="Previous answers">‹</button> <output></output> <button type="button" aria-label="Next answers">›</button></span>';
    heading.before(tools);
    tools.prepend(heading);
    const toggle=tools.querySelector('button'),nav=tools.lastElementChild;
    const reader=document.createElement('div');
    reader.id='read-answers';
    reader.hidden=true;
    scratch.append(reader);
    const steps=document.createElement('button');
    steps.type='button';
    steps.textContent='Include steps';
    steps.hidden=true;
    nav.before(steps);
    let page=0,pages=[],expanded=false;
    steps.onclick=()=>{expanded=!expanded;page=0;scratch.layoutAnswers()};
    function showPage(n){
      page=Math.max(0,Math.min(n,pages.length-1));
      pages.forEach((group,i)=>group.forEach(el=>el.hidden=page!==i));
      nav.hidden=pages.length<2;
      nav.firstElementChild.disabled=!page;
      nav.lastElementChild.disabled=page===pages.length-1;
      nav.querySelector('output').textContent=(page+1)+' / '+pages.length;
    }
    nav.firstElementChild.onclick=()=>showPage(page-1);
    nav.lastElementChild.onclick=()=>showPage(page+1);
    toggle.onclick=()=>{s.reading=reader.hidden;scratch.layoutAnswers()};
    for(const el of [tools,reader]){
      el.addEventListener('click',e=>{if(e.target.closest('button'))e.stopPropagation()});
      el.addEventListener('keydown',e=>{if(e.key===' '||e.key==='Enter')e.stopPropagation()});
    }
    scratch.layoutAnswers=()=>{
      const lines=[...main.querySelectorAll('.original .box-working .step:not([aria-hidden]),.original .in-answer')]
        .filter(el=>el.getClientRects().length&&!el.closest('.repeat-small'));
      toggle.disabled=!lines.length;
      // Construction sheets can already show a large caption beneath
      // every diagram. Keep the protractor and explanation together then.
      if(s.reading==='auto')s.reading=lines.some(el=>{
        const id=el.parentElement.dataset.answerFor;
        const caption=main.querySelector('.pick[data-q="'+id+'"] .diagram-caption .in-answer');
        return el.getBoundingClientRect().height<14&&!(caption?.getBoundingClientRect().height>=16);
      });
      const open=s.reading&&lines.length;
      reader.hidden=!open;
      pad.inert=!!open;
      pad.style.visibility=open?'hidden':'';
      heading.hidden=!!open;
      toggle.textContent=open?'Working':'Answers';
      toggle.setAttribute('aria-expanded',String(!!open));
      nav.hidden=true;
      steps.hidden=true;
      if(!open)return;
      const groups=new Map();
      for(const el of lines){
        const host=el.closest('[data-answer-for],[data-q]');
        const id=Number(host.dataset.answerFor??host.dataset.q);
        if(!groups.has(id))groups.set(id,[]);
        // The original and a separate construction caption can both
        // carry the very same measurement. List it once.
        const group=groups.get(id);
        if(!el.closest('.diagram-caption')||!group.some(other=>other.textContent===el.textContent))group.push(el);
      }
      reader.replaceChildren();
      for(const t of list){
        const group=groups.get(t.idx)||[];
        // Start with the results for a quick class check. The teacher
        // can also read all preceding calculations or revisit one part.
        const multi=group.length>1&&group.some(el=>el.matches('.step.answer'));
        if(multi){
          steps.hidden=false;
          steps.textContent=expanded?'Results':'Include steps';
        }
        for(const el of group){
          if(multi&&!expanded&&el.matches('.step:not(.answer)'))continue;
          const item=document.createElement('button');
          item.type='button';
          item.className='read-entry '+t.colour;
          item.dataset.part=t.idx;
          item.title='Show working for '+t.label;
          const value=document.createElement('span');
          value.innerHTML=el.innerHTML;
          if(el.closest('.margin-answer'))value.querySelector(':scope>b')?.remove();
          if(el.matches('.step:not(.answer)'))value.className='calculation';
          item.innerHTML='<b>'+escape(t.label)+'</b>';
          item.append(value);
          item.onclick=()=>{s.reading=false;s.active=t.idx;render();main.focus()};
          reader.append(item);
        }
      }
      // Measure typeset rows, grouping them without splitting a fraction
      // across screens. No scrolling or rescaling the source sheet.
      const items=[...reader.children];
      for(const item of items){
        const value=item.lastElementChild;
        if(value.scrollWidth>value.clientWidth+1||item.offsetHeight>reader.clientHeight){
          const ratio=Math.min((value.clientWidth-1)/value.scrollWidth,(reader.clientHeight-8)/value.scrollHeight);
          value.style.fontSize=Math.max(16,Math.floor(parseFloat(getComputedStyle(value).fontSize)*ratio))+'px';
          // A long algebraic expression can take the whole row. Break
          // after an operator instead of squeezing its indices further.
          if(value.scrollWidth>value.clientWidth+1){
            item.classList.add('long-equality');
            for(const node of value.querySelectorAll('.katex-html>.base>:is(.mrel,.mpunct,.mbin)')){
              node.after(document.createElement('wbr'));
            }
          }
        }
      }
      pages=[];
      let first=0;
      for(const item of items){
        if(!pages.length||item.offsetTop+item.offsetHeight-first>reader.clientHeight){
          pages.push([]);
          first=item.offsetTop;
        }
        pages.at(-1).push(item);
      }
      showPage(page);
    };
  }

  function renderOriginal(s){
    const p=s.p,l=p.layout;
    const header=p.id==='3.12.10'&&s.i===1?{...l.header,h:30.6}:l.header;
    const top=!s.full&&header&&header.h>0.5?clipSheet(p,header,'shared'):'';
    const box=s.full?l.content:s.b;
    const cuts=clipSheet(p,box,'data-crop');
    const margins=p.layout.targets.some(t=>t.margin);
    const notes=margins?'<div class="row-notes"></div>':'';
    const list=visibleTargets(s);
    const current=list.find(t=>t.idx===s.active);
    const detail=current?fixedSteps(['',...current.work.map((w,i)=>current.plot?.some(r=>r.graph&&r.step===i+1)?plotConclusion(s.p,current):w)],current.n):'';
    const label=current?' · '+escape(current.label)+' &nbsp; '+(current.n||0)+' / '+current.work.length:'';
    const table=list.some(t=>t.fills?.length);
    main.classList.toggle('wide-table',table);
    const cells=list.map(t=>{
      // Keep the source visible. Use a fixed answer space for constructions
      // and diagrams which cannot be superimposed on a source grid.
      const protractor=p.id==='3.12.07'&&t.idx<6;
      const diagram=(protractor||!t.ink&&!t.gridTest&&!t.plot?.length) && t.work.findIndex(v=>v.includes('<svg'));
      const illustrated=diagram!==false && diagram>=0&&!(t.margin&&t.work.at(-1).includes('<svg'));
      const ready=illustrated && t.n>diagram;
      const value=t.work.at(-1);
      const beside=t.space||t.ink||t.plot?.length||t.margin;
      const caption=(illustrated&&t.strip||!beside&&(t.strip||value.length>=95))&&!value.includes('<svg');
      const art=ready?t.work[diagram]:'';
      const drawing=ready?'<span class="drawing-result">'+fmt(art.slice(art.indexOf('<svg'),art.lastIndexOf('</svg>')+6))+'</span>':'';
      const unplaced=!t.printed&&s.p.layout.cells?.length&&!beside&&!t.fills?.length&&!t.gridTest&&!t.plot?.length&&!illustrated;
      const answer=done(t)&&(caption||unplaced)?'<span class="in-answer">'+fmt(value)+'</span>':'';
      // Reserve both spaces before the first click, including on a completed bearing.
      const show=drawing+(illustrated&&caption?'<span class="diagram-caption">'+answer+'</span>':answer);
      const style=illustrated?(caption?' visual captioned':' visual'):!beside&&value.length>=85?' long':'';
      return '<button type="button" data-q="'+t.idx+'" class="pick '+t.colour+style+(done(t)?' finished':'')+'" aria-pressed="'+(current===t)+'">'+escape(t.label)+show+'</button>'
    }).join('');
    const rail='<div class="answers'+(list.some(t=>!t.margin&&!t.space&&!t.ink&&(t.strip||t.work.at(-1).length>=95&&!t.work.at(-1).includes('<svg')))?' strips':'')+'">'+cells+'</div>';
    const previous=main.querySelector('.answers')?.scrollTop||0;
    main.innerHTML='<section class="original'+(s.full&&p.layout.width/p.layout.height<.5?' narrow-full':'')+'"><div class="cropArea">'+top+cuts+notes+'</div>'+(table?'':rail)+'</section><section class="scratch"><h2>Working'+label+'</h2><div class="scratchpad fit'+(current?' used':'')+'">'+detail+'</div></section>';
    const answers=main.querySelector('.answers');
    if(answers){
      // Keep the two rows of number-line thumbnails and the shared
      // bearings pairs visible together, including in Full view.
      if(['2.3.28','2.3.29'].includes(p.id))answers.classList.add('intervals');
      if(p.id==='3.12.12')answers.classList.add('bearings');
      answers.scrollTop=previous;
      const active=answers.querySelector('[aria-pressed=true]');
      if(active){
        const r=active.getBoundingClientRect(), frame=answers.getBoundingClientRect();
        if(r.top<frame.top)answers.scrollTop+=r.top-frame.top;
        else if(r.bottom>frame.bottom)answers.scrollTop+=r.bottom-frame.bottom;
      }
    }
    drawTargets(s,box,list);
    answerReader(s,list);
    $('#all').hidden=!list.length;
    fitSource();
  }
  function fitSource(){
    const area=main.querySelector('.cropArea');if(!area)return;
    const figures=[...area.querySelectorAll('.crop')],aspects=figures.map(f=>Number(f.style.getPropertyValue('--aspect')));
    const notes=area.querySelector('.row-notes');
    const left=notes?.querySelector('.left'),right=notes?.querySelector('.right');
    const share=left&&right ? .24 : left||right ? .34 : 0;
    const reserved=share*area.clientWidth;
    const cap=area.clientWidth-8-(left?reserved:0)-(right?reserved:0);
    let width=Math.min(cap,(area.clientHeight-12)/aspects.reduce((k,a)=>k+1/a,0));
    figures.forEach((el,i)=>{el.style.width=width+'px';el.style.height=width/aspects[i]+'px'});
    if(notes){
      const shift=(left&&!right?1:right&&!left?-1:0)*reserved/2;
      for(const crop of figures)crop.style.left=shift+'px';
      const r=figures.at(-1).getBoundingClientRect();
      const viewport=area.getBoundingClientRect();
      notes.style.top=r.top-viewport.top+'px';
      notes.style.height=r.height+'px';
      notes.style.setProperty('--before',r.left-viewport.left-4+'px');
      notes.style.setProperty('--after',viewport.right-r.right-4+'px');
      for(const side of ['left','right']){
        const cells=[...notes.querySelectorAll('.'+side)].sort((a,b)=>a.dataset.at-b.dataset.at);
        if(!cells.length)continue;
        const minimum=Math.min(23,r.height/cells.length);
        let previous=0;
        cells.forEach((cell,i)=>{
          const h=Math.max(minimum,Math.min(r.height*cell.dataset.size,r.height-previous-minimum*(cells.length-i-1)));
          const y=Math.max(previous,Math.min(r.height*cell.dataset.at-h/2,r.height-h-minimum*(cells.length-i-1)));
          cell.style.top=y+'px';cell.style.height=h+'px';
          previous=y+h;
        });
      }
    }
    for(const el of main.querySelectorAll('.box-working>div')){
      const p=el.parentElement;
      const width=Math.max(0,p.clientWidth-3),height=Math.max(0,p.clientHeight-3);
      const fit=()=>Math.min(1,height/el.scrollHeight,width/el.scrollWidth);
      el.classList.remove('dense','wrap');
      el.style.width='';
      let factor=fit();
      const em=parseFloat(getComputedStyle(el).fontSize);
      if(factor*em<14){
        // Measure every step including the concealed ones, so a later
        // equality cannot move a line already copied by the class.
        el.classList.add('dense');
        factor=fit();
        if(factor*em<13&&height>el.scrollHeight*factor*1.3){
          const linear=factor;
          el.classList.add('wrap');
          el.style.width=Math.floor(width*em/13)+'px';
          factor=fit();
          if(factor<=linear||el.scrollWidth>el.clientWidth+1){
            el.style.width='';
            el.classList.remove('wrap');
            factor=linear;
          }
        }
      }
      el.style.transform='scale('+factor+')';
      const copy=notes?.querySelector('.repeat-small[data-q="'+p.dataset.answerFor+'"]');
      if(copy)copy.hidden=factor*el.scrollHeight/el.children.length>=14;
    }
    for(const el of main.querySelectorAll('.in-answer')){
      const parent=el.parentElement;
      if(parent.hidden)continue;
      el.hidden=false;
      if(parent.matches('.margin-answer'))el.style.width='';
      if(parent.matches('.diagram-caption,.margin-answer')){
        let factor=Math.min(1,(parent.clientWidth-2)/el.scrollWidth,(parent.clientHeight-2)/el.scrollHeight);
        if(parent.matches('.margin-answer')){
          el.style.width='max-content';
          const oneLine=Math.min(1,(parent.clientWidth-2)/el.scrollWidth,(parent.clientHeight-2)/el.scrollHeight);
          if(oneLine>=factor)factor=oneLine;
          else el.style.width='';
        }
        el.style.transform='translate(-50%,-50%) scale('+Math.max(.01,factor)+')';
        continue;
      }
      const scale=Math.min(1,(parent.clientWidth-(parent.matches('.pick')?34:4))/el.scrollWidth,parent.clientHeight*(parent.matches('.field,.drawn,.pick')?.94:.47)/el.scrollHeight);
      if(parent.matches('.pick') && scale<.65){
        el.classList.add('wrap-result');
        const w=parent.clientWidth-28,h=parent.clientHeight-2;
        const ratio=Math.min(1,w/el.scrollWidth,h/el.scrollHeight);
        el.style.transform='translateX(-50%) scale('+ratio+')';
        continue;
      }
      el.style.transform='translateX(-50%) scale('+Math.max(.01,scale)+')';
    }
    main.querySelector('.scratch')?.layoutAnswers?.();
  }
  function printWorked(p){
    const list=p.layout.targets;
    const rows=list.map(t=>'<div class="derivation '+t.colour+'"><b>'+escape(t.label)+'</b> '+t.work.map((u,i)=>'<span class="'+(i===t.work.length-1?'outcome':'')+'">'+fmt(u)+'</span>').join(' <span class="sep">›</span> ')+'</div>');
    return '<div class="typeset-key"><div>'+rows.join('')+'</div></div>';
  }
  function fitKeys(){
    document.querySelectorAll('.typeset-key').forEach(panel=>{
      const el=panel.firstElementChild;
      let best={size:0}, height=panel.clientHeight-4;
      for (let columns of (el.childElementCount<5?[1,2]:[2,1,3])){
        el.style.columnCount=columns;el.style.height=height+'px';
        let low=5,hi=19;
        for(let i=0;i<7;i++){
          let mid=(hi+low)/2;
          el.style.fontSize=mid+'px';
          const ok=el.scrollWidth<=el.clientWidth+1&&el.scrollHeight<=el.clientHeight+1&&![...el.children].some(x=>x.scrollWidth>x.clientWidth+2);
          if(ok)low=mid;else hi=mid;
        }
        if(low>best.size)best={size:low,columns};
      }
      el.style.columnCount=best.columns;el.style.fontSize=best.size+'px';
    })
  }
  function navigationBands(s){
    const nav=$('#colours');
    nav.innerHTML='';nav.hidden=true;
    if(!s.original&&!s.set)return;
    const rows=s.original?s.p.layout.bands:s.p.bands;
    const bands=rows.map((r,i)=>[r.colour,i]).filter(([c,i])=>c&&c!=='table'&&c!=='navy'&&
      (!s.original||!slides.some(t=>t.p===s.p&&t.aliases?.includes(i))));
    if(!bands.length)return;
    nav.hidden=false;
    const seen=new Map();
    for(const [colour,i] of bands){
      const count=(seen.get(colour)||0)+1;seen.set(colour,count);
      const button=document.createElement('button');button.className=colour;
      button.textContent=colour[0].toUpperCase()+colour.slice(1)+(count>1?' '+count:'');
      button.setAttribute('aria-pressed',String(!s.full&&(s.original?(s.group?s.group.includes(i):s.i===i):s.only!=null?s.only===i:Number(i>=s.p.cut)===s.half)));
      button.onclick=()=>{
        const j=slides.findIndex(t=>t.p===s.p&&(s.original?(t.group?t.group.includes(i):t.i===i):t.half===Number(i>=s.p.cut)));
        if(j<0)return;
        for(const other of slides)if(other.p===s.p)other.full=false;
        const to=slides[j];if(to.group)to.active=to.p.layout.targets.find(t=>t.band===i)?.idx;
        if(s.set){to.only=to.only===i?null:i;to.active=null;}
        go(j);
      };
      nav.append(button);
    }
  }

  function printOriginal(p,sol){
    if(sol)return printWorked(p);
    if(p.layout.width/p.layout.height < .52) return '<div class="strip-copy"><div class="vector-sheet"><img alt="'+escape(p.title)+'" src="'+sheetURL(p)+'"></div><div class="ruled"></div></div>';
    return '<div class="vector-sheet '+(p.layout.width>p.layout.height?'landscape':'')+'"><img alt="'+escape(p.title)+'" src="'+sheetURL(p)+'"></div>';
  }


  pagesForClass.forEach((p,i)=>{
    const page=i+1;
    if (p.kind==='Working') return;
    if (p.theory) {
      if(p.discover?.length) for(const d of p.discover)slides.push({p,page,label:'Theory',d,n:0});
      else slides.push({p,page,label:'Theory',n:0});
      if(!p.noPair)slides.push({p,page,label:'I do · We do',n:0});
    } else if(p.sheet){prepareOriginal(p,page);
    } else if(p.bands){
      prepareSet(p,page);
    } else {
      p.counts=p.qs.map(()=>0);
      // Keep complete long graph and table tasks at a legible scale,
      // with the same printed page and question numbers.
      const single=p.kind==='Topic revision'&&(topic.key==='11-32'||
        (p.qs.length>1&&p.qs.some(q=>dicePrompt(q)||q[0].indexOf('<svg')>30)));
      const parts=Math.ceil(p.qs.length/(single?1:p.qs.some(q=>q[0].split('<svg').length>2 || (q[0].includes('<svg') && q[0].split('\n').length>4))?1:p.qs.some(q=>q[0].includes('<svg') || q[0].length>150)?2:4));
      for(let j=0;j<parts;j++){
        const ids=p.qs.map((_,i)=>i).slice(Math.floor(j*p.qs.length/parts),Math.floor((j+1)*p.qs.length/parts));
        slides.push({p,page,label:p.kind+(parts>1?' · '+(p.start+ids[0]+1)+'–'+(p.start+ids.at(-1)+1):''),ids});
      }
    }
  });
  if(optional&&!chosen)slides.push({p:topic.pages[5],d:optional,page:6,label:'Enrichment',n:0});
  window.LuisaModelPage=()=>{
    const s=slides[index];
    return {s,index,code:topic.key,targets:s.original?visibleTargets(s):[]};
  };
  const select=$('#slide-select');
  $('#more').textContent=options.length?'More practice':'Practice';$('#more').hidden=false;
  $('#more').onclick=openPracticeSelector;
  slides.forEach(s=>select.add(new Option((chosen?'Extra ':'p. ')+s.page+' · '+s.label+' · '+(s.d?.title||s.p.title))));
  let index=0, start;
  // A taller display may combine adjacent worksheet bands. Resolve a saved
  // band in its new group and keep the numerical fallback for old links.
  function bookmark(s){
    const band=s.original?(s.p.layout.targets.find(t=>t.idx===s.active)?.band??s.i??0):null;
    return s.page+':'+(band==null?'item'+slides.filter(t=>t.page===s.page).indexOf(s):'band'+band);
  }
  function resolveAnchor(anchor,fallback){
    if(!anchor)return fallback;
    const found=slides.findIndex(s=>s.original?
      (s.group||[s.i??0,...(s.aliases||[])]).some(i=>anchor===s.page+':band'+i):bookmark(s)===anchor);
    return found<0?fallback:found;
  }
  function returnUrl(){
    return '?slide='+(Number(jump.get('back'))||0)+'&anchor='+encodeURIComponent(jump.get('anchor')||'');
  }
  if(!chosen)try {
    const saved=Number(localStorage.getItem(key));
    index=resolveAnchor(localStorage.getItem(key+':anchor'),slides[saved]?saved:0);
  } catch {}
  const jump=new URLSearchParams(location.search);
  const initial=slides.findIndex(s=>s.page===Number(jump.get('page')));
  if(initial>=0)index=initial;
  if(jump.has('slide'))index=Math.max(0,Math.min(slides.length-1,Number(jump.get('slide'))||0));
  if(!chosen&&jump.has('anchor'))index=resolveAnchor(jump.get('anchor'),index);
  function fit(root) {
    root.querySelectorAll('.fit').forEach(node=>{
      node.style.fontSize='';
      let px=parseFloat(getComputedStyle(node).fontSize);
      while(px>12 && (node.scrollWidth>node.clientWidth+2 || node.scrollHeight>node.clientHeight+2)){
        px=Math.max(12,px-1);
        node.style.fontSize=px+'px';
      }
    });
  }
  function render() {
    main.querySelector('iframe.lesson-animation')?.saveGraph?.();
    const s=slides[index], p=s.p;
    $('#lesson-title').textContent=s.d?.title||p.title;
    $('#notes').hidden=!s.d||s.n<sizeOf(s.d)||!p.theory?.length||s.d!==p.discover.at(-1)||slides.some(t=>t.p===p&&t.d&&t.n<sizeOf(t.d));
    $('#view').hidden=!(s.set||s.original&&s.b);
    $('#view').textContent=s.full?(s.original?'Band':'Half'):'Full';
    $('#all').hidden=false;

    main.classList.remove('wide-table','compact-source');
    navigationBands(s);
    $('#clear').textContent=s.original&&!visibleTargets(s).length?'Clear ink':'Reset exercise';
    main.classList.toggle('has-source',!!s.original);
    $('.counter').textContent=s.d&&sizeOf(s.d)?s.n+' / '+sizeOf(s.d):'';
    main.dataset.inkId=index+'-'+(s.full||false)+'-'+(s.only??'');
    main.classList.toggle('has-set',!!s.set);
    $('#context').textContent=[classCode(year),innerWidth<=900?(s.d?.title||p.title):topic.title,s.label].filter(Boolean).join(' · ');
    $('#compact-slide').textContent=(chosen?'Extra ':'p. ')+s.page;
    select.selectedIndex=index;
    $('#previous').disabled=adjacent(-1)<0;
    $('#next').disabled=adjacent(1)>=slides.length;
    $('#pupil').href='../../courses/pupils/'+topic.key+'.pdf#page='+s.page;
    // Reader pages have no Solutions link. The original practice sheet is
    // available to everyone and uses this same toolbar position.
    if(chosen && $('template#worked')){
      const printSheet=document.createElement('a');
      printSheet.id='worked';
      $('#worked').replaceWith(printSheet);
    }
    if(!chosen && $('a#worked')) $('#worked').href='worked.pdf#page='+s.page;
    if(chosen){
      $('#worked').textContent='Print sheet';
      $('#worked').href='#print-sheet';
      $('#worked').onclick=e=>{
        e.preventDefault();
        window.LUISA_NAVIGATION.openHandout(chosen.id,s.page,chosen.title);
      };
      $('#pupil').textContent='Back to lesson';
      $('#pupil').href=returnUrl();
    }
    main.classList.toggle('animated',!!s.d?.interactive);
    if(s.d?.interactive)interactive(s);
    else if(s.d?.mode==='cursor')functionLab(s);
    else if(s.d?.mode==='pen')penLab(s);
    else if(s.d)main.innerHTML=discovery(s.d,s.n);
    else if(s.original)renderOriginal(s);
    else if(s.set)renderSet(s);
    else if(s.ids){
      const i=s.active, q=p.qs[i];
      main.innerHTML='<section class="sheet" style="--rows:'+s.ids.length+'">'+s.ids.map(j=>box(p,j,p.counts[j],i===j)).join('')+
        '</section><section class="work"><h2>Working'+(q?' · '+(p.start+i+1):'')+'</h2><div class="body fit">'+(q?fixedSteps(q,p.counts[i]):'')+'</div></section>';
      main.querySelectorAll('.question').forEach(n=>{
        const src=n.querySelector('svg.source'),record=n.querySelector('svg.record');
        if(src&&record){
          main.classList.add('compact-source');
        }
        n.classList.add('fit');
        if(n.querySelectorAll('svg').length>1)n.classList.add('multiple');
      });
    } else if(s.label==='Theory'){
      main.innerHTML='<section class="theory"><h2>Theory</h2><div class="body fit">'+p.theory.map((x,i)=>i<=s.n?noteLine(x,i<s.n,false):'').join('')+'</div></section>';
    } else {
      const panel=(title,q,n)=>'<section><h2>'+title+'</h2><div class="body fit"><div class="task">'+problem(q,n)+'</div>'+(q.length>5&&q[0].includes('[[1]]')&&q[0].includes('<svg')?'<div class="short-stages">'+fixedSteps(q,n)+'</div>':fixedSteps(q,n))+'</div></section>';
      main.innerHTML=panel('I do',p.i,Math.min(s.n,p.i.length-1))+(s.n>=p.i.length?panel('We do',p.we,s.n-p.i.length):'<section></section>');
    }
    fitStable();if(s.set)resizeSet();window.dispatchEvent(new Event('luisa-changed'));
    if(!chosen)try {localStorage.setItem(key,String(index));localStorage.setItem(key+':anchor',bookmark(s));} catch {}
  }
  function go(i) {
    if(slides[i]) {index=i;render();}
  }
  function reveal(i,all=false) {
    const s=slides[index],p=s.p;
    if(s.d?.interactive){
      const lab=main.querySelector('iframe')?.contentWindow.lesson;
      if(lab) all?lab.all():lab.next();
      return;
    }
    if(s.original){
      // A whole-sheet check can open large answers. Keep an existing
      // derivation in view if the class has already started a part.
      if(!all&&i==null&&s.reading&&visibleTargets(s).every(done))return;
      s.reading=all&&(s.active==null||s.reading)?'auto':false;
      stepOriginal(s,i,all);render();return;
    }
    if(s.d)s.n=all?sizeOf(s.d):Math.min(sizeOf(s.d),s.n+1);
    else if(s.set)stepSet(s,i,all);
    else if(s.ids) {
      const unfinished=j=>p.counts[j]<p.qs[j].length-1;
      if(all){
        for (const j of s.ids) p.counts[j]=p.qs[j].length-1;
        s.active=s.ids.at(-1);
      } else {
        const j=i??s.ids.find(unfinished);
        if(j==null)return;
        s.active=j;
        if(unfinished(j))p.counts[j]++;
      }
    } else {
      const limit=s.label==='Theory'?p.theory.length:
        s.n<p.i.length-1?p.i.length-1:s.n===p.i.length-1?p.i.length:p.i.length+p.we.length-1;
      s.n=all?limit:Math.min(limit,s.n+1);
    }
    render();
  }
  function reset() {
    if(slides[index].d?.interactive){main.querySelector('iframe')?.contentWindow.lesson?.reset();return}
    const s=slides[index];
    if(s.original){
      for(const t of s.p.layout.targets||[])t.n=0;
      for(const slide of slides)if(slide.p===s.p){slide.active=null;slide.reading=false;}
    } else if(s.set){
      for(const q of s.p.items)q.n=0;
      for(const slide of slides)if(slide.p===s.p)slide.active=null;
    } else if(s.ids) {
      for(const t of slides) if(t.ids && t.p.cycle===s.p.cycle){
        t.p.counts.fill(0);
        delete t.active;
      }
    } else {s.n=0;delete s.lab;}
    render();
  }
  $('#reset').remove();
  $('#view').onclick=()=>{
    const s=slides[index];
    s.full=!s.full;
    if(!s.full&&s.active!=null){
      const target=s.original?s.p.layout.targets.find(t=>t.idx===s.active):s.p.items[s.active];
      const j=slides.findIndex(t=>t.p===s.p&&(s.original?
        (t.group||[t.i]).includes(target.band):t.half===Number(target.band>=s.p.cut)));
      if(j>=0){
        const to=slides[j];
        to.full=false;
        if(to.only!==target.band)to.only=null;
        to.active=s.active;
        if(j!==index)s.active=null;
        index=j;
      }
    }
    render();main.focus();
  };
  const dialog=$('.note-dialog');
  $('#notes').onclick=()=>{
    const {p}=slides[index];
    dialog.innerHTML='<form method="dialog"><button>Close</button></form><h2>'+escape(p.title)+'</h2>'+p.theory.map(x=>noteLine(x,true,false)).join('');
    dialog.showModal();
  };
  $('#clear').onclick=reset;
  $('#all').onclick=()=>reveal(null,true);
  $('#previous').onclick=()=>nav(-1);
  $('#next').onclick=()=>nav(1);
  $('#next-step').onclick=()=>reveal();
  $('#fullscreen').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen?.();
  select.onchange=()=>{go(select.selectedIndex);select.blur();};
  let lastSwipe=-Infinity;
  const wheelPage=window.LUISA_NAVIGATION.pageSwipe(nav);
  document.addEventListener('wheel',wheelPage,{capture:true,passive:false});
  main.onclick=e=>{
    if(e.target.closest('.lab button,.lab select,.lab label,.lab input,.lab-graph')||performance.now()-lastSwipe<420)return;
    const cell=e.target.closest('[data-q]');
    reveal(cell?Number(cell.dataset.q):undefined);
  };
  main.addEventListener('touchstart',e=>{start=!e.target.closest('.lab input,.lab-graph,.lab select')&&e.touches.length===1?e.touches[0]:null;},{passive:true});
  main.addEventListener('touchend',e=>{
    if(!start)return;
    const x=e.changedTouches[0].clientX-start.clientX,y=e.changedTouches[0].clientY-start.clientY;
    start=null;
    if(Math.abs(x)>54 && Math.abs(x)>1.45*Math.abs(y)){
      lastSwipe=performance.now();nav(x<0?1:-1);
    }
  },{passive:true});
  document.addEventListener('keydown',e=>{
    if(dialog.open||e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey ||
      e.target.closest('.lab button,input,select,textarea,#luisa-picker,[contenteditable]') || $('#luisa-picker:not([hidden])'))return;
    if(e.key===' ' || e.key==='ArrowRight' || e.key==='ArrowLeft') {
      e.preventDefault();
      // On touch laptops the last tapped button may otherwise click again on Space-up.
      if(e.key===' ' && e.target.closest('button,a,[data-q]')) e.target.blur();
      if(!e.repeat) e.key===' '?reveal():nav(e.key==='ArrowRight'?1:-1);
    } else if (e.key==='Enter' && e.target.closest('[data-q]'))reveal(Number(e.target.closest('[data-q]').dataset.q));
  });
  window.addEventListener('resize',()=>{fitStable();resizeSet()});
  window.addEventListener('pageshow',e=>{if(e.persisted)location.reload();});
  render();
  window.LUISA_NAVIGATION.focusLesson(main);
  document.fonts.ready.then(()=>{fitStable();resizeSet()});
  window.printBook=async worked=>{
    if(worked && document.querySelector('meta[name="igcse-access"][content="reader"]'))return;
    document.body.className='printing'+(['11-32','11-9'].includes(topic.key) || (worked && ['11-28','11-38'].includes(topic.key))?' construction':'');
    document.body.innerHTML=topic.pages.map((p,i)=>{
      // A completed printed table is one continuous calculation. Keep the
      // interactive cells separate while letting short calculations share a line on paper.
      const modelSteps=q=>q.length>5 && q[0].includes('[[1]]') && q[0].includes('<svg') ?
        '<div class="table-working">'+steps(q,q.length-1)+'</div>':steps(q,q.length-1);
      const model=(q,label,on)=>'<div class="model"><h3>'+label+'</h3><div class="fit">'+problem(q,on?q.length-1:0)+(on?modelSteps(q):'')+'</div></div>';
      let body='';
      if(p.kind==='Working'&&optional)body=proofNotes(optional,worked);else if(p.kind==='Working')body='<div class="ruled"></div>';
      else if(p.sheet)body=printOriginal(p,worked);
      else if(p.bands)body='<div class="printset">'+printSet(p,worked)+'</div>';
      else if(p.discover?.length)body='<div class="study-wrap"><div class="discoverprint">'+p.discover.map(d=>printDiscovery(d,worked)).join('')+'</div></div>'+(p.noPair?'':'<div class="models">'+model(p.i,'I do',worked)+(worked?model(p.we,'We do',true):'')+'</div>');
      else if(p.theory)body='<div class="notepad fit">'+p.theory.map(t=>noteLine(t,worked,true)).join('')+'</div><div class="models">'+model(p.i,'I do',worked)+(worked?model(p.we,'We do',true):'')+'</div>';
      else body='<div class="grid" style="--rows:'+Math.ceil(p.qs.length/2)+'">'+p.qs.map((q,j)=>box(p,j,worked?q.length-1:0,false,true)).join('')+'</div>';
      const nameline=(i===0||p.kind==='Topic revision'&&!p.start)?'<div class="name">Name <span></span> Class <span></span></div>':'';
      const layout = topic.key==='11-9' && p.kind==='Topic revision' && !p.start ? 'bearings' : '';
      return '<article class="'+layout+'"><div class="folio"><b>'+escape(topic.year)+' &nbsp; / &nbsp; '+escape(topic.title)+'</b><span>'+(worked?'Solutions &nbsp; · &nbsp; ':'')+'p. '+(i+1)+'</span></div>'+
        nameline+'<div class="headline"><h2>'+escape(p.kind)+'</h2><h1>'+escape(p.title)+'</h1></div>'+body+'</article>';
    }).join('');
    document.querySelectorAll('.question').forEach(n=>n.classList.add('fit'));
    if(!worked && classCode(year)&& !new URLSearchParams(location.search).has('generic')){
      document.querySelectorAll('.name span:last-child').forEach(n=>{n.textContent=classCode(year);});
    }
    await Promise.all([...document.images].map(i=>i.decode()));
    await document.fonts.ready;
    fit(document.body);fitPrint();
    document.querySelectorAll('.investigation').forEach(el=>{
      let size=parseFloat(getComputedStyle(el).fontSize);
      while(size>11&&(el.scrollHeight>el.clientHeight+1||el.scrollWidth>el.clientWidth+1)){size-=.25;el.style.fontSize=size+'px'}
    });
  };
  if(window.IGCSE_ACCESS.teacher&&classCode(year)&&!chosen&& !new URLSearchParams(location.search).has('generic')) {
    const link = document.createElement('a');
    link.href='?print=1';
    link.target='_blank';
    link.rel='noopener';
    link.textContent='Print '+classCode(year);
    $('.bar').append(link);
    if(new URLSearchParams(location.search).get('print')==='1'){
      window.printBook(false).then(()=>window.print());
    }
  }
})();
