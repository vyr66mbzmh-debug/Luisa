import {arithmetic} from './worksheet-algebra.js';
const fractionSets={
 6:[12,'5/6','3/4'],7:[20,'2/5','3/10','1/4','7/20'],8:[30,'7/10','4/5','11/15','5/6'],
 12:[100,'2/5','.3','35/100','1/4'],13:[100,'.6','11/20','58/100','1/2'],14:[10,'2/5','1/2']
};
function fractions(idx){
 const [d,...values]=fractionSets[idx],spacing=idx===14?.05:.1;
 const params=[['Common denominator',d,1,150,1]],commands=[],readouts=[];
 values.forEach((x,i)=>{
  const name='ABCD'[i];
  commands.push(name+'=('+x+','+(i*spacing)+')');
  readouts.push([name+' numerator','@0*'+x]);
 });
 if(idx===14){
  params.push(['Trial numerator',3,1,100,1]);commands.push('T=(@1/@0,0.1)');
 }else{
  params.push(['Trial numerator',1,0,150,1]);commands.push('t:x=@1/@0');
 }
 return {kind:'construction',desc:'Common scale',params,commands,readouts,axes:true,bounds:idx===14?[.25,.65,-.08,.2]:[-.1,1.1,-.25,.55],
  note:'The letters follow the printed order. Read the horizontal coordinates. Change the denominator and place a trial fraction on the same scale.'};
}
// Powers of ten applied to each original factor or divisor, in subpart order.
const multiply=[
 [14,8,[[1,0],[0,1],[1,1],[0,2]]],[25,13,[[0,1],[0,2],[1,1],[2,1]]],
 [313,7,[[1,0],[2,0],[1,1],[3,0]]],[426,13,[[0,1],[1,1],[2,0],[1,2]]],
 [42,9,[[1,0],[1,1]]],[73,16,[[1,1],[2,1]]],[241,56,[[1,1],[2,2]]]
];
const divide=[[84,6,1,2],[702,13,2,1],[986,34,1,2],[33.6,7,2,1],[328.9,13,2,1],[498.4,28,1,3],[153,9,1,2],[936,12,2,1]];
function shifts(id,idx){
 const div=id==='1.2.05',row=div?divide[idx]:multiply[idx];
 const [a,b]=row,items=div?row.slice(2).map(k=>[0,k]):row[2];
 const params=[];
 const commands=['f(x)='+a+(div?'/':'*')+b+'*10^('+(div?'x':'-x')+')','A=(0,f(0))'];
 const readouts=[['Original','f(0)']];
 const size=div?a/b:a*b;
 items.forEach(([j,k],i)=>{
  const point='BCDE'[i];
  params.push([point+' · '+a/(10**j)+(div?' ÷ ':' × ')+b/(10**k)+' · trial places',0,-1,4,1]);
  commands.push(point+'=(@'+i+',f(@'+i+'))');
  readouts.push([point+' calculation','f('+(j+k)+')']);
 });
 return {kind:'construction',desc:'Powers of ten',params,commands,readouts,axes:true,independentAxes:true,
  bounds:[-.5,4.5,-.1*size,size*1.4*(div?10**Math.max(...row.slice(2)):1)],
  note:'Start from A. Each horizontal step changes the result by a factor of ten. Set the number of places for each printed calculation.'};
}
const calculations=[
 [['','2'],['','23'],'a+b','5/11'],[['3','81',1],['','81'],'a-b','31/55'],
 [['','5'],['','54'],'a*b','10/33'],[['8','5'],['','15'],'4*a*b','14/27'],
 [['','7'],['2','1'],'a/b','3+13/19'],[['3','5'],['2','7',1],'a/b','32/115'],
 [['','8'],['8','1'],['','81'],'(a+b+c)/3'],[['','2'],['8','5'],['','54'],'(a+b)*c/2','97/330']
];
function recurring(idx){
 const inputs=calculations[idx].slice(),blocks=[];
 while(Array.isArray(inputs[0]))blocks.push(inputs.shift());
 const [expr,target]=inputs;
 function amount([prefix,block,w=0],partial){
  const n=10**block.length;
  return '('+w+'+'+Number(prefix)+'/'+10**prefix.length+'+'+block+(partial?'*(1-'+n+'^(-@0))':'')+'/'+((n-1)*10**prefix.length)+')';
 }
 const calc=partial=>expr.replace(/[abc]/g,s=>amount(blocks['abc'.indexOf(s)],partial));
 const params=[['Copies of each block',1,1,8,1]],commands=['P=('+calc(true)+',0)'];
 const readouts=[['Partial value',calc(true)],['Limit',calc(false)]];
 if(target){commands.push('u:x='+target);readouts.push(['Printed target',target]);}
 if(idx===7){
  const [a,b,c]=blocks.map(r=>amount(r,true));
  commands.push('q=Polygon((0,0),('+b+',0),(('+b+'+'+a+')/2,'+c+'),(('+b+'-'+a+')/2,'+c+'))');
 }
 const size=idx===4?4:idx===5?.4:1;
 return {kind:'construction',desc:'Repeating blocks',params,commands,axes:true,bounds:[-.1*size,1.1*size,-.1*size,.7*size],readouts,
  note:'P uses the printed calculation with a finite number of copies of each block. Compare successive approximations with the exact fractional calculation.'};
}
function digits(idx){
 const [head,block,shifts]=({1:['0.555',''],3:['0.055',''],4:['5.0505',''],5:['0.','05'],20:['0.','62',[0,2]],21:['0.','246',[0,3]],
  22:['0.1','5',[0,1,2]],23:['0.0','51',[0,1,3]]})[idx];
 const params=[['Decimal places',1,1,10,1]];
 const commands=['t:x=@0+.5'],features=[];
 const [whole,fraction]=head.split('.');
 (shifts||[0]).forEach((shift,i)=>{
  const all=whole+fraction+block.repeat(15);
  const boundary=whole.length+shift;
  (i?features:commands).push('h_'+i+'=Text("'+Number(all.slice(0,boundary))+'.",(-0.6,'+(-i)+'))');
  [...all.slice(boundary,boundary+10)].forEach((digit,j)=>(i||j>=fraction.length+block.length?features:commands).push('t_'+(i*10+j)+'=Text("'+digit+'",('+(j+1)+','+(-i)+'))'));
 });
 return {kind:'construction',desc:'Place value',commands,features,params,bounds:[-2,12,-4,3],
  note:'Predict the digits up to the vertical line. '+(shifts?'Compare the rows in printed order. Which tails match?':'Look for a repeating block or a final digit.')};
}
export function worksheetDecimals(id,idx){
 if(id==='1.1.03'&&fractionSets[idx])return fractions(idx);
 if(id==='1.1.14'&&idx>=24)return arithmetic(idx===24?'(3/8)/(1/2)':'(1/6)*(2/3)*(7/9)');
 if(id==='1.1.21'&&idx===30)return arithmetic('(2+3/5)*20');
 if(id==='1.1.21'&&idx===31)return {kind:'construction',desc:'Mixed lengths',params:[['Length whole part',4,1,7,1],['Width whole part',2,1,5,1]],
  commands:['A=(0,0)','B=(@0+2/5,0)','C=(x(B),@1+1/4)','D=(0,y(C))','p=Polygon(A,B,C,D)'],bounds:[-1,7,-1,5],
  readouts:[['Area (cm²)','Area(p)'],['Perimeter (cm)','2*(x(B)+y(C))']],note:'Keep the fractional parts fixed. Compare area and perimeter as a side changes.'};
 if(id==='1.2.02'&&idx<7||id==='1.2.05'&&idx<8)return shifts(id,idx);
 if(id==='1.2.04'&&idx>=24)return arithmetic(['3/0.2','12/0.8','2.4/0.3','1.26/0.18','(11.5-0.7)/12'][idx-24]);
 if(id==='1.2.14'&&[1,3,4,5,20,21,22,23].includes(idx))return digits(idx);
 if(id==='1.2.17')return recurring(idx);
}
