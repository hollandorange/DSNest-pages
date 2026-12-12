'use strict';
const $=id=>document.getElementById(id),NS='http://www.w3.org/2000/svg',id=document.body.dataset.algorithm,
  config=window.Chapter5Content[id],recursive=id==='5.17',header=window.createParameterResultHeader({[id]:config.labels},{[id]:config.compact});
let renderCalls=null;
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
  renderCalls=window.createInorderCallTree($('stackScroll'),{viewport:$('stackScroll'),stableLayout:true});
}else{
  const scroll=document.createElement('div');scroll.className='nonrecursive-diagram-scroll';
  const top=document.createElement('div');top.className='recursive-diagram-top';
  const output=$('outputContent').parentElement;output.classList.add('tree-output-diagram');
  $('stageScroll').before(scroll);scroll.append(top);top.append($('stageScroll'),output);

}
let frames=[],cursor=0,playing=false,timer=null,nodes={},positions={},layer,pointerLayer,stackLayers={};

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
function resetStacks(){
  if(recursive)return;
  $('stackCells').replaceChildren();stackLayers={};
  const capacity=Math.max(1,...frames.flatMap(f=>[f.optr.length,f.stack.length]));
  const width=Math.max(340,capacity*64+48);
  const chart=svg('svg',{viewBox:`0 0 ${width} 280`,width,height:280,role:'img','aria-label':'OPTR运算符栈与EXPT表达式树根指针栈'},$('stackCells'));
  for(const [name,y] of [['OPTR',44],['EXPT',174]]){
    text(name+(name==='OPTR'?' · 运算符栈':' · 表达式树根指针栈'),{x:24,y:y-20,fill:'#162d41','font-size':17,'font-weight':650},chart);
    const empty=text('',{x:30,y:y+31,fill:'#8193a2','font-size':16},chart);
    const top=text('',{x:30,y:y+78,fill:'#2766cc','font-size':15,'font-weight':650},chart);
    const groups=Array.from({length:capacity},(_,index)=>{
      const group=svg('g',{class:'stack-cell'+(name==='OPTR'?' operator':''),transform:`translate(${24+index*64} ${y})`},chart);
      svg('rect',{width:58,height:48,rx:5},group);
      const label=text('',{x:29,y:31},group);return {group,label};
    });
    stackLayers[name]={groups,empty,top};
  }
  $('stackScroll').scrollLeft=0;
}
function renderStacks(f){
  for(const [name,entries,ready] of [['OPTR',f.optr,cursor>=2],['EXPT',f.stack,f.stackReady]]){
    const layer=stackLayers[name];layer.empty.textContent=entries.length?'':ready?'空栈':'尚未初始化';
    layer.groups.forEach(({group,label},i)=>{
      group.style.opacity=i<entries.length?'1':'0';group.classList.toggle('top',i===entries.length-1);
      group.dataset.stack=name;group.dataset.index=i;group.dataset.value=i<entries.length?entries[i]:'';
      label.textContent=i<entries.length?entries[i]:'';
    });
    layer.top.textContent=entries.length?'↑ 栈顶':'';
    layer.top.setAttribute('x',24+Math.max(0,entries.length-1)*64);
  }
}
function resetGraph(){
  resetStacks();
  const tree=frames[0].tree;nodes={};positions={};
  const geometry=window.Chapter5Models.layoutTree(tree);let width=Math.max(240,geometry.maxX-geometry.minX+104),height=Math.max(recursive?160:320,geometry.maxY+(recursive?86:106));
  for(const [key,p]of Object.entries(geometry.points))positions[key]={x:p.x-geometry.minX+52,y:p.y+(recursive?44:64)};
  $('stage').replaceChildren();$('stage').setAttribute('viewBox','0 0 '+width+' '+height);$('stage').style.width=width+'px';$('stage').style.height=height+'px';
  svg('title',{id:'diagramTitle'}).textContent=config.title+'：表达式树、'+(recursive?'递归求值':'双栈建树');svg('desc',{id:'diagramDesc'});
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

  if(recursive){$('stageScroll').style.width=(width+24)+'px';$('stageScroll').style.height=height+'px';$('recursiveDiagram').scrollLeft=0;}
  else{
    $('stageScroll').style.width=(width+24)+'px';
  }
}
function pointer(node,label){
  const {x,y}=positions[node],group=svg('g',{class:'tree-pointer',transform:`translate(${x} ${y})`},pointerLayer);
  text(label,{x:0,y:-42},group);
  svg('path',{d:'M0 -35 V-25'},group);svg('path',{d:'M0 -20 L-4 -27 L4 -27 Z',class:'tip'},group);
}
function render(){
  const f=frames[cursor];header.apply(id);
  const current=recursive?f.current:f.p;
  Object.entries(nodes).forEach(([key,group])=>group.setAttribute('class','tree-node'+(f.visited.includes(key)?' visited':'')+((key===current||(!recursive&&key===f.q))?' current':'')));
  pointerLayer.replaceChildren();
  if(recursive){const label='T';if(f.current!==null)pointer(f.current,label);else if(f.calls.length)text(label+' = NULL',{x:22,y:26,class:'tree-null'},pointerLayer);}
  else{
    if(f.p!==null)pointer(f.p,'T');
  }
  if(recursive){renderCalls(f,cursor,frames);}else{
  renderStacks(f);
  }
  Object.entries(nodes).forEach(([key,group])=>{group.style.display=f.created.includes(key)?'':'none';});
  document.querySelectorAll('.tree-edge').forEach(edge=>{edge.style.display=f.created.includes(edge.dataset.parent)?'':'none';});
  document.querySelector('.tree-input-stream')?.remove();
  if(!recursive){const stream=document.createElement('div');stream.className='tree-input-stream expression-stream';for(const [i,ch] of Array.from(f.expression).entries()){const span=document.createElement('span');span.textContent=ch;span.className=i===f.offset?'current':i<f.offset?'read':'';stream.append(span);}$('stageScroll').before(stream);}
  $('outputContent').textContent=f.result===null?'':String(f.result);
  $('explainTitle').textContent=f.title;$('explainText').textContent=f.text;
  $('stateSummary').textContent=recursive?'T = '+(f.current??'无当前调用')+'；调用层数 = '+f.calls.length:'ch = '+f.ch+'；theta = '+(f.theta??'—')+'；a = '+(f.a??'—')+'；b = '+(f.b??'—');
  $('condition').textContent=recursive?(f.calls.length?'当前层：'+f.calls.at(-1).stage:'整数运算；除法向零截断。'):'EXPT仅保存树根指针；栈顶位于右侧。';
  $('explain').className='panel explain'+(f.status==='DONE'?' success':'');$('stepTag').textContent=cursor?'STEP '+String(cursor).padStart(2,'0'):'READY';
  document.querySelectorAll('.code-row').forEach(row=>{const active=Number(row.dataset.line)===f.line;row.classList.toggle('active',active);if(active)row.setAttribute('aria-current','step');else row.removeAttribute('aria-current');});
  revealAnimationCodeRow(document.querySelector('.code-row.active'));
  document.querySelectorAll('.phase').forEach(phase=>{phase.classList.toggle('active',Number(phase.dataset.phase)===f.phase);phase.classList.toggle('done',Number(phase.dataset.phase)<f.phase);});
  $('timeline').max=frames.length-1;$('timeline').value=cursor;$('timeline').setAttribute('aria-valuetext',f.title);$('stepCount').textContent=cursor+' / '+(frames.length-1);
  $('prev').disabled=!cursor;$('next').disabled=cursor===frames.length-1;$('play').textContent=playing?'Ⅱ 暂停':cursor===frames.length-1?'↺ 重新播放':'▶ 自动播放';$('play').setAttribute('aria-pressed',String(playing));
  $('stage').dataset.state=JSON.stringify(f);publishPlayback();$('diagramDesc').textContent=f.title+'。'+f.text;

}
function publishPlayback(){
 if(!['5.16'].includes(id)||window.parent===window)return;
 window.parent.postMessage({type:'dsnest:playback-state',cursor,total:frames.length-1,playing,speed:$('speed').value,title:frames[cursor]?.title??''},'*');
}

function pause(){clearTimeout(timer);timer=null;playing=false;}
function go(next){pause();cursor=Math.max(0,Math.min(frames.length-1,next));render();}
function schedule(){clearTimeout(timer);timer=setTimeout(()=>{if(!playing)return;cursor++;if(cursor>=frames.length-1)pause();render();if(playing)schedule();},Number($('speed').value));}
function togglePlay(){if(playing){pause();render();return;}if(cursor===frames.length-1)cursor=0;playing=true;render();schedule();}
function apply(input){const built=window.Chapter5ExpressionModels.build(id,input);pause();frames=built;cursor=0;resetGraph();render();$('treeInput').value=input.tree;$('validation').textContent='';$('validation').className='validation';}
$('settings').addEventListener('submit',event=>{event.preventDefault();try{apply({tree:$('treeInput').value});}catch(error){pause();render();$('validation').textContent=error.message;$('validation').className='validation visible';}});
document.querySelectorAll('[data-example]').forEach(button=>button.addEventListener('click',()=>apply(config.examples[Number(button.dataset.example)].input)));
$('prev').addEventListener('click',()=>go(cursor-1));$('next').addEventListener('click',()=>go(cursor+1));$('reset').addEventListener('click',()=>go(0));$('play').addEventListener('click',togglePlay);$('timeline').addEventListener('input',()=>go(Number($('timeline').value)));$('speed').addEventListener('change',()=>{if(playing)schedule();});
document.addEventListener('keydown',event=>{if(event.target.closest('input,select,textarea,button')||event.ctrlKey||event.altKey||event.metaKey)return;if(event.code==='Space'){event.preventDefault();togglePlay();}else if(event.code==='ArrowRight'){event.preventDefault();go(cursor+1);}else if(event.code==='ArrowLeft'){event.preventDefault();go(cursor-1);}else if(event.code==='KeyR')go(0);});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&playing){pause();render();}});$('outputContent').parentElement.querySelector('strong').textContent='返回';$('outputContent').parentElement.setAttribute('aria-label','返回整数结果');if(!recursive){$('stackScroll').parentElement.querySelector('strong').textContent='辅助栈';$('stackScroll').parentElement.setAttribute('aria-label','运算符栈和表达式树栈');}apply(config.defaults);
window.addEventListener('message',event=>{
  if(event.source===window.parent&&event.data?.type==='dsnest:playback-action'&&['5.16'].includes(id)&&document.body.classList.contains('external-playback')){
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
  if(['5.16'].includes(id)&&typeof state.floatingPlayback==='boolean'){document.body.classList.toggle('external-playback',state.floatingPlayback);publishPlayback();}
  for(const [name,entry] of Object.entries(state.codeStyle??{}))if(/^--(?:code-(?:bg|header|ink|rule|muted|size)|mono|exercise-(?:row-height|row-gap|row-padding|code-line-height|heading-height))$/.test(name)&&typeof entry==='string')document.documentElement.style.setProperty(name,entry);
  $('startPractice').textContent=(state.started?'继续练习':'开始练习')+' →';$('startPractice').disabled=Boolean(state.disabled);
  const completed=Math.max(0,Math.min(4,Number(state.completed)||0));$('practiceProgress').textContent='已完成 '+completed+'/4'+(completed===4?'，全部完成':'');$('practiceProgress').classList.toggle('complete',completed===4);
});
$('startPractice').addEventListener('click',()=>window.parent.postMessage({type:'dsnest:start-practice'},'*'));
window.parent.postMessage({type:'dsnest:animation-ready'},'*');
let previousHeight=0;const reportHeight=()=>{const height=Math.ceil($('app').getBoundingClientRect().height);if(height!==previousHeight){previousHeight=height;window.parent.postMessage({type:'dsnest:animation-height',height},'*');}};
new ResizeObserver(reportHeight).observe($('app'));reportHeight();
