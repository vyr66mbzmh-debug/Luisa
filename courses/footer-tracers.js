'use strict';

function mountFooterTracers(main) {
  const turn = 2*Math.PI;
  const indigo = '#264b68', ochre = '#af7e33';
  const playlist = [
    [unitCircle, 24], [fivePetalRose, 28], [cycloid, 26], [stringEllipse, 24],
    [harmonics, 27], [fourCuspWheel, 26], [parabolicEnvelope, 24], [lissajous, 26],
    [tangentCircles, 34], [unwindingThread, 24]
  ];
  const hold = 1.2, fade = 1.25;
  const cycle = playlist.reduce((sum, [, seconds]) => sum + seconds + hold + fade, 0);
  const canvas = main.querySelector('.footer-trace');
  const ctx = canvas.getContext('2d');
  const tools = drawingTools(ctx);
  let elapsed = 0, previousTime = null, lastFrame = -Infinity;
  let width = 0, height = 0, inView = false, still = false;

  function render() {
    if (!width || !height) return;
    let local = (elapsed / 1000) % cycle;
    for (const [draw, seconds] of playlist) {
      const duration = seconds + hold + fade;
      if (local >= duration) {
        local -= duration;
        continue;
      }
      // Fade through the paper so the two constructions never overlap.
      const opacity = still ? 1 : Math.min(1, local/fade, (duration-local)/fade);
      canvas.style.opacity = opacity*opacity*(3-2*opacity);
      ctx.clearRect(0, 0, width, height);
      draw(tools, width, height, still ? 1 : Math.min(1, local/seconds));
      break;
    }
    lastFrame = elapsed;
  }

  function resize() {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    if (!width || !height) return;
    const density = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width*density);
    canvas.height = Math.round(height*density);
    ctx.setTransform(canvas.width/width, 0, 0, canvas.height/height, 0, 0);
    render();
  }
  const size = new ResizeObserver(resize);
  size.observe(canvas);
  const visibility = new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    previousTime = null;
    if (inView) render();
  });
  visibility.observe(canvas);
  return {
    paint(time, reduced) {
      const reset = time === 0 || (previousTime !== null && time < previousTime);
      if (reset) elapsed = 0;
      else if (inView && !reduced && previousTime !== null) elapsed += time-previousTime;
      const redraw = reset || reduced !== still || elapsed-lastFrame >= 1000/30;
      previousTime = time;
      still = reduced;
      if (inView && redraw) render();
    },
    stop() { size.disconnect(); visibility.disconnect(); }
  };

  function drawingTools(ctx) {
    function stroke(color,opacity,weight,dash) {
      ctx.strokeStyle=color;ctx.globalAlpha=opacity;ctx.lineWidth=weight*.72;
      ctx.setLineDash(dash||[]);ctx.lineCap='round';ctx.lineJoin='round';
    }
    function line(a,b,color=indigo,opacity=.34,dash=[],weight=1) {
      stroke(color,opacity,weight,dash);ctx.beginPath();
      ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();
    }
    function circle(p,r,color=indigo,opacity=.34,dash=[]) {
      stroke(color,opacity,1,dash);ctx.beginPath();ctx.arc(p.x,p.y,r,0,turn);ctx.stroke();
    }
    function bead(p,color,size=3.7) {
      ctx.globalAlpha=1;ctx.fillStyle=color;ctx.beginPath();ctx.arc(p.x,p.y,size*.72,0,turn);
      ctx.fill();stroke('#fffaf2',.96,1.1);ctx.stroke();
    }
    function curve(at,until,color,opacity,weight=1.65,dash=[]) {
      const count=Math.max(1,Math.ceil(until*260));
      stroke(color,opacity,weight,dash);ctx.beginPath();
      for(let i=0;i<=count;i++){const p=at(until*i/count);if(i)ctx.lineTo(p.x,p.y);else ctx.moveTo(p.x,p.y)}
      ctx.stroke();return at(until);
    }
    function trace(at,t,color,opacity=.8) {
      curve(at,1,color,.13,.9);
      const head=curve(at,t,color,opacity);
      bead(head,color);return head;
    }
    return {line,circle,bead,curve,trace};
  }
  function orbit(c,r,a){return {x:c.x+r*Math.cos(a),y:c.y-r*Math.sin(a)}}
  function waveLayout(w,h) {
    const r=Math.min(h*.247,w*.087);
    const c={x:w*.075+r,y:h*.5};
    return {r,c,start:c.x+r*1.35,end:w*.94};
  }
  function unitCircle(g,w,h,t) {
    const {r,c,start,end}=waveLayout(w,h);
    const phase=turn*1.5*t, p=orbit(c,r,phase), q=orbit(c,r,phase+Math.PI/2);
    const point=(u,offset)=>({x:start+(end-start)*u,y:c.y-r*Math.sin(1.5*turn*u+offset)});
    g.circle(c,r);g.line({x:c.x-r,y:c.y},{x:c.x+r,y:c.y},indigo,.2);
    g.line({x:c.x,y:c.y-r},{x:c.x,y:c.y+r},indigo,.2);
    for(const [rim,offset,color] of [[p,0,indigo],[q,Math.PI/2,ochre]]){
      g.line(c,rim,color,.7,[],1.4);
      const tip=g.trace(u=>point(u,offset),t,color);
      g.line(rim,tip,color,.34,[3,5]);g.bead(rim,color);
    }
    g.bead(c,indigo,2.4);
  }
  function harmonics(g,w,h,t){
    const {r,c,start,end}=waveLayout(w,h);
    const big=.76*r,small=.31*r;
    const first=u=>orbit(c,big,turn*1.65*u);
    const second=u=>orbit(first(u),small,3*turn*1.65*u+.6);
    const x=u=>start+(end-start)*u;
    const a=first(t),b=second(t);
    g.circle(c,big);g.circle(a,small,ochre,.56);
    g.line(c,a,indigo,.64);g.line(a,b,ochre,.8,[],1.6);
    g.trace(u=>({x:x(u),y:first(u).y}),t,indigo,.48);
    const tip=g.trace(u=>({x:x(u),y:second(u).y}),t,ochre);
    g.line(b,tip,ochre,.42,[3,5]);g.bead(a,indigo,3.2);g.bead(b,ochre);
  }
  function lissajous(g,w,h,t){
    const cx=w*.5,cy=h*.53,rx=Math.min(w*.21,h*.69),ry=h*.31;
    const point=u=>({x:cx+rx*Math.sin(turn*2*u+.38),y:cy-ry*Math.sin(turn*3*u)});
    const p=point(t),side={x:cx-rx-Math.min(36,w*.06),y:p.y},top={x:p.x,y:Math.max(3,cy-ry-18)};
    g.line({x:side.x,y:cy-ry},{x:side.x,y:cy+ry},indigo,.26);
    g.line({x:cx-rx,y:top.y},{x:cx+rx,y:top.y},ochre,.3);
    g.line(side,p,indigo,.46,[3,5]);g.line(top,p,ochre,.5,[3,5]);
    g.bead(side,indigo,3.1);g.bead(top,ochre,3.1);g.trace(point,t,indigo);
  }
  function cycloid(g,w,h,t){
    const r=Math.min(h*.17,w*.825/(turn*2)),length=turn*2*r;
    const start=(w-length)/2,base=h*.5+r;
    const centre=u=>({x:start+length*u,y:base-r});
    const pen=u=>{const a=turn*2*u,c=centre(u);return {x:c.x-r*Math.sin(a),y:c.y+r*Math.cos(a)}};
    const c=centre(t),tip=pen(t);
    g.line({x:start-r*.5,y:base},{x:start+length+r*.5,y:base},ochre,.41);
    g.circle(c,r,indigo,.54);g.line(c,tip,indigo,.66);g.bead(c,indigo,2.8);
    g.trace(pen,t,ochre);
  }
  function tangentCircles(g,w,h,t){
    const base={x:w*.5,y:h*.73},scale=Math.min(h*.31,w*.30);
    const sizes=[.28,.42,.62,.84,1.09];
    const progress=t*sizes.length;
    // Open compass strokes radiate to the left of the common contact point.
    const reach=Math.min(w*.42,scale*2.7);
    for(let i=0;i<7;i++){
      const slope=(i-2)*.19;
      const sweep=u=>({x:base.x-reach*u,y:base.y+reach*(slope*u-.43*u*u)});
      g.curve(sweep,Math.min(1,t*4),indigo,.19,.85);
    }
    const branch=u=>({x:base.x+reach*u,y:base.y-scale*1.45*u*u});
    const branchHead=g.curve(branch,Math.min(1,t*1.8),indigo,.58,1.35);
    if(t<1/1.8)g.bead(branchHead,indigo,3.1);
    sizes.forEach((size,i)=>{
      const stage=Math.min(1,Math.max(0,progress-i));
      const r=size*scale,c={x:base.x,y:base.y-r};
      const pen=u=>orbit(c,r,turn*u-Math.PI/2);
      g.curve(pen,1,indigo,.105,.8,i%2?[4,5]:[]);
      if(stage<=0)return;
      const color=i===sizes.length-1?ochre:indigo;
      const tip=g.curve(pen,stage,color,.32+i*.08,1.05,i%2?[4,5]:[]);
      if(stage<1 || i===sizes.length-1){
        g.line(c,tip,color,.36,[3,4]);g.bead(c,indigo,2.4);g.bead(tip,color);
      }
    });
    g.bead(base,ochre,3);
  }
  function stringEllipse(g,w,h,t) {
    const c={x:w/2,y:h/2}, a=Math.min(w*.36,h*.86), b=Math.min(h*.29,a*.65);
    const focus=Math.sqrt(a*a-b*b);
    const left={x:c.x-focus,y:c.y}, right={x:c.x+focus,y:c.y};
    const pen=u=>({x:c.x-a*Math.cos(turn*u),y:c.y-b*Math.sin(turn*u)});
    const tip=pen(t);
    g.line(left,tip,indigo,.57);g.line(right,tip,ochre,.72);
    g.bead(left,indigo,2.8);g.bead(right,indigo,2.8);
    g.trace(pen,t,ochre);
  }

  function unwindingThread(g,w,h,t) {
    const c={x:w*.5,y:h*.51},r=Math.min(w*.071,h*.064);
    const angle=u=>turn*(.1+.95*u);
    const pen=u=>{
      const a=angle(u),rim=orbit(c,r,a);
      return {x:rim.x+r*a*Math.sin(a),y:rim.y+r*a*Math.cos(a)};
    };
    const rim=orbit(c,r,angle(t));
    g.circle(c,r,ochre,.55);g.line(rim,pen(t),ochre,.76);
    g.bead(rim,ochre,3);g.trace(pen,t,indigo);
  }

  function fourCuspWheel(g,w,h,t) {
    const c={x:w*.5,y:h*.5},r=Math.min(h*.39,w*.28);
    const centre=u=>orbit(c,.75*r,turn*u);
    const pen=u=>orbit(centre(u),r/4,-3*turn*u);
    const wheel=centre(t);
    g.circle(c,r,indigo,.28);g.circle(wheel,r/4,ochre,.58);
    g.line(wheel,pen(t),ochre,.68);g.bead(wheel,indigo,2.7);g.trace(pen,t,ochre);
  }

  function parabolicEnvelope(g,w,h,t) {
    // Every line between these two sliding points is a tangent to the same quadratic.
    const p={x:w*.10,y:h*.75},control={x:w*.5,y:h*.09},q={x:w*.90,y:p.y};
    const left=u=>between(p,control,u),right=u=>between(control,q,u);
    const pen=u=>between(left(u),right(u),u);
    for(let i=0;i<=20*t;i++){
      const u=i/20;
      g.line(left(u),right(u),indigo,.16,[],.8);
    }
    const a=left(t),b=right(t);
    g.line(a,b,ochre,.65);g.bead(a,ochre,2.7);g.bead(b,ochre,2.7);g.trace(pen,t,indigo);
  }

  function fivePetalRose(g,w,h,t) {
    const c={x:w*.5,y:h*.5},r=Math.min(w*.27,h*.38);
    // Five petals close in half a turn: a negative radius plots on the opposite ray.
    const pen=u=>orbit(c,r*Math.sin(5*Math.PI*u),Math.PI*u);
    const guide=orbit(c,r,Math.PI*t),tip=pen(t);
    g.circle(c,r,indigo,.22,[3,6]);g.line(guide,c,indigo,.36,[3,5]);
    g.line(c,tip,ochre,.65);g.bead(guide,indigo,3);g.bead(c,indigo,2.4);g.trace(pen,t,ochre);
  }

  function between(a,b,t) {
    return {x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t};
  }

}
