'use strict';
const $=id=>document.getElementById(id),NS='http://www.w3.org/2000/svg',id=document.body.dataset.algorithm,
  config=window.Chapter4Content[id],isVirus=config.kind==='virus',isCompute=['next','nextval'].includes(config.kind),
  header=window.createParameterResultHeader({[id]:config.labels},{[id]:config.compact}),base=96,step=52;
let frames=[],cursor=0,playing=false,timer=null,mainCells=[],patternCells=[],tableCells=[],doubleCells=[],patternRow,iPointer,jPointer,emptyMain,emptyPattern,diagramLayer=null;
function svg(tag,attrs={},parent=diagramLayer??$('stage')){const node=document.createElementNS(NS,tag);Object.entries(attrs).forEach(([key,value])=>node.setAttribute(key,value));parent.appendChild(node);return node;}
function text(value,attrs,parent){const node=svg('text',attrs,parent);node.textContent=value;return node;}
config.source.forEach((line,index)=>{
  const row=document.createElement('div');row.className='code-row';row.dataset.line=index+1;
  const code=document.createElement('code');code.className='syntax-code';
  const expression=/"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|\b(?:void|int|SString|ifstream|ofstream|while|for|if|else|break|return)\b|\b[A-Za-z_]\w*(?=\s*\()/g;
  let offset=0;
  for(const match of line.matchAll(expression)){
    code.appendChild(document.createTextNode(line.slice(offset,match.index)));const value=match[0],span=document.createElement('span');
    const type=/^["']/.test(value)?'string':/^(void|int|SString|ifstream|ofstream)$/.test(value)?'type':/^(while|for|if|else|break|return)$/.test(value)?'keyword':'function';
    span.className='syntax-'+type;span.textContent=value;code.appendChild(span);offset=match.index+value.length;
  }
  code.appendChild(document.createTextNode(line.slice(offset)));row.appendChild(code);$('code').appendChild(row);
});
function cell(index,parent,kind='bf-cell',height=48){
  const group=svg('g',{class:kind,transform:'translate('+(index*step)+' 0)'},parent);
  svg('rect',{width:46,height,rx:5},group);const label=text('',{x:23,y:height===48?31:height===32?23:21},group);
  if(height===48||height===32)text(index+1,{x:23,y:height===48?71:52,class:'index'},group);
  return {group,label};
}
function pointer(name,up,x,y){
  const group=svg('g',{class:'bf-cursor',transform:'translate('+x+' '+y+')','aria-label':name+'当前位置'});
  text('',{x:0,y:up?50:-10},group);svg('path',{d:up?'M0 26 V6':'M0 0 V22'},group);
  svg('path',{d:up?'M0 0 L-5 10 L5 10 Z':'M0 28 L-5 18 L5 18 Z',class:'tip'},group);return group;
}
function resetGraph(){
  const f=frames[0],mainLength=isVirus?Math.max(1,...f.tasks.map(x=>x.person.length)):f.S.length,
    patternLength=isVirus?Math.max(1,...f.tasks.map(x=>x.virus.length)):f.T.length,
    width=Math.max(760,base+(mainLength+patternLength+2)*step),mainY=isVirus?113:85,patternY=isVirus?222:185;
  diagramLayer=null;$('stage').replaceChildren();$('stage').setAttribute('viewBox','0 0 '+width+' 400');$('stage').style.width=width+'px';$('stage').style.height='400px';
  svg('title',{id:'diagramTitle'}).textContent=config.title+'：字符、比较位置与计算结果';svg('desc',{id:'diagramDesc'});
  diagramLayer=svg('g',{class:'c4-diagram-rows',transform:isVirus?'translate(0 16)':'translate(0 -20)'},$('stage'));
  text(isVirus?'植物串':isCompute?'模式 T':'主串 S',{x:24,y:mainY+31,fill:'#162d41','font-size':17,'font-weight':650});
  text(isVirus?'模式 T':isCompute?'前缀 T':'模式 T',{x:24,y:patternY+31,fill:'#162d41','font-size':17,'font-weight':650});
  const main=svg('g',{transform:'translate('+base+' '+mainY+')'});
  mainCells=Array.from({length:mainLength},(_,i)=>cell(i,main));
  const initialStart=isCompute?1:f.pos??1;
  patternRow=svg('g',{class:'bf-pattern-row',transform:'translate('+(base+(initialStart-1)*step)+' '+patternY+')'});
  patternCells=Array.from({length:patternLength},(_,i)=>cell(i,patternRow));
  emptyMain=text('',{x:base,y:mainY+31,fill:'#8193a2','font-size':16});
  emptyPattern=text('',{x:base,y:patternY+31,fill:'#8193a2','font-size':16});
  iPointer=pointer('i',false,base+23,mainY-34);jPointer=pointer('j',true,base+23,isVirus?315:275);
  if(!isVirus){
    text(f.tableName,{x:12,y:365,fill:'#162d41','font-size':17,'font-weight':650});
    const table=svg('g',{transform:'translate('+base+' 342)'});tableCells=Array.from({length:patternLength},(_,i)=>cell(i,table,'c4-table',32));
  }else{
    text('Virus×2',{x:12,y:32,fill:'#526675','font-size':15,'font-weight':650});
    const double=svg('g',{transform:'translate('+base+' 10)'});doubleCells=Array.from({length:patternLength*2},(_,i)=>cell(i,double,'c4-doubled',30));
  }
  $('stageScroll').scrollLeft=0;
}
function visibleChars(cells,chars,role,frame){
  const compare=frame.comparison;
  cells.forEach(({group,label},index)=>{
    group.style.display=index<chars.length?'':'none';label.textContent=chars[index]===' '?'␠':chars[index]??'?';
    const active=compare&&(role==='main'?compare.i:compare.j)===index+1;
    const matched=!isCompute&&(role==='main'?index+1>=frame.start&&index+1<frame.start+frame.matched:index<frame.matched);
    group.setAttribute('class','bf-cell'+(role==='pattern'?' pattern':'')+(matched?' matched':'')+(active?(compare.equal?' current':' mismatch'):''));
  });
}
function render(){
  const f=frames[cursor],start=f.start??1,mainY=isVirus?113:85,patternY=isVirus?222:185;
  header.apply(id);patternRow.setAttribute('transform','translate('+(base+(start-1)*step)+' '+patternY+')');
  visibleChars(mainCells,f.S,'main',f);visibleChars(patternCells,isVirus?f.temp:f.T,'pattern',f);
  emptyMain.textContent=f.S?'':'尚未读入';emptyPattern.textContent=(isVirus?f.temp.length:f.T.length)?'':'尚未构造';
  const i=isVirus?f.bi:f.i,j=isVirus?f.bj:f.j;
  for(const [group,value,name,y,x] of [[iPointer,i,isVirus?'BF i':'i',mainY-34,base+((i??1)-1)*step+23],
    [jPointer,j,isVirus?'BF j':'j',isVirus?315:275,base+(start-1)*step+((j??1)-1)*step+23]]){
    group.style.opacity=value===null?'0':'1';group.setAttribute('aria-hidden',String(value===null));
    group.setAttribute('transform','translate('+x+' '+y+')');group.querySelector('text').textContent=value===null?'':name+' = '+value;
  }
  if(!isVirus)tableCells.forEach(({group,label},index)=>{label.textContent=f.table[index+1]??'?';group.setAttribute('class','c4-table'+(f.table[index+1]===null?' pending':'')+(f.tableIndex===index+1?' current':''));});
  else{
    doubleCells.forEach(({group,label},index)=>{
      group.style.display=index<f.doubled.length?'':'none';label.textContent=f.doubled[index]??'';
      const window=Number.isInteger(f.i)&&f.i>=0&&f.i<f.m&&index>=f.i&&index<f.i+f.m;
      group.setAttribute('class','c4-doubled'+(window?' window':'')+(f.copiedIndex===index+1?' current':''));
    });
    $('outputContent').textContent=f.outputs.join('\n');
  }
  $('explainTitle').textContent=f.title;$('explainText').textContent=f.text;
  $('stateSummary').textContent=isVirus?
    '任务 = '+(f.taskIndex===null?'未读入':f.taskIndex+1)+'；num = '+(f.num??'未读入')+'；i = '+(f.i??'未赋值')+'；j = '+(f.j??'未赋值')+'；flag = '+(f.flag??'未赋值'):
    'i = '+(f.i??'未赋值')+'；j = '+(f.j??'未赋值')+(isCompute?'':'；比较次数 = '+f.comparisons);
  $('condition').textContent=isVirus?(f.bi===null?'病毒串逐个旋转；找到匹配后即停止本组检测。':'BF i = '+f.bi+'；BF j = '+f.bj+'；当前匹配起点 = '+f.start):
    isCompute?(f.status==='DONE'?'结果已写入'+f.tableName+'数组。':'j=0为哨兵，不读取第0个字符。'):
    f.result===null?'失配只回退j，主串位置i保持不变。':'返回值 = '+f.result+(f.result?'：首次匹配位置。':'：未找到完整模式。');
  $('explain').className='panel explain'+(f.status==='DONE'?(config.kind==='kmp'&&f.result===0?' error':' success'):'');
  $('stepTag').textContent=cursor?'STEP '+String(cursor).padStart(2,'0'):'READY';
  document.querySelectorAll('.code-row').forEach(row=>{const active=Number(row.dataset.line)===f.line;row.classList.toggle('active',active);if(active)row.setAttribute('aria-current','step');else row.removeAttribute('aria-current');});
  revealAnimationCodeRow(document.querySelector('.code-row.active'));
  document.querySelectorAll('.phase').forEach(phase=>{phase.classList.toggle('active',Number(phase.dataset.phase)===f.phase);phase.classList.toggle('done',Number(phase.dataset.phase)<f.phase);});
  $('timeline').max=frames.length-1;$('timeline').value=cursor;$('timeline').setAttribute('aria-valuetext',f.title);
  $('stepCount').textContent=cursor+' / '+(frames.length-1);$('prev').disabled=!cursor;$('next').disabled=cursor===frames.length-1;
  $('play').textContent=playing?'Ⅱ 暂停':cursor===frames.length-1?'↺ 重新播放':'▶ 自动播放';$('play').setAttribute('aria-pressed',String(playing));
  $('stage').dataset.state=JSON.stringify(f);$('diagramDesc').textContent=f.title+'。'+f.text;
  const focus=isVirus?(f.bi??f.copiedIndex??1):f.i??1,viewport=$('stageScroll'),
    position=base+(Math.max(1,focus)-1)*step,offset=$('stage').getBoundingClientRect().left-viewport.getBoundingClientRect().left;
  if(offset+position<14)viewport.scrollLeft+=offset+position-24;
  else if(offset+position+52>viewport.clientWidth-12)viewport.scrollLeft+=offset+position+76-viewport.clientWidth;
}
function pause(){clearTimeout(timer);timer=null;playing=false;}
function go(next){pause();cursor=Math.max(0,Math.min(frames.length-1,next));render();}
function schedule(){clearTimeout(timer);timer=setTimeout(()=>{if(!playing)return;cursor++;if(cursor>=frames.length-1)pause();render();if(playing)schedule();},Number($('speed').value));}
function togglePlay(){if(playing){pause();render();return;}if(cursor===frames.length-1)cursor=0;playing=true;render();schedule();}
function readInput(){return Object.fromEntries(config.fields.map(([key,node])=>[key,key==='pos'?Number($(node).value):$(node).value]));}
function apply(input){
  const built=window.Chapter4Models.build(id,input);pause();frames=built;cursor=0;resetGraph();render();
  config.fields.forEach(([key,node])=>$(node).value=input[key]);$('validation').textContent='';$('validation').className='validation';
}
$('settings').addEventListener('submit',event=>{event.preventDefault();try{apply(readInput());}catch(error){pause();render();$('validation').textContent=error.message;$('validation').className='validation visible';}});
document.querySelectorAll('[data-example]').forEach(button=>button.addEventListener('click',()=>apply(config.examples[Number(button.dataset.example)].input)));
$('prev').addEventListener('click',()=>go(cursor-1));$('next').addEventListener('click',()=>go(cursor+1));$('reset').addEventListener('click',()=>go(0));$('play').addEventListener('click',togglePlay);
$('timeline').addEventListener('input',()=>go(Number($('timeline').value)));$('speed').addEventListener('change',()=>{if(playing)schedule();});
document.addEventListener('keydown',event=>{if(event.target.closest('input,select,textarea,button')||event.ctrlKey||event.altKey||event.metaKey)return;if(event.code==='Space'){event.preventDefault();togglePlay();}else if(event.code==='ArrowRight'){event.preventDefault();go(cursor+1);}else if(event.code==='ArrowLeft'){event.preventDefault();go(cursor-1);}else if(event.code==='KeyR')go(0);});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&playing){pause();render();}});
apply(config.defaults);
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
