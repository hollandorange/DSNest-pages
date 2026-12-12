'use strict';
const $=id=>document.getElementById(id),NS='http://www.w3.org/2000/svg',id=document.body.dataset.algorithm,config=window.HuffmanContent[id],create=id==='5.10';
let frames=[],cursor=0,playing=false,timer=null,geometries=[],reserved={width:240,height:160},groups={},edges,pointers;
const svg=(tag,attrs={},parent=$('stage'))=>{const e=document.createElementNS(NS,tag);for(const [k,v]of Object.entries(attrs))e.setAttribute(k,v);parent.append(e);return e;};
const text=(value,attrs,parent)=>{const e=svg('text',attrs,parent);e.textContent=value;return e;};
config.source.forEach((line,i)=>{const row=document.createElement('div');row.className='code-row';row.dataset.line=i+1;const code=document.createElement('code');code.className='syntax-code';let offset=0;for(const m of line.matchAll(/'(?:[^'\\]|\\.)*'|\b(?:void|int|char|HuffmanTree|HuffmanCode|HTNode|if|else|for|while|return|new|delete)\b|\b[A-Za-z_]\w*(?=\s*\()/g)){code.append(document.createTextNode(line.slice(offset,m.index)));const span=document.createElement('span');span.className='syntax-'+(m[0].startsWith("'")?'string':/^(void|int|char|HuffmanTree|HuffmanCode|HTNode)$/.test(m[0])?'type':/^(if|else|for|while|return|new|delete)$/.test(m[0])?'keyword':'function');span.textContent=m[0];code.append(span);offset=m.index+m[0].length;}code.append(document.createTextNode(line.slice(offset)));row.append(code);$('code').append(row);});
function geometry(f){
 const forest=window.HuffmanModels.forest(f.ht),points={};let offset=20,height=160;
 for(const root of forest.roots){const g=window.Chapter5Models.layoutTree({root,nodes:forest.nodes}),width=Math.max(56,g.maxX-g.minX+44);for(const [key,p]of Object.entries(g.points))points[key]={x:offset+p.x-g.minX+22,y:p.y+54};offset+=width+24;height=Math.max(height,g.maxY+98);}
 return {forest,points,width:Math.max(240,offset-4),height};
}
function cell(tag,value,parent,attrs={}){const e=document.createElement(tag);e.textContent=value;for(const [k,v]of Object.entries(attrs))e.setAttribute(k,v);parent.append(e);return e;}
function resetGraph(){
 geometries=frames.map(geometry);reserved={width:Math.max(...geometries.map(g=>g.width)),height:Math.max(...geometries.map(g=>g.height))};groups={};$('stage').replaceChildren();$('stage').setAttribute('viewBox',`0 0 ${reserved.width} ${reserved.height}`);$('stage').style.width=reserved.width+'px';$('stage').style.height=reserved.height+'px';svg('title',{id:'diagramTitle'}).textContent=config.title+'：HT数组与哈夫曼树';svg('desc',{id:'diagramDesc'});
 const defs=svg('defs');for(const [name,color]of [['huffArrow','#92a3af'],['huffTrace','#2766cc']]){const marker=svg('marker',{id:name,viewBox:'0 0 10 10',refX:9,refY:5,markerWidth:5,markerHeight:5,orient:'auto'},defs);svg('path',{d:'M0 1 L9 5 L0 9 Z',fill:color},marker);}
 edges=svg('g');const layer=svg('g');for(let i=1;i<=Math.max(0,2*frames[0].n-1);i++){const group=svg('g',{class:'tree-node','data-index':i},layer);svg('circle',{r:19},group);const value=text('',{x:0,y:0},group);text('HT['+i+']',{x:0,y:32,class:'tree-node-name'},group);groups[i]={group,value};}pointers=svg('g');
 const m=Math.max(0,2*frames[0].n-1),table=$('htTable');table.replaceChildren();const header=document.createElement('tr');cell('th','HT',header);for(let i=0;i<=m;i++)cell('th',i,header,{'data-index':i,class:i===0?'unused':''});table.append(header);
 for(const field of ['weight','parent','lchild','rchild']){const row=document.createElement('tr');cell('th',field,row);for(let i=0;i<=m;i++)cell('td','—',row,{'data-index':i,'data-field':field,class:i===0?'unused':''});table.append(row);}
 if(!create){
  $('bufferCells').replaceChildren();for(let i=0;i<frames[0].n;i++){const c=document.createElement('div');c.className='huffman-buffer-cell';c.dataset.index=i;cell('small',i,c);cell('span','—',c);cell('em','',c);$('bufferCells').append(c);}
  $('hcTable').replaceChildren();const h=document.createElement('tr');for(const name of ['i','权值','HC[i]','空间'])cell('th',name,h);$('hcTable').append(h);
  for(let i=1;i<=frames[0].n;i++){const row=document.createElement('tr');row.dataset.index=i;cell('td',i,row);cell('td',frames[0].weights[i-1],row);cell('td','—',row,{'data-code':i});cell('td','—',row,{'data-size':i});$('hcTable').append(row);}
 }
 $('stageScroll').scrollLeft=0;$('htScroll').scrollLeft=0;
}
function pointer(index,label,points){const p=points['HT['+index+']'];if(!p)return;const g=svg('g',{class:'tree-pointer',transform:`translate(${p.x} ${p.y})`},pointers);text(label,{x:0,y:-42},g);svg('path',{d:'M0 -35 V-25'},g);svg('path',{d:'M0 -20 L-4 -27 L4 -27 Z',class:'tip'},g);}
function edge(a,b,attrs){const dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy);return svg('path',{d:`M${a.x+dx/d*20} ${a.y+dy/d*20} L${b.x-dx/d*24} ${b.y-dy/d*24}`,...attrs},edges);}
function render(){
 const f=frames[cursor],g=geometries[cursor],shift=Math.max(0,(Math.min(reserved.width,$('stageScroll').clientWidth)-g.width)/2),points=Object.fromEntries(Object.entries(g.points).map(([k,p])=>[k,{x:p.x+shift,y:p.y}]));
 $('htStatus').textContent=f.allocated?'0号单元不用；?表示尚未写入':'HT尚未申请';
 $('htTable').querySelectorAll('[data-index]').forEach(c=>{const i=Number(c.dataset.index);if(c.tagName==='TD')c.textContent=!i?'—':!f.allocated?'—':f.ht[i]?.[c.dataset.field]??'?';c.classList.toggle('is-selected',create?f.selected.includes(i):!f.freed&&i>0&&(i===f.c||i===f.f));c.classList.toggle('is-changed',f.changed.includes(i));c.classList.toggle('is-current',i===f.i&&i>0&&(create||!f.freed&&f.i<=f.n));});
 for(const [key,{group,value}]of Object.entries(groups)){const i=Number(key),p=points['HT['+i+']'];group.style.display=p?'':'none';if(p){group.setAttribute('transform',`translate(${p.x} ${p.y})`);value.textContent=f.ht[i].weight??'?';value.style.fontSize=String(value.textContent).length>2?'16px':'20px';group.setAttribute('class','tree-node'+(f.focus.includes(i)?' current':'')+(f.status==='DONE'?' visited':''));}}
 edges.replaceChildren();for(const n of g.forest.nodes)for(const [child,bit]of [[n.left,'0'],[n.right,'1']])if(child){const a=points[n.id],b=points[child];edge(a,b,{class:'tree-edge','marker-end':!create&&f.activeEdge?.parent===n.index&&f.activeEdge.child===Number(child.slice(3,-1))?'none':'url(#huffArrow)','data-parent':n.index,'data-child':Number(child.slice(3,-1))});if(!create)text(bit,{x:(a.x+b.x)/2+(bit==='0'?-10:10),y:(a.y+b.y)/2-4,class:'huffman-bit'},edges);}
 if(!create&&f.activeEdge){const a=points['HT['+f.activeEdge.child+']'],b=points['HT['+f.activeEdge.parent+']'];if(a&&b)edge(a,b,{class:'huffman-trace','marker-end':'url(#huffTrace)'});}
 pointers.replaceChildren();if(create){if(f.event==='select'||f.event.startsWith('parent-')){pointer(f.s1,'s1',points);pointer(f.s2,'s2',points);}else if(f.focus.length===1)pointer(f.focus[0],'i',points);}else if(!f.freed){if(f.c&&f.c===f.f)pointer(f.c,'c / f',points);else{if(f.c)pointer(f.c,'c',points);if(f.f)pointer(f.f,'f',points);}}
 if(!g.forest.nodes.length)text(f.n<=1?'n ≤ 1，未创建哈夫曼树':'尚未读入叶子权值',{x:24,y:80,class:'tree-null'},pointers);
 if(!create){
  $('bufferStatus').textContent=f.freed?'已释放':f.bufferReady?'有效编码位于[start, n-2]':'尚未申请';
  $('bufferCells').querySelectorAll('.huffman-buffer-cell').forEach(c=>{const i=Number(c.dataset.index),v=f.cd[i];c.querySelector('span').textContent=!f.bufferReady?'—':v===null?'?':v===String.fromCharCode(0)?'\\0':v;c.querySelector('em').textContent=!f.freed&&i===f.start?'↑ start':'';c.classList.toggle('is-old',f.freed||(f.start!==null&&i<f.start));c.classList.toggle('is-written',!f.freed&&i===f.lastWrite);});
  $('hcTable').querySelectorAll('tr[data-index]').forEach(row=>{const i=Number(row.dataset.index);row.querySelector('[data-code]').textContent=!f.hcReady?'—':f.hc[i]??'?';row.querySelector('[data-size]').textContent=f.sizes[i]??'—';row.classList.toggle('is-current',i===f.i);row.classList.toggle('is-saved',f.hc[i]!==null);});
 }
 $('explainTitle').textContent=f.title;$('explainText').textContent=f.text;$('stateSummary').textContent=create?'n='+f.n+'；m='+(f.m??'—')+'；i='+(f.i??'—')+'；s1='+(f.s1??'—')+'；s2='+(f.s2??'—'):'i='+(f.i??'—')+'；start='+(f.start??'—')+'；c='+(f.c??'—')+'；f='+(f.f??'—');$('condition').textContent=create?(f.status==='DONE'&&f.wpl!==null?'函数void；WPL由结果树计算。':'仅选无双亲根，同权按下标升序。'):f.freed?'实际C++数组应使用delete[] cd。':'左0右1；复制编码时包含结束符。';$('stepTag').textContent=cursor?'STEP '+String(cursor).padStart(2,'0'):'READY';$('explain').className='panel explain'+(f.status==='DONE'?' success':'');
 document.querySelectorAll('.code-row').forEach(row=>{const active=Number(row.dataset.line)===f.line;row.classList.toggle('active',active);if(active)row.setAttribute('aria-current','step');else row.removeAttribute('aria-current');});revealAnimationCodeRow(document.querySelector('.code-row.active'));
 document.querySelectorAll('.phase').forEach(e=>e.classList.toggle('active',Number(e.dataset.phase)===f.phase));$('timeline').max=frames.length-1;$('timeline').value=cursor;$('timeline').setAttribute('aria-valuetext',f.title);$('stepCount').textContent=cursor+' / '+(frames.length-1);$('prev').disabled=!cursor;$('next').disabled=cursor===frames.length-1;$('play').textContent=playing?'Ⅱ 暂停':cursor===frames.length-1?'↺ 重新播放':'▶ 自动播放';$('play').setAttribute('aria-pressed',String(playing));$('stage').dataset.state=JSON.stringify(f);publishPlayback();$('diagramDesc').textContent=f.title+'。'+f.text;
 const tableFocus=create?f.i:(f.f||f.c||f.i);if(tableFocus&&cursor&&(create||!f.freed)){const c=$('htTable').querySelector('th[data-index="'+tableFocus+'"]');if(c){const r=c.getBoundingClientRect(),v=$('htScroll').getBoundingClientRect();if(r.left<v.left+78)$('htScroll').scrollLeft+=r.left-v.left-88;else if(r.right>v.right-12)$('htScroll').scrollLeft+=r.right-v.right+20;}}
}
function publishPlayback(){
 if(!['5.11'].includes(id)||window.parent===window)return;
 window.parent.postMessage({type:'dsnest:playback-state',cursor,total:frames.length-1,playing,speed:$('speed').value,title:frames[cursor]?.title??''},'*');
}

function pause(){clearTimeout(timer);timer=null;playing=false;}
function go(n){pause();cursor=Math.max(0,Math.min(frames.length-1,n));render();}
function schedule(){clearTimeout(timer);timer=setTimeout(()=>{if(!playing)return;cursor++;if(cursor>=frames.length-1)pause();render();if(playing)schedule();},Number($('speed').value));}
function togglePlay(){if(playing){pause();render();return;}if(cursor===frames.length-1)cursor=0;playing=true;render();schedule();}
function apply(input){const built=window.HuffmanModels.build(id,input);pause();frames=built;cursor=0;resetGraph();render();$('weightsInput').value=input.weights;$('validation').textContent='';$('validation').className='validation';}
$('settings').addEventListener('submit',e=>{e.preventDefault();try{apply({weights:$('weightsInput').value});}catch(error){pause();render();$('validation').textContent=error.message;$('validation').className='validation visible';}});
document.querySelectorAll('[data-example]').forEach(button=>button.addEventListener('click',()=>apply(config.examples[Number(button.dataset.example)].input)));
$('prev').addEventListener('click',()=>go(cursor-1));$('next').addEventListener('click',()=>go(cursor+1));$('reset').addEventListener('click',()=>go(0));$('play').addEventListener('click',togglePlay);$('timeline').addEventListener('input',()=>go(Number($('timeline').value)));$('speed').addEventListener('change',()=>{if(playing)schedule();});
document.addEventListener('keydown',e=>{if(e.target.closest('input,select,textarea,button')||e.ctrlKey||e.altKey||e.metaKey)return;if(e.code==='Space'){e.preventDefault();togglePlay();}else if(e.code==='ArrowRight'){e.preventDefault();go(cursor+1);}else if(e.code==='ArrowLeft'){e.preventDefault();go(cursor-1);}else if(e.code==='KeyR')go(0);});document.addEventListener('visibilitychange',()=>{if(document.hidden&&playing){pause();render();}});apply(config.defaults);

window.addEventListener('message',event=>{
  if(event.source===window.parent&&event.data?.type==='dsnest:playback-action'&&['5.11'].includes(id)&&document.body.classList.contains('external-playback')){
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
  if(['5.11'].includes(id)&&typeof state.floatingPlayback==='boolean'){document.body.classList.toggle('external-playback',state.floatingPlayback);publishPlayback();}
  for(const [name,entry] of Object.entries(state.codeStyle??{}))if(/^--(?:code-(?:bg|header|ink|rule|muted|size)|mono|exercise-(?:row-height|row-gap|row-padding|code-line-height|heading-height))$/.test(name)&&typeof entry==='string')document.documentElement.style.setProperty(name,entry);
  $('startPractice').textContent=(state.started?'继续练习':'开始练习')+' →';$('startPractice').disabled=Boolean(state.disabled);
  const completed=Math.max(0,Math.min(4,Number(state.completed)||0));$('practiceProgress').textContent='已完成 '+completed+'/4'+(completed===4?'，全部完成':'');$('practiceProgress').classList.toggle('complete',completed===4);
});
$('startPractice').addEventListener('click',()=>window.parent.postMessage({type:'dsnest:start-practice'},'*'));
window.parent.postMessage({type:'dsnest:animation-ready'},'*');
let previousHeight=0;const reportHeight=()=>{const height=Math.ceil($('app').getBoundingClientRect().height);if(height!==previousHeight){previousHeight=height;window.parent.postMessage({type:'dsnest:animation-height',height},'*');}};
new ResizeObserver(reportHeight).observe($('app'));reportHeight();
