'use strict';
(function(root){
 const clone=x=>JSON.parse(JSON.stringify(x));
 function parseWeights(raw,small=false){
  if(typeof raw!=='string'||raw.length>128)throw Error('请输入以空格或逗号分隔的权值。');
  const parts=raw.trim()?raw.trim().split(/[\s,，]+/).filter(Boolean):[];
  if(parts.length>8||(!small&&parts.length<2)||parts.some(s=>!/^\d+$/.test(s)||Number(s)<1||Number(s)>99))throw Error('请输入'+(small?'0–8':'2–8')+'个1–99的正整数权值；编码需要至少两个叶子。');
  return parts.map(Number);
 }
 function select(ht,end){return Array.from({length:end},(_,k)=>k+1).filter(k=>ht[k].parent===0&&ht[k].weight!==null).sort((a,b)=>ht[a].weight-ht[b].weight||a-b).slice(0,2);}
 function buildTree(weights){
  const n=weights.length;if(n<2)throw Error('教材建树要求至少两个权值。');
  const ht=Array.from({length:2*n},(_,i)=>i?{weight:i<=n?weights[i-1]:null,parent:0,lchild:0,rchild:0}:null);
  for(let i=n+1;i<2*n;i++){const [a,b]=select(ht,i-1);ht[a].parent=ht[b].parent=i;Object.assign(ht[i],{lchild:a,rchild:b,weight:ht[a].weight+ht[b].weight});}return ht;
 }
 function forest(ht){
  const visible=[];for(let i=1;i<ht.length;i++)if(ht[i]&&(ht[i].weight!==null||ht[i].lchild>0||ht[i].rchild>0))visible.push(i);
  const set=new Set(visible),incoming=new Set(),nodes=visible.map(i=>{const n=ht[i],left=set.has(n.lchild)?'HT['+n.lchild+']':null,right=set.has(n.rchild)?'HT['+n.rchild+']':null;if(left)incoming.add(left);if(right)incoming.add(right);return {id:'HT['+i+']',index:i,value:n.weight===null?'?':String(n.weight),left,right};});
  return {nodes,roots:nodes.filter(n=>!incoming.has(n.id)).map(n=>n.id)};
 }
 function wpl(ht,n){let sum=0;for(let i=1;i<=n;i++){let x=i,d=0;while(ht[x].parent){d++;x=ht[x].parent;}sum+=ht[i].weight*d;}return sum;}
 function build(id,input){
  if(!['5.10','5.11'].includes(id))throw Error('未知哈夫曼算法。');const create=id==='5.10',weights=parseWeights(input?.weights,create),n=weights.length,frames=[];
  const state={id,weights,n,m:null,allocated:false,ht:[],i:null,s1:null,s2:null,c:null,f:null,start:null,bit:null,selected:[],focus:[],changed:[],hc:Array(n+1).fill(null),sizes:Array(n+1).fill(null),hcReady:false,cd:Array(n).fill(null),bufferReady:false,freed:false,lastWrite:null,path:[],activeEdge:null,wpl:null,status:'READY',phase:0,line:0,event:'ready',title:'',text:''};
  const source=root.HuffmanContent?.[id]?.source;
  const line=statement=>source?source.findIndex(s=>s.trim()===statement)+1:0;
  function emit(event,statement,title,text,phase=state.phase){Object.assign(state,{event,line:statement?line(statement):0,title,text,phase});frames.push(clone(state));}
  if(create){
   emit('ready','','准备构造哈夫曼树','HT从1开始，合并两个最小权根。');emit('guard','if(n<=1) return;','检查 n <= 1','当前有 '+n+' 个权值。');
   if(n<=1){state.status='DONE';emit('done','if(n<=1) return;','直接返回，未创建HT','n<=1，按教材返回，HT未申请。',2);return frames;}
   state.m=2*n-1;emit('count','m=2*n-1;','m = '+state.m,'n个叶子将产生n-1个内部结点。');
   state.ht=Array.from({length:state.m+1},(_,i)=>i?{weight:null,parent:null,lchild:null,rchild:null}:null);state.allocated=true;emit('allocate','HT=new HTNode[m+1];','申请 '+(state.m+1)+' 个HT单元','0号不用，其余字段尚未写入。');
   for(let i=1;i<=state.m;i++){state.i=i;state.changed=[];emit('init-loop','for(i=1;i<=m;++i)','初始化HT['+i+']','将该单元三个指针域置0。');Object.assign(state.ht[i],{parent:0,lchild:0,rchild:0});state.changed=[i];emit('init','{HT[i].parent=0;HT[i].lchild=0;HT[i].rchild=0;}','指针域初始化为0','指针域为0，权值仍未知。');}
   for(let i=1;i<=n;i++){state.i=i;state.changed=[];emit('read-loop','for(i=1;i<=n;++i)','读取第 '+i+' 个叶子权值','前n个单元保存输入叶子。');state.ht[i].weight=weights[i-1];state.changed=[i];state.focus=[i];emit('read','cin>>HT[i].weight;','HT['+i+'].weight = '+weights[i-1],'叶子作为独立树加入森林。');}
   for(let i=n+1;i<=state.m;i++){
    state.i=i;state.changed=[];state.selected=[];state.focus=[];emit('merge-loop','for(i=n+1;i<=m;++i)','创建内部结点 '+i,'选取两个无双亲的最小权根。',1);
    [state.s1,state.s2]=select(state.ht,i-1);state.selected=[state.s1,state.s2];state.focus=[state.s1,state.s2];emit('select','Select(HT,i-1,s1,s2);','选择 s1 = '+state.s1+'，s2 = '+state.s2,'范围1至i-1，且parent=0。');
    state.ht[state.s1].parent=i;state.changed=[state.s1];emit('parent-left','HT[s1].parent=i;HT[s2].parent=i;','设置s1的双亲为 '+i,'先写s1双亲，孩子随后设置。');state.ht[state.s2].parent=i;state.changed=[state.s2];emit('parent-right','HT[s1].parent=i;HT[s2].parent=i;','设置s2的双亲为 '+i,'两个根的parent字段均已更新。');
    state.ht[i].lchild=state.s1;state.focus=[i];state.changed=[i];emit('child-left','HT[i].lchild=s1;HT[i].rchild=s2;','设置新根的左孩子','新根权值未知，用?表示。');state.ht[i].rchild=state.s2;emit('child-right','HT[i].lchild=s1;HT[i].rchild=s2;','设置新根的右孩子','s1、s2分别为左、右孩子。');
    state.ht[i].weight=state.ht[state.s1].weight+state.ht[state.s2].weight;emit('weight','HT[i].weight=HT[s1].weight+HT[s2].weight;','新根权值 = '+state.ht[i].weight,'权值等于两个孩子的权值之和。');
   }
   state.i=state.m+1;state.status='DONE';state.focus=[];state.selected=[];state.changed=[];state.wpl=wpl(state.ht,n);emit('done','','哈夫曼树构造完成','根HT['+state.m+']，总权'+state.ht[state.m].weight+'，WPL='+state.wpl+'。',2);
  }else{
   state.ht=buildTree(weights);state.allocated=true;state.m=2*n-1;
   emit('ready','','准备生成哈夫曼编码','HT由5.10准备；从叶向根求编码。');
   state.hcReady=true;emit('allocate-hc','HC=new char*[n+1];','申请HC编码表','分配n+1行，0号不用。');state.bufferReady=true;emit('allocate-cd','cd=new char[n];','申请临时缓冲区cd','分配n个字符，内容尚未写入。');state.cd[n-1]=String.fromCharCode(0);emit('terminator',"cd[n-1]='\\0';",'写入字符串结束符','末位存结束符，编码从左侧写入。');
   for(let i=1;i<=n;i++){
    state.i=i;state.path=[];state.activeEdge=null;state.lastWrite=null;state.focus=[i];emit('leaf-loop','for(i=1;i<=n;++i)','为叶子 '+i+' 求编码','本轮处理叶子i，复用cd。',1);
    state.start=n-1;emit('reset-start','start=n-1;','start指向结束符','旧前缀不属当前编码，已淡化。');state.c=i;state.focus=[i];emit('set-c','c=i;f=HT[i].parent;','c指向叶子 '+i,'从该叶子开始向上回溯。');state.f=state.ht[i].parent;state.focus=[state.c,state.f];emit('set-f','c=i;f=HT[i].parent;','f指向当前双亲 '+state.f,'按c是f的左、右孩子判断编码位。');
    while(true){
     emit('check','while(f!=0)','检查 f != 0',state.f?'双亲仍非0，继续回溯。':'已从根再上移到0，当前编码完成。');if(!state.f)break;
     state.start--;state.lastWrite=null;emit('decrement','--start;','start左移到 '+state.start,'向前腾一位，逆序写入编码。');
     const left=state.ht[state.f].lchild===state.c;state.activeEdge={child:state.c,parent:state.f};state.bit=left?'0':'1';emit('branch',"if(HT[f].lchild==c) cd[start]='0';",left?'c是f的左孩子':'c是f的右孩子',left?'本轮写0。':'条件不成立，本轮进入else写1。');state.cd[state.start]=state.bit;state.lastWrite=state.start;state.path.push({...state.activeEdge});emit('bit',left?"if(HT[f].lchild==c) cd[start]='0';":"else cd[start]='1';",'cd['+state.start+'] = '+state.bit,'写入本轮位，继续向根回溯。');
     state.c=state.f;state.focus=[state.c];emit('move-c','c=f;f=HT[f].parent;','c上移到 '+state.c,'先将当前结点移动到原双亲。');state.f=state.ht[state.f].parent;state.focus=state.f?[state.c,state.f]:[state.c];emit('move-f','c=f;f=HT[f].parent;','f上移到 '+state.f,state.f?'更新双亲，准备下一轮。':'根的双亲为0，下一次循环检查结束。');
    }
    state.sizes[i]=n-state.start;emit('allocate-code','HC[i]=new char[n-start];','申请HC['+i+']的编码空间',(n-state.start-1)+'位编码加结束符，共'+state.sizes[i]+'格。');state.hc[i]=state.cd.slice(state.start,n-1).join('');emit('copy','strcpy(HC[i],&cd[start]);','保存编码 '+state.hc[i],'复制start处编码及结束符。');
   }
   state.i=n+1;state.freed=true;state.focus=[];state.activeEdge=null;state.lastWrite=null;emit('release','delete cd;','释放临时缓冲区cd','HC编码保留，释放临时cd。',2);state.status='DONE';emit('done','delete cd;','哈夫曼编码生成完成','全部 '+n+' 个编码已保存，cd已释放。',2);
  }
  return frames;
 }
 root.HuffmanModels={parseWeights,select,buildTree,forest,wpl,build};
})(typeof window==='undefined'?globalThis:window);
