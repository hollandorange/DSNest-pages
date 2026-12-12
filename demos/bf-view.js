'use strict';
const $=id=>document.getElementById(id),NS='http://www.w3.org/2000/svg';
const source=window.BFContent.source,header=window.createParameterResultHeader(
  {'4.1':['输入主串、模式和起点','返回首次位置，未找到为0']},
  {'4.1':['输入S、T、pos','返回位置或0']});
let frames=[],cursor=0,playing=false,timer=null,mainCells=[],patternCells=[],patternRow,iPointer,jPointer;
const base=96,step=52;
function svg(tag,attrs={},parent=$('stage')){
  const node=document.createElementNS(NS,tag);
  Object.entries(attrs).forEach(([name,value])=>node.setAttribute(name,value));parent.appendChild(node);return node;
}
function text(value,attrs,parent){const node=svg('text',attrs,parent);node.textContent=value;return node;}
source.forEach((line,index)=>{
  const row=document.createElement('div');row.className='code-row';row.dataset.line=index+1;
  const code=document.createElement('code');code.className='syntax-code';
  const pieces=line.split(/(\b(?:int|SString|while|if|else|return|Index_BF)\b)/);
  pieces.forEach(piece=>{
    const type=/^(int|SString)$/.test(piece)?'type':/^(while|if|else|return)$/.test(piece)?'keyword':piece==='Index_BF'?'function':null;
    if(type){const span=document.createElement('span');span.className='syntax-'+type;span.textContent=piece;code.appendChild(span);}
    else code.appendChild(document.createTextNode(piece));
  });row.appendChild(code);$('code').appendChild(row);
});
function cell(character,index,parent){
  const group=svg('g',{class:'bf-cell',transform:'translate('+(index*step)+' 0)'},parent);
  svg('rect',{width:46,height:48,rx:5},group);
  text(character===' '?'␠':character,{x:23,y:31},group);
  text(index+1,{x:23,y:71,class:'index'},group);return group;
}
function pointer(name,up){
  const group=svg('g',{class:'bf-cursor','aria-label':name+'当前位置'});
  text('',{x:0,y:up?50:-10},group);
  svg('path',{d:up?'M0 26 V6':'M0 0 V22'},group);
  svg('path',{d:up?'M0 0 L-5 10 L5 10 Z':'M0 28 L-5 18 L5 18 Z',class:'tip'},group);
  return group;
}
function resetGraph(){
  const first=frames[0],width=Math.max(760,base+(first.S.length+first.T.length+1)*step);
  $('stage').replaceChildren();$('stage').setAttribute('viewBox','0 0 '+width+' 400');
  $('stage').style.width=width+'px';$('stage').style.height='400px';
  svg('title',{id:'diagramTitle'}).textContent='BF匹配：主串S与模式T逐字符比较';svg('desc',{id:'diagramDesc'});
  text('主串 S',{x:24,y:135,fill:'#162d41','font-size':17,'font-weight':650});
  text('模式 T',{x:24,y:252,fill:'#162d41','font-size':17,'font-weight':650});
  const main=svg('g',{transform:'translate('+base+' 105)'});
  mainCells=[...first.S].map((character,index)=>cell(character,index,main));
  patternRow=svg('g',{class:'bf-pattern-row',transform:'translate('+(base+(first.pos-1)*step)+' 222)'});
  patternCells=[...first.T].map((character,index)=>cell(character,index,patternRow));
  iPointer=pointer('i',false);jPointer=pointer('j',true);
  iPointer.setAttribute('transform','translate('+(base+(first.pos-1)*step+23)+' 71)');
  jPointer.setAttribute('transform','translate('+(base+(first.pos-1)*step+23)+' 315)');
  $('stageScroll').scrollLeft=0;
}
function render(){
  const frame=frames[cursor],position=base+(frame.start-1)*step;
  header.apply('4.1');
  patternRow.setAttribute('transform','translate('+position+' 222)');
  const comparison=frame.comparison;
  mainCells.forEach((group,index)=>{
    const n=index+1,matched=n>=frame.start&&n<frame.start+frame.matched;
    group.setAttribute('class','bf-cell'+(matched?' matched':'')+(comparison?.i===n?(comparison.equal?' current':' mismatch'):''));
  });
  patternCells.forEach((group,index)=>group.setAttribute('class','bf-cell pattern'+(index<frame.matched?' matched':'')+
    (comparison?.j===index+1?(comparison.equal?' current':' mismatch'):'')));
  for(const [group,name,y,x] of [[iPointer,'i',71,base+((frame.i??frame.pos)-1)*step+23],[jPointer,'j',315,position+((frame.j??1)-1)*step+23]]){
    group.style.opacity=frame[name]===null?'0':'1';group.setAttribute('aria-hidden',String(frame[name]===null));group.setAttribute('transform','translate('+x+' '+y+')');
    group.querySelector('text').textContent=frame[name]===null?'':name+' = '+frame[name];
  }
  $('explainTitle').textContent=frame.title;$('explainText').textContent=frame.text;
  $('stateSummary').textContent='i = '+(frame.i??'未赋值')+'；j = '+(frame.j??'未赋值')+'；当前起点 = '+frame.start+'；比较次数 = '+frame.comparisons;
  $('condition').textContent=frame.result===null?'S与T保持不变；位置从1开始。':'返回值 = '+frame.result+(frame.result?'：首次匹配的起始位置。':'：从pos开始没有找到完整模式。');
  $('explain').className='panel explain'+(frame.status==='DONE'?(frame.result?' success':' error'):'');
  $('stepTag').textContent=cursor?'STEP '+String(cursor).padStart(2,'0'):'READY';
  document.querySelectorAll('.code-row').forEach(row=>{
    const active=Number(row.dataset.line)===frame.line;row.classList.toggle('active',active);
    if(active)row.setAttribute('aria-current','step');else row.removeAttribute('aria-current');
  });
  revealAnimationCodeRow(document.querySelector('.code-row.active'));
  document.querySelectorAll('.phase').forEach(phase=>{phase.classList.toggle('active',Number(phase.dataset.phase)===frame.phase);phase.classList.toggle('done',Number(phase.dataset.phase)<frame.phase);});
  $('timeline').max=frames.length-1;$('timeline').value=cursor;$('timeline').setAttribute('aria-valuetext',frame.title);
  $('stepCount').textContent=cursor+' / '+(frames.length-1);$('prev').disabled=!cursor;$('next').disabled=cursor===frames.length-1;
  $('play').textContent=playing?'Ⅱ 暂停':cursor===frames.length-1?'↺ 重新播放':'▶ 自动播放';$('play').setAttribute('aria-pressed',String(playing));
  $('stage').dataset.state=JSON.stringify(frame);$('diagramDesc').textContent=frame.title+'。'+frame.text;
  const viewport=$('stageScroll'),focus=base+((frame.i??frame.pos)-1)*step,
    offset=$('stage').getBoundingClientRect().left-viewport.getBoundingClientRect().left;
  if(offset+focus<14)viewport.scrollLeft+=offset+focus-24;
  else if(offset+focus+52>viewport.clientWidth-12)viewport.scrollLeft+=offset+focus+76-viewport.clientWidth;
}
function pause(){clearTimeout(timer);timer=null;playing=false;}
function go(next){pause();cursor=Math.max(0,Math.min(frames.length-1,next));render();}
function schedule(){clearTimeout(timer);timer=setTimeout(()=>{if(!playing)return;cursor++;if(cursor>=frames.length-1)pause();render();if(playing)schedule();},Number($('speed').value));}
function togglePlay(){if(playing){pause();render();return;}if(cursor===frames.length-1)cursor=0;playing=true;render();schedule();}
function apply(S,T,pos){
  const built=window.BFModels.build(S,T,pos);pause();frames=built;cursor=0;resetGraph();render();
  $('mainString').value=S;$('patternString').value=T;$('position').value=pos;
  $('validation').textContent='';$('validation').className='validation';
}
$('settings').addEventListener('submit',event=>{event.preventDefault();try{apply($('mainString').value,$('patternString').value,Number($('position').value));}catch(error){pause();render();$('validation').textContent=error.message;$('validation').className='validation visible';}});
document.querySelectorAll('[data-example]').forEach(button=>button.addEventListener('click',()=>{const sample=window.BFContent.examples[Number(button.dataset.example)];apply(sample.S,sample.T,sample.pos);}));
$('prev').addEventListener('click',()=>go(cursor-1));$('next').addEventListener('click',()=>go(cursor+1));$('reset').addEventListener('click',()=>go(0));$('play').addEventListener('click',togglePlay);
$('timeline').addEventListener('input',()=>go(Number($('timeline').value)));$('speed').addEventListener('change',()=>{if(playing)schedule();});
document.addEventListener('keydown',event=>{
  if(event.target.closest('input,select,textarea,button')||event.ctrlKey||event.altKey||event.metaKey)return;
  if(event.code==='Space'){event.preventDefault();togglePlay();}else if(event.code==='ArrowRight'){event.preventDefault();go(cursor+1);}else if(event.code==='ArrowLeft'){event.preventDefault();go(cursor-1);}else if(event.code==='KeyR')go(0);
});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&playing){pause();render();}});
apply($('mainString').value,$('patternString').value,Number($('position').value));
window.addEventListener('message',event=>{
  if(event.source!==window.parent||event.data?.type!=='dsnest:practice-state')return;
  const state=event.data;
  for(const [name,entry] of Object.entries(state.codeStyle??{}))if(/^--(?:code-(?:bg|header|ink|rule|muted|size)|mono|exercise-(?:row-height|row-gap|row-padding|code-line-height|heading-height))$/.test(name)&&typeof entry==='string')document.documentElement.style.setProperty(name,entry);
  $('startPractice').textContent=(state.started?'继续练习':'开始练习')+' →';$('startPractice').disabled=Boolean(state.disabled);
  const completed=Math.max(0,Math.min(4,Number(state.completed)||0));$('practiceProgress').textContent='已完成 '+completed+'/4'+(completed===4?'，全部完成':'');$('practiceProgress').classList.toggle('complete',completed===4);
});
$('startPractice').addEventListener('click',()=>window.parent.postMessage({type:'dsnest:start-practice'},'*'));
let previousHeight=0;
const reportHeight=()=>{const height=Math.ceil($('app').getBoundingClientRect().height);if(height!==previousHeight){previousHeight=height;window.parent.postMessage({type:'dsnest:animation-height',height},'*');}};
new ResizeObserver(reportHeight).observe($('app'));reportHeight();
