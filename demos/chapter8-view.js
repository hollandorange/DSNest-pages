'use strict';
const $=id=>document.getElementById(id),NS='http://www.w3.org/2000/svg',id=document.body.dataset.algorithm,config=window.SortContent[id],quick=id==='8.5',advanced=['8.10','8.11','8.12'].includes(id),recursive=quick;
const BAR_MOVE_MS=550;
let frames=[],cursor=0,playing=false,timer=null,previousBarFrame=-2,barAnimation=0,renderCalls=recursive?window.createInorderCallTree($('callScroll'),{stableLayout:true,viewport:$('callScroll')}):null;
const svg=(tag,attrs={},parent=$('stage'))=>{const e=document.createElementNS(NS,tag);for(const [k,v]of Object.entries(attrs))e.setAttribute(k,v);parent.append(e);return e;};
const text=(value,attrs={},parent)=>{const e=svg('text',attrs,parent);e.textContent=value;return e;};
config.source.forEach((line,i)=>{const row=document.createElement('div');row.className='code-row';row.dataset.line=i+1;const code=document.createElement('code');code.className='syntax-code';let offset=0;for(const m of line.matchAll(/'(?:[^'\\]|\\.)*'|\b(?:void|int|char|SqList|KeyType|RedType|if|else|for|while|return|new|delete)\b|\b[A-Za-z_]\w*(?=\s*\()/g)){code.append(document.createTextNode(line.slice(offset,m.index)));const span=document.createElement('span');span.className='syntax-'+(m[0].startsWith("'")?'string':/^(void|int|char|SqList|KeyType|RedType)$/.test(m[0])?'type':/^(if|else|for|while|return|new|delete)$/.test(m[0])?'keyword':'function');span.textContent=m[0];code.append(span);offset=m.index+m[0].length;}code.append(document.createTextNode(line.slice(offset)));row.append(code);$('code').append(row);});

const finalView=advanced?window.createFinalSortView({stage:$('stage'),svg,text,getFrames:()=>frames,getCursor:()=>cursor,duration:BAR_MOVE_MS}):null;
function resetGraph(){
 $('stageScroll').scrollLeft=0;
 if(advanced){finalView.reset(frames);if(recursive)$('callScroll').scrollLeft=0;return;}
 const n=frames[0].n,width=Math.max(340,60+(n+1)*70),height=340;$('stage').setAttribute('viewBox',`0 0 ${width} ${height}`);$('stage').style.width=width+'px';$('stage').style.height=height+'px';previousBarFrame=-2;
 if(quick)$('callScroll').scrollLeft=0;
}
function renderBars(f){
 const pointerLift=12;
 const initial=frames[0].r.slice(1).map(r=>r.key),min=Math.min(0,...initial),max=Math.max(0,...initial),scale=max===min?0:166/(max-min),baseline=max===min?250:84+max*scale,x=i=>i===0?20:40+i*70;
 const occurrences=new Map(),recordLabels=new Map();for(const record of frames[0].r.slice(1)){const count=occurrences.get(record.key)??0;recordLabels.set(record.origin,String(record.key)+'′'.repeat(count));occurrences.set(record.key,count+1);}
 const width=Math.max(340,60+(f.n+1)*70);
 svg('rect',{x:12,y:62-pointerLift,width:72,height:242+pointerLift,rx:10,class:'sort-sentinel-slot'});
 const defs=svg('defs'),dots=svg('pattern',{id:'sentinelDots',width:16,height:16,patternUnits:'userSpaceOnUse'},defs);
 svg('circle',{cx:8,cy:8,r:.7,fill:'#dce5ec'},dots);
 svg('rect',{x:12,y:62-pointerLift,width:72,height:242+pointerLift,rx:10,fill:'url(#sentinelDots)',class:'sort-sentinel-dots','pointer-events':'none'});
 svg('path',{d:`M103 76 V304`,class:'sort-bar-divider'});
 svg('path',{d:`M106 ${baseline} H${width-18}`,class:'sort-bar-baseline'});
 text(quick?'枢轴':'监视哨',{x:48,y:330,class:'sort-bar-label'});
 const labels=new Map();for(const [label,value]of Object.entries(f.pointers??{i:f.i,j:f.j}))if(value!==null&&value>=0&&value<=f.n){if(!labels.has(value))labels.set(value,[]);labels.get(value).push(label);}
 if(f.dk)text('dk = '+f.dk+' · 当前组 '+(f.i==null?'—':Array.from({length:f.n},(_,i)=>i+1).filter(i=>(i-f.i)%f.dk===0).join('、')),{x:112,y:14,class:'sort-bar-caption'});
 const visibleRecords=f.visible??window.SortModels.visibleInsertionRecords(f);
 let movingGroup=null,movingVisual=null,moveOffset=0;
 for(let i=0;i<=f.n;i++){
  const record=visibleRecords[i],height=record?Math.abs(record.key)*scale:0,y=record&&record.key<0?baseline:baseline-height;
  const group=svg('g',{class:'sort-bar'+(!i?' sentinel':'')+(i>0&&record&&f.orderedOrigins.includes(record.origin)?' ordered':'')+(f.compare.includes(i)?' comparing':'')+(f.move?.to===i?' receiving':'')+(f.hole===i?' vacancy':''),'data-index':i,transform:`translate(${x(i)} 0)`,'aria-label':record?`r[${i}]关键字${record.key}，原始第${record.origin}条记录`:`r[${i}]尚未赋值`});
  if(record){
   svg('title',{},group).textContent=`r[${i}] = ${record.key}`;
   const visual=svg('g',{class:'sort-bar-visual'},group);
   svg('rect',{x:8,y,width:40,height:Math.max(2,height),rx:Math.min(6,height/2),class:'sort-bar-body','data-value':record.key},visual);
   text(recordLabels.get(record.origin),{x:28,y:y-10,class:'sort-bar-value'},visual);
   if(f.move?.to===i&&f.move.from!==i&&cursor===previousBarFrame+1&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
    moveOffset=x(f.move.from)-x(i);visual.setAttribute('transform',`translate(${moveOffset} 0)`);
    movingGroup=group;movingVisual=visual;
   }
  }
  text(String(i),{x:28,y:294,class:'sort-bar-index'},group);
  if(labels.has(i)){text(labels.get(i).join(' / '),{x:28,y:40-pointerLift,class:'sort-bar-pointer'},group);svg('path',{d:`M28 ${47-pointerLift} V${56-pointerLift} M25 ${52-pointerLift} L28 ${56-pointerLift} L31 ${52-pointerLift}`,class:'sort-bar-pointer-line'},group);}
 }
 if(movingGroup){
  $('stage').append(movingGroup);
  movingGroup.dataset.moving='true';movingGroup.dataset.motionProgress='0';
  let started=null;
  const tick=time=>{
   if(started===null)started=time;
   const progress=Math.min(1,(time-started)/BAR_MOVE_MS);
   movingVisual.setAttribute('transform',`translate(${moveOffset*(1-progress)} 0)`);
   movingGroup.dataset.motionProgress=String(progress);
   if(progress<1)barAnimation=requestAnimationFrame(tick);
   else{barAnimation=0;movingGroup.dataset.moving='false';}
  };
  barAnimation=requestAnimationFrame(tick);
 }
 if(!f.n)text('空表',{x:132,y:173,class:'sort-bar-caption'});
 if(min<0)text('负值在基线下方',{x:width-168,y:29,class:'sort-bar-caption'});
 previousBarFrame=cursor;
}
function renderHeap(f){
 const host=$('heapStage');host.replaceChildren();const n=f.n,depth=n?Math.floor(Math.log2(n)):0,width=Math.max(420,Math.pow(2,depth)*104),height=90+depth*100;host.setAttribute('viewBox',`0 0 ${width} ${height}`);host.style.width=width+'px';host.style.height=height+'px';
 const point=i=>{const level=Math.floor(Math.log2(i)),offset=i-Math.pow(2,level);return {x:width*(offset+.5)/Math.pow(2,level),y:40+100*level};};
 for(let i=2;i<=n;i++){const a=point(Math.floor(i/2)),b=point(i);svg('line',{x1:a.x,y1:a.y+18,x2:b.x,y2:b.y-18,stroke:i<=f.heapSize?'#aab7c8':'#e1e6ed','stroke-width':1.5},host);}
 const labels=new Map(),counts=new Map();for(const r of frames[0].r.slice(1)){const count=counts.get(r.key)??0;labels.set(r.origin,String(r.key)+'′'.repeat(count));counts.set(r.key,count+1);}
 for(let i=1;i<=n;i++){const p=point(i),r=f.visible?.[i]??null,selected=f.compare.includes(i),ordered=r&&f.orderedOrigins.includes(r.origin);svg('circle',{cx:p.x,cy:p.y,r:20,fill:!r?'#fff':selected?'#e8e1f8':ordered?'#d9f2e7':'#ffd04c',stroke:selected?'#b9a9dc':ordered?'#169b7d':'#c8a64c'},host);if(r)text(labels.get(r.origin),{x:p.x,y:p.y+5,class:'sort-bar-value'},host);text(String(i),{x:p.x,y:p.y+40,class:'sort-bar-index'},host);}
 if(!n)text('空堆',{x:width/2,y:40,class:'sort-bar-label'},host);
}
function render(){
 cancelAnimationFrame(barAnimation);barAnimation=0;
 const f=frames[cursor],n=f.n,stage=$('stage');stage.replaceChildren();svg('title',{id:'diagramTitle'}).textContent=config.title+'：记录数组';svg('desc',{id:'diagramDesc'}).textContent=f.title+'。'+f.text;
 if(advanced)finalView.render(f);else renderBars(f);if(recursive)renderCalls(f,cursor,frames);if($('heapStage'))renderHeap(f);
 $('explainTitle').textContent=f.title;$('explainText').textContent=f.text;$('stateSummary').textContent=quick?'low/high='+(f.low??'—')+'/'+(f.high??'—')+'；pivotkey='+(f.pivotkey??'—')+'；pivotloc='+(f.pivotloc??'—'):Object.entries(f.pointers??{i:f.i,j:f.j}).map(([k,v])=>k+'='+(v??'—')).join('；')+(f.dk?'；dk='+f.dk:'')+(f.m!=null&&!Object.hasOwn(f.pointers??{},'m')?'；m='+f.m:'')+(f.activeFunction==='HeapAdjust'?'；HeapAdjust':'');
 $('condition').textContent=id==='8.12'?'分配记录：'+f.distributions+'次；不比较关键字':'关键字比较：'+f.comparisons+'次'+(id==='8.1'?'（含哨兵）':'');$('stepTag').textContent=cursor?'STEP '+String(cursor).padStart(2,'0'):'READY';$('explain').className='panel explain'+(f.status==='DONE'?' success':'');
 document.querySelectorAll('.code-row').forEach(row=>{const active=Number(row.dataset.line)===f.line;row.classList.toggle('active',active);if(active)row.setAttribute('aria-current','step');else row.removeAttribute('aria-current');});revealAnimationCodeRow(document.querySelector('.code-row.active'));
 document.querySelectorAll('.phase').forEach(e=>e.classList.toggle('active',Number(e.dataset.phase)===f.phase));$('timeline').max=frames.length-1;$('timeline').value=cursor;$('timeline').setAttribute('aria-valuetext',f.title);$('stepCount').textContent=cursor+' / '+(frames.length-1);$('prev').disabled=!cursor;$('next').disabled=cursor===frames.length-1;$('play').textContent=playing?'Ⅱ 暂停':cursor===frames.length-1?'↺ 重新播放':'▶ 自动播放';$('play').setAttribute('aria-pressed',String(playing));stage.dataset.state=JSON.stringify(f);publishPlayback();
 const target=advanced?null:f.move?.to??(quick?f.low:f.i);if(target!==null&&target>=0&&target<=n&&cursor){const x=(quick||!target?20:40)+70*target,host=$('stageScroll');if(x<host.scrollLeft+12)host.scrollLeft=Math.max(0,x-20);else if(x+60>host.scrollLeft+host.clientWidth-12)host.scrollLeft=x+80-host.clientWidth;}
}
function publishPlayback(){
 if(!['8.5','8.7','8.8','8.9','8.11'].includes(id)||window.parent===window)return;
 window.parent.postMessage({type:'dsnest:playback-state',cursor,total:frames.length-1,playing,speed:$('speed').value,title:frames[cursor]?.title??''},'*');
}

function pause(){clearTimeout(timer);timer=null;playing=false;}
function go(n){pause();cursor=Math.max(0,Math.min(frames.length-1,n));render();}
function schedule(){clearTimeout(timer);timer=setTimeout(()=>{if(!playing)return;cursor++;if(cursor>=frames.length-1)pause();render();if(playing)schedule();},frames[cursor].move&&!matchMedia('(prefers-reduced-motion: reduce)').matches?Math.max(Number($('speed').value),BAR_MOVE_MS+150):Number($('speed').value));}
function togglePlay(){if(playing){pause();render();return;}if(cursor===frames.length-1)cursor=0;playing=true;render();schedule();}
function apply(input){const built=window.SortModels.build(id,input);pause();frames=built;cursor=0;resetGraph();render();$('valuesInput').value=input.values;for(const key of ['gaps','s','m','low','mid','high'])if($(key+'Input'))$(key+'Input').value=input[key]??'';$('validation').textContent='';$('validation').className='validation';}
$('settings').addEventListener('submit',e=>{e.preventDefault();try{apply({values:$('valuesInput').value,...Object.fromEntries(['gaps','s','m','low','mid','high'].filter(k=>$(k+'Input')).map(k=>[k,$(k+'Input').value]))});}catch(error){pause();render();$('validation').textContent=error.message;$('validation').className='validation visible';}});
document.querySelectorAll('[data-example]').forEach(button=>button.addEventListener('click',()=>apply(config.examples[Number(button.dataset.example)].input)));
$('prev').addEventListener('click',()=>go(cursor-1));$('next').addEventListener('click',()=>go(cursor+1));$('reset').addEventListener('click',()=>go(0));$('play').addEventListener('click',togglePlay);$('timeline').addEventListener('input',()=>go(Number($('timeline').value)));$('speed').addEventListener('change',()=>{if(playing)schedule();});
document.addEventListener('keydown',e=>{if(e.target.closest('input,select,textarea,button')||e.ctrlKey||e.altKey||e.metaKey)return;if(e.code==='Space'){e.preventDefault();togglePlay();}else if(e.code==='ArrowRight'){e.preventDefault();go(cursor+1);}else if(e.code==='ArrowLeft'){e.preventDefault();go(cursor-1);}else if(e.code==='KeyR')go(0);});document.addEventListener('visibilitychange',()=>{if(document.hidden&&playing){pause();render();}});apply(config.defaults);

window.addEventListener('message',event=>{
  if(event.source===window.parent&&event.data?.type==='dsnest:playback-action'&&['8.5','8.7','8.8','8.9','8.11'].includes(id)&&document.body.classList.contains('external-playback')){
    const {action,value}=event.data;
    if(action==='reset')go(0);
    else if(action==='prev')go(cursor-1);
    else if(action==='next')go(cursor+1);
    else if(action==='toggle')togglePlay();
    else if(action==='seek'&&Number.isInteger(value))go(value);
    else if(action==='speed'&&['2600','1600','900'].includes(String(value))){$('speed').value=String(value);if(playing)schedule();publishPlayback();}
    return;
  }
  if(event.source!==window.parent||event.data?.type!=='dsnest:practice-state')return;const state=event.data;
  if(['8.5','8.7','8.8','8.9','8.11'].includes(id)&&typeof state.floatingPlayback==='boolean'){document.body.classList.toggle('external-playback',state.floatingPlayback);publishPlayback();}
  for(const [name,entry] of Object.entries(state.codeStyle??{}))if(/^--(?:code-(?:bg|header|ink|rule|muted|size)|mono|exercise-(?:row-height|row-gap|row-padding|code-line-height|heading-height))$/.test(name)&&typeof entry==='string')document.documentElement.style.setProperty(name,entry);
  $('startPractice').textContent=(state.started?'继续练习':'开始练习')+' →';$('startPractice').disabled=Boolean(state.disabled);
  const completed=Math.max(0,Math.min(4,Number(state.completed)||0));$('practiceProgress').textContent='已完成 '+completed+'/4'+(completed===4?'，全部完成':'');$('practiceProgress').classList.toggle('complete',completed===4);
});
$('startPractice').addEventListener('click',()=>window.parent.postMessage({type:'dsnest:start-practice'},'*'));
window.parent.postMessage({type:'dsnest:animation-ready'},'*');
let previousHeight=0;const reportHeight=()=>{const height=Math.ceil($('app').getBoundingClientRect().height);if(height!==previousHeight){previousHeight=height;window.parent.postMessage({type:'dsnest:animation-height',height},'*');}};
new ResizeObserver(reportHeight).observe($('app'));reportHeight();
