import {otherTask} from "./further-diagrams.js";
import {arithmetic,graph} from './worksheet-algebra.js';
import {plain} from './expressions.js';
const model=(desc,params,commands,bounds,features=[],readouts=[],axes=false)=>({kind:'construction',desc,params,commands,bounds,features,readouts,axes,independentAxes:axes});
const number=(label,x)=>[label,x,Math.min(-10,x*2),Math.max(10,x*2),.1];
const whole=(label,x,max)=>[label,x,1,max,1];
const trace=(desc,rule,params,bounds,goal=null)=>model(desc,params,['f(x)='+rule,'P=(@0,f(@0))',...(goal===null?[]:['l: y='+goal])],bounds,['s=Segment((@0,0),P)'],[['Output','f(@0)']],true);
function count(ref){
 const ways=(name,values,expr,extra=[])=>{
  const params=values.map(([k,n,max=n*2])=>whole(k,n,max));
  const commands=values.map(([,v],i)=>'g'+i+'=Segment((0,'+i+'),(@'+i+','+i+'))');
  return model(name,params,commands,[-1,Math.max(...values.map(v=>v[1]))+2,-1,values.length+1],[],[['Ways',expr],...extra],true);
 };
 switch(ref){
  case 'E21.1':return ways('Upper-case strings',[['Letters',26,26],['Positions',3,6]],'@0^@1');
  case 'E21.2':return ways('Shirts and ties',[['Shirts',8],['Ties',6]],'@0*@1');
  case 'E21.3':{
   const commands=['O=(0,6)'];
   for(let i=0;i<3;i++){
    const x='ABC'[i];
    commands.push(x+'=(3,'+(4*i+2)+')','u'+i+'=Segment(O,'+x+')');
    for(let j=0;j<2;j++){
     const y='DEFGHI'[2*i+j],base=4*i+2*j+1;
     commands.push(y+'=(6,'+base+')','v'+y+'=Segment('+x+','+y+')');
     for(const k of [-1,1])commands.push('w'+y+(k+1)+'=Segment('+y+',(9,'+(base+k*.5)+'))');
    }
   }
   commands.push('P=(9,@0-0.5)');
   const m=model('Pancake choices',[whole('Path',1,12)],commands,[-1,11,-1,13],[],[['Outcomes','3*2*2']]);
   m.note='Read bottom to top at each fork. Apples, pears or bananas, then strawberries or raspberries, then sugar or maple syrup.';return m;
  }
  case 'E21.4':return ways('NNN LLL',[['Digits',10,10],['Letters',26,26]],'(@0*@1)^3',[['No repeats','@0*(@0-1)*(@0-2)*@1*(@1-1)*(@1-2)'],['First digit non-zero','(@0-1)*@0^2*@1^3']]);
  case 'E21.5':return model('Three different colours',[['Balls',6,3,10,1]],['A=(0,0)','B=(1,1/@0)','C=(2,y(B)/(@0-1))','D=(3,y(C)/(@0-2))','s=Polyline(A,B,C,D)'],[-.5,3.5,-.05,.4],[],[['Specified order','y(D)'],['Any order','6*y(D)']],true);
  case 'E21.6':return ways('Bench arrangements',[['People',5,10]],'@0!-1');
  case 'E21.7':return ways('Ordered selections',[['Available',10,10],['Selected',7,10]],'nPr(@0,@1)');
 }
}
function pairs(points,ratio){
 return points.map(([a,b,c,d],i)=>model('AB · '+(i+1),[number('A x',a),number('A y',b),number('B x',c),number('B y',d)],
  ['A=(@0,@1)','B=(@2,@3)','s=Segment(A,B)'],[-12,12,-10,12],['M=Midpoint(A,B)','l=PerpendicularBisector(A,B)',...(ratio?['C=A+3/5*(B-A)']:[])],
  [['Gradient','(@3-@1)/(@2-@0)'],['Perpendicular gradient','(@0-@2)/(@3-@1)'],['Distance','Distance(A,B)']],true));
}
function systems(rows){
 return rows.map((items,i)=>{
  const space=items.length===3;
  const coords=items.map(eq=>eq.replace(/[ap]/g,'x').replace(/[bq]/g,'y').replace(/xy/g,'x*y').replace(/(\d)([xyz])/g,'$1*$2'));
  const m=model('System '+(i+1),[number('Trial x',1),number('Trial y',1),...(space?[number('Slice z',0)]:[])],
    [...coords.map((eq,j)=>'abc'[j]+': '+eq.replace(/z/g,'@2')),'P=(@0,@1)'],[-10,10,-10,10],[],coords.map((eq,j)=>['Residual '+(j+1),eq.split('=').map(s=>'('+s.replace(/x/g,'@0').replace(/y/g,'@1').replace(/z/g,'@2')+')').join('-')]),true);
  m.note=(space?'Move the z slice until all three lines meet. ':'')+'At a solution all residuals are zero.';return m;
 });
}
function task(ref,t){
 if(ref.startsWith('E21.'))return count(ref);
 if(t.includes('largest angle of a triangle'))return trace('Sum of three angles','x+3*x+(x+20)',[whole('Smallest angle (°)',20,50)],[0,55,0,285],180);
 if(t.includes('24 tables'))return trace('Seats available','4*x+6*(24-x)',[['Four-seat tables',0,0,24,1]],[-2,26,85,152],114);
 if(t.includes("Lien is doing"))return trace('Class mean','(165*x+159*(30-x))/30',[['Boys',0,0,30,1]],[-2,32,158,166],162.2);
 if(t.includes('following simultaneous equations'))return systems([...t.matchAll(/\\sys\{([^{}]+)\}/g)].map(m=>m[1].split('\\\\').map(s=>s.trim())));
 if(t.includes('Abby, Ben'))return systems([['16x+40y+24z=36','24x+20y+12z=30','12x+10y+36z=30']]);
 switch(ref){
  case 'E22.1':return ['(3+3/4)-(2+2/3)','(1+2/5)*(2+1/3)','(3+3/5)/(2+2/3)'].map(s=>arithmetic(s));
  case 'E22.2':return model('Link the two ratios',[whole('Common multiplier',1,4)],['X=(2*3*@0,1)','Y=(5*3*@0,2)','Z=(4*5*@0,3)','a=Segment((0,1),X)','b=Segment((0,2),Y)','c=Segment((0,3),Z)'],[-2,85,0,4],[],[['x ÷ z','x(X)/x(Z)'],['2y ÷ 5z','2*x(Y)/(5*x(Z))'],['(x + 2y) ÷ y','x(X)/x(Y)+2']],true);
  case 'E22.4':return [arithmetic('230*(1+20/100)'),arithmetic('(800-680)/800*100')];
  case 'E23.1':return model("Pascal’s triangle",[whole('Rows',8,8)],Array.from({length:8},(_,i)=>Array.from({length:i+1},(_,j)=>'t'+i+j+'=If(@0>'+i+',Text(nCr('+i+','+j+'),('+(j*2-i)+','+(-i)+')))')).flat(),[-9,9,-9,2]);
  case 'E23.4':return model('Binomial terms',[['Index',0,0,6,1]],['P=(@0,6-2*@0)'],[-1,7,-7,7],[],[['Power of x','6-2*@0'],['Coefficient','nCr(6,@0)*2^(6-@0)*(-5)^@0']],true);
  case 'E20.1':return [...t.matchAll(/\$([^$]+)\$/g)].map(m=>arithmetic(plain(m[1])));
  case 'E03.6':return trace('Town population','40000*(1+@1/100)^x',[whole('Years',5,10),['Growth (%)',20,0,40,1]],[-.5,10,0,260000]);
  case 'E11.1':return pairs([[3,1,7,4],[-2,9,3,-1]],true);
  case 'E11.3':return model('Conditions on B',[number('B y',0)],['A=(3,1)','B=(6,@0)','C=(12,-2)','s=Segment(A,B)','t=Segment(B,C)'],[-1,15,-10,11],['l=Line(A,C)'],[['AB gradient','(@0-1)/3'],['AB','Distance(A,B)'],['BC','Distance(B,C)'],['Dot product','18+(@0-1)*(-2-@0)']],true);
  case 'E11.7':return pairs([[1,6,3,2],[8,-1,-2,3],[-5,2,7,-4],[-3,-5,5,1]]);
  case 'E11.10':return model('Rhombus OABD',[['Trial OD',3,1,7,.01]],['O=(0,0)','B=(6,4)','D=(@0,0)','A=B-(D-O)','p=Polygon(O,A,B,D)'],[-2,9,-1,6],['l=PerpendicularBisector(O,B)'],[['OA','Distance(O,A)'],['OD','@0']],true);
  case 'E11.11':return model('Division of AD',[whole('AE parts',1,5),whole('ED parts',2,5)],['A=(2,0)','B=(0,5)','D=Rotate(B,-90°,A)','C=B+(D-A)','p=Polygon(A,B,C,D)','E=A+@0/(@0+@1)*(D-A)','l=Line(B,E)'],[-2,10,-2,9],['F=Intersect(l,xAxis)'],[['Intercept','x(F)']],true);
  case 'E08.6':return [[3,9,17,27,39],[-2,4,14,28,46],[7,12,15,16,15]].map((a,i)=>model('Sequence '+(i+1),[number('Quadratic coefficient',0),number('Linear coefficient',0),number('Constant',0)],a.map((v,j)=>'ABCDE'[j]+'=('+(j+1)+','+v+')').concat('f(x)=@0*x^2+@1*x+@2'),[0,6,-6,50],[],[['First term','f(1)'],['Second difference','2*@0']],true));
  case 'E08.7':return ['(2*x+5)/(4*x-1)','(1-6*x)/(2*x+3)'].map((s,i)=>trace('Sequence '+(i+1),s,[whole('Term number',5,100)],[-5,105,-4,4]));
  case 'E08.9':return trace('Approach 3 from either side','3+@1/x',[whole('Term number',5,100),['Direction and scale',1,-2,2,.1]],[-1,30,0,6],3);
  case 'E22.9':return [...t.matchAll(/\$([^$]+)\$/g)].map(m=>graph(plain(m[1])));
  case 'E04.7':return trace('Rectangle area','x*(x+3)',[['Width',3,0,10,.1]],[-1,11,-5,140],40);
  case 'E04.8':return trace('Walk from D to B','x+sqrt((50-x)^2+20^2)',[['DE',10,0,50,.1]],[-1,51,50,72],60);
  case 'E05.3':return model('Remove a square',[['Length',7,3.1,10,.1],['Width',5,3.1,10,.1]],['p=Polygon((0,0),(@0,0),(@0,@1-3),(@0-3,@1-3),(@0-3,@1),(0,@1))'],[-1,12,-1,11],[],[['Area minus 15','Area(p)-15'],['Perimeter minus 20','2*(@0+@1)-20']]);
 }
}
export function furtherExercises(ref,label,text){
 if(!ref||!text.startsWith('\\item'))return [];
 const entry=task(ref,text)??otherTask(ref,text);
 if(!entry)return [];
 const items=[entry].flat();
 return items.flatMap((m,i)=>m?[{...m,label:items.length===1?label:label+' · '+(i+1)}]:[]);
}
