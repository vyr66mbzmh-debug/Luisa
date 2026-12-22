// Scale all bars by the same amount, even when a table mixes exponents.
export function tableModel(rows,question,label){
 if(!rows||rows[0][0]==='Ordinary Number')return [];
 const relevant=rows.slice(1).filter(([name])=>question.includes(name)||question.includes('these four countries'));
 const params=[],xs=[],commands=[],readouts=[];
 for(const [name,tex] of relevant){
  const match=tex.match(/([\d.]+)\\times\s*10\^\{(-?\d+)\}/);
  if(!match)return [];
  const [,a,b]=match;
  xs.push('@'+params.length+'*10^('+b+')');
  params.push([name+' × 10^'+b,+a,.01,10,.01]);
 }
 if(!xs.length)return [];
 const density=question.match(/([\d.]+)\\,\\mathit\{million\}/);
 if(density){
  xs.push('@'+params.length+'*10^6');
  params.push(['Population (millions)',+density[1],.01,15,.01]);
 }
 const cap=Math.max(...xs.map((s,i)=>params[i][1]*10**Number(s.match(/\^[(]?(-?\d+)/)[1])));
 const factor=10**Math.floor(Math.log10(cap));
 xs.forEach((x,i)=>{
  const h='('+x+')/'+factor;
  commands.push('bar'+i+'=Polygon(('+i+',0),('+(i+.7)+',0),('+(i+.7)+','+h+'),('+i+','+h+'))');
 });
 if(density)readouts.push(['People per km²',xs[1]+'/('+xs[0]+')']);
 else if(/difference|how many more/i.test(question))readouts.push(['Difference','abs('+xs[0]+'-'+xs[1]+')']);
 else if(/ratio|times bigger/i.test(question))readouts.push(['Scale factor',xs[1]+'/('+xs[0]+')']);
 else readouts.push(['Total',xs.join('+')]);
 return [{label,kind:'construction',desc:rows[0][1],params,commands,readouts,axes:true,independentAxes:true,
  bounds:[-.5,xs.length,-cap/factor*.1,cap/factor*1.3],
  note:'Read the bars in the order of the controls. Each vertical unit represents '+factor.toLocaleString('en-GB')+'.'}];
}
const control=(name,x)=>[name,x,.01,Math.ceil(x*2),.01];
const rate=x=>['Change (%)',x,-95,Math.max(100,x+10),.1];
export function percentages(raw,label){
 const t=raw.replace(/(?<=\d),(?=\d{3})/g,'').replace(/[$\\]/g,'');
 const direct=t.match(/from £?(\d+(?:\.\d+)?) to £?(\d+(?:\.\d+)?)/i);
 const model=(desc,params,commands,readouts,limit,y,note)=>[{kind:'construction',label,desc,params,commands,readouts,axes:true,independentAxes:true,bounds:[-limit*.1,limit,-y*.1,y],note}];
 if(direct&&/price|value|percentage|cost/i.test(t)){
  const [,a,b]=direct.map(Number);
  return model('Percentage change',[control('Original',a),control('New',b),rate(0)],['f(x)=@0*(1+x/100)','g(x)=@1','P=(@2,f(@2))'],
   [['Change (%)','100*(@1-@0)/@0'],['Trial value','f(@2)']],Math.max(120,130*b/a),2*Math.max(a,b),'The horizontal axis shows percentage change. The original value is at zero change.');
 }
 const amounts=[...t.matchAll(/£(\d+(?:\.\d+)?)/g)].map(m=>+m[1]);
 const rates=[...t.matchAll(/(\d+(?:\.\d+)?)%/g)].map(m=>+m[1]);
 if(!rates.length)return [];
 const r=rates[0]*(/decreas|reduc|loses|fall|off\b|deprecia/i.test(t)?-1:1);
 const amount=amounts[0]??+(t.match(/(?:costs|length was|will) (\d+(?:\.\d+)?)/i)?.[1]||0);
 if(!amount)return [];
 if(/original price|original length|how much was it|costs .* after|sale to/i.test(t)){
  const params=[control('Final value',amount),rate(r)];
  if(rates.length>1)params.push(['Second change (%)',rates[1],-90,100,.1]);
  const mult='(1+@1/100)'+(params.length===3?'*(1+@2/100)':'');
  return model('Reverse percentage',params,['f(x)=x*'+mult,'g(x)=@0'],[['Original value','@0/('+mult+')']],amount*2.5,amount*2,'Find the starting value on the horizontal axis that reaches the final value.');
 }
 const years=[...t.matchAll(/\b(\d+) years?\b/g)].map(a=>+a[1]);
 const n=years[0]||1,max=Math.max(5,...years);
 if(max>150||rates.length!==1)return [];
 return model('Repeated change',[control('Original',amount),rate(r),['Periods',n,0,max+2,1]],
  ['f(x)=If(x>=0,@0*(1+@1/100)^x)','P=(@2,f(@2))'],[['After selected period','f(@2)'],...years.slice(1).map(k=>['Year '+k,'f('+k+')'])],
  max+1,1.3*amount*Math.max(1,(1+r/100)**max),'Move along the horizontal axis one period at a time. Compare each change with the previous one.');
}

// Parse the horizontal two-row class tables before general algebra extraction.
export function groupedTable(text,label){
 const table=text.replaceAll('\\!','').match(/\\begin\{array\}\{[^}]+\}([^]*?)\\\\\\hline\\text\{Frequency\}([^]*?)\\end\{array\}/);
 if(!table)return [];
 const pairs=table[1].split('&').slice(1).map(x=>x.trim().match(/^(\d+)-(\d+)$/));
 const counts=table[2].split('&').slice(1).map(Number);
 if(!pairs.length||pairs.some(x=>!x)||counts.length!==pairs.length||!counts.every(Number.isFinite))return [];
 const bins=pairs.map((x,i)=>[+x[1],+x[2],counts[i]]);
 if(/histogram/i.test(text))return [{label,kind:'histogram',desc:'Class widths and frequencies',bins}];
 const cumulative=/cumulative frequency/i.test(text);
 if(!cumulative&&!/mean/i.test(text))return [];
 const params=[],commands=[],readouts=[],features=[];
 const total=counts.reduce((a,b)=>a+b,0);
 const sum=[],products=[];
 if(cumulative)commands.push('A=('+bins[0][0]+',0)');
 for(const [i,[a,b,v]] of bins.entries()){
  params.push([a+' to '+b,v,0,2*v,1]);
  sum.push('@'+i);
  products.push((a+b)/2+'*@'+i);
  const y=cumulative?sum.join('+'):'@'+i;
  commands.push('BCDEFGHI'[i]+'=('+(cumulative?b:(a+b)/2)+','+y+')');
  readouts.push([cumulative?'Up to '+b:'Midpoint × frequency at '+(a+b)/2,cumulative?y:products[i]]);
 }
 if(cumulative)commands.push('s=Polyline('+'ABCDEFGHI'.slice(0,bins.length+1).split('').join(',')+')');
 else{
  readouts.push(['Mean estimate','('+products.join('+')+')/('+sum.join('+')+')']);
  features.push('l: x=('+products.join('+')+')/('+sum.join('+')+')');
 }
 return [{label,kind:'construction',desc:cumulative?'Cumulative frequency':'Grouped mean',params,commands,features,readouts,
  axes:true,independentAxes:true,bounds:[bins[0][0]-2,bins.at(-1)[1]+2,-1,cumulative?total*1.25:Math.max(...counts)*1.6]}];
}
