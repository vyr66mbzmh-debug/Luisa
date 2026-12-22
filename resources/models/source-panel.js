// Only display question material. A worksheet uses its unannotated source SVG.
// Never copy lesson DOM, the answer layers, revealed steps or the teacher's ink.
const el=t=>document.createElement(t);
function textBlock(host,text){
 for(const part of text.replace(/\\text\{((?:[^{}]|\{[^{}]*\})*)\}/g,'$1').replace(/\\(?:quad|qquad)\b/g,' ').replace(/\\par\b/g,'\n').replace(/\\textbf\{([^{}]+)\}/g,'$1')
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
 const figures=media.byId?(q.figures||[]).map(id=>media.byId[id]).filter(Boolean):media.figures||[];
 const url=q.sheet?media.sheet:q.book?media.book:q.diagram?'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg):figures[0];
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
 for(const src of figures.slice(1)){
  const figure=el('img');figure.src=src;figure.alt=q.label;host.append(figure);
 }
 host.hidden=!host.childNodes.length;
 return image;
}
