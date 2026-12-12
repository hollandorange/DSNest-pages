'use strict';
window.LinearSevenModels = (() => {
  const clone = x => JSON.parse(JSON.stringify(x));
  const number = x => Math.round(x * 1000) / 1000;
  function build(id, input) {
    const content = window.LinearSevenContent[id], a = clone(input.a || []), b = clone(input.b || []), position = input.i ?? 2, value = input.e ?? 25;
    const linked = !['2.15', '2.16'].includes(id), poly = ['2.18', '2.19'].includes(id), doubly = ['2.13', '2.14'].includes(id);
    if (['2.16','2.17'].includes(id) && [a,b].some(v=>v.some((n,i)=>i&&n<v[i-1]))) throw Error('输入必须非递减排列');
    if (poly && [a,b].some(v=>new Set(v.map(t=>t[1])).size!==v.length || v.some(t=>t[0]===0||!Number.isFinite(t[0])||!Number.isInteger(t[1])||t[1]<0))) throw Error('各项须非零且指数不能重复');
    if (id==='2.19' && [a,b].some(v=>v.some((n,i)=>i&&n[1]<=v[i-1][1]))) throw Error('多项式应按指数升序输入');
    const s = { id, linked, poly, doubly, a, b, c:[], allocatedC:false, lengthC:undefined, nodes:{}, vars:{}, output:[], order:[], aliasC:false, freed:[], status:'READY', line:0, phase:0, focus:null };
    const frames=[];
    const line=(code,occurrence=0)=>{const found=content.source.map((text,n)=>[text.replace(/\s/g,''),n+1]).filter(([text])=>text===code.replace(/\s/g,''));if(!found[occurrence])throw Error(id+' missing line: '+code);return found[occurrence][1];};
    const emit=(code,title,text='',occurrence=0)=>{s.line=typeof code==='number'?code:line(code,occurrence);frames.push({...clone(s),title,text});};
    const node=(key,v,head=false)=>{s.nodes[key]={id:key,head,value:poly&&!head&&v!==undefined?v[0]:v,exp:poly&&!head&&v!==undefined?v[1]:undefined,next:undefined,prior:undefined,freed:false};return key;};
    const chain=(name,values,circular=false)=>{const h=node(name+'H',null,true),ids=values.map((v,n)=>node(name+n,v));const all=[h,...ids];all.forEach((key,n)=>{s.nodes[key].next=all[n+1]??(circular?h:null);if(circular)s.nodes[key].prior=all[n-1]??all.at(-1);});return ids;};
    const free=key=>{s.nodes[key].freed=true;s.freed.push(key);};
    const walk=(key)=>{const out=[],seen=new Set();while(key!==null&&key!==undefined){if(seen.has(key)||!s.nodes[key]||s.nodes[key].freed)throw Error(id+' invalid live chain at '+key);seen.add(key);out.push(key);key=s.nodes[key].next;}return out;};
    const read=key=>poly?[s.nodes[key].value,s.nodes[key].exp]:s.nodes[key].value;
    const finish=(code,head)=>{s.status='DONE';if(head){s.output=walk(s.nodes[head].next);s.result=s.output.map(read);}else s.result=clone(id==='2.15'?s.a:s.c);emit(code,'算法结束','保留当前结果；本函数为void，不添加return OK。');};
    if(doubly){
      s.order=chain('A',a,true);emit(0,'准备'+content.title,'带头结点的双向循环链表；位置从1开始，头结点不计入数据位置。');
      const valid=Number.isInteger(position)&&position>=1&&position<=a.length;
      if(valid)for(let n=0;n<position;n++){s.vars.scan='A'+n;s.focus='A'+n;emit('if(!(p=GetElem_DuL(L,i)))','定位第 '+(n+1)+' 个数据结点','演示GetElem_DuL的定位过程，p在调用返回时才赋值。');}
      delete s.vars.scan;s.vars.p=valid?'A'+(position-1):null;emit('if(!(p=GetElem_DuL(L,i)))',valid?'已定位p':'第i个数据结点不存在','GetElem_DuL只返回已有数据结点；本算法不把头结点当作第n+1个元素。');
      if(!valid){s.status='ERROR';s.result=a;emit('return ERROR;','返回ERROR','不申请或释放结点，原有双向链不变。');return frames;}
      const p=s.vars.p,prior=s.nodes[p].prior,next=s.nodes[p].next;s.phase=1;
      if(id==='2.13'){
        s.vars.s=node('S',undefined);s.focus='S';emit('s=new DuLNode;','申请新结点s','data、prior、next尚未赋值。');
        s.nodes.S.value=value;emit('s->data=e;','设置s的数据','data = '+value);
        s.phase=2;s.nodes.S.prior=prior;emit('s->prior=p->prior;','① s保存原前驱','只设置新结点的prior；此时正向链尚未接入s。');
        s.nodes[prior].next='S';emit('p->prior->next=s;','② 原前驱的next指向s','必须在改写p->prior之前取得原前驱。');
        s.nodes.S.next=p;emit('s->next=p;','③ s的next指向p','新结点接回原第i个结点。');
        s.nodes[p].prior='S';s.order.splice(position-1,0,'S');emit('p->prior=s;','④ p的prior指向s','四条赋值完成，正反方向均包含新结点。');
      }else{
        s.phase=1;s.nodes[prior].next=next;emit('p->prior->next=p->next;','① 前驱的next绕过p','p暂时仍存在，反向链尚未更新。');
        s.phase=2;s.nodes[next].prior=prior;emit('p->next->prior=p->prior;','② 后继的prior绕过p','首尾由头结点闭环，单元素删除后头结点的两个指针都指向自己。');
        free(p);s.order=s.order.filter(k=>k!==p);emit('delete p;','释放被删结点p','p成为悬空引用；头结点及其余结点保留。');
      }
      s.status='OK';s.result=s.order.map(read);s.phase=3;emit('return OK;','操作完成：返回OK','正向next与反向prior均已接好，头结点保留。');return frames;
    }
    if(id==='2.15'){
      emit(0,'准备集合合并','本页用顺序存储示意教材List抽象操作；A已有元素保留，B不变。');
      s.vars.m=a.length;s.vars.n=b.length;emit('m=ListLength(LA); n=ListLength(LB);','取得两表长度');
      for(let i=1;i<=b.length;i++){
        s.vars.i=i;s.phase=1;s.focus={row:'B',index:i-1};emit('for(i=1;i<=n;i++)','读取B的第 '+i+' 项');
        s.vars.e=b[i-1];emit('GetElem(LB,i,e);','e = '+s.vars.e,'GetElem读取B的位置i。');
        const absent=!s.a.includes(s.vars.e);s.vars.found=!absent;emit('if(!LocateElem(LA,e))',absent?'A中不存在该值':'A中已有该值',absent?'条件成立，将追加到A。':'条件不成立，跳过插入，避免重复。');
        if(absent){s.phase=2;s.vars.m++;s.a.push(s.vars.e);s.focus={row:'A',index:s.a.length-1};emit('ListInsert(LA,++m,e);','追加到A的位置 '+s.vars.m,'先递增m，再在新末尾插入。');}
      }
      s.vars.i=b.length+1;s.phase=3;emit('for(i=1;i<=n;i++)','循环结束','i > n，不再读取B。');finish(content.source.length);return frames;
    }
    if(id==='2.16'){
      emit(0,'准备顺序归并','两个输入均为非递减数组，相等元素保留两份。');
      s.lengthC=a.length+b.length;emit('LC.length=LA.length+LB.length;','确定新表长度','先设置长度，尚未分配数组。');
      s.allocatedC=true;s.c=Array(s.lengthC).fill(null);emit('LC.elem=new ElemType[LC.length];','申请恰好m+n个单元','问号表示尚未写入，不是有效的输入值。');
      s.vars.pc=0;emit('pc=LC.elem;','pc指向目标首单元');s.vars.pa=0;s.vars.pb=0;emit('pa=LA.elem; pb=LB.elem;','设置两个源游标');
      s.vars.pa_last=a.length-1;emit('pa_last=LA.elem+LA.length-1;','记录A的尾界','空段尾界记为−1，仅作范围示意，不解引用。');s.vars.pb_last=b.length-1;emit('pb_last=LB.elem+LB.length-1;','记录B的尾界');
      const copy=(from,code)=>{const key=from==='A'?'pa':'pb',v=(from==='A'?a:b)[s.vars[key]];s.copy={from,index:s.vars[key],to:s.vars.pc};s.c[s.vars.pc]=v;s.focus={row:'C',index:s.vars.pc};emit(code,'复制 '+v+' 到LC['+s.vars.pc+']','源数组保持不变。');s.vars[key]++;s.vars.pc++;delete s.copy;emit(code,'源与目标指针后移','后置++在本次取值之后生效。');};
      s.phase=1;
      while(s.vars.pa<a.length&&s.vars.pb<b.length){emit('while((pa<=pa_last)&&(pb<=pb_last))','两个源段均未结束');const choose=a[s.vars.pa]<=b[s.vars.pb];emit('if(*pa<=*pb) *pc++=*pa++;',choose?'A当前值不大于B':'B当前值较小','相等时先取A。');copy(choose?'A':'B',choose?'if(*pa<=*pb) *pc++=*pa++;':'else *pc++=*pb++;');}
      emit('while((pa<=pa_last)&&(pb<=pb_last))','至少一段已结束');s.phase=2;
      while(s.vars.pa<a.length)copy('A','while(pa<=pa_last) *pc++=*pa++;');emit('while(pa<=pa_last) *pc++=*pa++;','A剩余段复制结束');
      while(s.vars.pb<b.length)copy('B','while(pb<=pb_last) *pc++=*pb++;');emit('while(pb<=pb_last) *pc++=*pb++;','B剩余段复制结束');s.phase=3;finish(content.source.length);return frames;
    }
    if(id==='2.18'){
      emit(0,'准备创建多项式','按输入次序读入非零项，插入时按指数定位，不按系数排序。');
      node('AH',null,true);emit('P=new PNode;','申请头结点P','next尚未赋值。');s.nodes.AH.next=null;emit('P->next=NULL;','建立空多项式');
      for(let i=0;i<a.length;i++){
        s.vars.i=i+1;s.phase=1;emit('for(i=1;i<=n;++i)','开始读入第 '+(i+1)+' 项');const key=node('S'+i,undefined);s.vars.s=key;s.focus=key;emit('s=new PNode;','生成新项结点s','系数、指数、next尚未赋值。');
        s.nodes[key].value=a[i][0];s.nodes[key].exp=a[i][1];emit('cin>>s->coef>>s->expn;','读入系数和指数','coef = '+a[i][0]+'；expn = '+a[i][1]);
        s.vars.pre='AH';emit('pre=P;','pre从头结点开始');s.vars.q=s.nodes.AH.next;emit('q=P->next;','q指向当前首项');s.phase=2;
        while(s.vars.q&&s.nodes[s.vars.q].exp<s.nodes[key].exp){emit('while(q&&q->expn<s->expn)','当前指数较小，继续查找');s.vars.pre=s.vars.q;emit('pre=q;','pre前进');s.vars.q=s.nodes[s.vars.q].next;s.focus=s.vars.q??s.vars.pre;emit('q=q->next;','q前进');}
        emit('while(q&&q->expn<s->expn)','找到插入位置','q为空或其指数不小于新项指数；输入指数互不重复。');
        s.nodes[key].next=s.vars.q;s.focus=key;emit('s->next=q;','先设置s的后继q');s.nodes[s.vars.pre].next=key;s.order=walk(s.nodes.AH.next);emit('pre->next=s;','再由pre接入s','当前多项式保持指数升序。');
      }
      s.vars.i=a.length+1;s.phase=3;emit('for(i=1;i<=n;++i)','全部项已读入');finish(content.source.length,'AH');return frames;
    }
    const idsA=chain('A',a),idsB=chain('B',b);s.initialA=idsA;s.initialB=idsB;
    emit(0,'准备'+content.title,'输入结点身份会保留；只改指针，不另建结果数据结点。');
    if(id==='2.17'){
      s.vars.pa=s.nodes.AH.next;s.vars.pb=s.nodes.BH.next;emit('pa=LA->next;pb=LB->next;','pa、pb指向两表首元');s.aliasC=true;emit('LC=LA;','LC复用LA头结点');s.vars.pc='AH';emit('pc=LC;','pc指向结果头结点');s.phase=1;
      while(s.vars.pa&&s.vars.pb){emit('while(pa&&pb)','两条源链均非空');const choose=s.nodes[s.vars.pa].value<=s.nodes[s.vars.pb].value;emit('if(pa->data<=pb->data)',choose?'选择A当前结点':'选择B当前结点','相等优先A，重复元素保留。');const key=choose?'pa':'pb',p=s.vars[key];s.nodes[s.vars.pc].next=p;s.output.push(p);s.focus=p;emit('pc->next='+key+';','把原结点接到结果尾后','结点地址和数据不变。');s.vars.pc=p;emit('pc='+key+';','结果尾指针前进');s.vars[key]=s.nodes[p].next;emit(key+'='+key+'->next;','源指针前进');}
      emit('while(pa&&pb)','至少一条源链为空');s.phase=2;const rest=s.vars.pa||s.vars.pb;s.nodes[s.vars.pc].next=rest;s.output.push(...walk(rest));emit('pc->next=pa?pa:pb;','接入非空剩余段','整段接入，不复制或释放数据结点。');free('BH');emit('delete LB;','只释放LB头结点','LB为悬空引用，不再使用；LA头和所有数据结点保留。');s.phase=3;finish(content.source.length,'AH');return frames;
    }
    if(id!=='2.19')throw Error('Unknown algorithm');
    s.vars.p1=s.nodes.AH.next;s.vars.p2=s.nodes.BH.next;emit('p1=Pa->next; p2=Pb->next;','p1、p2指向两条多项式首项');s.aliasC=true;s.vars.p3='AH';emit('p3=Pa;','结果复用Pa头结点');s.phase=1;
    const attach=(key,code)=>{const p=s.vars[key];s.nodes[s.vars.p3].next=p;s.output.push(p);s.focus=p;emit(code,'接入原结点 '+p,'复用原项结点。');};
    while(s.vars.p1&&s.vars.p2){
      emit('while(p1&&p2)','两条多项式均未结束');const one=s.vars.p1,two=s.vars.p2,ea=s.nodes[one].exp,eb=s.nodes[two].exp;
      emit('if(p1->expn==p2->expn)',ea===eb?'指数相等':'指数不同','当前指数：'+ea+' 与 '+eb);
      if(ea===eb){
        s.vars.sum=number(s.nodes[one].value+s.nodes[two].value);emit('sum=p1->coef+p2->coef;','同次项系数相加','sum = '+s.vars.sum);emit('if(sum!=0)',s.vars.sum!==0?'系数和非零':'两项完全抵消');
        if(s.vars.sum!==0){
          s.nodes[one].value=s.vars.sum;emit('p1->coef=sum;','保留A项，更新系数');attach('p1','p3->next=p1; p3=p1;');s.vars.p3=one;emit('p3->next=p1; p3=p1;','p3移动到合并项');s.vars.p1=s.nodes[one].next;emit('p1=p1->next;','p1前进', '',0);
          s.vars.r=two;emit('r=p2; p2=p2->next; delete r;','保存B项地址到r');s.vars.p2=s.nodes[two].next;emit('r=p2; p2=p2->next; delete r;','先让p2前进');free(two);emit('r=p2; p2=p2->next; delete r;','释放原B项','r为悬空引用，不再读取。');
        }else{
          s.vars.r=one;emit('r=p1; p1=p1->next; delete r;','保存A项地址到r');s.vars.p1=s.nodes[one].next;emit('r=p1; p1=p1->next; delete r;','先让p1前进');free(one);emit('r=p1; p1=p1->next; delete r;','释放抵消的A项','临时悬空的链接会在接入下一项或剩余段时更新。');
          s.vars.r=two;emit('r=p2; p2=p2->next; delete r;','保存B项地址到r','',1);s.vars.p2=s.nodes[two].next;emit('r=p2; p2=p2->next; delete r;','先让p2前进','',1);free(two);emit('r=p2; p2=p2->next; delete r;','释放抵消的B项','',1);
        }
      }else if(ea<eb){emit('else if(p1->expn<p2->expn)','A项指数较小');attach('p1','p3->next=p1;');s.vars.p3=one;emit('p3=p1;','p3前进到A项');s.vars.p1=s.nodes[one].next;emit('p1=p1->next;','p1前进','',1);
      }else{emit('else if(p1->expn<p2->expn)','B项指数较小');attach('p2','p3->next=p2;');s.vars.p3=two;emit('p3=p2;','p3前进到B项');s.vars.p2=s.nodes[two].next;emit('p2=p2->next;','p2前进');}
    }
    emit('while(p1&&p2)','至少一侧多项式结束');s.phase=2;const rest=s.vars.p1||s.vars.p2;s.nodes[s.vars.p3].next=rest;s.output.push(...walk(rest));emit('p3->next=p1?p1:p2;','接入非空剩余段');free('BH');emit('delete Pb;','释放Pb头结点','头结点和被抵消／合并的项与保留项分别标示。');s.phase=3;finish(content.source.length,'AH');return frames;
  }
  return {build};
})();
