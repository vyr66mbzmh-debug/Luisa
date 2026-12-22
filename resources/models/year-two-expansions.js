import {model,plot,variable,integer} from './year-two-tools.js';

// Store the numerator in ascending powers, followed by the linear factors
// (a + bx)^p. Convolve only as far as the order requested by the question.
const expansions={
 2:[['(1+5*x)^7',3,[1],[1,5,7]],['(5-2*x)^10',3,[1],[5,-2,10]],['(1-x)*(2+x)^6',3,[1,-1],[2,1,6]]],
 5:[['(1+x)^5',5,[1],[1,1,5]],['(1+2*x)^4',4,[1],[1,2,4]],['(1-3*x)^3',3,[1],[1,-3,3]]],
 6:[['1/(1+x)',3,[1],[1,1,-1]],['sqrt(1-3*x)',3,[1],[1,-3,.5]]],
 8:[['sqrt(1-3*x)',3,[1],[1,-3,.5]],['1/(1+2*x)',3,[1],[1,2,-1]],['(1-x)^(-2)',3,[1],[1,-1,-2]],['sqrt(1+x/4)',3,[1],[1,.25,.5]],['1/(1-2*x/3)',3,[1],[1,-2/3,-1]]],
 9:[['sqrt((1+x)/(1-x))',2,[1],[1,1,.5],[1,-1,-.5]]],
 10:[['(1+4*x)^(-2)',3,[1],[1,4,-2]],['sqrt(1-8*x)',3,[1],[1,-8,.5]]],
 11:[['1/(1+x)',2,[1],[1,1,-1]]],
 12:[['(1+x)/(1-2*x)',3,[1,1],[1,-2,-1]]],
 13:[['sqrt(1+3*x)',3,[1],[1,3,.5]]],
 15:[['6/(1+5*x)-4/(1-3*x)',2,[2,-38],[1,5,-1],[1,-3,-1]]],
 16:[['(1-3*x)^(3/2)',3,[1],[1,-3,1.5]]],
 17:[['sqrt(4+x)',3,[1],[4,1,.5]]],
 18:[['(2+x)^(-3)',3,[1],[2,1,-3]],['sqrt(9+2*x)',3,[1],[9,2,.5]],['(8-x)^(1/3)',3,[1],[8,-1,1/3]],['(5-2*x)^(-3)',3,[1],[5,-2,-3]],['1/sqrt(16+3*x)',3,[1],[16,3,-.5]]],
 20:[['sqrt(9+8*x)',2,[1],[9,8,.5]]],
 21:[['(5+4*x)^(-2)',3,[1],[5,4,-2]]],
 22:[['sqrt(4-x)',2,[1],[4,-1,.5]]],
 24:[['(3+2*x-x^2)/(4-x)',2,[3,2,-1],[4,-1,-1]]],
 25:[['(1-x)^(-2)',3,[1],[1,-1,-2]]],
 26:[['(4-5*x)/((1+x)*(2-x))',3,[4,-5],[1,1,-1],[2,-1,-1]]],
 27:[['(2*x^2+5*x-10)/((x-1)*(x+2))',2,[-10,5,2],[-1,1,-1],[2,1,-1]]],
 28:[['(8*x+4)/((1-x)*(2+x))',2,[4,8],[1,-1,-1],[2,1,-1]]],
 29:[['-2*x/(2+x)^2',3,[0,-2],[2,1,-2]]],
 30:[['(12*x-1)/((1+2*x)*(1-3*x))',2,[-1,12],[1,2,-1],[1,-3,-1]]],
 31:[['(3*x^2+4*x-5)/((x+3)*(x-2))',2,[-5,4,3],[3,1,-1],[-2,1,-1]]]
};
function truncated([f,order,num,...factors],start){
 let coeff=num;
 for(const [a,b,p] of factors){
  const terms=[a**p];
  for(let k=1;k<=order;k++)terms.push(terms.at(-1)*(p-k+1)*b/(a*k));
  coeff=terms.map((_,k)=>terms.slice(0,k+1).reduce((sum,v,i)=>sum+v*(coeff[k-i]||0),0));
 }
 const p=coeff.map((v,i)=>'('+Number(v.toPrecision(13))+')*x^'+i).join('+');
 const r=Math.min(5,...factors.map(([a,b])=>Math.abs(a/b)))*1.1;
 const height=Math.max(.01,...coeff.map((c,i)=>Math.abs(c*(.45*r)**i)))*3;
 return plot('Binomial expansion',f,[-r,r,-height,height],{start,lo:start-r,hi:start+r,step:r/500,
  features:['g(x)='+p],readouts:[['Truncated value','g(@0)'],['Absolute error','abs(f(@0)-g(@0))'],
   ['Percentage error','100*abs((f(@0)-g(@0))/f(@0))']],
  note:'Compare the original function with the expansion through power '+order+'. Check validity before using the approximation.'});
}
export function expansion(n,q){
 if(n===2&&q===2)return ['(-14*x+7)/((1+2*x)*(1-5*x))','(24*x-1)/(1+2*x)^2','(24*x^2+48*x+24)/((1+x)*(3*x-4)^2)'].map(f=>plot('Partial fractions',f));
 if(n===14)return [plot('Recover the coefficient','(1+@1*x)^(-1/2)',[-.4,.4,-1,5],{params:[variable('Trial a',1)],start:.01,
  readouts:[['Quadratic coefficient','(-1/2)*(-3/2)*@1^2/2'],['Target','24'],['Cubic coefficient','(-1/2)*(-3/2)*(-5/2)*@1^3/6']]}),truncated(expansions[9][0],.01)];
 if(n===23)return plot('Match the first three terms','1/sqrt(@1+@2*x)',[-2,2,-1,6],{
  params:[variable('Trial a',1,1/81,2,1/81),variable('Trial b',0,-1,1,1/81)],extra:['g(x)=3+x/3+x^2/18'],
  readouts:[['Constant','1/sqrt(@1)'],['Linear coefficient','-@2/(2*@1^(3/2))'],['Quadratic coefficient','3*@2^2/(8*@1^(5/2))'],['Cubic coefficient','-5*@2^3/(16*@1^(7/2))']]});
 if(!expansions[n])return;
 const list=expansions[n].map(row=>truncated(row,n===22?1/9:n===20?.25:.01));
 if(n===15){
  const m=list[0];m.params[0]=variable('x',.01,-.25,.55,.001);m.bounds[1]=.55;
 }
 if(n===22)list[0].readouts.push(['Triple the approximation','3*g(@0)']);
 if(n===16)list[0].readouts.push(['Scaled approximation','1000*g(@0)/97']);
 if(n===10)list[1].readouts.push(['Five times the approximation','5*g(@0)']);
 if(n===5)for(const [a,r]of [[10,3],[-1,2],[-2,3],[.5,2]]){
  list.push(plot('Generalised coefficient',r===2?'x*(x-1)/2':'x*(x-1)*(x-2)/6',[-4,12,-10,175],
   {start:a,name:'Power',note:'Compare the falling product for a selection of '+r+' factors.'}));
 }
 if(n===25)list.push(model('Substitute x/(1+x)',[variable('x',1,-2,4,.01),integer('Terms',5,1,20)],
  ['f(x)=x/(1+x)','P=(@0,f(@0))','u: y=1','v: y=-1'],[-2,4,-3,3],
  'Check when the substitute lies strictly between −1 and 1 before comparing partial sums.',[['Partial sum','Sum(Sequence(j*f(@0)^(j-1),j,1,@1))']]));
 return list;
}
