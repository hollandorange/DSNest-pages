(function(root){
  'use strict';
  const clone=value=>JSON.parse(JSON.stringify(value));
  function validate(values){
    if(!Array.isArray(values)||values.length>6||values.some(v=>!Number.isInteger(v)||Math.abs(v)>999))throw Error('请输入最多六个−999至999之间的整数。');
    return [...values];
  }
  function build(algorithm,values){
    if(!['3.3','3.7'].includes(algorithm))throw Error('未知的出栈算法。');
    const input=validate(values),linked=algorithm==='3.7',last=input.length-1;
    const nodes=Object.fromEntries(input.map((value,index)=>['N'+index,{value,next:index?'N'+(index-1):null,freed:false}]));
    const state={algorithm,input,memory:[...input],base:0,top:input.length,capacity:100,nodes,S:last>=0?'N'+last:null,p:null,pAssigned:false,e:null,eAssigned:false,status:'READY',line:null,phase:0,focus:null};
    const frames=[];
    const emit=(line,title,text,phase,status='RUNNING')=>{Object.assign(state,{line,title,text,phase,status});frames.push(clone(state));};
    emit(null,'准备从栈顶弹出一个元素',linked?'输入按栈底到栈顶排列；S直接指向栈顶，链栈没有头结点。':'top指向栈顶元素的下一空位，base始终指向栈底。数组容量为100，图中仅展示前七个单元。',0,'READY');
    if(!input.length){emit(3,'空栈：返回ERROR',linked?'S为NULL，判空后立即返回；不读取data、不释放结点，也不赋值给e。':'top与base相等，判空后立即返回；top不移动，e未赋值。',0,'ERROR');return frames;}
    emit(3,'栈非空：继续出栈',linked?'S指向一个实际数据结点，可以读取其data。':'top不等于base，原栈顶位于top的前一个单元。',0);
    if(!linked){
      state.top--;state.focus=state.top;
      emit(4,'先执行--S.top','top向栈底移动一个单元，指向原栈顶；同一行尚未将该值赋给e。数组内容保持原值。',1);
      state.e=state.memory[state.top];state.eAssigned=true;
      emit(4,'再读取原栈顶，赋给e','读取top现在指向的原栈顶，e = '+state.e+'。该单元已在有效栈区外，数组原值不清零，其他元素不移动。',1);
      state.focus=null;
      emit(5,'出栈完成：返回OK','e = '+state.e+'；剩余'+state.top+'个元素。'+(state.top?'新的栈顶在top的前一个单元。':'top与base相等，得到空栈。'),2,'OK');
    }else{
      state.e=state.nodes[state.S].value;state.eAssigned=true;state.focus=state.S;
      emit(4,'将原栈顶data赋给e','e = '+state.e+'。S尚未移动，结点也尚未释放。',1);
      state.p=state.S;state.pAssigned=true;
      emit(5,'p保存原栈顶地址','p和S指向同一原栈顶结点，移动S后仍可通过p释放它。',1);
      state.S=state.nodes[state.p].next;
      emit(6,'S移到原栈顶的后继',state.S?'S指向下一结点，剩余链栈保留；p仍指向原栈顶，尚未释放。':'原栈只有一个结点，S现在为NULL；p仍保存尚未释放的原栈顶。',2);
      state.nodes[state.p].freed=true;
      emit(7,'释放p指向的原栈顶','只释放原栈顶，剩余结点不受影响。p成为悬空引用，不能再读取其data或next。',2);
      state.focus=null;
      emit(8,'出栈完成：返回OK','e = '+state.e+'；'+(state.S?'S指向新的栈顶，剩余链栈完整。':'S为NULL，链栈为空。'),3,'OK');
    }
    return frames;
  }
  const api={build,validate};root.StackPopModels=api;
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
