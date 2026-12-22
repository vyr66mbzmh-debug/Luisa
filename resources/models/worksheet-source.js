import {worksheetGraphs} from "./worksheet-graphs.js";
import {worksheetLines} from "./worksheet-lines.js";
import {worksheetPatterns} from "./worksheet-patterns.js";
import {worksheetQuadratics} from "./worksheet-quadratics.js";
import {worksheetEquations} from "./worksheet-equations.js";
import {worksheetSubstitution} from "./worksheet-substitution.js";
import {worksheetSurds} from "./worksheet-surds.js";
import {worksheetPrecision} from "./worksheet-precision.js";
import {worksheetOperations} from "./worksheet-operations.js";
import {worksheetDecimals} from "./worksheet-decimals.js";
import {worksheetGrids} from "./worksheet-grids.js";
import {worksheetFurther} from "./worksheet-further.js";
import {worksheetExclusive} from "./worksheet-exclusive.js";
import {worksheetTrees} from "./worksheet-trees.js";
import {worksheetTwoWay} from "./worksheet-two-way.js";
import {worksheetTallies} from "./worksheet-tallies.js";
import {worksheetAverages} from "./worksheet-averages.js";
import {worksheetFrequency} from "./worksheet-frequency.js";
import {worksheetLinked} from "./worksheet-linked.js";
import {worksheetCrossings} from "./worksheet-crossings.js";
import {worksheetWireframe} from "./worksheet-wireframe.js";
import {worksheetJourneys} from "./worksheet-journeys.js";
import {worksheetArcs} from "./worksheet-arcs.js";
import {worksheetBoundaries} from "./worksheet-boundaries.js";
import {worksheetCurved} from "./worksheet-curved.js";
import {worksheetPrisms} from "./worksheet-prisms.js";
import {worksheetInverse} from "./worksheet-inverse.js";
import {worksheetMultistep} from "./worksheet-multistep.js";
import {worksheetSections} from "./worksheet-sections.js";
import {worksheetPythagoras} from "./worksheet-pythagoras.js";
import {worksheetSimilarity} from "./worksheet-similarity.js";
import {worksheetBearings} from "./worksheet-bearings.js";
import {worksheetCompass} from "./worksheet-compass.js";
import {worksheetSymmetry} from "./worksheet-symmetry.js";
import {worksheetFunctions} from "./worksheet-functions.js";
import {worksheetIntegers} from "./worksheet-integers.js";
import {worksheetRevision} from "./worksheet-revision.js";
import {worksheetProof} from "./worksheet-proof.js";
import {worksheetPolygons} from "./worksheet-polygons.js";
import {worksheetCircles} from "./worksheet-circles.js";
import {worksheetVectors} from "./worksheet-vectors.js";
import {worksheetRates} from "./worksheet-rates.js";
import {worksheetSets} from "./worksheet-sets.js";
import {worksheetNumber} from "./worksheet-number.js";
import {worksheetSequence} from "./worksheet-sequences.js";
import {worksheetMatrix} from "./worksheet-matrix.js";
import {worksheetAngles} from "./worksheet-angles.js";
import {worksheetDiscrete} from "./worksheet-discrete.js";
import {worksheetExtras} from "./worksheet-extras.js";
import {worksheetMeasures} from "./worksheet-measures.js";
import {worksheetTransform} from "./worksheet-transform.js";
// Exact worksheet lookup. Main and additional practice can reuse the same
// sheet. Neither the topic nor a slide title identifies a question.
import {worksheetData} from './worksheet-data.js';
import {worksheetTriangle} from './worksheet-triangles.js';
import {worksheetAlgebra} from './worksheet-algebra.js';
import {inputs} from './inputs.js';
import {study} from './studies.js';

export function worksheetPrompt(ig,t){
 const sheet=ig.s.p.sheet.replace(/\.svg$/,'');
 return worksheetData[sheet]?.[t.idx]||'';
}
const span=(name,x,integer=false)=>{
 const step=integer?1:+('1e-'+Math.max(1,(String(x).split('.')[1]||'').length));
 return [name,x,Math.min(-10,2*x),Math.max(10,2*x),step];
};
const positive=(name,x,integer=false)=>{
 const row=span(name,x,integer);row[2]=row[4];return row;
};

function numbers(id,idx,src){
 let m=src.match(/^([\d.]+)\s*(mm|cm|m|km|g|kg|minutes|hours|seconds) (?:to|into) (mm|cm|m|km|g|kg|minutes|hours|seconds)$/);
 if(m){
  const [,value,from,to]=m;
  const units={mm:1,cm:10,m:1000,km:1000000,g:1,kg:1000,minutes:60,seconds:1,hours:3600};
  return study('conversion',[+value],{scale:units[from]/units[to],desc:from+' → '+to,controls:[from],to});
 }
 if(id==='3.10.27'&&(m=src.match(/^([\d.]+) (cm|m|km) ; 1 cm to (\d+) (km|m)$/))){
  const [,n,u,f,r]=m;
  const scale=u==='cm'?+f:(u==='km'&&r==='m'?1000:1)/f;
  const to=u==='cm'?r:'cm';
  return study('conversion',[+n],{scale,desc:'Map scale · '+u+' → '+to,controls:[u],to});
 }
 m=src.match(/^([\d.]+) to (\d+) (significant figure|decimal place)s?$/);
 if(m&&id!=='1.9.08'){
  const value=+m[1],unit=10**(m[3]==='significant figure'?1+Math.floor(Math.log10(value))-Number(m[2]):-Number(m[2]));
  return study('rounding',[value],{unit,desc:'Nearest '+Number(unit.toPrecision(6))});
 }
 if(id==='1.9.13'){
  m=src.match(/^([\d.]+) (cm|g|m) to (?:the nearest (?:(\d+) )?\2|(\d+) (significant figure|decimal place)s?)$/);
  if(m){
   const x=+m[1],unit=m[4]?10**(m[5]==='significant figure'?1+Math.floor(Math.log10(x))-m[4]:-m[4]):Number(m[3]||1);
   return study('bounds',[x,unit],{controls:['Value ('+m[2]+')','Unit ('+m[2]+')']});
  }
 }
 if(id==='1.2.08'){
  m=src.match(/^\((\d+)\/(\d+)\)$/);
  if(m)return study('fraction',[+m[1],+m[2]]);
  if(/^\d+(?:\.\d+)?%?$/.test(src)){
   const percent=src.endsWith('%'),from=percent?'Percentage':'Decimal',to=percent?'Decimal':'Percentage';
   return study('conversion',[parseFloat(src)],{scale:percent?.01:100,desc:from+' → '+to,controls:[from],to});
  }
 }
 if(id==='1.3.01'&&(m=src.match(/^([\d.]+)% (increase|decrease)$/))){
  const sign=m[2]==='increase'?'+':'-';
  return {kind:'construction',axes:true,desc:'Percentage '+m[2],params:[['Change (%)',+m[1],0,sign==='+'?250:100,.1]],
   commands:['A=(1,1)','B=(1,1'+sign+'@0/100)','f(x)=x','g(x)=x*(1'+sign+'@0/100)'],
   bounds:[-.5,4,-.25,3],readouts:[['Multiplier','1'+sign+'@0/100']],
   note:'Compare one original unit with the new amount. What changes when you move the percentage?'};
 }
 if(/^1\.4\./.test(id)){
  if(/^\d+$/.test(src)&&+src>1&&+src<=500&&['1.4.20','1.4.23'].includes(id))return study('factors',[+src]);
  if(/^\d+(?:, \d+)? and \d+$/.test(src)){
   const values=src.match(/\d+/g).map(Number),r=Math.max(...values)*1.1;
   return {kind:'construction',desc:'Common factors',axes:true,params:[...values.map((n,i)=>positive('Number '+(i+1),n,true)),['Trial divisor',1,1,Math.min(...values),1]],
    commands:values.map((n,i)=>'P_'+(i+1)+'=(@'+values.length+',@'+i+'/@'+values.length+')'),
    readouts:values.map((n,i)=>['Quotient '+(i+1),'@'+i+'/@'+values.length]),
    bounds:[-1,r,-1,r],note:'Try a divisor. Check whether every quotient is a whole number.'};
  }
 }
 if(id==='1.6.01'){
  m=src.match(/^(\d+)\^(2|3)$/);
  if(m)return study('powers',[+m[1],+m[2]]);
  m=src.match(/^√(\d+)$/);
  if(m)return study('root',[+m[1]]);
 }
 if(id==='3.5.12'&&/^\d+$/.test(src))return study('polygon',[+src]);
 if(id==='3.13.01'&&(m=src.match(/^\( *(-?[\d.]+) +(-?[\d.]+) *\)$/)))return study('vectors',[+m[1],+m[2]]);
}

function series(id,src){
 const sequence=id.startsWith('2.7.');
 if(!sequence&&!id.startsWith('4.1.'))return;
 const params=src.match(/a = (-?[\d.]+),? d = (-?[\d.]+),? (?:n = )?(\d+)/);
 if(params&&+params[3]<=100)return study('sequence',params.slice(1).map(Number));
 const m=src.match(/(?:^| )(-?\d+(?:\.\d+)?(?:,\s*-?\d+(?:\.\d+)?){2,})(?:,?\s*\.{2,}|$)/);
 if(!m)return;
 const data=m[1].split(',').map(Number);
 if(data.length>18)return;
 const lo=Math.min(0,...data),hi=Math.max(1,...data),pad=(hi-lo)*.1;
 const commands=data.map((x,i)=>'P_'+(i+1)+'=('+(i+1)+',@'+i+')');
 const readouts=sequence?data.slice(1,5).map((x,i)=>['Gap '+(i+1),'@'+(i+1)+'-@'+i]):
  [['Mean','('+data.map((x,i)=>'@'+i).join('+')+')/'+data.length]];
 return {kind:'construction',desc:sequence?'Plot the terms':'Explore the data',axes:true,independentAxes:true,
  params:data.map((x,i)=>span((sequence?'Term ':'Value ')+(i+1),x)),commands,readouts,
  bounds:[-1,data.length+1,lo-pad,hi+pad],note:sequence?'The horizontal coordinate is the term number. Change one term and compare successive gaps.':'Each point represents a printed observation. What happens to the mean if you move one point?'};
}

function proportion(id,src){
 if(!['2.9.01','2.9.07'].includes(id))return;
 const items=[...src.matchAll(/([a-zA-Z]) = (\d+(?:\.\d+)?)/g)].map(([,k,v])=>[k,+v]);
 if(items.length!==3)return;
 const [[a,x],[b,y],[letter,z]]=items,fx=letter===a?x:y,fy=letter===a?y:x,to=letter===a?b:a;
 const direct=id==='2.9.01',k=direct?fy/fx:fy*fx;
 const r=Math.max(fx,z,fy,direct?k*z:k/z)*1.2;
 return {kind:'construction',desc:direct?'Direct proportion':'Inverse proportion',axes:true,
  params:[positive(letter,fx),positive(to,fy),positive('New '+letter,z)],
  commands:['A=(@0,@1)','f(x)='+(direct?'@1*x/@0':'@1*@0/x'),'B=(@2,0)'],
  features:['C=(@2,f(@2))','s=Segment(B,C)'],readouts:[['New '+to,'f(@2)']],bounds:[-1,r,-1,r],
  note:'The horizontal coordinate represents '+letter+' and the vertical coordinate represents '+to+'. Locate the second input on the graph.'};
}

function charts(sheet,idx){
 const table={
  '2.11.06-1.svg':[['x^3+1',-2,2],['x^3-2*x^2-x+2',-2,3],['3-x+2*x^2-x^3',-2,3]],
  '2.11.07-1.svg':[['2/x',-4,4],['-5/x',-5,5],['10/x^2',-2,3]],
  '2.11.08-1.svg':[['x^2+2/x^2',.5,3.5],['x^3+3*x+2/x',.1,1.5],['x*(x/2-1/x^2)',-4,-.5]]
 };
 const row=table[sheet]?.[idx];
 if(!row)return;
 const [expr,a,b]=row;
 return {kind:'construction',desc:'Table of values',axes:true,params:[['x',a,a,b,.05]],commands:['f(x)='+expr,'P=(@0,0)','u: x=@0'],
  readouts:[['y','f(@0)']],bounds:[a-1,b+1,-12,22],
  note:'Move through the printed input range. At any gap, check whether the expression is defined.'};
}

// Keep authored constructions only when their data came from a matching
// printed prompt. In particular the first equation in a solution is not
// necessarily the equation set to the pupil.
function existing(sheet,t,previous){
 const exact=previous.filter(m=>m.idx===t.idx&&m.route!=='Teaching example');
 const row=inputs[sheet]?.[t.idx];
 return exact.filter(m=>{
  if(m.kind==='study'&&row&&m.type!=='sequence'){
   if(m.type==='points')return m.values.length>=4&&/^2\.10\./.test(sheet);
   if(m.type==='bearing')return !sheet.startsWith('3.12.10');
   return ['units','signed','factors','ratio','rounding'].includes(row[0]);
  }
  if(m.kind==='histogram')return /^4\.2\.21-/.test(sheet);
  if(m.kind==='solid')return /^3\.2\.(12|16|18|21|25)-/.test(sheet)&&!m.approx&&!m.impossible;
  if(m.kind==='matrix')return sheet==='7.5.05-1.svg';
  if(m.kind==='study'&&m.type==='index')return sheet==='1.6.21-1.svg';
  if(!m.kind&&m.route==='Table of values')return sheet.startsWith('2.11.01-');
  return false;
 });
}

export function worksheetSource(ig,t,previous=[]){
 const {id,sheet}=ig.s.p,idx=t.idx,src=worksheetPrompt(ig,t);
 const label=(t.colour?t.colour[0].toUpperCase()+t.colour.slice(1)+'  ':'')+t.label;
 const old=existing(sheet,t,previous);
 const m=
  worksheetGraphs(id,idx,sheet)||
  worksheetLines(id,idx)||
  worksheetPatterns(id,idx)||
  worksheetQuadratics(id,idx)||
  worksheetEquations(id,idx)||
  worksheetSubstitution(id,idx)||
  worksheetSurds(id,idx)||
  worksheetPrecision(id,idx)||
  worksheetOperations(id,idx)||
  worksheetDecimals(id,idx)||
  worksheetGrids(id,idx)||
  worksheetFurther(id,idx)||
  worksheetExclusive(id,idx)||
  worksheetTrees(id,idx)||
  worksheetTwoWay(id,idx)||
  worksheetTallies(id,idx)||
  worksheetAverages(id,idx,src)||
  worksheetFrequency(id,idx)||
  worksheetLinked(id,idx)||
  worksheetCrossings(id,idx)||
  worksheetWireframe(id,idx)||
  worksheetJourneys(id,idx)||
  worksheetArcs(id,idx)||
  worksheetBoundaries(id,idx)||
  worksheetCurved(id,idx)||
  worksheetPrisms(id,idx)||
  worksheetInverse(id,idx)||
  worksheetMultistep(id,idx)||
  worksheetSections(id,idx)||
  worksheetPythagoras(id,idx)||
  worksheetSimilarity(id,idx)||
  worksheetBearings(id,idx)||
  worksheetCompass(id,idx)||
  worksheetSymmetry(id,idx)||
  worksheetFunctions(id,idx)||
  worksheetIntegers(id,idx)||
  worksheetRevision(id,idx)||
  worksheetProof(id,idx)||
  worksheetPolygons(id,idx)||
  worksheetCircles(id,idx)||
  worksheetVectors(id,idx)||
  worksheetRates(id,idx)||
  worksheetSets(id,idx)||
  worksheetNumber(id,idx)||
  worksheetMatrix(id,idx)||
  worksheetSequence(id,idx,src)||
  worksheetAngles(id,idx)||
  worksheetDiscrete(id,idx)||
  worksheetExtras(id,idx,src)||
  worksheetMeasures(id,idx)||
  worksheetTransform(id,idx)||
  worksheetTriangle(id,idx)||
  charts(sheet,idx)||
  (id==='2.11.09'?{kind:'wave',wave:['sin','cos','tan'][idx],degrees:true,angle:0,desc:src}:null)||
  numbers(id,idx,src)||series(id,src)||proportion(id,src)||
  (old.length?null:worksheetAlgebra(id,idx,src));
 return m?[{...m,label,idx}]:old;
}
