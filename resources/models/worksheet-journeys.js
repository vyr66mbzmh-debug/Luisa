const speed=[[[0,0],[2,20]],[[0,10],[4,0]],[[0,4],[4,12]],[[0,0],[2,8],[5,8]],[[0,10],[2,10],[4,4]],
 [[0,0],[2.5,10],[4,10],[5,0]],[[0,12],[1.5,9],[2.5,9],[4,15],[5,0]]];
const distance=[[[0,0],[1.5,60],[2.5,60],[4.5,0]],[[0,0],[20,4],[50,4],[70,6],[120,0]],[[0,0],[40,12],[60,12],[80,20]]];
function journey(idx,velocity){
 const row=(velocity?speed:distance)[idx],seconds=velocity&&[1,4,6].includes(idx);
 const time=seconds?'s':!velocity&&idx?'min':'h',u=velocity?seconds?'m/s':'km/h':'km';
 const rate=velocity?seconds?'m/s²':'km/h²':'km/h';
 const max=row.at(-1)[0],high=Math.max(...row.map(p=>p[1]));
 const commands=[],params=[],readouts=[];
 row.forEach(([x,y],i)=>{
  const point='ABCDE'[i],before='ABCDE'[i-1];
  const step=max>=80?1:.1;
  let t='0';
  if(i>0){
   t='@'+params.length;
   params.push([point+' ('+time+')',x,x-Math.floor((x-row[i-1][0])/(2*step))*step+step,i<row.length-1?(x+row[i+1][0])/2:x*1.5,step]);
  }
  const value='@'+params.length;
  params.push([point+' ('+u+')',y,0,high*1.5,high>=20?1:.1]);
  commands.push(point+'=('+t+','+value+')');
  if(i){
   const dt='(x('+point+')-x('+before+'))';
   commands.push('s_'+i+'=Segment('+before+','+point+')');
   const gradient='(y('+point+')-y('+before+'))/'+dt;
   readouts.push([before+point+' ('+rate+')',velocity?gradient:'abs('+gradient+')'+(idx?'*60':'')]);
   if(!velocity)readouts.push([before+point+' ('+time+')',dt]);
  }
 });
 if(!velocity&&idx===1)readouts.push(['Journey (km)','abs(y(B)-y(A))+abs(y(C)-y(B))+abs(y(D)-y(C))+abs(y(E)-y(D))']);
 if(!velocity&&idx===2){
  params[0][3]=1;params.at(-1)[2]=2;
  commands.push('q=Segment(A,D)');
  readouts.push(['Pol (km/h)','60*(y(D)-y(A))/x(D)'],['Pol reaches B distance (min)','(y(B)-y(A))*x(D)/(y(D)-y(A))']);
 }
 return {kind:'construction',desc:velocity?'Speed–time graph':'Distance–time graph',axes:true,independentAxes:true,commands,readouts,params,
  bounds:[-.1*max,1.15*max,-.1*high,1.25*high],
  note:'Time ('+time+') runs horizontally. The vertical axis measures '+(velocity?'speed':'distance')+' ('+u+'). Compare each gradient.'+
   (!velocity&&idx===2?' Pol follows AD. Pat runs via B and C.':'')};
}
const maps=[['m',1,2,5,13,8.5,24,7,10.5],['m',1,20,3,8,4.5,120,10,65],['km',1,8,6,15,6.4,32,68,130],['miles',3,10,12,7.5,9.3,20,50,72]];
function ratio([u,a,b,...items],convert=false){
 const p=(name,x)=>[name,x,.1,x*1.5,.1];
 const params=[p('Scale (cm)',a),p('Scale ('+u+')',b)],readouts=[],commands=['f(x)=@1*x/@0','P=(@0,@1)'];
 let w=a;
 if(!items.length)readouts.push([u+' per cm','@1/@0']);
 items.forEach((x,i)=>{
  const reverse=i>2,label='ABCDEF'[i];
  params.push(p(label+' ('+(reverse?u:'cm')+')',x));
  const t='@'+(i+2);
  commands.push(label+'=('+(reverse?t+'*@0/@1,'+t:t+',f('+t+')')+')');
  readouts.push([label+' ('+(reverse?'cm':convert?'km':u)+')',(reverse?'x':'y')+'('+label+')'+(convert?'/100000':'')]);
  w=Math.max(w,reverse?x*a/b:x);
 });
 const h=w*b/a;
 return {kind:'construction',desc:'Map scale',commands,params,readouts,axes:true,independentAxes:true,bounds:[-.1*w,1.25*w,-.1*h,1.25*h],
  note:'Read map distances in centimetres horizontally and actual distances in '+u+' vertically. P fixes the scale.'};
}
export function worksheetJourneys(id,idx){
 if(id==='3.10.21'||id==='3.10.23')return journey(idx,id==='3.10.23');
 if(id==='3.10.29')return ratio(maps[idx]);
 if(id==='3.10.27'&&idx>=16)return ratio([['cm',1,4,5.5],['km',12,2.4],['cm',1,5000,4]][idx-16],idx===18);
 if(id==='3.10.03'&&idx===36)return {kind:'construction',desc:'Finish line',axes:true,bounds:[85,105,-4,5],
  params:[['Finish (m)',100,95,104,.1],['Last runner (m)',91.72,86,94,.01]],
  commands:['A=(@0,0)','B=(@1,0)','s=Segment(B,A)','t:x=@0'],
  readouts:[['Gap (cm)','100*Distance(A,B)']],note:'Compare the two positions on the metre scale. Use the gap to convert to centimetres.'};
}
