'use strict';
window.Chapter5ExtendedView={
  setup(frame,api){
    const {svg,text,positions,width,height,stage}=api,extra={copyNodes:{},copyEdges:[],tags:{},width,height};
    extra.overlay=svg('g',{class:'extended-tree-overlay'});stage.insertBefore(extra.overlay,api.layer);
    if(frame.mode==='create'){
      for(const n of frame.tree.nodes)extra.tags[n.id]=text('',{x:0,y:50,class:'tree-flags'},api.nodes[n.id]);
      extra.input=document.createElement('div');extra.input.className='tree-input-stream';extra.input.setAttribute('aria-label','先序读入字符流');
      document.getElementById('stageScroll').parentElement.before(extra.input);
    }
    if(frame.mode==='copy'){
      const offset=width+48;extra.width=width*2+48;
      text('原树 T',{x:20,y:18,class:'tree-null'});text('独立副本 NewT',{x:offset+20,y:18,class:'tree-null'});
      const links=svg('g');
      for(const n of frame.tree.nodes){
        const from=positions[n.id];positions['M'+n.id.slice(1)]={x:from.x+offset,y:from.y};
        for(const [side,child] of [['left',n.left],['right',n.right]])if(child!==null){
          const to=positions[child],dx=to.x-from.x,dy=to.y-from.y,l=Math.hypot(dx,dy);
          extra.copyEdges.push({parent:n.id,side,child,element:svg('path',{d:`M${from.x+offset+dx/l*20} ${from.y+dy/l*20} L${to.x+offset-dx/l*23} ${to.y-dy/l*23}`,class:'tree-edge copy-edge','marker-end':'url(#treeArrow)'},links)});
        }
        const g=svg('g',{class:'tree-node copy-node',transform:`translate(${from.x+offset} ${from.y})`});
        svg('circle',{r:19},g);text('?',{x:0,y:0},g);text('M'+n.id.slice(1),{x:0,y:32,class:'tree-node-name'},g);extra.copyNodes[n.id]=g;
        extra.tags[n.id]=text('',{x:0,y:50,class:'tree-flags'},g);
      }
    }
    if(['thread','head','thread-traverse'].includes(frame.mode)){
      extra.width=width+150;extra.height=height+100;
      if(frame.mode==='thread'){
        const offset=140;
        for(const p of Object.values(positions))p.x+=offset;
        for(const [id,g] of Object.entries(api.nodes))g.setAttribute('transform',`translate(${positions[id].x} ${positions[id].y})`);
        for(const edge of stage.querySelectorAll('.tree-edge'))edge.setAttribute('transform',`translate(${offset} 0)`);
        positions.H={x:52,y:78};
      }else{
        const topInset=frame.mode==='thread-traverse'?24:0,offset=116+topInset,rootPoint=positions[frame.tree.root];
        extra.width=width+100;extra.height=height+offset+100;extra.topHead=true;
        for(const p of Object.values(positions))p.y+=offset;
        for(const [id,g] of Object.entries(api.nodes))g.setAttribute('transform',`translate(${positions[id].x} ${positions[id].y})`);
        for(const edge of stage.querySelectorAll('.tree-edge'))edge.setAttribute('transform',`translate(0 ${offset})`);
        positions.H={x:rootPoint?.x??width/2,y:44+topInset};
      }
      const h=svg('g',{class:'tree-node head-node',transform:`translate(${positions.H.x} ${positions.H.y})`});svg('circle',{r:19},h);text('H',{x:0,y:0},h);text(frame.mode==='thread'?'前驱哨兵':'头结点',{x:0,y:32,class:'tree-node-name'},h);extra.head=h;
      extra.tags.H=text('',{x:0,y:50,class:'tree-flags'},h);
      for(const n of frame.tree.nodes)extra.tags[n.id]=text('',{x:0,y:50,class:'tree-flags'},api.nodes[n.id]);
      const defs=stage.querySelector('defs'),marker=svg('marker',{id:'threadArrow',viewBox:'0 0 10 10',refX:9,refY:5,markerWidth:5,markerHeight:5,orient:'auto'},defs);svg('path',{d:'M0 1 L9 5 L0 9 Z',fill:'#8967c2'},marker);
    }
    return extra;
  },
  render(f,api,extra){
    const {svg,text,nodes,positions,pointer,pointerLayer,stage}=api;
    extra.overlay.replaceChildren();
    function slots(table,id){const s=table[id];return s?'L:'+String(s.left)+' R:'+String(s.right):'';}
    if(f.mode==='create'){
      for(const [id,g] of Object.entries(nodes)){
        g.style.display=f.created.includes(id)?'':'none';g.querySelector('text').textContent=f.assigned.includes(id)?f.tree.nodes.find(n=>n.id===id).value:'?';
        extra.tags[id].textContent='';g.setAttribute('aria-label',id+' '+slots(f.slots,id));
      }
      for(const edge of stage.querySelectorAll('.tree-edge')){
        const parent=edge.getAttribute('data-parent'),child=edge.getAttribute('data-child');edge.style.display=Object.values(f.slots[parent]??{}).includes(child)?'':'none';
      }
      if(f.current!==null&&!f.created.includes(f.current)){pointerLayer.replaceChildren();}
      const chars=Array.from(f.tree.input);extra.input.replaceChildren();
      const label=document.createElement('strong');label.textContent='先序输入';extra.input.append(label);
      chars.forEach((ch,i)=>{const cell=document.createElement('span');cell.textContent=ch;cell.className=i===f.read-1?'current':i<f.read?'read':'';extra.input.append(cell);});
      const current=extra.input.querySelector('.current');if(current){const x=current.offsetLeft-extra.input.offsetLeft;if(x<extra.input.scrollLeft)extra.input.scrollLeft=x;else if(x+30>extra.input.scrollLeft+extra.input.clientWidth)extra.input.scrollLeft=x+30-extra.input.clientWidth;}
    }
    if(f.mode==='copy'){
      for(const [id,g] of Object.entries(extra.copyNodes)){
        g.style.display=f.copyCreated.includes(id)?'':'none';g.classList.toggle('current',f.current===id);g.querySelector('text').textContent=f.copyAssigned.includes(id)?f.tree.nodes.find(n=>n.id===id).value:'?';extra.tags[id].textContent=f.current===id?slots(f.copySlots,id):'';
      }
      for(const e of extra.copyEdges)e.element.style.display=f.copySlots[e.parent]?.[e.side]===e.child?'':'none';
      if(f.current!==null&&f.copyCreated.includes(f.current))pointer('M'+f.current.slice(1),'NewT');
      if(f.tree.root===null)text('NewT = NULL',{x:positions.M0?.x??350,y:150,class:'tree-null'},extra.overlay);
    }
    if(extra.head){
      extra.head.style.display=f.head?'':'none';
      const all={...f.threads,...(f.head?{H:f.head}:{})};
      for(const [id,t] of Object.entries(all)){
        if(extra.tags[id])extra.tags[id].textContent='L:'+(t.LTag??'?')+' R:'+(t.RTag??'?');
        const from=positions[id];
        for(const [side,tag] of [['lchild','LTag'],['rchild','RTag']]){
          const target=t[side];if(!positions[target]||(t[tag]!==1&&id!=='H'))continue;
          const to=positions[target],sign=side==='lchild'?-1:1,x=from.x+sign*19,y=from.y;
          let d;
          if(target===id)d=`M${from.x+12} ${from.y+15} C${from.x+65} ${from.y+65},${from.x+65} ${from.y-36},${from.x+16} ${from.y-10}`;
          else{
            // Separate bottom ports and continuous curves: arrive directly at the node.
            const sx=from.x+sign*10,sy=from.y+16,ex=to.x-sign*8,ey=to.y+18;
            const sideways=sign*(to.x-from.x),near=Math.abs(to.x-from.x);
            const offset=sideways<=0?28:near>=60&&near<=85?32:22;
            const rail=from.x+sign*offset,radius=(offset-10)/2;
            const rise=Math.max(16,Math.min(48,(sy-ey)*.45));
            // True semicircle below the node, then a tangent-continuous upward curve.
            d=`M${sx} ${sy} A${radius} ${radius} 0 0 ${sign>0?0:1} ${rail} ${sy} C${rail} ${sy-rise},${ex} ${ey+rise},${ex} ${ey}`;
            const targetNode=f.tree.nodes.find(n=>n.id===target);
            const deepest=Math.max(...f.tree.nodes.map(n=>positions[n.id].y));
            if(sideways>0&&(targetNode?.left===id||targetNode?.right===id)){
              const bow=from.y+(from.y===deepest?58:44);
              d=`M${sx} ${sy} C${sx} ${bow},${ex} ${bow},${ex} ${ey}`;
            }
            if(id!=='H'&&sign>0&&sideways<0){
              // The long successor bows outside its source, then eases back inward.
              const outer=from.x+42,turn=from.y+18;
              // Match first and second derivatives at the join, eliminating a curvature bump.
              const upperX=sx,upperY=4*turn-4*(turn+20)+(from.y+50);
              d=`M${sx} ${sy} C${sx} ${from.y+50},${outer} ${turn+20},${outer} ${turn} C${outer} ${turn-20},${upperX} ${upperY},${ex} ${ey}`;
            }
            if(id!=='H'&&sign<0&&(target==='H'||(sideways>0&&targetNode?.left!==id&&targetNode?.right!==id))){
              // Long predecessors use one unbroken, gently inward-rising curve.
              d=`M${sx} ${sy} C${sx-30} ${from.y+36},${ex} ${ey+80},${ex} ${ey}`;
            }
            if(id==='H'){
              const startX=from.x-8,startY=from.y+18,drop=Math.max(100,(to.y-from.y)*.7);
              d=`M${startX} ${startY} C${startX} ${from.y+drop},${to.x-8} ${to.y+110},${to.x-8} ${to.y+18}`;
            }
          }
          if(extra.topHead&&target==='H'&&id!=='H'){
            const signTo=side==='lchild'?-1:1;
            const rail=signTo<0?Math.min(...f.tree.nodes.map(n=>positions[n.id].x))-32:Math.max(...f.tree.nodes.map(n=>positions[n.id].x))+32;
            const startX=from.x+signTo*10,endX=to.x+signTo*8;
            d=`M${startX} ${from.y+16} C${startX} ${from.y+44},${rail} ${from.y+44},${rail} ${from.y+8} C${rail} ${to.y+72},${endX} ${to.y+72},${endX} ${to.y+18}`;
          }
          if(extra.topHead&&id==='H'&&target!=='H'&&side==='rchild'){
            const rail=Math.max(...f.tree.nodes.map(n=>positions[n.id].x))+72;
            d=`M${from.x+12} ${from.y+15} C${from.x+12} ${from.y+90},${rail} ${to.y-40},${rail} ${to.y} C${rail} ${to.y+40},${to.x+12} ${to.y+70},${to.x+12} ${to.y+15}`;
          }
          if(id==='H'&&side==='lchild')continue;
          svg('path',{d,class:t[tag]===1?'thread-edge':'head-root-edge','marker-end':t[tag]===1?'url(#threadArrow)':'url(#treeArrow)','data-thread-from':id,'data-thread-to':target,'data-thread-side':side},extra.overlay);
        }
      }
      // The header's left link is a child link, not a predecessor thread.
      if(f.head&&positions[f.head.lchild]&&f.head.lchild!=='H'){
        const a=positions.H,b=positions[f.head.lchild];svg('path',{d:`M${a.x} ${a.y+20} L${b.x} ${b.y-23}`,class:'head-root-edge','marker-end':'url(#treeArrow)'},extra.overlay);
      }
      if(f.head?.lchild==='H'){
        const h=positions.H;svg('path',{d:`M${h.x-12} ${h.y+15} C${h.x-65} ${h.y+65},${h.x-65} ${h.y-36},${h.x-16} ${h.y-10}`,class:'head-root-edge','marker-end':'url(#treeArrow)'},extra.overlay);
      }
      if(f.pre!==null){if(f.pre===f.current){pointerLayer.replaceChildren();pointer(f.pre,'p / pre');}else pointer(f.pre,'pre');}
      if(f.mode==='head'&&f.head)text('Thrt → H',{x:positions.H.x-40,y:22,class:'tree-null'},extra.overlay);
    }
  },
  summary(f){
    if(f.mode==='create')return '已读字符 '+f.read+'/'+Array.from(f.tree.input).length+'；ch = '+(f.ch??'未读')+'；已申请 '+f.created.length+' 个结点';
    if(f.mode==='copy')return '原树T = '+(f.current??'NULL')+'；副本已申请 '+f.copyCreated.length+' 个独立结点';
    if(f.mode==='depth'||f.mode==='count'){
      const c=f.calls.at(-1);return '当前结点 '+(f.current??'NULL')+'；左结果 '+(c?.m??'?')+'；右结果 '+(c?.n??'?')+'；调用层数 '+f.calls.length;
    }
    return 'p = '+(f.mode==='thread-traverse'?f.p??'未定位':f.current??'NULL')+'；pre = '+(f.pre??'未初始化')+'；'+(f.mode==='thread-traverse'?'已输出 '+f.output.length+' 个结点':'已线索化 '+f.visited.length+' 个结点');
  }
};
