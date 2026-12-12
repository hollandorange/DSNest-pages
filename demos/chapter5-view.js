'use strict';
const $=id=>document.getElementById(id),NS='http://www.w3.org/2000/svg',id=document.body.dataset.algorithm,
  config=window.Chapter5Content[id],stableRecursion=['5.1','5.3','5.4','5.5','5.6'].includes(id),recursive=id!=='5.2'&&id!=='5.9',extended=Boolean(config.mode),header=window.createParameterResultHeader({[id]:config.labels},{[id]:config.compact});
let renderCalls=null;
if(stableRecursion)document.body.classList.add('stable-recursion-layout');
if(recursive){
  document.body.classList.add('recursive-expanded');
  const panel=$('stackScroll').parentElement;panel.classList.add('recursive-tree-panel');
  panel.setAttribute('aria-label','递归调用树');panel.querySelector('strong').textContent='递归调用树';
  const diagram=document.createElement('div');diagram.className='recursive-diagram-scroll';diagram.id='recursiveDiagram';
  const top=document.createElement('div');top.className='recursive-diagram-top';
  $('stageScroll').before(diagram);diagram.append(top,panel);
  const output=$('outputContent').parentElement;output.classList.add('tree-output-diagram');
  top.append($('stageScroll'),output);
  $('stackCells').remove();
  if(id==='5.7'||id==='5.8'){panel.remove();renderCalls=()=>{};}
  else renderCalls=window.createInorderCallTree($('stackScroll'),stableRecursion?{viewport:$('stackScroll'),stableLayout:true}:{});
}else{
  const scroll=document.createElement('div');scroll.className='nonrecursive-diagram-scroll';
  const top=document.createElement('div');top.className='recursive-diagram-top';
  const output=$('outputContent').parentElement;output.classList.add('tree-output-diagram');
  $('stageScroll').before(scroll);scroll.append(top);top.append($('stageScroll'),output);
  if(id==='5.9'){
    const panel=$('stackScroll').parentElement;
    output.hidden=false;output.style.removeProperty('display');output.classList.remove('tree-output-diagram');output.classList.add('tree-traversal-output');
    panel.replaceWith(output);
  }
}
let frames=[],cursor=0,playing=false,timer=null,nodes={},positions={},layer,pointerLayer,extraView=null;
if(extended){$('outputContent').parentElement.setAttribute('aria-label',config.mode==='thread-traverse'?'中序遍历输出':'算法结果');$('outputContent').parentElement.querySelector('strong').textContent=config.mode==='thread-traverse'?'输出':['depth','count'].includes(config.mode)?'返回':'结果';}
function svg(tag,attrs={},parent=$('stage')){const node=document.createElementNS(NS,tag);Object.entries(attrs).forEach(([key,value])=>node.setAttribute(key,value));parent.appendChild(node);return node;}
function text(value,attrs,parent){const node=svg('text',attrs,parent);node.textContent=value;return node;}
config.source.forEach((line,index)=>{
  const row=document.createElement('div');row.className='code-row';row.dataset.line=index+1;
  const code=document.createElement('code');code.className='syntax-code';let offset=0;
  const expression=/\b(?:void|int|BiTree|BiTNode|BiThrTree|BiThrNode|if|else|while|new|return)\b|\b[A-Za-z_]\w*(?=\s*\()/g;
  for(const match of line.matchAll(expression)){
    code.appendChild(document.createTextNode(line.slice(offset,match.index)));const span=document.createElement('span'),value=match[0];
    span.className='syntax-'+(/^(void|int|BiTree|BiTNode|BiThrTree|BiThrNode)$/.test(value)?'type':/^(if|else|while|new|return)$/.test(value)?'keyword':'function');span.textContent=value;code.appendChild(span);offset=match.index+value.length;
  }
  code.appendChild(document.createTextNode(line.slice(offset)));
  row.appendChild(code);$('code').appendChild(row);
});
function resetGraph(){
  const tree=frames[0].tree;nodes={};positions={};
  const geometry=window.Chapter5Models.layoutTree(tree);let width=Math.max(240,geometry.maxX-geometry.minX+104),height=Math.max(recursive?160:320,geometry.maxY+(recursive?86:106));
  for(const [key,p]of Object.entries(geometry.points))positions[key]={x:p.x-geometry.minX+52,y:p.y+(recursive?44:64)};
  $('stage').replaceChildren();$('stage').setAttribute('viewBox','0 0 '+width+' '+height);$('stage').style.width=width+'px';$('stage').style.height=height+'px';
  svg('title',{id:'diagramTitle'}).textContent=config.title+'：二叉树、调用过程与'+(extended?'算法结果':'中序输出');svg('desc',{id:'diagramDesc'});
  const defs=svg('defs');const marker=svg('marker',{id:'treeArrow',viewBox:'0 0 10 10',refX:8,refY:5,markerWidth:5,markerHeight:5,orient:'auto'},defs);
  svg('path',{d:'M0 1 L9 5 L0 9 Z',fill:'#92a3af'},marker);
  const edges=svg('g');layer=svg('g');
  for(const n of tree.nodes){
    const from=positions[n.id];
    for(const child of [n.left,n.right])if(child!==null){
      const to=positions[child],dx=to.x-from.x,dy=to.y-from.y,length=Math.hypot(dx,dy),sx=from.x+dx/length*20,sy=from.y+dy/length*20,tx=to.x-dx/length*23,ty=to.y-dy/length*23;
      svg('path',{d:`M${sx} ${sy} L${tx} ${ty}`,class:'tree-edge','marker-end':'url(#treeArrow)','data-parent':n.id,'data-child':child},edges);
    }
    const group=svg('g',{class:'tree-node',transform:`translate(${from.x} ${from.y})`,'data-node':n.id},layer);
    svg('circle',{r:19},group);text(n.value,{x:0,y:0},group);text(n.id,{x:0,y:32,class:'tree-node-name'},group);nodes[n.id]=group;
  }
  if(tree.root===null)text('空树 T = NULL',{x:42,y:150,class:'tree-null'},layer);
  pointerLayer=svg('g');$('stageScroll').scrollLeft=0;$('stageScroll').scrollTop=0;
  document.querySelector('.tree-input-stream')?.remove();
  if(extended){extraView=window.Chapter5ExtendedView.setup(frames[0],{svg,text,positions,nodes,layer,width,height,stage:$('stage')});width=extraView.width;height=extraView.height;$('stage').setAttribute('viewBox','0 0 '+width+' '+height);$('stage').style.width=width+'px';$('stage').style.height=height+'px';}
  if(recursive){$('stageScroll').style.width=(width+24)+'px';$('stageScroll').style.height=height+'px';$('recursiveDiagram').scrollLeft=0;}
  else{
    $('stageScroll').style.width=(width+24)+'px';
    if(id==='5.9'){$('stageScroll').style.height=height+'px';$('stageScroll').closest('.nonrecursive-diagram-scroll').scrollLeft=0;}
  }
}
function pointer(node,label){
  const {x,y}=positions[node],group=svg('g',{class:'tree-pointer',transform:`translate(${x} ${y})`},pointerLayer);
  text(label,{x:0,y:-42},group);
  svg('path',{d:'M0 -35 V-25'},group);svg('path',{d:'M0 -20 L-4 -27 L4 -27 Z',class:'tip'},group);
}
function render(){
  const f=frames[cursor],lookup=Object.fromEntries(f.tree.nodes.map(n=>[n.id,n.value])),value=n=>n===null?'NULL':n==='H'?'H':lookup[n];header.apply(id);
  const current=recursive?f.current:f.p;
  Object.entries(nodes).forEach(([key,group])=>group.setAttribute('class','tree-node'+(f.visited.includes(key)?' visited':'')+((key===current||(!recursive&&key===f.q))?' current':'')));
  pointerLayer.replaceChildren();
  if(recursive){const label=config.mode==='thread'||config.mode==='head'?'p':'T';if(f.current!==null)pointer(f.current,label);else if(f.calls.length)text(label+' = NULL',{x:22,y:26,class:'tree-null'},pointerLayer);}
  else{
    if(f.p!==null)pointer(f.p,f.p===f.q?'p / q':'p');
    if(f.qKind==='node'&&f.q!==f.p)pointer(f.q,'q');
    if(f.qKind==='allocated')text('q → 新结点',{x:22,y:26,class:'tree-null'},pointerLayer);
  }
  if(extended)window.Chapter5ExtendedView.render(f,{svg,text,nodes,positions,pointer,pointerLayer,stage:$('stage')},extraView);
  if(recursive){renderCalls(f,cursor,frames);}else if(id!=='5.9'){
  $('stackCells').replaceChildren();
  const entries=recursive?f.calls.map(c=>({label:'InOrderTraverse('+(c.node??'NULL')+')',detail:c.stage})):f.stack.map(node=>({label:node,detail:'树结点指针'}));
  if(!entries.length){const empty=document.createElement('span');empty.className='tree-stack-empty';empty.textContent=id==='5.9'?'直接沿孩子／线索前进，无需辅助栈':recursive?(f.status==='DONE'?'调用已返回':'尚未调用'):!f.stackReady?'尚未初始化':'空栈';$('stackCells').appendChild(empty);}
  entries.forEach((entry,index)=>{
    const cell=document.createElement('div');cell.className='tree-stack-item'+(recursive?' recursive-call':'')+(index===entries.length-1?' is-top':'');cell.title=entry.detail;
    const label=document.createElement('span');label.textContent=entry.label;cell.appendChild(label);
    const end=document.createElement('small');end.textContent=recursive?(index===entries.length-1?'当前调用':entry.detail):entries.length===1?'栈底 / 栈顶':index===0?'栈底':index===entries.length-1?'栈顶':'\u00a0';cell.appendChild(end);$('stackCells').appendChild(cell);
  });
  $('stackScroll').scrollLeft=$('stackScroll').scrollWidth;
  }
  $('outputContent').textContent=['depth','count'].includes(config.mode)?(f.result===null?'':String(f.result)):extended&&config.mode!=='thread-traverse'?f.resultText:f.output.join('');$('explainTitle').textContent=f.title;$('explainText').textContent=f.text+(!recursive&&f.qKind==='allocated'?' 教学说明：此处无需new，q仅接收出栈指针；Pop覆盖原指针会造成内存泄漏。':'');
  $('stateSummary').textContent=recursive?'T = '+(f.calls.length?value(f.current):'无当前调用')+'；调用层数 = '+f.calls.length+'；已输出结点 = '+f.output.length:
    'p = '+value(f.p)+'；q = '+(f.qKind==='unassigned'?'未赋值':f.qKind==='allocated'?'新结点':value(f.q))+'；栈深度 = '+f.stack.length;
  $('condition').textContent=recursive&&f.calls.length?'当前层：'+f.calls.at(-1).stage:'中序：左子树 → 根结点 → 右子树。';
  if(extended){$('stateSummary').textContent=window.Chapter5ExtendedView.summary(f);$('condition').textContent=recursive&&f.calls.length?'当前层：'+f.calls.at(-1).stage:config.labels[1];}
  $('explain').className='panel explain'+(f.status==='DONE'?' success':'');$('stepTag').textContent=cursor?'STEP '+String(cursor).padStart(2,'0'):'READY';
  document.querySelectorAll('.code-row').forEach(row=>{const active=Number(row.dataset.line)===f.line;row.classList.toggle('active',active);if(active)row.setAttribute('aria-current','step');else row.removeAttribute('aria-current');});
  revealAnimationCodeRow(document.querySelector('.code-row.active'));
  document.querySelectorAll('.phase').forEach(phase=>{phase.classList.toggle('active',Number(phase.dataset.phase)===f.phase);phase.classList.toggle('done',Number(phase.dataset.phase)<f.phase);});
  $('timeline').max=frames.length-1;$('timeline').value=cursor;$('timeline').setAttribute('aria-valuetext',f.title);$('stepCount').textContent=cursor+' / '+(frames.length-1);
  $('prev').disabled=!cursor;$('next').disabled=cursor===frames.length-1;$('play').textContent=playing?'Ⅱ 暂停':cursor===frames.length-1?'↺ 重新播放':'▶ 自动播放';$('play').setAttribute('aria-pressed',String(playing));
  $('stage').dataset.state=JSON.stringify(f);publishPlayback();$('diagramDesc').textContent=f.title+'。'+f.text;
  const focus=current??(!recursive?f.q:null),viewport=id==='5.9'?$('stageScroll').closest('.nonrecursive-diagram-scroll'):$('stageScroll');
  if(!recursive&&focus!==null){const {x,y}=positions[focus],bounds=$('stage').getBoundingClientRect(),view=viewport.getBoundingClientRect(),offset=bounds.left-view.left,top=bounds.top-view.top;
    if(offset+x<42)viewport.scrollLeft+=offset+x-60;else if(offset+x+42>viewport.clientWidth)viewport.scrollLeft+=offset+x+60-viewport.clientWidth;
    if(id!=='5.9'){if(top+y<54)viewport.scrollTop+=top+y-64;else if(top+y+28>viewport.clientHeight)viewport.scrollTop+=top+y+42-viewport.clientHeight;}}
}
function publishPlayback(){
 if(!['5.1','5.3','5.4','5.5','5.6','5.9'].includes(id)||window.parent===window)return;
 window.parent.postMessage({type:'dsnest:playback-state',cursor,total:frames.length-1,playing,speed:$('speed').value,title:frames[cursor]?.title??''},'*');
}

function pause(){clearTimeout(timer);timer=null;playing=false;}
function go(next){pause();cursor=Math.max(0,Math.min(frames.length-1,next));render();}
function schedule(){clearTimeout(timer);timer=setTimeout(()=>{if(!playing)return;cursor++;if(cursor>=frames.length-1)pause();render();if(playing)schedule();},Number($('speed').value));}
function togglePlay(){if(playing){pause();render();return;}if(cursor===frames.length-1)cursor=0;playing=true;render();schedule();}
function apply(input){const built=(extended?window.Chapter5ExtendedModels:window.Chapter5Models).build(id,input);document.body.classList.toggle('balanced-tree',recursive&&built[0].tree.input===config.examples[1].input.tree.replace(/\s/g,''));pause();frames=built;cursor=0;resetGraph();render();$('treeInput').value=input.tree;$('validation').textContent='';$('validation').className='validation';}
$('settings').addEventListener('submit',event=>{event.preventDefault();try{apply({tree:$('treeInput').value});}catch(error){pause();render();$('validation').textContent=error.message;$('validation').className='validation visible';}});
document.querySelectorAll('[data-example]').forEach(button=>button.addEventListener('click',()=>apply(config.examples[Number(button.dataset.example)].input)));
$('prev').addEventListener('click',()=>go(cursor-1));$('next').addEventListener('click',()=>go(cursor+1));$('reset').addEventListener('click',()=>go(0));$('play').addEventListener('click',togglePlay);$('timeline').addEventListener('input',()=>go(Number($('timeline').value)));$('speed').addEventListener('change',()=>{if(playing)schedule();});
document.addEventListener('keydown',event=>{if(event.target.closest('input,select,textarea,button')||event.ctrlKey||event.altKey||event.metaKey)return;if(event.code==='Space'){event.preventDefault();togglePlay();}else if(event.code==='ArrowRight'){event.preventDefault();go(cursor+1);}else if(event.code==='ArrowLeft'){event.preventDefault();go(cursor-1);}else if(event.code==='KeyR')go(0);});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&playing){pause();render();}});apply(config.defaults);
window.addEventListener('message',event=>{
  if(event.source===window.parent&&event.data?.type==='dsnest:playback-action'&&['5.1','5.3','5.4','5.5','5.6','5.9'].includes(id)&&document.body.classList.contains('external-playback')){
    const {action,value}=event.data;
    if(action==='reset')go(0);
    else if(action==='prev')go(cursor-1);
    else if(action==='next')go(cursor+1);
    else if(action==='toggle')togglePlay();
    else if(action==='seek'&&Number.isInteger(value))go(value);
    else if(action==='speed'&&['2600','1600','900'].includes(String(value))){$('speed').value=String(value);if(playing)schedule();render();}
    return;
  }
  if(event.source!==window.parent||event.data?.type!=='dsnest:practice-state')return;const state=event.data;
  if(['5.1','5.3','5.4','5.5','5.6','5.9'].includes(id)&&typeof state.floatingPlayback==='boolean'){document.body.classList.toggle('external-playback',state.floatingPlayback);publishPlayback();}
  for(const [name,entry] of Object.entries(state.codeStyle??{}))if(/^--(?:code-(?:bg|header|ink|rule|muted|size)|mono|exercise-(?:row-height|row-gap|row-padding|code-line-height|heading-height))$/.test(name)&&typeof entry==='string')document.documentElement.style.setProperty(name,entry);
  $('startPractice').textContent=(state.started?'继续练习':'开始练习')+' →';$('startPractice').disabled=Boolean(state.disabled);
  const completed=Math.max(0,Math.min(4,Number(state.completed)||0));$('practiceProgress').textContent='已完成 '+completed+'/4'+(completed===4?'，全部完成':'');$('practiceProgress').classList.toggle('complete',completed===4);
});
$('startPractice').addEventListener('click',()=>window.parent.postMessage({type:'dsnest:start-practice'},'*'));
let previousHeight=0;const reportHeight=()=>{const height=Math.ceil($('app').getBoundingClientRect().height);if(height!==previousHeight){previousHeight=height;window.parent.postMessage({type:'dsnest:animation-height',height},'*');}};
new ResizeObserver(reportHeight).observe($('app'));reportHeight();
