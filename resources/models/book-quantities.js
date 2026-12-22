import {compareSolids,measureShape} from './book-scale.js';
import {model} from './book-geometry.js';
// A horizontal track records each input relative to its printed value.
// A dependent track responds to the entire relationship. Its numerical
// value is concealed until the teacher asks to see measures.
const tidy=x=>Number(x.toPrecision(11));
function track(desc,labels,values,formula,unit='Result'){
 const params=labels.split('|').map((s,i)=>{
  const v=values[i];
  const whole=s.endsWith('#');
  const step=whole?1:10**Math.max(-6,Math.floor(Math.log10(v))-2);
  const delta=whole?Math.max(1,Math.floor(v*.15)):tidy(step*Math.max(1,Math.floor(v*.15/step)));
  return [s.replace('#',''),v,Math.max(step,tidy(v-delta)),tidy(v+delta),step];
 });
 // The printed point is the reference for each scale, including the
 // dependent quantity. Only expressions authored below are used here.
 const ref=formula.replace(/@(\d+)/g,(_,i)=>'('+values[i]+')');
 const commands=['base=Segment((5,0),(5,'+(params.length+1)+'))'];
 function addBar(i,scale){
  const y=params.length-i+1;
  commands.push('bar'+i+'=Segment((0,'+y+'),(5*('+scale+'),'+y+'))');
 }
 values.forEach((v,i)=>addBar(i,'@'+i+'/'+v));
 addBar(values.length,'('+formula+')/('+ref+')');
 return {...model(desc,params,[-1,12,-1,params.length+2],commands,[],
  'The line marks the starting value on each scale. The last bar shows the relative change in '+unit.toLowerCase()+'.'),readouts:[[unit,formula]]};
}
function growth(value,rate,years,decline=false){
 const f='@0*(1'+(decline?'-':'+')+'@1/100)';
 const commands=['start=Segment((0,0),(10,0))'];
 for(let i=0;i<=years;i++){
  const x=10*i/years;
  commands.push('bar'+i+'=Segment(('+x+',0),('+x+',5*(1'+(decline?'-':'+')+'@1/100)^'+i+'))');
 }
 return {...model(decline?'Annual depreciation':'Compound interest',[['Initial amount',value],['Annual rate (%)',rate,0,Math.max(rate+2,5),.1]],[-1,11,-1,8],
  commands,[],'The first bar represents the original amount. Each following bar represents one more year.'),
  readouts:[['Final amount',f+'^'+years],['Change',f+'^'+years+'-@0']]};
}
function shade(){
 const commands=['partA=Polygon((0,8-@0),(2,8-@0),(2,8),(0,8))',
  'partB=Polygon((4,8-@0),(6,8-@0),(6,8*@1/100),(4,8*@1/100))',
  'partC=Polygon((8,0),(10,0),(10,8*@1/100),(8,8*@1/100))',
  'lower=Segment((2,8-@0),(4,8-@0))','upper=Segment((6,8*@1/100),(8,8*@1/100))'];
 for(let x=0;x<=8;x+=4)commands.push('box'+x+'=Polygon(('+x+',0),('+(x+2)+',0),('+(x+2)+',8),('+x+',8))');
 return model('Fraction shaded',[['Eighths in A',5,4,7,1],['Percent in C',80,55,95,1]],[-2,12,-1,9],commands);
}
function percentage(n){
 const rates={21:[18000,4,3],22:[7200,2.5,3],25:[750000,15,3,true],26:[20000,1.5,3],27:[4500,2.4,4],28:[50000,2.4,3],
  30:[160000,4,3,true],31:[40000,3.5,3],32:[8500,2.3,3],33:[40000,2,3],34:[1200,8,3],35:[20000,19,3,true],36:[170000,8,3,true],
  37:[6000,1.5,4],38:[150000,18,3,true],39:[18000,15,4,true],40:[5200,2.5,4],44:[2000,4,3]};
 if(n===20)return shade();
 const data={
  1:['Table sale','Cost|Sale price',[465,520],'100*(@1-@0)/@0','Profit (%)'],
  2:['Dessert','Price|Increase (%)',[4.25,8],'@0*(1+@1/100)','New price'],
  3:['Gold','Cost|Grams|Decrease (%)|Required grams',[14000,5,7.5,20],'@0/@1*(1-@2/100)*@3','Cost'],
  4:['Salary','Previous salary|Increase (%)',[180000,3],'@0*(1+@1/100)','New salary'],
  5:['Reduced price','Price paid|Reduction (%)',[1080,20],'@0/(1-@1/100)','Original price'],
  6:['Walking','Saturday|Increase (%)',[10800,7],'@0*(1+@1/100)','Steps'],
  7:['Hat','Price paid|Reduction (%)',[20.4,15],'@0/(1-@1/100)','Original price'],
  8:['Petrol','Price per litre|Increase (%)|Litres',[1.26,5,30],'@0*@2/(1+@1/100)','Cost'],
  9:['Population','2017|2019',[7500,8265],'100*(@1-@0)/@0','Increase (%)'],
  10:['Mixer','Saving|Reduction (%)',[22.5,15],'100*@0/@1','Original price'],
  11:['Fridge','Price paid|Reduction (%)',[6225,17],'@0/(1-@1/100)','Original price'],
  12:['Juice','Bottles#|Cost|Each sale',[12,21,2.45],'100*(@0*@2-@1)/@1','Profit (%)'],
  13:['Insurance','2016|2017|2018',[500,545,592],'100*(@2/@1-@1/@0)','Difference in rates'],
  14:['Pay','First salary|Second salary|Increase (%)',[20000,19200,8],'100*(@0*(1+@2/100)/@1-1)','Second increase (%)'],
  15:['Distance','April|Increase (%)',[943,15],'@0/(1+@1/100)','March (km)'],
  16:['Car production','2016|First six months (monthly)#|Last six months (monthly)#',[350,25,45],'100*(6*(@1+@2)/@0-1)','Increase (%)'],
  17:['Gold price','February|March',[1126.5,1236.5],'100*(@1/@0-1)','Increase (%)'],
  18:['Ticket price','Increase (%)|Decrease (%)',[15,8],'100*((1+@0/100)*(1-@1/100)-1)','Overall change (%)'],
  19:['Savings','2020 total|2021 monthly',[720,78],'100*(12*@1/@0-1)','Increase (%)'],
  23:['Cars','Cash price|Deposit|Payments#|Monthly instalment',[32000,18000,14,1160],'100*((@1+@2*@3)/@0-1)','Difference (%)'],
  24:['Holidays','First price|Discount (%)|Second price',[1600,16,1400],'100*(1-@0*(1-@1/100)/@2)','Second discount (%)'],
  29:['Two banks','Initial amount|G annual (%)|H two years (%)',[5000,1.6,2.9],'@0*((1+@1/100)^2-1-@2/100)','Interest difference'],
  41:['Two banks','Initial amount|Annual (%)|Fixed interest',[25000,4.5,1150],'@0*((1+@1/100)^3-1)-3*@2','Interest difference'],
  42:['Final year','Initial amount|First two years (%)|Final balance',[6000,1.5,6311.16],'100*(@2/(@0*(1+@1/100)^2)-1)','Rate (%)'],
  43:['Six years','Initial amount|Final balance',[8000,8877.62],'100*((@1/@0)^(1/6)-1)','Rate (%)'],
  45:['Three years','Initial amount|First year (%)|Final balance',[200000,1.8,209754],'100*(sqrt(@2/(@0*(1+@1/100)))-1)','Rate (%)'],
  46:['House value','Decrease (%)|Overall gain (%)',[15,2.85],'100*(sqrt((1+@1/100)/(1-@0/100))-1)','Annual rate (%)'],
  47:['Languages','Students#|French#|German (%)',[180,15,45],'100*(@0/(@1+@0*@2/100)-1)','Relative percentage'],
  48:['Candles','Wax (kg)|Per candle (g)|Price|Discount (%)',[6.3,210,13,20],'1000*@0/@1*@2*(2/5+3/5*(1-@3/100))','Revenue'],
  49:['Melons','Boxes#|Cost per box|Melons per box#|Price|Profit (%)',[12,15,12,1.6,15],'(@0*@1*(1+@4/100)-@0*@2*3/4*@3)/(@0*@2/4)','Reduced price'],
  50:['Books','Books#|Cost each|First price|Second price|Third price|Second (%)',[120,4,5,7,8,40],'100*((@0*(@2/2+@3*@5/100+@4*(1/2-@5/100)))/(@0*@1)-1)','Profit (%)'],
  51:['Three shares','Third amount|Increase (%)',[31.5,20],'@0/(7/8)*(1+@1/100)','First amount'],
  52:['Working hours','A parts#|B parts#|B full time (%)',[3,4,24],'(@0*4/5+@1*@2/100)/(@0+@1)','Full-time fraction'],
  53:['Shares','Total|Second (%)|Third increase (%)',[861,65,22],'@0/(2+(@1+@2)/100)','First share'],
  54:['Mugs','Mugs#|Cost|Medium (%)|Small|Medium|Large',[150,1140,32,8.5,11.2,14.2],'100*(@0*(@3*2/5+@4*@2/100+@5*(3/5-@2/100))/@1-1)','Profit (%)'],
  55:['Rectangle','Length increase (%)|Width decrease (%)',[20,35],'100*(1-(1+@0/100)*(1-@1/100))','Area reduction (%)']
 };
 if(n===55)return {...model('Rectangle',[['Length increase (%)',20,0,60,1],['Width decrease (%)',35,0,60,1]],[-2,16,-1,8],
  ['before=Polygon((0,0),(9,0),(9,6),(0,6))','after=Polygon((0,0),(9*(1+@0/100),0),(9*(1+@0/100),6*(1-@1/100)),(0,6*(1-@1/100)))'],[],
  'L and W are free. Compare the areas before and after both changes.'),readouts:[['Area reduction (%)',data[55][3]]]};
 const extra={
  1:['Armchair','Normal price|Reduction (%)',[550,12],'@0*(1-@1/100)','Sale price'],
  2:['Lasagne','New price|Increase (%)',[9.45,8],'@0/(1+@1/100)','Original price'],
  4:['Camera','Price paid|Reduction (%)',[6630,15],'@0/(1-@1/100)','Original price'],
  9:['T-shirt','Price paid|Reduction (%)',[31.5,30],'@0/(1-@1/100)','Original price'],
  13:['Discount','Amount paid|Reduction (%)',[952,15],'@0/(1-@1/100)-@0','Saving'],
  16:['Income','Extra income|Increase (%)',[500000,8],'100*@0/@1','Previous income'],
  17:['Gold price in July','February|Increase (%)',[1126.5,19],'@0*(1+@1/100)','July price'],
  19:['Coupons','Accommodation|Flights|A (%)|B (%)',[1600,800,18,12.5],'@0*@2/100-(@0+@1)*@3/100','Difference in savings'],
  23:['Van','Current value|Decrease (%)',[39865,15],'@0/(1-@1/100)','Original value'],
  25:['Salary','Previous salary|Increase (%)',[3130000,4],'@0*(1+@1/100)','New salary'],
  30:['Salary','New salary|Increase (%)',[252000,5],'@0/(1+@1/100)','Previous salary'],
  31:['Investment','Final value|Decrease (%)',[30481,6.5],'@0/(1-@1/100)','Original value'],
  32:['House','Final value|Increase (%)|Decrease (%)',[687700,15,8],'@0/((1+@1/100)*(1-@2/100))','Original value'],
  44:['Investment','Final value|Decrease (%)',[1365,9],'@0/(1-@1/100)','Original value'],
  50:['Book','Current value|Increase (%)',[15,20],'@0/(1+@1/100)','Original value']
 };
 const primary=rates[n]?growth(...rates[n]):track(...data[n]);
 return !extra[n]?primary:n===25?[track(...extra[n]),primary]:[primary,track(...extra[n])];
}
function measures(n){
 const data={
  1:['Flight','Distance (km)|Hours#|Minutes#',[7800,9,45],'@0/(@1+@2/60)','Speed (km/h)'],
  2:['Train','Distance (km)|Hours#|Minutes#',[429,6,39],'@0/(@1+@2/60)','Speed (km/h)'],
  3:['Force and area','Force (N)|Area (cm²)',[810,120],'10000*@0/@1','Pressure (N/m²)'],
  4:['Box','Length (m)|Width (m)|Pressure (N/m²)',[2,1.25,42],'@0*@1*@2','Force (N)'],
  6:['Volume units','Volume (m³)',[32.4],'@0*100^3','Volume (cm³)'],
  7:['Speed units','Speed (km/h)',[90],'@0*1000/3600','Speed (m/s)'],
  8:['Flight','Speed (km/h)|Hours#|Minutes#',[820,9,36],'@0*(@1+@2/60)','Distance (km)'],
  9:['Train','Distance (km)|Hours#|Minutes#',[433.5,3,24],'@0/(@1+@2/60)','Speed (km/h)'],
  10:['Flight','Speed (km/h)|Hours#|Minutes#',[650,6,42],'@0*(@1+@2/60)','Distance (km)'],
  11:['Train','Distance (km)|Minutes#',[30.5,8],'60*@0/@1','Speed (km/h)'],
  12:['Flight','Distance (km)|Hours#|Minutes#',[2470,3,36],'@0/(@1+@2/60)','Speed (km/h)'],
  13:['Rocket','Distance (km)|Speed (km/h)',[100,28440],'3600*@0/@1','Time (s)'],
  14:['Two journeys','Speed (km/h)|Hours#|Minutes#|Second time (h)',[90,2,42,3],'@0*(@1+@2/60)/@3','Second speed (km/h)'],
  15:['Speed conversion','x (km/h)',[1],'@0*1000/3600','Speed (m/s)'],
  16:['Speed conversion','w (m/s)',[1],'@0*3600/1000','Speed (km/h)'],
  17:['Gold bar','Density (g/cm³)|Volume (cm³)',[19.3,150],'@0*@1','Mass (g)'],
  18:['Cylinder','Volume (cm³)|Height (cm)|Force (N)',[1575,21,84],'@2*@1/@0','Pressure (N/cm²)'],
  19:['Gold blocks','Mass (kg)|Density (g/cm³)|Width (cm)|Height (cm)|Length (cm)',[5.73,19.32,1.5,2,8],'1000*@0/(@1*@2*@3*@4)','Equivalent blocks'],
  20:['Box','Force (N)|Length (m)|Pressure (N/m²)',[27,1.2,30],'@0/(@1*@2)','Width (m)'],
  21:['Square face','Side (m)|Pressure (N/m²)',[1.5,34.8],'@0^2*@1','Force (N)'],
  22:['Speed units','Speed (m/s)',[50],'@0*3600/1000','Speed (km/h)'],
  23:['Speed units','Speed (m/s)',[22],'@0*3600/1000','Speed (km/h)'],
  24:['Metal sphere','Radius (cm)|Mass (g)',[1.5,109.6],'3*@1/(4*pi*@0^3)','Density (g/cm³)'],
  25:['Box faces','Force (N)|Length (m)|Width (m)|Height (m)',[105,5,4,3],'@0/min(@2*@3,min(@1*@3,@1*@2))-@0/max(@2*@3,max(@1*@3,@1*@2))','Pressure difference'],
  26:['Cube','Force (N)|Pressure (N/cm²)',[56,.14],'(sqrt(@0/@1))^3','Volume (cm³)'],
  27:['Cylinder','Radius (cm)|Volume (cm³)',[8,1208],'@1/(pi*@0^2)','Height (cm)'],
  28:['Iron cylinder','Diameter (cm)|Height (cm)|Mass (kg)',[18,3.5,7.04],'1000*@2/(pi*(@0/2)^2*@1)','Density (g/cm³)'],
  29:['Aluminium cylinder','Radius (cm)|Mass (kg)|Density (kg/cm³)',[10,5.4,.0027],'@1/(@2*pi*@0^2)','Height (cm)'],
  30:['Platinum','Radius (cm)|Length (cm)|Density (g/cm³)|Limit (kg)',[2.5,15,21.5,30],'1000*@3/(pi*@0^2*@1*@2)','Equivalent cylinders'],
 };
 if(n===27)return [measureShape(27,track(...data[27])),track('Wood','Volume (cm³)|Density (g/cm³)',[1208,1.25],'@0*@1/1000','Mass (kg)')];
 if(data[n])return measureShape(n,track(...data[n]));
}
function similar(n){
 const data={
  5:['Towers','A (m)|B (m)|Model A (cm)',[187,147,90],'@2*@1/@0','Model B (cm)'],
  9:['Vases','Volume A|Volume B|Area B',[405,960,928],'@2*(@0/@1)^(2/3)','Area A'],
  10:['Vases','Height A|Height B|Area A',[24,36,960],'@2*(@1/@0)^2','Area B'],
  11:['Bottles','Area A|Area B|Volume B',[240,540,2025],'@2*(@0/@1)^(3/2)','Volume A'],
  12:['Vases','Height A|Height B|Volume difference',[10,15,1197],'@2/((@1/@0)^3-1)','Volume A'],
  13:['Solids','Area A|Area B|Volume B|Volume C',[4,9,125,343],'sqrt(@0/@1)*(@2/@3)^(1/3)','Height A / height C'],
  14:['Vases','Area parts A|Area parts B|Volume difference',[64,25,541.8],'@2/((@0/@1)^(3/2)-1)','Volume B'],
  16:['Vases','Height A|Height B|Total area',[9,13,1800],'@2/(1+(@1/@0)^2)','Area A'],
  17:['Solids','Area R|Volume R|Area S',[108,135,300],'@1*(@2/@0)^(3/2)','Volume S'],
  18:['Solids','Volume A|Volume B|Area B',[1836,4352,1120],'@2*(@0/@1)^(2/3)','Area A'],
  19:['Solids','Area A|Area B|Volume B',[384,864,2457],'@2*(@0/@1)^(3/2)','Volume A'],
  20:['Statue','Area|Model area|Model volume',[3600,625,750],'@2*(@0/@1)^(3/2)','Volume'],
  21:['Vases','Height A|Height B|Area difference',[30,12,178.5],'@2/(1-(@1/@0)^2)','Area A'],
  22:['Statues','Volume reduction (%)',[20],'100*(1-(1-@0/100)^(2/3))','Area reduction (%)']
 };
 if(data[n])return compareSolids(n,track(...data[n]));
}
function means(n){
 const sets={5:[15,24,25,18],6:[5,398,6,401],7:[7,42,8,50],8:[5,28,2,26.5],10:[30,26.8,13,25],11:[10,79.2,3,68],12:[4,11800,3,13207],25:[60,72.6,28,75],40:[32,55,28,52],41:[60,72.6,28,75]};
 if(n===9)return track('Coins','Boys#|Mean|Girls#|Total for girls#',[12,5.5,8,18],'(@0*@1+@3)/(@0+@2)','Combined mean');
 if(!sets[n])return;
 const add=[5,12,40].includes(n),op=add?'+':'-';
 return track('Group totals','First count#|First mean|Second count#|Second mean',sets[n],
  n===6||n===7?'@2*@3-@0*@1':'(@0*@1'+op+'@2*@3)/(@0'+op+'@2)',n===6||n===7?'Extra value':'Mean');
}
export function quantities(group,n){
 switch(group){
 case 'B01-1':return similar(n);
 case 'B02-3':return measures(n);
 case 'B04-1':
  if(n===18)return track('Monthly income','Other expenses',[420],'@0/(1-1/3-1/5)','Income');
  if(n===19)return track('Musicians','Children#|Girls parts#|Boys parts#',[60,3,1],'@0*(3*@1/5+4*@2/5)/((@1+@2)*@0)','Fraction');
  if(n>=16)return percentage(({16:20,17:51,20:49,21:48})[n]);
  break;
 case 'B04-3':return means(n);
 case 'B06-1':return percentage(n);
 case 'B09-1':if(n===16)return track('Tins','Total#|Multiple#|Difference#',[137,4,7],'(@0+@2)/(2+@1)-@2','Tin C');
 }
}
