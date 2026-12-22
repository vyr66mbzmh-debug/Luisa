const rows={
 '5.2.07':[
  [[['Yellow',.25,.1,.35,.01],['Green',.45,.25,.55,.01],['Trial pens',10,1,100,1]],['Yellow','Pink','Green'],['@0','1-@0-@1','@1'],
   [['Not yellow','1-@0'],['Pink or yellow','1-@1'],['Yellow pens','@0*@2'],['Green pens','@1*@2']]],
  [[['Win',.4,.05,.49,.01],['Games',10,1,30,1]],['Win','Lose','Draw'],['@0','@0','1-2*@0'],
   [['Do not lose','1-@0'],['Expected wins','@0*@1']]],
  [[['White',.5,.1,.9,.01],['Black per red',2,1,6,1],['Black socks',12,1,36,1]],['White','Red','Black'],
   ['@0','(1-@0)/(1+@1)','@1*(1-@0)/(1+@1)'],[['Not white','1-@0'],['Red or white','1-@1*(1-@0)/(1+@1)'],['Total','@2*(1+@1)/(@1*(1-@0))']]],
  [[['Joy parts',6,1,15,1],['Kalia parts',11,1,20,1],['Lilly parts',3,1,10,1],['Games',20,1,50,1]],['Joy','Kalia','Lilly'],
   ['@0/(@0+@1+@2)','@1/(@0+@1+@2)','@2/(@0+@1+@2)'],[['Joy or Lilly','(@0+@2)/(@0+@1+@2)'],['Expected Kalia wins','@3*@1/(@0+@1+@2)']]]
 ],
 '5.2.08':[
  [[['Red',.42,.25,.45,.01],['Blue',.15,.05,.17,.01],['White',.31,.15,.35,.01],['Spins',500,50,1000,10]],['Red','Blue','Green','White'],
   ['@0','@1','1-@0-@1-@2','@2'],[['Not red','1-@0'],['Expected white spins','@2*@3']]],
  [[['Trial animals',10,1,100,1]],['Sheep','Pig','Cow','Goat'],['0.4','0.4*3/5','0.2','0.4*2/5'],
   [['Pig or cow','0.4*3/5+0.2'],['Sheep','0.4*@0'],['Pigs','0.4*3/5*@0'],['Cows','0.2*@0'],['Goats','0.4*2/5*@0']]],
  [[['Lemon or orange',.64,.2,.9,.01],['Orange sweets',70,10,200,1]],['Mint','Lemon','Orange','Cola'],
   ['2*(1-@0)/6','(@0-(1-@0)/6)/2','(@0+(1-@0)/6)/2','4*(1-@0)/6'],
   [['Mint or cola','1-@0'],['Total sweets','2*@1/(@0+(1-@0)/6)']]]
 ]
};
export function worksheetExclusive(id,idx){
 const row=rows[id]?.[idx];if(!row)return;
 const [inputs,names,parts,others]=row;
 const params=inputs.map(p=>p.slice());
 const commands=['O=(0,0)','s=Circle(O,4)'],features=[],readouts=[];
 let start='0';
 names.forEach((name,i)=>{
  const end=start+'+('+parts[i]+')';
  const pt=(turn,r)=>'('+r+'*cos(2*pi*('+turn+')),'+r+'*sin(2*pi*('+turn+')))';
  commands.push('s_'+i+'=Segment(O,'+pt(start,4)+')');
  features.push('t_'+i+'=Text("'+name+'",'+pt('('+start+'+'+end+')/2',4.7)+'+(-0.4,-0.1))');
  readouts.push(['P('+name+')',parts[i]]);
  start=end;
 });
 let note='Starting at the right and moving anticlockwise, the sectors represent '+names.join(', ')+'. Check that all probabilities add to one.';
 if(id==='5.2.08'&&idx===1||id==='5.2.07'&&idx===0){
  const k=idx===1?0:2;
  commands.push('A=(4*cos(2*pi/@'+k+'),4*sin(2*pi/@'+k+'))');
  note+=' A marks the turn for one item. Test which counts give whole numbers throughout.';
 }
 return {kind:'construction',desc:'Mutually exclusive events',params,commands,features,readouts:readouts.concat(others),bounds:[-8,8,-5.5,5.5],note};
}
