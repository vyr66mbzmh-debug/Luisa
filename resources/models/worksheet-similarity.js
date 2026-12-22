// First pair of measures identifies the scale factor. A third measure
// anchors the graph. Reversing the order also reverses the comparison.
const pairs={
 '3.4.04':[[3,6,2,'cm'],[20,10,16,'mm'],[8,20,10,'cm'],[6,3,8,'cm'],[3,9,4.5,'cm'],[10,14,4,'cm']],
 '3.4.05':[[3,9,5,'cm'],[22,11,26,'mm'],[12,18,5,'cm'],[10,4,16.5,'cm'],[4,7,3,'cm'],[12,12,7,'mm'],
  [4,5,3.6,'m'],[4,9,6,'cm'],[2.7,9,2.4,'cm']],
 '3.4.08':[[2,10,30,'cm','AB'],[3,9,19,'cm','CD'],[8,4,200,'cm','FE'],[3,2,9,'m','HG'],
  [6,4,450,'mm','BAC',15],[8,5,1280,'cm','FED']],
 '3.4.09':[[40,360,7,'cm','AB'],[1.5,6,.8,'m','CD'],[45,20,18,'cm','FE'],[240,15,10,'mm','HG'],[96,24,9,'cm','BAC',1176]],
 '3.4.10':[[4,20,20,'cm','AB'],[6,9,10,'cm','CD'],[40,20,200,'mm','FE'],[5,2,40,'m','HG'],
  [12,4,540,'cm','BAC',24],[13.5,4.5,2700,'cm','FDE',9]],
 '3.4.11':[[27,216,6,'cm','AB'],[180,607.5,24,'mm','CD'],[4.32,1.28,1.5,'m','FE'],[1000,8,4.5,'cm','HG'],[128,2,12,'cm','BAC',250]],
 '3.4.13':[[5,20,null,'cm','AB'],[5,20,null,'cm','AB'],[5,20,15,'cm','AB'],[20,5,360,'cm','BA'],
  [4,10,12,'cm','CD'],[10,4,50,'cm','DC'],[7,21,70,'cm','ST'],[21,7,810,'cm','TS'],
  [4,6,24,'mm','PQ'],[6,4,270,'mm','QP'],[4,6,110,'mm','PQ'],[6,4,180,'mm','QP']],
 '3.4.15':[[20,180,4,'cm','AB'],[320,5,10,'cm','DC'],[15,60,27,'cm','EF'],[171.5,4,122.5,'cm','HG'],
  [220,350,21,'cm'],[5.6,8,3,'m'],[300,2,9,'cm']],
 '3.4.16':[[8,24,5,'cm'],[3,7.5,40,'cm','AB'],[12,3,11,'cm'],[60,15,2080,'mm','BA'],[45,36,50,'mm'],
  [28,437.5,6,'cm','AB'],[857.5,160,73.5,'cm','AB'],[8.4,2.8,18,'cm']]
};
const powers={
 '3.4.08':12,'3.4.09':21,'3.4.10':13,'3.4.11':31,
 '3.4.13':[11,12,12,12,12,12,13,13,13,13,12,12],
 '3.4.15':[21,31,23,32,21,21,31],
 '3.4.16':[11,12,11,13,11,31,32,12]
};
function given(label,x){
 const step=Number.isInteger(x)&&x>=20?1:x<2||!Number.isInteger(x*10)?.01:.1;
 return [label,x,step,2*x,step];
}
function pentagons(){
 return {kind:'construction',desc:'Areas of similar pentagons',axes:true,independentAxes:true,bounds:[-.2,3,-5,80],
  params:[given('Area of A (cm²)',12),given('Coefficient of x',16),given('Constant',3),['Trial x',1,.1,3,.01]],
  commands:['f(x)=@0*x^2','g(x)=@1*x+@2','P=(@3,f(@3))','Q=(@3,g(@3))','s=Segment(P,Q)'],
  readouts:[['Area from scaling','f(@3)'],['Area from expression','g(@3)'],['Positive x','(@1+sqrt(@1^2+4*@0*@2))/(2*@0)']],
  note:'Move x until both expressions for the area of B agree. A length scale factor must be positive.'};
}
export function worksheetSimilarity(id,idx){
 if(id==='3.4.16'&&idx===8)return pentagons();
 const row=pairs[id]?.[idx];if(!row)return;
 const [a,b,c,u,names='PQ',d]=row;
 const key=id+'/'+idx;
 const pw=powers[id]?.[idx]||powers[id]||11;
 const p=Math.floor(pw/10),q=pw%10;
 const units=(n,unit=u)=>unit+['','','²','³'][n];
 const h=key==='3.4.15/5'?'litres':key==='3.4.15/6'?'g':units(p);
 const v=c==null?'factor':units(q,id==='3.4.13'&&idx>=8||key==='3.4.16/3'?'cm':u);
 const sum=['3.4.04/3','3.4.05/5','3.4.16/2','3.4.16/7'].includes(key);
 const kg=key==='3.4.15/6';
 const params=[given(names[0]+' ('+h+')',a),given(sum?'Extra ('+h+')':names[1]+' ('+(kg?'kg':h)+')',b)];
 if(c!=null)params.push(given(names[0]+' reference ('+v+')',c));
 let tx=sum?'(@0+@1)':kg?'(@1*1000)':'@1';
 let max=Math.max(a,sum?a+b:kg?b*1000:b,d||0);
 let third;
 if(key==='3.4.08/5'){
  params.push(given('E right side (cm)',7.5),given('D right side (cm)',3));
  third='(@1*@4/@3)';
 }else if(d){params.push(given(names[2]+' ('+h+')',d));third='@3';}
 const k='('+tx+'/@0)^(1/'+p+')';
 const commands=['f(x)='+(c==null?'1':'@2')+'*(x/@0)^('+q+'/'+p+')',names[0]+'=(@0,f(@0))','u:x='+tx];
 const features=[names[1]+'=('+tx+',f('+tx+'))'];
 const readouts=[['Length factor',k]];
 if(c!=null||q!==1)readouts.push([names[1]+' ('+v+')','f('+tx+')']);
 if(third){
  commands.push('w:x='+third);features.push(names[2]+'=('+third+',f('+third+'))');
  readouts.push([names[2]+' ('+v+')','f('+third+')']);
 }
 const extra=(label,value,expr)=>{
  params.push(given(label+' ('+u+')',value));
  readouts.push([expr[0]+' ('+u+')',expr[1]]);
 };
 switch(key){
  case '3.4.04/2':extra('Large height',15,['d','@3/'+k]);break;
  case '3.4.04/3':extra('Full base',10.5,['e','@3/'+k]);readouts.push(['f (cm)','f('+tx+')-@2']);break;
  case '3.4.04/4':extra('Right diagonal part',12,['h','@3/'+k]);break;
  case '3.4.04/5':extra('Extra base',2.4,['k','@3/('+k+'-1)']);params[1][2]=10.1;params[0][3]=10;readouts.push(['j (cm)','f(@1)-@2']);break;
  case '3.4.05/6':params[0][3]=4;params[1][2]=4.1;readouts.push(['x (m)','f(@1)-@2']);break;
  case '3.4.16/0':extra('DF',7.5,['AC','@3/'+k]);break;
  case '3.4.16/2':readouts.push(['x (cm)','f('+tx+')-@2']);break;
  case '3.4.16/4':extra('Upper segment',15,['y','@3/'+k]);break;
  case '3.4.16/7':readouts.push(['Shaded (cm²)','f('+tx+')-@2']);break;
 }
 const y=(c??1)*(max/a)**(q/p);
 return {kind:'construction',desc:'Similar shapes',params,commands,features,readouts,axes:true,independentAxes:true,
  bounds:[-.1*max,1.3*max,-.1*y,1.3*y],
  note:'The horizontal axis uses '+h+'. The vertical axis shows the corresponding '+(c==null?'scale factor':'measure in '+v)+'. '+(names==='PQ'&&id!=='3.4.13'?'P marks the known pair. ':'')+
   (sum?'Add the two segments to get the full length. ':'')+'Compare how lengths, areas and volumes scale.'};
}
