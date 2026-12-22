import {model,plot,variable} from './year-two-tools.js';
const cubic='x^3+x^2-5*x+2';
const overview='x^3-4*x^2+3*x+1';

function signs(f,a,b,bounds=[-1,4,-4,4]){
 return model('Test an interval',[variable('Left endpoint',a,-3,5,.0005),variable('Right endpoint',b,-3,5,.0005)],
  ['f(x)='+f,'A=(@0,f(@0))','B=(@1,f(@1))','u: x=@0','v: x=@1'],bounds,
  'Compare signs at the endpoints. Check continuity on the whole interval before drawing conclusions.',
  [['Left value','f(@0)'],['Right value','f(@1)']],[],true);
}

function step(f,start=2,bounds=[-3.5,3,-7,7],note=''){
 const slope='(f(@0+0.00001)-f(@0-0.00001))/0.00002';
 const m=model('Newton–Raphson step',[variable('Starting value',start,bounds[0],bounds[1],.0001)],
  ['f(x)='+f,'A=(@0,f(@0))','P=(@0,0)','s=Segment(P,A)'],bounds,
  note||'Estimate the next input by following the tangent down to the axis. Check whether the gradient is zero before dividing.',
  [['Value','f(@0)'],['Estimated gradient',slope],['Next input','x(B)']],
  ['u=Tangent(A,f)','v: y=0','B=Intersect(u,v)'],true);
 return m;
}
function iteration(f,x,bounds=[-2,7,-2,7],fitted=false){
 const features=[],readouts=[];
 let current='@0',prev='A';
 for(let i=1;i<=3;i++){
  const b='B_'+i,c='C_'+i;
  features.push(b+'=('+current+',f('+current+'))',c+'=(y('+b+'),y('+b+'))',
   's_'+i+'=Segment('+prev+','+b+')','v_'+i+'=Segment('+b+','+c+')');
  current='x('+c+')';prev=c;readouts.push(['Iteration '+i,current]);
 }
 return model('Fixed-point iteration',[variable('Starting value',x,bounds[0],bounds[1],.01)],
  ['f(x)='+f,'u: y=x','A=(@0,0)'],bounds,
  (fitted?'The curve is interpolated from the supplied grid. ':'')+'Follow vertical steps to the curve and horizontal steps to the diagonal. Compare successive inputs.',readouts,features);
}
// Grid samples at half-unit spacing from fixed-study-1 to fixed-study-4.
// Preserve the printed start and the extent of each visible curve.
function fixed(i){
 const heights=[
  [4.187,4.18,4.12,4.013,3.86,3.667,3.44,3.18,2.887,2.573,2.227,1.88,1.507],
  [6.22,6.147,5.907,5.533,5.027,4.433,3.727,2.967,2.133,1.293,.413],
  [2.116,2.165,2.275,2.427,2.639,2.877,3.133,3.409,3.686,3.963,4.225,4.474,4.682],
  [.161,.287,.566,.993,1.552,2.196,2.895,3.643,4.413,5.182,5.895]
 ][i];
 const line=j=>heights[j]+'+(x-'+j/2+')*('+((heights[j+1]-heights[j])*2).toFixed(5)+')';
 let f=line(heights.length-2);
 for(let j=heights.length-3;j>=0;j--)f='If(x<'+(j+1)/2+','+line(j)+','+f+')';
 return iteration(f,[4,4,2,3][i],[-.3,6.4,-.3,6.4],true);
}
function animated(){
 // Cubic Hermite interpolation of the source diagram in units of 100 pixels.
 const nodes=[[-.56,-2.01,2],[0,-1.11,1.3],[.56,-.54,.82],[1.22,-.07,.55],[1.38,.01,.49],[2.28,.3,.174],[3.49,.84,.7],[4.15,1.33,.71],[4.79,1.66,.28]];
 function piece(i){
  const [x,a,u]=nodes[i],[r,b,v]=nodes[i+1],d=r-x,m=(b-a)/d;
  const h='(x-('+x+'))';
  return '('+a+')+'+u+'*'+h+'+('+((3*m-2*u-v)/d).toFixed(5)+')*'+h+'^2+('+((u+v-2*m)/(d*d)).toFixed(5)+')*'+h+'^3';
 }
 let f=piece(nodes.length-2);
 for(let j=nodes.length-3;j>=0;j--)f='If(x<'+nodes[j+1][0]+','+piece(j)+','+f+')';
 return step(f,4.15,[-.6,5,-2.2,2.2],'This curve is fitted to the original unnumbered axes. Compare tangent steps with the animation. Values are in diagram units.');
}
export function numerical(n,q){
 switch(n){
 case 2:
  if(q===1)return signs(overview,1.4,1.5);
  if(q===2)return iteration('(x^3-4*x^2+1)/(-3)',1.4);
  return step(overview,1.4,[-1,4,-3,4]);
 case 3:return [step('x^3+2*x^2-3*x+4',-2),step('x-cos(x)',.5)];
 case 4:return signs('exp(x)+2*x-3',.5,.6);
 case 5:return signs('1/x',-1,1,[-3,3,-4,4]);
 case 6:return [signs('(x-1)*(x-2)',0,3),signs('(x-1)^2',0,3)];
 case 8:return [plot('Compare ln x and 1/x','ln(x)',[0,5,-2,4],{extra:['g(x)=1/x']}),signs('ln(x)-1/x',1.7,1.8)];
 case 9:return signs('3+x^2-x^3',1.8,1.9);
 case 10:return signs('x^(1/3)-cos(x)-1',1.4,1.5);
 case 11:return signs('sin(x)-ln(x)',2.2,2.3);
 case 12:case 13:return iteration('ln(6-x)+1',2);
 case 14:return [signs('x^3-3*x^2-2*x+5',3,4),...[1.5,4].map(x=>iteration('sqrt((x^3-2*x+5)/3)',x,[-1,9,-1,9]))];
 case 15:return iteration('sqrt(4*(3-x)/(3+x))',1);
 case 17:return iteration('1/(x-1)',1.2,[-5,6,-5,6]);
 case 18:return iteration('x^2-1',1.5);
 case 19:return iteration('sqrt(8*x-4)',1,[-1,10,-1,10]);
 case 20:case 21:case 22:case 23:return fixed(n-20);
 case 24:return [iteration('sqrt(6*x-1)',2),iteration('(x^2+1)/6',10,[-1,18,-1,18])];
 case 25:return iteration('If(x^4<6,-((6-x^4)/3)^(1/3),((x^4-6)/3)^(1/3))',0,[-3,4,-3,4]);
 case 31:return model('Newton–Raphson tangent',[variable('Starting value',2),variable('Trial f(x₀)',1),variable('Trial gradient',2)],
  ['P=(@0,0)','A=(@0,@1)','s=Segment(P,A)','l: y=@1+@2*(x-@0)'],[-6,6,-5,5],
  'Choose the starting point, function value and gradient. The intercept gives the next input unless the gradient is zero.',
  [['Next input','@0-@1/@2']],['B=(@0-@1/@2,0)']);
 case 28:case 33:case 36:case 37:return step(cubic,2,[1.15,2.2,-2,8]);
 case 29:return [1.343,1.212].map(x=>step(cubic,x));
 case 30:return [.762,.2].map(x=>step(cubic,x));
 case 35:return step(cubic,0);
 case 38:return animated();
 case 39:return step('x-cos(x)',.5);
 case 40:return [step('x^3-2',1),step('tan(x)',.5),step('x^2-x-1',2)];
 case 41:return step('x^4/2-x^3+x-3',-1.5,[-2.5,0,-6,10]);
 case 42:return step('3*x^2-11/x^2',1.4,[.5,3,-10,20]);
 case 43:return [step('(x-1)^2+1',1),step('x/sqrt(1+x^2)',1.2)];
 case 44:return q===1?step('x^3-2*x-1',1.5):step('x^2-4/x+6*x-10',-.4,[-1,-.1,-15,16]);
 case 45:return step('x^(3/2)-exp(-x)+1/sqrt(x)-2',1.2,[.01,3,-2,4]);
 case 46:return step('1-x-cos(x^2)',1.4,[0,2,-1.5,1]);
 case 47:return step('x^2-3/x^2',1.3,[.05,3,-8,9]);
 case 48:return step('x^2*sin(x)-2*x+1',2.4,[0,3,-2,2]);
 case 49:return step('ln(3*x-4)-x^2+10',3.4,[1.34,5,-12,10]);
 case 50:return [plot('Car value','15000*0.85^x-1000*sin(x)',[0,30,-1500,16000],{name:'Years',start:10}),
  step('15000*0.85^x-1000*sin(x)',19.5,[16,21,-1000,2600])];
 case 51:return step('x-0.1*sin(x)-pi/6',.6,[0,1,-.6,.5]);
 }
}
