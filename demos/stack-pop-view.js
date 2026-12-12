'use strict';
const $=id=>document.getElementById(id),NS='http://www.w3.org/2000/svg',algorithm=document.body.dataset.algorithm,linked=algorithm==='3.7',content=window.StackPopContent[algorithm];
let frames=[],cursor=0,playing=false,timer=null,cells=[],nodes=new Map(),edges=new Map(),baseMarker,topMarker,pMarker,nullLabel;
const X=linked?52:54,STEP=linked?118:106,NW=96,Y=linked?165:170;
function svg(tag,attrs={},parent=$('stage')){const e=document.createElementNS(NS,tag);for(const[k,v]of Object.entries(attrs))e.setAttribute(k,v);parent.appendChild(e);return e;}
function text(value,attrs,parent){const e=svg('text',attrs,parent);e.textContent=value;return e;}
function visible(e,on){e.setAttribute('opacity',on?1:0);e.setAttribute('aria-hidden',String(!on));}
for(const [i,line]of content.source.entries()){
  const row=document.createElement('div');row.className='code-row';row.dataset.line=i+1;
  const code=document.createElement('code');code.className='syntax-code';
  code.innerHTML=line.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/\b(?:Status|SqStack|LinkStack|SElemType|if|return|delete|NULL|ERROR|OK)\b|\bPop(?=\()/g,t=>'<span class="syntax-'+(/^(Status|SqStack|LinkStack|SElemType)$/.test(t)?'type':/^(if|return|delete)$/.test(t)?'keyword':t==='Pop'?'function':'constant')+'">'+t+'</span>');
  row.appendChild(code);$('code').appendChild(row);
}
document.querySelectorAll('.phase').forEach((e,i)=>e.textContent='0'+(i+1)+' '+content.phases[i]);
function marker(name,y,color='#2766cc',below=false){
  const group=svg('g',{class:'stack-marker',transform:'translate(0 '+y+')','data-marker':name});
  text(name,{x:0,y:below?24:0},group);
  svg('path',{d:linked?(below?'M0 -1 V-20':'M0 13 V50'):'M0 8V34',fill:'none',stroke:color,'stroke-width':2,'marker-end':'url(#arrow-'+(color==='#b34557'?'freed':'pointer')+')'},group);
  return group;
}
function resetGraph(){
  const input=frames[0].input;$('stage').replaceChildren();cells=[];nodes=new Map();edges=new Map();
  const width=Math.max(760,linked?X+input.length*STEP+105:90+7*STEP),height=linked?340:400;
  $('stage').setAttribute('viewBox','0 0 '+width+' '+height);$('stage').style.width=width+'px';$('stage').style.height=height+'px';
  svg('title',{id:'diagramTitle'}).textContent=content.title+'动画';svg('desc',{id:'diagramDesc'});
  const defs=svg('defs');
  for(const[name,color]of [['pointer','#2766cc'],['next','#627888'],['freed','#b34557']]){
    const m=svg('marker',{id:'arrow-'+name,viewBox:'0 0 10 10',refX:9,refY:5,markerWidth:7,markerHeight:7,orient:'auto'},defs);svg('path',{d:'M1 1L9 5L1 9Z',fill:color},m);
  }
  if(!linked){
    for(let i=0;i<7;i++){
      const g=svg('g',{class:'stack-cell',transform:'translate('+(X+i*STEP)+' '+Y+')','data-index':i});
      svg('rect',{width:86,height:52,rx:5},g);text('',{x:43,y:34},g);text('['+i+']',{x:43,y:76,class:'cell-index'},g);cells.push(g);
    }
    baseMarker=marker('S.base',Y-42);
    topMarker=marker('S.top',Y-42);
  }else{
    const order=[...input.keys()].reverse();
    for(const[position,index]of order.entries()){
      const key='N'+index,x=X+position*STEP;
      const g=svg('g',{class:'stack-node',transform:'translate('+x+' '+Y+')','data-node':key});
      svg('rect',{width:NW,height:58,rx:5},g);svg('path',{d:'M72 0V58',stroke:'#657d88'},g);
      text(input[index],{x:36,y:38},g);text('data',{x:36,y:12,class:'cell-label'},g);text('next',{x:84,y:12,class:'cell-label'},g);
      text(index?'•':'∅',{x:84,y:38},g);text('',{x:48,y:84,class:'node-caption'},g);nodes.set(key,g);
      const end=index?x+STEP:X+input.length*STEP+5;
      const path=svg('path',{class:'stack-link',d:'M'+(x+NW)+' '+(Y+29)+' C'+(x+NW+12)+' '+(Y+29)+','+(end-12)+' '+(Y+29)+','+end+' '+(Y+29),'marker-end':'url(#arrow-next)','data-edge':key});edges.set(key,path);
    }
    nullLabel=text('NULL',{x:X+input.length*STEP+28,y:Y+35,fill:'#526675','font-size':17,'text-anchor':'middle'});
    topMarker=marker('S',110);pMarker=marker('p',248,'#2766cc',true);
  }
}
function render(){
  const f=frames[cursor],n=f.input.length;
  if(!linked){
    cells.forEach((g,i)=>{
      const assigned=i<f.memory.length;g.classList.toggle('inactive',i>=f.top);g.classList.toggle('reading',f.focus===i);
      g.querySelector('text').textContent=assigned?f.memory[i]:'?';g.dataset.value=assigned?f.memory[i]:'unassigned';g.dataset.active=String(i<f.top);
    });
    baseMarker.setAttribute('transform','translate('+(X+43)+' '+(Y-42)+')');
    const empty=f.top===f.base;
    topMarker.setAttribute('transform','translate('+(X+f.top*STEP+43)+' '+(empty?Y+142:Y-42)+')');
    topMarker.querySelector('path').setAttribute('d',empty?'M0 -28V-52':'M0 8V34');
  }else{
    const order=[...f.input.keys()].reverse().map(i=>'N'+i),nullX=X+n*STEP+28;
    for(const[key,g]of nodes){
      const item=f.nodes[key];g.classList.toggle('freed',item.freed);g.dataset.freed=String(item.freed);g.dataset.next=item.next??'NULL';
      g.querySelector('.cell-label').textContent=item.freed?'已释放':'data';
      g.querySelector('.node-caption').textContent=f.pAssigned&&key===f.p?'':key===f.S?'栈顶':item.next===null?'栈底':'';
      edges.get(key).classList.toggle('is-freed',item.freed);
      g.querySelector('rect').setAttribute('stroke-width',key===f.focus?2.8:1.7);
    }
    const topX=f.S===null?nullX:X+order.indexOf(f.S)*STEP+NW/2;
    topMarker.setAttribute('transform','translate('+topX+' 110)');topMarker.dataset.target=f.S??'NULL';
    topMarker.querySelector('path').setAttribute('d',f.S===null?'M0 13 V66':'M0 13 V50');
    visible(pMarker,f.pAssigned);
    if(f.pAssigned){
      pMarker.setAttribute('transform','translate('+(X+order.indexOf(f.p)*STEP+NW/2)+' 248)');
      const freed=f.nodes[f.p].freed;pMarker.classList.toggle('dangling',freed);pMarker.querySelector('text').textContent=freed?'p（悬空）':'p';
      const arrow=pMarker.querySelector('path');arrow.setAttribute('stroke',freed?'#b34557':'#2766cc');arrow.setAttribute('marker-end','url(#arrow-'+(freed?'freed':'pointer')+')');pMarker.dataset.target=f.p;
    }
  }
  window.Chapter3Header.apply(algorithm);
  $('explainTitle').textContent=f.title;$('explainText').textContent=f.text;
  $('condition').textContent=(linked?'S = '+(f.S??'NULL')+'；p = '+(f.pAssigned?f.p+(f.nodes[f.p].freed?'（悬空）':''):'未赋值'):'base = 0；top = '+f.top+'；stacksize = '+f.capacity)+'；e = '+(f.eAssigned?f.e:'未赋值');
  $('explain').className='panel explain'+(f.status==='OK'?' success':f.status==='ERROR'?' error':'');$('stepTag').textContent=cursor?'STEP '+String(cursor).padStart(2,'0'):'READY';
  document.querySelectorAll('.code-row').forEach(e=>{const active=Number(e.dataset.line)===f.line;e.classList.toggle('active',active);if(active)e.setAttribute('aria-current','step');else e.removeAttribute('aria-current');});
  revealAnimationCodeRow(document.querySelector('.code-row.active'));
  document.querySelectorAll('.phase').forEach(e=>{e.classList.toggle('active',Number(e.dataset.phase)===f.phase);e.classList.toggle('done',Number(e.dataset.phase)<f.phase);});
  $('timeline').max=frames.length-1;$('timeline').value=cursor;$('timeline').setAttribute('aria-valuetext',f.title);$('stepCount').textContent=cursor+' / '+(frames.length-1);
  $('prev').disabled=!cursor;$('next').disabled=cursor===frames.length-1;$('play').textContent=playing?'Ⅱ 暂停':cursor===frames.length-1?'↺ 重新播放':'▶ 自动播放';$('play').setAttribute('aria-pressed',String(playing));
  $('stage').dataset.state=JSON.stringify(f);$('stage').dataset.status=f.status;$('diagramDesc').textContent=f.title+'。'+f.text;
  if(linked){
    const focusX=f.S===null?X+n*STEP:X+[...f.input.keys()].reverse().indexOf(Number(f.S.slice(1)))*STEP;
    const stage=$('stage').getBoundingClientRect(),view=$('stageScroll').getBoundingClientRect();
    if(stage.left+focusX<view.left+12)$('stageScroll').scrollLeft-=view.left+12-stage.left-focusX;
    else if(stage.left+focusX+100>view.right-12)$('stageScroll').scrollLeft+=stage.left+focusX+112-view.right;
  }
}
function pause(){clearTimeout(timer);timer=null;playing=false;}
function go(n){pause();cursor=Math.max(0,Math.min(frames.length-1,n));render();}
function schedule(){clearTimeout(timer);timer=setTimeout(()=>{if(!playing)return;cursor++;if(cursor===frames.length-1)pause();render();if(playing)schedule();},Number($('speed').value));}
function play(){if(playing){pause();render();return;}if(cursor===frames.length-1)cursor=0;playing=true;render();schedule();}
function apply(values){const built=window.StackPopModels.build(algorithm,values);pause();frames=built;cursor=0;resetGraph();render();$('validation').className='validation';}
function parse(raw){const values=raw.trim()?raw.trim().split(/[,，;；\s]+/):[];if(values.some(v=>!/^[-+]?\d+$/.test(v)))throw Error('请输入整数，用逗号或空格分隔。');return window.StackPopModels.validate(values.map(Number));}
$('settings').addEventListener('submit',event=>{event.preventDefault();try{apply(parse($('elements').value));}catch(error){pause();render();$('validation').textContent=error.message;$('validation').className='validation visible';}});
document.querySelectorAll('[data-example]').forEach(e=>e.addEventListener('click',()=>{const values=e.dataset.example==='empty'?[]:e.dataset.example==='single'?[50]:content.defaults;$('elements').value=values.join(', ');apply(values);}));
$('prev').addEventListener('click',()=>go(cursor-1));$('next').addEventListener('click',()=>go(cursor+1));$('reset').addEventListener('click',()=>go(0));$('play').addEventListener('click',play);$('timeline').addEventListener('input',()=>go(Number($('timeline').value)));$('speed').addEventListener('change',()=>{if(playing)schedule();});
document.addEventListener('keydown',e=>{if(e.target.closest('input,select,textarea,button')||e.ctrlKey||e.altKey||e.metaKey)return;if(e.code==='Space'){e.preventDefault();play();}else if(e.code==='ArrowRight'){e.preventDefault();go(cursor+1);}else if(e.code==='ArrowLeft'){e.preventDefault();go(cursor-1);}else if(e.code==='KeyR')go(0);});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&playing){pause();render();}});
apply(content.defaults);
window.addEventListener('message',event=>{
  if(event.source!==window.parent||event.data?.type!=='dsnest:practice-state')return;const state=event.data;
  for(const[name,value]of Object.entries(state.codeStyle??{}))if(/^--(?:code-(?:bg|header|ink|rule|muted|size)|mono|exercise-(?:row-height|row-gap|row-padding|code-line-height|heading-height))$/.test(name)&&typeof value==='string')document.documentElement.style.setProperty(name,value);
  $('startPractice').textContent=(state.started?'继续练习':'开始练习')+' →';$('startPractice').disabled=Boolean(state.disabled);
  const n=Math.max(0,Math.min(4,Number(state.completed)||0));$('practiceProgress').textContent='已完成 '+n+'/4'+(n===4?'，全部完成':'');$('practiceProgress').classList.toggle('complete',n===4);
});
$('startPractice').addEventListener('click',()=>window.parent.postMessage({type:'dsnest:start-practice'},'*'));
let previousHeight=0;const reportHeight=()=>{const h=Math.ceil($('app').getBoundingClientRect().height);if(h!==previousHeight){previousHeight=h;window.parent.postMessage({type:'dsnest:animation-height',height:h},'*');}};
new ResizeObserver(reportHeight).observe($('app'));reportHeight();
