'use strict';
(function(root){
  function build(id,input){
    const config=root.Chapter5Content[id],tree=root.Chapter5Models.parseTree(input.tree),byId=Object.fromEntries(tree.nodes.map(n=>[n.id,n]));
    const mode=config.mode,frames=[],state={tree,current:null,p:null,q:null,qKind:'unassigned',stackReady:false,stack:[],calls:[],callTree:[],activeCall:null,returnedCall:null,
      output:[],visited:[],created:[],assigned:[],slots:{},copyCreated:[],copyAssigned:[],copySlots:{},threads:{},head:null,pre:null,ch:null,read:0,result:null,resultText:'',line:0,event:'ready',phase:0,status:'READY',title:'',text:'',mode,
      callStyle:{width:mode==='copy'||mode==='create'?210:180,rows:mode==='create'||mode==='copy'?4:3,leftRow:mode==='create'||mode==='copy'?2:0,rightRow:mode==='create'||mode==='copy'?3:mode==='depth'||mode==='count'?1:2}};
    const source=config.source,helperOffset=config.helperOffset??0,tokens=Array.from(tree.input);
    function line(statement,helper=false){const start=helper?helperOffset:0,index=source.findIndex((row,i)=>i>=start&&row.trim()===statement);if(index<0)throw new Error('Missing source line: '+statement);return index+1;}
    const name=n=>n===null?'NULL':n==='H'?'H':n;
    const val=n=>n===null?'NULL':n==='H'?'头结点H':byId[n].value;
    function emit(event,code,title,text,phase=state.phase,helper=false){Object.assign(state,{event,line:typeof code==='number'?code:line(code,helper),title,text,phase});frames.push(JSON.parse(JSON.stringify(state)));}
    function rows(node){
      const n=byId[node],L=n?.left??null,R=n?.right??null;
      if(mode==='create')return ['cin >> ch;','申请根并写入ch','CreateBiTree(T.L);','CreateBiTree(T.R);'];
      if(mode==='copy')return ['NewT=new BiTNode;','NewT->data=T->data;','Copy('+name(L)+',左副本);','Copy('+name(R)+',右副本);'];
      if(mode==='depth')return ['m=Depth('+name(L)+');','n=Depth('+name(R)+');','return max(m,n)+1;'];
      if(mode==='count')return ['NodeCount('+name(L)+')','NodeCount('+name(R)+')','return 左+右+1;'];
      return ['InThreading('+name(L)+');','设置前驱／后继线索','InThreading('+name(R)+');'];
    }
    function enter(node,path,fn,label){
      const c={key:path,node,returnLine:state.line,stage:'进入调用',activeRow:0,returned:false,label:label??fn+'('+name(node)+')',rows:rows(node),emptyText:mode==='depth'||mode==='count'?'return 0;':mode==='create'?'读入#，子树置NULL':mode==='copy'?'NewT=NULL; return;':'p = NULL'};
      state.calls.push(c);state.callTree.push(c);state.activeCall=path;state.current=node;return c;
    }
    function finish(call,result,returnCode,helper=false){
      call.returned=true;call.result=result;state.returnedCall=call.key;state.calls.pop();state.activeCall=state.calls.at(-1)?.key??null;state.current=state.calls.at(-1)?.node??null;
      emit('return',state.calls.length||mode==='head'?call.returnLine:returnCode,'返回'+(state.activeCall?'父调用':'调用者'),result===undefined?'本次调用结束，恢复父调用的当前结点。':'本次返回 '+result+'；恢复父调用并接收结果。',2,helper);
      return result;
    }
    function setSlot(table,node,side,value){if(node!==null){table[node]??={left:'?',right:'?'};table[node][side]=value;}}
    emit('ready',0,'准备'+config.title,mode==='thread-traverse'?'输入为已按5.08构造的带头结点中序线索树，先序串仅用于准备示例；不使用辅助栈。':mode==='thread'?'调用前令全局pre指向有效哨兵H，且H的右指针为空；本算法不执行5.08的末尾头结点收尾。':mode==='head'?'按教材顺序逐句执行，观察头结点、指针与中序线索的变化。':'按教材顺序逐句执行；递归深入及返回同步显示在调用树中。');
    if(mode==='create'){
      function create(node,path='root',parent=null,side=null){
        const c=enter(node,path,'CreateBiTree',parent===null?'CreateBiTree(T)':'CreateBiTree('+parent+'.'+(side==='left'?'L':'R')+')');
        emit('enter',1,'进入建树调用','本次操作的是'+(parent===null?'根指针T':parent+'的'+(side==='left'?'左':'右')+'孩子引用')+'，尚未读取本次字符。',0);
        state.ch=tokens[state.read++];emit('read','cin>>ch;','读入字符 '+state.ch,'按先序字符流读入第'+state.read+'个字符，#表示空子树。',0);
        if(node===null){setSlot(state.slots,parent,side,null);if(parent===null)state.resultText='T = NULL';emit('set-null',"if(ch=='#') T=NULL;",'创建空子树','读到#，将对应引用置NULL，不申请结点。',0);return finish(c,undefined,12);}
        emit('branch',"if(ch=='#') T=NULL;",'当前字符不是#','进入非空子树分支。',0);c.activeRow=1;c.stage='申请根';state.created.push(node);state.slots[node]={left:'?',right:'?'};setSlot(state.slots,parent,side,node);
        emit('allocate','T=new BiTNode;','申请结点 '+node,'先分配结点；数据及左右指针尚未写入。',1);
        state.assigned.push(node);emit('assign','T->data=ch;','写入数据 '+val(node),'将本次读入字符写入'+node+'的数据域；后续递归会继续读取字符流。',1);
        c.activeRow=2;c.stage='等待左子树';emit('call-left','CreateBiTree(T->lchild);','递归创建左子树','进入左孩子引用，返回后再处理右孩子。',1);create(byId[node].left,path+'L',node,'left');
        c.activeRow=3;c.stage='等待右子树';emit('call-right','CreateBiTree(T->rchild);','递归创建右子树','左子树已完成，继续创建右孩子。',1);create(byId[node].right,path+'R',node,'right');
        return finish(c,undefined,12);
      }
      create(tree.root);state.resultText='T = '+name(tree.root)+'；已建 '+state.created.length+' 个结点';
    }else if(mode==='copy'){
      function copy(node,path='root',parent=null,side=null){
        const c=enter(node,path,'Copy','Copy('+name(node)+',NewT)');emit('enter','if(T==NULL)','检查原树 '+name(node),'原树不改变；NewT是当前副本根的引用。',0);
        if(node===null){setSlot(state.copySlots,parent,side,null);emit('copy-null','NewT=NULL;','副本子树为空','空源子树对应空副本。',0);return finish(c,undefined,'return;');}
        const dest='M'+node.slice(1);c.activeRow=0;c.stage='分配副本';state.copyCreated.push(node);state.copySlots[node]={left:'?',right:'?'};setSlot(state.copySlots,parent,side,node);
        emit('copy-allocate','NewT=new BiTNode;','独立申请 '+dest,dest+'与源结点'+node+'身份不同，不共享结点空间。',1);
        c.activeRow=1;state.copyAssigned.push(node);emit('copy-data','NewT->data=T->data;','复制根数据','只复制数据值；左右子树随后分别创建。',1);
        c.activeRow=2;c.stage='等待左副本';emit('call-left','Copy(T->lchild,NewT->lchild);','复制左子树','源左孩子复制到副本左孩子引用。',1);copy(byId[node].left,path+'L',node,'left');
        c.activeRow=3;c.stage='等待右副本';emit('call-right','Copy(T->rchild,NewT->rchild);','复制右子树','源右孩子复制到副本右孩子引用。',1);copy(byId[node].right,path+'R',node,'right');
        state.visited.push(node);return finish(c,undefined,15);
      }
      copy(tree.root);state.resultText='NewT = '+(tree.root===null?'NULL':'M0')+'；副本 '+state.copyCreated.length+' 个结点';
    }else if(mode==='depth'||mode==='count'){
      const depthMode=mode==='depth',fn=depthMode?'Depth':'NodeCount';
      function calculate(node,path='root'){
        const c=enter(node,path,fn);c.m=null;c.n=null;
        emit('enter','if(T==NULL) return 0;','检查子树 '+name(node),'空子树返回0，非空子树递归计算。',0);
        if(node===null)return finish(c,0,'if(T==NULL) return 0;');
        const leftCode=depthMode?'m=Depth(T->lchild);':'else return NodeCount(T->lchild)+NodeCount(T->rchild)+1;';
        const rightCode=depthMode?'n=Depth(T->rchild);':leftCode;
        c.stage='等待左返回';c.activeRow=0;emit('call-left',leftCode,'计算左子树',depthMode?'本层m接收左子树深度。':'为便于讲解，先计算左侧子表达式；不规定C++求值顺序。',1);c.m=calculate(byId[node].left,path+'L');
        emit('receive-left',leftCode,'接收左返回 '+c.m,'本层左结果 = '+c.m+'；它不会覆盖其他调用的局部结果。',1);
        c.stage='等待右返回';c.activeRow=1;emit('call-right',rightCode,'计算右子树','本层左结果保留为'+c.m+'，继续求右结果。',1);c.n=calculate(byId[node].right,path+'R');
        emit('receive-right',rightCode,'接收右返回 '+c.n,'左右结果均已取得。',1);
        c.activeRow=2;c.stage='计算返回值';const result=depthMode?Math.max(c.m,c.n)+1:c.m+c.n+1;
        c.rows[2]=depthMode?'max('+c.m+','+c.n+')+1 = '+result:c.m+'+'+c.n+'+1 = '+result;
        const code=depthMode?(c.m>c.n?'if(m>n) return(m+1);':'else return(n+1);'):leftCode;
        state.visited.push(node);emit('calculate',code,'本层结果 '+result,depthMode?'左右深度取较大者，再加当前根这一层。':'左右结点数相加，再加当前根这1个结点。',1);
        return finish(c,result,code);
      }
      state.result=calculate(tree.root);state.resultText=(depthMode?'深度 = ':'结点数 = ')+state.result;
    }else{
      for(const n of tree.nodes)state.threads[n.id]={lchild:n.left,rchild:n.right,LTag:n.left===null?null:0,RTag:n.right===null?null:0};
      function threading(node,path='root',helper=false){
        const c=enter(node,path,'InThreading');emit('enter','if(p)','检查子树 '+name(node),'pre指向中序前驱；只沿原孩子进入递归。',0,helper);
        if(node===null)return finish(c,undefined,helper?source.length:21,helper);
        const n=state.threads[node];c.stage='等待左子树';c.activeRow=0;emit('call-left','InThreading(p->lchild);','线索化左子树','先递归处理左子树，返回后设置当前结点的前驱关系。',1,helper);threading(n.lchild,path+'L',helper);
        c.activeRow=1;c.stage='建立中序线索';emit('left-test','if(!p->lchild)','检查左孩子','只有空左指针才改为前驱线索。',1,helper);
        if(n.lchild===null){n.LTag=1;emit('left-tag','p->LTag=1;','LTag置1','该左指针接下来表示前驱。',1,helper);n.lchild=state.pre;emit('left-thread','p->lchild=pre;','连接前驱线索',node+'的前驱为'+name(state.pre)+'。',1,helper);}
        else{n.LTag=0;emit('left-child','else p->LTag=0;','LTag置0','保留原来的左孩子。',1,helper);}
        const previous=state.pre==='H'?state.head:state.threads[state.pre];
        emit('right-test','if(!pre->rchild)','检查前驱的右指针','前驱'+name(state.pre)+'无右孩子时，才能连接到当前结点。',1,helper);
        if(previous.rchild===null){previous.RTag=1;emit('right-tag','pre->RTag=1;','前驱RTag置1','将前驱的右指针标记为后继线索。',1,helper);previous.rchild=node;emit('right-thread','pre->rchild=p;','连接后继线索',name(state.pre)+'的后继为'+node+'。',1,helper);}
        else{previous.RTag=0;emit('right-child','else pre->RTag=0;','前驱RTag置0',mode==='head'&&state.pre==='H'?'教材细节：H的rchild已指向自身，因此此处把头结点RTag从1改成0；保留原代码行为，5.09通过p回到H判断结束。':'前驱已有右孩子，保留真实孩子关系。',1,helper);}
        state.pre=node;state.visited.push(node);emit('pre','pre=p;','pre移到 '+node,'记录刚访问过的结点，供下一个中序结点使用。',1,helper);
        c.activeRow=2;c.stage='等待右子树';emit('call-right','InThreading(p->rchild);','线索化右子树','按教材进入当前结点的右子树。',1,helper);threading(n.rchild,path+'R',helper);
        return finish(c,undefined,helper?source.length:21,helper);
      }
      function completeThreads(){
        const order=[];function walk(n){if(n===null)return;walk(byId[n].left);order.push(n);walk(byId[n].right);}walk(tree.root);
        state.head={lchild:tree.root??'H',rchild:order.at(-1)??'H',LTag:0,RTag:order.length?0:1};
        order.forEach((n,i)=>{const t=state.threads[n];t.LTag=byId[n].left===null?1:0;t.RTag=byId[n].right===null?1:0;t.lchild=byId[n].left??order[i-1]??'H';t.rchild=byId[n].right??order[i+1]??'H';});
      }
      if(mode==='thread'){
        state.head={lchild:null,rchild:null,LTag:null,RTag:null};state.pre='H';
        emit('precondition',0,'准备前驱哨兵H','H是有效结点，初始rchild=NULL；本页演示单独的5.07，不做整树的首尾收尾。',0);
        threading(tree.root);state.resultText='已线索化 '+state.visited.length+' 个结点';
      }else if(mode==='head'){
        state.head={lchild:'?',rchild:'?',LTag:null,RTag:null};emit('head-new','Thrt=new BiThrNode;','建立头结点H','H独立于所有数据结点，不输出数据。',0);
        state.head.LTag=0;emit('head-left-tag','Thrt->LTag=0;','头结点LTag置0','左指针用于连接树根。',0);
        state.head.RTag=1;emit('head-right-tag','Thrt->RTag=1;','头结点RTag置1','右指针用于连接最后结点。',0);
        state.head.rchild='H';emit('head-self','Thrt->rchild=Thrt;','头结点右指针自环','先将头结点右指针指向自身。',0);
        if(tree.root===null){state.head.lchild='H';emit('head-empty','if(!T) Thrt->lchild=Thrt;','空树头结点左指针自环','不调用InThreading；左右指针均指向H。',2);}
        else{
          state.head.lchild=tree.root;state.pre='H';emit('head-root','Thrt->lchild=T; pre=Thrt;','连接树根并初始化pre','头结点左指针指向根，pre指向头结点。',0);
          emit('invoke','InThreading(T);','调用5.07','下方调用树展示InThreading的递归过程，右侧同步显示被调函数源码。',1);threading(tree.root,'root',true);
          state.threads[state.pre].rchild='H';emit('last-link','pre->rchild=Thrt;','末结点连接头结点',state.pre+'的后继为头结点H。',2);
          state.threads[state.pre].RTag=1;emit('last-tag','pre->RTag=1;','末结点RTag置1','末结点右指针是后继线索。',2);
          state.head.rchild=state.pre;emit('head-last','Thrt->rchild=pre;','头结点连接最后结点','头结点右线索指向'+state.pre+'，完成首尾连接。',2);
        }
        state.resultText='Thrt = H；'+(tree.root===null?'空树自环':'中序线索化完成');
      }else{
        completeThreads();emit('prepared',0,'已准备带头结点线索树','按照5.08的原代码结果设置输入；非空树头结点RTag最终为0，但本算法以p==H结束，不访问头结点数据。数据结点标志0走孩子、1走线索，无需栈。',0);
        state.p=state.head.lchild;emit('root','p=T->lchild;','p指向树根','T指头结点H，p从其左指针进入；空树直接得到H。',0);
        while(true){
          emit('while','while(p!=T)',state.p==='H'?'p回到头结点':'继续遍历','p='+name(state.p)+'；只有p不等于头结点时才访问数据。',state.p==='H'?2:1);
          if(state.p==='H')break;
          while(true){const t=state.threads[state.p];emit('left-test','while(p->LTag==0) p=p->lchild;','检查左标志','LTag='+t.LTag+'；0表示真实孩子，1表示前驱线索。',1);if(t.LTag!==0)break;state.p=t.lchild;emit('left','while(p->LTag==0) p=p->lchild;','沿左孩子前进','不沿前驱线索下降。',1);}
          state.output.push(val(state.p));state.visited.push(state.p);emit('visit','cout<<p->data;','输出 '+val(state.p),'输出当前结点的数据，结点身份保持不变。',1);
          while(true){const t=state.threads[state.p],follow=t.RTag===1&&t.rchild!=='H';emit('thread-test','while(p->RTag==1&&p->rchild!=T)','检查右线索','RTag='+t.RTag+'；后继='+name(t.rchild)+'，'+(follow?'沿线索继续访问。':'停止连续沿线索访问。'),1);if(!follow)break;state.p=t.rchild;state.output.push(val(state.p));state.visited.push(state.p);emit('successor','p=p->rchild;cout<<p->data;','沿线索并输出 '+val(state.p),'当前结点是前一个结点的中序后继。',1);}
          state.p=state.threads[state.p].rchild;emit('right','p=p->rchild;','转向右侧','右指针为孩子时进入右子树，为末线索时回到头结点。',1);
        }
        state.resultText=state.output.join('');
      }
    }
    state.status='DONE';state.current=null;
    emit('done',helperOffset?helperOffset-1:config.source.length,config.title+'完成',mode==='thread-traverse'?'中序输出：'+(state.output.join('')||'（空树无输出）')+'。':state.resultText+'。'+(mode==='head'&&tree.root!==null?' 教材5.7使头结点RTag最终为0；本页忠实保留，5.09以p回到H结束，不依赖头结点RTag。':''),2);
    return frames;
  }
  root.Chapter5ExtendedModels={build};
})(typeof window==='undefined'?globalThis:window);
