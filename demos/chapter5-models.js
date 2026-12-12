'use strict';
(function(root){
  function parseTree(raw){
    if(typeof raw!=='string'||raw.length>128)throw new Error('请输入完整的先序串，#表示空子树。');
    const input=Array.from(raw.replace(/\s/g,''));
    if(!input.length)throw new Error('请输入先序串；空树填写#。');
    const nodes=[];let offset=0;
    function read(depth){
      if(offset>=input.length)throw new Error('先序串不完整，请补齐孩子的#空标记。');
      const value=input[offset++];if(value==='#')return null;
      if(depth>5||nodes.length>=15)throw new Error('演示最多15个结点、5层，请缩小输入树。');
      if(!/^[\p{L}\p{N}+−*/=_.\-]$/u.test(value))throw new Error('结点使用单个文字、数字或+−*/=_.符号，#表示空子树。');
      const node={id:'N'+nodes.length,value,depth,left:null,right:null,order:0};nodes.push(node);
      node.left=read(depth+1);node.right=read(depth+1);return node.id;
    }
    const treeRoot=read(1);if(offset!==input.length)throw new Error('完整树之后还有多余字符，请检查#空标记。');
    let order=0;const byId=Object.fromEntries(nodes.map(n=>[n.id,n]));
    function layout(id){if(id===null)return;const n=byId[id];layout(n.left);n.order=order++;layout(n.right);}
    layout(treeRoot);return {input:input.join(''),root:treeRoot,nodes};
  }
  function build(id,input){
    if(!['5.1','5.2'].includes(id))throw new Error('未知的中序遍历算法。');
    const tree=parseTree(input?.tree),byId=Object.fromEntries(tree.nodes.map(n=>[n.id,n])),frames=[];
    const state={tree,current:null,p:null,q:null,qKind:'unassigned',stackReady:false,stack:[],calls:[],output:[],visited:[],line:0,event:'ready',phase:0,status:'READY',title:'',text:''};
    const value=n=>n===null?'NULL':byId[n].value;
    function emit(event,line,title,text,phase=state.phase){Object.assign(state,{event,line,title,text,phase});frames.push(JSON.parse(JSON.stringify(state)));}
    emit('ready',0,'准备中序遍历','先遍历左子树，再输出根结点，最后遍历右子树。树中的结点和孩子关系保持不变。');
    if(id==='5.1'){
      state.callTree=[];state.activeCall=null;
      function traverse(node,parent=null,path='root'){
        const call={key:path,node,stage:'判断子树',returned:false};state.callTree.push(call);
        state.calls.push(call);state.activeCall=path;state.current=node;
        emit('enter',3,node===null?'当前子树为空':'进入子树 '+value(node),node===null?'T为NULL，if条件不成立，不访问孩子或数据。':'T指向 '+value(node)+'，先递归处理它的左子树。',0);
        if(node!==null){
          const n=byId[node];state.calls.at(-1).stage='等待左子树';
          emit('call-left',5,'递归进入左子树',value(node)+' 的左孩子为 '+value(n.left)+'；沿调用树向右展开左子调用。',0);
          traverse(n.left,node,path+'L');
          state.calls.at(-1).stage='访问根';state.output.push(n.value);state.visited.push(node);
          emit('visit',6,'输出根结点 '+n.value,'左子树已返回，执行cout输出当前根 '+n.value+'。',1);
          state.calls.at(-1).stage='等待右子树';
          emit('call-right',7,'递归进入右子树',n.value+' 的右孩子为 '+value(n.right)+'；右子树完成后本层返回。',1);
          traverse(n.right,node,path+'R');
        }
        call.returned=true;state.returnedCall=path;state.calls.pop();state.activeCall=state.calls.at(-1)?.key??null;state.current=parent;
        const returnLine=parent===null?9:state.calls.at(-1).stage==='等待左子树'?5:7;
        emit('return',returnLine,parent===null?'返回调用者':'返回上一层 '+value(parent),'本次子树遍历结束'+(parent===null?'。':'，恢复上一层的T，回到对应递归调用处。'),2);
      }
      traverse(tree.root);state.status='DONE';state.current=null;
      emit('done',9,'中序遍历完成',state.output.length?'输出序列：'+state.output.join('')+'。':'空树没有结点，cout没有输出。',2);
    }else{
      state.stackReady=true;emit('init-stack',3,'初始化辅助栈S','S初始化为空栈，用来保存尚未访问的根指针。',0);
      state.p=tree.root;emit('init-p',3,'p指向树根','p = '+value(state.p)+'。',0);
      state.qKind='allocated';emit('allocate-q',4,'申请q的初始空间','教材申请一个BiTNode；它不属于输入树。Pop会把q改指向栈中保存的树结点。',0);
      while(true){
        const condition=state.p!==null||state.stack.length>0;
        emit('while',5,condition?'检查是否仍有待遍历部分':'p为空且栈S为空',condition?'p非空或S非空，继续遍历。':'两者都为空，循环结束。',condition?1:2);
        if(!condition)break;
        emit('branch',7,state.p!==null?'p非空，沿左链下降':'p为空，转入弹栈分支',state.p!==null?'先保存当前根，再进入左子树。':'当前左子树已结束，栈顶是接下来要访问的根。',1);
        if(state.p!==null){
          state.stack.push(state.p);emit('push',9,'将 '+value(state.p)+' 压入S','栈中保存树结点的指针，原树不变。',1);
          const from=state.p;state.p=byId[from].left;
          emit('left',10,'p转向左孩子',value(from)+' 的左孩子为 '+value(state.p)+'。',1);
        }else{
          emit('else',12,'准备从栈顶取回根','p为空且S非空，才会进入此分支。',1);
          state.q=state.stack.pop();state.qKind='node';
          emit('pop',14,'弹出 '+value(state.q)+'，由q接收','Pop将栈顶指针写入q；树结点保留，不执行释放。',1);
          state.output.push(byId[state.q].value);state.visited.push(state.q);
          emit('visit',15,'输出根结点 '+value(state.q),'执行cout，输出刚从栈中取回的根数据。',1);
          state.p=byId[state.q].right;
          emit('right',16,'p转向q的右孩子',value(state.q)+' 的右孩子为 '+value(state.p)+'，下一轮继续遍历这棵子树。',1);
        }
      }
      state.status='DONE';emit('done',19,'中序遍历完成',state.output.length?'输出序列：'+state.output.join('')+'。':'空树没有结点，cout没有输出。',2);
    }
    return frames;
  }
  function layoutTree(tree){
    const byId=Object.fromEntries(tree.nodes.map(n=>[n.id,n]));
  function layout(node){
    if(node===null)return {points:{},minX:0,maxX:0,maxY:0};
    const n=byId[node],left=layout(n.left),right=layout(n.right);
    // A parent's children use equal diagonal offsets. Separate whole subtrees
    // before choosing that offset so straight 45-degree edges never cross.
    const distance=n.left!==null&&n.right!==null?Math.max(72,Math.ceil((left.maxX-right.minX+56)/2)):72;
    const points={[node]:{x:0,y:0}};
    for(const [part,sign] of [[left,-1],[right,1]])for(const [key,p]of Object.entries(part.points))points[key]={x:p.x+sign*distance,y:p.y+distance};
    const all=Object.values(points);return {points,minX:Math.min(...all.map(p=>p.x)),maxX:Math.max(...all.map(p=>p.x)),maxY:Math.max(...all.map(p=>p.y))};
  }
    return layout(tree.root);
  }
  root.Chapter5Models={parseTree,build,layoutTree};
})(typeof window==='undefined'?globalThis:window);
