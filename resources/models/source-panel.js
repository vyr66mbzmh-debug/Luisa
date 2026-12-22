// Only display question material. A worksheet uses its unannotated source SVG.
// Never copy lesson DOM, the answer layers, revealed steps or the teacher's ink.
const el=t=>document.createElement(t);
function textBlock(host,text){
 for(const part of text.replace(/\\par\b/g,'\n').replace(/\\textbf\{([^{}]+)\}/g,'$1')
  .replace(/\[\[\d+\]\]/g,' ___ ').split(/(\$[^$]+\$|\\\[[\s\S]*?\\\]|\\\([\s\S]*?\\\))/)){
  if(part.startsWith('$')||/^\\[[(]/.test(part)){
   const node=el('span');
   const i=part.startsWith('$')?1:2;
   try{window.katex.render(part.slice(i,-i),node,{trust:false,strict:false,maxSize:10,maxExpand:400,output:'html'})}
   catch{node.textContent=part}
   host.append(node);
  }else host.append(document.createTextNode(part));
 }
}
export function question(q,media){
 const host=document.querySelector('#source');
 host.replaceChildren();host.hidden=false;
 // Inline worksheet SVG inherits the HTML namespace. A standalone image needs it explicitly.
 const svg=q.diagram&&!/^<svg[^>]* xmlns=/.test(q.diagram)?q.diagram.replace('<svg','<svg xmlns="http://www.w3.org/2000/svg"'):q.diagram;
 const url=q.sheet?media.sheet:q.book?media.book:q.diagram?'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg):media.figures?.[0];
 let image=null;
 if(q.prompt&&!q.sheet&&!q.book&&!q.diagram?.includes('class="source"'))textBlock(host,q.prompt);

 if(q.table){
  const table=el('table');
  for(const row of q.table){
   const tr=table.insertRow();
   for(const entry of row)textBlock(tr.insertCell(),entry);
  }
  host.append(table);
 }
 if(url?.startsWith('data:image/')){
  image=el('img');image.src=url;image.alt=q.label;
  const viewport=el('div');viewport.className='source-image';viewport.append(image);host.append(viewport);
  const crop=q.box;
  if(crop&&crop.every(Number.isFinite)){
   const [x,y,w,h]=crop;
   const cropped=()=>{
    image.style.width=10000/w+'%';image.style.marginLeft=-x*100/w+'%';image.style.marginTop=-y*100/w+'%';
    viewport.style.aspectRatio=(image.naturalWidth*w)/(image.naturalHeight*h);
   };
   image.onload=cropped;
   const b=el('button');b.textContent='Whole sheet';
   b.onclick=()=>{
    if(image.style.width){image.removeAttribute('style');viewport.removeAttribute('style');b.textContent='Selected band'}
    else{cropped();b.textContent='Whole sheet'}
   };host.append(b);
  }
 }
 for(const src of media.figures?.slice(1)||[]){
  const figure=el('img');figure.src=src;figure.alt=q.label;host.append(figure);
 }
 host.hidden=!host.childNodes.length;
 return image;
}
// Insert the actual pupil artwork as a fixed GeoGebra image. Measuring points
// are freely draggable. There is no conversion from paper distances to real
// lengths, particularly for figures labelled "not to scale".
export async function insert(api,img,box,current){
 if(!img)return;
 await img.decode();
 if(!current())return;
 const [x,y,w,h]=box||[0,0,100,100];
 const width=img.naturalWidth*w/100,height=img.naturalHeight*h/100;
 const s=Math.min(1800/width,1170/height);
 const canvas=el('canvas');canvas.width=Math.max(1,Math.round(width*s));canvas.height=Math.max(1,Math.round(height*s));
 canvas.getContext('2d').drawImage(img,x*img.naturalWidth/100,y*img.naturalHeight/100,width,height,0,0,canvas.width,canvas.height);
 const right=canvas.width/200,top=canvas.height/200;
 for(const [name,x] of [['cornerL',-right],['cornerR',right]]){
  api.evalCommand(name+'=('+x+','+(-top)+')');api.setVisible(name,false);api.setFixed(name,true,false);
 }
 api.insertImage(canvas.toDataURL(),'cornerL','cornerR');
 for(const k of api.getAllObjectNames())if(api.getObjectType(k)==='image'){
  api.setFixed(k,true,false);api.setLayer(k,0);
 }
}
export function trace(api,image,box,mode,show,stats,colour,current){
 api.setCoordSystem(-10,10,-20/3,20/3);
 const coords=[[-8,-5],[0,-5],[3,5]];
 const labels=['A','B','C'];
 for(const [i,[x,y]] of coords.entries()){
  const name=labels[i];
  api.evalCommand(name+'=('+x+','+y+')');api.setPointSize(name,7);api.setLayer(name,6);
  api.setLabelVisible(name,true);colour(name,'#00756d',3);
 }
 const family=[['Segment(A,B)','Segment(B,C)','Angle(C,B,A)'],['Line(A,B)','PerpendicularLine(C,Line(A,B))'],['Circle(A,B,C)']];
 for(const [i,cmd] of family[mode].entries()){
  const name='guide'+i;api.evalCommand(name+'='+cmd);
  api.setLayer(name,5);api.setLabelVisible(name,false);colour(name,'#b03358',4);
 }
 if(show){
  const update=()=>{
   if(!current())return;
   const get=(n,c)=>{api.evalCommand(n+'='+c);api.setVisible(n,false);return api.getValue(n)};
   const ratio=get('rel','Distance(A,B)/Distance(B,C)');
   const angle=get('ang','Angle(C,B,A)')*180/Math.PI;
   const fmt=x=>Number.isFinite(x)?String(+x.toFixed(3)):'—';
   stats([['On the drawing · AB / BC',fmt(ratio)],['Smaller angle at B',fmt(Math.min(angle,360-angle))+'°']]);
  };
  for(const name of labels)api.registerObjectUpdateListener(name,update);
  update();
 }
 return insert(api,image,box,current);
}
