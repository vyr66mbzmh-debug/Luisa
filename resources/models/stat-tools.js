// Construct only from authored formulae and checked numeric observations.
// Distribution tails refer to the complete law even for a truncated view.
export function chart(desc,params,bounds,commands,readouts=[],note='',features=[],axes=true){
 return {kind:'construction',desc,params,bounds,commands,readouts,note,features,axes,independentAxes:true};
}
export const control=(name,value,lo,hi,step=1)=>[name,value,lo,hi,step];
const round=x=>Number(x.toPrecision(12));
export const varied=(label,v,delta=.5)=>control(label,v,round(v*(1-delta)),round(v*(1+delta)),round(v/100));
const probability=p=>control('Success probability',p,Math.min(p,.001),.999,Math.min(.001,p/10));
const index=(k,l,r)=>control('Count k',k,l,r);
const guide='guide=Line((@0,0),(@0,1))';
function bars(expr,l,r){
 return 'masses=BarChart(Sequence(j,j,'+l+','+r+'),Sequence('+expr+',j,'+l+','+r+'),0.78)';
}
function count(desc,params,l,r,height,mass,cdf,extra,note){
 const readouts=[['P(X = k)',mass('@0')],['P(X ≤ k)',cdf('@0')],['P(X ≥ k)','1-('+cdf('(@0-1)')+')'],...extra];
 return chart(desc,params,[l-1,r+1,-.04*height,height],[bars(mass('j'),l,r),guide],readouts,
  (note||'Move the guide to compare the point probability and both tails.')+' The display shows counts '+l+' to '+r+'.');
}
export function bin(n,p,k=Math.round(n*p),note){
 const s=Math.sqrt(n*p*(1-p)),width=Math.ceil(7*s+4);
 const l=n<=90?0:Math.min(k,Math.max(0,Math.floor(n*p)-width)),r=n<=90?n:Math.max(k,Math.min(n,Math.ceil(n*p)+width));
 const f=(x,c)=>'BinomialDist('+n+',@1,'+x+','+c+')';
 return count('Binomial · '+n+' trials',[index(k,l,r),probability(p)],l,r,Math.min(1.1,.57/Math.max(.4,s)),x=>f(x,false),x=>f(x,true),
  [['Mean',n+'*@1'],['Variance',n+'*@1*(1-@1)']],note);
}
export function pois(rate,k=Math.round(rate),note){
 const s=Math.sqrt(rate),l=Math.max(0,Math.min(k,Math.floor(rate-6*s))),r=Math.max(k,Math.ceil(rate+6*s+3));
 const f=(x,c)=>'Poisson(@1,'+x+','+c+')';
 return count('Poisson count',[index(k,l,r),varied('Mean per interval',rate)],l,r,Math.min(1.1,.57/Math.max(.4,s)),
  x=>f(x,false),x=>f(x,true),[['Mean and variance','@1']],note);
}
export function wait(p,k=Math.round(1/p),r=1,note){
 const hi=Math.max(k+1,Math.ceil((r+4*Math.sqrt(r*(1-p)))/p));
 const params=[index(k,r,hi),probability(p)];
 if(r===1&&hi>120){
  return chart('Geometric waiting time',params,[0,hi,-.05,1.1],['f(x)=If(x>=1,1-(1-@1)^floor(x))',guide],
   [['P(X ≤ k)','1-(1-@1)^@0'],['P(X ≥ k)','(1-@1)^(@0-1)'],['Mean','1/@1']],note||'Cumulative probability up to the first success.');
 }
 const mass=x=>r===1?'@1*(1-@1)^('+x+'-1)':'nCr('+x+'-1,'+(r-1)+')*@1^'+r+'*(1-@1)^('+x+'-'+r+')';
 const cdf=x=>r===1?'1-(1-@1)^'+x:'If('+x+'<'+r+',0,1-BinomialDist('+x+',@1,'+(r-1)+',true))';
 return count(r===1?'Geometric waiting time':'Trials to '+r+' successes',params,r,hi,Math.min(1.1,1.35*p/Math.sqrt(r)),
  mass,cdf,[['Mean',r+'/@1'],['Variance',r+'*(1-@1)/@1^2']],note);
}
export function normal(mu,sigma,cut=mu,n=1,note){
 const se=sigma/Math.sqrt(n),w=Math.max(se*4.5,1.18*Math.abs(mu-cut));
 const cdf='Normal(@1,@2/sqrt('+n+'),@0,true)';
 const params=[control('Threshold',cut,mu-w,mu+w,se/100),control('Mean',mu,mu-2*se,mu+2*se,se/100),varied('Standard deviation',sigma)];
 return chart(n===1?'Normal distribution':'Sample mean · n = '+n,params,[mu-w,mu+w,-.04/se,.6/se],
  ['f(x)=sqrt('+n+')/(@2*sqrt(2*pi))*exp(-'+n+'*(x-@1)^2/(2*@2^2))',guide],
  [['Standard score','(@0-@1)*sqrt('+n+')/@2'],['Left tail',cdf],['Right tail','1-'+cdf],['Standard deviation of mean','@2/sqrt('+n+')']],
  note||'Move the threshold to compare the two tails.');
}
export function discrete(x,p,params=[],desc='Probability table',note){
 const l=Math.min(...x),r=Math.max(...x),width=Math.min(...x.slice(1).map((v,i)=>v-x[i]));
 const total=(factor='1')=>p.map((v,i)=>'('+v+')*('+factor.replaceAll('#','('+x[i]+')')+')').join('+');
 const mean=total('#');
 const measures=[['Total mass',total()],['Cumulative mass',total('If(#<=@0,1,0)')]];
 if(!params.length)measures.push(['Mean',mean],['Variance',total('#^2')+'-('+mean+')^2']);
 return chart(desc,[control('Cut-off',l,l,r,width),...params],[l-width,r+width,-.06,1.05],
  ['masses=BarChart({'+x.join(',')+'},{'+p.join(',')+'},'+width*.7+')',guide],measures,
  note||'Move the cut-off to compare cumulative probability.');
}
export function uniformMass(n,sum){
 let coeff=[1];
 for(let i=0;i<sum;i++){
  const next=Array(coeff.length+n-1).fill(0);
  coeff.forEach((v,j)=>{for(let k=0;k<n;k++)next[j+k]+=v/n;});
  coeff=next;
 }
 return coeff;
}
export function fair(n,sum=1,offset=0){
 const coeff=uniformMass(n,sum);
 return discrete(coeff.map((_,i)=>i+sum+offset),coeff,[],sum+' independent uniform score'+(sum===1?'':'s'));
}
