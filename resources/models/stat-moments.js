import {chart,control,discrete,fair} from './stat-tools.js';

const rate=(key='p',p=.15)=>control('Trial '+key,p,.01,.99,.01);
function unknown(xs,ps,letters='ab'){
 const points=ps.map(v=>String(v).replace(/[abcpq]/g,k=>'@'+(1+letters.indexOf(k))));
 const model=discrete(xs,points,Array.from(letters,k=>rate(k)),'Unknown probabilities',
  'Match the total mass and the stated moments together. The weighted sums are expectations only when the mass is one.');
 const total=d=>points.map((v,i)=>'('+v+')*('+xs[i]+')^'+d).join('+');
 model.readouts.push(['First weighted sum',total(1)],['Second weighted sum',total(2)]);
 return model;
}
function coding(mean,variance,a,b){
 return chart('Coding moments',[control('Multiplier',a,-10,55,.1),control('Shift',b,-20,160,.5)],
  [mean-3*Math.sqrt(variance),mean+3*Math.sqrt(variance),a*mean+b-4*Math.abs(a)*Math.sqrt(variance),a*mean+b+4*Math.abs(a)*Math.sqrt(variance)],
  ['f(x)=@0*x+@1','x='+mean], [['Transformed mean','f('+mean+')'],['Transformed variance','@0^2*'+variance]],
  'Compare the effects of scaling and translating the original variable.');
}
function first(n){
 switch(n){
 case 2:case 14:case 15:return fair(6);
 case 3:return [fair(6),discrete([1,2,3,4,5,6],[9,11,10,8,12,10].map(v=>v/60),[],'Observed relative frequencies')];
 case 4:return [discrete([1,2,3],[.1,.6,.3]),discrete([4,6,8],[.5,.25,.25]),discrete([10,20,30],[.25,.5,.25])];
 case 5:return unknown([1,2,3,4,5],[.1,'p',.3,'q',.2],'pq');
 case 6:return unknown([1,2,3,4,5,6],['a','a','a','b','b',.3]);
 case 7:return [[1,2,3],[2,4,6],[1,4,9]].map(x=>discrete(x,[.1,.4,.5]));
 case 8:return discrete([-2,0,1],[.3,.6,.1]);
 case 9:return unknown([1,2,3,4,5],[.1,'a','b',.2,.1]);
 case 10:return unknown([-2,-1,1,2],[.1,'a','b','c'],'abc');
 case 11:return unknown([-2,-1,0,5],['3*a','2*a','a','b']);
 case 12:return unknown([1,2,3,4,5,6],[1/8,1/8,1/8,1/8,'a','b']);
 case 13:return chart('Expected payout',[control('Smaller prize',1,0,5,.01)],[-1,6,0,3],
  ['f(x)=5/6+2*x/6','y=1','P=(@0,f(@0))'],[['Expected payout','f(@0)']],'Compare the expected payout with the entry cost.');
 case 16:return discrete([1,2,3],[.1,.5,.4]);
 case 17:return unknown([-1,0,1,2,3],[1/5,'a',.1,'a',1/5],'a');
 case 18:return discrete([0,1,2,3],[.4,.3,.2,.1]);
 case 19:return discrete([1,2,3],[.5,.25,.25]);
 case 20:return unknown([1,2,3],['a','b','a']);
 case 21:return coding(1.5,.2,3,-10);
 case 22:return [[4,1],[-1,1],[4,0],[1,1],[3,2],[.5,-.5]].map(([a,b])=>chart('Linear transformation',[control('Trial mean',0,-5,5,.1),control('Trial variance',1,0,10,.1)],
  [-5,5,-20,20],['f(x)='+a+'*x+('+b+')','P=(@0,f(@0))'],[['Mean','f(@0)'],['Variance','('+a+')^2*@1']]));
 case 23:return discrete([30,60],[.2,.8]);
 case 24:return discrete([0,1,2,3],[4/16,6/16,4/16,2/16]);
 case 25:return coding(5.1,2.5,50,150);
 case 26:return unknown([-2,-1,0,1,2],[.3,'a',.25,'b','c'],'abc');
 case 27:return unknown([90,180,270],['a','b',.3]);
 case 28:return unknown([1,2,3,4,5,6],['a','a','a','b','b','c'],'abc');
 }
}
function pgf(f,params=[],g){
 const commands=['f(x)='+f,'P=(@0,f(@0))'];
 if(g)commands.push('g(x)='+g,'Q=(@0,g(@0))');
 return chart(g?'Independent variables':'Generating function',[control('Input t',.5,0,1,.01),...params],[-.1,1.1,-.1,1.35],
  commands,[['G(1)','f(1)'],['G(t)','f(@0)'],...g?[['Product','f(@0)*g(@0)']]:[]],
  g?'Use t on the horizontal axis. Reveal the product for the sum.':'Read the horizontal coordinate as t. Compare the slope at one with the first moment.',
  g?['h(x)=f(x)*g(x)']:['a=Tangent((1,f(1)),f)']);
}
function generating(n){
 const k=[rate('k',.1)];
 const formula={
  2:['.3+.2*x+.5*x^2','.2+.8*x','(x+x^3+x^5)/3','.1+.9*x^2'],
  4:['.3+.2*x+.5*x^2'],5:['(6+10*x+8*x^2+6*x^3+4*x^4+2*x^5)/36'],
  8:['(.4+.6*x)^3','(.8+.2*x)^4','(.5+.5*x)^8','(.1+.9*x)^2'],
  9:['exp(1.1*(x-1))'],10:['x/(4-3*x)'],12:['exp(.3*(x-1))'],13:['.35*x/(1-.65*x)'],
  14:['(.2+.8*x)^4'],15:['exp(3.5*(x-1))'],16:['.7*x/(1-.3*x)'],
  24:['x^2*(2+x)^4/81'],25:['9/(4-x)^2'],26:['exp(x^2-1)'],27:['x/(6-5*x)'],28:['exp(4*(x-1))'],
  31:['(11*x+9*x^2+7*x^3+5*x^4+3*x^5+x^6)/36'],34:['(2+x)/3','x*(2+x^2)/3']
 }[n];
 if(formula)return formula.map(f=>pgf(f));
 const factors={
  3:['(.5+.5*x)','(.5+.5*x)'],32:['(.5+.5*x)','(.5+.5*x)'],33:['.5+.5*x','1/3+x/2+x^2/6'],
  35:['(1+x)^2/4','(2+3*x)^2/25'],36:['exp(1.3*(x-1))','exp(2.4*(x-1))'],
  37:['x/(6-5*x)','(x/(10-9*x))^2'],39:['4/(3-x)^2','x/(3-2*x)^3'],40:['(.7+.3*x)^5','(.6+.4*x)^5']
 }[n];
 if(factors)return pgf(factors[0],[],factors[1]);
 switch(n){
 case 6:return pgf('@1*(2+x+x^2)^2',k);
 case 7:return pgf('@1*(1+2*x+2*x^2)^2',k);
 case 11:return pgf('(@1*x/(1-(1-@1)*x))^@2',[rate(),control('Successes r',2,1,10)]);
 case 17:return pgf('(1-@1+@1*x)^@2',[rate(),control('Trials n',3,1,20)]);
 case 18:case 21:return pgf('exp(@1*(x-1))',[control('Rate',1,.1,10,.1)]);
 case 19:return pgf('@1*x/(1-(1-@1)*x)',[rate()]);
 case 20:case 22:return pgf('@1+@2*x+@3*x^2+(1-@1-@2-@3)*x^3',[.1,.2,.3].map((v,i)=>control('Trial p('+i+')',v,0,.33,.01)));
 case 23:return [pgf('(9+x^2)^5/100000'),pgf('@1+@2*x+@3*x^2',[rate('a'),rate('b'),rate('c')])];
 case 29:return pgf('@1*x/(@2-x^2)',[control('Trial a',1,.1,10,.1),control('Trial b',3,1.1,12,.1)]);
 case 30:return pgf('@1*(1+x)^4',k);
 case 38:return pgf('@1*(1+2*x)^3',k);
 case 41:return pgf('x/6+x^2/6+@1*x^3',k);
 }
}
export function momentModels(group,n){
 if(group==='f1')return first(n);
 if(group==='f7')return generating(n);
}
