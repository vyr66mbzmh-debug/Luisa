'use strict';
const $=s=>document.querySelector(s), math=t=>katex.renderToString(t,{throwOnError:true,strict:'error'});
const colours=['red','amber','green','purple'];
const number=s=>String(s).replace(/^(-?)(\d+)\/(\d+)$/,'$1\\frac{$2}{$3}');
function frac(s){let [a,b]=String(s).split('/');return Number(a)/Number(b||1)}
function equation(m,c){
 let x=m==1?'x':m==-1?'-x':number(m)+'x';
 return 'y='+x+(c==0?'':(frac(c)>0?'+':'')+number(c));
}
function graph(m,c,points,stage=0,lo=-4,given=false,blank=false,mark=false){
 const hi=lo+8, X=x=>44+(x-lo)*48,Y=y=>422-(y-lo)*48;
 const [x,t,y,u]=points, b=frac(c), a=frac(m);
 let str='<svg class="graph" role="img" aria-label="Cartesian grid'+(blank?'':' with a straight line')+'" viewBox="0 0 478 464" xmlns="http://www.w3.org/2000/svg"><g font-family="KaTeX_Main, Georgia, serif" fill="#163650" font-size="17">';
 const line=(x,y,t,u,color,w=1,dash='')=>'<line x1="'+X(x)+'" y1="'+Y(y)+'" x2="'+X(t)+'" y2="'+Y(u)+'" stroke="'+color+'" stroke-width="'+w+'" stroke-dasharray="'+dash+'"/>';
 const txt=(x,y,v,color='#193952',size=17)=>'<text text-anchor="middle" x="'+x+'" y="'+y+'" font-size="'+size+'" fill="'+color+'" stroke="#fff" stroke-width="4" paint-order="stroke" stroke-linejoin="round">'+v+'</text>';
 const dot=(x,y,col,r)=>'<circle cx="'+X(x)+'" cy="'+Y(y)+'" r="'+r+'" fill="'+col+'" stroke="white" stroke-width="1.7"/>';
 const fmt=v=>String(v).replace('-','−');
 for(let i=lo;i<=hi;i++) str+=line(i,lo,i,hi,'#c7d5df',1)+line(lo,i,hi,i,'#c7d5df',1);
 str+=line(lo,0,hi+.38,0,'#5d7688',1.8)+line(0,lo,0,hi+.38,'#5d7688',1.8);
 str+='<path d="M441 '+(Y(0)-4)+'l8 4 -8 4 M'+(X(0)-4)+' 25l4 -8 4 8" stroke="#5d7688" stroke-width="1.7" fill="none"/>';
 if(!blank){
  let l=Math.max(lo,Math.min((lo-b)/a,(hi-b)/a)),r=Math.min(hi,Math.max((lo-b)/a,(hi-b)/a));
  if(stage>=1) str+='<polygon points="'+X(x)+','+Y(y)+' '+X(t)+','+Y(y)+' '+X(t)+','+Y(u)+'" fill="#d5aa52" fill-opacity=".17"/>';
  str+=line(l,a*l+b,r,a*r+b,'#123c61',3.3);
  if(given||stage>=1){
   const col=stage>=1?'#ac7424':'#506b83';
   str+=line(x,y,t,y,col,2.4,'6 4')+line(t,y,t,u,col,2.4,'6 4')+dot(x,y,col,5.6)+dot(t,u,col,5.6);
  }
 }
 for(let i=lo;i<=hi;i++)if(i!==0){
  str+=txt(X(i),Y(0)+21,fmt(i))+txt(X(0)+(!blank&&lo!==0&&Math.abs((i-b)/a+.35)<.27?17:-17),Y(i)+5,fmt(i));
 }
 str+=txt(X(0)-16,Y(0)+20,'0')+txt(462,Y(0)+5,'𝑥','#173951',21)+txt(X(0)+17,21,'𝑦','#173951',21);
 if(stage>=1&&!blank){
  const sign=u>y?1:-1;
  let ty=Y(y)+sign*21+6;
  if(y==0&&sign>0)ty=Y(y)-12;
  str+=txt((X(x)+X(t))/2+(x+t===0?24:0),ty,'+'+(t-x),'#90601d',19)+txt(X(t)+21,(Y(y)+Y(u))/2+5-(u==-y?10:0),(sign>0?'+':'')+fmt(u-y),'#90601d',19);
 }
 if((stage>=2||mark)&&!blank) str+=dot(0,b,'#bd8025',7);
 return str+'</g></svg>';
}

const inline=s=>s.replace(/\$([^$]+)\$/g,(_,t)=>math(t));
const display=s=>s.startsWith('@')?inline(s.slice(1)):math(s);
const periods=['The gradient of a line','The y-intercept of a line','Finding the equation of a line','From graph to equation'];
const topics=['Gradient','Intercept','Writing equations','Reading graphs'];
const notes=[
 [
  [3,-1,[0,2,-1,5],-2,'3x-1'],
  [1,2,[-2,1,0,3],-3,'x+2'],
  ['3/2',4,[-2,0,1,4],-2,'\\dfrac{3}{2}x+4'],
  [-2,5,[1,3,3,-1],-2,'5-2x']
 ],
 [[2,3,[-1,1,1,5],-2,'2x+3'],[3,-2,[0,2,-2,4],-2,'3x-2'],[2,0,[0,2,0,4],-3,'2x']],
 [[4,5],[4,-5],[1,3],[6,0],[-2,3]],
 [[2,-3,[0,2,-3,1],-4],[-3,2,[0,1,2,-1],-4]]
];
const methods=['Draw a triangle to find the gradient.','Identify the $y$-intercept.','Put them together.'];
const tasks={
 8:['Finding gradients'],
 9:['Fractional gradients'],
 10:['Drawing segments'],
 11:['Equations from graphs'],
 12:['Harder equations from graphs'],
 13:['Special lines'],
 14:['Name the film'],
 16:['Gradient and intercept'],
 17:['Match the gradients'],
 18:['Equal gradients'],
 19:['Missing values'],
 20:['Rearranging lines'],
 21:['Completing equations'],
 22:['Odd one out'],
 23:['Graph challenge'],
 24:['Complete the line'],
 25:['Changing form'],
 34:['Line investigations'],
 35:['Harder line investigations'],
 44:['Quick checks'],
 45:['Give an example'],
 47:['Revision']
};
for(const q of QUESTIONS)if(q.title)tasks[q.set][0]=q.title;
const pools=[[8,9,10,17,18],[16,19,44],[20,21,22,25,45],[11,12,13,14,23,24,34,35,47]];
const catalogue=pools.flat();
const booklet=bookletLayout();
const inkVersion=new Map();
// Short teaching additions. Preserve the original notes, examples and task wording.
const ratio='\\dfrac{\\text{rise}}{\\text{run}}=\\dfrac{\\Delta y}{\\Delta x}';
const change='$\\Delta$ means “change in”. Rise measures the vertical change in $y$. Run measures the horizontal change in $x$.';
const methodsByBlock=[
 [
  ['Using two points',
   ['Read the scales','Read $(x,y)$ across, then up or down. Check the scale on each axis.',
    'From $(-1,4)$ to $(3,2)$, subtract in the same order.',
    '$\\text{run}=\\Delta x=3-(-1)=4$',
    '$\\text{rise}=\\Delta y=2-4=-2$',
    '$m=\\dfrac{-2}{4}=-\\dfrac12$'],
   ['Draw a segment','Start at $(2,5)$ with gradient $-\\frac12$. Choose a run of $4$.',
    '$\\text{rise}=m\\times\\text{run}=-\\dfrac12\\times4=-2$',
    'Move right $4$ and down $2$ to $(6,3)$. Join the points.',
    'Equal ratios give equal gradients. We write $m_A=m_B$ for lines A and B.',
    'A horizontal line has zero rise, so $m=0$.']]
 ],
 [
  ['Reading and writing a line',
   ['Gradient and intercept','For a non-vertical line, $y=mx+c$. The signed coefficient $m$ gives the gradient.',
    'When $x=0$, $y=c$. The line crosses the $y$-axis at $(0,c)$.',
    '$y=-x$ means $y=(-1)x+0$. Here $m=-1$ and the line passes through the origin.',
    'For $m=1$ and $c=-3$, write $y=1x-3=x-3$.'],
   ['Make y the subject','Start with $2x+3y=6$. Subtract $2x$ from both sides.',
    '$3y=-2x+6$',
    'Divide every term by $3$.',
    '$y=\\dfrac{-2x+6}{3}=-\\dfrac23x+2$',
    'The gradient is $-\\frac23$ and the intercept is $(0,2)$.']]
 ],
 [
  ['Equivalent equations and steepness',
   ['Change the form','Start with $y=\\frac32x-2$. Multiply both sides by $2$ to clear the fraction.',
    '$2y=3x-4$',
    'Collect the terms to give $3x-2y=4$, or $3x-2y-4=0$.',
    'If you get $-y=2-3x$, multiply both sides by $-1$ to get $y=3x-2$.'],
   ['Compare lines','Put each equation into $y=mx+c$. The same $m$ and $c$ give the same line.',
    'For steepness, compare $|m|$, the size of the gradient ignoring its sign.',
    '$|-3|=3>2=|2|$',
    'So $y=-3x+1$ is steeper than $y=2x+1$.']]
 ],
 [
  ['Special lines and intercepts',
   ['Recognise the pattern','On $y=3$ every point has height $3$. The line is horizontal.',
    'On $x=2$ every point has first coordinate $2$. The line is vertical and its gradient is undefined.',
    'On $y=x$ the coordinates match. On $y=-x$ they are opposites.',
    'Both diagonals pass through $(0,0)$.'],
   ['Sketch a line','Use $y=2x-4$. To find the $y$-intercept, put $x=0$ to get $(0,-4)$.',
    'On the $x$-axis, $y=0$.',
    '$0=2x-4$, so $x=2$. The point is $(2,0)$.',
    'For a table, substitute each $x$. At $x=3$, $y=2(3)-4=2$.',
    'Plot the points. Draw a straight line and check that $(3,2)$ lies on it.']],
  ['Finding missing coordinates',
   ['Use a point on the line','Take $(1,4)$ and $(3,8)$.',
    '$m=\\dfrac{8-4}{3-1}=2$',
    'Substitute $(1,4)$ in $y=2x+c$.',
    '$4=2(1)+c$, so $c=2$ and $y=2x+2$.',
    'For $y=12$, solve $12=2x+2$ to get $x=5$.'],
   ['Use the shape','For a rectangle with sides along the grid, combine the two possible $x$ and $y$ values.',
    'The diagonals of a rhombus bisect each other. Average each coordinate to find the midpoint.',
    'The midpoint of $(0,4)$ and $(8,4)$ is $M=(4,4)$.',
    'If the other diagonal starts at $(4,1)$, move the same distance beyond $M$ to $(4,7)$.',
    'The missing height is $2(4)-1=7$.']]
 ]
];
function methodSlide([title,left,right]){
 const column=([heading,...steps],skip)=>n<skip?'':tag(heading)+steps.slice(0,n-skip+1).map(t=>'<p>'+inline(t)+'</p>').join('');
 return '<div class="methodpage extraTheory"><section>'+column(left,0)+'</section><section>'+column(right,left.length-1)+'</section></div>';
}

// Keep the existing worksheet references. Each theory block has a facing continuation.
const printLabels=Array.from({length:booklet.finalPage},(_,i)=>i+1)
 .flatMap(num=>booklet.theory.includes(num)?[String(num),num+'A']:[String(num)]);
function pageRef(slide){
 const {num,p,tab,extra}=slide;
 return tab===1||extra&&extra===methodsByBlock[p].at(-1)?num+'A':String(num);
}
function physicalPage(label){
 const i=printLabels.indexOf(String(label));
 if(i<0)throw Error('Unknown booklet page '+label);
 return i+1;
}
function openPage(ref,half=0){
 if(String(ref).endsWith('A'))return go(slideList.findIndex(s=>pageRef(s)===ref));
 jump(Number(ref),half);
}
const copyRules=count=>'<div class="lines">'+'<div></div>'.repeat(count)+'</div>';
// These cues refer to the same numbered steps as methodSlide. The calculated
// results are left for pupils to enter in the space immediately below the prompt.
function printMethod(p,index,compact=false){
 const [title,left,right]=methodsByBlock[p][index];
 const cue=(s,lines)=>'<div class="copyCue"><p>'+inline(s)+'</p>'+copyRules(lines)+'</div>';
 const tasks=[
  [()=>cue(left[1]+' '+left[2],11),
   ()=>cue(right[1],2)+'<div class="segmentCopy">'+graph(0,0,[],0,-1,false,true)+'</div>'+cue('Equal gradients and horizontal lines',4)],
  [()=>cue(left[1],3)+cue('$y=-x$',3)+cue('For $m=1$ and $c=-3$',3),
   ()=>cue(right[1],3)+cue(right[3],3)+cue('Gradient and intercept',3)],
  [()=>cue(left[1],5)+cue('If you get $-y=2-3x$',4),
   ()=>cue(right[1],3)+cue('Compare $y=-3x+1$ and $y=2x+1$.',6)],
  compact?
   [()=>cue('Horizontal and vertical lines &nbsp; $y=3$, $x=2$',4)+cue('Diagonals &nbsp; $y=x$, $y=-x$',4),
    ()=>cue('Use $y=2x-4$.',3)+'<div class="noteGrid">'+graph(0,0,[],0,-4,false,true)+'</div>']:
   [()=>cue(left[1],4)+cue('Substitute $(1,4)$ in $y=2x+c$.',3)+cue('For $y=12$',2),
    ()=>cue(right[1],2)+cue('The diagonals of a rhombus',2)+cue('From $(0,4)$ to $(8,4)$',2)+cue('The other diagonal starts at $(4,1)$.',3)]
 ][p];
 const column=(col,i)=>'<section><h4>'+col[0]+'</h4>'+tasks[i]()+'</section>';
 return '<div class="copyMethod'+(compact?' compactCopy':'')+'" data-method="'+p+'-'+index+'">'+
 (compact?'<h3>'+title+'</h3>':'')+'<div class="copyColumns">'+column(left,0)+column(right,1)+'</div></div>';
}
function continuation(p){
 const method=methodsByBlock[p].at(-1),model=pairData(p)[0];
 const task='<div class="note modelCopy"><div><h4>I DO</h4><p>'+inline(model.question)+'</p>'+copyRules(p===2?5:4)+'</div>'+(p===2?'':fig(model.a))+'</div>';
 return paperMarkup(booklet.theory[p]+'A',method[0],printMethod(p,methodsByBlock[p].length-1)+task,'Theory','theoryPage continuation');
}

const slideList=[];
const sharedGrid=set=>set===10||set===18;
const halves=['Top','Bottom'];
for(let p=0;p<4;p++){
 for(let k=0;k<(p===2?1:notes[p].length);k++)slideList.push({p,k,tab:0,num:booklet.theory[p],title:p===3?'Finding the equation of a line':periods[p]});
 for(const extra of methodsByBlock[p])slideList.push({p,tab:0,num:booklet.theory[p],extra,title:extra[0]});
 slideList.push({p,k:0,tab:1,num:booklet.theory[p],title:periods[p]});
 for(const [num,items] of booklet.sheets){
  const set=items[0].set;
  if(pools[p].includes(set))for(const half of (sharedGrid(set)?[0]:[0,1]))slideList.push({p,num,tab:2,half,set,title:tasks[set][0]});
 }
}
let solutionStep=0,pos=0,n=0,side=[0,0],pupilVisible=false,sheet=8,chosen='',whole=false;
const current=()=>slideList[pos], region=$('#slide-region'),body=$('#slide-content');
const option=(v,label,on=false)=>'<option value="'+v+'" '+(on?'selected':'')+'>'+label+'</option>';
const fig=(a,s=0,given=false,mark=false)=>'<div class="figure">'+graph(a[0],a[1],a[2],s,a[3],given,false,mark)+'</div>';
const methodRows=i=>'<ol class="method">'+methods.slice(0,i).map(x=>'<li>'+inline(x)+'</li>').join('')+'</ol>';
const answer=t=>'<div class="answer">'+t+'</div>';
const tag=s=>'<div class="tag">'+s+'</div>';
const workLines=(arr,i)=>'<div class="working">'+arr.slice(0,i).map((v,j)=>j===arr.length-1?answer(display(v)):'<div>'+display(v)+'</div>').join('')+'</div>';
const gradient=a=>'m='+ratio+'=\\dfrac{'+(a[2][3]-a[2][2])+'}{'+(a[2][1]-a[2][0])+'}='+number(a[0]);
function statement(p,k,a){
 if(!p)return 'Find the gradient of the graph $y='+a[4]+'$.';
 if(p===1)return 'For the graph $y='+a[4]+'$, find the $y$-intercept.';
 return 'Find the equation of this line.';
}
const exampleTag=(p,k)=>tag('Eg '+(p===3?k+2:k+1)+':');
const intro='This is the “steepness” of the line.';
const intercept='This is the value where the line cuts the $y$-axis. Here $x=0$, so the point is $(0,c)$ when the intercept is $c$.';
const theoryEnd=[['It doesn’t matter where you put the triangle, or how big it is...','...but your triangle’s vertices need to line up with the grid squares.','Downhill graphs have negative gradients.','The gradient matches the multiple of $x$ in the equation.'],['The $y$-intercept matches the “number on its own” in the equation…']];
function theory(){
 if(current().extra)return methodSlide(current().extra);
 const {p,k}=current(),a=notes[p][k];
 if(p===2){
  const rows=notes[2].slice(0,Math.ceil(Math.max(0,n-4)/2)).map(([m,c],j)=>'<div class="exampleRow"><span>('+('abcde'[j])+')</span><span>'+inline('gradient $'+m+'$, $y$-intercept $'+c+'$')+'</span><span>'+(n>=6+j*2?math(equation(m,c)):'')+'</span></div>').join('');
  return '<div class="methodpage"><section>'+tag('Finding the equation of a line')+methodRows(n)+'</section><section>'+(n>=4?exampleTag(2,0)+'<p>Find the equation of the lines that have...</p>'+rows:'')+'</section></div>';
 }
 let content='',stage=0,mark=false;
 const line=(when,text,style='')=>n>=when?'<p class="'+style+'">'+inline(text)+'</p>':'';
 if(!p){
  const off=k===0?2:0;
  if(!k)content+=line(0,intro)+line(1,'$\\text{gradient}=m='+ratio+'$','formula')+line(1,change,'deltaMeaning');
  if(n>=off)content+=exampleTag(p,k)+line(off,statement(p,k,a));
  if(n>=off+1)stage=1;
  if(n>=off+2)content+=answer(math(gradient(a)));
  if(k>0)content+=line(3,theoryEnd[0][k-1]);
  if(k===3)content+=line(4,theoryEnd[0][3])+line(5,'…eg for $y=5x+8$, the gradient is '+(n>=6?'$5$.' :'________.'));
 }else if(p===1){
  content+=(!k?line(0,intercept):'')+exampleTag(p,k)+line(0,statement(p,k,a));
  mark=n>=1;
  if(n>=2)content+=answer(math('y\\text{-intercept}='+a[1]));
  if(k===2)content+=line(3,theoryEnd[1][0])+line(4,'…eg for $y=5x+8$, the $y$-intercept is '+(n>=5?'$8$.' :'________.'));
 }else{
  content+=exampleTag(p,k)+line(0,statement(p,k,a));
  stage=Math.min(2,n);
  content+=workLines([gradient(a),'c='+a[1],'y=mx+c',equation(a[0],a[1])],n);
 }
 return '<div class="scene"><section class="copy">'+content+'</section>'+fig(a,stage,false,mark)+'</div>';
}
function pairData(p){
 const model=[[2,3,[-1,1,1,5],-2,'2x+3'],[3,-2,[0,2,-2,4],-2,'3x-2'],notes[2][1],notes[3][0]][p];
 const pupil=[[-2,5,[1,3,3,-1],-2,'5-2x'],[-2,0,[0,2,0,-4],-4,'-2x'],[1,3],[-3,2,[0,1,2,-1],-4]][p];
 return [model,pupil].map((a,i)=>{
  const [m,c]=a;
  const question=p===2?'Find the equation of the line with gradient $'+number(m)+'$ and $y$-intercept $'+c+'$.':statement(p,0,a);
  const steps=[['\\text{run}=\\Delta x='+(p===0?a[2][1]-a[2][0]:0),'\\text{rise}=\\Delta y='+(p===0?a[2][3]-a[2][2]:0),p===0?gradient(a):''],
   ['x=0','y='+c,'(0,'+c+')'],['y=mx+c','y=('+number(m)+')x+('+c+')',equation(m,c)],
   [p===3?gradient(a):'','c='+c,equation(m,c)]][p];
  return {a,steps,question,given:false};
 });
}
function pair(){
 const {p}=current();
 return '<div class="pair '+(p===2?'textonly':p===0?'gradientPair':'')+'">'+pairData(p).map(({a,steps,question,given},i)=>{
 if(i===1&&!pupilVisible)return '<article aria-hidden="true"></article>';
 const v=side[i],ready=i===0&&v===3&&!pupilVisible;
 return '<article><div class="pairtitle">'+tag(i?'WE DO':'I DO')+'<button data-side="'+i+'" '+(v===3&&!ready?'disabled':'')+'>'+(ready?'WE DO':'Reveal')+'</button></div><p>'+inline(question)+'</p>'+(p===2?'':fig(a,p===1?0:p===0?Math.min(v,1):v,given,p===1&&v>0))+workLines(steps,v)+'</article>';
 }).join('')+'</div>';
}
function maxSteps(){const {p,k,tab,extra}=current();if(extra)return extra[1].length+extra[2].length-3;return tab===0?[[4,3,3,6],[2,2,5],[14],[4,4]][p][k]:tab===1?7:selectedWork()?.steps.length||0}
function rows(s,g){return QUESTIONS.filter(q=>q.set===s&&(q.level||q.section||'Mixed')===g)}
function fields(values,kind=''){
 return '<span class="fields '+kind+'">'+values.map(v=>'<span>'+inline(v)+'</span>').join('')+'</span>';
}
function tableHead(q){
 if(![19,21,24].includes(q.set))return '';
 return '<div class="headings t'+q.set+'">'+fields(q.cols,'fieldNames')+(q.example?fields(q.example,'example'):'')+'</div>';
}
const questionText=q=>inline(q.ask).replace(/\(-?[0-9]+, -?[0-9]+\)/g,point=>'<span class="coordinate">'+point+'</span>');
function direction(q){
 const name=q.activity?'<span class="activityName">'+q.activity+'</span>':'';
 return name+'<span class="sourcePrompt">'+inline(q.stem)+'</span>';
}
function taskBody(q){
 const img=(src,cls='plot')=>'<img class="'+cls+'" src="'+src+'" alt="Graph '+q.label+'">';
 if(q.set===13)return '<span class="miniGrid"><span>'+q.cols[0]+'</span><span>'+q.cols[1]+'</span>'+img(q.grid,'blockGraph')+q.values.slice(0,3).map(v=>'<span>'+inline(v)+'</span>').join('')+'<span>'+q.cols[2]+'</span><span>'+inline(q.values[3])+'</span></span>';
 if(q.values){
  const values=[...q.values];
  if(q.set===24)values[1]=img(q.grid,'pointGrid');
  return fields(values,'t'+q.set);
 }
 if(q.diagram)return '<img class="spider" src="'+q.diagram+'" alt="'+[q.ask,...q.spokes].join(' · ')+'">';
 if(q.options)return fields(q.options,'options');
 if(q.set===14&&q.pic)return '<span class="film">'+img(q.pic,'frame')+'<span class="filmTable"><span>Equation</span><span>Letter</span>'+('<span></span>'.repeat(18))+'</span></span>';
 const table=q.table?'<span class="xy">'+q.table.flat().map(v=>'<span>'+inline(v)+'</span>').join('')+'</span>':'';
 return '<span class="taskText">'+questionText(q)+'</span>'+table+(q.pic?img(q.pic):'');
}
function answerGrid(s){
 const labels=QUESTIONS.find(q=>q.set===s).rowLabels;
 const lines=s===18?labels.map(label=>'<span>'+label+'</span>'+'<span></span>'.repeat(10)).join(''):Array.from({length:12},(_,j)=>'<span>'+(j+1)+'</span>').join('')+'<span></span>'.repeat(12);
 return '<div class="matches matches'+s+'">'+lines+'</div>';
}
function overview(s){
 if(s===10)return '<img class="segmentGrid" src="'+rows(s,'Mixed')[0].grid+'" alt="Cartesian grid">';

 if(s===17||s===14)return '<div class="key">'+QUESTIONS.find(q=>q.set===s).choices.map(([letter,v])=>'<span>'+letter+' '+inline(v)+'</span>').join('')+'</div>';
 return '';
}
function quickSketch(q){
 // Same scale on both axes. Leave room outside the intercepts for exact labels.
 const [m,c]=q.sketch.map(frac),r=frac(q.xIntercept);
 const unit=Math.min(91/Math.abs(r),48/Math.abs(c)),dx=r*unit,dy=-c*unit;
 const screenX=200+dx,screenY=85+dy;
 const edge=x=>85-unit*c-m*(x-200);
 const left=Math.max(14,Math.min(200+(-unit*c+74)/m,200+(-unit*c-74)/m));
 const right=Math.min(386,Math.max(200+(-unit*c+74)/m,200+(-unit*c-74)/m));
 const dot=(x,y)=>'<circle cx="'+x+'" cy="'+y+'" r="5" stroke="white" fill="#b7832c"/>';
 const label=(x,y,val,sign)=>'<text x="'+x+'" y="'+y+'" text-anchor="'+(sign>0?'start':'end')+'" fill="#153650">'+val.replace('-','−')+'</text>';
 const a='('+q.xIntercept+', 0)',b='(0, '+q.sketch[1]+')';
 return '<svg class="graph" role="img" aria-label="Intercepts '+a+' and '+b+'" viewBox="0 0 400 170" font-size="20">'+
 '<path d="M8 85H390l-7 -4m7 4l-7 4M200 163V7l-4 7m4-7l4 7" fill="none" stroke="#5d7688" stroke-width="1.5"/>'+
 '<path stroke="#174d78" stroke-width="3" d="M'+left+' '+edge(left)+'L'+right+' '+edge(right)+'"/>'+
 dot(screenX,85)+dot(200,screenY)+label(200-12*Math.sign(dx),screenY+6,b,-dx)+
 label(screenX+10*Math.sign(dx),c>0?70:110,a,dx)+'</svg>';
}
function sketch(q){
 if(q.points)return graph(q.m,q.c,q.points,solutionStep>=4?2:solutionStep?1:0,q.lo);
 if((q.axis||q.segment||q.sketch)&&solutionStep<q.steps.length)return '';
 if(q.pic&&!q.sketch)return '<img class="plot" alt="Diagram '+q.letter+'" src="'+q.pic+'">';
 if(q.xIntercept)return quickSketch(q);
 if(q.sketch){
  const [m,c]=q.sketch.map(frac),root=-c/m;
  const svg=graph(...q.sketch,[0,1,0,1],0,-4,false,false,true);
  return Math.abs(root)>4?svg:svg.replace('</svg>','<circle cx="'+(236+root*48)+'" cy="230" r="6" fill="#bd8025" stroke="white" stroke-width="1.7"/></svg>');
 }
 if(q.axis||q.segment){
 let [x,y,X,Y]=q.segment||[],w=q.segment?20:10,H=q.segment?12:10,lo=q.segment?0:-5;
 if(q.axis){let [key,v]=q.axis;x=key==='x'?v:-5;X=key==='x'?v:5;y=key==='y'?v:key==='x'?-5:-5*v;Y=key==='y'?v:key==='x'?5:5*v}
 const a=t=>20+(t-lo)*22,b=t=>20+(H+lo-t)*22;
 let grid='';
 for(let i=0;i<=w;i++)grid+='<path stroke="'+(i===-lo?'#263f58':'#ccd9e2')+'" d="M'+a(i+lo)+' 20v'+H*22+'"/>';
 for(let i=0;i<=H;i++)grid+='<path stroke="'+(i===-lo?'#263f58':'#ccd9e2')+'" d="M20 '+b(i+lo)+'h'+w*22+'"/>';
 for(let i=lo;i<=lo+w;i+=q.segment?2:1)grid+='<text x="'+a(i)+'" y="'+(b(0)+13)+'">'+i+'</text>';
 for(let i=lo;i<=lo+H;i++)if(i)grid+='<text x="'+(a(0)-10)+'" y="'+(b(i)+4)+'">'+i+'</text>';
 return '<svg class="graph" text-anchor="middle" font-size="11" viewBox="0 0 '+(w*22+40)+' '+(H*22+40)+'">'+grid+'<path stroke="#174d78" stroke-width="2.4" d="M'+a(x)+' '+b(y)+'L'+a(X)+' '+b(Y)+'"/>'+(q.segment?'<circle fill="#a36920" cx="'+a(x)+'" cy="'+b(y)+'" r="4"/>':'')+'</svg>';
 }
 return '';
}
const codeTask={id:'code',set:23,label:'Code',ask:'',steps:QUESTIONS.find(q=>q.codeSteps).codeSteps};
function selectedWork(){
 return chosen==='code'&&sheet===23?codeTask:QUESTIONS.find(q=>q.id===chosen&&q.set===sheet);
}
function panel(q){
 const limit=q.steps.length,done=solutionStep===limit;
 const title='<div class="pairtitle">'+tag('Working · '+([16,20,25].includes(q.set)?q.colour+' ':'')+q.label)+'<span class="count">'+solutionStep+' / '+limit+'</span><button data-reveal '+(done?'disabled':'')+'>Reveal</button><button id="close" aria-label="Close working">✕</button></div>';
 const prompt=q.options?fields(q.options,'options'):q.values?q.values.map((v,i)=>{
  if(!v)return '';
  if(q.set===19&&i===1||q.set===21&&i===2||q.set===24&&i===2)return math('m='+v.slice(1,-1));
  return inline(v);
 }).filter(Boolean).join(' &nbsp; '):questionText(q);
 return '<aside class="solution work'+q.set+(limit>=7?' long':'')+(q.id==='code'?' code':'')+'">'+title+(prompt?'<div class="solutionPrompt">'+prompt+'</div>':'')+sketch(q)+workLines(q.steps,solutionStep)+'</aside>';
}
function matchGrids(items){
 return '<div class="matchPlots">'+[0,1,2,3].map(i=>{
  const plot=i+1;
  return '<div class="matchBlock"><div data-plot="'+plot+'" class="matchCanvas plot'+plot+'"><img src="plot-18-'+plot+'.png" alt="Match grid '+plot+'">'+items.slice(i*5,i*5+5).map(q=>matchSpot(q,i)).join('')+'</div></div>';
 }).join('')+'</div>';
}
const box=$('#brief'),menu=$('.resources');
function focusSlide(){region.focus({preventScroll:true})}
const find=(p,tab)=>slideList.findIndex(x=>x.p===p&&x.tab===tab);
function jump(num,half=0){
 const i=slideList.findIndex(x=>x.num===num&&(x.half??0)===half);
 go(i<0?0:i);
}
function move(delta){
 let target=pos+delta;
 if(whole&&slideList[target]?.num===current().num)target+=delta;
 go(target,whole&&slideList[target]?.tab===2);
}
function go(index,full=false){
 pos=Math.max(0,Math.min(index,slideList.length-1));
 n=0;side=[0,0];pupilVisible=false;chosen='';whole=full;
 menu.open=false;render();focusSlide();
}
// Use the booklet's reading order, even when a teacher starts in the middle.
function visibleQuestions(){
 const {num,half}=current(),items=booklet.sheets.get(num);
 if(sharedGrid(sheet))return items;
 const parts=splitItems(items);
 return whole?parts.flat():parts[half];
}
function answered(q){
 return completed.has(q.id)||(q.set===18&&completed.has('18-0-'+q.result.split(' ')[0]));
}
function nextQuestion(){
 const items=visibleQuestions(),start=items.findIndex(q=>q.id===chosen)+1;
 return items.slice(start).concat(items.slice(0,start)).find(q=>!answered(q));
}
function selectQuestion(id){
 chosen=id;
 render();
 focusSlide();
}
function revealAll(){
 const {tab}=current();
 if(tab===0)n=maxSteps();
 else if(tab===1)side[Number(pupilVisible)]=3;
 else{
  for(const q of visibleQuestions())if(!answered(q))completed.add(q.id);
  if(chosen)solutionStep=maxSteps();
 }
 render();focusSlide();
}
function practice(){
 const q=selectedWork(),inPlace=direct(booklet.sheets.get(current().num)[0]);
 // The working area is reserved before the first tap. Opening it cannot move a target.
 const work=inPlace?'':q?panel(q):'<aside class="workSpace">'+tag('Working')+'</aside>';
 const bar=inPlace?(q?inlineBar(q):'<div class="inlineBar vacant" aria-hidden="true"></div>'):'';
 return '<div class="practice'+(sharedGrid(sheet)&&!whole?' joined':'')+'"><div class="practiceBody '+ (work?'withPanel':'')+'"><div class="projection"><div class="sheetFrame">'+worksheet(current().num).replace('id="book-page-'+current().num+'"','')+'</div></div>'+work+'</div>'+bar+'</div>';
}
function mountPaper(){
 const {num,half}=current();
 const paper=body.querySelector('.paper');
 for(const block of paper.querySelectorAll('.bookHalf')){
  const visible=whole||+block.dataset.half===half;
  if(!visible)block.style.visibility='hidden';
  for(const el of block.querySelectorAll('[data-ref]')){
   if(!visible)continue;
   const q=QUESTIONS.find(t=>t.id===el.dataset.ref);
   const target=document.createElement('button');
   target.className='pickQuestion';
   target.dataset.q=q.id;
   target.setAttribute('aria-pressed',q.id===chosen);
   target.setAttribute('aria-label','Page '+num+' · '+(q.level&&sheet!==47?q.colour+' ':'')+q.label+' · Show working');
   el.append(target);
  }
 }
 if(sheet===47)imprint();
 paintAnswers(paper);fitPaper();
}
function fitPaper(){
 const frame=body.querySelector('.sheetFrame');
 if(!frame)return;
 const zone=frame.parentElement,paper=frame.firstElementChild;
 const target=whole?paper:paper.querySelector('[data-half="'+current().half+'"]');
 paper.style.transform='none';
 const a=paper.getBoundingClientRect(),r=target.getBoundingClientRect();
 const ratio=Math.min((zone.clientWidth-16)/r.width,(zone.clientHeight-14)/r.height);
 if(ratio<=0)return;
 frame.style.width=r.width*ratio+'px';frame.style.height=r.height*ratio+'px';
 paper.style.transform='scale('+ratio+') translate('+(a.left-r.left)+'px,'+(a.top-r.top)+'px)';
}
new ResizeObserver(fitPaper).observe(region);
document.fonts.ready.then(fitPaper);
function status(){
 const {tab,p,k,num,half}=current();
 $('#previous').disabled=pos===0;
 const resetLabel=tab===2?'Reset exercise':'Reset slide';
 $('#reset').title=resetLabel;
 $('#reset').setAttribute('aria-label',resetLabel);
 $('#next').disabled=pos===slideList.length-1||(whole&&num===booklet.finalPage);
 const pending=tab===2&&!!nextQuestion();
 const finished=tab===1?side[0]+side[1]+Number(pupilVisible)>=maxSteps():tab===2?solutionStep>=maxSteps():n>=maxSteps();
 $('#next-step').disabled=finished&&!pending;
 const canFill=tab===2?pending||(chosen==='code'&&!finished):tab===1?side[Number(pupilVisible)]<3:!finished;
 const scope=tab===2?(whole||sharedGrid(sheet)?'page':'half'):tab===1?(pupilVisible?'WE DO':'I DO'):'theory slide';
 $('#slide-select').value=pos;
 $('#period').value=p;
 const compact=window.innerWidth<760;
 const text=compact?(tab===2?(sheet===47?'Homework':'You do'):topics[p]):tab===2?(sheet===47?'Homework':'YOU DO')+' · '+tasks[sheet][0]:tab===1?'I DO · WE DO · '+topics[p]:current().title;
 LUISA_CONTROLS.updateToolbar({title:text},slideList.length,pos+1);
 const label=pageRef(current());
 $('#compact-slide').textContent='Page '+label;
 document.body.classList.toggle('theoryActive',tab!==2);
 $('#slide-number').textContent='';
 $('#booklet').href='../../courses/pupils/9-28.pdf#page='+physicalPage(label);
 $('#worked').href='worked.pdf#page='+physicalPage(label);
 saveLocation();
 $('#slide-select').title='Page '+label+' · '+text;
 const heading=$('#lesson-title');
 heading.style.removeProperty('font-size');
 heading.style.removeProperty('white-space');
 if(!compact&&heading.scrollWidth>heading.clientWidth){
  const size=parseFloat(getComputedStyle(heading).fontSize)*heading.clientWidth/heading.scrollWidth;
  heading.style.fontSize=Math.max(16,Math.floor(size))+'px';
  if(heading.scrollWidth>heading.clientWidth)heading.style.whiteSpace='normal';
 }
 document.title='Page '+label+' · '+text;
 document.querySelectorAll('#tabs button').forEach((b,i)=>b.setAttribute('aria-pressed',i===tab));
 $('#views').innerHTML=(tab===2&&sharedGrid(sheet)?'<div class="switch"><button data-view="0" aria-pressed="'+!whole+'">Board</button><button data-view="2" aria-pressed="'+whole+'">Full</button></div>':tab===2?'<div class="switch">'+[...halves,'Full'].map((v,i)=>'<button data-view="'+i+'" aria-pressed="'+((whole?2:half)===i)+'">'+v+'</button>').join('')+'</div>'+(sheet===23?'<button data-code aria-pressed="'+(chosen==='code')+'">Code</button>':''):'')+'<button id="reveal-all" title="Reveal all on this '+scope+'" '+(canFill?'':'disabled')+'>Reveal all</button>'+(tab===2?'<button id="reset-exercise" title="Clear the entire exercise, including both halves">Reset exercise</button>':'')+'<button id="more">Pages</button>';
}
$('#views').onclick=e=>{
 const b=e.target.closest('button');if(!b)return;
 if(b.id==='reset-exercise')return $('#reset').click();
 if(b.id==='more')return allSets();
 if(b.id==='reveal-all')return revealAll();
 if(b.hasAttribute('data-code'))chosen=chosen==='code'?'':'code';
 else if(b.dataset.view==='2'){whole=true;chosen=''}
 else return jump(current().num,+b.dataset.view);
 render();focusSlide();
};
window.LuisaLineModels=()=>{
 const {tab,p,k,extra}=current();
 const line=(a,label)=>({label,abc:[0,frac(a[0]),frac(a[1])],linear:true,v:'x',route:'Slide text'});
 if(tab===1)return pairData(p).slice(0,pupilVisible?2:1).map(({a},i)=>line(a,i?'We do':'I do'));
 if(tab===0&&!extra&&notes[p]?.[k])return [line(notes[p][k],'Explore the line')];
 return tab===2?visibleQuestions().map(task=>({task,label:((task.level&&sheet!==47?task.colour+' ':'')+task.label).trim()})):[];
};
function render(){
 const {tab,set}=current();
 sheet=set;
 const inkId=[pos,whole,chosen,inkVersion.get(set)||0].join('/');
 if(body.dataset.inkId!==inkId){
  region.scrollTop=0;
  const q=tab===2&&selectedWork();
  solutionStep=!q||q.id==='code'?0:completed.has(q.id)?q.steps.length:progress.get(q.id)||1;
  if(q&&q.id!=='code')progress.set(q.id,solutionStep);
 }
 body.dataset.inkId=inkId;
 body.innerHTML=tab===0?theory():tab===1?pair():practice();
 status();
 if(tab===2)mountPaper();
}

function reveal(){
 if(current().tab===2){
  const q=selectedWork();
  if(!q||solutionStep>=q.steps.length){
   const next=nextQuestion();
   if(next)selectQuestion(next.id);
   return;
  }
  solutionStep++;
  if(q.id!=='code')progress.set(q.id,solutionStep);
  if(solutionStep===q.steps.length&&q.id!=='code')completed.add(q.id);
  if(direct(q)){render();focusSlide();return}
  if(q.id!=='code')paintStep(body.querySelector('.paper'),q,solutionStep);
  const panelNode=body.querySelector('.solution');
  panelNode.outerHTML=panel(q);
  const next=body.querySelector('.solution');
  next.scrollTop=next.scrollHeight;
  status();
  focusSlide();
  return;
 }
 if(current().tab===0)n=Math.min(n+1,maxSteps());
 if(current().tab===1){
  if(side[0]<3)side[0]++;
  else if(!pupilVisible){
   pupilVisible=true;
   render();
   if(window.matchMedia('(max-width:780px)').matches)body.querySelector('.pair article:last-child').scrollIntoView({block:'nearest'});
   return;
  }else side[1]=Math.min(3,side[1]+1);
 }
 render();
}
function modal(content){
 menu.open=false;
 $('#planBody').innerHTML=content;box.showModal();box.scrollTop=0;
}
function pageTitle(num){
 if(booklet.theory.includes(num))return periods[booklet.theory.indexOf(num)];
 const q=booklet.sheets.get(num)[0];
 const context=q.activity||([19,21,24,45].includes(q.set)?q.stem:'');
 return tasks[q.set][0]+(context?' · '+context:'');
}
function allSets(){
 const section=i=>'<section><h3>'+topics[i]+'</h3>'+[...new Set(slideList.filter(x=>x.p===i).map(pageRef))].map(num=>{
  const extra=num.endsWith('A'),theory=extra||booklet.theory.includes(Number(num));
  return '<button data-jump="'+num+'" class="'+(theory?'theoryLink':'')+'" aria-current="'+(num===current().num?'page':'false')+'"><small>Page '+num+'</small><span>'+(theory?'Theory · ':'')+(extra?methodsByBlock[i].at(-1)[0]:pageTitle(Number(num)))+'</span></button>';
 }).join('')+'</section>';
 modal('<h2>Booklet pages</h2><div class="allSets"><div>'+section(0)+section(1)+'</div><div>'+section(2)+section(3)+'</div></div>');
}
function plan(){
 modal(tag('Shell · Graphs')+'<h2>Equation of a line</h2><p>Allow four 40-minute periods. Start with 4 minutes of recall, 9 minutes for notes, 6 for silent modelling, explanation and copying, 5 for individual whiteboards, 13 for practice and 3 for the exit check.</p>'+periods.map((t,i)=>{
 const items=QUESTIONS.filter(q=>pools[i].includes(q.set)&&q.set!==47).sort((a,b)=>booklet.byId.get(a.id)-booklet.byId.get(b.id));
 return '<h3>'+t+'</h3><p><strong>Theory p. '+booklet.theory[i]+' and '+booklet.theory[i]+'A · Practice '+pageLabel(items)+'</strong></p><p>'+[
 'Compare y = 2x + 1 and y = 2x + 4. Mark points on the grid before drawing the triangle. Exit with the gradient of y = 5 − 2x (−2).',
 'Compare y = 2x + 1 and y = 3x + 1. Ask which coordinate is zero on the vertical axis. Exit with y = 2x and the point (0, 0).',
 'Retrieve the coefficient and constant in y = 5x + 8. Discuss the effect of changing the sign of the intercept. Exit with m = −2 and c = 3, giving y = −2x + 3.',
 'Rebuild the three instructions from memory. Ask a pupil to check the result at a second point. Exit with rise −6, run 3 and intercept 4, giving y = −2x + 4.'
 ][i]+'</p>';
 }).join('')+'<p>Assign selected questions by page, colour and letter. Stop after checking a group. The current page is saved automatically for this class. Topic revision is on the detachable final sheet, page '+booklet.finalPage+'.</p>');
}
$('#slide-select').innerHTML=slideList.map(({p,tab,k,title,num,half},i)=>option(i,'Page '+pageRef(slideList[i])+' · '+(tab===0?'Theory · '+title+(p===2||slideList[i].extra?'':' · Eg '+(p===3?k+2:k+1)):tab===1?'I DO · WE DO · '+topics[p]:(sharedGrid(slideList[i].set)?'':halves[half]+' · ')+pageTitle(num)))).join('');
$('#period').innerHTML=topics.map((t,i)=>option(i,t)).join('');
$('#period').onchange=e=>go(find(+e.target.value,0));
$('#slide-select').onchange=e=>go(+e.target.value);
$('#previous').onclick=()=>move(-1);
$('#next').onclick=()=>move(1);
$('#next-step').onclick=reveal;
$('#reset').onclick=()=>{
 if(current().tab===2){
  for(const q of QUESTIONS)if(q.set===sheet){completed.delete(q.id);progress.delete(q.id)}
  // Retire pen and undo layers for every question and view of this exercise.
  inkVersion.set(sheet,(inkVersion.get(sheet)||0)+1);
 }
 n=0;side=[0,0];pupilVisible=false;chosen='';solutionStep=0;
 render();focusSlide();
};
$('#fullscreen').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{document.body.classList.toggle('board-mode')}focusSlide()};
$('#tabs').onclick=e=>{const b=e.target.closest('button');if(b)go(find(current().p,[...$('#tabs').children].indexOf(b)))};
body.onclick=e=>{
 const b=e.target.closest('button');if(!b)return;
 if(b.dataset.side!==undefined||b.hasAttribute('data-reveal')){reveal();return}

 if(b.dataset.q){
  const id=b.dataset.q;
  if(chosen!==id)return selectQuestion(id);
  if(solutionStep<maxSteps())reveal();
  // A further tap must never dismiss the result or activate another question.
  return;
 }
 if(b.id==='close')chosen='';
 render();focusSlide();
};
box.onclick=e=>{const b=e.target.closest('[data-jump]');if(b){box.close();openPage(b.dataset.jump)}};
box.onclose=focusSlide;
$('#plan').onclick=plan;
document.addEventListener('click',e=>{if(menu.open&&!menu.contains(e.target))menu.open=false});
const year=Number(document.documentElement.dataset.year);
const section=IGCSE_ACCESS.classCode(year);
const prefix='luisa-line:9-28:'+IGCSE_ACCESS.groupKey(year);
$('#group').textContent=section?'Shell '+section:'Shell';
function imprint(){
 for(const label of document.querySelectorAll('.classField'))label.textContent=section;
}
$('#print-class').textContent=section?'Print for '+section:'Print student booklet';
$('#print-class').onclick=async()=>{
 menu.open=false;
 composeBook();
 await Promise.all([document.fonts.ready,...[...document.querySelectorAll('#printbook img')].map(el=>el.decode())]);
 window.print();
};
// Keep automatic return separate from the teacher's explicit bookmark.
// Never restore worksheet annotations or open answers when reopening the topic.
function saveLocation(){
 try{localStorage.setItem(prefix,JSON.stringify({pos,whole}))}
 catch{$('#saved').textContent='Storage unavailable'}
}
function recallLocation(){
 try{
  const last=JSON.parse(localStorage.getItem(prefix));
  if(Number.isInteger(last?.pos)&&slideList[last.pos])return go(last.pos,!!last.whole);
 }catch{}
 go(0);
}
$('#save').onclick=()=>{
 try{
  localStorage.setItem(prefix+':bookmark',JSON.stringify({pos,n,side,whole,pupilVisible}));
  $('#saved').textContent='Page '+pageRef(current())+' saved';
 }catch{$('#saved').textContent='Storage unavailable'}
};
$('#resume').onclick=()=>{
 try{
  const s=JSON.parse(localStorage.getItem(prefix+':bookmark'));
  if(!s||!slideList[s.pos]){$('#saved').textContent='No bookmark';return}
  clearAnswers();({pos,n,side,whole,pupilVisible}=s);
  chosen='';menu.open=false;render();focusSlide();
 }catch{$('#saved').textContent='Storage unavailable'}
};
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()});
document.addEventListener('keydown',e=>{
 if(box.open)return;
 if(e.key==='Escape'){if(menu.open)menu.open=false;else if(chosen){chosen='';render()}focusSlide();return}
 if(e.defaultPrevented||e.altKey||e.ctrlKey||e.metaKey||menu.open)return;
 if(e.target.closest?.('select,input,textarea,[contenteditable=true]'))return;
 const key=e.key===' '||e.code==='Space'?'Space':e.key;
 if(key==='Space'&&e.target.closest?.('button,a,summary'))return;
 const action=key==='ArrowRight'?'#next':key==='ArrowLeft'?'#previous':key==='Space'?'#next-step':null;
 if(!action)return;
 e.preventDefault();
 if(!e.repeat)$(action).click();
});
window.addEventListener('resize',status);
function openPreview(){
 const link=/^#page(\d+A?)(?:\/([12]))?$/.exec(location.hash);
 if(link)return openPage(link[1],+(link[2]||1)-1);
 const legacy=/^#set(\d+)(?:\/(\d+))?$/.exec(location.hash);
 const q=QUESTIONS.find(t=>t.set===Number(legacy?.[1])&&(!legacy[2]||t.level===+legacy[2]));
 if(!q)return recallLocation();
 const num=booklet.byId.get(q.id);
 jump(num,legacy[2]&&splitItems(booklet.sheets.get(num))[1].includes(q)?1:0);
}
window.addEventListener('hashchange',openPreview);
function bookletLayout(){
 const byId=new Map(),sheets=new Map(),theory=[];
 let next=2;
 function add(items){
  const num=next++;
  sheets.set(num,items);
  for(const q of items){
   if(byId.has(q.id))throw Error('Repeated task '+q.id);
   byId.set(q.id,num);
  }
 }
 for(const pool of pools){
  theory.push(next++);
  for(const s of pool){
  const items=QUESTIONS.filter(q=>q.set===s);
  if(s===34||s===35){add(items.slice(0,2));add(items.slice(2))}
  else add(items);
  }
 }
 if(byId.size!==QUESTIONS.length)throw Error('Missing assignment');
 return {sheets,byId,theory,finalPage:next-1,homework:sheets.get(5+sheets.size)};
}
// Break only at complete rows. The board uses the very same halves as the printed sheet.
function splitItems(items){
 const s=items[0].set;
 if(s===19)return [true,false].map(top=>items.filter(q=>(Number(q.letter.slice(1))<=7)===top));
 const cut=({8:8,9:8,10:0,14:1,16:16,20:12,21:7,25:20,44:4,45:2,47:4})[s]??items.length/2;
 return [items.slice(0,cut),items.slice(cut)];
}
function printGrid(qs,cols){
 const s=qs[0].set;
 return '<div class="paperGrid paper'+s+'" style="--cols:'+cols+';--rows:'+Math.ceil(qs.length/cols)+'">'+qs.map(q=>{
  const label=(q.level&&![16,20,25].includes(s)?q.colour+' &nbsp; ':'')+q.label;
  const count=s===45?7:({16:[2,2,2,1],20:[3,3,2,2],25:[2,2,2,2],44:[5,5],45:[7]})[s]?.[q.level-1]||0;
  const lines=[8,9,11,12,16,17,20,23,25,44,45].includes(s)?'<span class="writeHere">'+'<i></i>'.repeat(count)+'</span>':'';
  return '<div class="paperItem '+q.colour+'" data-ref="'+q.id+'"><div class="paperLabel">'+label+'</div>'+taskBody(q)+lines+'</div>';
 }).join('')+'</div>';
}
function printSection(qs,s,half){
 const first=qs[0];

 let html='';
 const prompt=q=>q.stem&&q.stem!==q.title?'<p class="directions">'+direction(q)+'</p>':'';
 if(s===19){
  html+=prompt(first)+'<div class="twinTables">'+['L','R'].map(prefix=>{
   const side=qs.filter(q=>q.letter.startsWith(prefix));
   return '<div>'+tableHead(side[0])+printGrid(side,1)+'</div>';
  }).join('')+'</div>';
 }else if([8,9,16,20,25].includes(s)){
  for(const level of new Set(qs.map(q=>q.level))){
   const block=qs.filter(q=>q.level===level);
   const cols=({8:[4,4],9:[4,4],16:[4,4,3,1],20:[3,3,4,4],25:[4,3,3,4]})[s][level-1];
   const prev=qs[qs.indexOf(block[0])-1];
   const instruction=prev?.stem===block[0].stem?'':prompt(block[0]);
   if(s===8||s===9)html+=instruction;
   else html+='<div class="printBand '+block[0].colour+'"><b>'+block[0].colour+'</b>'+instruction+'</div>';
   html+=printGrid(block,cols);
  }
 }else{
  const cols=({10:1,17:3,21:1,22:1,23:6,24:1,11:3,12:3,13:2,14:1,34:1,35:1,44:2,45:1})[s];
  html+=prompt(first)+overview(s)+tableHead(first);
  html+=printGrid(qs,cols);
  if(s===17&&half)html+=answerGrid(s);
 }
 return html;
}
function pageLabel(items){
 const nums=[...new Set(items.map(q=>booklet.byId.get(q.id)))];
 return nums.length===1?'p. '+nums[0]:'pp. '+nums[0]+'–'+nums.at(-1);
}
function contents(){
 const topicsInPrint=['Gradient','Gradient and intercept','Writing equations','Reading graphs'];
 const link=(t,ref,p)=>'<a href="#book-page-'+p+'"><span>'+t+'</span><strong>'+ref+'</strong></a>';
 const printPools=pools;
 const lines=printPools.map((pool,i)=>'<h3>'+topicsInPrint[i]+'</h3>'+link('Theory · '+periods[i],'p. '+booklet.theory[i],booklet.theory[i]).replace('<a ','<a class="theoryLink" ')+link(methodsByBlock[i].at(-1)[0],'p. '+booklet.theory[i]+'A',booklet.theory[i]+'A').replace('<a ','<a class="theoryLink" ')+pool.filter(s=>s!==47).map(s=>{
  const items=QUESTIONS.filter(q=>q.set===s),q=items[0];
  const title=pageTitle(booklet.byId.get(q.id));
  return link(title,pageLabel(items),booklet.byId.get(q.id));
 }).join('')).join('');
 return '<div class="identity"><span>Name</span><span>Class <b class="classField"></b></span></div><div class="bookIndex">'+
 lines+'<h3>Homework</h3>'+link(tasks[47][0],'p. '+booklet.finalPage,booklet.finalPage)+'</div>';
}
function revisionGrid(){
 const line=(d,axis)=>'<path d="'+d+'" stroke="'+(axis?'#244861':'#aabfcd')+'" stroke-width="'+(axis?1.4:.7)+'"/>';
 let marks='';
 for(let j=0;j<=8;j++){
  marks+=line('M'+(16+j*12)+' 5V149',!j);
  if(j%2===0)marks+='<text x="'+(16+12*j)+'" y="161">'+j+'</text>';
 }
 for(let j=0;j<=12;j++){
  marks+=line('M16 '+(149-12*j)+'h96',!j);
  if(j&&j%2===0)marks+='<text x="7" y="'+(153-12*j)+'">'+j+'</text>';
 }
 return '<svg viewBox="0 0 118 166" aria-label="Working grid" text-anchor="middle" font-size="10" fill="#163650">'+marks+'</svg>';
}
function revisionPage(items){
 const blocks=items.map(q=>{
  const grid=q.letter==='d'?revisionGrid():'';
  const rules='<div class="hwRules">'+'<i></i>'.repeat(q.pic?4:q.letter==='c'?6:4)+'</div>';
  return '<div class="paperItem hwTask hw'+q.letter+'" data-ref="'+q.id+'"><div class="hwPrompt"><span class="paperLabel">'+q.label+'</span><span class="taskText">'+questionText(q)+'</span></div>'+
   (q.pic?'<img src="'+q.pic+'" alt="Graph '+q.letter+'">':'')+'<div class="hwWork">'+grid+rules+'</div></div>';
 }).join('');
 return '<div class="hwGrid">'+blocks+'</div>';
}
function practicePaper(num){
 const items=booklet.sheets.get(num),s=items[0].set,hw=s===47;
 let halvesHtml;
 if(s===10)halvesHtml='<div class="bookHalf single" data-half="0"><div class="segmentCanvas">'+overview(s)+'</div>'+printGrid(items,1)+'</div>';
 else if(s===18)halvesHtml='<div class="bookHalf single" data-half="0"><p class="directions">'+direction(items[0])+'</p>'+matchGrids(items)+answerGrid(18)+'</div>';
 else halvesHtml=splitItems(items).map((qs,j)=>'<div class="bookHalf '+(j?'lower':'upper')+'" data-half="'+j+'">'+(hw?revisionPage(qs):printSection(qs,s,j))+'</div>').join('');
 return (hw?'<div class="tear"><span>Tear here</span></div><div class="identity"><span>Name</span><span>Class <b class="classField"></b></span><span>Date</span></div>':'')+'<div class="printSet ps'+s+'" data-set="'+s+'">'+halvesHtml+'</div>';
}
function paperMarkup(p,t,html,heading,kind){
 return '<section class="paper '+kind+'" id="book-page-'+p+'"><div class="paperhead">Shell &nbsp; / &nbsp; Graphs<span>'+heading+' &nbsp; · &nbsp; Page '+p+'</span></div><h2>'+t+'</h2><div class="paperbody">'+html+'</div><div class="paperfoot">Equation of a line <span>'+p+'</span></div></section>';
}
function worksheet(num){
 const s=booklet.sheets.get(num)[0].set,hw=s===47;
 return paperMarkup(num,hw?'<span class="revisionTitle">'+tasks[s][0]+'</span>':tasks[s][0],practicePaper(num),hw?'Homework':'YOU DO',hw?'hwk':'practicePage');
}
function composeBook(){
 const pages=[];
 let cursor=0;
 function put(t,html,heading='Notes',kind=''){
  const p=++cursor;
  if(p===1){pages.push(paperMarkup(p,t,html,heading,kind));return}
  if(!booklet.theory.includes(p))throw Error('Notes out of order');
  pages.push(paperMarkup(p,t,html,'Theory','theoryPage '+kind));
  pages.push(continuation(booklet.theory.indexOf(p)));
  while(booklet.sheets.has(cursor+1))pages.push(worksheet(++cursor));
 }
 put('Equation of a line',contents(),'Contents','front');
 const ruled=k=>'<div class="lines">'+'<div></div>'.repeat(k)+'</div>';
 const row=(text,a,space=4)=>'<div class="note"><div>'+inline(text)+ruled(space)+'</div>'+fig(a)+'</div>';
 {

  put(periods[0],'<p>'+intro+'</p><div class="deltaNote">'+math('m='+ratio)+'<span>'+inline(change)+'</span></div>'+ruled(1)+'<div class="gradExamples">'+notes[0].map((a,i)=>'<div><p>'+inline('Eg '+(i+1)+': '+statement(0,i,a).replace('of the graph ','<br>of the graph '))+'</p>'+fig(a)+ruled(2)+'</div>').join('')+'</div><p>'+inline('…eg for $y=5x+8$, the gradient is ________.')+'</p>'+ruled(3),'Notes','gradientNotes');
  put(periods[1],'<p>'+inline(intercept)+'</p>'+notes[1].map((a,i)=>row('Eg '+(i+1)+': '+statement(1,i,a)+'<br>$y$-intercept = ',a,2)).join('')+'<p>'+inline('…eg for $y=5x+8$, the $y$-intercept is ________.')+'</p>'+ruled(3),'Notes','interceptNotes');
  put(periods[2],'<p>'+inline('$y=mx+c$ &nbsp; where $m$ is the gradient and $(0,c)$ is the point on the $y$-axis.')+'</p>'+ruled(4)+'<p>Eg 1: Find the equation of the lines that have...</p>'+notes[2].map(([m,c],i)=>'<p class="pRow">'+inline('('+('abcde'[i])+') &nbsp; gradient $'+m+'$, $y$-intercept $'+c+'$')+'</p>').join(''),'Notes','equationNotes');
  put(periods[3],'<p>'+math('m='+ratio)+' &nbsp; &nbsp; '+inline('Use $x=0$ for the $y$-intercept and $y=0$ for the $x$-intercept.')+'</p>'+notes[3].map((a,i)=>row('Eg '+(i+2)+': '+statement(3,i,a),a)).join('')+printMethod(3,0,true),'Notes','graphNotes');
 }

 if(pages.length!==printLabels.length)throw Error('Unexpected pagination');
 $('#printbook').innerHTML=pages.join('');imprint();
}
window.addEventListener('beforeprint',()=>{if(!$('#printbook').children.length)composeBook()});
openPreview();
