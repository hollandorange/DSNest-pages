'use strict';
const $=id=>document.getElementById(id),NS='http://www.w3.org/2000/svg',id=document.body.dataset.algorithm,config=window.DisjointSetContent[id],init=id==='5.12',union=id==='5.14',recursive=id==='5.15';
let frames=[],cursor=0,playing=false,timer=null,points={},nodeGroups={},edgeLayer,pointerLayer,renderCalls=null;
const svg=(tag,attrs={},parent=$('stage'))=>{const e=document.createElementNS(NS,tag);for(const [k,v]of Object.entries(attrs))e.setAttribute(k,v);parent.append(e);return e;};
const text=(value,attrs,parent)=>{const e=svg('text',attrs,parent);e.textContent=value;return e;};
if(!recursive)$('callPanel').remove();else renderCalls=window.createInorderCallTree($('stackScroll'),{viewport:$('stackScroll'),stableLayout:true});
config.source.forEach((line,i)=>{const row=document.createElement('div');row.className='code-row';row.dataset.line=i+1;const code=document.createElement('code');code.className='syntax-code';let offset=0;for(const m of line.matchAll(/\b(?:void|int|if|for|return)\b|\b[A-Za-z_]\w*(?=\s*\()/g)){code.append(document.createTextNode(line.slice(offset,m.index)));const span=document.createElement('span');span.className='syntax-'+(/^(void|int)$/.test(m[0])?'type':/^(if|for|return)$/.test(m[0])?'keyword':'function');span.textContent=m[0];code.append(span);offset=m.index+m[0].length;}code.append(document.createTextNode(line.slice(offset)));row.append(code);$('code').append(row);});
function forestLayout(parents){
 if(init){const width=Math.max(240,60*parents.length+20);return {width,height:160,points:Object.fromEntries(parents.map((_,i)=>[i,{x:(width-(parents.length-1)*60)/2+60*i,y:64}]))};}
 const children=parents.map(()=>[]),roots=[];parents.forEach((p,i)=>{if(p===null||p<0)roots.push(i);else children[p].push(i);});const positions={};let next=40;
 function collect(n,depth,entries){entries.push({n,depth});for(const c of children[n])collect(c,depth+1,entries);}
 for(const r of roots){const entries=[];collect(r,0,entries);const root=entries.shift();entries.splice(Math.floor(entries.length/2),0,root);for(const entry of entries){positions[entry.n]={x:next,y:64+entry.depth*72};next+=56;}if(entries.length>1)next+=20;}
 return {points:positions,width:Math.max(240,next+12),height:Math.max(160,...Object.values(positions).map(p=>p.y+72))};
}
function resetGraph(){
 const f=frames[0],layout=forestLayout(f.initial);
 if(union){for(const frame of frames){const depth=n=>frame.parents[n]<0?0:depth(frame.parents[n])+1;layout.height=Math.max(layout.height,...frame.parents.map((_,i)=>64+72*depth(i)+72));}}points=layout.points;nodeGroups={};$('stage').replaceChildren();$('stage').setAttribute('viewBox',`0 0 ${layout.width} ${layout.height}`);$('stage').style.width=layout.width+'px';$('stage').style.height=layout.height+'px';
 svg('title',{id:'diagramTitle'}).textContent=config.title+'：双亲数组与集合森林';svg('desc',{id:'diagramDesc'});
 const defs=svg('defs'),marker=svg('marker',{id:'parentArrow',viewBox:'0 0 10 10',refX:9,refY:5,markerWidth:5,markerHeight:5,orient:'auto'},defs);svg('path',{d:'M0 1 L9 5 L0 9 Z',fill:'#92a3af'},marker);
 edgeLayer=svg('g');const layer=svg('g');for(let i=0;i<f.size;i++){const group=svg('g',{class:'tree-node',transform:`translate(${points[i].x} ${points[i].y})`,'data-node':i},layer);svg('circle',{r:19},group);text(i,{x:0,y:0},group);nodeGroups[i]=group;}pointerLayer=svg('g');
 $('ufArray').replaceChildren();for(let i=0;i<f.size;i++){const cell=document.createElement('div');cell.className='uf-array-item';cell.dataset.index=i;const index=document.createElement('small');index.textContent=i;const value=document.createElement('span');value.className='uf-array-value';cell.append(index,value);$('ufArray').append(cell);}
 if(!f.size)$('ufArray').textContent='size = 0，没有有效数组单元';
 $('stageScroll').closest('.uf-forest-scroll').scrollLeft=0;$('ufArray').parentElement.scrollLeft=0;if(recursive)$('stackScroll').scrollLeft=0;
}
function render(){
 const f=frames[cursor];document.querySelectorAll('.uf-array-item').forEach(cell=>{const i=Number(cell.dataset.index);cell.querySelector('span').textContent=f.parents[i]??'?';cell.classList.toggle('is-active',i===(init?f.i:f.current));cell.classList.toggle('is-written',f.parents[i]!==null);cell.classList.toggle('is-changed',f.changed.includes(i));});
 const depths={};function depth(n){if(depths[n]!==undefined)return depths[n];return depths[n]=f.parents[n]===null||f.parents[n]<0?0:depth(f.parents[n])+1;}
 const currentPoints={};for(let i=0;i<f.size;i++)currentPoints[i]={x:points[i].x,y:64+72*depth(i)};
 for(const [key,group]of Object.entries(nodeGroups)){const n=Number(key),p=currentPoints[n];group.style.visibility=f.parents[n]===null?'hidden':'visible';group.setAttribute('transform',`translate(${p.x} ${p.y})`);group.setAttribute('class','tree-node'+(f.visited.includes(n)||f.parents[n]===-1?' visited':'')+(n===f.current?' current':''));}
 edgeLayer.replaceChildren();for(let i=0;i<f.size;i++)if(f.parents[i]!==null&&f.parents[i]>=0){const a=currentPoints[i],b=currentPoints[f.parents[i]],dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy);svg('path',{d:`M${a.x+dx/d*20} ${a.y+dy/d*20} L${b.x-dx/d*24} ${b.y-dy/d*24}`,class:'tree-edge'+(f.changed.includes(i)?' uf-changed-edge':''),'marker-end':'url(#parentArrow)','data-child':i,'data-parent':f.parents[i]},edgeLayer);}
 pointerLayer.replaceChildren();if(f.current!==null&&f.parents[f.current]!==null){const p=currentPoints[f.current],g=svg('g',{class:'tree-pointer',transform:`translate(${p.x} ${p.y})`},pointerLayer);text(init?'i':union&&!f.finding?(f.line===3||f.event==='size'?'Root1':'Root2'):'x',{x:0,y:-42},g);svg('path',{d:'M0 -35 V-25'},g);svg('path',{d:'M0 -20 L-4 -27 L4 -27 Z',class:'tip'},g);}
 if(!f.size)text('空集合，没有森林结点',{x:26,y:70,class:'tree-null'},pointerLayer);
 if(!init&&!union)$('outputContent').textContent=f.result===null?'':String(f.result);
 if(recursive)renderCalls(f,cursor,frames);
 $('explainTitle').textContent=f.title;$('explainText').textContent=f.text;$('stateSummary').textContent=init?'i = '+(f.i??'尚未初始化')+'；size = '+f.size+'；已初始化 '+f.parents.filter(p=>p!==null).length+' 个元素':union?'Root1 = '+f.root1+'；Root2 = '+f.root2+(f.finding?'；正在查找 '+f.finding+'，x = '+f.x:''):id==='5.13'?'x = '+(f.x??'查找结束')+'；根编号 = '+(f.result??'尚未返回'):'x = '+(f.x??'无当前调用')+'；调用层数 = '+f.calls.length+'；根编号 = '+(f.result??'尚未返回');$('condition').textContent=init?'UFSet[i] = -1：当前元素自成一个集合。':union?'Find对应5.13的Find_UFSet，不压缩路径。':'负数根单元保存规模，非负单元保存双亲下标。';$('stepTag').textContent=cursor?'STEP '+String(cursor).padStart(2,'0'):'READY';$('explain').className='panel explain'+(f.status==='DONE'?' success':'');
 document.querySelectorAll('.code-row').forEach(row=>{const active=Number(row.dataset.line)===f.line;row.classList.toggle('active',active);if(active)row.setAttribute('aria-current','step');else row.removeAttribute('aria-current');});revealAnimationCodeRow(document.querySelector('.code-row.active'));
 document.querySelectorAll('.phase').forEach(e=>e.classList.toggle('active',Number(e.dataset.phase)===f.phase));$('timeline').max=frames.length-1;$('timeline').value=cursor;$('stepCount').textContent=cursor+' / '+(frames.length-1);$('timeline').setAttribute('aria-valuetext',f.title);$('prev').disabled=!cursor;$('next').disabled=cursor===frames.length-1;$('play').textContent=playing?'Ⅱ 暂停':cursor===frames.length-1?'↺ 重新播放':'▶ 自动播放';$('play').setAttribute('aria-pressed',String(playing));$('stage').dataset.state=JSON.stringify(f);$('diagramDesc').textContent=f.title+'。'+f.text;
}
function pause(){clearTimeout(timer);timer=null;playing=false;}
function go(n){pause();cursor=Math.max(0,Math.min(frames.length-1,n));render();}
function schedule(){clearTimeout(timer);timer=setTimeout(()=>{if(!playing)return;cursor++;if(cursor>=frames.length-1)pause();render();if(playing)schedule();},Number($('speed').value));}
function togglePlay(){if(playing){pause();render();return;}if(cursor===frames.length-1)cursor=0;playing=true;render();schedule();}
function apply(input){const built=window.DisjointSetModels.build(id,input);pause();frames=built;cursor=0;resetGraph();render();if(init)$('sizeInput').value=input.size;else{$('parentsInput').value=input.parents;if(union){$('root1Input').value=input.root1;$('root2Input').value=input.root2;}else $('xInput').value=input.x;}$('validation').textContent='';$('validation').className='validation';}
$('settings').addEventListener('submit',e=>{e.preventDefault();try{apply(init?{size:$('sizeInput').value}:union?{parents:$('parentsInput').value,root1:$('root1Input').value,root2:$('root2Input').value}:{parents:$('parentsInput').value,x:$('xInput').value});}catch(error){pause();render();$('validation').textContent=error.message;$('validation').className='validation visible';}});
document.querySelectorAll('[data-example]').forEach(button=>button.addEventListener('click',()=>apply(config.examples[Number(button.dataset.example)].input)));
$('prev').addEventListener('click',()=>go(cursor-1));$('next').addEventListener('click',()=>go(cursor+1));$('reset').addEventListener('click',()=>go(0));$('play').addEventListener('click',togglePlay);$('timeline').addEventListener('input',()=>go(Number($('timeline').value)));$('speed').addEventListener('change',()=>{if(playing)schedule();});
document.addEventListener('keydown',e=>{if(e.target.closest('input,select,textarea,button')||e.ctrlKey||e.altKey||e.metaKey)return;if(e.code==='Space'){e.preventDefault();togglePlay();}else if(e.code==='ArrowRight'){e.preventDefault();go(cursor+1);}else if(e.code==='ArrowLeft'){e.preventDefault();go(cursor-1);}else if(e.code==='KeyR')go(0);});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&playing){pause();render();}});apply(config.defaults);

window.addEventListener('message',event=>{
  if(event.source!==window.parent||event.data?.type!=='dsnest:practice-state')return;const state=event.data;
  for(const [name,entry] of Object.entries(state.codeStyle??{}))if(/^--(?:code-(?:bg|header|ink|rule|muted|size)|mono|exercise-(?:row-height|row-gap|row-padding|code-line-height|heading-height))$/.test(name)&&typeof entry==='string')document.documentElement.style.setProperty(name,entry);
  $('startPractice').textContent=(state.started?'继续练习':'开始练习')+' →';$('startPractice').disabled=Boolean(state.disabled);
  const completed=Math.max(0,Math.min(4,Number(state.completed)||0));$('practiceProgress').textContent='已完成 '+completed+'/4'+(completed===4?'，全部完成':'');$('practiceProgress').classList.toggle('complete',completed===4);
});
$('startPractice').addEventListener('click',()=>window.parent.postMessage({type:'dsnest:start-practice'},'*'));
window.parent.postMessage({type:'dsnest:animation-ready'},'*');
let previousHeight=0;const reportHeight=()=>{const height=Math.ceil($('app').getBoundingClientRect().height);if(height!==previousHeight){previousHeight=height;window.parent.postMessage({type:'dsnest:animation-height',height},'*');}};
new ResizeObserver(reportHeight).observe($('app'));reportHeight();
