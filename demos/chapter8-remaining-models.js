'use strict';
(function(root){
 const old=root.SortModels.build,clone=o=>JSON.parse(JSON.stringify(o));
 root.SortModels.build=function(id,input){
 if(id==='8.1')return old(id,input);
 if(id==='8.5'){let active=false,count=0;return old(id,input).map(f=>{if(f.event==='pivot-save')active=true;if(f.event==='pivot-place')active=false;f.visible=f.r.map(clone);if(!active)f.visible[0]=null;else if(f.hole!==null)f.visible[f.hole]=null;else if(f.event==='pivot-save')f.visible[f.move.from]=null;if(['high-test','low-test'].includes(f.event)&&f.compare.length)count++;f.comparisons=count;f.orderedOrigins=f.sorted.map(i=>f.r[i].origin);f.tempName='枢轴';f.pointers={low:f.low,high:f.high};return f;});}
 const raw=String(input.values??'').trim(),limit=id==='8.3'?10:8;
 if(/^[,，]|[,，]$|[,，]\s*[,，]/.test(raw))throw Error('分隔符之间需要填写整数。');
 const values=raw?raw.split(/[,，\s]+/).map(s=>{if(!/^[-+]?\d+$/.test(s)||+s<-99||+s>999)throw Error('请输入-99至999的整数。');return +s;}):[];
 if(values.length>limit)throw Error('最多输入'+limit+'个整数。');
 const source=root.SortContent[id].source,frames=[],s={id,n:values.length,r:[null,...values.map((key,i)=>({key,origin:i+1}))],visible:[null,...values.map((key,i)=>({key,origin:i+1}))],orderedOrigins:[],compare:[],move:null,comparisons:0,prefix:0,i:null,j:null,pointers:{},activeFunction:root.SortContent[id].function,tempName:['8.2','8.3'].includes(id)?'r[0] · 暂存':'暂存记录',heapSize:values.length};
 function emit(event,statement,title,detail='',phase=0){s.event=event;s.line=statement?source.findIndex(row=>row.trim()===statement)+1:0;if(statement&&!s.line)throw Error('找不到教材语句：'+statement);s.title=title;s.text=detail;s.phase=phase;s.status=event==='done'?'DONE':'RUNNING';s.pointers=event==='done'?{}:Object.fromEntries((s.activeFunction==='HeapAdjust'?['s','j']:['i','j','k','low','high',...(id==='8.2'?['m']:[])]).filter(k=>s[k]!=null).map(k=>[k,s[k]]));frames.push(clone(s));s.move=null;s.compare=[];}
 function move(a,b,stmt,title){const rec=clone(a===0?s.temp:s.r[a]);if(b===0){s.temp=rec;if(['8.2','8.3'].includes(id))s.r[0]=rec;}else s.r[b]=rec;if(a!==b){s.visible[b]=rec;s.visible[a]=null;s.move={from:a,to:b};}emit('move',stmt,title,'整条记录平移，原位置留空。',1);}
 function compare(a,b,stmt,title){s.compare=[a,b];s.comparisons++;emit('compare',stmt,title,'淡紫色表示当前参与关键字比较的记录。',0);}
 function mark(i){if(s.r[i]&&!s.orderedOrigins.includes(s.r[i].origin))s.orderedOrigins.push(s.r[i].origin);}
 function swap(a,b,stmt){s.tempName='t · 暂存';move(a,0,stmt,'暂存第一条记录');move(b,a,stmt,'第二条记录移入空位');move(0,b,stmt,'暂存记录移入空位');}
 if(id==='8.2'&&s.n)mark(1);
 emit('ready',null,'准备'+root.SortContent[id].title,'黄色为未处理记录，绿色为已完成部分，淡紫色为比较记录。');
 if(id==='8.2'){
 if(s.n)mark(1);
 for(s.i=2;s.i<=s.n;s.i++){
 emit('outer','for(i=2;i<=L.length;++i)','i 指向第 '+s.i+' 条记录','先定位待插记录，下一步再移入监视哨。');
 move(s.i,0,'L.r[0]=L.r[i];','暂存待插记录');s.low=1;s.high=s.i-1;emit('bounds','low=1;high=i-1;','设置折半查找范围');
 while(s.low<=s.high){s.m=Math.floor((s.low+s.high)/2);emit('middle','m=(low+high)/2;','取中间位置 '+s.m);compare(0,s.m,'if(L.r[0].key<L.r[m].key) high=m-1;','比较待插记录与中间记录');if(s.temp.key<s.r[s.m].key){s.high=s.m-1;emit('left','if(L.r[0].key<L.r[m].key) high=m-1;','缩小到左半区');}else{s.low=s.m+1;emit('right','else low=m+1;','缩小到右半区','相等时向右查找，保持稳定性。');}}
 for(s.j=s.i-1;s.j>=s.high+1;--s.j)move(s.j,s.j+1,'for(j=i-1;j>=high+1;--j) L.r[j+1]=L.r[j];','有序记录后移');move(0,s.high+1,'L.r[high+1]=L.r[0];','插入有序前缀');mark(s.high+1);s.prefix=s.i;emit('pass',null,'本趟插入完成','有序记录移动后仍保持绿色。',2);
 }
 }else if(id==='8.3'){
 const parts=String(input.gaps??'5,3,1').trim().split(/[,，\s]+/);if(parts.some(x=>!/^\d+$/.test(x)||+x<1)||parts.length>20||+parts.at(-1)!==1||parts.some((x,i)=>i&&+parts[i-1]<=+x))throw Error('增量须为严格递减的正整数，且以1结束。');
 for(const dk of parts.map(Number)){s.dk=dk;s.orderedOrigins=[];if(dk===1&&s.n)mark(1);emit('gap','ShellInsert(L,dt[k]);','增量 dk = '+dk,'同余下标属于同一组。');
 for(s.i=dk+1;s.i<=s.n;++s.i){compare(s.i,s.i-dk,'if(L.r[i].key<L.r[i-dk].key)','比较同组相邻记录');if(s.r[s.i].key<s.r[s.i-dk].key){move(s.i,0,'L.r[0]=L.r[i];','暂存同组待插记录');s.j=s.i-dk;while(s.j>0){compare(0,s.j,'for(j=i-dk; j>0&&L.r[0].key<L.r[j].key;j-=dk)','向前比较同组记录');if(s.temp.key>=s.r[s.j].key)break;move(s.j,s.j+dk,'L.r[j+dk]=L.r[j];','同组记录后移');s.j-=dk;}move(0,s.j+dk,'L.r[j+dk]=L.r[0];','插入同组空位');if(dk===1)mark(s.j+dk);}if(dk===1)for(let z=1;z<=s.i;z++)mark(z);}
 emit('pass',null,'增量 '+dk+' 的一趟完成',dk===1?'整个表已有序。':'各组有序，整个表尚未保证有序。',2);}
 }else if(id==='8.4'){
 s.m=s.n-1;s.flag=1;emit('init','m=L.length-1;flag=1;','初始化冒泡范围');while(s.m>0&&s.flag===1){s.flag=0;emit('flag','flag=0;','开始一趟冒泡');for(s.j=1;s.j<=s.m;s.j++){compare(s.j,s.j+1,'if(L.r[j].key>L.r[j+1].key)','比较相邻记录');if(s.r[s.j].key>s.r[s.j+1].key){s.flag=1;emit('flag','flag=1;','本趟发生交换');swap(s.j,s.j+1,'t=L.r[j]; L.r[j]=L.r[j+1]; L.r[j+1]=t;');}}mark(s.m+1);--s.m;emit('pass','--m;','最大记录已定位','下一趟不再比较绿色后缀。',2);}
 }else if(id==='8.6'){
 for(s.i=1;s.i<s.n;s.i++){s.k=s.i;emit('minimum','k=i;','设置当前最小记录');for(s.j=s.i+1;s.j<=s.n;s.j++){compare(s.j,s.k,'if(L.r[j].key<L.r[k].key) k=j;','查找未处理部分的最小值');if(s.r[s.j].key<s.r[s.k].key){s.k=s.j;emit('minimum','if(L.r[j].key<L.r[k].key) k=j;','更新最小值位置');}}if(s.k!==s.i)swap(s.i,s.k,'{t=L.r[i]; L.r[i]=L.r[k]; L.r[k]=t;}');mark(s.i);emit('pass',null,'本趟最小值已定位','绿色为已定位的有序前缀。',2);}
 }else{
 function adjust(start,end){const saved={s:s.s,j:s.j,m:s.m,activeFunction:s.activeFunction};s.activeFunction='HeapAdjust';s.s=start;s.m=end;s.tempName='rc · 暂存';move(start,0,'rc=L.r[s];','暂存子堆根记录');for(s.j=2*s.s;s.j<=end;s.j*=2){if(s.j<end){compare(s.j,s.j+1,'if(j<m&&L.r[j].key<L.r[j+1].key) ++j;','选择较大的孩子');if(s.r[s.j].key<s.r[s.j+1].key){s.j++;emit('child','if(j<m&&L.r[j].key<L.r[j+1].key) ++j;','选中右孩子');}}compare(0,s.j,'if(rc.key>=L.r[j].key) break;','比较暂存根与较大孩子');if(s.temp.key>=s.r[s.j].key)break;const next=s.j;move(next,s.s,'L.r[s]=L.r[j];s=j;','较大孩子上移');s.s=next;emit('root','L.r[s]=L.r[j];s=j;','继续筛选下一层');}move(0,s.s,'L.r[s]=rc;','暂存根落入合适位置');Object.assign(s,saved);}
 function heap(){emit('heap','n=L.length;','读取堆的结点数');for(s.i=Math.floor(s.n/2);s.i>0;s.i--){emit('call','HeapAdjust(L,i,n);','调整以 '+s.i+' 为根的子堆');adjust(s.i,s.n);}}
 if(id==='8.7'){const a=Number(input.s??1),b=Number(input.m??s.n);if(!Number.isInteger(a)||!Number.isInteger(b)||a<1||a>b||b>s.n)throw Error('请输入合法范围：1≤s≤m≤length。');for(let p=a+1;p<=b;p++)for(const child of [p*2,p*2+1])if(child<=b&&s.r[p].key<s.r[child].key)throw Error('s之后各结点须先满足大根堆序，请调整输入。');s.heapSize=b;adjust(a,b);for(let p=a;p<=b;p++){let ancestor=p;while(ancestor>a)ancestor=Math.floor(ancestor/2);if(ancestor===a)mark(p);}}
 else{heap();if(id==='8.9'){for(s.i=s.n;s.i>1;s.i--){s.tempName='x · 暂存';move(1,0,'x=L.r[1];','暂存堆顶最大记录');move(s.i,1,'L.r[1]=L.r[i];','堆尾记录移到根');move(0,s.i,'L.r[i]=x;','最大记录进入有序后缀');mark(s.i);s.heapSize=s.i-1;emit('call','HeapAdjust(L,1,i-1);','重新调整有效堆');adjust(1,s.i-1);}}}
 }
 if(id!=='8.7')for(let p=1;p<=s.n;p++)mark(p);s.compare=[];s.pointers={};emit('done',null,root.SortContent[id].title+'完成',id==='8.8'?'已经建立大根堆；堆序不等于线性有序。':id==='8.7'?'指定子堆调整完成，范围外记录保持不变。':'记录已按关键字非递减排列。',2);return frames;
 };
 const buildFrames=root.SortModels.build;
 const pointers=f=>f.pointers??{i:f.i,j:f.j};
 root.SortModels.build=function(id,input){
  const result=[];
  for(const frame of buildFrames(id,input)){
   const previous=result.at(-1);
   if(previous&&frame.move&&frame.move.from!==frame.move.to&&JSON.stringify(pointers(previous))!==JSON.stringify(pointers(frame))){
    const position=clone(previous);
    position.visible=clone(previous.visible??root.SortModels.visibleInsertionRecords(previous));
    position.pointers=clone(pointers(frame));
    for(const key of ['i','j','k','low','high','m','s','activeFunction','tempName'])if(key in frame)position[key]=frame[key];
    position.event='pointer-position';position.move=null;position.compare=[];position.line=frame.line;
    position.title='先定位指针';position.text='指针先到达当前位置，下一步再移动记录。';position.status='RUNNING';
    result.push(position);
   }
   result.push(frame);
  }
  return result;
 };
})(typeof window==='undefined'?globalThis:window);
