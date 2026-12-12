'use strict';
(function(root){
const INF=32767,copy=value=>JSON.parse(JSON.stringify(value));
function parse(id,input){
 const algorithm=Number(id.split('.')[1]),directed=algorithm>=10&&algorithm<=13,weighted=algorithm<=11||algorithm===13;
 const labels=String(input.vertices??'').trim().split(/[,，\s]+/).filter(Boolean),limit=algorithm===14?10:8;
 if(!labels.length||labels.length>limit||labels.some(x=>!/^[A-Za-z0-9]$/.test(x))||new Set(labels).size!==labels.length)throw Error(`请输入1至${limit}个不同的单字符字母或数字顶点。`);
 const parts=String(input.edges??'').trim()?String(input.edges).trim().split(/[;；\n]+/):[],edges=[],seen=new Set();
 if(parts.length>12)throw Error('最多输入12条边。');
 for(const part of parts){
  const match=part.trim().match(weighted?/^([A-Za-z0-9])\s*(?:-|>|→)\s*([A-Za-z0-9])\s*[:：]\s*(\d+)$/:/^([A-Za-z0-9])\s*(?:-|>|→)\s*([A-Za-z0-9])$/);
  if(!match)throw Error(weighted?'边格式为 A-B:5，多条用分号分隔；有向边从左端指向右端。':'边格式为 A-B，多条用分号分隔；有向边从左端指向右端。');
  const a=labels.indexOf(match[1]),b=labels.indexOf(match[2]),w=weighted?Number(match[3]):1;
  if(a<0||b<0)throw Error('边的端点必须存在于顶点序列。');
  if(a===b)throw Error('本演示使用无自环的简单图。');
  const key=(directed?[a,b]:[a,b].sort((a,b)=>a-b)).join(',');
  if(seen.has(key))throw Error('同一条边不能重复输入。');
  if(!Number.isSafeInteger(w)||w<(algorithm===10||algorithm===11?0:1)||w>999)throw Error(algorithm===10||algorithm===11?'权值须为0至999整数。':'权值须为1至999整数。');
  seen.add(key);edges.push({a,b,w,index:edges.length});
 }
 const start=labels.indexOf(String(input.start??labels[0]).trim());
 if([8,10,14].includes(algorithm)&&start<0)throw Error('起始顶点必须在顶点序列中。');
 const n=labels.length,adj=Array.from({length:n},()=>[]),matrix=Array.from({length:n},(_,i)=>Array.from({length:n},(_,j)=>algorithm===11&&i===j?0:INF));
 for(const edge of edges){adj[edge.a].unshift(edge);matrix[edge.a][edge.b]=edge.w;if(!directed){adj[edge.b].unshift({...edge,a:edge.b,b:edge.a});matrix[edge.b][edge.a]=edge.w;}}
 if(algorithm===8){const visited=new Set([start]),queue=[start];for(let i=0;i<queue.length;i++)for(const e of adj[queue[i]])if(!visited.has(e.b)){visited.add(e.b);queue.push(e.b);}if(visited.size!==n)throw Error('普里姆算法要求连通无向网，请连接全部顶点。');}
 if(algorithm===13){
  const degree=Array(n).fill(0);for(const e of edges)degree[e.b]++;const q=degree.map((d,i)=>d===0?i:-1).filter(i=>i>=0),d=degree.slice();for(let i=0;i<q.length;i++)for(const e of adj[q[i]])if(--d[e.b]===0)q.push(e.b);
  if(q.length===n){const sources=degree.flatMap((d,i)=>d===0?[i]:[]),sinks=adj.flatMap((row,i)=>row.length?[]:[i]);if(sources.length!==1||sources[0]!==0||sinks.length!==1||sinks[0]!==n-1)throw Error('关键路径无环输入须有唯一源点（首顶点）及唯一汇点（末顶点）。');}
 }
 return{algorithm,directed,weighted,labels,edges,start,n,adj,matrix};
}
function build(id,input){
 const data=parse(id,input),{algorithm:n,labels,edges,start,adj,matrix}=data,size=labels.length,config=root.GraphRemainingContent[id],source=config.source,frames=[];
 const s={id,n:size,labels,edges,directed:data.directed,weighted:data.weighted,start,matrix,arrays:{},pathMatrix:null,treeEdges:[],rejected:[],current:null,activeEdge:null,cell:null,activeArray:null,pointers:{},output:[],queue:[],stack:[],topo:[],activities:[],result:null,halted:false,phase:0};
 function emit(event,stmt,title,text='',phase=1,occurrence=0,offset=0){
  let at=-1;for(let i=offset;i<source.length;i++)if(source[i].trim()===stmt){if(occurrence--===0){at=i;break;}}
  if(stmt&&at<0)throw Error('缺少教材语句：'+stmt);
  Object.assign(s,{event,line:stmt?at+1:0,title,text,phase,status:event==='done'?'DONE':'RUNNING'});frames.push(copy(s));
 }
 const fmt=v=>v===INF?'∞':v,vertex=i=>labels[i],edgeName=e=>labels[e.a]+(data.directed?' → ':' — ')+labels[e.b],
 active=(name,i)=>{s.activeArray=[name,i];},done=(title,text='')=>{s.activeEdge=null;s.cell=null;s.activeArray=null;s.via=null;emit('done',null,title,text,2);};
 emit('ready',null,'准备'+config.title,config.note,0);
 if(n===8){
  const cost=Array(size).fill(null),near=Array(size).fill(null);s.arrays={adjvex:near,lowcost:cost};s.pointers={k:start};s.current=start;emit('locate','k=LocateVex(G,u);','定位起点 '+vertex(start),'k='+start,0);
  for(let j=0;j<size;j++)if(j!==start){s.pointers.j=j;near[j]=vertex(start);cost[j]=matrix[start][j];active('lowcost',j);emit('initialize','if(j!=k) closedge[j]={u,G.arcs[k][j]};','初始化 '+vertex(j)+' 的候选边','候选权值 '+fmt(cost[j])+'。',0);}
  cost[start]=0;active('lowcost',start);emit('join','closedge[k].lowcost=0;','起点加入集合U','lowcost=0表示已入树。',0);
  for(let i=1;i<size;i++){
   const k=cost.reduce((best,v,j)=>v!==0&&(best<0||v<cost[best])?j:best,-1);s.pointers={i,k};s.current=k;active('lowcost',k);emit('select','k=Min(closedge);','选择最小候选边','同权按下标较小者优先。');
   s.pointers.u0=near[k];emit('endpoint','u0=closedge[k].adjvex;','读取树内端点 '+near[k]);s.pointers.v0=vertex(k);emit('endpoint','v0=G.vexs[k];','读取树外端点 '+vertex(k));
   const a=labels.indexOf(near[k]),e={a,b:k,w:cost[k]};s.activeEdge=[a,k];s.treeEdges.push([a,k]);s.output.push(edgeName(e));emit('output','cout<<u0<<v0;','输出生成树边 '+edgeName(e),'权值 '+e.w+'。');
   cost[k]=0;active('lowcost',k);emit('join','closedge[k].lowcost=0;','将 '+vertex(k)+' 加入U','lowcost归零。',1,1);
   for(let j=0;j<size;j++){s.pointers.j=j;s.cell=[k,j];s.activeEdge=[k,j];active('lowcost',j);const smaller=matrix[k][j]<cost[j];emit('compare','if(G.arcs[k][j]<closedge[j].lowcost)','比较 '+vertex(j)+' 的候选边',fmt(matrix[k][j])+' < '+fmt(cost[j])+'：'+(smaller?'更新':'保持'));if(smaller){cost[j]=matrix[k][j];near[j]=vertex(k);emit('relax','closedge[j]={G.vexs[k],G.arcs[k][j]};','更新 '+vertex(j)+' 的候选边','树内端点和权值同时更新。');}}
  }
  done('最小生成树构造完成','共 '+s.treeEdges.length+' 条边；总权值 '+s.treeEdges.reduce((sum,[a,b])=>sum+matrix[a][b],0)+'。');
 }else if(n===9){
  s.sortedEdges=edges.slice().sort((a,b)=>a.w-b.w||a.index-b.index);s.arrays.Vexset=Array(size).fill(null);const set=s.arrays.Vexset;
  emit('sort','Sort(Edge);','将边按权值稳定升序排序','同权边保持输入次序。',0);
  for(let i=0;i<size;i++){set[i]=i;s.pointers={i};active('Vexset',i);emit('initialize','Vexset[i]=i;','顶点 '+vertex(i)+' 自成分量','分量编号 '+i+'。',0);}
  for(let i=0;i<s.sortedEdges.length;i++){
   const e=s.sortedEdges[i];s.current=e.a;s.activeEdge=[e.a,e.b];s.edgeIndex=i;s.pointers={i,v1:e.a};emit('endpoint','v1=LocateVex(G,Edge[i].Head);','读取边 '+edgeName(e)+' 的始点');s.pointers.v2=e.b;emit('endpoint','v2=LocateVex(G,Edge[i].Tail);','读取终点 '+vertex(e.b));
   const vs1=set[e.a],vs2=set[e.b];s.pointers.vs1=vs1;active('Vexset',e.a);emit('component','vs1=Vexset[v1];','读取始点分量 '+vs1);s.pointers.vs2=vs2;active('Vexset',e.b);emit('component','vs2=Vexset[v2];','读取终点分量 '+vs2);
   emit('compare','if(vs1!=vs2)',vs1!==vs2?'两端分量不同，可以接纳':'两端已连通，舍去成环边','原图保持不变。');
   if(vs1!==vs2){s.treeEdges.push([e.a,e.b]);s.output.push(edgeName(e));emit('output','cout<< Edge[i].Head << Edge[i].Tail;','输出生成树边 '+edgeName(e),'权值 '+e.w+'。');for(let j=0;j<size;j++){s.pointers.j=j;active('Vexset',j);const changed=set[j]===vs2;if(changed)set[j]=vs1;emit('merge','if(Vexset[j]==vs2) Vexset[j]=vs1;',changed?'合并顶点 '+vertex(j)+' 的分量':'检查顶点 '+vertex(j)+' 的分量',changed?vs2+' → '+vs1:'编号不变。');}}else{s.rejected.push([e.a,e.b]);emit('reject','if(vs1!=vs2)','舍去 '+edgeName(e),'加入该边会形成环。');}
  }
  const components=new Set(set).size;done(components===1?'最小生成树构造完成':'得到最小生成森林','共 '+components+' 个分量；总权值 '+s.treeEdges.reduce((sum,[a,b])=>sum+matrix[a][b],0)+'。');
 }else if(n===10){
  const S=Array(size).fill(null),D=Array(size).fill(null),Path=Array(size).fill(null);s.arrays={S,D,Path};
  s.pointers={v0:start};emit('count','n=G.vexnum;','读取顶点数 '+size,'源点 '+vertex(start)+'，有向非负权网。',0);
  for(let v=0;v<size;v++){s.pointers.v=v;S[v]=false;active('S',v);emit('initialize','S[v]=false;','初始化 '+vertex(v)+' 的确定标志', '',0);D[v]=matrix[start][v];active('D',v);s.cell=[start,v];emit('distance','D[v]=G.arcs[v0][v];','读入源点到 '+vertex(v)+' 的直接距离',fmt(D[v])+'。',0);Path[v]=D[v]<INF?start:-1;active('Path',v);emit('predecessor',D[v]<INF?'if(D[v]<MaxInt) Path[v]=v0;':'else Path[v]=-1;','设置 '+vertex(v)+' 的前驱',Path[v]===-1?'没有直接弧。':'前驱为 '+vertex(start)+'。',0);}
  S[start]=true;active('S',start);emit('settle','S[v0]=true;','确定源点', '',0);D[start]=0;active('D',start);emit('distance','D[v0]=0;','源点到自身距离为0','不改原邻接矩阵。',0);
  for(let i=1;i<size;i++){
   let best=-1,min=INF;s.pointers={i,v0:start,min};emit('minimum','min=MaxInt;','寻找下一条最短路径','重新初始化本轮最小值。');
   for(let w=0;w<size;w++){s.pointers.w=w;active('D',w);emit('compare','if(!S[w]&&D[w]<min)','检查顶点 '+vertex(w),'未确定且 D='+fmt(D[w])+' 小于 '+fmt(min)+' 时成为候选。');if(!S[w]&&D[w]<min){best=w;min=D[w];s.pointers.v=best;s.pointers.min=min;emit('select','{v=w;min=D[w];}','候选终点 '+vertex(w),'距离 '+min+'。');}}
   if(best<0){s.halted=true;emit('unreachable',null,'其余顶点从源点不可达','教材未处理min仍为MaxInt的情况；演示到此停止，不使用上轮v。剩余D保留∞、Path保留-1。');break;}
   const v=best;S[v]=true;s.current=v;active('S',v);emit('settle','S[v]=true;','确定 '+vertex(v)+' 的最短距离','距离 '+D[v]+'。',1,0);
   for(let w=0;w<size;w++){s.pointers.w=w;s.cell=[v,w];s.activeEdge=[v,w];active('D',w);const relax=!S[w]&&D[v]+matrix[v][w]<D[w];emit('compare','if(!S[w]&&(D[v]+G.arcs[v][w]<D[w]))','尝试经 '+vertex(v)+' 到 '+vertex(w),fmt(D[v])+' + '+fmt(matrix[v][w])+' 与 '+fmt(D[w])+' 比较。');if(relax){D[w]=D[v]+matrix[v][w];emit('relax','D[w]=D[v]+G.arcs[v][w];','距离更新为 '+D[w]);Path[w]=v;active('Path',w);emit('predecessor','Path[w]=v;','前驱改为 '+vertex(v));}}
  }
  s.treeEdges=Path.flatMap((p,v)=>p>=0&&v!==start?[[p,v]]:[]);s.output=labels.map((label,i)=>label+': '+fmt(D[i]));done('单源最短路径计算完成',s.halted?'不可达顶点保持∞；绿色仅表示已经确定的顶点。':'D为最短距离，Path为直接前驱下标。');
 }else if(n===11){
  const D=Array.from({length:size},()=>Array(size).fill(null)),P=Array.from({length:size},()=>Array(size).fill(null));s.distanceMatrix=D;s.pathMatrix=P;
  for(let i=0;i<size;i++)for(let j=0;j<size;j++){s.pointers={i,j};s.cell=[i,j];D[i][j]=matrix[i][j];emit('initialize','D[i][j]=G.arcs[i][j];','初始化距离 '+vertex(i)+' → '+vertex(j),fmt(D[i][j])+'。',0);P[i][j]=D[i][j]<INF&&i!==j?i:-1;emit('predecessor',P[i][j]>=0?'if(D[i][j]<MaxInt && i!=j) Path[i][j]=i;':'else Path[i][j]=-1;','初始化前驱','Path='+P[i][j]+'。',0);}
  for(let k=0;k<size;k++){
   s.current=k;s.pointers={k};emit('intermediate','for(k=0;k<G.vexnum;++k)','引入中间顶点 '+vertex(k),'允许路径经过下标不大于 '+k+' 的中间顶点。');
   for(let i=0;i<size;i++)for(let j=0;j<size;j++){s.pointers={k,i,j};s.cell=[i,j];s.via=[i,k,j];emit('compare','if(D[i][k]+D[k][j]<D[i][j])','比较 '+vertex(i)+' 经 '+vertex(k)+' 到 '+vertex(j),fmt(D[i][k])+' + '+fmt(D[k][j])+' < '+fmt(D[i][j])+'？');if(D[i][k]+D[k][j]<D[i][j]){D[i][j]=D[i][k]+D[k][j];emit('relax','D[i][j]=D[i][k]+D[k][j];','更新距离为 '+D[i][j]);P[i][j]=P[k][j];emit('predecessor','Path[i][j]=Path[k][j];','更新终点的直接前驱','复制Path[k][j]='+P[k][j]+'，不直接写k。');}}
  }
  done('全部顶点对的最短路径计算完成','D为最短距离；Path为终点的直接前驱下标，-1代表没有前驱。');
 }
 function topology(helper=false){
  const offset=helper?config.helperOffset:0,put=(event,stmt,title,text='',phase=helper?0:1)=>emit(event,stmt,title,text,phase,0,offset),degree=Array(size).fill(0);
  s.arrays.indegree=degree;for(const e of edges)degree[e.b]++;put('indegree','FindInDegree(G,indegree);','统计每个顶点的入度','原图边保留，用入度减1模拟删除。',0);s.stack=[];put('stack-init','InitStack(S);','初始化零入度顶点栈','使用后进先出栈。',0);
  for(let i=0;i<size;i++){s.pointers={i};active('indegree',i);if(degree[i]===0)s.stack.push(i);put('zero-test','if(!indegree[i]) Push(S,i);',degree[i]===0?'顶点 '+vertex(i)+' 入栈':'顶点 '+vertex(i)+' 暂不能入栈','按下标从小到大检查。',0);}
  let m=0;s.pointers.m=0;put('count','m=0;','清零输出顶点数','',0);
  while(s.stack.length){put('stack-test','while(!StackEmpty(S))','栈非空，继续拓扑排序');const i=s.stack.pop();s.current=i;s.pointers={i,m};put('pop','Pop(S,i);','弹出顶点 '+vertex(i));s.topo.push(i);put('topo-write','topo[m]=i;','写入拓扑序列位置 '+m,'顶点 '+vertex(i)+'，下标 '+i+'。');m++;s.pointers.m=m;put('count','++m;','输出数量更新为 '+m);put('head','p=G.vertices[i].firstarc;','扫描 '+vertex(i)+' 的边链表','按输入头插的真实链序。');
   for(const e of adj[i]){s.activeEdge=[i,e.b];s.pointers.p='E'+e.index;s.pointers.k=e.b;put('neighbor','k=p->adjvex;','邻接顶点 '+vertex(e.b));degree[e.b]--;active('indegree',e.b);put('decrement','--indegree[k];','入度减1：'+vertex(e.b),'当前入度 '+degree[e.b]+'。');if(degree[e.b]===0)s.stack.push(e.b);put('push-test','if(indegree[k]==0) Push(S,k);',degree[e.b]===0?'入度变0，压栈 '+vertex(e.b):'入度尚未归零');s.pointers.p=null;put('advance','p=p->nextarc;','移至下一个边结点');}
  }
  const success=m===size;s.result=success?'OK':'ERROR';put('topo-result',success?'else return OK;':'if(m<G.vexnum) return ERROR;',success?'拓扑排序成功':'图中存在有向环','已输出 '+m+'/'+size+' 个顶点。');return success;
 }
 if(n===12){const ok=topology();s.output=s.topo.map(vertex);done(ok?'拓扑排序完成，返回OK':'存在有向环，返回ERROR',ok?'topo保存顶点下标，图中同步显示顶点内容。':'保留已输出的部分序列；未输出顶点无法继续入栈。');}
 if(n===13){
  emit('call','if(!TopologicalOrder(G,topo)) return ERROR;','调用拓扑排序','TopologicalOrder对应6.12；下方辅助代码同步展开。',0);
  if(!topology(true)){emit('cycle','if(!TopologicalOrder(G,topo)) return ERROR;','拓扑排序失败，立即返回ERROR','不继续计算ve/vl。');done('存在有向环，关键路径计算终止');return frames;}
  s.result=null;s.arrays.ve=Array(size).fill(null);s.arrays.vl=Array(size).fill(null);const ve=s.arrays.ve,vl=s.arrays.vl;
  emit('count','n=G.vexnum;','读取事件数量 '+size,'唯一源点为首顶点，唯一汇点为末顶点。',0);
  for(let i=0;i<size;i++){ve[i]=0;s.pointers={i};active('ve',i);emit('initialize','ve[i]=0;','初始化最早时间：'+vertex(i),'ve=0。',0);}
  for(let i=0;i<size;i++){const k=s.topo[i];s.pointers={i,k};s.current=k;emit('topo-read','k=topo[i];','按拓扑次序处理 '+vertex(k));emit('head','p=G.vertices[k].firstarc;','从首个边结点开始');for(const e of adj[k]){const j=e.b;s.pointers.j=j;s.pointers.p='E'+e.index;s.activeEdge=[k,j];emit('neighbor','j=p->adjvex;','读取后继事件 '+vertex(j));active('ve',j);const candidate=ve[k]+e.w;emit('compare','if(ve[j]<ve[k]+p->weight)','最早时间取较大值',ve[j]+' 与 '+candidate+' 比较。');if(ve[j]<candidate){ve[j]=candidate;emit('earliest','ve[j]=ve[k]+p->weight;','更新 '+vertex(j)+' 的最早时间为 '+candidate);}emit('advance','p=p->nextarc;','沿边表前进');}}
  s.duration=ve[size-1];for(let i=0;i<size;i++){vl[i]=s.duration;s.pointers={i};active('vl',i);emit('latest-init','vl[i]=ve[n-1];','初始化 '+vertex(i)+' 的最迟时间','工期 '+s.duration+'。');}
  for(let i=size-1;i>0;i--){const k=s.topo[i];s.current=k;s.pointers={i,k};emit('topo-reverse','k=topo[i];','按逆拓扑次序处理 '+vertex(k),'教材循环i>0，保留原文边界。',1,1);emit('head','p=G.vertices[k].firstarc;','从首个边结点开始','',1,1);for(const e of adj[k]){const j=e.b;s.pointers.j=j;s.pointers.p='E'+e.index;s.activeEdge=[k,j];emit('neighbor','j=p->adjvex;','读取后继事件 '+vertex(j),'',1,1);active('vl',k);const candidate=vl[j]-e.w;emit('compare','if(vl[k]>vl[j]-p->weight)','最迟时间取较小值',vl[k]+' 与 '+candidate+' 比较。');if(vl[k]>candidate){vl[k]=candidate;emit('latest','vl[k]=vl[j]-p->weight;','更新 '+vertex(k)+' 的最迟时间为 '+candidate);}emit('advance','p=p->nextarc;','沿边表前进','',1,1);}}
  emit('source-note',null,'保留教材逆序边界的结果','教材i>0跳过拓扑首顶点，源点vl[0]仍为工期；本页如实显示，不用它计算后续关键活动。');
  for(let i=0;i<size;i++){s.current=i;s.pointers={i};emit('head','p=G.vertices[i].firstarc;','检查 '+vertex(i)+' 出发的活动');for(const edge of adj[i]){const j=edge.b;s.activeEdge=[i,j];s.pointers.j=j;s.pointers.p='E'+edge.index;emit('neighbor','j=p->adjvex;','读取活动终点 '+vertex(j),'',1,2);const e=ve[i];s.pointers.e=e;emit('activity-earliest','e=ve[i];','活动最早开始时间 '+e);const l=vl[j]-edge.w;s.pointers.l=l;emit('activity-latest','l=vl[j]-p->weight;','活动最迟开始时间 '+l);const item={a:i,b:j,w:edge.w,e,l,critical:e===l};s.activities.push(item);emit('critical-test','if(e==l)',e===l?'时间余量为0，是关键活动':'存在时间余量，非关键活动','e='+e+'，l='+l+'，余量 '+(l-e)+'。');if(e===l){s.treeEdges.push([i,j]);s.output.push(edgeName(edge));emit('output','cout<<G.vertices[i].data<<G.vertices[j].data;','输出关键活动 '+edgeName(edge));}emit('advance','p=p->nextarc;','沿边表前进','',1,2);}}
  done('关键活动计算完成，工期 '+s.duration,'绿色边为全部关键活动；教材成功分支没有返回语句，不添加返回OK。源点vl[0]保留教材循环结果。');
 }
 if(n===14){
  const visited=Array(size).fill(false),distance=Array(size).fill(null),level=Array(7).fill(0);s.arrays={visited,distance,level};s.visitNum=0;emit('count','Visit_Num=0;','发现计数清零','不包含起点。',0);visited[start]=true;distance[start]=0;s.current=start;active('visited',start);emit('visit','visited[Start]=true;','标记起点 '+vertex(start),'visited和level在调用前预置全零。',0);s.queue=[start];emit('enqueue','InitQueue(Q); EnQueue(Q,Start);','初始化队列并将起点入队','起点距离为0。',0);level[0]=1;active('level',0);emit('layer-init','level[0]=1;','第0层人数为1','源码扩展到第6层。',0);
  for(let len=1;len<=6&&s.queue.length;len++){
   s.pointers={len};emit('layer','for(len=1;len<=6 && !QueueEmpty(Q);len++)','开始扩展第 '+len+' 层','本轮只出队上一层的 '+level[len-1]+' 个顶点。');
   const previous=level[len-1];for(let i=0;i<previous;i++){
    s.pointers.i=i;emit('layer-count','for(i=0;i<level[len-1];i++)','处理上一层第 '+(i+1)+'/'+previous+' 个顶点');const u=s.queue.shift();s.current=u;s.pointers.u=u;emit('dequeue','DeQueue(Q,u);','出队 '+vertex(u),'距离 '+distance[u]+'。');
    for(const edge of adj[u].slice().sort((a,b)=>a.b-b.b)){const w=edge.b;s.pointers.w=w;s.activeEdge=[u,w];active('visited',w);emit('compare','if(!visited[w])','检查邻接点 '+vertex(w),visited[w]?'已访问，不重复计数。':'尚未访问。');if(!visited[w]){visited[w]=true;distance[w]=len;s.treeEdges.push([u,w]);emit('visit','visited[w]=true;','标记 '+vertex(w),'距起点 '+len+' 条边。');s.visitNum++;level[len]++;active('level',len);emit('count','Visit_Num++; level[len]++;','累计 '+s.visitNum+' 个其他顶点','第 '+len+' 层人数 '+level[len]+'。');s.queue.push(w);emit('enqueue','EnQueue(Q,w);','将 '+vertex(w)+' 加入队尾');}}
   }
  }
  s.percentage=Math.floor(100*s.visitNum/size);s.output=[s.percentage+'%'];emit('output','cout<<100*Visit_Num/G.vexnum;','输出整数百分比 '+s.percentage+'%','100 × '+s.visitNum+' / '+size+' 按整数除法截断；起点不计入分子。');done('六层广度搜索完成','源码len<=6，最多发现距离6的顶点；正文“不超过7”与源码不一致。第6层可留在队列中，不再扩展。');
 }
 return frames;
}
root.GraphRemainingModels={parse,build,INF};
})(typeof window==='undefined'?globalThis:window);
