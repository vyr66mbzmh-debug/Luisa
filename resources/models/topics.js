import {study} from './studies.js';

// The fallback is a labelled illustration. It never substitutes invented
// dimensions into the question, and it never reads answer layers.
const chapters={
 'p1':'powers quadratic line quadratic line cartesian fraction expansion wave wave vectors tangent integral exponential',
 'pure-y2':'fraction quadratic sequence expansion wave wave wave parametric tangent tangent integral vectors',
 'stats-y1':'data data histogram regression events binomial binomial',
 'stats-y2':'regression events normal',
 'mech-y1':'- - - - - - - motion motion forces motion',
 'mech-y2':'- - - moments forces projectile forces motion',
 'core-pure-1':'complex complex sequence quadratic integral matrix matrix sequence vectors',
 'core-pure-2':'complex sequence integral integral polar hyperbolic exponential exponential',
 'fm1':'impulse energy spring impulse impulse',
 'fs1':'binomial poisson geometric poisson normal chisq pgf binomial'
};
const subjects={
 '9-9':'powers','9-11':'right','9-13':'right','9-15':'quadratic','9-19':'line','9-21':'line','9-23':'triangle','9-26':'sequence','9-31':'ratio','9-33':'bearing','9-36':'fraction','9-40':'factors','9-42':'quadratic','9-45':'matrix','9-47':'sector','9-50':'line','9-53':'scale','9-55':'sets','9-58':'events','9-60':'rectangle','9-65':'points',
 '10-7':'line','10-9':'right','10-11':'direct','10-14':'solid','10-16':'percent','10-19':'data','10-21':'quadratic','10-26':'histogram','10-28':'sets','10-31':'fraction','10-33':'root','10-37':'bounds','10-39':'direct','10-41':'quadratic','10-45':'data','10-48':'line','10-52':'line','10-55':'sequence','10-58':'quadratic','10-62':'events',
 '11-9':'triangle','11-11':'line','11-13':'quadratic','11-14':'fraction','11-15':'quadratic','11-16':'line','11-23':'tangent','11-28':'circle','11-30':'motion','11-32':'bisector','11-36':'quadratic','11-38':'quadratic','11-41':'vectors','11-43':'sequence','11-47':'quadratic','11-50':'triangle','11-53':'data','11-56':'quadratic','11-59':'vectors',
 'fm-10-41':'powers','fm-10-28':'events','fm-10-62':'cartesian','fm-10-21':'expansion','fm-11-14':'line','fm-11-15':'line','fm-11-16':'fraction','fm-11-17':'line','fm-11-18':'matrix','fm-11-29':'circle','fm-11-37':'quadratic','fm-11-38':'wave','fm-11-44':'wave'
};
export function chapter(slide){
 const m=slide.id?.match(/^(.+?)-c(\d+)/);
 if(!m&&/^moments-/.test(slide.id))return 'moments';
 if(!m&&/^fs1-/.test(slide.id))return chapters.fs1.split(' ')[slide.chapter-1];
 if(!m&&/^\d[A-Z]-/.test(slide.id))return chapters.fm1.split(' ')[slide.chapter-1];
 return m&&chapters[m[1]]?.split(' ')[Number(m[2])-1]
}
function topic(title){
 const rules=[
  [/negative indices|index laws/i,'powers'],[/bisect|\bloci\b|locus|compass|construction/i,'bisector'],[/histogram|frequency density/i,'histogram'],
  [/perpendicular.*line|parallel.*line|gradient.*line/i,'line'],[/area.*sector/i,'sector'],[/conditional probability|tree diagram/i,'bag'],[/negative number|negatives\b/i,'arithmetic'],
  [/venn|set notation|set language|universal set/i,'sets'],[/histogram/i,'histogram'],[/sequence|nth term/i,'sequence'],[/rounding|bounds|error interval|truncat/i,'bounds'],[/surds|rationalis|square root/i,'root'],
  [/polygon|quadrilateral/i,'polygon'],[/right.angled|pythagoras|trig ratio/i,'right'],
  [/similar|scale drawing/i,'scale'],[/order of operation/i,'arithmetic'],[/^decimal|mixed number|operations with/i,'fraction'],
  [/^linear |straight line|solving.*step/i,'line'],[/^area and perimeter|area of.*(?:rectangle|parallelogram)|perimeter of 2d/i,'rectangle'],
  [/distance.time|speed.time|velocity.time/i,'motion'],[/currency/i,'direct'],[/translations?/i,'vectors'],
  [/volume of a cylinder|area of a cylinder/i,'cylinder'],[/surface area|volume|3d shapes/i,'solid'],[/prime factor|multiples|HCF|LCM/i,'factors'],[/gradient of.*curve|differentiat|calculus/i,'tangent'],[/integrat/i,'integral'],
  [/vectors?/i,'vectors'],[/circle theorem|circle propert|cyclic quadrilateral/i,'circle'],[/sector|arc length|perimeter|mensuration/i,'sector'],
  [/bearings?/i,'bearing'],[/pythagoras|right.angled/i,'right'],[/cosine rule|sine rule|area of a triangle/i,'triangle'],[/trig graphs|trigonomet|sine|cosine/i,'wave'],
  [/similar|scale factor/i,'scale'],[/matri|transformations?$/i,'matrix'],[/histogram/i,'histogram'],[/scatter|regression/i,'regression'],
  [/probability|independent event/i,'events'],[/venn|set notation|set language|construction/i,'sets'],[/averag|statisti|data|mean|median/i,'data'],
  [/sequence|arithmetic series|nth term/i,'sequence'],[/indices|powers|standard form/i,'powers'],[/percentage|profit/i,'percent'],[/ratio\b/i,'ratio'],
  [/inverse proportion/i,'inverse'],[/proportion|compound measures|speed/i,'direct'],[/quadratic|factoris|algebraic|expressions|function|harder graphs/i,'quadratic'],
  [/line|equation|formula|inequalit/i,'line'],[/coordinate|accuracy/i,'points'],[/decimal|fraction/i,'fraction'],[/geometr|angle/i,'triangle']
 ];
 return rules.find(([r])=>r.test(title))?.[1];
}
function illustration(type){
 switch(type){
 case 'matrix':return {kind:'matrix',m:[0,-1,1,0],shape:[[0,0],[2,0],[2,1],[0,1]],labels:'OABC',desc:'Rotate a rectangle'};
 case 'histogram':return {kind:'histogram',bins:[[0,2,6],[2,6,8],[6,7,4]],desc:'Unequal class widths'};
 case 'wave':return {kind:'wave',wave:'sin',degrees:true,desc:'Sine graph'};
 case 'cylinder':return {kind:'solid',name:'Cylinder',dims:[3,5],desc:'Cylinder'};
 case 'solid':return {kind:'solid',name:'Cuboid',dims:[3,4,5],desc:'Cuboid'};
 case 'circle':return {kind:'circle',type:'centre',value:110,desc:'Angle at the centre'};
 case 'right':case 'triangle':return {kind:'triangle',sides:[3,4,type==='right'?90:55],desc:type==='right'?'Right-angled triangle':'Included angle'};
 case 'line':case 'quadratic':return {abc:type==='line'?[0,2,-1]:[1,1,-6],v:'x',linear:type==='line',desc:type==='line'?'Gradient and intercept':'Quadratic graph'};
 case 'binomial':case 'normal':case 'poisson':{
  const [law,params,desc]=({normal:['N',[5,1],'Normal'],poisson:['Po',[4,0],'Poisson'],binomial:['B',[10,.5],'Binomial']})[type];
  return {kind:'distribution',type:law,params,desc:desc+' distribution'}
 }
 case 'energy':return {kind:'energy',mass:2,speed:3,desc:'Kinetic energy'};
 case 'impulse':return {kind:'impulse',force:5,duration:3,desc:'Impulse'};
 case 'points':return study('points',[1,3,4,5]);
 default:return study(type);
 }
}
export function example(label,context,base,idx){
 // A short slide title can use a term in a different sense, for example
 // estimating a histogram frequency or choosing a trigonometric ratio.
 const lesson=base?.replace(/^fm-/,'');
 const priorities={
  'fm-10-28':'counting',
  'fm-10-41':/completing the square/i.test(context)?'quadratic':/exponential|equal steps/i.test(context)?'exponential':'powers',
  '10-11':/tiles|lengths, areas and volumes/i.test(context)?'solid':'direct',
  '9-9':/prime factors|splitting/i.test(context)?'factors':'powers',
  '9-23':/parallel lines|sliding angle/i.test(context)?'angles':
   /trapezium/i.test(context)?'trapezium':/perimeter and area|cut, slide and halve/i.test(context)?'rectangle':
   /build a prism/i.test(context)?'solid':/moves preserve/i.test(context)?'matrix':null,
  '10-19':'data','10-45':'data','11-53':/histogram|density|area as a count/i.test(context)?'histogram':'data',
  '11-32':/triangle/i.test(context)?'triangle':'bisector','fm-11-28':'sector','fm-11-43':'sequence',
  '11-56':'quadratic','10-58':'quadratic','9-60':'rectangle',
  '9-13':'right','10-9':/bearing/i.test(context)?'bearing':'right',
  '10-26':'histogram','10-28':'sets','11-23':'tangent','11-28':'circle',
  '11-30':'motion','11-41':'vectors','fm-11-38':'wave','fm-11-44':'wave',
  '10-62':/tree|replacement/i.test(context)?'bag':'sets','fm-10-62':'cartesian','fm-10-21':'expansion',
  '11-9':/bearing/i.test(context)?'bearing':'triangle'
 };
 // Worksheet titles take precedence over the wider topic, especially in mixed practice.
 const specific=[
  [/alternate segment|circle.*tangents/i,'tangent'],[/same segment/i,'same'],[/angle.*semi.?circle/i,'diameter'],[/cyclic|circle.*quadrilateral/i,'cyclic']
 ].find(([r])=>r.test(context));
 if(specific)return [{label,idx,kind:'circle',type:specific[1],value:45,desc:'Compare the angles',route:'Teaching example'}];
 const detail=[
  [/angles in parallel|angles on a straight|angles around|angle rules/i,'angles'],
  [/parallel and perpendicular|equations of .*lines|midpoints|dividing a line/i,'gradient'],
  [/reflection|rotation|line symmetry|enlargement/i,'matrix'],
  [/percentage change|percentage multiplier/i,'percent'],[/similar shape/i,'scale'],
  [/right.angled|pythagoras|hypotenuse|using trigonometry/i,'right'],
  [/density mass|compound measures/i,'direct'],[/reciprocal graphs/i,'inverse'],
  [/differentiation|stationary points/i,'tangent'],[/non.linear/i,'quadratic'],
  [/area.*parallelogram/i,'rectangle'],[/areas? of a? ?triangle/i,'triangle'],
  [/binomial expansion/i,'expansion'],[/circle equation|equation of a (?:tangent to a )?circle/i,'cartesian'],
  [/trigonometr.*graph|sine graph|cosine graph|tangent graph/i,'wave'],
  [/conversion of units|converting units/i,'direct']
 ].find(([r])=>r.test(context));
 const type=detail?.[1]||priorities[base]||priorities[lesson]||topic(context)||subjects[base]||subjects[lesson]||base;
 if(type==='quadratic'&&/cubic graph/i.test(context))return [{kind:'curve',source:'y=x^3',desc:'Cubic graph',label,idx,route:'Teaching example'}];
 if(!type||type==='-'||/^\D*\d+-\d+$/.test(type))return [];
 return [{label,idx,...illustration(type),route:'Teaching example'}]
}
export function supplied(text,label,idx){
 const src=String(text||'').split('<svg')[0].replace(/\\(?:left|right|,|!|;|:| )/g,'').replace(/−/g,'-');
 const result=[];
 const add=(type,v,desc)=>result.push({...study(type,v),label,idx,desc});
 for(const [,x,y] of src.matchAll(/\\begin\{(?:p|b)matrix\}\s*(-?\d+(?:\.\d+)?)\s*\\\\\s*(-?\d+(?:\.\d+)?)\s*\\end\{(?:p|b)matrix\}/g))
  add('vectors',[+x,+y],'Vector ('+x+', '+y+')');
 // Restrict extraction to named mathematical pairs. TeX drawing commands
 // contain positions, offsets and node sizes unrelated to the exercise.
 const pairs=[...src.matchAll(/(?:^|[^\w\\])([A-Z])\s*=?\s*\(\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*\)/g)];
 const names=pairs.map(m=>m[1]).join('');
 if(names&&names.length<=8&&new Set(names).size===names.length&&!/tikz|\\(?:draw|node|path|coordinate|begin|end|sim|operatorname)|probability|distribution|[+]\s*\(/i.test(src)){
  add('points',pairs.flatMap(m=>[+m[2],+m[3]]),'Given coordinates');
  result.at(-1).labels=names;
 }
 const pct=src.match(/(\d+(?:\.\d+)?)\\?%\s*\$?\s*of\s*\$?£?(\d+(?:\.\d+)?)(?![\d,])/i);
 if(pct&&+pct[2]>0)add('percent',[+pct[1],+pct[2]],'Percentage of a quantity');
 const seq=src.replace(/\\q+uad/g,',').match(/(?:^|[^\d.])(-?\d+)\s*,\s*(-?\d+)\s*,\s*(-?\d+)\s*,\s*(-?\d+)(?![\d.])/);
 if(seq&&/(?:sequence|terms?|progression|\\ldots|\\dots|…|\.{3})/i.test(src)&&!/(?:\\[{}]|\\in\b|\\cup|\\cap|universal set|venn)/i.test(src)&&seq[2]-seq[1]===seq[3]-seq[2]&&seq[3]-seq[2]===seq[4]-seq[3])add('sequence',[+seq[1],seq[2]-seq[1],4],'Arithmetic sequence');
 for(const item of result)if(item.type==='sequence')item.concealed=true;
 return result;
}
