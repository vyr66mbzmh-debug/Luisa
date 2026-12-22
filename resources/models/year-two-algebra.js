import {model,plot,variable,integer} from './year-two-tools.js';
import {graph,arithmetic} from './worksheet-algebra.js';

function identity(eq){
 const m=graph(eq,{x:2.5});
 m.params[0][0]='Test x';
 for(const p of m.params.slice(1)){p[2]=-24;p[3]=24;p[4]=.1}
 m.note='Change the trial coefficients and test several inputs. The two curves must agree for every permitted x.';
 m.bounds=[-8,8,-15,20];return m;
}

const decompositions={
 25:'(6x-2)/((x-3)(x+1))=A/(x-3)+B/(x+1)',
 26:'(6x^2+5x-2)/(x(x-1)(2x+1))=A/x+B/(x-1)+C/(2x+1)',
 27:'(5x+3)/((2x-3)(x+2))=A/(2x-3)+B/(x+2)',
 31:['(2x+1)/(x+1)^2=A/(x+1)+B/(x+1)','(11x^2+14x+5)/((x+1)^2(2x+1))=A/(x+1)+B/(x+1)^2+C/(2x+1)'],
 32:'9x^2/((x-1)^2(2x+1))=A/(x-1)+B/(x-1)^2+C/(2x+1)',
 33:'(3x^2+x+1)/(x^2(x+1))=A/x+B/x^2+C/(x+1)',
 34:'(5x^2-2x-1)/(x^3-x^2)=C/x+D/x^2+E/(x-1)',
 36:'(x^2+5x-9)/(x+2)=Ax+B+C/(x+2)',
 38:'(3x^2-3x-2)/((x-1)(x-2))=A+B/(x-1)+C/(x-2)',
 39:'(9x^2+20x-10)/((x+2)(3x-1))=A+B/(x+2)+C/(3x-1)',
 40:'(2x^2-1)/(x^2+2x+1)=A+B/(x+1)+C/(x+1)^2',
 42:'(6x^3-7x^2+3)/(3x^2+x-10)=Ax+B+C/(3x-5)+D/(x+2)',
 43:'(3x^2+1)/((x+1)x^2)=A/(x+1)+(Bx+C)/x^2',
 44:'(3x^2+1)/(x(x+1)^2)=A/x+(Bx+C)/(x+1)^2'
};
function rational(power,n){
 return model('Test a rational candidate',[integer('Numerator',3,1,12),integer('Denominator',2,1,12)],
  ['f(x)=x^'+power,'u: y='+n,'P=(@0/@1,f(@0/@1))'],[0,4,0,12],
  'Compare the candidate power with the required integer. Use the divisibility of the numerator and denominator to complete the proof.',
  [['Numerator power','@0^'+power],['Required value',n+'*@1^'+power]],[],true);
}
function negation(name,a,b){
 return model(name,[integer(a,1,0,1),integer(b,1,0,1)],['A=(0,0)','B=(1,0)','C=(0,1)','D=(1,1)','P=(@0,@1)'],[-.4,1.4,-.4,1.4],
  'Use 1 for true and 0 for false. Which combination of truth values contradicts the claim?',
  [['Implication true','1-@0*(1-@1)'],['Contradiction','@0*(1-@1)']]);
}
function euclid(){
 return model('A proposed finite list of primes',[integer('Number of primes',3,1,6),integer('Test divisor',2,2,13)],
  ['a=Element({2,6,30,210,2310,30030},@0)','u: x=@1','P=(@1,a+1-@1*floor((a+1)/@1))'],[0,14,-1,14],
  'Start with the first few primes. Multiply them and add one. The height of P is the remainder after division by your chosen divisor.',
  [['Product','a'],['Product plus one','a+1'],['Remainder','y(P)']]);
}

export function algebra(n,q,label){
 if(decompositions[n])return [decompositions[n]].flat().map(identity);
 switch(n){
 case 2:if(q===3)return ['8*@0','@0-@1','3*@1','2*@0-5'].map(s=>model('Odd or even?',[integer('n',1,-8,8),integer('m',2,-8,8)],
  ['P=('+s+',0)','u=Sequence((2*j,0),j,-10,10)'],[-20,20,-4,4],'Compare the position of P with the even integers.',[['Value','x(P)']]));break;
 case 3:return [rational(2,5),graph('(3x+5)/(x^2+x-12)-2/(x-3)'),identity('(2+3x)/((x+3)(x-1))=A/(x+3)+B/(x-1)'),identity('(x^3+x^2+7)/(x-3)=Ax^2+Bx+C+D/(x-3)')];
 case 4:return model('Candidate greatest odd integer',[integer('n',2,-8,8)],['A=(2*@0+1,0)','u=Sequence((2*j+1,0),j,-10,10)'],[-20,21,-4,4],
  'A marks a proposed greatest odd integer. Test a different integer n and compare the next odd position.',[['Candidate','x(A)'],['Next odd number','x(A)+2']],['B=(x(A)+2,0)','v=Vector(A,B)']);
 case 5:return [euclid(),negation('All Popes are Catholic','Pope','Catholic'),negation('Rain and the garden','Raining','Garden wet')];
 case 7:return rational(2,2);
 case 8:return euclid();
 case 9:{
  const sum=label.includes('(b)'),expr=sum?'@0/@1+@2/@3':'(@0/@1)*(@2/@3)';
  return model(sum?'Sum of two rationals':'Product of two rationals',[integer('a numerator',1,-10,10),integer('a denominator',2),integer('b numerator',2,-10,10),integer('b denominator',3)],
   ['A=(@0/@1,0)','B=(@2/@3,0)','P=('+expr+',0)'],[-4,4,-2,2],
   'Assume both numbers can be written as fractions. Check how the combined numerator and denominator depend on the integers.',
   [['Numerator',sum?'@0*@3+@1*@2':'@0*@2'],['Denominator','@1*@3']]);
 }
 case 14:return rational(3,2);
 case 18:return ['a/b*c/a','(x+1)/2*3/(x^2-1)','p/q/(r/q)','(x+2)/(x+4)/((3x+6)/(x^2-16))'].map(s=>graph(s));
 case 19:return ['(x+3)/5*10/(x^2-9)','(x^2+x)/y/((x^2-x-2)/y^2)','(x^2+y)/(2y)=x^2/2'].map(s=>graph(s));
 case 24:return [arithmetic('1/3+1/4'),arithmetic('3/4-2/5'),...['1/p+1/q','3/(4x)+1/(8x)','3/x^2-1/x','a/(5b)-3/(2b)'].map(s=>graph(s))];
 }
}

export function binomial(n){
 if(n!==4)return;
 return plot('Interval of validity','(1+x)^@1',[-2,2,-3,5],{params:[variable('Power',-.5,-3,3,.5)],start:.2,
  extra:['u1: x=-1','u2: x=1'],features:['g(x)=1+@1*x+@1*(@1-1)*x^2/2'],
  readouts:[['Quadratic approximation','g(@0)']],note:'Try the general form (1 + x) raised to a power. Check the interval before comparing the first three terms with the original function.'});
}
