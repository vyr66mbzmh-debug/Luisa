import {study} from './studies.js';
const param=(s,x)=>[s,x,0,Math.max(x*2,10),Number.isInteger(x)?1:.01];
export function applications(raw,label,code){
 const t=raw.replace(/[$]|\\,|(?<=\d),(?=\d{3}\b)/g,'').replace(/\^?\\circ/g,'°').split('<svg')[0];
 const build=(desc,params,commands,readouts,bounds,features=[],axes=false,note='Change one input at a time and compare the result with the original question.')=>
  [{kind:'construction',label,desc,params,commands,readouts,bounds,features,axes,independentAxes:axes,note}];
 const plot=(title,inputs,curves,results,w,h,extra=[])=>build(title,inputs,curves.map((c,i)=>'fgh'[i]+'(x)='+c),results,[-w*.15,w,-h*.15,h],extra,true);
 const mk=(title,inputs,values,results)=>build(title,inputs,values.map((x,i)=>'s'+i+'=Segment((0,'+i+'),('+x+','+i+'))'),results,[-.2,1.3,-.5,values.length-.5],[],true);
 const change=t.match(/costs £(\d+).*rises by (\d+)%.*falls by (\d+)%/);
 if(change)return plot('Two changes',[param('Starting price',+change[1]),param('Rise (%)',+change[2]),param('Fall (%)',+change[3])],
  ['x*(1+@1/100)','x*(1+@1/100)*(1-@2/100)','x'],[['After rise','f(@0)'],['After fall','g(@0)'],['Net change','g(@0)-@0']],+change[1]*1.5,+change[1]*2,['P=(@0,g(@0))']);
 const sim=t.match(/(?:corresponding lengths|lengths are) (\d+) cm and (\d+) cm.*?(volume|area)(?: is)? (\d+) cm/i);
 const bottle=t.match(/height (\d+)cm and volume (\d+)ml.*?height (\d+)cm/);
 if(sim||bottle){
  const [a,b,c]=sim?[+sim[1],+sim[2],+sim[4]]:[+bottle[1],+bottle[3],+bottle[2]];
  const power=sim?.[3]==='area'?2:3;
  return plot(power===2?'Similar areas':'Similar volumes',[param('First length',a),param('Second length',b),param(power===2?'First area':'First volume',c)],['@2*(x/@0)^'+power],
   [['Length factor','@1/@0'],['New measure','f(@1)']],b*1.35,c*(b/a)**power*1.5,['A=(@0,@2)','B=(@1,f(@1))']);
 }
 if(t.includes('volumes 3.7cm'))return plot('Two possible heights',[param('First volume',3.7),param('Second volume',9),param('Height',5)],['@2*(x/@0)^(1/3)','@2*(x/@1)^(1/3)'],[['Larger','f(@1)'],['Smaller','g(@0)']],12,9,['A=(@1,f(@1))','B=(@0,g(@0))']);
 const scale=t.match(/scale 1(?::| to )(\d+).*?(?:is |driveway is )(\d+) *(cm|km)/i);
 if(scale){
  const d=scale[3]==='km',s=+scale[1],v=+scale[2],x=d?v*100000/s:v;
  return plot('Map centimetres and real metres',[param('Scale denominator',s),param(d?'Actual (km)':'Plan (cm)',v)],['x*@0/100'],[[d?'Plan (cm)':'Actual (m)',d?'@1*100000/@0':'f(@1)']],x*1.4,x*s*.014,[d?'A=(@1*100000/@0,@1*1000)':'A=(@1,f(@1))']);
 }
 const rect=t.match(/rectangle is (\d+) cm longer.*area is (\d+)/);
 if(rect)return plot('Width and area',[param('Extra length (cm)',+rect[1]),param('Area (cm²)',+rect[2])],['If(x>=0,x*(x+@0))','@1'],
  [['Width','(sqrt(@0^2+4*@1)-@0)/2'],['Perimeter','2*sqrt(@0^2+4*@1)']],Math.sqrt(+rect[2])*1.4,+rect[2]*1.5);
 if(t.includes('perimeter 24 m')||t.includes('20 m of fencing')){
  const wall=t.includes('wall');
  return plot('Width and area',[param('Length available (m)',wall?20:24),param('Trial width (m)',2)],
   [wall?'If(x>=0&&2*x<=@0,x*(@0-2*x))':'If(x>=0&&2*x<=@0,x*(@0/2-x))'],[['Area','f(@1)']],14,60,['P=(@1,f(@1))']);
 }
 const mean=t.match(/(\d+) pupils have mean score (\d+). Another (\d+) join and the combined mean is (\d+)/);
 if(mean||t.includes('mean height of four trees')){
  const [a,b,c,d]=mean?mean.slice(1).map(Number):[4,14,1,16];
  return plot('Weighted mean',[param('First group size',a),param('First mean',b),param('Additional group size',c),param('Combined mean',d)],
   ['(@0*@1+@2*x)/(@0+@2)','@3'],[['New group mean','((@0+@2)*@3-@0*@1)/@2']],d*2.5,d*1.8);
 }
 if(t.includes('80 miles in 1 hour')||t.includes('135 km in 90 minutes')){
  const miles=t.includes('miles'),a=miles?80:135,b=miles?75:90;
  return plot('Minutes and distance',[param(miles?'Miles':'Kilometres',a),param('Minutes',b)],['@0*x/@1'],[[miles?'mph':'km/h','f(60)']],110,180,['A=(@1,@0)','B=(60,f(60))']);
 }
 if(t.includes('uniformly from 20 to 8'))return plot('Speed and time',[param('Initial speed',20),param('Final speed',8),param('Seconds',3)],['If(x>=0&&x<=@2,@0+(@1-@0)*x/@2)'],[['Acceleration','(@1-@0)/@2'],['Distance','(@0+@1)*@2/2']],5,25,['p=Polygon((0,0),(@2,0),(@2,@1),(0,@0))']);
 if(t.includes('block of zinc'))return plot('Mass and volume',[param('Zinc volume',50),param('Zinc mass',357),param('Copper density',8.96),param('Copper volume',120)],['x*@1/@0','x*@2'],
  [['Zinc density','@1/@0'],['Copper mass','g(@3)'],['Brass density','(@1+g(@3))/(@0+@3)']],210,1600,['A=(@0,@1)','B=(@3,g(@3))','C=(@0+@3,@1+g(@3))']);
 if(t.includes('3 amps when 16'))return plot('Current against power',[param('Power (W)',16),param('Current (A)',3)],['@1*sqrt(x/@0)'],[['Constant','@1/sqrt(@0)']],45,7,['P=(@0,@1)']);
 if(t.includes('three rakes')||t.includes('three teas')){
  const tea=t.includes('three teas'),[a,b,c,d,u,v]=tea?[3,2,2,5,8.85,13.05]:[3,2,1,3,46,41];
  return plot(tea?'Tea and coffee':'Rakes and spades',[param('First cost',u),param('Second cost',v)],
   ['(@0-'+a+'*x)/'+b,'(@1-'+c+'*x)/'+d],[[tea?'Tea':'Rake','x(P)'],[tea?'Coffee':'Spade','y(P)']],u*.45,u*.5,['P=Intersect(f,g)']);
 }
 if(t.includes('add to 88'))return plot('Two numbers',[param('Sum',88),param('Difference',37)],['@0-x','x-@1'],[['Larger','x(P)'],['Smaller','y(P)']],100,100,['P=Intersect(f,g)']);
 if(t.includes('Mavis subtracts'))return build('Same starting number',[param('Multiplier',3),param('Add',16),param('Subtract',4),param('Second multiplier',2)],['f(x)=@0*x+@1','g(x)=(x-@2)*@3'],[['Input','x(P)'],['Output','y(P)']],[-40,10,-60,30],['P=Intersect(f,g)'],true);
 if(t.includes('multiplied by 5 and then 9'))return plot('Reverse the operations',[param('Multiply',5),param('Add',9),param('Result',49)],['@0*x+@1','@2'],[['Input','(@2-@1)/@0']],12,70);
 if(t.includes('cumulative frequency graph joins'))return build('Linear interpolation',[param('Target frequency',20)],['A=(30,18)','B=(40,26)','s=Segment(A,B)','l: y=@0'],[['Value','x(P)']],[25,45,14,30],['P=Intersect(s,l)'],true);
 const h=t.match(/0–(\d+) and \d+–(\d+).*densities (\d+) and (\d+)/i);
 if(h)return build('Half of the total area',[param('First boundary',+h[1]),param('End',+h[2]),param('First density',+h[3]),param('Second density',+h[4])],
  ['p=Polygon((0,0),(@0,0),(@0,@2),(0,@2))','q=Polygon((@0,0),(@1,0),(@1,@3),(@0,@3))'],
  [['Frequency','@0*@2+(@1-@0)*@3'],['Median','If(@0*@2>=(@1-@0)*@3,(@0*@2+(@1-@0)*@3)/(2*@2),@0+((@1-@0)*@3-@0*@2)/(2*@3))']],[-2,+h[2]*1.1,-.5,6],['M=(If(@0*@2>=(@1-@0)*@3,(@0*@2+(@1-@0)*@3)/(2*@2),@0+((@1-@0)*@3-@0*@2)/(2*@3)),0)','l: x=x(M)'],true);
 if(t.includes('4 squares wide'))return build('Area of a bar',[param('Width',4),param('Height',3),param('Pupils per square',2)],['q=Polygon((0,0),(@0,0),(@0,@1),(0,@1))'],[['Frequency','Area(q)*@2']],[-1,7,-1,5],[],true);
 if(t.includes('0.47')&&t.includes('93'))return plot('Expected tails',[['Tails',.47,0,1,.01],param('Flips',93)],['@0*x'],[['Heads','1-@0'],['Expected tails','f(@1)']],120,100,['P=(@1,f(@1))']);
 if(t.includes('7 red ones and 3 green'))return [{label,...study('bag',[7,3,1])}];
 if(t.includes('wins any match with probability 0.6'))return plot('One win each',[['Win probability',.6,0,1,.01]],['2*x*(1-x)'],[['One win each','f(@0)']],1.1,.65,['P=(@0,f(@0))']);
 if(t.includes('four is not seen at all'))return [4,11].flatMap((a,i)=>build(i?'Total excluded':'Face excluded',[[i?'Total':'Face',a,i?2:1,i?12:6,1]],['s=Sequence(Sequence((i,j),j,1,6),i,1,6)'],
  [['Probability',i?'1-(6-abs(@0-7))/36':'25/36']],[0,7,0,7],['p=Sequence(Sequence(If('+(i?'i+j≠@0':'i≠@0&&j≠@0')+',(i,j)),j,1,6),i,1,6)'],true));
 const ratio=t.match(/(\d+):(\d+).*?(?:difference is|longer is) (\d+)/i);
 if(ratio)return plot('Difference between shares',[param('First parts',+ratio[1]),param('Second parts',+ratio[2]),param('Difference',+ratio[3])],['@0*x','@1*x','(@1-@0)*x'],[['First','f(@2/(@1-@0))'],['Second','g(@2/(@1-@0))']],12,55,['P=(@2/(@1-@0),@2)']);
 if(t.includes('60 tokens'))return mk('Three colours',[param('Total',60),param('Red',18),param('Green',10)],['@1/@0','@2/@0','(@0-@1-@2)/@0'],[['Blue','@0-@1-@2'],['Common divisor','GCD(GCD(@1,@2),@0-@1-@2)']]);
 if(t.includes('34 sheep'))return plot('Sheep and horses',[param('Sheep',34),param('Sheep parts',2),param('Horse parts',5)],['x*@2/@1'],[['Horses','f(@0)']],60,130,['P=(@0,f(@0))']);
 const beads=t.match(/contains (\d+) red and (\d+) blue beads.*ratio (\d+):(\d+)/);
 if(beads)return plot('Add red beads',beads.slice(1).map((x,i)=>param(['Red','Blue','Red parts','Blue parts'][i],+x)),['(@0+x)/@1','@2/@3'],[['Add','@1*@2/@3-@0']],15,2);
 if(t.includes('8 left-handed girls'))return mk('Left-handed share by class',[param('First left',8),param('First right',22),param('Second right',20),param('Third total',22),param('Year total',88)],['@0/(@0+@1)','3/13','2/11','1/5'],
  [['First common divisor','GCD(@0,@1)'],['Second left','3*@2/10'],['Third left','2*@3/11'],['Year left','@0+3*@2/10+2*@3/11+(@4-@0-@1-13*@2/10-@3)/5']]);
 const round=t.match(/Round ([\d.]+) to (\d+) significant/i);
 if(round)return [{label,...study('rounding',[+round[1]],{unit:10**(Math.floor(Math.log10(+round[1]))-+round[2]+1)})}];
 if(t.includes('38.2 and 67000'))return [38.2,67000].map((v,i)=>({label,...study('rounding',[v],{unit:i?10000:10,desc:'Round '+v})}));
 if(code==='10-37'&&/(?:nearest ten|nearest 100)/.test(t)&&/260|300/.test(t)){
  const v=t.includes('260')?260:300,h=v===260?5:50;
  return build('Rounding interval',[param('Rounded value',v),param('Half unit',h)],['A=(@0-@1,0)','B=(@0+@1,0)','s=Segment(A,B)'],[['Lower bound','x(A)'],['Upper bound (excluded)','x(B)'],...(/crowd|people/.test(t)?[['Last integer','x(B)-1']]:[])],[v-2*h,v+2*h,-1,1],[],true);
 }
 if(code==='10-37'&&/410g|13cm|100 yards/.test(t)){
  const cake=t.includes('410g'),[a,b,h]=cake?[410,90,5]:t.includes('13cm')?[13,6,.5]:[100,70,5];
  return build('Bounds on two measures',[param('First',a),param('Second',b),param('Half unit',h)],['p=Polygon((@0-@2,@1-@2),(@0+@2,@1-@2),(@0+@2,@1+@2),(@0-@2,@1+@2))'],
   [['Lower bound',cake?'@0-@1-2*@2':'(@0-@2)*(@1-@2)'],['Upper bound',cake?'@0-@1+2*@2':'(@0+@2)*(@1+@2)']],[a-2*h,a+2*h,b-2*h,b+2*h],[],true);
 }
 return [];
}
