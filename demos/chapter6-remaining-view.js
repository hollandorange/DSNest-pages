'use strict';
const $=id=>document.getElementById(id),NS='http://www.w3.org/2000/svg',id=document.body.dataset.algorithm,config=window.GraphRemainingContent[id],num=Number(id.split('.')[1]);
let frames=[],cursor=0,playing=false,timer=null,width=540,height=640,positions={};
const svg=(tag,attrs={},parent=$('stage'))=>{const e=document.createElementNS(NS,tag);for(const[k,v]of Object.entries(attrs))e.setAttribute(k,v);parent.append(e);return e;},text=(value,attrs={},parent)=>{const e=svg('text',attrs,parent);e.textContent=value??'';return e;};
config.source.forEach((line,i)=>{
 const row=document.createElement('div');row.className='code-row';row.dataset.line=i+1;const code=document.createElement('code');code.className='syntax-code';let offset=0;
 for(const m of line.matchAll(/\b(?:void|int|char|bool|AMGraph|ALGraph|Graph|VerTexType|Status|if|else|for|while|return|new|delete|break|true|false)\b|\b[A-Za-z_]\w*(?=\s*\()/g)){
  code.append(document.createTextNode(line.slice(offset,m.index)));const span=document.createElement('span');span.className='syntax-'+(/^(if|else|for|while|return|new|delete|break|true|false)$/.test(m[0])?'keyword':/^(void|int|char|bool|AMGraph|ALGraph|Graph|VerTexType|Status)$/.test(m[0])?'type':'function');span.textContent=m[0];code.append(span);offset=m.index+m[0].length;
 }
 code.append(document.createTextNode(line.slice(offset)));row.append(code);$('code').append(row);
});
const display=v=>v===null||v===undefined?'?':v===32767?'∞':typeof v==='boolean'?String(v):v;
const hasEdge=(pairs,a,b,directed)=>pairs.some(([u,v])=>u===a&&v===b||!directed&&u===b&&v===a);
function outputLines(f){
 const entries=[...f.output,...(f.result?[f.result]:[])];
 return [entries.join('，')||'尚无输出'];
}
function compactOutputY(f){
 return num===8?520:num===9?506+Math.ceil(f.edges.length/4)*48:num===10?562+(Math.ceil(f.n/2)-1)*28+44:num===12?646:num===13?706+f.edges.length*34+36:num===14?716:null;
}
function resetGraph(){
 const f=frames[0];positions=window.GraphLayout.layout(f.n,f.edges);
 width=Math.max(540,132+f.n*72,num===11?236+f.n*76:0,num!==11?132+outputLines(frames.at(-1))[0].length*10:0,num===14?132+7*72:0);
 height=num===11?402+f.n*38:compactOutputY(f)+28;
 $('stageScroll').scrollLeft=0;$('stage').setAttribute('viewBox',`0 0 ${width} ${height}`);$('stage').style.width=width+'px';$('stage').style.height=height+'px';
}
function defs(){const d=svg('defs');for(const[name,color]of[['arrow','#92a3af'],['greenArrow','#16856d'],['activeArrow','#a18bd0']]){const m=svg('marker',{id:name,viewBox:'0 0 10 10',refX:8,refY:5,markerWidth:6,markerHeight:6,orient:'auto'},d);svg('path',{d:'M0 1 L9 5 L0 9 Z',fill:color},m);}}
function graph(f){
 const pts=positions.points;
 for(let k=0;k<f.edges.length;k++){
  const e=f.edges[k],a=pts[e.a],b=pts[e.b],dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy),ux=dx/len,uy=dy/len,tree=hasEdge(f.treeEdges,e.a,e.b,f.directed),active=f.activeEdge&&hasEdge([f.activeEdge],e.a,e.b,f.directed),rejected=hasEdge(f.rejected,e.a,e.b,f.directed),reciprocal=f.directed&&f.edges.some(other=>other.a===e.b&&other.b===e.a);
  const start={x:a.x+ux*24,y:a.y+uy*24},end={x:b.x-ux*26,y:b.y-uy*26},control={x:(a.x+b.x)/2-uy*36,y:(a.y+b.y)/2+ux*36};
  const d=reciprocal?`M${start.x} ${start.y} Q${control.x} ${control.y} ${end.x} ${end.y}`:`M${start.x} ${start.y} L${end.x} ${end.y}`;
  svg('path',{d,class:'graph-edge'+(tree?' tree':'')+(active?' active':'')+(rejected?' rejected':''),...(f.directed?{'marker-end':'url(#'+(active?'activeArrow':tree?'greenArrow':'arrow')+')'}:{}),'data-edge':`${e.a}-${e.b}`});
  if(f.weighted){const w=reciprocal?{x:(a.x+b.x)/2-uy*18,y:(a.y+b.y)/2+ux*18}:positions.weights[k];const box={x:w.x-String(e.w).length*4-4,y:w.y-10,width:String(e.w).length*8+8,height:20};svg('rect',{...box,rx:4,class:'weight-bg'});text(e.w,{x:w.x,y:w.y+5,class:'graph-value graph-weight'});}
 }
 for(let i=0;i<f.n;i++){
  const p=pts[i],green=num===8?f.arrays.lowcost?.[i]===0:num===10?f.arrays.S?.[i]===true:num===12||num===13?f.topo.includes(i):num===14?f.arrays.visited?.[i]:false;
  svg('circle',{cx:p.x,cy:p.y,r:22,class:'graph-node'+(green?' visited':'')+(f.current===i?' active':''),'data-vertex':i});text(f.labels[i],{x:p.x,y:p.y+6,class:'graph-value matrix-value'});text(i,{x:positions.indices[i].x,y:positions.indices[i].y+4,class:'graph-index graph-vertex-index matrix-index'});
 }
}
function arrayRow(f,name,values,y,{labels=true,green=false,heading=name}={}){
 text(heading,{x:24,y:y+23,class:'graph-section remaining-label'});
 for(let i=0;i<values.length;i++){
  const x=124+i*72,value=values[i],active=f.activeArray?.[0]===name&&f.activeArray[1]===i;
  if(labels){text(i,{x:x+32,y:y-28,class:'graph-index matrix-index'});text(f.labels[i]??i,{x:x+32,y:y-6,class:'graph-value matrix-value'});}
  const visited=green&&(value===true||name==='lowcost'&&value===0);
  svg('rect',{x,y,width:64,height:32,rx:4,class:'visited-cell'+(visited?' visited':'')+(active?' active':'')});text(display(value),{x:x+32,y:y+22,class:'graph-value remaining-value'});
 }
}
function matrix(f,values,title,y,x=100){
 const step=38;text(title,{x:x-76,y:y-25,class:'graph-section remaining-label'});
 for(let i=0;i<f.n;i++){
  text(i,{x:x+i*step+step/2,y:y-31,class:'graph-index matrix-index'});text(f.labels[i],{x:x+i*step+step/2,y:y-9,class:'graph-value matrix-value'});text(i,{x:x-48,y:y+i*step+25,class:'graph-index matrix-index'});text(f.labels[i],{x:x-22,y:y+i*step+25,class:'graph-value matrix-value'});
  for(let j=0;j<f.n;j++){const active=f.cell?.[0]===i&&f.cell?.[1]===j,via=title==='D'&&f.via&&(i===f.via[0]&&j===f.via[1]||i===f.via[1]&&j===f.via[2]);svg('rect',{x:x+j*step,y:y+i*step,width:step,height:step,class:'matrix-cell'+(via?' written':'')+(active?' active':'')});text(display(values?.[i]?.[j]),{x:x+j*step+step/2,y:y+i*step+25,class:'graph-value matrix-value'});}
 }
}
function sequence(f,title,values,y,{queue=false,stack=false}={}){
 text(title,{x:24,y:y+23,class:'graph-section remaining-label'});
 if(!values.length){text('空',{x:124,y:y+23,class:'graph-note'});return;}
 for(let i=0;i<values.length;i++){const x=124+i*72;svg('rect',{x,y,width:64,height:32,rx:4,class:'visited-cell visited'});text(f.labels[values[i]],{x:x+32,y:y+22,class:'graph-value remaining-value'});}
 if(queue){text('队头',{x:156,y:y+54,class:'graph-pointer'});text('队尾',{x:156+(values.length-1)*72,y:y+72,class:'graph-pointer'});}
 if(stack)text('栈顶',{x:156+(values.length-1)*72,y:y+54,class:'graph-pointer'});
}
function edgeArray(f){
 text('Edge',{x:24,y:366,class:'graph-section remaining-label'});
 const sorted=f.sortedEdges??f.edges;
 for(let i=0;i<sorted.length;i++){
  const e=sorted[i],x=124+i%4*98,y=344+Math.floor(i/4)*48,chosen=hasEdge(f.treeEdges,e.a,e.b,false),active=f.edgeIndex===i;
  svg('rect',{x,y,width:90,height:36,rx:4,class:'visited-cell'+(chosen?' visited':'')+(active?' active':'')});text(f.labels[e.a]+'—'+f.labels[e.b]+': '+e.w,{x:x+45,y:y+23,class:'graph-value edge-record'});
 }
 arrayRow(f,'Vexset',f.arrays.Vexset??Array(f.n).fill(null),430+Math.ceil(f.edges.length/4)*48);
}
function activityTable(f){
 const y=706; text('活动',{x:65,y:y-17,class:'graph-section'});text('e',{x:230,y:y-17,class:'graph-value remaining-value'});text('l',{x:314,y:y-17,class:'graph-value remaining-value'});text('余量',{x:398,y:y-17,class:'graph-value remaining-value'});text('关键',{x:480,y:y-17,class:'graph-value remaining-value'});
 for(let i=0;i<f.edges.length;i++){
  const edge=f.edges[i],item=f.activities.find(a=>a.a===edge.a&&a.b===edge.b),yy=y+i*34;svg('rect',{x:24,y:yy,width:500,height:34,class:'matrix-cell'+(item?.critical?' critical':'')});text(f.labels[edge.a]+' → '+f.labels[edge.b],{x:80,y:yy+23,class:'graph-value remaining-value'});
  for(const [value,x] of [[item?.e,230],[item?.l,314],[item?item.l-item.e:undefined,398],[item?item.critical?'是':'否':undefined,480]])text(display(value),{x,y:yy+23,class:'graph-value remaining-value'});
 }
}
function render(){
 const f=frames[cursor],stage=$('stage');stage.replaceChildren();svg('title',{id:'diagramTitle'}).textContent=config.title;svg('desc',{id:'diagramDesc'}).textContent=f.title+'。'+f.text;defs();graph(f);
 if(num===8){arrayRow(f,'adjvex',f.arrays.adjvex??Array(f.n).fill(null),380);arrayRow(f,'lowcost',f.arrays.lowcost??Array(f.n).fill(null),444,{labels:false,green:true});}
 if(num===9)edgeArray(f);
 if(num===10){for(const[i,name]of['S','D','Path'].entries())arrayRow(f,name,f.arrays[name]??Array(f.n).fill(null),380+i*52,{labels:i===0,green:name==='S'});const pathY=562;for(let v=0;v<f.n;v++){const d=f.arrays.D?.[v],path=[],seen=new Set();let at=v;while(at!==undefined&&at!==null&&at>=0&&!seen.has(at)){seen.add(at);path.unshift(f.labels[at]);if(at===f.start)break;at=f.arrays.Path?.[at];}const reachable=d!==null&&d!==undefined&&d!==32767&&path[0]===f.labels[f.start];text(f.labels[v]+': '+(reachable?path.join(' → '):d===32767?'不可达':'待计算'),{x:24+(v%2)*300,y:pathY+Math.floor(v/2)*28,class:'graph-note route-line'});}}
 if(num===11){matrix(f,f.distanceMatrix,'D',378);matrix(f,f.pathMatrix,'Path',378,212+f.n*38);}
 if(num===12){arrayRow(f,'indegree',f.arrays.indegree??Array(f.n).fill(null),380);sequence(f,'栈 S',f.stack,460,{stack:true});sequence(f,'topo',f.topo,570);}
 if(num===13){sequence(f,'topo',f.topo,350);sequence(f,'栈 S',f.stack,412,{stack:true});arrayRow(f,'ve',f.arrays.ve??Array(f.n).fill(null),522);arrayRow(f,'vl',f.arrays.vl??Array(f.n).fill(null),574,{labels:false});arrayRow(f,'indegree',f.arrays.indegree??Array(f.n).fill(null),626,{labels:false,heading:'入度'});activityTable(f);}
 if(num===14){arrayRow(f,'visited',f.arrays.visited??Array(f.n).fill(false),380,{green:true});arrayRow(f,'distance',f.arrays.distance??Array(f.n).fill(null),432,{labels:false,heading:'距离'});arrayRow(f,'level',f.arrays.level??Array(7).fill(0),532,{labels:false});for(let i=0;i<7;i++)text(i,{x:156+i*72,y:520,class:'graph-index matrix-index'});sequence(f,'队列 Q',f.queue,606,{queue:true});}
 if(num!==11){const lines=outputLines(f),outY=compactOutputY(f)??height-28-(lines.length-1)*26;text('输出',{x:24,y:outY,class:'graph-output-label'});lines.forEach((line,i)=>text(line,{x:110,y:outY+i*26,class:'graph-output-value remaining-output'}));}
 $('explainTitle').textContent=f.title;$('explainText').textContent=f.text;$('stateSummary').textContent=Object.entries(f.pointers).map(([key,value])=>key+'='+display(value)).join('；');$('condition').textContent=num===8||num===9?'已选边：'+f.treeEdges.length:num===10?'已确定：'+(f.arrays.S??[]).filter(Boolean).length+'/'+f.n:num===12||num===13?'拓扑输出：'+f.topo.length+'/'+f.n:num===14?'发现其他顶点：'+(f.visitNum??0)+'；队列：'+f.queue.length:'中间顶点k：'+(f.pointers.k??'尚未开始');
 $('stepTag').textContent=cursor?'STEP '+String(cursor).padStart(2,'0'):'READY';$('explain').className='panel explain'+(f.status==='DONE'?' success':'');
 document.querySelectorAll('.code-row').forEach(row=>{const active=Number(row.dataset.line)===f.line;row.classList.toggle('active',active);if(active)row.setAttribute('aria-current','step');else row.removeAttribute('aria-current');});
 revealAnimationCodeRow(document.querySelector('.code-row.active'));document.querySelectorAll('.phase').forEach(e=>e.classList.toggle('active',Number(e.dataset.phase)===f.phase));$('timeline').max=frames.length-1;$('timeline').value=cursor;$('timeline').setAttribute('aria-valuetext',f.title);$('stepCount').textContent=cursor+' / '+(frames.length-1);$('prev').disabled=!cursor;$('next').disabled=cursor===frames.length-1;$('play').textContent=playing?'Ⅱ 暂停':cursor===frames.length-1?'↺ 重新播放':'▶ 自动播放';$('play').setAttribute('aria-pressed',String(playing));stage.dataset.state=JSON.stringify(f);publishPlayback();
}

function publishPlayback(){
 if(num!==13||window.parent===window)return;
 window.parent.postMessage({type:'dsnest:playback-state',cursor,total:frames.length-1,playing,speed:$('speed').value,title:frames[cursor]?.title??''},'*');
}

function pause(){clearTimeout(timer);playing=false;}function go(n){pause();cursor=Math.max(0,Math.min(frames.length-1,n));render();}function schedule(){clearTimeout(timer);timer=setTimeout(()=>{if(!playing)return;cursor++;if(cursor>=frames.length-1)pause();render();if(playing)schedule();},Number($('speed').value));}function togglePlay(){if(playing){pause();render();return;}if(cursor===frames.length-1)cursor=0;playing=true;render();schedule();}
function apply(input){const next=window.GraphRemainingModels.build(id,input);pause();frames=next;cursor=0;resetGraph();render();$('verticesInput').value=input.vertices;$('edgesInput').value=input.edges;if($('startInput'))$('startInput').value=input.start;$('validation').textContent='';$('validation').className='validation';}
$('settings').addEventListener('submit',e=>{e.preventDefault();try{apply({vertices:$('verticesInput').value,edges:$('edgesInput').value,start:$('startInput')?.value});}catch(error){pause();render();$('validation').textContent=error.message;$('validation').className='validation visible';}});document.querySelectorAll('[data-example]').forEach(button=>button.addEventListener('click',()=>apply(config.examples[+button.dataset.example].input)));$('prev').addEventListener('click',()=>go(cursor-1));$('next').addEventListener('click',()=>go(cursor+1));$('reset').addEventListener('click',()=>go(0));$('play').addEventListener('click',togglePlay);$('timeline').addEventListener('input',()=>go(+$('timeline').value));$('speed').addEventListener('change',()=>{if(playing)schedule();});document.addEventListener('keydown',e=>{if(e.target.closest('input,select,textarea,button')||e.ctrlKey||e.altKey||e.metaKey)return;if(e.code==='Space'){e.preventDefault();togglePlay();}else if(e.code==='ArrowRight'){e.preventDefault();go(cursor+1);}else if(e.code==='ArrowLeft'){e.preventDefault();go(cursor-1);}});document.addEventListener('visibilitychange',()=>{if(document.hidden&&playing){pause();render();}});apply(config.defaults);

window.addEventListener('message',event=>{
  if(event.source===window.parent&&event.data?.type==='dsnest:playback-action'&&num===13&&document.body.classList.contains('external-playback')){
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
  if(num===13&&typeof state.floatingPlayback==='boolean'){document.body.classList.toggle('external-playback',state.floatingPlayback);publishPlayback();}
  for(const [name,entry] of Object.entries(state.codeStyle??{}))if(/^--(?:code-(?:bg|header|ink|rule|muted|size)|mono|exercise-(?:row-height|row-gap|row-padding|code-line-height|heading-height))$/.test(name)&&typeof entry==='string')document.documentElement.style.setProperty(name,entry);
  $('startPractice').textContent=(state.started?'继续练习':'开始练习')+' →';$('startPractice').disabled=Boolean(state.disabled);
  const completed=Math.max(0,Math.min(4,Number(state.completed)||0));$('practiceProgress').textContent='已完成 '+completed+'/4'+(completed===4?'，全部完成':'');$('practiceProgress').classList.toggle('complete',completed===4);
});
$('startPractice').addEventListener('click',()=>window.parent.postMessage({type:'dsnest:start-practice'},'*'));
window.parent.postMessage({type:'dsnest:animation-ready'},'*');
let previousHeight=0;const reportHeight=()=>{const height=Math.ceil($('app').getBoundingClientRect().height);if(height!==previousHeight){previousHeight=height;window.parent.postMessage({type:'dsnest:animation-height',height},'*');}};
new ResizeObserver(reportHeight).observe($('app'));reportHeight();
