'use strict';
// Compact sibling placement uses per-column subtree contours.
window.layoutInorderCalls=function(tree,style={}){
  const width=style.width??180,gap=36,lookup=Object.fromEntries(tree.nodes.map(n=>[n.id,n])),columns=[];
  function scan(node,key,depth){columns[depth]=Math.max(columns[depth]??0,style.widths?.[key]??(style.widths?0:width));if(node!==null&&(!style.leafStop||lookup[node].left!==null)){const n=lookup[node];scan(n.left,key+'L',depth+1);if(!style.unary)scan(n.right,key+'R',depth+1);}}
  scan(tree.root,'root',0);
  for(let depth=0;depth<columns.length;depth++)columns[depth] ||= width;
  const starts=columns.map((_,depth)=>20+columns.slice(0,depth).reduce((sum,n)=>sum+n+gap,0));
  function arrange(node,key,depth){
    const height=node===null?54:38+24*(style.rows??3);
    const points={[key]:{x:starts[depth],cy:0,height,width:style.widths?.[key]??width}},contours=[{min:-height/2,max:height/2}];
    if(node!==null&&(!style.leafStop||lookup[node].left!==null)){
      const n=lookup[node],left=arrange(n.left,key+'L',depth+1);
      if(style.unary){
        Object.assign(points,left.points);
        left.contours.forEach((c,d)=>contours[d+1]=c);
        return {points,contours};
      }
      const right=arrange(n.right,key+'R',depth+1);
      let offset=40;
      for(let d=0;d<Math.min(left.contours.length,right.contours.length);d++)offset=Math.max(offset,(left.contours[d].max-right.contours[d].min+18)/2);
      for(const [part,sign] of [[left,-1],[right,1]]){
        for(const [k,p] of Object.entries(part.points))points[k]={...p,cy:p.cy+sign*offset};
        part.contours.forEach((c,d)=>{const min=c.min+sign*offset,max=c.max+sign*offset;contours[d+1]=contours[d+1]?{min:Math.min(contours[d+1].min,min),max:Math.max(contours[d+1].max,max)}:{min,max};});
      }
    }
    return {points,contours};
  }
  const {points}=arrange(tree.root,'root',0),min=Math.min(...Object.values(points).map(p=>p.cy-p.height/2));
  for(const p of Object.values(points)){p.cy+=20-min;p.y=p.cy-p.height/2;}
  return {points,width,gap,height:Math.max(...Object.values(points).map(p=>p.y+p.height))+20};
};
window.createInorderCallTree=function(host,options={}){
  host.classList.add('call-tree-scroll');
  const canvas=document.createElement('canvas');canvas.setAttribute('role','img');host.appendChild(canvas);
  const viewport=options.viewport??host.closest('.recursive-diagram-scroll');
  const ctx=canvas.getContext('2d'),motion=matchMedia('(prefers-reduced-motion: reduce)');
  let previousIndex=-1,animation=0;
  const headingFont='bold 12px Consolas,monospace',bodyFont='12px Consolas,"Microsoft YaHei",monospace';
  const row=call=>call.activeRow??(call.stage==='访问根'?1:call.stage==='等待右子树'?2:0);
  function arrow(x,y,angle,color){
    ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.fillStyle=color;
    ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(-8,-4);ctx.lineTo(-6,0);ctx.lineTo(-8,4);ctx.closePath();ctx.fill();ctx.restore();
  }
  let measuredFrames=null,uniformWidth=0;
  function describe(c,tree){
    const n=tree.nodes.find(n=>n.id===c.node);
    const name=(c.label??'InOrderTraverse('+(c.node??'NULL')+')')+(c.result!==undefined?' → '+c.result:'');
    const lines=c.node===null?[c.emptyText??'T = NULL']:(c.rows??['InOrderTraverse('+(n.left??'NULL')+');','cout << '+c.node+'->data;','InOrderTraverse('+(n.right??'NULL')+');']).map((line,i)=>{
      const result=i===0?c.m:i===1?c.n:null;return line+(result!==null&&result!==undefined?' = '+result:'');
    });
    return {name,lines};
  }
  function measure(entry){
    ctx.font=headingFont;let width=ctx.measureText(entry.name).width+20;
    ctx.font=bodyFont;for(const line of entry.lines)width=Math.max(width,ctx.measureText(line).width+24);
    return Math.ceil(width);
  }
  return function renderCallTree(frame,index,allFrames){
    cancelAnimationFrame(animation);
    // Reserve one width for the entire run, including later return values.
    if(measuredFrames!==allFrames||!allFrames){
      uniformWidth=0;
      for(const f of allFrames??[frame])for(const c of f.callTree??[])uniformWidth=Math.max(uniformWidth,measure(describe(c,f.tree)));
      measuredFrames=allFrames;
    }
    const calls=frame.callTree??[],active=calls.find(c=>c.key===frame.activeCall),content={};
    for(const c of calls)content[c.key]=describe(c,frame.tree);
    const {points,height}=window.layoutInorderCalls(frame.tree,{...frame.callStyle,width:uniformWidth||120});
    const layoutCalls=options.stableLayout?(allFrames??[frame]).flatMap(f=>f.callTree??[]):calls;
    const w=Math.max(220,...layoutCalls.map(c=>points[c.key].x+points[c.key].width+20)),h=options.stableLayout||calls.length?Math.max(120,height):120;
    const ratio=Math.min(devicePixelRatio||1,2);canvas.width=w*ratio;canvas.height=h*ratio;canvas.style.width=w+'px';canvas.style.height=h+'px';
    canvas.setAttribute('aria-label',calls.length?calls.map(c=>(c.label??'InOrderTraverse('+(c.node??'NULL')+')')+'：'+(c.returned?'已返回':c.stage)+(c.result!==undefined?'，返回'+c.result:'')).join('；'):'递归调用树，尚未调用');
    const sequential=index===previousIndex+1;
    function connection(call){
      const p=points[call.key],parent=points[call.key.slice(0,-1)],r=call.key.endsWith('L')?(frame.callStyle?.leftRow??0):(frame.callStyle?.rightRow??2);
      const a={x:parent.x+parent.width,y:parent.y+44.5+r*24},b={x:p.x,y:p.y+27+(p.height-27)/2};
      const elbow=(a.x+b.x)/2;
      return [a,{x:elbow,y:a.y},{x:elbow,y:b.y},b];
    }
    function routePoint(route,t){
      const lengths=route.slice(1).map((p,i)=>Math.hypot(p.x-route[i].x,p.y-route[i].y));
      let distance=t*lengths.reduce((sum,n)=>sum+n,0);
      for(let i=0;i<lengths.length;i++){
        if(distance<=lengths[i]||i===lengths.length-1){
          const a=route[i],b=route[i+1],fraction=lengths[i]?distance/lengths[i]:0;
          return {x:a.x+(b.x-a.x)*fraction,y:a.y+(b.y-a.y)*fraction,angle:Math.atan2(b.y-a.y,b.x-a.x)};
        }
        distance-=lengths[i];
      }
    }
    const travelling=sequential&&(frame.event==='enter'||frame.event==='return')?calls.find(c=>c.key===(frame.event==='enter'?frame.activeCall:frame.returnedCall)&&c.key!=='root'):null;
    function paint(progress){
      ctx.setTransform(ratio,0,0,ratio,0,0);ctx.clearRect(0,0,w,h);ctx.lineWidth=1.4;
      for(const c of calls){
        if(c.key==='root')continue;
        ctx.globalAlpha=sequential&&frame.event==='enter'&&c===active?progress:1;
        const route=connection(c),[a,b,d,e]=route,color=c.returned?'#9ab9ac':'#8da4c3';
        ctx.strokeStyle=color;ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.lineTo(d.x,d.y);ctx.lineTo(e.x,e.y);ctx.stroke();
        if(c.returned)arrow(a.x,a.y,Math.PI,color);else arrow(e.x,e.y,0,color);
      }
      for(const c of calls){
        ctx.globalAlpha=sequential&&frame.event==='enter'&&c===active?progress:1;
        const p=points[c.key],width=p.width,isCurrent=c===active,stroke=isCurrent?'#2766cc':c.returned?'#c3d8ce':'#cbd6e4';
        // A short yellow page tab is separate from the three-line body.
        ctx.font=headingFont;
        const {name,lines}=content[c.key],tabWidth=width;
        ctx.fillStyle=c.returned?'#f3e8b6':'#ffe49a';ctx.strokeStyle=c.returned?'#d5c99c':'#d7b54e';ctx.lineWidth=1;
        ctx.beginPath();ctx.roundRect(p.x,p.y,tabWidth,23,[5,5,0,0]);ctx.fill();ctx.stroke();
        ctx.fillStyle=c.returned?'#82794e':'#584919';ctx.fillText(name,p.x+10,p.y+15);
        ctx.fillStyle=c.returned?'#f4f8f6':'#ffffff';ctx.strokeStyle=stroke;ctx.lineWidth=isCurrent?1.8:1;
        ctx.beginPath();ctx.roundRect(p.x,p.y+27,width,p.height-27,5);ctx.fill();ctx.stroke();
        if(c.node===null){ctx.fillStyle='#647b8c';ctx.font=bodyFont;ctx.fillText(lines[0],p.x+12,p.y+45);continue;}
        lines.forEach((line,i)=>{
          if(isCurrent&&i===row(c)){ctx.fillStyle='#e4edff';ctx.fillRect(p.x+5,p.y+33+i*24,width-10,23);}
          ctx.fillStyle=c.returned?'#799185':isCurrent&&i===row(c)?'#205cc0':'#526675';ctx.font=bodyFont;ctx.fillText(line,p.x+8,p.y+49+i*24);
        });
      }
      ctx.globalAlpha=1;
      if(!calls.length){ctx.fillStyle='#647b8c';ctx.font='14px "Microsoft YaHei",sans-serif';ctx.fillText('开始后，沿箭头展开递归调用。',20,40);}
      if(travelling){const returning=frame.event==='return',p=routePoint(connection(travelling),returning?1-progress:progress);arrow(p.x,p.y,p.angle+(returning?Math.PI:0),returning?'#16856d':'#2766cc');}
    }
    if(active){
      const p=points[active.key],x=host.getBoundingClientRect().left-viewport.getBoundingClientRect().left+viewport.scrollLeft+p.x;
      if(x<viewport.scrollLeft+12)viewport.scrollLeft=Math.max(0,x-20);
      else if(x+p.width>viewport.scrollLeft+viewport.clientWidth-12)viewport.scrollLeft=x+p.width-viewport.clientWidth+20;
    }else if(!index){viewport.scrollLeft=0;}
    if(sequential&&!motion.matches){const start=performance.now();function tick(now){const t=Math.min(1,(now-start)/480);paint(t);if(t<1)animation=requestAnimationFrame(tick);}animation=requestAnimationFrame(tick);}else paint(1);
    previousIndex=index;
  };
};
