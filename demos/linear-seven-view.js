'use strict';
const $=id=>document.getElementById(id),algorithm=document.body.dataset.algorithm,content=window.LinearSevenContent[algorithm],NS='http://www.w3.org/2000/svg';
let input=JSON.parse(JSON.stringify(content.defaults)),frames=[],cursor=0,playing=false,timer=null,groups,edgeLayer,nodeLayer,markerLayer,extraLayer,nodeEls,edgeEls,markerEls;
const linked=!['2.15','2.16'].includes(algorithm),poly=['2.18','2.19'].includes(algorithm),du=['2.13','2.14'].includes(algorithm),creating=algorithm==='2.18';
const curvedLinks=du||algorithm==='2.17';
const NW=poly?124:90,STEP=linked?(poly?150:110):100,ROW=165,X=linked?40:80;
const fmt=v=>v===undefined?'?':v===null?'NULL':typeof v==='number'?String(Math.round(v*1000)/1000):String(v);
const term=v=>Array.isArray(v)?fmt(v[0])+':'+v[1]:fmt(v);
const resultText=v=>v.length?v.map(term).join(' → '):'空表';
function svg(tag,attrs={},parent=$('stage')){const e=document.createElementNS(NS,tag);Object.entries(attrs).forEach(([k,v])=>e.setAttribute(k,v));parent.appendChild(e);return e;}
function label(text,attrs,parent){const e=svg('text',attrs,parent);e.textContent=text;return e;}
function show(e,on){e.setAttribute('opacity',on?1:0);e.setAttribute('aria-hidden',String(!on));}
content.source.forEach((text,n)=>{const e=document.createElement('div');e.className='code-row';e.dataset.line=n+1;const escaped=text.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');e.innerHTML='<code class="syntax-code">'+escaped.replace(/\b(Status|List|SqList|LinkList|LNode|DuLNode|DuLinkList|PNode|Polynomial|ElemType|void|int|float|if|else|while|for|new|delete|return|NULL|ERROR|OK|\d+)\b|\b[A-Za-z_]\w*(?=\s*\()/g,t=>'<span class="syntax-'+(/^(Status|List|SqList|LinkList|LNode|DuLNode|DuLinkList|PNode|Polynomial|ElemType|void|int|float)$/.test(t)?'type':/^(if|else|while|for|new|delete|return)$/.test(t)?'keyword':/^(NULL|ERROR|OK)$/.test(t)?'constant':/^\d+$/.test(t)?'number':'function')+'">'+t+'</span>')+'</code>';$('code').appendChild(e);});
document.querySelectorAll('.phase').forEach((e,n)=>e.textContent='0'+(n+1)+' '+content.phases[n]);
function resetGraph(){
 $('stage').replaceChildren();svg('title',{id:'diagramTitle'}).textContent=content.title+'动画';svg('desc',{id:'diagramDesc'});const defs=svg('defs');
 for(const[name,color]of[['next','#627888'],['prior','#9c74bd'],['pointer','#2766cc'],['copy','#16856d'],['dangling','#bd4455']]){const m=svg('marker',{id:'arrow-'+name,viewBox:'0 0 10 10',refX:9,refY:5,markerWidth:7,markerHeight:7,orient:'auto'},defs);svg('path',{d:'M1 1L9 5L1 9Z',fill:color},m);}
 groups=svg('g');edgeLayer=svg('g');nodeLayer=svg('g');markerLayer=svg('g');extraLayer=svg('g');nodeEls=new Map();edgeEls=new Map();markerEls=new Map();
 const rows=linked?(du||creating?2:4):(algorithm==='2.15'?2:3),cols=linked?(du||creating?input.a.length+2:input.a.length+input.b.length+2):input.a.length+input.b.length+1;
 const width=Math.max(760,X*2+cols*STEP),height=Math.max(340,rows*ROW+45);$('stage').setAttribute('viewBox','0 0 '+width+' '+height);$('stage').style.width=width+'px';$('stage').style.height=height+'px';
}
function graphRows(f){
 const live=ids=>ids.filter(k=>f.nodes[k]&&!f.nodes[k].freed),all=Object.keys(f.nodes);
 if(du){const pending=all.filter(k=>k!=='AH'&&!f.order.includes(k));return[{title:'L · 双向循环链表',ids:live(['AH',...f.order])},{title:'新结点／释放记录（释放项显示原值）',ids:pending}];}
 if(creating)return[{title:'P · 按指数升序的多项式',ids:live(['AH',...f.order])},{title:'新申请、尚未接入的s',ids:all.filter(k=>k!=='AH'&&!f.order.includes(k))}];
 const output=new Set(f.output);return[
  {title:f.aliasC?'A待接入结点 · 头结点已复用到结果':'A · 原链表',ids:live([...(f.aliasC?[]:['AH']),...(f.initialA||[]).filter(k=>!output.has(k))])},
  {title:'B待接入结点',ids:live(['BH',...(f.initialB||[]).filter(k=>!output.has(k))])},
  {title:poly?'Pa · 和多项式（复用A头）':'LC · 归并结果（复用LA头）',ids:f.aliasC?live(['AH',...f.output]):[]},
  {title:'释放记录 · 仅展示释放前的数据',ids:f.freed}];
}
function deletionBypassPath(start,end,field){
 const direction=field==='prior'?-1:1,vertical=field==='prior'?1:-1;
 const x1=field==='prior'?start.x:start.x+NW,x2=field==='prior'?end.x+NW:end.x;
 const y1=start.y+(field==='prior'?40:20),y2=end.y+(field==='prior'?40:20);
 // Turn within the gap beside each endpoint, never inside the visible p.
 // Separate rails also keep the bypass distinct from the circular head links.
 const rail=start.y+(field==='prior'?108:-39),travel=Math.sign(x2-x1)||direction;
 const exit=x1+direction*10,entry=x2-direction*10;
 return 'M'+x1+' '+y1+' Q'+exit+' '+y1+','+exit+' '+(y1+vertical*10)
  +' L'+exit+' '+(rail-vertical*10)+' Q'+exit+' '+rail+','+(exit+travel*10)+' '+rail
  +' L'+(entry-travel*10)+' '+rail+' Q'+entry+' '+rail+','+entry+' '+(rail-vertical*10)
  +' L'+entry+' '+(y2+vertical*10)+' Q'+entry+' '+y2+','+x2+' '+y2;
}
function render(){
 const f=frames[cursor],positions={},visibleNodes=new Set(),visibleEdges=new Set(),visibleMarkers=new Set();groups.replaceChildren();extraLayer.replaceChildren();
 if(linked){
  graphRows(f).forEach((row,r)=>{
   const y=25+r*ROW;label(row.title,{x:20,y:algorithm==='2.14'&&r===0?y:y+15,fill:'#526675','font-size':15,'font-weight':650},groups);
   if(!row.ids.length)label('空／尚无结点',{x:X,y:y+87,fill:'#8193a2','font-size':16},groups);
   row.ids.forEach((key,n)=>{
    const item=f.nodes[key],x=X+n*STEP,ny=y+48;positions[key]={x,y:ny,cx:x+NW/2,cy:ny+28};visibleNodes.add(key);
    let e=nodeEls.get(key);if(!e){e=svg('g',{class:'graph-node','data-node':key},nodeLayer);nodeEls.set(key,e);}
    show(e,true);e.setAttribute('transform','translate('+x+' '+ny+')');e.replaceChildren();
    svg('rect',{width:NW,height:56,rx:5,fill:item.freed?'#f5edf0':item.head?'#fff6d6':f.output.includes(key)?'#ddf3e9':'#ffd04c',stroke:item.freed?'#b96975':key===f.focus?'#2766cc':'#263c4a','stroke-width':key===f.focus?2.8:1.7,'stroke-dasharray':item.freed?'5 3':''},e);
    const divider=du?16:poly?NW-24:NW-26;svg('path',{d:'M'+divider+' 0V56'+(du?' M'+(NW-16)+' 0V56':poly&&!item.head?' M'+((NW-24)/2)+' 0V56':''),stroke:'#657d88','stroke-width':1},e);
    if(du)label('prior',{x:8,y:12,'text-anchor':'middle','font-size':6,fill:'#5a6370'},e);
    label('next',{x:NW-(du?8:12),y:12,'text-anchor':'middle','font-size':du?6:8,fill:'#5a6370'},e);
    label(item.next===undefined?'?':item.next===null?'∅':'•',{x:NW-(du?8:12),y:37,'text-anchor':'middle','font-size':18,fill:'#162d41'},e);
    if(du)label(item.prior===undefined?'?':item.prior===null?'∅':'•',{x:8,y:37,'text-anchor':'middle','font-size':18,fill:'#162d41'},e);
    const dataX=du?NW/2:(NW-24)/2;
    if(poly&&!item.head){const part=(NW-24)/2;label('coef',{x:part/2,y:12,'text-anchor':'middle','font-size':9,fill:'#5a6370'},e);label('expn',{x:part*1.5,y:12,'text-anchor':'middle','font-size':9,fill:'#5a6370'},e);label(fmt(item.value),{x:part/2,y:36,'text-anchor':'middle','font-size':fmt(item.value).length>5?11:16,'font-weight':650,fill:'#162d41'},e);label(fmt(item.exp),{x:part*1.5,y:36,'text-anchor':'middle','font-size':16,'font-weight':650,fill:'#162d41'},e);}
    else label(item.head?'头结点':fmt(item.value),{x:dataX,y:35,'text-anchor':'middle','font-size':item.head?13:20,'font-weight':650,fill:'#162d41'},e);
    const identity=key+(item.freed?' · 已释放':du&&!item.head&&f.order.includes(key)?' · 第 '+(f.order.indexOf(key)+1)+' 个':'');
    label(identity,{x:NW/2,y:-9,'text-anchor':'middle','font-size':12,fill:item.freed?'#a34657':'#6d8290'},e);
    if(item.freed)svg('path',{d:'M5 7L'+(NW-5)+' 49',stroke:'#b96975','stroke-width':2},e);
    e.dataset.value=JSON.stringify([item.value??null,item.exp??null]);e.dataset.next=item.next??(item.next===null?'NULL':'unassigned');e.dataset.prior=item.prior??(item.prior===null?'NULL':'unassigned');e.dataset.freed=item.freed;
   });
  });
  for(const[key,item]of Object.entries(f.nodes)){
   if(!positions[key]||item.freed)continue;
   for(const field of du?['next','prior']:['next']){
    const dest=item[field],start=positions[key],end=positions[dest];if(!end)continue;const edgeKey=key+':'+field;visibleEdges.add(edgeKey);let e=edgeEls.get(edgeKey);if(!e){e=svg('path',{class:'graph-edge','data-edge':edgeKey},edgeLayer);edgeEls.set(edgeKey,e);}show(e,true);
    let x1=field==='prior'?start.x:start.x+NW,x2=field==='prior'?end.x+NW:end.x,y1=start.y+(field==='prior'?40:20),y2=end.y+(field==='prior'?40:20),d;
    const p=algorithm==='2.14'?f.vars.p:null,removed=p&&positions[p]&&!f.nodes[p].freed?f.nodes[p]:null;
    const bypass=removed&&key!==p&&dest!==p&&(field==='next'?key===removed.prior&&dest===removed.next:key===removed.next&&dest===removed.prior);
    if(bypass){
     d=deletionBypassPath(start,end,field);
    }
    else if(key===dest||start.y===end.y&&(field==='next'?x2<x1:x2>x1)){
     if(curvedLinks){
      // Round both ends of a circular return, leaving and entering on the correct pointer-field side.
      const reach=field==='prior'?-40:40,rail=y1+(field==='prior'?75:-44);
      d='M'+x1+' '+y1+' C'+(x1+reach)+' '+y1+','+(x1+reach)+' '+rail+','+x1+' '+rail+' L'+x2+' '+rail+' C'+(x2-reach)+' '+rail+','+(x2-reach)+' '+y2+','+x2+' '+y2;
     }else{const bend=field==='prior'?100:-58;d='M'+x1+' '+y1+' C'+(x1+50)+' '+(y1+bend)+','+(x2-50)+' '+(y2+bend)+','+x2+' '+y2;}
    }
    else {
     // Let cross-row links bow out, then return horizontally into the target node.
     const bend=(algorithm==='2.19'||curvedLinks)&&start.y!==end.y?Math.min(140,Math.max(80,Math.abs(y2-y1)*.4)):25;
     d='M'+x1+' '+y1+' C'+(x1+(field==='prior'?-bend:bend))+' '+y1+','+(x2+(field==='prior'?bend:-bend))+' '+y2+','+x2+' '+y2;
    }
    const dangling=f.nodes[dest].freed,color=dangling?'#bd4455':field==='prior'?'#9c74bd':'#627888';e.setAttribute('d',d);e.setAttribute('stroke',color);e.setAttribute('stroke-width','2');e.setAttribute('stroke-dasharray',dangling?'5 4':'');e.setAttribute('marker-end','url(#arrow-'+(dangling?'dangling':field)+')');e.dataset.target=dest;e.dataset.dangling=dangling;if(bypass)e.dataset.bypass=field;else delete e.dataset.bypass;
   }
  }
  const occupied={};
  for(const[name,key]of Object.entries(f.vars))if(typeof key==='string'&&positions[key]){
   const p=positions[key],n=occupied[key]||0;occupied[key]=n+1;let e=markerEls.get(name);if(!e){e=svg('g',{'data-pointer':name},markerLayer);markerEls.set(name,e);}visibleMarkers.add(name);show(e,true);e.replaceChildren();e.setAttribute('transform','translate('+p.cx+' '+(p.y+80)+')');
   label(name+(f.nodes[key].freed?'（悬空）':''),{x:0,y:18+n*17,'text-anchor':'middle','font-size':14,'font-weight':650,fill:f.nodes[key].freed?'#b34557':'#2766cc'},e);
   if(!n)svg('path',{d:'M0 -3V-18',stroke:'#2766cc','stroke-width':2,'marker-end':'url(#arrow-pointer)'},e);e.dataset.target=key;
  }
 }else{
  const rows=[{name:'A',values:f.a},{name:'B',values:f.b},...(algorithm==='2.16'?[{name:'C',values:f.c}]:[])];
  rows.forEach((row,r)=>{const y=25+r*ROW,rowX=X,ny=y+48;
   label(row.name==='C'?'LC · 新数组（已写入 '+(f.vars.pc??0)+' / '+(f.lengthC??0)+'）':'L'+row.name+' · '+row.values.length+' 个元素',{x:20,y:y+(algorithm==='2.16'?29:15),fill:'#526675','font-size':16,'font-weight':650},groups);
   if(!row.values.length)label(row.name==='C'&&!f.allocatedC?'尚未分配数组':'空表',{x:rowX,y:y+80,fill:'#8193a2','font-size':18},groups);
   row.values.forEach((value,n)=>{const x=rowX+n*STEP,focus=algorithm!=='2.16'&&f.focus?.row===row.name&&f.focus.index===n;
    const copySource=f.copy?.from===row.name&&f.copy.index===n,copyTarget=Boolean(f.copy)&&row.name==='C'&&f.copy.to===n;
    const active=algorithm==='2.16'&&Boolean(f.copy)&&(copySource||copyTarget);
    positions[row.name+':'+n]={x,y:ny,cx:x+42,cy:ny+25};svg('rect',{x,y:ny,width:84,height:50,rx:4,fill:active?'#fee2e2':value===null?'#edf1f5':row.name==='C'?'#ddf3e9':'#ffd04c',stroke:active?'#dc2626':focus?'#2766cc':'#627888','stroke-width':active?3:focus?2.8:1.5,'data-array':row.name,'data-index':n,'data-active':String(Boolean(active)),'data-copy-role':copySource?'source':copyTarget?'target':'none','data-value':value===null?'unassigned':value},groups);label(value===null?'?':value,{x:x+42,y:ny+33,'text-anchor':'middle','font-size':20,'font-weight':650,fill:'#162d41'},groups);label('['+n+']',{x:x+42,y:ny+70,'text-anchor':'middle','font-size':13,fill:'#6d8290'},groups);});
   for(const[name,index]of Object.entries(algorithm==='2.16'?row.name==='A'?{pa:f.vars.pa}:row.name==='B'?{pb:f.vars.pb}:{pc:f.vars.pc}:row.name==='B'?{i:f.vars.i===undefined?undefined:f.vars.i-1}:{}))if(index!==undefined){const x=rowX+index*STEP+42;label(name+' = '+(name==='i'?index+1:index),{x,y:ny+120,'text-anchor':'middle','font-size':15,fill:'#2766cc','font-weight':650},groups);svg('path',{d:'M'+x+' '+(ny+100)+'V'+(ny+84),stroke:'#2766cc','stroke-width':2,'marker-end':'url(#arrow-pointer)'},groups);}
  });
 }
 for(const[key,e]of nodeEls)if(!visibleNodes.has(key))show(e,false);for(const[key,e]of edgeEls)if(!visibleEdges.has(key))show(e,false);for(const[key,e]of markerEls)if(!visibleMarkers.has(key))show(e,false);
 window.Chapter2Header.apply(algorithm);$('explainTitle').textContent=f.title;$('explainText').textContent=f.text;
 const variables=Object.entries(f.vars).map(([name,value])=>name+' = '+fmt(value)+(typeof value==='string'&&f.nodes[value]?.freed?'（已释放）':'')).join('；');$('stateSummary').textContent=variables;
 $('condition').textContent=f.result?'结果：'+resultText(f.result):poly&&creating?'读入顺序：'+input.a.map(term).join('，'):'原输入：'+input.a.map(term).join('，')+(input.b?' ／ '+input.b.map(term).join('，'):'');
 $('explain').className='panel explain'+(['DONE','OK'].includes(f.status)?' success':f.status==='ERROR'?' error':'');$('stepTag').textContent=cursor?'STEP '+String(cursor).padStart(2,'0'):'READY';
 document.querySelectorAll('.code-row').forEach(e=>{const active=Number(e.dataset.line)===f.line;e.classList.toggle('active',active);if(active)e.setAttribute('aria-current','step');else e.removeAttribute('aria-current');});revealAnimationCodeRow(document.querySelector('.code-row.active'));
 document.querySelectorAll('.phase').forEach(e=>{e.classList.toggle('active',Number(e.dataset.phase)===f.phase);e.classList.toggle('done',Number(e.dataset.phase)<f.phase);});
 $('timeline').max=frames.length-1;$('timeline').value=cursor;$('timeline').setAttribute('aria-valuetext',f.title);$('stepCount').textContent=cursor+' / '+(frames.length-1);$('prev').disabled=!cursor;$('next').disabled=cursor===frames.length-1;$('play').textContent=playing?'Ⅱ 暂停':cursor===frames.length-1?'↺ 重新播放':'▶ 自动播放';$('play').setAttribute('aria-pressed',String(playing));
 Object.assign($('stage').dataset,{state:JSON.stringify(f),result:JSON.stringify(f.result??null),status:f.status});$('diagramDesc').textContent=f.title+'。'+f.text+variables;
 const key=typeof f.focus==='string'?f.focus:f.focus?f.focus.row+':'+f.focus.index:algorithm==='2.16'?(f.allocatedC&&f.c.length?'C:0':f.a.length?'A:0':f.b.length?'B:0':null):null,p=positions[key];if(p){const stage=$('stage').getBoundingClientRect(),view=$('stageScroll').getBoundingClientRect(),left=stage.left+p.x,right=left+(linked?NW:84);if(right>view.right-20)$('stageScroll').scrollLeft+=right-view.right+40;else if(left<view.left+20)$('stageScroll').scrollLeft-=view.left-left+40;}
}
function pause(){clearTimeout(timer);timer=null;playing=false;}
function go(n){pause();cursor=Math.max(0,Math.min(frames.length-1,n));render();}
function schedule(){clearTimeout(timer);timer=setTimeout(()=>{if(!playing)return;if(cursor<frames.length-1)cursor++;if(cursor===frames.length-1)pause();render();if(playing)schedule();},Number($('speed').value));}
function play(){if(playing){pause();render();return;}if(cursor===frames.length-1)cursor=0;playing=true;render();schedule();}
function apply(next){const built=window.LinearSevenModels.build(algorithm,next);pause();input=JSON.parse(JSON.stringify(next));frames=built;cursor=0;resetGraph();render();$('validation').className='validation';}
function int(text){if(!/^[-+]?\d+$/.test(text.trim())||Math.abs(Number(text))>999)throw Error('请输入−999到999之间的整数。');return Number(text);}
function parse(text,terms){const list=text.trim()?text.trim().split(/[,，;；\s]+/):[];if(list.length>6)throw Error('每个输入最多六项。');return list.map(t=>{if(!terms)return int(t);const pair=t.split(':');if(pair.length!==2||!/^[-+]?\d+(?:\.\d{1,3})?$/.test(pair[0])||Math.abs(Number(pair[0]))>999.999||Number(pair[0])===0||!/^\d+$/.test(pair[1])||Number(pair[1])>99)throw Error('用系数:指数输入；系数非零、最多三位小数，指数0至99。');return[Number(pair[0]),Number(pair[1])];});}
$('settings').addEventListener('submit',e=>{e.preventDefault();try{const next={a:parse($('a').value,poly)};if($('b'))next.b=parse($('b').value,poly);if($('position'))next.i=int($('position').value);if($('element'))next.e=int($('element').value);apply(next);}catch(error){pause();render();$('validation').textContent=error.message;$('validation').className='validation visible';}});
document.querySelectorAll('[data-example]').forEach(e=>e.addEventListener('click',()=>{const kind=e.dataset.example,next=JSON.parse(JSON.stringify(content.defaults));if(du){if(kind==='first')next.i=1;if(kind==='last')next.i=next.a.length;if(kind==='invalid')next.i=next.a.length+1;if(kind==='empty'){next.a=[];next.i=1;}}
 else if(creating){if(kind==='reverse')next.a=[[3,3],[2,2],[1,1]];if(kind==='single')next.a=[[5,2]];if(kind==='empty')next.a=[];}
 else{if(kind==='emptyA')next.a=[];if(kind==='emptyB')next.b=[];if(kind==='duplicate'){next.a=[1,1,3];next.b=[1,2,2];}if(kind==='cancel'){next.a=[[2,0],[-3,2]];next.b=[[-2,0],[3,2]];}}
 $('a').value=next.a.map(term).join(', ');if($('b'))$('b').value=next.b.map(term).join(', ');if($('position'))$('position').value=next.i;if($('element'))$('element').value=next.e;apply(next);}));
$('prev').addEventListener('click',()=>go(cursor-1));$('next').addEventListener('click',()=>go(cursor+1));$('reset').addEventListener('click',()=>go(0));$('play').addEventListener('click',play);$('timeline').addEventListener('input',()=>go(Number($('timeline').value)));$('speed').addEventListener('change',()=>{if(playing)schedule();});
document.addEventListener('keydown',e=>{if(e.target.closest('input,select,textarea,button')||e.ctrlKey||e.altKey||e.metaKey)return;if(e.code==='Space'){e.preventDefault();play();}else if(e.code==='ArrowRight'){e.preventDefault();go(cursor+1);}else if(e.code==='ArrowLeft'){e.preventDefault();go(cursor-1);}else if(e.code==='KeyR')go(0);});document.addEventListener('visibilitychange',()=>{if(document.hidden&&playing){pause();render();}});
apply(input);
window.addEventListener('message',event=>{if(event.source!==window.parent||event.data?.type!=='dsnest:practice-state')return;const s=event.data;for(const[name,value]of Object.entries(s.codeStyle??{}))if(/^--(?:code-(?:bg|header|ink|rule|muted|size)|mono|exercise-(?:row-height|row-gap|row-padding|code-line-height|heading-height))$/.test(name)&&typeof value==='string')document.documentElement.style.setProperty(name,value);$('startPractice').textContent=(s.started?'继续练习':'开始练习')+' →';$('startPractice').disabled=Boolean(s.disabled);const n=Math.max(0,Math.min(4,Number(s.completed)||0));$('practiceProgress').textContent='已完成 '+n+'/4'+(n===4?'，全部完成':'');$('practiceProgress').classList.toggle('complete',n===4);});
$('startPractice').addEventListener('click',()=>window.parent.postMessage({type:'dsnest:start-practice'},'*'));
let previousHeight=0;const report=()=>{const height=Math.ceil($('app').getBoundingClientRect().height);if(height!==previousHeight){previousHeight=height;window.parent.postMessage({type:'dsnest:animation-height',height},'*');}};new ResizeObserver(report).observe($('app'));report();
