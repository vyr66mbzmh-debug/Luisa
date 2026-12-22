import {model,knob} from './dynamics-tools.js';

const value=(name,v=1)=>knob(name,v,10,-10,1);
const params=(s)=>[...s].map((l,i)=>value(l,i+1));
const rowProduct=(a,b)=>a.map(row=>b[0].map((_,j)=>row.map((v,k)=>'('+v+')*('+b[k][j]+')').join('+')));
const pair=(a,b,op)=>a.map((row,i)=>row.map((x,j)=>'('+x+')'+op+'('+b[i][j]+')'));
const scale=(a,c)=>a.map(row=>row.map(x=>'('+x+')*('+c+')'));
const transpose=a=>a[0].map((_,j)=>a.map(row=>row[j]));
const minor=(a,i,j)=>determinant(a.filter((_,k)=>i!==k).map(r=>r.filter((_,k)=>k!==j)));
const determinant=a=>a.length===1?a[0]:a[0].map((v,j)=>(j%2?'-':'+')+'('+v+')*('+minor(a,0,j)+')').join('').slice(1);
const minors=(a,signed=false)=>a.map((r,i)=>r.map((_,j)=>(signed&&(i+j)%2?'-':'')+'('+minor(a,i,j)+')'));
const inverse=a=>scale(transpose(minors(a,true)),'1/('+determinant(a)+')');
function display(id,label,a,x,y){
 const w=a[0].length*2.1,h=a.length*1.25;
 const out=[id+'title=Text("'+label+'",('+x+','+(y+.2)+'))'];
 for(const [j,side] of [-1,1].entries()){
  const z=x+side*w/2,inner=z-side*.25;
  out.push(id+'side'+j+'=Polyline(('+inner+','+y+'),('+z+','+y+'),('+z+','+(y-h)+'),('+inner+','+(y-h)+'))');
 }
 a.forEach((row,i)=>row.forEach((v,j)=>out.push(id+'cell'+i+j+'=Text((""+round(('+v+'),3)),('+(x-w/2+.55+2.1*j)+','+(y-1-i*1.25)+'))')));
 return out;
}
function arrays(desc,p,a,b,c,note='',read=[],names=['A','B','Result']){
 return model(desc,p,[-12,12,-8,8],[...display('first',names[0],a,b?-6:0,5.7),...(b?display('second',names[1],b,6,5.7):[])],read,note,c?display('third',names[2],c,0,-1.3):[]);
}
const product=(p,a,b,desc='Row by column product')=>arrays(desc,p,a,b,rowProduct(a,b),'Choose a row of A and a column of B. Reveal the matrix of dot products.',[],['A','B','AB']);
function invert(p,a,method=false){
 const determinantRead=[['Determinant',determinant(a)]];
 return arrays(method?'Signed minors':'Inverse matrix',p,a,null,method?minors(a,true):inverse(a),
  'The determinant must be non-zero for the inverse to exist. Entries are displayed to three decimal places.',determinantRead,['A','',method?'Cofactors':'Inverse']);
}
export function matrices(group,n,label,source){
 if(n===33){
  const a=[[1,-3],[2,1]],b=[[-1,'@0'],[4,3]],c=rowProduct(a,b);
  return arrays('Match a determinant',[knob('k',1,10,-10,.5)],a,b,c,'Match the determinant of N to seven.',
   [['det M',determinant(a)],['det N',determinant(b)],['det MN',determinant(c)]],['M','N','MN']);
 }
 if(n===39){
  const b=[[5,-4],[2,1]],ab=[['@0',-1],[-8,9],[-2,-1]];
  return arrays('Recover A',[knob('First entry of AB',11,15,-15,1)],b,ab,rowProduct(ab,inverse(b)),
   'Multiply the product on the right by the inverse of B.',[],['B','AB','A']);
 }
 if(n===49)return invert([value('k',2)],[['@0',-1,1],[1,0,-1],[3,-2,1]]);
 if(n===52){
  const a=[[5,'@0',4],['@1',-7,8],[2,-2,'@2']];
  return arrays('Self-inverse matrix',params('abc'),a,null,rowProduct(a,a),'Adjust the unknowns until the square is the identity.',[],['A','','A squared']);
 }
 if(n===62){
  const a=[[2,3,-1],[3,-1,'@0'],[1,1,1]];
  return arrays('Unique solution',[knob('k',1,20,-20,1)],a,[[13],[11],[7]],null,'Test when the coefficient matrix is invertible.',
   [['Determinant',determinant(a)]],['Coefficients','Constants']);
 }
 if(n===2)return arrays('Rows and columns',[value('First entry',1)], [['@0',0,-2],[3,3,0]],null,[['@0',3],[0,3],[-2,0]],'Compare the first row with the first column of the transpose.',[],['A','','Transpose']);
 if(n===6){
  const a=[[14,9,4,1,21,11,10,31],[14,8,3,3,27,17,10,27]];
  const b=[0,1].map(i=>{
   const f='@'+i,g='@'+(1-i),w='If('+f+'>'+g+',1,0)',l='If('+f+'<'+g+',1,0)',d='1-('+w+')-('+l+')';
   return [1,w,d,l,f,g,f+'-'+g,'3*('+w+')+'+d];
  });
  return arrays('Update both standings',[knob('First team goals',2,10,0,1),knob('Second team goals',2,10,0,1)],a,null,pair(a,b,'+'),
   'Rows follow the two leading teams in table order. Columns show played, wins, draws, losses, goals for and against, goal difference and points.',[],['Before','','After']);
 }
 if(n===7||n===8){
  const a=[[1,3,-7],[4,0,5]],b=[['@0',-3],[1,1],[-4,1]],c=[['@0',-2,9],[2,1,0]],d=[[3,0],[-1,2],[0,3]];
  if(n===7)return [arrays('Add corresponding entries',[value('First entry of B',6)],a,c,pair(a,c,'+')),arrays('Subtract corresponding entries',params('q'),d,b,pair(d,b,'-'))];
  return [arrays('Scalar multiplication',[value('Multiplier',3)],a,null,scale(a,'@0')),arrays('Double the matrix',params('q'),b,null,scale(b,2))];
 }
 if(n===9)return arrays('Match both coordinates',params('k'),[['-3+2*@0^2'],['@0+2*@0^2']],[['@0'],[6]],null,'Find a value of k that makes both columns identical.',[['First difference','-3+2*@0^2-@0'],['Second difference','@0+2*@0^2-6']],['Left','Right']);
 if(n===11){
  const a=[[1,2,0],['@0','@1','@2']],b=[[5,'@0'],['@1',0]],c=[['@2',2],[1,-1]];
  return [arrays('Match a matrix sum',params('abc'),a,[a[1],a[0]],pair(a,[a[1],a[0]],'+'),'Match the target matrix with c in every position except the top middle entry of 5.'),
   arrays('Match a matrix difference',params('abcd'),b,scale(c,2),pair(b,scale(c,2),'-'),'The target rows are (9, 1) and (3, d).',[['Last entry minus d','2-@3']],['A','Twice B','Difference'])];
 }
 if(n===12||n===13){
  const a=[['@0','@1','@2']],sales=[[13,9,7,15,1],[8,7,4,6,2],[6,4,0,3,5]];
  if(n===13)a.push(['@0/2','@1/2','@2/2']);
  return product([knob('Espresso price',3,8,0,.1),knob('Cappuccino price',4,8,0,.1),knob('Tea price',2,8,0,.1)],a,sales,n===13?'Revenue and costs by weekday':'Revenue by weekday');
 }
 if(n===14)return product([value('First entry of A')],[['@0',0,3,-2],[2,8,4,3],[7,-1,0,2]],[[5,1],[1,7],[0,3],[8,-3]]);
 if(n===18&&label.startsWith('Practice'))return [product(params('a'),[[2,'@0'],[1,-1]],[[1,3,0],[0,-1,2]]),product(params('x'),[[3,2],[-1,'@0']],[['@0',-2],[1,3]])];
 if(n===19&&label==='Question 7'){
  const a=[['@0',3],[6,'@0']],b=[['@1',2],[4,'@1']];
  return arrays('Compare both matrix products',params('pq'),rowProduct(a,b),rowProduct(b,a),pair(rowProduct(a,b),rowProduct(b,a),'-'),'Check every entry as p and q vary. Then prove the equality algebraically.',[],['AB','BA','AB minus BA']);
 }
 if(n===23&&source.includes('singular')||n===35||n===45&&label==='Question 1'){
  const a=[['@0','@1'],['@2','@3']];
  return n===45?[invert(params('abcd'),a,true),invert(params('abcd'),a)]:invert(params('abcd'),a);
 }
 if(n===26&&label==='Question 1'||n===27){
  const a=[[1,2,'@0'],[4,5,-6],[-1,8,2]];
  return arrays('Minors and determinant',[value('Top right entry',0)],a,null,minors(a),'Delete the corresponding row and column to form each minor.',[['Determinant',determinant(a)]],['A','','Minors']);
 }
 if(n===46||n===50){
  const a=n===46?[['@0',3,1],[0,4,1],[2,-1,0]]:[['@0',0,0],[0,2,1],[0,1,2]];
  return invert([value('First entry')],a);
 }
 if(n===56||n===64){
  const account=n===64,total=account?3000:1000;
  const a=account?[[1,1,1],[1,-1,0],[.01,.025,-.015]]:[[1,1,1],[-1,1,0],[.02,.03,-.04]];
  const rhs=account?[3000,190,41]:[1000,100,-20];
  const p=(account?['A','B','C']:['Males','Females','Youngsters']).map(name=>knob(name,Math.floor(total/3),total,0,1));
  const b=[['@0'],['@1'],['@2']],c=rowProduct(a,b);
  return arrays('Match three simultaneous constraints',p,a,b,c,'Adjust the trial column. Compare the product against the total, the difference and the change.',
   rhs.map((v,i)=>['Row '+(i+1)+' residual','('+c[i][0]+')-('+v+')']),['Coefficients','Trial','Product']);
 }
}
export function inverseReflection(){
 const a=[['@0',3,-1],[-1,1,2],[2,0,-1]],r=[[1,0,0],[0,1,0],[0,0,-1]];
 return arrays('Undo T then reflect',[value('First entry')],a,r,rowProduct(r,inverse(a)),'The composition must satisfy BA equal to the reflection. Entries are displayed to three decimal places.',[['Determinant of A',determinant(a)]],['A','Reflection','B']);
}
