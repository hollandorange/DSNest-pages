'use strict';
(function(root){
 const clone=x=>JSON.parse(JSON.stringify(x));
 function parseParents(raw){
  const parts=typeof raw==='string'?raw.trim().split(/[\s,，]+/).filter(Boolean):[];
  if(!parts.length||parts.length>10||parts.some(x=>!/^[-+]?\d+$/.test(x)))throw Error('双亲数组需包含1–10个整数，以空格或逗号分隔。');
  const a=parts.map(Number),n=a.length;
  if(a.some(x=>!Number.isSafeInteger(x)||x>=n||x< -n))throw Error('双亲下标必须有效，负数规模不能超过元素总数。');
  const counts=new Map();for(let i=0;i<n;i++){let x=i;const seen=new Set();while(a[x]>=0){if(seen.has(x))throw Error('双亲关系存在环或自环，请输入合法森林。');seen.add(x);x=a[x];}counts.set(x,(counts.get(x)??0)+1);}
  for(const [r,count]of counts)if(a[r]!==-count)throw Error('根单元的负数须等于该集合元素个数的相反数。');return a;
 }
 function build(id,input){
  const init=id==='5.12',union=id==='5.14';if(!['5.12','5.13','5.14','5.15'].includes(id))throw Error('未知并查集算法。');
  let initial,size,x=null;
  if(init){const raw=String(input?.size??'');if(!/^\d+$/.test(raw)||Number(raw)>10)throw Error('size请输入0–10的整数；显示上限不改变教材MAXSIZE=100。');size=Number(raw);initial=Array(size).fill(null);}
  else{initial=parseParents(input?.parents);size=initial.length;for(const name of union?['root1','root2']:['x']){const raw=String(input?.[name]??'');if(!/^\d+$/.test(raw)||Number(raw)>=size)throw Error(name+'必须是双亲数组中的有效下标。');}if(!union)x=Number(input.x);}
  const frames=[],state={id,initial:clone(initial),parents:clone(initial),size,x:null,root1:union?Number(input.root1):null,root2:union?Number(input.root2):null,finding:null,i:null,current:null,result:null,changed:[],visited:[],calls:[],callTree:[],activeCall:null,callStyle:{rows:3,leftRow:1,rightRow:1,leafStop:true,unary:true},tree:null,status:'READY',phase:0,line:0,event:'ready',title:'',text:''};
  function emit(event,line,title,text,phase=state.phase){Object.assign(state,{event,line,title,text,phase});frames.push(clone(state));}
  if(init){
   emit('ready',0,'准备初始化并查集','有效数组单元尚未初始化，用?表示；每个元素将成为独立集合。');
   state.i=0;emit('index',3,'i从0开始','for循环从第一个有效数组单元开始。');
   for(let i=0;i<size;i++){state.i=i;state.current=i;emit('check',3,'检查 i < size',i+' < '+size+'，继续写入当前单元。',1);state.parents[i]=-1;state.changed=[i];emit('write',4,'UFSet['+i+'] = -1','元素 '+i+' 成为规模为1的独立集合的根。',1);state.i=i+1;state.current=null;state.changed=[];emit('increment',3,'i增加到 '+(i+1),'完成一个单元后移动到下一个下标。',1);}
   state.i=size;state.status='DONE';emit('done',3,'并查集初始化完成','i = size，循环结束；已形成 '+size+' 个单元素集合。函数没有返回值。',2);
  }else if(id==='5.13'||union){
   const helperOffset=union?(root.DisjointSetContent?.[id]?.helperOffset??12):0;
   function find(start,name){
    let node=start;state.finding=name;state.x=node;state.current=node;
    while(true){
     state.visited.push(node);const parent=state.parents[node];
     emit('check',helperOffset+3,'检查 UFSet['+node+'] >= 0',parent>=0?'当前双亲下标为 '+parent+'，继续向上查找。':'当前单元为 '+parent+'，负数表示已找到根。',0);
     if(parent<0)break;
     node=parent;state.x=node;state.current=node;
     emit('move',helperOffset+4,'x移到双亲 '+node,'只更新局部变量x，双亲数组不变，不压缩路径。',union?0:1);
    }
    emit('found',helperOffset+5,'查找返回 '+node,'返回根编号 '+node+'；不是负数规模 '+state.parents[node]+'。',0);return node;
   }
   emit('ready',0,union?'准备合并两个集合':'准备查找集合的根',union?'先查出Root1、Root2各自的根；根相同直接结束，根不同再合并。':'沿双亲下标查找，直到遇到负数根标记；整个查找不修改数组。');
   if(!union){state.result=find(x,'x');state.status='DONE';state.current=null;state.x=null;emit('done',5,'并查集查找完成','返回根编号 '+state.result+'，双亲数组保持不变。',2);}
   else{
    state.finding='Root1';state.x=state.root1;state.current=state.root1;
    emit('call-find',3,'查找第一个输入元素的根','调用教材5.13的查找操作，结果写回Root1。');
    state.root1=find(state.root1,'Root1');state.finding=null;emit('assign-root',3,'Root1 = '+state.root1,'第一个输入元素所属集合的根已确定。');
    state.finding='Root2';state.x=state.root2;state.current=state.root2;
    emit('call-find',4,'查找第二个输入元素的根','独立查找第二个输入元素的根，结果写回Root2。');
    state.root2=find(state.root2,'Root2');state.finding=null;emit('assign-root',4,'Root2 = '+state.root2,'第二个输入元素所属集合的根已确定。');
    state.current=null;state.x=null;emit('same-root',5,'比较两个根',state.root1===state.root2?'根相同，两个元素已属于同一集合。':'根不同，接下来合计规模并连接两个集合。',1);
    if(state.root1!==state.root2){
     const left=state.parents[state.root1],right=state.parents[state.root2];state.parents[state.root1]=left+right;state.changed=[state.root1];state.current=state.root1;
     emit('size',8,'合计集合规模',left+' + '+right+' = '+(left+right)+'；先更新Root1的负数规模，尚未改写Root2双亲。',1);
     state.parents[state.root2]=state.root1;state.changed=[state.root2];state.current=state.root2;
     emit('link',9,'将根 '+state.root2+' 接到根 '+state.root1+' 下','UFSet['+state.root2+'] = '+state.root1+'，两个集合合为一个。',1);
    }
    state.changed=[];state.current=null;state.status='DONE';
    emit('done',state.root1===state.root2?5:11,state.root1===state.root2?'已在同一集合，无需合并':'并查集合并完成',state.root1===state.root2?'数组保持不变，避免重复累加规模。':'新集合的根为 '+state.root1+'，规模为 '+(-state.parents[state.root1])+'；函数没有返回值。',2);
   }
  }else{
   const path=[];let p=x;while(true){path.push(p);if(initial[p]<0)break;p=initial[p];}
   state.tree={root:'N'+path[0],nodes:path.map((value,i)=>({id:'N'+value,value:String(value),left:i+1<path.length?'N'+path[i+1]:null,right:null}))};
   emit('ready',0,'准备递归路径压缩','先沿双亲找到根，再在递归返回时将查找路径上的结点直接指向根。');
   function find(node,key='root'){
    const oldParent=state.parents[node],call={key,node:'N'+node,label:'CompressionFind('+node+')',stage:'判断根',activeRow:0,rows:['UFSet['+node+'] < 0 ?',oldParent<0?'根结点':'UFSet['+node+']=CompressionFind('+oldParent+')','返回根编号'],returned:false};
    state.calls.push(call);state.callTree.push(call);state.activeCall=key;state.x=node;state.current=node;state.visited.push(node);
    emit('enter',3,'检查元素 '+node,'UFSet['+node+'] = '+oldParent+(oldParent<0?'，负数表示集合根。':'，需要沿双亲继续查找。'),0);
    let result;
    if(oldParent<0){result=node;call.activeRow=2;call.rows[2]='return '+node;emit('root',4,'找到根 '+node,'返回根编号 '+node+'，不返回根单元中的负数规模 '+oldParent+'。',2);}
    else{call.activeRow=1;call.stage='等待双亲返回';emit('call',5,'递归查找双亲 '+oldParent,'当前双亲暂不改写，等待递归返回根编号。',0);result=find(oldParent,key+'L');state.parents[node]=result;state.changed=[node];call.rows[1]='UFSet['+node+'] = '+result;call.activeRow=1;call.stage='压缩路径';emit('compress',5,'改写 UFSet['+node+'] = '+result,oldParent===result?'原双亲已经是根，本次赋值不改变关系。':'将双亲由 '+oldParent+' 改为根 '+result+'，缩短后续查找路径。',1);}
    call.result=result;call.rows[2]='return '+result;call.activeRow=2;call.returned=true;call.stage='已返回';state.returnedCall=key;state.calls.pop();state.activeCall=state.calls.at(-1)?.key??null;state.current=state.calls.length?Number(state.calls.at(-1).node.slice(1)):null;state.x=state.current;state.changed=[];emit('return',state.calls.length?5:oldParent<0?4:5,'返回根编号 '+result,'恢复上一层调用；所有调用返回相同的根编号。',2);return result;
   }
   state.result=find(x);state.status='DONE';state.current=null;state.x=null;state.changed=[];emit('done',path.length===1?4:5,'路径压缩完成','返回 '+state.result+'；只改写查找路径，根的负数规模和其他分支保持不变。',2);
  }
  return frames;
 }
 root.DisjointSetModels={parseParents,build};
})(typeof window==='undefined'?globalThis:window);
