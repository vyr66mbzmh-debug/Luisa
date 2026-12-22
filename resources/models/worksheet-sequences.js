const s=(name,x)=>[name,x,x-20,x+20,.1];
const size=n=>['Number of terms',n,1,100,1];
function progression(a,d,n,terms,goal){
 const params=[size(n)];
 const commands=[],features=[];
 let difference;
 if(terms){
  terms.forEach((x,i)=>commands.push('P_'+(i+1)+'=('+(i+1)+','+x+')'));
  difference='(y(P_2)-y(P_1))';a=terms[0];d=terms[1]-a;
 }else{
  params.push(s('First term',a),s('Common difference',d));difference='@2';
 }
 const first=terms?'y(P_1)':'@1',last='('+first+'+(@0-1)*'+difference+')';
 commands.push('u: x=@0');
 if(goal){params.push(s('Last term',goal));commands.push('v: y=@1')}
 const line='f(x)='+first+'+(x-1)*'+difference;
 (terms?features:commands).push(line);
 features.push('Q=(@0,f(@0))');
 const readouts=[['Last term',last],['Sum','@0*('+first+'+'+last+')/2']];
 if(terms)readouts.unshift(['Common difference',difference]);
 const y=goal||a+(n-1)*d,r=Math.max(2,Math.abs(y-a)*.15);
 return {kind:'construction',desc:'Arithmetic progression',params,commands,features,axes:true,independentAxes:true,readouts,
  bounds:[-1,goal?60:n+3,Math.min(0,a,y)-r,Math.max(0,a,y)+r],
  note:'The horizontal coordinate counts terms from 1. Compare the vertical line with the position of the last term.'};
}
function twoTerms(i,a,j,b,n=1){
 const d=(b-a)/(j-i),last=a+(n-i)*d,r=Math.max(2,Math.abs(last-a)*.1);
 return {kind:'construction',desc:'Two known terms',axes:true,independentAxes:true,
  params:[s('Term '+i,a),s('Term '+j,b),['Term number',n,1,100,1]],
  commands:['A=('+i+',@0)','B=('+j+',@1)','u: x=@2'],features:['v=Line(A,B)'],
  readouts:[['First term','@0+(1-'+i+')*(@1-@0)/'+(j-i)],['Difference','(@1-@0)/'+(j-i)],['Chosen term','@0+(@2-'+i+')*(@1-@0)/'+(j-i)]],
  bounds:[-1,Math.max(n,j)+3,Math.min(0,a,b,last)-r,Math.max(0,a,b,last)+r],
  note:'Count the gaps between the two marked terms. How does moving a point change the common difference?'};
}
function constraints(idx){
 const params=[s('Trial d',1)],commands=[],readouts=[];
 if(idx===12){
  params.push(s('Term 1 + term 6',25),s('Term 3 + term 10',43));
  commands.push('f(x)=(@1-5*x)/2','g(x)=(@2-11*x)/2','u: x=@0');
  readouts.push(['a from first pair','f(@0)'],['a from second pair','g(@0)']);
 }else{
  params.push(s(idx===13?'Term 21':'Term 14',idx===13?110:-25));
  commands.push(idx===13?'f(x)=2*x':'f(x)=x+3',idx===13?'g(x)=@1-20*x':'g(x)=@1-13*x','u: x=@0');
  readouts.push(['First term','f(@0)'],['Required first term','g(@0)']);
  if(idx===14)readouts.push(['Trial term 50','f(@0)+49*@0']);
 }
 return {kind:'construction',desc:'Constraints on a and d',axes:true,independentAxes:true,bounds:[-10,12,-10,15],params,commands,readouts,
  note:'Plot d horizontally and a vertically. Look for the point at which both conditions hold.'};
}
function findMissing(idx){
 const d=idx===16,n=d?50:20;
 const params=[s(d?'Difference':'First term',[5,25,.6][idx-14]),size(n),s('Required sum',[860,310,1335][idx-14]),s(d?'Trial first term':'Trial difference',0)];
 const expr=d?'@1*(2*x+(@1-1)*@0)/2':'@1*(2*@0+(@1-1)*x)/2';
 return {kind:'construction',desc:'Known sum',axes:true,independentAxes:true,params,bounds:[-1,n+3,-35,100],
  commands:['f(x)='+(d?'@3+(x-1)*@0':'@0+(x-1)*@3'),'g(x)=@2/@1','u: x=@1'],
  readouts:[['Trial sum',expr.replace('x','@3')],['Required sum','@2']],
  note:'Compare the trial progression with the horizontal line at the required mean. Where should they meet?'};
}
export function worksheetSequence(id,idx,src){
 if(id==='2.7.25'){
  if(idx>=2&&idx<=7)return progression(...[[8,.3,5],[-2,.5,5],[5,3,21],[6,-5,17],[1.1,.3,80],[80,-7,35]][idx-2]);
  if(idx>=8&&idx<=11)return twoTerms(...[[1,4,11,-2],[1,9,15,44],[2,-2.5,9,-13,20],[5,-2,20,118,75]][idx-8]);
  if(idx>=12&&idx<=14)return constraints(idx);
  if(idx===15){const m=progression(1,1,10);m.params[1][0]='Trial a';m.params[2][0]='Trial d';return m}
 }
 if(id==='2.7.28'){
  if(idx<8)return progression(...[[5,2,10],[5,2,20],[14,2,20],[14,3,10],[14,-3,10],[10,-2,20],[4.2,.2,20],[4.2,-.2,50]][idx]);
  if(idx<14)return progression(null,null,[10,10,10,20,20,50][idx-8],[[1,3,5,7],[2,4,6,8],[2,5,8,11],[8,5,2,-1],[20,20.5,21,21.5],[10,20,30,40]][idx-8]);
  return findMissing(idx);
 }
 if(id==='2.7.30'){
  if(idx===4)return {kind:'construction',axes:true,independentAxes:true,desc:'Consecutive terms',params:[['n',1,1,10,1]],bounds:[-2,12,0,30],
   commands:['f(x)=5*x+3','A=(@0,f(@0))'],features:['B=(@0+1,f(@0+1))'],readouts:[['Following term','f(@0+1)']],
   note:'Mark the term after the current one. How does its value change with n?'};
  if(idx===6)return twoTerms(3,11,10,32);
  if(idx===7)return twoTerms(5,-2,12,-12.5);
  if(idx===8)return progression(5,4,20);
  if(idx===9)return progression(null,null,50,[7,4,1,-2]);
  if(idx===10)return progression(null,null,3,[2,5,8],149);
  if(idx===11)return progression(null,null,40,[1,3,5,7]);
 }
}
