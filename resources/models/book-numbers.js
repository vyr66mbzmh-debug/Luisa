import {model} from './book-geometry.js';
const bounds=[-2,13,-1.2,7];
const line=(k,x,y,u,v)=>'line'+k+'=Segment(('+x+','+y+'),('+u+','+v+'))';
const mark=(k,x,y)=>'P_'+k+'=('+x+','+y+')';
const integer=(x,lo,hi)=>[x,lo,hi,1];
const round=x=>Number(x.toPrecision(10));
const axis=(i,y)=>line(i,0,y,10,y);
const withReadings=(m,r)=>({...m,readouts:r});
function decimal(n){
 const [prefix,block,fraction]=[['0.3','24','107/330'],['0.4','36','24/55'],['0.2','54','14/55'],['0.5','72','63/110'],['0.6','81','15/22'],['4.','57','4+19/33'],['0.28','13','557/1980'],['0.3','45','19/55'],['0.4','38','217/495'],['0.3','81','21/55'],['0.','306','34/111'],['0.4','x']][n];
 const part=prefix.split('.')[1],m=10**block.length;
 const value='('+Number(prefix)+'+'+(n===11?'@1':Number(block))+'*(1-'+m+'^(-@0))/('+m+'-1)/'+10**part.length+')';
 const factor=10**part.length;
 const params=[['Repetitions',...integer(1,1,Math.floor(12/block.length))]];
 if(n===11)params.push(['Digit x',...integer(1,1,9)]);
 const commands=[axis(1,2),mark(1,'10*('+value+'-'+Number(prefix)+')*'+factor,2)];
 const features=fraction?[mark(2,'10*('+fraction+'-'+Number(prefix)+')*'+factor,3)]:[];
 return withReadings(model(prefix+'('+block+') recurring',params,bounds,commands,features,
  'Change how many copies of the recurring block are included. The line spans one unit of the last non-recurring place.'),[['Truncated decimal',value]]);
}
function mixed(n){
 // Integer parts, numerators, denominators and operations in printed order.
 const [u,v,w,op,x,y,z]=[null,
  [1,2,3,'+',2,3,4],[4,2,3,'+',3,4,5],[3,4,7,'-',1,5,8],[5,2,3,'-',2,3,4],
  [3,1,5,'*',1,5,6],[3,3,4,'*',0,7,9],[3,1,5,'*',2,5,8],[3,5,7,'/',1,5,8],
  [4,2,3,'/',1,1,9],[4,2,3,'/',3,5,9],[4,2,3,'/',1,5,6],[6,3,4,'/',2,4,7],
  [2,2,3,'+',3,3,4],[2,4,7,'*',3,1,9],[2,1,3,'/',5,1,4]][n];
 const p='('+u+'+@0/'+w+')',q='('+x+'+@1/'+z+')';
 const s=10/(Math.max(u,x)+1);
 const commands=[axis(1,4),axis(2,2),line(3,0,4,s+'*'+p,4),line(4,0,2,s+'*'+q,2)];
 for(let i=0;i<=Math.max(u,x)+1;i++)commands.push(line(i+5,s*i,1.7,s*i,4.3));
 return withReadings(model('Mixed numbers · '+({'+':'+','-':'−','*':'×','/':'÷'})[op],
  [['First numerator',...integer(v,1,w)],['Second numerator',...integer(y,1,z)]],bounds,
  [...commands,mark(1,s+'*'+p,4),mark(2,s+'*'+q,2)],[],'Each interval is one whole. Vary either numerator to compare the two quantities.'),
 [['First number',p],['Second number',q],['Result',p+op+q]]);
}
function proportional(n){
 const [label,x,y,p]=[null,['rT',4,21.76,3],['dQ',324,4.5,.5],['vF',4,6.5,-2],['mT',.5,30,-2],
  ['qP',.0064,10,-.5],['gM',2.5,24,-3],['CA',1.5,40,-2],['xy',1,20,3],['xy',1,1,-.5],
  ['tR',4,40,2],['Ty',25,8,-1.5],['yP',4,1,-2]][n];
 const symbolic={8:'Lengths and outputs are in units of h.',9:'Use units of c² horizontally and c⁴ vertically.',12:'Outputs are in units of a.'};
 const params=[[label[0],x,round(x*.05),round(n===10?x:x*3),round(x*.01)]];
 const exp='('+y+')*(@0/'+x+')^('+p+')';
 const cmds=['f(x)=If(x>0,3*(x/4)^('+p+'))','A=(4,3)','B=(4*@0/'+x+',3*(@0/'+x+')^('+p+'))'];
 if(n===10)cmds[0]='f(x)=If(x>=0 && x<=4,3*(x/4)^2)';
 return withReadings(model('Proportion · '+label[0]+' and '+label[1],params,[-1,n===10?6:13,-1,10],cmds,[],
  'A marks the supplied pair. The horizontal and vertical scales are relative to A. '+(symbolic[n]||'Move the input to trace the relationship.')),
  [[label[1],exp]]);
}
function accuracy(n){
 if(n===2||n===6||n===7)return [interval(n),interval(n+19)];
 return interval(n);
}
function interval(n){
 const [row,expression]=[null,[[['First factor',68.3,10],['Second factor',42.8,10],['Divisor',.021,.01]],'@0*@1/@2'],
  [[['Weight (kg)',2.75,.01]],'@0'],[[['Length (cm)',33.8,.1]],'@0'],[[['e',8.31,.01],['f',.65,.01]],'@0-@1'],
  [[['a',6,1],['b',15,5]],'@1-@0'],[[['Weight (kg)',4.3,.1]],'@0'],[[['e',4.8,.1],['f',.26,.01]],'@0*@1'],
  [[['p',8.4,.1],['q',6.3,.1],['t',.27,.01]],'(@0-@1)/@2'],[[['v',9.6,.1],['u',3.8,.1],['t',1.84,.01]],'(@0-@1)/@2'],
  [[['t',14,1],['a',7.8,.1],['h',3.4,.1]],'@0/(@1-@2)'],[[['p',.51,.01],['r',6.3,.1]],'@0/@1'],
  [[['a',42,1],['b',24,1],['c',14,1]],'2*@0/(@1-@2)'],[[['a',58.4,.1],['c',20,1],['d',3.6,.1]],'(2*@0-@1)/@2'],
  [[['x',8,1],['a',4.6,.1],['m',20,10]],'@1/(@2-@0)'],[[['a',3.46,.01],['b',6.3,.1]],'6*@0/(@1-@0)'],
  [[['AD',8.3,.1],['DC',7.2,.1],['EH',6.2,.1],['HG',5.3,.1]],'@0*@1-@2*@3'],
  [[['Edge (mm)',125,1],['Volume (cm³)',140,10]],'(@0/10)^3/@1'],[[['Mass (kg)',5,.05],['Volume (m³)',.00184,.00001]],'@0/@1'],
  [[['v',45.23,.01],['u',5.12,.01],['t',8.5,.1]],'(@0-@1)/@2'],[[['Radius (cm)',2.8,.1],['M',260,10]],'3*@1/(4*@0^3)'],
  [[['First factor',81.3,10],['Second factor',59.2,10],['Squared base',1.9,1]],'@0*@1/@2^2'],null,null,null,
  [[['e',17,1],['f',9.4,.1]],'@0-@1'],[[['t',2.73,.01],['w',.04,.01]],'@0/@1']][n];
 const params=[],cmds=[];
 row.forEach(([name,value,unit],i)=>{
  const y=5-i*1.5;
  params.push([name,value,round(value-unit/2),round(value+unit/2),unit/100]);
  cmds.push(axis(i,y),mark(i,'5+10*(@'+i+'-'+value+')/'+unit,y));
 });
 if(n===21)return withReadings(model('One significant figure',params,bounds,cmds,[],
  'Move each input towards a one-significant-figure estimate. The denominator is squared.'),
  [['Trial estimate',expression],['Original calculation','81.3*59.2/1.9^2'],['Claimed result','13332.29917']]);
 return withReadings(model(n===1?'Approximate the calculation':'Measurement intervals',params,bounds,cmds,[],
  n===1?'Move the factors and divisor to convenient nearby numbers.':'Each line spans one rounding interval. Treat the upper endpoint as a limiting value.'),[['Value',expression]]);
}
function ratio(n){
 const data=[null,[[5,3,4],5400,'@0+@1+@2'],[[3,6,4],28,'@1-@2'],[[3,2,6],36,'@1+@2'],[[2,5,8],12,'@1-@0'],
  [[2,6,7],3450,'@0+@1+@2'],[[2,7],170,'@0'],[[4,5],675,'@0+@1'],[[1,200],73,'@1'],[[3,5],120,'@0+@1'],
  [[1,3],85,'2*@0+5*@1'],[[2,3,15],280,'@0+@1+@2'],[[2,5,8],390,'@2-@0'],null,[[2,7],15,'@0'],
  [[6,3,2],55,'@0+@1+@2'],null,[[3,2,5],76,'@1+@2-@0'],[[3,2,5],80,'@0+@1+@2']][n];
 if(!data)return;
 const [numbers,total,relation]=data;
 const width=10/Math.max(...numbers);
 const params=numbers.map((v,i)=>['Parts '+(i+1),...integer(v,1,Math.max(...numbers))]);
 params.push(['Given amount',total]);
 if(n===2){params[1][2]=5;params[2][3]=4}
 if(n===4){params[0][3]=3;params[1][2]=4}
 if(n===12){params[0][3]=4;params[2][2]=6}
 if(n===17){params[0][3]=3;params[1][2]=2;params[2][2]=3}
 const val='@'+numbers.length;
 const factor='('+val+(n===14?'-3':'')+')/('+relation+')';
 const detail={
  5:[['Largest minus smallest','@2-@0']],6:[['Adults','(@0+@1)*2/3']],7:[['Gift','3*@1/5']],8:[['Length in centimetres','100*@0']],
  9:[['Girls sailing','2*@0/3'],['Boys sailing','(1-16/25)*@1'],['Total sailing','2*@0/3+(1-16/25)*@1']],
  10:[['Extra five-pence coins','@1-@0']],12:[['Total mass','@0+@1+@2']],14:[['Present age','@1+3']],
  15:[['Wins minus losses','@0-@2']],17:[['Remaining money','@0-48.5']],
  18:[['Chocolate profit','2*@0'],['Lemon profit','1.7*3*@1/4'],['Fruit profit','2.4*7*@2/8'],['Total profit','2*@0+1.7*3*@1/4+2.4*7*@2/8']]
 }[n]||[];
 return withReadings(model('Ratio bars',params,bounds,numbers.flatMap((_,i)=>[axis(i,5-i*2),
  mark(i,width+'*@'+i,5-i*2)]),[],n===11?'Orange links the two given ratios. Compare the corresponding shares.':
  'The points show relative shares in printed order. Vary the number of parts and compare.'),
 [['One part',factor],...numbers.map((_,i)=>['Share '+(i+1),'@'+i+'*('+factor+')']),
 ...detail.map(([name,expr])=>[name,expr.replace(/@([012])/g,k=>'('+k+'*('+factor+'))')])]);
}
function standard(text,n){
 const items=[];
 for(const m of text.matchAll(/(\d+(?:\.\d+)?)\\times10\^\{?(-?\d+)(n?)/g)){
  if(!items.some(([base,p])=>base===+m[1]&&p===+m[2]))items.push([+m[1],+m[2]]);
 }
 if(n===4)items.push([1390000,0],[.005,0]);
 if(!items.length)return;
 const powers=items.map(t=>t[1]);
 const lo=Math.min(...powers)-1,hi=Math.max(...powers)+1;
 const cmds=[axis(0,0)],params=[];
 for(const [i,[base,power]] of items.entries()){
  const shift=n===27?'14*@0':power;
  const top=Math.max(10,...items.map(t=>t[0]));
  const x=n===27?'5+@0':'10*('+shift+'-('+lo+'))/'+(hi-lo);
  const y=round(5*base/top);
  cmds.push(mark(i,x,y));
 }
 if(n===27)params.push(['Integer n',...integer(1,-5,5)]);
 else{
  params.push(['Power of 10',...integer(powers[0],lo,hi)]);
  cmds.push(line(1,'10*(@0-('+lo+'))/'+(hi-lo),0,'10*(@0-('+lo+'))/'+(hi-lo),6));
 }
 return model('Coefficient and power',params,bounds,cmds,[],
  n===27?'The exponent is 14n. Move n one integer at a time.':items.map(([m,p])=>m+' × 10^'+p).join(' · ')+'. Height compares coefficients. Move the vertical guide along the exponent scale.');
}
function terms(n){
 const s={1:[1,5,9,13,17],2:[2,9,16,23],3:[7,11,15,19,23],4:[7,10,13,16,19],5:[6,10,14,18],6:[7,11,15,19,23],7:[10,16,22,28,34],9:[8,15,22,29,36],
  21:[1,2/3,3/5,4/7],22:[1,3,6,10,15,21]}[n];
 if(!s)return;
 const d=s[1]-s[0],f=n===21?'x/(2*x-1)':n===22?'x*(x+1)/2':s[0]+'+(x-1)*'+d;
 const max=[4,9].includes(n)?100:n===6?24:12;
 const box=[0,n===6?41:max+1,n===7?-4:0,n===21?1.2:n===22?100:Math.max(s[0]+d*max+3,n===6?86:n===7?145:0)];
 const params=[['Term number',...integer(1,1,max)]],cmd=s.map((v,j)=>mark(j,j+1,v));
 const features=['f(x)='+f,'A=(@0,f(@0))'],read=[['Term','f(@0)']];
 if(n<21)read.push(['Common difference',String(d)],['Constant',String(s[0]-d)]);
 if(n===1){
  params.push(['m',...integer(1,1,6)]);
  cmd.push('g(x)=3*x+5','B=(2*@1,g(2*@1))');read.push(['Second sequence at 2m','g(2*@1)']);
 }
 if(n===4||n===9){
  const lo=n===4?1:50;
  features.push('u=Sequence((j,f(j)),j,'+lo+',100)');
  read.push(['Sum from '+lo+' to 100','(101-'+lo+')*(f('+lo+')+f(100))/2']);
 }
 if(n===5)read.push(['Following term','f(@0+1)']);
 if(n===6||n===7){
  params.push(['Second index',...integer(1,1,n===6?40:12)]);
  cmd.push(n===6?'g(x)=80-2*x':'g(x)=x^2-3','B=(@1,g(@1))');
  features.push('v=Sequence((j,g(j)),j,1,'+(n===6?40:12)+')');
  read.push(['Second term value','g(@1)'],['Gap','f(@0)-g(@1)']);
 }
 if(n===21)read.push(['Odd denominator','2*@0-1'],['Remainder after squaring','(2*@0-1)^2-4*floor((2*@0-1)^2/4)']);
 if(n===22)read.push(['Next term','f(@0+1)'],['Sum','f(@0)+f(@0+1)'],['Square','(@0+1)^2']);
 return {...model('Printed terms',params,box,[...cmd,'l: x=@0'],features,
  'Only the points at positive integer positions are terms. Curves show the relationships between them.',true),independentAxes:true,readouts:read};
}
export function numbers(id,text){
 const n=Number(id.slice(-2));
 switch(id.slice(0,5)){
 case 'B01-2':return proportional(n);
 case 'B02-1':return decimal(n);
 case 'B04-1':if(n<=15)return mixed(n);break;
 case 'B05-1':if(n>=40&&n<=42)return decimal([0,5,3][n-40]||0);break;
 case 'B08-3':return standard(text,n);
 case 'B09-1':return ratio(n);
 case 'B09-3':return terms(n);
 case 'B10-1':return accuracy(n);
 }
}
