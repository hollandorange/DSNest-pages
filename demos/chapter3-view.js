'use strict';
const $=id=>document.getElementById(id),NS='http://www.w3.org/2000/svg',algorithm=document.body.dataset.algorithm,content=window.Chapter3Content[algorithm];
let frames=[],cursor=0,playing=false,timer=null,currentInput=structuredClone(content.defaults),nodeMap=new Map(),edgeMap=new Map(),markerMap=new Map(),diskMap=new Map(),decor,streamGroup,callsGroup;
let hanoiFrame=null,hanoiCursor=-1,diskFlight=null;
let coutBox=null,coutText=null;
const applicationStack=['3.20','3.21'].includes(algorithm);
let stackDiagram=null;
const svg=(tag,attrs={},parent=$('stage'))=>{const e=document.createElementNS(NS,tag);for(const[k,v]of Object.entries(attrs))e.setAttribute(k,v);parent.appendChild(e);return e;};
const txt=(value,attrs,parent)=>{const e=svg('text',attrs,parent);e.textContent=value;return e;};
const visible=(e,on)=>{e.style.opacity=on?'1':'0';e.setAttribute('aria-hidden',String(!on));};
for(const[i,line]of content.source.entries()){
  const row=document.createElement('div');row.className='code-row';row.dataset.line=i+1;const c=document.createElement('code');c.className='syntax-code';
  c.innerHTML=line.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/\b(?:Status|SElemType|QElemType|SqStack|LinkStack|LinkList|SqQueue|LinkQueue|Person|int|char|void|if|else|while|for|switch|case|break|return|new|delete|NULL|MAXSIZE|MAXQSIZE|OVERFLOW|ERROR|OK|true|false)\b|\b[A-Za-z_]\w*(?=\()/g,t=>'<span class="syntax-'+(/^(Status|SElemType|QElemType|SqStack|LinkStack|LinkList|SqQueue|LinkQueue|Person|int|char|void)$/.test(t)?'type':/^(if|else|while|for|switch|case|break|return|new|delete)$/.test(t)?'keyword':/^[A-Z_]+$/.test(t)||/^(true|false)$/.test(t)?'constant':'function')+'">'+t+'</span>');row.append(c);$('code').append(row);
}
function resetGraph(){
  if(diskFlight)diskFlight.cancel();diskFlight=null;hanoiFrame=null;hanoiCursor=-1;
  $('stage').replaceChildren();nodeMap=new Map();edgeMap=new Map();markerMap=new Map();diskMap=new Map();
  svg('title',{id:'diagramTitle'}).textContent=content.title+'动画';svg('desc',{id:'diagramDesc'});const defs=svg('defs');
  for(const[name,color]of [['link','#627888'],['pointer','#2766cc'],['curve','#16856d']]){const m=svg('marker',{id:'arrow-'+name,viewBox:'0 0 10 10',refX:9,refY:5,markerWidth:7,markerHeight:7,orient:'auto'},defs);svg('path',{d:'M1 1L9 5L1 9Z',fill:color},m);}
  decor=svg('g');streamGroup=svg('g',{class:'stream'});callsGroup=svg('g',{class:'call-stack'});
  coutBox=null;coutText=null;
  if(['3.9','3.20','3.23'].includes(algorithm)){
    const conversion=algorithm==='3.20';
    coutBox=svg('foreignObject',{x:32,y:conversion?300:algorithm==='3.23'?318:320,width:420,height:algorithm==='3.23'?128:64,'data-output':conversion?'conversion':algorithm==='3.23'?'dance':'cout'});
    const panel=document.createElementNS('http://www.w3.org/1999/xhtml','div');panel.className='cout-output'+(algorithm==='3.23'?' dance-output':'');
    const label=document.createElement('div');label.className='cout-label';label.textContent='输出';
    coutText=document.createElement('pre');coutText.setAttribute('aria-label',conversion?'八进制输出内容':algorithm==='3.23'?'舞伴输出内容':'cout 输出内容');
    panel.append(label,coutText);coutBox.append(panel);
  }
  if(applicationStack)resetApplicationStack();
}
function resetApplicationStack(){
  const layer=svg('g',{'data-application-stack':'S'}),brackets=algorithm==='3.21',stream=frames[0].stream;
  const depth=Math.max(0,...frames.map(f=>f.stack.length));
  stackDiagram={width:Math.max(760,stream.length*30+70,depth*64+80),cells:[],tokens:[]};
  if(brackets){
    txt('输入字符 · 黄色为当前ch',{x:24,y:27,fill:'#526675','font-size':16},layer);
    stackDiagram.tokens=stream.map((character,i)=>{
      const g=svg('g',{transform:`translate(${24+i*30} 45)`},layer);
      const rect=svg('rect',{width:26,height:34,rx:5,class:'expression-token'},g);
      txt(character,{x:13,y:23,'text-anchor':'middle',fill:'#162d41','font-size':18,'font-family':'Consolas, monospace'},g);return rect;
    });
  }else stackDiagram.N=txt('',{x:24,y:27,fill:'#162d41','font-size':20,'font-weight':650,'data-variable':'N'},layer);
  txt(brackets?'S · 左括号栈':'S · 余数栈',{x:24,y:135,fill:'#162d41','font-size':17,'font-weight':650},layer);
  stackDiagram.empty=txt('',{x:30,y:186,fill:'#8193a2','font-size':16,'data-stack-empty':'S'},layer);
  stackDiagram.top=txt('',{x:24,y:233,fill:'#2766cc','font-size':15,'font-weight':650,'data-stack-top':'S'},layer);
  for(let i=0;i<depth;i++){
    const group=svg('g',{class:'stack-cell'+(brackets?' operator':''),transform:`translate(${24+i*64} 155)`,'data-stack':'S','data-index':i},layer);
    svg('rect',{width:58,height:48,rx:5},group);const label=txt('',{x:29,y:31},group);stackDiagram.cells.push({group,label});
  }
  $('stageScroll').scrollLeft=0;
}
function drawApplicationStack(f){
  const diagram=stackDiagram,stack=f.stack;
  if(diagram.N)diagram.N.textContent='N = '+f.N;
  diagram.tokens.forEach((rect,i)=>rect.setAttribute('class','expression-token'+(i===f.at?' current':i<f.at?' read':'')));
  diagram.empty.textContent=stack.length?'':f.initialized?'空栈':'尚未初始化';
  diagram.cells.forEach(({group,label},i)=>{
    group.style.opacity=i<stack.length?'1':'0';group.classList.toggle('top',i===stack.length-1);
    group.dataset.value=i<stack.length?String(stack[i]):'';label.textContent=i<stack.length?stack[i]:'';
  });
  diagram.top.textContent=stack.length?'↑ 栈顶：'+stack.at(-1):'';
  const topX=24+Math.max(0,stack.length-1)*64;diagram.top.setAttribute('x',topX);
  $('stage').setAttribute('viewBox',`0 0 ${diagram.width} 400`);$('stage').style.width=diagram.width+'px';$('stage').style.height='400px';
  const code=f.line?content.source[f.line-1]:'';
  const position=algorithm==='3.21'&&!/Push|Pop|GetTop/.test(code)?24+Math.max(0,f.at)*30:topX;
  const viewport=$('stageScroll'),offset=$('stage').getBoundingClientRect().left-viewport.getBoundingClientRect().left;
  if(offset+position<14)viewport.scrollLeft+=offset+position-24;
  else if(offset+position+60>viewport.clientWidth-12)viewport.scrollLeft+=offset+position+80-viewport.clientWidth;
}
function ensureNode(id){if(nodeMap.has(id))return nodeMap.get(id);const g=svg('g',{class:'graph-node','data-node':id});svg('rect',{width:86,height:52,rx:5},g);svg('path',{class:'partition',d:'M65 0V52',stroke:'#657d88'},g);txt('',{x:32,y:34,class:'value'},g);txt('',{x:75,y:34,class:'next-value'},g);txt('next',{x:75,y:11,class:'cell-label'},g);txt('',{x:43,y:76,class:'caption'},g);nodeMap.set(id,g);return g;}
function ensureMarker(name){if(markerMap.has(name))return markerMap.get(name);const g=svg('g',{class:'graph-marker','data-marker':name});txt(name,{x:0,y:0},g);svg('path',{d:'M0 8V34',fill:'none',stroke:'#2766cc','stroke-width':2,'marker-end':'url(#arrow-pointer)'},g);markerMap.set(name,g);return g;}
function arrayRowY(index){return algorithm==='3.23'?107+index*115:170+index*135;}
function arrayRowX(){return algorithm==='3.23'?120:54;}
function arrayRowStep(){return algorithm==='3.23'?150:106;}
// Cross-row links bow OUT at the source and approach from OUTSIDE the target.
// The final tangent enters the target's left side. No right-angle elbows.
function linkPath(a,b,target,bypass=false){const sx=a.x+86,sy=a.y+26,tx=b.x,ty=b.y+26;
  if(bypass){const lane=330;return `M${sx} ${sy} C${sx+14} ${sy},${sx+14} ${sy+12},${sx+14} ${sy+26} L${sx+14} ${lane-18} Q${sx+14} ${lane},${sx+32} ${lane} L${tx-32} ${lane} Q${tx-14} ${lane},${tx-14} ${lane-18} L${tx-14} ${ty+26} C${tx-14} ${ty+12},${tx-14} ${ty},${tx} ${ty}`;}
  if(Math.abs(sy-ty)<1&&tx>sx&&tx-sx<90)return `M${sx} ${sy} C${sx+12} ${sy},${tx-12} ${ty},${tx} ${ty}`;
  if(algorithm==='3.17'&&sy!==ty){
    const lane=Math.min(a.y,b.y)+(target==='NULL'?118:100);
    if(target==='NULL'){const end=tx+48,reach=Math.min(80,(end-sx)/3);return `M${sx} ${sy} C${sx+reach} ${sy},${sx+reach} ${lane},${sx+2*reach} ${lane} L${end} ${lane} C${end+80} ${lane},${end+80} ${ty},${end} ${ty}`;}
    return `M${sx} ${sy} C${sx+80} ${sy},${sx+80} ${lane},${sx} ${lane} L${tx+72} ${lane} C${tx-26} ${lane},${tx-26} ${ty},${tx} ${ty}`;
  }
  if(algorithm==='3.6'&&sy!==ty){const reach=Math.min(140,Math.max(80,Math.abs(ty-sy)*.4));return `M${sx} ${sy} C${sx+reach} ${sy},${tx-reach} ${ty},${tx} ${ty}`;}
  const bend=Math.min(75,Math.max(25,tx-12)),mid=(sy+ty)/2+(sy===ty?-100:0);return `M${sx} ${sy} C${sx+75} ${sy},${sx+75} ${mid},${sx+30} ${mid} L${tx-30} ${mid} C${tx-bend} ${mid},${tx-bend} ${ty},${tx} ${ty}`;
}
function nodeIdentityNote(f){if(algorithm!=='3.6')return '';return ' 图中N0、N1等是结点的示意标识，并非真实内存地址；'+(f.S===null?'S=NULL表示栈空。':'S='+f.S+'表示S指向'+f.S+'结点。')+'P表示新申请的结点。';}
function matchingFlagNote(f){if(algorithm!=='3.21')return '';return ' flag是匹配状态标志：'+(f.flag==='?'?'尚未赋值，执行flag=1后表示暂未发现错误。':f.flag===1?'当前为1，表示暂未发现不匹配。':'当前为0，表示右括号没有对应左括号或类型不匹配，后续不再进入匹配循环。')+'最终还需flag为1且栈为空，才能判定匹配成功。';}
function outputToken(value,ended=true){
  const item=document.createElement('span');item.className='cout-token';
  const text=document.createElement('span');text.textContent=value;item.append(text);
  if(ended){
    const icon=svg('svg',{class:'newline-icon',viewBox:'0 0 24 24',width:22,height:22,role:'img','aria-label':'换行'},item);
    svg('path',{d:'M19 5v7a3 3 0 0 1-3 3H5M9 11l-4 4 4 4',fill:'none',stroke:'currentColor','stroke-width':1.8,'stroke-linecap':'round','stroke-linejoin':'round'},icon);
  }
  return item;
}
function danceOutput(f){
  const lines=(f.stdout??'').split('\n'),fragment=document.createDocumentFragment();
  fragment.append(document.createTextNode(lines[0]));
  if(lines.length>1)fragment.append(document.createTextNode('\n'));
  for(let i=1;i<lines.length;i++){
    const ended=i<lines.length-1;
    if(lines[i]||ended)fragment.append(outputToken(lines[i],ended));
    // The final pair keeps its icon when the remaining-person report starts below.
    if(ended&&f.phase===2&&f.pairs.length>0&&i===f.pairs.length)fragment.append(document.createTextNode('\n'));
  }
  coutText.replaceChildren(fragment);
}
function traversalOutput(values){
  coutText.replaceChildren(...values.map(value=>outputToken(value)));
}
function displayOutput(f,limit=40){if(['3.1','3.2','3.5','3.6','3.11','3.13','3.16','3.17'].includes(algorithm))return '状态：'+({READY:'准备执行',RUNNING:'执行中',OK:'返回 OK',ERROR:'返回 ERROR',OVERFLOW:'退出 OVERFLOW'}[f.status]??f.status);let out=f.output;if(Array.isArray(out))out=out.join(' → ');const value=out===null?'未赋值':out===''?'（空输出）':String(out);return '输出：'+(value.length>limit?value.slice(0,limit-1)+'…':value);}
function pinCoutOutput(){
  if(!coutBox)return;
  const viewport=$('stageScroll'),stage=$('stage'),wide=algorithm!=='3.20',margin=wide?24:32;
  if(wide&&stage.viewBox.baseVal.width<viewport.clientWidth-24){stage.viewBox.baseVal.width=viewport.clientWidth-24;stage.style.width=stage.viewBox.baseVal.width+'px';}
  const width=Math.min(wide?stage.viewBox.baseVal.width-2*margin:420,Math.max(160,viewport.clientWidth-(wide?48:64)));
  const x=Math.min(stage.viewBox.baseVal.width-width-margin,Math.max(margin,viewport.getBoundingClientRect().left-stage.getBoundingClientRect().left+margin));
  coutBox.setAttribute('x',x);coutBox.setAttribute('width',width);
}
function drawHanoi(f){
  const columns={A:140,B:380,C:620},previous=hanoiFrame,changed=previous!==f||hanoiCursor!==cursor;
  const fly=changed&&hanoiCursor===cursor-1&&previous&&f.moves.length===previous.moves.length+1&&!matchMedia('(prefers-reduced-motion: reduce)').matches;
  if(changed&&diskFlight){diskFlight.cancel();diskFlight=null;}
  for(const[column,list]of Object.entries(f.towers)){
    const x=columns[column];svg('path',{d:`M${x} 145V320M${x-90} 322H${x+90}`,stroke:'#627888','stroke-width':5,fill:'none'},decor);txt(column,{x,y:350,'text-anchor':'middle',class:'diagram-label'},decor);
    list.forEach((disk,i)=>{
      let g=diskMap.get(disk);const width=40+disk*22,left=x-width/2,y=293-i*28;
      if(!g){g=svg('g',{class:'disk','data-disk':disk});svg('rect',{width,height:25,rx:5},g);txt(disk,{x:width/2,y:18},g);diskMap.set(disk,g);}
      g.setAttribute('transform',`translate(${left} ${y})`);g.dataset.column=column;
      if(fly&&disk===f.motion.disk){
        const sourceX=columns[f.motion.from]-width/2,sourceY=293-(previous.towers[f.motion.from].length-1)*28;
        // Lift above all posts, travel across, then lower onto the target stack.
        const transform=(a,b)=>`translate(${a}px, ${b}px)`;
        g.parentNode.appendChild(g);
        const animation=g.animate([
          {transform:transform(sourceX,sourceY),offset:0},
          {transform:transform(sourceX,100),offset:.28},
          {transform:transform(left,100),offset:.72},
          {transform:transform(left,y),offset:1}
        ],{duration:Math.min(1200,Number($('speed').value)*.75),easing:'ease-in-out'});
        diskFlight=animation;animation.onfinish=()=>{if(diskFlight===animation){diskFlight=null;animation.cancel();}};
      }
    });
  }
  hanoiFrame=f;hanoiCursor=cursor;
}
function graph(f){
  if(applicationStack){drawApplicationStack(f);updateCoutOutput(f);return;}
  decor.replaceChildren();streamGroup.replaceChildren();callsGroup.replaceChildren();const positions=new Map(),items=new Map(),activeNodes=new Set(),activeMarkers=new Set(),activeEdges=new Set();let width=760;
  const shiftY=algorithm==='3.23'?-40:0;
  const bypass=algorithm==='3.18'&&f.nodes[f.p]&&!f.nodes[f.p].freed&&f.nodes.H.next!==f.p;
  const rows=bypass?f.rows.map((row,r)=>({...row,ids:r===0?['H',f.p,...row.ids.filter(id=>id!=='H')]:row.ids.filter(id=>id!==f.p)})):f.rows;
  (rows??[]).forEach((row,r)=>{if(!row.ids.length&&!row.label)return;const y=155+r*135-(algorithm==='3.18'&&r===1?40:0);if(r===0&&!['3.5','3.6','3.8','3.9','3.16','3.17','3.18','3.19'].includes(algorithm))txt(row.label,{x:24,y:y-65,class:'diagram-label'},decor);row.ids.forEach((id,i)=>{positions.set(id,{x:44+i*112,y});items.set(id,{...f.nodes[id],caption:['3.6','3.17'].includes(algorithm)&&id==='P'?'':id});});width=Math.max(width,80+row.ids.length*112+100);});
  (f.arrays??[]).forEach((row,r)=>{const y=arrayRowY(r),baseX=arrayRowX(),step=arrayRowStep();if(f.arrays.length>1)txt(algorithm==='3.23'?(r===0?'女队 F':'男队 M'):row.label,{x:24,y:algorithm==='3.23'?y+18:y-35,class:'diagram-label'},decor);row.cells.forEach((cell,i)=>{const id='row'+r+'-'+cell.id;positions.set(id,{x:baseX+i*step,y});items.set(id,{...cell,array:true,wide:algorithm==='3.23'});if(cell.ellipsis)txt('…',{x:35+i*step,y:y+30,fill:'#526675','font-size':20},decor);});width=Math.max(width,baseX+36+row.cells.length*step);if(algorithm.startsWith('3.1')&&['3.12','3.13','3.14','3.15'].includes(algorithm)){const a=positions.get('row'+r+'-a99'),b=positions.get('row'+r+'-a0');if(a&&b){svg('path',{d:`M${a.x+43} ${y+52} C${a.x+43} ${y+135},${b.x+43} ${y+135},${b.x+43} ${y+52}`,fill:'none',stroke:'#16856d','stroke-width':2,'marker-end':'url(#arrow-curve)','data-wrap':'99-0'},decor);txt('99 → 0',{x:(a.x+b.x)/2+43,y:y+135,'text-anchor':'middle',fill:'#16856d','font-size':16},decor);}}});
  const nullPos={x:Math.max(positions.size?Math.max(...[...positions.values()].map(p=>p.x))+118:175,175),y:155};positions.set('NULL',nullPos);if(f.rows.length&&(algorithm!=='3.5'||f.markers.S===null)&&(algorithm!=='3.16'||f.nodes.H?.next===null))txt('NULL',{x:nullPos.x+4,y:nullPos.y+32,fill:'#526675','font-size':16,'data-null':'label'},decor);
  for(const[id,item]of items){const g=ensureNode(id),p=positions.get(id);activeNodes.add(id);visible(g,true);g.setAttribute('transform',`translate(${p.x} ${p.y})`);g.setAttribute('class','graph-node'+(item.head?' head':'')+(item.freed?' freed':'')+(item.active===false?' inactive':'')+(id===f.read?' reading':''));g.dataset.freed=String(Boolean(item.freed));g.dataset.value=item.value;g.dataset.next=item.next??'NULL';g.querySelector('.value').textContent=item.value;g.querySelector('rect').setAttribute('width',item.wide?130:86);g.querySelector('rect').style.display=item.boundary?'none':'';g.querySelector('.value').setAttribute('x',item.wide?65:item.array?43:32);g.querySelector('.caption').setAttribute('x',item.wide?65:43);g.querySelector('.next-value').textContent=item.array?'':item.next==='?'?'?':item.next===null?'∅':'•';g.querySelector('.partition').style.display=item.array?'none':'';g.querySelector('.cell-label').style.display=item.array?'none':'';g.querySelector('.caption').textContent=algorithm==='3.23'?'':item.freed?'已释放 · '+item.caption:item.caption??'';
    if(!item.array&&item.next!=='?'&&!(algorithm==='3.18'&&item.freed)){const target=item.next??'NULL',b=positions.get(target);if(b){let path=edgeMap.get(id);if(!path){path=svg('path',{class:'graph-edge','data-edge':id,'marker-end':'url(#arrow-link)'});$('stage').insertBefore(path,g);edgeMap.set(id,path);}const detour=Boolean(bypass&&id==='H');path.setAttribute('d',linkPath(p,b,target,detour));path.setAttribute('class','graph-edge'+(p.y!==b.y||detour?' rewired':'')+(item.freed?' freed':''));path.dataset.target=target;path.dataset.bypass=String(detour);visible(path,true);activeEdges.add(id);}}
  }
  for(const[id,g]of nodeMap)if(!activeNodes.has(id))visible(g,false);
  for(const[id,g]of edgeMap)if(!activeEdges.has(id))visible(g,false);
  const marks=[...Object.entries(f.markers??{}).map(([name,target])=>[name,target??'NULL']),...(f.arrays??[]).flatMap((row,r)=>Object.entries(row.markers??{}).map(([name,target])=>[name,'row'+r+'-'+target]))];
  const occupied=new Map();for(const[name,target]of marks){if(target==='?')continue;let p=positions.get(target);if(!p&&target.startsWith('row')){const r=Number(target[3]),row=f.arrays[r];if(row)p={x:arrayRowX()+row.cells.length*arrayRowStep(),y:arrayRowY(r)};}if(!p)continue;const g=ensureMarker(name),count=occupied.get(target)??0;occupied.set(target,count+1);const below=count>0||name==='p',clearCaption=target.startsWith('row')||(algorithm==='3.16'&&name==='rear')||(['3.9','3.18'].includes(algorithm)&&name==='p'&&target!=='NULL'),compactNewPointer=['3.6','3.17'].includes(algorithm)&&name==='p',shortArrow=clearCaption||compactNewPointer;const x=p.x+(target==='NULL'?24:43)+(count>1?(count-1)*24:0),y=below?p.y+(compactNewPointer?104:108)+(clearCaption?34:0):target==='NULL'?p.y-22:p.y-42;g.setAttribute('transform',`translate(${x} ${y})`);g.querySelector('path').setAttribute('d',below?(shortArrow?'M0 -28V-52':'M0 -7V-52'):'M0 8V34');g.querySelector('text').textContent=name+(f.nodes[target]?.freed?'（悬空）':'');g.dataset.target=target;visible(g,true);activeMarkers.add(name);}
  for(const[name,g]of markerMap)if(!activeMarkers.has(name))visible(g,false);
  if(f.towers){positions.clear();drawHanoi(f);}
  if(f.stream?.length){let x=24;f.stream.forEach((value,i)=>{const w=Math.max(30,Math.min(148,value.length*15+16)),g=svg('g',{class:i===f.at?'current':''},streamGroup);svg('rect',{x,y:75+shiftY,width:w,height:30,rx:5},g);txt(value,{x:x+8,y:96+shiftY},g);x+=w+6;});width=Math.max(width,x+24);}
  if(f.calls?.length){let x=24;const y=algorithm==='3.9'?24:360;for(const call of f.calls){const w=Math.max(130,call.length*9+20);svg('rect',{x,y,width:w,height:30,rx:5},callsGroup);txt(call,{x:x+8,y:y+21},callsGroup);x+=w+8;}width=Math.max(width,x+24);}
  if(!items.size&&!f.towers&&!f.arrays.length&&!['3.1','3.5','3.11','3.16'].includes(algorithm))txt('空结构 / 尚未申请结点',{x:80,y:215,class:'diagram-label'},decor);
  const height=algorithm==='3.23'?462:400;
  $('stage').setAttribute('viewBox',`0 0 ${width} ${height}`);$('stage').style.width=width+'px';$('stage').style.height=height+'px';
  updateCoutOutput(f);
}
function updateCoutOutput(f){
  if(coutText){const output=algorithm==='3.9'?f.output.map(value=>value+' ↵').join(' '):algorithm==='3.23'?f.phase+':'+f.stdout:f.output;if(coutText.dataset.output!==output){if(algorithm==='3.9')traversalOutput(f.output);else if(algorithm==='3.23')danceOutput(f);else coutText.textContent=output;coutText.dataset.output=output;coutText.scrollLeft=coutText.scrollWidth;}pinCoutOutput();}
}
function render(){const f=frames[cursor];graph(f);window.Chapter3Header.apply(algorithm);$('explainTitle').textContent=f.title;$('explainText').textContent=f.text+nodeIdentityNote(f)+matchingFlagNote(f);$('condition').textContent=Object.entries(f.vars).map(([k,v])=>k+' = '+(v===null?'NULL':v)).join('；')+(f.output!==null?'；'+displayOutput(f,300):'');$('explain').className='panel explain'+(['OK','VALUE','DONE'].includes(f.status)?' success':['ERROR','OVERFLOW','PRECONDITION'].includes(f.status)?' error':'');$('stepTag').textContent=cursor?'STEP '+String(cursor).padStart(2,'0'):'READY';
  document.querySelectorAll('.code-row').forEach(e=>{const active=Number(e.dataset.line)===f.line;e.classList.toggle('active',active);if(active)e.setAttribute('aria-current','step');else e.removeAttribute('aria-current');});revealAnimationCodeRow(document.querySelector('.code-row.active'));
  document.querySelectorAll('.phase').forEach(e=>{e.classList.toggle('active',Number(e.dataset.phase)===f.phase);e.classList.toggle('done',Number(e.dataset.phase)<f.phase);});$('timeline').max=frames.length-1;$('timeline').value=cursor;$('timeline').setAttribute('aria-valuetext',f.title);$('stepCount').textContent=cursor+' / '+(frames.length-1);$('prev').disabled=!cursor;$('next').disabled=cursor===frames.length-1;$('play').textContent=playing?'Ⅱ 暂停':cursor===frames.length-1?'↺ 重新播放':'▶ 自动播放';$('play').setAttribute('aria-pressed',String(playing));$('stage').dataset.state=JSON.stringify(f);$('stage').dataset.status=f.status;$('diagramDesc').textContent=f.title+'。'+f.text;
}
function pause(){clearTimeout(timer);timer=null;playing=false;if(diskFlight)diskFlight.pause();}
function go(n){pause();if(diskFlight){diskFlight.cancel();diskFlight=null;}cursor=Math.max(0,Math.min(frames.length-1,n));render();}
function schedule(){clearTimeout(timer);timer=setTimeout(()=>{if(!playing)return;cursor++;if(cursor===frames.length-1)pause();render();if(playing)schedule();},Number($('speed').value));}
function play(){if(playing){pause();render();return;}if(cursor===frames.length-1)cursor=0;playing=true;if(diskFlight?.playState==='paused')diskFlight.play();render();schedule();}
function apply(input){const next=window.Chapter3Models.build(algorithm,input,content);pause();currentInput=structuredClone(input);frames=next;cursor=0;resetGraph();render();$('validation').className='validation';}
function fill(input){if($('elements')){$('elements').value=input.full?'满结构示例（'+input.values.length+'项，中间单元省略）':input.values.join(', ');$('elements').readOnly=Boolean(input.full);}for(const[id,key]of [['front','front'],['element','e'],['disks','n'],['decimal','N'],['expression','expression'],['people','people']])if($(id))$(id).value=input[key];if($('allocation'))$('allocation').value=input.fail?'fail':'success';}
function parse(){const input=structuredClone(currentInput);if($('elements')&&!input.full){const parts=$('elements').value.trim()?$('elements').value.trim().split(/[,，;；\s]+/):[];if(parts.some(v=>!/^[-+]?\d+$/.test(v)))throw Error('请输入整数，用逗号或空格分隔。');input.values=parts.map(Number);}for(const[id,key]of [['front','front'],['element','e'],['disks','n'],['decimal','N']])if($(id)){if(!/^[+-]?\d+$/.test($(id).value.trim()))throw Error('请填写完整的整数参数。');input[key]=Number($(id).value);}for(const key of ['expression','people'])if($(key))input[key]=$(key).value;if($('allocation'))input.fail=$('allocation').value==='fail';return input;}
$('settings').addEventListener('submit',event=>{event.preventDefault();try{apply(parse());}catch(error){pause();render();$('validation').textContent=error.message;$('validation').className='validation visible';}});
document.querySelectorAll('[data-example]').forEach(e=>e.addEventListener('click',()=>{const input=content.examples[Number(e.dataset.example)].input;fill(input);apply(input);}));
$('prev').addEventListener('click',()=>go(cursor-1));$('next').addEventListener('click',()=>go(cursor+1));$('reset').addEventListener('click',()=>go(0));$('play').addEventListener('click',play);$('timeline').addEventListener('input',()=>go(Number($('timeline').value)));$('speed').addEventListener('change',()=>{if(playing)schedule();});
document.addEventListener('keydown',e=>{if(e.target.closest('input,select,textarea,button')||e.ctrlKey||e.altKey||e.metaKey)return;if(e.code==='Space'){e.preventDefault();play();}else if(e.code==='ArrowRight'){e.preventDefault();go(cursor+1);}else if(e.code==='ArrowLeft'){e.preventDefault();go(cursor-1);}else if(e.code==='KeyR')go(0);});document.addEventListener('visibilitychange',()=>{if(document.hidden&&playing){pause();render();}});
if(['3.9','3.20','3.23'].includes(algorithm)){$('stageScroll').addEventListener('scroll',pinCoutOutput);window.addEventListener('resize',pinCoutOutput);}
fill(content.defaults);apply(content.defaults);
window.addEventListener('message',event=>{if(event.source!==window.parent||event.data?.type!=='dsnest:practice-state')return;const state=event.data;for(const[name,value]of Object.entries(state.codeStyle??{}))if(/^--(?:code-(?:bg|header|ink|rule|muted|size)|mono|exercise-(?:row-height|row-gap|row-padding|code-line-height|heading-height))$/.test(name)&&typeof value==='string')document.documentElement.style.setProperty(name,value);$('startPractice').textContent=(state.started?'继续练习':'开始练习')+' →';$('startPractice').disabled=Boolean(state.disabled);const n=Math.max(0,Math.min(4,Number(state.completed)||0));$('practiceProgress').textContent='已完成 '+n+'/4'+(n===4?'，全部完成':'');$('practiceProgress').classList.toggle('complete',n===4);});
$('startPractice').addEventListener('click',()=>window.parent.postMessage({type:'dsnest:start-practice'},'*'));
let previousHeight=0;const reportHeight=()=>{const h=Math.ceil($('app').getBoundingClientRect().height);if(h!==previousHeight){previousHeight=h;window.parent.postMessage({type:'dsnest:animation-height',height:h},'*');}};new ResizeObserver(reportHeight).observe($('app'));reportHeight();
