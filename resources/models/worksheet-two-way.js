// Row, column and grand totals live in the same grid as the original
// observations. Only the numbered cells below are givens. Blanks are
// filled by conservation of totals and explicitly stated relationships.
const revision=[
 ['7 8','Painting Karate Singing',{12:12,14:42,23:30,31:27,32:18,34:100},['22/34','11/14']],
 ['12 13','Burger Chilli',{13:72,21:59,31:85,33:150},['12/32']],
 ['Up-to-40 Over-40','French Spanish Italian',{14:54,21:15,22:20,32:29,33:31,34:100},['23/34']],
 ['Adult Child','Swim Tennis Badminton Gym',{11:19,14:21,21:6,23:13,33:20,34:40,35:100},['13/15']]
];
const data={
 '5.2.09':[
  ['7A 7B','Left Right',{11:11,13:32,22:19,31:23},['31/33','12/32']],
  ['Under-40 40-plus','Crime Romance Fantasy',{11:11,14:36,22:9,23:22,32:28,34:100},['(12+13)/34','21/31']],
  ['X Y','A B C',{12:11,14:28,23:7,33:15},['(12+13)/14','(34-33)/34']]
 ],
 '5.2.10':[
  ['11 12','Burger Pizza',{11:11,13:20,22:13,33:50}],
  ['5 6','Chocolate Vanilla',{12:23,21:18,23:46,33:100}],
  ['9A 9B','Geography History',{12:16,21:17,23:28,31:33}],
  ['1 2','Red Green Blue',{11:12,12:8,14:30,23:9,31:23,34:56}],
  ['10A 10B','Cookie Crisps Fruit',{13:7,14:25,22:10,31:18,32:19,33:12}],
  ['Dog Cat','Black White Brown',{13:21,14:54,21:12,22:16,32:30,34:100}],
  ['9 10 11','Football Netball Rugby',{12:43,13:18,21:48,23:22,24:112,31:56,42:106,43:65,44:350}],
  ['Under-18 18-40 Over-40','Swim Cycle Gym',{12:8,14:36,22:19,23:42,31:13,32:24,34:58,41:40,43:73}],
  ['7 8 9','Bus Car Tram',{11:27,14:78,22:38,23:22,31:35,32:30,42:114,43:43,44:240}]
 ],
 '5.2.11':[
  ['10 11','Art Music Drama',{13:33,14:88,21:49,22:24,32:45,34:180},['32/34','23/34']],
  ['20-24 25-29','France Italy Spain',{12:28,14:148,21:44,24:110,32:59,33:136},['24/34','13/34']],
  ['1 2','Apple Orange Banana',{12:11,14:28,21:6,23:9,31:10,32:21},['13/34','21/24']],
  ['7 8','French German Spanish',{12:45,14:145,22:52,23:73,31:86,34:310},['(21+22)/34','13/33']]
 ]
};
function complete(rows,cols,cells,grade,leisure){
 const sum=keys=>'('+keys.map(k=>cells[k]).join('+')+')';
 const eq=[];
 for(let i=1;i<=rows;i++)eq.push(Array.from({length:cols},(_,j)=>10*i+j+1));
 for(let i=1;i<=cols;i++)eq.push(Array.from({length:rows},(_,j)=>10*(j+1)+i));
 let changed=true;
 while(changed){
  changed=false;
  if(grade){
   cells[24]='('+cells[14]+'+2)';
   if(cells[11])cells[21]='(2*'+cells[11]+')';
  }
  if(leisure&&cells[32]){
   cells[12]='('+cells[32]+'/3)';
   cells[22]='(2*'+cells[12]+')';
  }
  for(const line of eq){
   const empty=line.filter(key=>!cells[key]);
   if(empty.length!==1)continue;
   const key=empty[0],end=line.at(-1),rest=line.filter(k=>k!==end&&k!==key);
   cells[key]=key===end?sum(rest):'('+cells[end]+'-'+sum(rest)+')';
   changed=true;
  }
 }
 return cells;
}
export function worksheetTwoWay(id,idx){
 const rev=id==='5.2.12';
 const group=rev?(idx<3?0:1+Math.floor((idx-3)/2)):idx;
 const row=rev?revision[group]:data[id]?.[idx];
 if(!row)return;
 const [r,c,given,prob=[]]=row;
 const rows=[...r.split(' '),'Total'],cols=[...c.split(' '),'Total'];
 const h=rows.length,w=cols.length;
 const params=[],cells={},commands=[],features=[];
 for(const [k,x] of Object.entries(given)){
  const name=rows[Math.floor(k/10)-1]+' · '+cols[k%10-1];
  cells[k]='@'+params.length;
  params.push([name,x,x-1,x+1,1]);
 }
 const leisure=rev&&group===3,grade=id==='5.2.09'&&idx===2;
 complete(h,w,cells,grade,leisure);
 // Keep both ratios integral as a printed count varies.
 if(grade){params[0][2]=11;params[3][2]=15;}
 if(rev&&group===0)params[3][2]=27;
 if(leisure)params.forEach((p,i)=>{if(i===0||i===2||i===4||i===5||i===6){p[2]=p[1]-3;p[3]=p[1]+3;p[4]=3;}});
 const a=3.7,b=1.5;
 for(let i=0;i<=h+1;i++)commands.push('h_'+i+'=Segment((0,'+(-b*i)+'),('+a*(w+1)+','+(-b*i)+'))');
 for(let j=0;j<=w+1;j++)commands.push('v_'+j+'=Segment(('+a*j+',0),('+a*j+','+(-b*(h+1))+'))');
 for(let i=0;i<=h;i++)for(let j=0;j<=w;j++){
  if(!i&&!j)continue;
  const k=10*i+j;
  const value=i&&j?cells[k]:'"'+(i?rows[i-1]:cols[j-1])+'"';
  const x=j*a+(i&&j?1.4:.4),y=-b*(i+.6);
  (!i||!j||given[k]?commands:features).push('t_'+k+'=Text('+value+',('+x+','+y+'))');
 }
 const readouts=prob.map((expr,i)=>['Probability '+(i?'(c)':'(b)'),expr.replace(/\d\d/g,k=>cells[k])]);
 return {kind:'construction',desc:'Two-way table',params,commands,features,readouts,bounds:[-.5,a*(w+1)+.5,-b*(h+1)-.5,.5],
  note:'Complete each row and column from the labelled totals. '+(leisure?'Twice as many children play tennis as adults.':grade?'Y has two more students and twice as many A grades as X.':'Identify the relevant group before choosing a denominator.')};
}
