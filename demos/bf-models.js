(function(root){
  'use strict';
  function validate(S,T,pos){
    if(typeof S!=='string'||typeof T!=='string'||!S.length||S.length>31||!T.length||T.length>16)
      throw new Error('主串需1至31个字符，模式串需1至16个字符；模式串不能为空。');
    if(!/^[\x20-\x7e]+$/.test(S)||!/^[\x20-\x7e]+$/.test(T))
      throw new Error('请输入可打印的英文字符、数字或符号；空格也参与匹配。');
    if(!Number.isInteger(pos)||pos<1||pos>S.length)
      throw new Error('起始位置pos需为1至主串长度之间的整数。');
  }
  function build(S,T,pos=1){
    validate(S,T,pos);
    const frames=[], state={S,T,pos,i:null,j:null,start:pos,attempt:1,comparisons:0,comparison:null,
      matched:0,result:null,status:'READY',event:'ready',line:null,phase:0};
    function frame(event,line,title,text,phase=1,extra={}){
      Object.assign(state,{event,line,title,text,phase},extra);
      frames.push(JSON.parse(JSON.stringify(state)));
    }
    frame('ready',null,'准备进行 BF 匹配','主串从pos开始，模式串从位置1开始；返回首次匹配位置，找不到时返回0。',0);
    state.i=pos;state.j=1;state.status='RUNNING';
    frame('init',4,'设置比较起点','i = pos = '+pos+'，j = 1。两个串的位置都从1开始。',0);
    while(true){
      const allowed=state.i<=S.length&&state.j<=T.length;
      frame('guard',5,allowed?'检查两串边界':'结束字符比较',
        'i = '+state.i+'，S.length = '+S.length+'；j = '+state.j+'，T.length = '+T.length+'。'+
        (allowed?'两串均未越过末尾，继续比较。':state.j>T.length?'模式串已全部匹配，不再读取尾后字符。':'主串已到末尾，不再读取尾后字符。'),allowed?1:2,{comparison:null});
      if(!allowed)break;
      const equal=S[state.i-1]===T[state.j-1];state.comparisons++;
      frame('compare',7,equal?'当前字符相等':'当前字符失配',
        'S.ch['+state.i+'] = '+JSON.stringify(S[state.i-1])+'，T.ch['+state.j+'] = '+JSON.stringify(T[state.j-1])+ '。'+
        (equal?'两个位置继续前进。':'将换到主串的下一个起点重试。'),1,
        {comparison:{i:state.i,j:state.j,equal},matched:equal?state.j:state.j-1});
      if(equal){
        state.i++;state.j++;
        frame('advance',7,'继续比较后继字符','++i、++j：i = '+state.i+'，j = '+state.j+'。',1,{comparison:null});
      }else{
        const oldI=state.i,oldJ=state.j,oldStart=state.start;
        state.i=oldI-oldJ+2;state.start=state.i;state.attempt++;state.matched=0;
        frame('backtrack-i',8,'主串换到下一起点',
          'i = '+oldI+' − '+oldJ+' + 2 = '+state.i+'，即原起点'+oldStart+'加1；接着将j重置为1。',1,{comparison:null});
        state.j=1;
        frame('reset-j',8,'模式从首字符重新比较','j = 1；本轮从S的位置'+state.start+'开始匹配。');
      }
    }
    if(state.j>T.length){
      state.result=state.i-T.length;state.status='DONE';
      frame('return-found',10,'匹配成功：返回 '+state.result,
        'j > T.length，返回 i − T.length = '+state.i+' − '+T.length+' = '+state.result+'。共比较'+state.comparisons+'次。',2);
    }else{
      frame('check-result',10,'模式尚未全部匹配','j = '+state.j+'，未超过模式长度'+T.length+'，不能返回匹配位置。',2);
      state.result=0;state.status='DONE';
      frame('return-missing',11,'匹配失败：返回 0','主串已到末尾，仍未匹配完整模式；返回0。共比较'+state.comparisons+'次。',2);
    }
    return frames;
  }
  const api={build,validate};root.BFModels=api;
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof window==='undefined'?globalThis:window);
