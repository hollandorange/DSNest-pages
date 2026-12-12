'use strict';
(function(root){
const clone=x=>JSON.parse(JSON.stringify(x));
function parse(input,weighted=false,dfs=false){const labels=String(input.vertices??'').trim().split(/[,，\s]+/).filter(Boolean);if(!labels.length||labels.length>8||labels.some(x=>! /^[A-Za-z0-9]$/.test(x))||new Set(labels).size!==labels.length)throw Error('请输入1至8个不同的单字符字母或数字顶点。');const raw=String(input.edges??'').trim(),parts=raw?raw.split(/[;；\n]+/):[],seen=new Set(),edges=[];if(parts.length>12)throw Error('最多输入12条边。');for(const part of parts){const m=part.trim().match(weighted?/^([A-Za-z0-9])\s*[-,，\s]\s*([A-Za-z0-9])\s*[:：,，\s]\s*(\d+)$/:/^([A-Za-z0-9])\s*[-,，\s]\s*([A-Za-z0-9])$/);if(!m)throw Error(weighted?'边格式为 A-B:5，多条边用分号分隔。':'边格式为 A-B，多条边用分号分隔。');const a=labels.indexOf(m[1]),b=labels.indexOf(m[2]),w=weighted?+m[3]:1,k=[a,b].sort((a,b)=>a-b).join(',');if(a<0||b<0)throw Error('边的端点必须存在于顶点序列。');if(a===b)throw Error('本演示使用无自环的简单无向图。');if(seen.has(k))throw Error('同一无向边不能重复输入。');if(w<1||w>999)throw Error('权值须为1至999整数。');seen.add(k);edges.push({a,b,w});}const start=labels.indexOf(String(input.start??labels[0]).trim());if(dfs&&start<0)throw Error('起始顶点必须在顶点序列中。');return {labels,edges,start};}
function build(id,input){const n=+id.split('.')[1];if(![1,2,3,4,5,6,7].includes(n))throw Error('未知图算法');const {labels,edges,start}=parse(input,n===1,n>=3&&n!==4),size=labels.length,source=root.GraphContent[id].source,frames=[];
const s={id,labels,edges,start,n:size,vertices:Array(size).fill(null),matrix:Array.from({length:size},()=>Array(size).fill(null)),heads:Array(size).fill('?'),arcs:[],built:[],visited:Array(size).fill(false),output:[],stack:[],treeEdges:[],current:null,activeEdge:null,cell:null,pointers:{},inputEdge:null,result:null,queue:[],queueReady:false,components:[],outerV:null};
function emit(event,stmt,title,text='',phase=0){s.event=event;s.line=stmt?source.findIndex(r=>r.trim()===stmt)+1:0;if(stmt&&!s.line)throw Error('缺少教材语句 '+stmt);s.title=title;s.text=text;s.phase=phase;s.status=event==='done'?'DONE':'RUNNING';frames.push(clone(s));}
const finish=(title,text)=>emit('done',null,title,text,2),counts='cin>>G.vexnum>>G.arcnum;',loc=n===1?'i=LocateVex(G,v1);j=LocateVex(G,v2);':'i=LocateVex(G,v1); j=LocateVex(G,v2);';
if(n<=2){emit('ready',null,'准备创建'+(n===1?'无向网':'无向图'),'顶点和边按输入顺序读入，尚未初始化的单元显示?。');emit('counts',counts,'读入顶点数与边数','vexnum='+size+'，arcnum='+edges.length+'。');for(let i=0;i<size;i++){s.pointers={i};s.vertices[i]=labels[i];emit('vertex',n===1?'cin>>G.vexs[i];':'cin>>G.vertices[i].data;','读入顶点 '+labels[i],'顶点下标为 '+i+'。');if(n===2){s.heads[i]=null;emit('head','G.vertices[i].firstarc=NULL;','初始化 '+labels[i]+' 的表头','firstarc=NULL。');}}
if(n===1)for(let i=0;i<size;i++)for(let j=0;j<size;j++){s.pointers={i,j};s.cell=[i,j];s.matrix[i][j]=32767;emit('init','G.arcs[i][j]=MaxInt;','初始化权值 ['+i+','+j+']','MaxInt=32767，图中记为∞；对角线也按教材初始化为∞。');}
for(let k=0;k<edges.length;k++){const e=edges[k],{a:i,b:j,w}=e;s.pointers={k};s.cell=null;s.inputEdge=e;s.activeEdge=[i,j];emit('read',n===1?'cin>>v1>>v2>>w;':'cin>>v1>>v2;','读入边 '+labels[i]+'—'+labels[j],n===1?'权值 '+w+'。':'无向边需要两个边结点。',1);s.pointers={k,i,j};emit('locate',loc,'定位端点下标','i='+i+'，j='+j+'。',1);
if(n===1){s.matrix[i][j]=w;s.cell=[i,j];emit('weight','G.arcs[i][j]=w;','写入正向权值','先修改矩阵的一个单元。',1);s.matrix[j][i]=w;s.cell=[j,i];s.built.push(e);emit('symmetric','G.arcs[j][i]=G.arcs[i][j];','写入对称权值','两个方向相同，一条无向边完成。',1);}
else for(const [from,to,p]of[[i,j,'p1'],[j,i,'p2']]){const arc={id:'E'+s.arcs.length,from,to:null,next:'?',pending:true};s.arcs.push(arc);s.pointers={k,i,j,[p]:arc.id};emit('allocate',p+'=new ArcNode;','申请边结点 '+arc.id,'adjvex和nextarc尚未赋值。',1);arc.to=to;emit('adjacent',p+'->adjvex='+(p==='p1'?'j':'i')+';','写入邻接点下标 '+to,'指向顶点 '+labels[to]+'。',1);arc.next=s.heads[from];const stmt=p+'->nextarc=G.vertices['+(p==='p1'?'i':'j')+'].firstarc; G.vertices['+(p==='p1'?'i':'j')+'].firstarc='+p+';';emit('next',stmt,'连接旧表头','先将nextarc指向旧首结点，表头尚未改变。',1);s.heads[from]=arc.id;arc.pending=false;if(p==='p2')s.built.push(e);emit('attach',stmt,'更新 '+labels[from]+' 的表头','新结点成为边表的第一个结点。',1);}}
s.activeEdge=null;s.cell=null;s.pointers={};s.result='OK';emit('result','return OK;','返回 OK','图结构创建完成。',2);finish('创建完成',n===1?'邻接矩阵对称，∞表示无边。':'每条无向边保存两个边结点；每行按头插后的顺序连接。');}
else{
s.vertices=[...labels];s.matrix=Array.from({length:size},()=>Array(size).fill(0));for(const e of edges)s.matrix[e.a][e.b]=s.matrix[e.b][e.a]=1;s.built=clone(edges);
if(n===6){s.heads.fill(null);for(const e of edges)for(const [from,to]of[[e.a,e.b],[e.b,e.a]]){const arc={id:'E'+s.arcs.length,from,to,next:s.heads[from],pending:false};s.arcs.push(arc);s.heads[from]=arc.id;}}
emit('ready',null,n===7?'准备广度优先遍历':n===4?'准备遍历所有连通分量':'准备深度优先遍历',n===4?'先清除visited，再从下标0开始扫描全部顶点，包括孤立顶点。':'visited初始全false；从 '+labels[start]+'（下标'+start+'）开始，只遍历可达分量。'+(n===6?'边表按6.02头插建立，沿实际链序访问。':''));
if(n===7){
 const visit='cout<<v;visited[v]=true;',loop='for(w=FirstAdjVex(G,u);w>=0;w=NextAdjVex(G,u,w))',neighborVisit='cout<<w; visited[w]=true;';
 s.current=start;s.pointers={v:start};s.output.push(start);emit('output',visit,'输出起点 '+labels[start],'输出顶点内容，随后设置visited。');s.visited[start]=true;emit('visit',visit,'标记起点 '+labels[start],'入队前标记，防止重复入队。');
 s.queueReady=true;emit('queue-init','InitQueue(Q);','初始化队列','队列为空，使用先进先出顺序。');s.queue.push(start);emit('enqueue','EnQueue(Q,v);','起点 '+labels[start]+' 入队','在队尾插入顶点下标，图中显示顶点内容。');
 while(s.queue.length){emit('queue-test','while(!QueueEmpty(Q))','队列非空','取出队头，再检查其邻接点。',1);const u=s.queue.shift();s.current=u;s.pointers={v:start,u};emit('dequeue','DeQueue(Q,u);','队头 '+labels[u]+' 出队','u='+u+'，按下标升序检查该顶点的邻接点。',1);
  for(let w=0;w<size;w++)if(s.matrix[u][w]){s.pointers={v:start,u,w};s.cell=[u,w];s.activeEdge=[u,w];emit('neighbor',loop,'取得邻接点 '+labels[w],'当前出队顶点为 '+labels[u]+'。',1);emit('test','if(!visited[w])',s.visited[w]?'已访问，跳过':'发现顶点 '+labels[w],s.visited[w]?'不重复输出或入队。':'先输出并标记，再加入队尾。',1);
   if(!s.visited[w]){s.treeEdges.push([u,w]);s.output.push(w);emit('output',neighborVisit,'输出顶点 '+labels[w],'cout先输出顶点内容。',1);s.visited[w]=true;emit('visit',neighborVisit,'标记 '+labels[w]+' 已访问','visited['+w+']=true，防止其他顶点再次将它入队。',1);s.queue.push(w);emit('enqueue','EnQueue(Q,w);',labels[w]+' 加入队尾','队列按先进先出处理。',1);}}
  s.pointers={v:start,u,w:-1};s.cell=null;s.activeEdge=null;emit('end',loop,labels[u]+' 的邻接点检查完毕','继续处理下一个队头。',1);
 }
 emit('queue-empty','while(!QueueEmpty(Q))','队列已空','起点可达分量已遍历完成。',2);s.current=null;s.pointers={};finish('广度优先遍历完成','输出顶点：'+s.output.map(i=>labels[i]).join(' ')+'。'+(s.visited.every(Boolean)?'所有顶点均已访问。':'其他分量保持未访问。'));
}else{
 const isAbstract=n===3||n===4,isList=n===6,visit='cout<<v;visited[v]=true;',loop=isList?'while(p!=NULL)':isAbstract?'for(w=FirstAdjVex(G,v);w>=0;w=NextAdjVex(G,v,w))':'for(w=0;w<G.vexnum;w++)',test=isList?'if(!visited[w]) DFS_AL(G,w);':isAbstract?'if(!visited[w]) DFS(G,w);':'if((G.arcs[v][w]!=0)&&(!visited[w])) DFS_AM(G,w);';
 const pointers=layer=>({...(n===4?{main_v:s.outerV}:{}),v:layer.v,...(layer.w!==null?{w:layer.w}:{}),...(isList?{p:layer.p}: {})});
 function dfs(v){const layer={v,w:null,...(isList?{p:null}:{})};s.stack.push(layer);s.current=v;s.pointers=pointers(layer);s.activeEdge=null;s.cell=null;emit('enter',null,'进入顶点 '+labels[v],'当前递归路径：'+s.stack.map(x=>labels[x.v]).join(' → '),1);s.output.push(v);emit('output',visit,'输出顶点 '+labels[v],'cout先输出，随后设置访问标志。',1);s.visited[v]=true;emit('visit',visit,'标记 '+labels[v]+' 已访问','visited['+v+']=true。',1);
  if(isList){layer.p=s.heads[v];s.pointers=pointers(layer);emit('head','p=G.vertices[v].firstarc;','p 指向 '+labels[v]+' 的首个边结点','本层p独立保存；按nextarc链序推进。',1);}
  const candidates=isList?null:isAbstract?labels.map((_,i)=>i).filter(w=>s.matrix[v][w]):labels.map((_,i)=>i);
  let index=0;
  while(isList?layer.p!==null:index<candidates.length){let w;if(isList){s.pointers=pointers(layer);emit('arc-test',loop,'当前边结点不为空','检查p指向的边结点。',1);w=s.arcs.find(a=>a.id===layer.p).to;layer.w=w;s.pointers=pointers(layer);s.cell=null;s.activeEdge=[v,w];emit('neighbor','w=p->adjvex;','读取邻接下标 '+w,'对应顶点 '+labels[w]+'。',1);}else{w=candidates[index++];layer.w=w;s.pointers=pointers(layer);s.cell=[v,w];s.activeEdge=s.matrix[v][w]?[v,w]:null;emit('neighbor',loop,isAbstract?'取得邻接点 '+labels[w]:'扫描矩阵 ['+v+','+w+']',isAbstract?'邻接点按顶点下标升序取得。':'矩阵值为 '+s.matrix[v][w]+'。',1);}
   s.current=v;const recurse=s.matrix[v][w]&&!s.visited[w];emit('test',test,recurse?'递归访问 '+labels[w]:s.matrix[v][w]?'已访问，跳过':'没有边，跳过',recurse?'进入下一层后，父层的v/w'+(isList?'/p':'')+'保留。':'继续检查下一个候选。',1);
   if(recurse){s.treeEdges.push([v,w]);dfs(w);s.current=v;s.pointers=pointers(layer);s.cell=isList?null:[v,w];s.activeEdge=[v,w];emit('resume',test,'返回顶点 '+labels[v],'恢复父层'+(isList?'p='+layer.p+'，':'')+'v='+v+'、w='+w+'，继续循环。',1);}
   if(isList){layer.p=s.arcs.find(a=>a.id===layer.p).next;s.pointers=pointers(layer);s.activeEdge=null;emit('advance','p=p->nextarc;','p 移向下一个边结点',layer.p===null?'到达NULL，本层边表扫描结束。':'继续沿链序检查邻接点。',1);}
  }
  if(!isList)layer.w=isAbstract?-1:size;s.pointers=pointers(layer);s.current=v;s.cell=null;s.activeEdge=null;emit('end',loop,'当前顶点的邻接点检查完毕','准备返回上一层。',2);s.stack.pop();s.current=s.stack.at(-1)?.v??null;s.pointers=s.stack.length?pointers(s.stack.at(-1)):n===4?{main_v:s.outerV}:{};emit('return',null,'退出顶点 '+labels[v],'当前递归路径：'+(s.stack.map(x=>labels[x.v]).join(' → ')||'空'),2);
 }
 if(n===4){for(let v=0;v<size;v++){s.outerV=v;s.pointers={main_v:v};s.visited[v]=false;emit('initialize','for(v=0;v<G.vexnum;++v) visited[v]=false;','初始化 visited['+v+']','遍历前将全部访问标志置为false。');}
  for(let v=0;v<size;v++){s.outerV=v;s.pointers={main_v:v};s.current=v;emit('scan','for(v=0;v<G.vexnum;++v)','扫描顶点 '+labels[v],'主循环逐个检查全部顶点。');emit('component-test','if(!visited[v]) DFS(G,v);',s.visited[v]?'已经访问，继续扫描':'从 '+labels[v]+' 启动一个连通分量',s.visited[v]?'该点已在之前的DFS中访问。':'调用算法6.03的DFS辅助函数。');if(!s.visited[v]){s.components.push(v);dfs(v);}}
  s.outerV=size;
 }else dfs(start);
 s.current=null;s.pointers={};s.cell=null;s.activeEdge=null;finish('深度优先遍历完成','输出顶点：'+s.output.map(i=>labels[i]).join(' ')+'。'+(n===4?'共遍历 '+s.components.length+' 个连通分量，所有顶点均已访问。':s.visited.every(Boolean)?'所有顶点均已访问。':'未访问顶点不在起点的可达分量中。'));
}
}
return frames;}
root.GraphModels={parse,build};
})(typeof window==='undefined'?globalThis:window);
