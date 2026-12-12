(function(root){
  'use strict';
  function pattern(T){
    if(typeof T!=='string'||T.length<1||T.length>16||!/^[\x20-\x7e]+$/.test(T))
      throw new Error('模式串需1至16个可打印的英文字符、数字或符号，不能为空。');
  }
  function nextArray(T,improved=false){
    const a=Array(T.length+1).fill(null);let i=1,j=0;a[1]=0;
    while(i<T.length){
      if(j===0||T[i-1]===T[j-1]){i++;j++;a[i]=!improved||T[i-1]!==T[j-1]?j:a[j];}
      else j=a[j];
    }return a;
  }
  function recorder(state){
    const frames=[];
    return {frames,push(event,line,title,text,phase=1,extra={}){
      Object.assign(state,{event,line,title,text,phase},extra);frames.push(JSON.parse(JSON.stringify(state)));
    }};
  }
  function kmp(input){
    const {S,T,pos=1}=input;root.BFModels.validate(S,T,pos);
    const state={S,T,pos,i:null,j:null,start:pos,matched:0,comparison:null,comparisons:0,
      table:nextArray(T),tableName:'next',tableIndex:null,result:null,status:'READY'};
    const {frames,push}=recorder(state);
    push('ready',null,'准备进行 KMP 匹配','next已按模式串预先求出；失配时只回退j，主串位置i不回退。',0);
    state.i=pos;state.j=1;state.status='RUNNING';push('init',4,'设置比较起点','i = '+pos+'，j = 1。',0);
    while(true){
      const allowed=state.i<=S.length&&state.j<=T.length;
      push('guard',5,allowed?'检查两串边界':'结束比较',
        'i = '+state.i+'，j = '+state.j+'。'+(allowed?'均未越过串尾，继续。':state.j>T.length?'模式已经匹配完整。':'主串已经到末尾。'),allowed?1:2,{comparison:null,tableIndex:null});
      if(!allowed)break;
      const sentinel=state.j===0,equal=sentinel||S[state.i-1]===T[state.j-1];
      if(!sentinel)state.comparisons++;
      push(sentinel?'sentinel':'compare',7,sentinel?'j为0，直接前进':equal?'当前字符相等':'当前字符失配',
        sentinel?'j==0成立，或条件短路；不读取T.ch[0]，下一步让i、j同时增加。':
          'S.ch['+state.i+'] = '+JSON.stringify(S[state.i-1])+'，T.ch['+state.j+'] = '+JSON.stringify(T[state.j-1])+'。',1,
        {comparison:sentinel?null:{i:state.i,j:state.j,equal},matched:sentinel?0:equal?state.j:state.j-1});
      if(equal){
        state.i++;state.j++;state.start=state.i-state.j+1;state.matched=state.j-1;
        push('advance',7,'两个位置同时前进','++i、++j后，i = '+state.i+'，j = '+state.j+'。',1,{comparison:null});
      }else{
        const old=state.j;state.j=state.table[old];state.start=state.i-state.j+1;state.matched=Math.max(0,state.j-1);
        push('fallback',8,'模式向右移动，主串位置不变','j = next['+old+'] = '+state.j+'；i保持'+state.i+'。',1,{comparison:null,tableIndex:old});
      }
    }
    if(state.j>T.length){state.result=state.i-T.length;state.status='DONE';push('return-found',10,'匹配成功：返回 '+state.result,'返回i − T.length = '+state.result+'；共比较'+state.comparisons+'次字符。',2);}
    else{push('check-result',10,'模式尚未匹配完整','j未超过T.length，进入失败返回分支。',2);state.result=0;state.status='DONE';push('return-missing',11,'匹配失败：返回 0','从指定pos开始，没有找到完整模式。',2);}
    return frames;
  }
  function buildNext(T,improved){
    pattern(T);const name=improved?'nextval':'next',line=improved?12:7;
    const state={S:T,T,i:null,j:null,start:1,table:Array(T.length+1).fill(null),tableName:name,
      tableIndex:null,comparison:null,matched:0,result:null,status:'READY'};
    const {frames,push}=recorder(state);
    push('ready',null,'准备计算 '+name,'逐项写入数组；下标从1开始，尚未计算的项显示问号。',0);
    state.i=1;state.j=0;state.table[1]=0;state.status='RUNNING';state.start=2;
    push('init',3,'初始化首项与计算位置','i = 1，j = 0，'+name+'[1] = 0。',0,{tableIndex:1});
    while(true){
      const allowed=state.i<T.length;
      push('guard',4,allowed?'还有下一项需要计算':'数组已计算完毕',
        'i = '+state.i+'，T.length = '+T.length+'，i < T.length 为'+(allowed?'真。':'假。'),allowed?1:2,{comparison:null,tableIndex:null});
      if(!allowed)break;
      const sentinel=state.j===0,equal=sentinel||T[state.i-1]===T[state.j-1];
      push(sentinel?'sentinel':'compare',6,sentinel?'j为0，可以扩展':equal?'前后缀字符相等':'前后缀字符失配',
        sentinel?'j==0短路，不读取T.ch[0]；下一步增加i、j。':
          'T.ch['+state.i+'] = '+JSON.stringify(T[state.i-1])+'，T.ch['+state.j+'] = '+JSON.stringify(T[state.j-1])+'。',1,
        {comparison:sentinel?null:{i:state.i,j:state.j,equal},matched:Math.max(0,state.j-1)});
      if(equal){
        state.i++;state.j++;state.start=state.i-state.j+1;
        push('advance',improved?8:6,'两个计算位置前进','i = '+state.i+'，j = '+state.j+'。',1,{comparison:null});
        if(improved){
          const different=T[state.i-1]!==T[state.j-1];
          push('compare-next',9,different?'新位置字符不同':'新位置字符相同',
            'T.ch['+state.i+']与T.ch['+state.j+']'+(different?'不同，直接保存j。':'相同，继承nextval[j]以跳过重复比较。'),1,
            {comparison:{i:state.i,j:state.j,equal:!different}});
          state.table[state.i]=different?state.j:state.table[state.j];
          push('assign',different?9:10,'写入 '+name+'['+state.i+']',name+'['+state.i+'] = '+state.table[state.i]+(different?'。':'，来自'+name+'['+state.j+']。'),1,
            {comparison:null,tableIndex:state.i});
        }else{
          state.table[state.i]=state.j;
          push('assign',6,'写入 next['+state.i+']','next['+state.i+'] = j = '+state.j+'。',1,{tableIndex:state.i});
        }
      }else{
        const old=state.j;state.j=state.table[old];state.start=state.i-state.j+1;
        push('fallback',line,'回退到更短的候选前缀','j = '+name+'['+old+'] = '+state.j+'；i保持'+state.i+'。',1,{comparison:null,tableIndex:old});
      }
    }
    state.status='DONE';state.result=state.table.slice(1);
    push('complete',improved?14:9,'计算完成，结果保存在 '+name,name+' = ['+state.result.join(', ')+']。函数为void，不返回状态值。',2);
    return frames;
  }
  function parseTasks(raw){
    if(typeof raw!=='string')throw new Error('请输入病毒串/植物串；多组任务用分号分隔。');
    if(!raw.trim())return [];
    const tasks=raw.split(';').map(value=>value.trim());
    if(tasks.length>3)throw new Error('演示最多接受三组任务。');
    return tasks.map(value=>{
      const pair=value.split('/').map(x=>x.trim());
      if(pair.length!==2||!(/^[A-Za-z]{1,8}$/).test(pair[0])||!(/^[A-Za-z]{1,24}$/).test(pair[1]))
        throw new Error('每组请写为病毒串/植物串，分别为1至8、1至24个英文字母。');
      return {virus:pair[0],person:pair[1]};
    });
  }
  function virus(input){
    const tasks=parseTasks(input.tasks),state={tasks,S:'',T:'',virus:'',savedVirus:'',doubled:'',temp:[],m:null,
      taskIndex:null,num:null,i:null,j:null,flag:null,bi:null,bj:null,start:1,matched:0,comparison:null,
      copiedIndex:null,outputs:[],detections:[],result:null,status:'READY'};
    const {frames,push}=recorder(state);
    push('ready',null,'准备进行病毒感染检测','逐组读入任务，枚举病毒的环状起点；输出YES或NO。',0);
    state.status='RUNNING';push('open-input',3,'打开模拟输入文件','本页的任务列表作为教材输入文件内容。',0);
    push('open-output',4,'打开模拟输出文件','检测结果逐组追加到下方输出栏。',0);
    state.num=tasks.length;push('read-count',5,'读入任务数量','num = '+state.num+'。',0);
    for(let task=0;;task++){
      const previous=state.num;state.num--;
      push('task-guard',6,previous?'开始下一组检测':'全部任务处理完毕',
        'while(num--)先使用旧值'+previous+'判断，再将num减为'+state.num+'。',previous?0:2);
      if(!previous)break;
      const item=tasks[task];state.taskIndex=task;state.virus=item.virus;state.doubled=item.virus;state.S='';state.T='';state.temp=[];
      state.i=null;state.j=null;state.bi=null;state.bj=null;state.m=null;state.comparison=null;state.matched=0;state.start=1;state.copiedIndex=null;
      push('read-virus',8,'读入第'+(task+1)+'组病毒序列','Virus = '+item.virus+'；字符从下标1存放。',0);
      state.S=item.person;push('read-person',9,'读入植物序列','Person = '+item.person+'。',0);
      state.savedVirus=item.virus;push('save-virus',10,'暂存原病毒序列','保留原病毒值'+item.virus+'，用于最后输出。',0);
      state.flag=0;push('init-flag',11,'尚未发现匹配','flag = 0。',0);
      state.m=item.virus.length;push('virus-length',12,'取得病毒长度','m = '+state.m+'。',0);
      state.i=state.m+1;state.j=1;
      push('double-guard',13,'准备追加一份病毒序列','从位置m+1开始依次复制原病毒的第1至m个字符。',0);
      while(state.j<=state.m){
        const target=state.i;state.doubled+=item.virus[state.j-1];state.i++;
        push('double-copy',14,'复制病毒第'+state.j+'个字符','Virus.ch['+target+'] = Virus.ch['+state.j+']；i自增为'+state.i+'。',0,{copiedIndex:target});
        state.j++;push('double-guard',13,state.j<=state.m?'继续追加字符':'完成倍增复制','j = '+state.j+'，j <= m 为'+(state.j<=state.m?'真。':'假。'),0);
      }
      push('double-terminate',15,'在倍增串末尾添加结束符','结束符位于2m+1，不计入串长。',0,{copiedIndex:null});
      state.i=0;
      for(;state.i<state.m;state.i++){
        push('rotation-guard',16,'检查第'+(state.i+1)+'种环状起点','当前偏移i = '+state.i+'，取倍增串位置'+(state.i+1)+'至'+(state.i+state.m)+'。',1,
          {bi:null,bj:null,start:1,matched:0,comparison:null});
        if(state.temp.length!==state.m)state.temp=Array(state.m).fill(null);
        for(state.j=1;state.j<=state.m;state.j++){
          state.temp[state.j-1]=state.doubled[state.i+state.j-1];state.T=state.temp.map(x=>x??'?').join('');
          push('temp-copy',18,'构造当前环状模式','temp.ch['+state.j+'] = Virus.ch['+(state.i+state.j)+']。',1,{copiedIndex:state.i+state.j});
        }
        push('temp-terminate',19,'模式串构造完成','temp = '+state.T+'；有效长度为m = '+state.m+'。',1,{copiedIndex:null});
        const matched=root.BFModels.build(state.S,state.T,1);
        for(const sub of matched.slice(1)){
          state.bi=sub.i;state.bj=sub.j;state.start=sub.start;state.matched=sub.matched;state.comparison=sub.comparison;
          push('bf-'+sub.event,20,'BF：'+sub.title,sub.text,1,{bfLine:sub.line});
        }
        state.flag=matched.at(-1).result;
        push('bf-result',20,'BF返回匹配位置','flag = '+state.flag+'。',1);
        push('match-guard',21,state.flag?'已匹配，退出旋转循环':'本次未匹配，继续下一种旋转',state.flag?'if(flag)成立，执行break。':'flag为0，不执行break。',1);
        if(state.flag)break;
      }
      if(!state.flag)push('rotation-end',16,'所有环状起点均已检查','i = m = '+state.m+'，退出旋转循环。',1);
      const detected=Boolean(state.flag),output=state.savedVirus+'   '+state.S+'   '+(detected?'YES':'NO');
      state.outputs.push(output);state.detections.push(detected);
      push('output',detected?23:24,'输出 '+(detected?'YES':'NO'),output,2);
    }
    state.status='DONE';state.result=state.detections.slice();
    push('complete',26,'病毒检测完成','共处理'+tasks.length+'组，结果已写入模拟输出文件。',2);
    return frames;
  }
  function build(id,input){
    if(id==='4.2')return kmp(input);
    if(id==='4.3'||id==='4.4')return buildNext(input.T,id==='4.4');
    if(id==='4.5')return virus(input);
    throw new Error('未知第四章算法。');
  }
  root.Chapter4Models={build,nextArray,parseTasks};
})(typeof window==='undefined'?globalThis:window);
