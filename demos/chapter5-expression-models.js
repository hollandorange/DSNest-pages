'use strict';
(function(root){
 const clone=x=>JSON.parse(JSON.stringify(x)),ops='+-*/()#';
 function normalize(raw){
  if(typeof raw!=='string'||raw.length>128)throw Error('请输入单个数字组成的中缀表达式。');
  let s=raw.replace(/\s/g,'');if(s.startsWith('#'))s=s.slice(1);if(s.endsWith('#'))s=s.slice(0,-1);
  if(!s||!/^[0-9+*/()\-]+$/.test(s))throw Error('仅支持单个数字0–9、二元+ - * /和括号。');
  let need=true,depth=0;
  for(const ch of s){if(/\d/.test(ch)){if(!need)throw Error('操作数使用单个数字，运算符不能省略。');need=false;}else if(ch==='('){if(!need)throw Error('左括号前需要运算符。');depth++;}else if(ch===')'){depth--;if(need||depth<0)throw Error('括号不匹配或括号内缺少操作数。');need=false;}else{if(need)throw Error('缺少操作数；不支持一元算符。');need=true;}}
  if(need||depth!==0)throw Error('表达式不完整或括号不匹配。');return s+'#';
 }
 function precede(a,b){if(a==='('&&b===')'||a==='#'&&b==='#')return '=';if(a==='('||b==='('||a==='#')return '<';if(b===')'||b==='#')return '>';return ('*/'.includes(a)?2:1)>=('*/'.includes(b)?2:1)?'>':'<';}
 function build(id,input){
  if(!['5.16','5.17'].includes(id))throw Error('未知的表达式树算法。');
  const expression=normalize(input?.tree),frames=[],nodes=[],optr=[],stack=[];
  const state={expression,tree:null,optr,stack,stackReady:false,created:[],current:null,p:null,q:null,qKind:'unassigned',visited:[],output:[],calls:[],callTree:[],activeCall:null,callStyle:{rows:3,leftRow:0,rightRow:1,leafStop:true},result:null,resultText:'',status:'READY',line:0,event:'ready',phase:0,title:'',text:'',offset:0,ch:expression[0],theta:null,a:null,b:null,relation:null};
  const source=root.Chapter5Content?.[id]?.source;
  const line=s=>typeof s==='number'?s:source?source.findIndex(x=>x.trim()===s)+1:0;
  function emit(event,statement,title,text,phase=state.phase){Object.assign(state,{event,line:line(statement),title,text,phase});frames.push(clone(state));}
  function alloc(value,left=null,right=null){const node={id:'N'+nodes.length,value,left,right};nodes.push(node);state.created.push(node.id);state.current=node.id;state.p=node.id;return node.id;}
  let offset=0;
  function advance(){state.offset=++offset;state.ch=expression[offset];}
  emit('ready','','准备'+(id==='5.16'?'创建表达式树':'求表达式树的值'),'单个数字作为叶子，二元运算符作为根；括号决定运算次序。');
  state.stackReady=true;emit('init','InitStack(EXPT);','初始化EXPT','EXPT只保存已建表达式树的根指针。');emit('init','InitStack(OPTR);','初始化OPTR','OPTR保存尚未处理的运算符。');optr.push('#');emit('push',"Push(OPTR,'#');",'压入起始符#','栈底#与输入末尾#共同决定结束。');emit('read','cin>>ch;','读取 '+state.ch,'读入表达式的第一个字符。');
  while(state.ch!=='#'||optr.at(-1)!=='#'){
   emit('check',"while(ch!='#'||GetTop(OPTR)!='#')",'检查循环条件','当前字符或栈顶不是#时继续。',1);
   const ch=state.ch;
   if(!ops.includes(ch)){
    emit('operand','if(!In(ch))','读到操作数 '+ch,'数字创建为没有左右孩子的叶子。');const n=alloc(ch);emit('create','CreateExpTree(T,NULL,NULL,ch);','创建叶子 '+n,'数据为 '+ch+'，左右孩子均为空。');stack.push(n);emit('push','Push(EXPT,T);','叶子根入EXPT','压入根指针 '+n+'。');advance();emit('read',13,'读取 '+state.ch,'叶子入栈后读取下一个字符。');
   }else{
    state.relation=precede(optr.at(-1),ch);emit('compare','switch(Precede(GetTop(OPTR),ch))','优先级 '+optr.at(-1)+' '+state.relation+' '+ch,'<压栈；>合并子树；=消去匹配括号。');
    if(state.relation==='<'){optr.push(ch);advance();emit('push','Push(OPTR,ch);cin>>ch;','算符入栈并读取 '+state.ch,'优先级较低，暂存算符，继续读入。');}
    else if(state.relation==='='){optr.pop();advance();emit('match','Pop(OPTR,x);cin>>ch;','匹配括号','弹出左括号，读入下一字符。');}
    else{state.theta=optr.pop();emit('pop','Pop(OPTR,theta);','弹出算符 '+state.theta,'优先级较高，现在合并左右子树。');state.b=stack.pop();state.a=stack.pop();emit('pop','Pop(EXPT,b);Pop(EXPT,a);','先弹右树b，再弹左树a','a = '+state.a+'；b = '+state.b+'。减法、除法不能颠倒。');const n=alloc(state.theta,state.a,state.b);emit('create','CreateExpTree(T,a,b,theta);','创建新根 '+n,'以 '+state.theta+' 为根，左树 '+state.a+'，右树 '+state.b+'。');stack.push(n);emit('push',25,'新树根入EXPT','压回 '+n+'；当前字符保持 '+state.ch+'，继续比较。');}
   }
  }
  const tree={root:stack[0],nodes,input:expression};const lookup=Object.fromEntries(nodes.map(n=>[n.id,n]));
  function check(n,depth){if(depth>5||nodes.length>15)throw Error('演示最多15个结点、5层，请缩小表达式。');if(lookup[n].left!==null){check(lookup[n].left,depth+1);check(lookup[n].right,depth+1);}}check(tree.root,1);
  if(id==='5.16'){state.status='DONE';state.current=null;state.p=null;emit('done','','表达式树创建完成','EXPT栈顶 '+tree.root+' 是整棵表达式树的根。',2);}
  else{
   frames.length=0;Object.assign(state,{created:nodes.map(n=>n.id),current:null,p:null,optr:[],stack:[],calls:[],callTree:[],activeCall:null,status:'READY',result:null});
   emit('ready','','准备求表达式树的值','叶子返回数字；先算左子树，再算右子树，最后返回本层结果。整数除法向零截断。');
   function evaluate(node,key='root'){
    const n=lookup[node],call={key,node,label:'EvaluateExpTree('+node+')',rows:['lvalue = 0','rvalue = 0','返回本层结果'],stage:'初始化本层',activeRow:0,returned:false};state.calls.push(call);state.callTree.push(call);state.activeCall=key;state.current=node;
    emit('enter','lvalue=rvalue=0;','进入 '+node,'每层独立保存lvalue、rvalue，初值均为0。',0);emit('check','if(T->lchild==NULL && T->rchild==NULL)','判断是否为叶子','当前数据 '+n.value+'；只有左右孩子都为空才是数字叶子。');let result;
    if(n.left===null){result=Number(n.value);call.rows[2]='return '+result;call.activeRow=2;emit('leaf',"return T->data-'0';",'叶子返回 '+result,'数字字符减去字符0，得到整数。',2);}
    else{
     call.rows[0]='lvalue=EvaluateExpTree('+n.left+')';call.stage='等待左子树';call.activeRow=0;emit('call-left','lvalue=EvaluateExpTree(T->lchild);','递归计算左子树','左子树返回值将写入本层lvalue。',0);const l=evaluate(n.left,key+'L');call.rows[0]='lvalue = '+l;emit('receive-left','lvalue=EvaluateExpTree(T->lchild);','接收左值 '+l,'返回父调用，本层lvalue = '+l+'。',1);
     call.rows[1]='rvalue=EvaluateExpTree('+n.right+')';call.stage='等待右子树';call.activeRow=1;emit('call-right','rvalue=EvaluateExpTree(T->rchild);','递归计算右子树','右子树返回值将写入本层rvalue。',1);const r=evaluate(n.right,key+'R');call.rows[1]='rvalue = '+r;emit('receive-right','rvalue=EvaluateExpTree(T->rchild);','接收右值 '+r,'本层左右值已经齐备。',1);
     if(n.value==='/'&&r===0){state.status='ERROR';call.stage='除零，停止';emit('error','return GetValue(T->data,lvalue,rvalue);','除数为0，不能返回数值','右子树结果为0；本层及其父调用均不再产生返回值。',2);throw Error('division-zero');}
     result=n.value==='+'?l+r:n.value==='-'?l-r:n.value==='*'?l*r:Math.trunc(l/r);if(Object.is(result,-0))result=0;call.rows[2]=l+' '+n.value+' '+r+' = '+result;call.activeRow=2;emit('compute','return GetValue(T->data,lvalue,rvalue);','计算本层 '+result,'按左值 '+l+' '+n.value+' 右值 '+r+' 运算。',2);
    }
    call.result=result;call.returned=true;call.stage='已返回';state.visited.push(node);state.returnedCall=key;state.calls.pop();state.activeCall=state.calls.at(-1)?.key??null;state.current=state.calls.at(-1)?.node??null;const statement=state.calls.length?(key.endsWith('L')?'lvalue=EvaluateExpTree(T->lchild);':'rvalue=EvaluateExpTree(T->rchild);'):'';emit('return',statement,'返回 '+result,'返回调用者，恢复上一层的局部变量。',2);return result;
   }
   try{state.result=evaluate(tree.root);state.status='DONE';emit('done','','表达式树求值完成','表达式返回整数 '+state.result+'。',2);}catch(e){if(e.message!=='division-zero')throw e;}
  }
  for(const f of frames)f.tree=clone(tree);return frames;
 }
 root.Chapter5ExpressionModels={normalize,precede,build};
})(typeof window==='undefined'?globalThis:window);
