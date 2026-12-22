const comp=(name,n)=>[name,n,n-4,n+4,.5];
const workspace=(desc,params,commands,features,readouts,r,note)=>({
 kind:'construction',desc,params,commands,features,readouts,note,axes:true,bounds:[-r,r,-r,r]
});
function add(idx){
 const [name,x,y,u,v,sign]=[
  ['ab',1,2,4,2,1],['cd',-2,-3,3,-2,-1],['ab',3,3,-2,1,1],['cd',1,3,4,-1,1],['ab',5,2,2,-1,-1],
  ['ef',7,1,-3,4,1],['cd',-2,5,1,4,-1],['ba',6,-3,0,4,-1],['fe',2,-1,-6,1,-1],['ab',8,0,-2,-5,1]
 ][idx];
 const params=[comp(name[0]+' x',x),comp(name[0]+' y',y),comp(name[1]+' x',u),comp(name[1]+' y',v)];
 const commands=['O=(0,0)','A=(@0,@1)','u=Vector(O,A)'],features=[],readouts=[];
 if(idx===9)params.push(comp('c x',-3),comp('c y',7));
 const cases=idx===2?[[1],[-1]]:idx===9?[[1,1],[1,-1],[-1,-1]]:[[sign]];
 cases.forEach(([b,c],i)=>{
  const B='B_'+i,C='C_'+i,P=c?C:B;
  commands.push(B+'=(@0+'+b+'*@2,@1+'+b+'*@3)','v_'+i+'=Vector(A,'+B+')');
  if(c)commands.push(C+'=(x('+B+')+'+c+'*@4,y('+B+')+'+c+'*@5)','w_'+i+'=Vector('+B+','+C+')');
  features.push('r_'+i+'=Vector(O,'+P+')');
  const label=cases.length===1?'':('('+'i'.repeat(i+1)+') ');
  readouts.push([label+'Horizontal','x('+P+')'],[label+'Vertical','y('+P+')']);
 });
 return workspace('Vector addition',params,commands,features,readouts,idx===9?15:10,
  'Place the tail of each arrow at the end of the previous one. Reversing a vector changes the signs of both components.');
}

function magnitude(idx){
 const [x,y,u,v]=[[2,3],[4,-2],[5,1],[-4,5],[8,-6],[-7,2.5],[5,3],[6,-2,-1,14],[-3,5,-1,-2],[2,-1]][idx];
 const params=[comp('Horizontal',x),idx===6?['Vertical radicand',3,1,20,1]:comp('Vertical',y)];
 const commands=['O=(0,0)','A=(@0,'+(idx===6?'sqrt(@1)':'@1')+')','u=Vector(O,A)'];
 const features=[],p=u?'B':'A';
 if(u){
  const k=idx===7?1:-3;
  params.push(comp('b x',u),comp('b y',v));
  commands.push('B=(@0+'+k+'*@2,@1+'+k+'*@3)','v=Vector(A,B)');features.push('w=Vector(O,B)');
 }
 if(idx===9){
  params.push(['Turn (°)',45,0,360,1]);commands.push('T=Rotate(A,@2°,O)','v=Vector(O,T)');features.push('c=Circle(O,A)');
 }
 features.push('s=Segment(O,(x('+p+'),0))','t=Segment((x('+p+'),0),'+p+')');
 const d='Distance(O,'+p+')';
 return workspace('Vector magnitude',params,commands,features,[['Magnitude squared',d+'^2'],['Magnitude',d]],u?16:10,
  idx===9?'Rotate the vector about the origin. Which component pairs give the same magnitude?':'Compare the resultant with the right triangle formed by its components.');
}

function coordinates(idx){
 const rows=[
  [[3,1],['B=(x(A)-2,y(A)+3)','D=(x(A)+3,y(A)+5)','C=B+D-A']],
  [[0,1],['D=(x(A)+6,y(A)+1)','C=(x(D)+2,y(D)+4)','B=A+C-D']],
  [[2,7],['B=(8+@0-2,3+@1-7)','C=(x(B)+3,y(B)+2)','D=A+C-B']],
  [[-1,4],['B=(3+@0+1,1+@1-4)','C=(x(B)+3,y(B)+4)','D=A+C-B']],
  [[2,8],['C=(x(D)+3,y(D)+1)','B=(x(C)+3,y(C)-4)','A=(x(B)-6,y(B)-2)']],
  [[5,2],['B=(x(A)+4,y(A))','C=(x(B)+2,y(B)+2*sqrt(3))','D=(x(C)-2,y(C)+2*sqrt(3))','E=(x(D)-4,y(D))','F=(x(A)-2,y(A)+2*sqrt(3))']]
 ];
 const [[x,y],points]=rows[idx],name=idx===4?'D':'A';
 const params=[comp(name+' x',x),comp(name+' y',y)];
 const commands=[name+'=(@0,@1)',...points,idx===5?'p=Polygon(A,B,C,D,E,F)':'p=Polygon(A,B,C,D)'];
 const readouts=[...(idx===4?'A':idx===2||idx===3?'CD':'BCD')].flatMap(k=>[[k+' x','x('+k+')'],[k+' y','y('+k+')']]);
 if(idx===2||idx===3)readouts.push(['DC x','x(C)-x(D)'],['DC y','y(C)-y(D)']);
 if(idx===4)readouts.push(['AD x','x(D)-x(A)'],['AD y','y(D)-y(A)']);
 return {...workspace('Vectors and coordinates',params,commands,[],readouts,14,'Translate the starting point. Which differences between coordinates stay fixed?'),
  bounds:[-5,16,-3,12]};
}

const proof={
 '3.13.09':[
  [[3,2,7,-2],'OAB',{C:'Midpoint(A,B)'},['OC']],
  [[2,4,6,5],'OABC',{C:'2*(B-A)',D:'Midpoint(B,C)'},['AD']],
  [[6,1,2,5],'OABC',{B:'A+C',X:'Midpoint(O,B)'},['OB','AX','XC']],
  [[4,5,9,3,8,-1],'OABC',{X:'Midpoint(O,A)',Y:'Midpoint(A,B)'},['OB','XY']]
 ],
 '3.13.11':[
  [[4,6,8,2],'OAB',{C:'2*B/3'},['AC']],
  [[2,4,6,5],'OABC',{C:'2*(B-A)',D:'(3*B+C)/4'},['BD','DO']],
  [[2,5,6,1],'OABC',{B:'A+C',X:'3*B/5'},['OB','AX','XC']],
  [[4,5,9,3,8,-1],'OABC',{X:'2*C/3',Y:'(A+3*B)/4'},['AX','XY']]
 ],
 '3.13.12':[
  [[2,4,7,1],'OACB',{C:'A+B',X:'Midpoint(A,C)',Y:'Midpoint(B,C)'},['XY','AB']],
  [[2,4,6,5],'OABC',{C:'2*(B-A)',D:'Midpoint(O,B)'},['AD','BC']],
  [[8,2,8,-4],'OAB',{C:'2*A/3',D:'(2*A+B)/3'},['CD','OB']],
  [[2,5,6,0],'OAC',{B:'C/2',X:'Midpoint(A,B)',Y:'3*A/4'},['AB','YX','AC']]
 ],
 '3.13.13':[
  [[2,4,6,1],'OACB',{C:'A+B',X:'C/3',Y:'B/2'},['OC','AX','XY']],
  [[2,4,5,5],'OABC',{C:'3*(B-A)',X:'3*B/4'},['OB','AX','XC']],
  [[6,-4,-2,-4],'OAC',{C:'2*B',X:'Midpoint(O,A)',Y:'(A+2*B)/3'},['AB','XY','YC']],
  [[0,0,0,0],'OCBA',{A:'4*U-V',B:'A+U+2*V',C:'U+V',D:'2*B-A',X:'(A+6*C)/7'},['AC','BD','OX','XD'],[2,0,0,3]]
 ],
 '3.13.15':[
  [null,'OABC',{A:'U+2*V',B:'A+2*U-V/2',C:'3*U',D:'Intersect(Line(O,B),Line(A,C))'},['OB','AC','OD'],[3,.5,.5,-2]],
  [null,'OABC',{A:'U-4*V',B:'A+5*U',C:'10*U',M:'Midpoint(B,C)',X:'Intersect(Line(O,B),Line(A,M))'},['OB','AM','OX'],[1,.25,0,-1]],
  [null,'OAC',{B:'5*V',M:'2*U+2*V',A:'2*M',C:'2*B',X:'Intersect(Line(A,B),Line(M,C))'},['AB','MC','MX'],[-.5,1,1,.5]]
 ]
};
function position(row){
 const [data,shape,derived,links,basis]=row,values=basis||data,params=[],commands=['O=(0,0)'];
 const names=basis?'UV':[...'ABC'].filter(k=>!derived[k]).join('');
 for(let i=0;i<values.length;i+=2){
  const k=names[i/2],title=basis?(i?'b':'a'):k;
  for(const j of [0,1]){
   const v=values[i+j];
   params.push(['Trial '+title+(j?' y':' x'),v,v-.5,v+.5,.1]);
  }
  commands.push(k+'=(@'+i+',@'+(i+1)+')');
 }
 for(const [name,expr] of Object.entries(derived))commands.push(name+'='+expr);
 commands.push('p=Polygon('+[...shape].join(',')+')');
 const features=links.map(([u,v],i)=>'v_'+i+'=Vector('+u+','+v+')');
 return {...workspace('Vector paths',params,commands,features,[],12,
  'The starting coordinates illustrate the given relationships. Vary them and check which midpoints, ratios and directions are preserved.'),
  bounds:[-3,14,-9,9]};
}

function compare(idx){
 const row=[
  [['4','@0'],['@1','6']],[['@0','-5'],['-2','@1']],[['@0','@1'],['2+3','6-3']],
  [['-3','@0'],['2+@1','-1+5']],[['2*2+3','10-2*@1'],['@0','6']],
  [['4+3','-2+1'],['@0','@1']],[['-4+@0','2+@1'],['5','-3']],
  [['-@0+4','1-1'],['-6+1','-3+@1']],[['@0+@1','2*@1-1'],['1+5','1-@0']]
 ][idx];
 const commands=['O=(0,0)','L=('+row[0]+')','R=('+row[1]+')','u=Vector(O,L)','v=Vector(O,R)'];
 return workspace('Equate vector coefficients',[['Trial λ',1,-12,12,.5],['Trial μ',1,-12,12,.5]],commands,
  ['s=Segment(L,R)'],[['Difference in a','x(L)-x(R)'],['Difference in b','y(L)-y(R)']],14,
  'The two axes represent coefficients of a and b. Find values that make the two routes end at the same point.');
}

function lattice(idx){
 const rows=[['OACF','BDGJ','EHKM','ILNP'],['OABC','DEFG','HIJK','LMNP','QRST'],['OABC','DEF','GH','I']][idx];
 const names=[['OE','OF','GJ','MP','AO','LD','OH','DP','IM','MD','CB','NO'],
  ['EG','BS','KJ','RE','OF','JT','MJ','QF','IL','HB','TE','KD'],
  ['FD','HA','GH','OC','DB','OE','FO','CE','HI','BG','HD','IF']][idx];
 const commands=[],features=[];
 for(let j=0;j<rows.length;j++)for(let i=0;i<rows[j].length;i++){
  const k=rows[j][i];
  const pos=[[(i+j)+'*2', '('+(j-i)+')*@1'],[(i*3)+'-'+j+'*@1',String(-2*j)],['(-'+i+'-'+j+'/2)*@1','-'+j+'*@1*sqrt(3)/2']][idx];
  commands.push(k+'=('+pos+')');
  if(i)commands.push('s_'+k+'=Segment('+rows[j][i-1]+','+k+')');
  if(j)commands.push('t_'+k+'=Segment('+rows[j-1][i]+','+k+')');
  if(j&&idx===2)commands.push('w_'+k+'=Segment('+rows[j-1][i+1]+','+k+')');
 }
 names.forEach(([u,v],i)=>features.push('v_'+i+'=Vector('+u+',If(@0=='+(i+1)+','+v+','+u+'))'));
 return {kind:'construction',desc:'Vector grid',commands,features,params:[['Part · 1 to 12',1,1,12,1],
  idx===2?['Side length',3,2,4,.1]:idx===1?['Horizontal offset',1,0,1.5,.1]:['Vertical component',1.25,.5,2,.05]],
  bounds:[[-1,13,-6,6],[-7,10,-9,1],[-13,1,-11,1]][idx],
  note:'Select a part in alphabetical order. Trace the path along the grid and compare it with the direct vector.'};
}

export function worksheetVectors(id,idx){
 if(id==='3.13.06')return lattice(idx);
 if(id==='3.13.04')return add(idx);
 if(id==='3.13.05')return magnitude(idx);
 if(id==='3.13.08')return coordinates(idx);
 if(id==='3.13.14')return compare(idx);
 if(proof[id])return position(proof[id][idx]);
}
