'use strict';
(function(root){
 const clone=o=>JSON.parse(JSON.stringify(o));
 function parseValues(value){
  const raw=String(value??'').trim();if(!raw)return [];
  if(/^[,，]|[,，]$|[,，]\s*[,，]/.test(raw))throw Error('分隔符之间需要填写整数。');
  const parts=raw.split(/[,，\s]+/);if(parts.length>8||parts.some(s=>!/^[-+]?\d+$/.test(s)||Number(s)<-99||Number(s)>999))throw Error('请输入最多8个整数，范围-99至999。');return parts.map(Number);
 }
 function build(id,input){
  if(!['8.1','8.5'].includes(id))throw Error('未知排序算法');
  const values=parseValues(input.values),source=root.SortContent[id].source,frames=[],nodes=[],calls=[];
  const state={id,n:values.length,r:[null,...values.map((key,i)=>({key,origin:i+1}))],i:null,j:null,low:null,high:null,pivotkey:null,pivotloc:null,hole:null,move:null,compare:[],sorted:[],prefix:Math.min(1,values.length),activeCall:null,callTree:calls};
  const line=s=>{const i=source.findIndex(row=>row.trim()===s);if(i<0)throw Error('Source line not found: '+s);return i+1;};
  state.comparisons=0;state.orderedOrigins=values.length?[1]:[];
  function emit(event,statement,title,text,phase=0){if(id==='8.1'){if(event==='compare'||event==='scan')state.comparisons++;if(event==='insert')state.orderedOrigins.push(state.r[state.move.to].origin);if(event==='pass'||event==='done')state.orderedOrigins=[...new Set([...state.orderedOrigins,...state.r.slice(1,state.prefix+1).map(r=>r.origin)])];}state.event=event;state.line=statement?line(statement):0;state.title=title;state.text=text;state.phase=phase;state.status=event==='done'?'DONE':'RUNNING';frames.push(clone(state));state.move=null;state.compare=[];}
  function copy(from,to,event,statement,title,text){state.r[to]=clone(state.r[from]);state.move={from,to};emit(event,statement,title,text,1);}
  emit('ready',null,'准备'+root.SortContent[id].title,'r[1..length]为有效记录，r[0]待赋值。');
  if(id==='8.1'){
   for(state.i=2;state.i<=state.n;state.i++){
    emit('outer','for(i=2;i<=L.length;++i)','处理第'+state.i+'条记录','前'+(state.i-1)+'条记录已有序。');
    state.compare=[state.i,state.i-1];const needs=state.r[state.i].key<state.r[state.i-1].key;
    emit('compare','if(L.r[i].key<L.r[i-1].key)',needs?'需要插入有序前缀':'当前记录无需移动',needs?'严格小于前一关键字，先暂存记录。':'大于或等于前一关键字，保留原位置。');
    if(needs){
     copy(state.i,0,'save','L.r[0]=L.r[i];','保存到监视哨','后续覆盖数组时，原记录仍保存在r[0]。');state.hole=state.i-1;
     copy(state.i-1,state.i,'shift-first','L.r[i]=L.r[i-1];','前一记录后移','整条记录向后复制一格。');
     state.j=state.i-2;
     while(true){
      state.compare=[0,state.j];const smaller=state.r[0].key<state.r[state.j].key;
      emit('scan','for(j=i-2; L.r[0].key<L.r[j].key; --j)',smaller?'继续向前比较':'已找到插入位置',state.j===0?'与监视哨自身比较，严格小于为假。':smaller?'当前关键字较大，需要后移。':'将在j+1写回待插记录。',1);
      if(!smaller)break;
      state.hole=state.j;copy(state.j,state.j+1,'shift','L.r[j+1]=L.r[j];','记录后移','从j复制到j+1；原单元待回填。');--state.j;
     }
     state.hole=null;copy(0,state.j+1,'insert','L.r[j+1]=L.r[0];','插入到下标'+(state.j+1),'相等记录不越过，原有次序保持不变。');
    }
    state.prefix=state.i;emit('pass',null,'本趟插入结束','前'+state.prefix+'条记录已有序。',2);
   }
   emit('loop-end','for(i=2;i<=L.length;++i)','全部记录处理完毕','i超过表长，不再访问数组。',2);
  }else{
   emit('entry','QSort(L,1,L.length);','调用QSort(1,'+state.n+')','入口对整个有效记录区间排序。');
   function qsort(lo,hi,key){
    const node={id:key,left:null,right:null};nodes.push(node);
    const call={key,node:key,label:`QSort(${lo},${hi})`,rows:lo<hi?['Partition(L,low,high);','QSort(左子表);','QSort(右子表);']:['low >= high;','直接返回;',''],activeRow:0,stage:'进入调用',returned:false,lo,hi,pivotloc:null};calls.push(call);state.activeCall=key;state.low=lo;state.high=hi;state.pivotloc=null;state.pivotkey=null;state.hole=null;
    emit('enter','if(low<high){',`检查区间[${lo},${hi}]`,lo<hi?'区间长度大于1，进行划分。':lo===hi?'单条记录，直接返回。':'空区间，直接返回。');
    if(lo<hi){
     call.stage='划分区间';emit('partition-call','pivotloc=Partition(L, low, high);','调用Partition','选取当前区间第一条记录为枢轴。',1);
     copy(lo,0,'pivot-save','L.r[0]=L.r[low];','暂存枢轴记录','r[0]保存整个枢轴记录。');
     state.hole=lo;state.pivotkey=state.r[lo].key;emit('pivot-key','pivotkey=L.r[low].key;','枢轴关键字='+state.pivotkey,'pivotkey保存关键字，r[0]保存记录。',1);
     while(true){
      emit('partition-test','while(low<high)',state.low<state.high?'两端尚未相遇':'low与high相遇','从高端和低端交替扫描。',1);if(state.low>=state.high)break;
      while(true){
       const advance=state.low<state.high&&state.r[state.high].key>=state.pivotkey;state.compare=state.low<state.high?[0,state.high]:[];
       emit('high-test','while(low<high&&L.r[high].key>=pivotkey) --high;',advance?'high继续左移':'高端扫描停止',advance?'当前关键字不小于枢轴。':'遇到较小记录或两端已经相遇。',1);if(!advance)break;
       --state.high;emit('high-move','while(low<high&&L.r[high].key>=pivotkey) --high;','--high','向左移动一个下标。',1);
      }
      if(state.low!==state.high)state.hole=state.high;
      copy(state.high,state.low,'copy-low','L.r[low]=L.r[high];','记录复制到低端',state.low===state.high?'两端相遇，教材本句仍执行自复制。':'较小记录填入低端；高端待回填。');
      while(true){
       const advance=state.low<state.high&&state.r[state.low].key<=state.pivotkey;state.compare=state.low<state.high?[0,state.low]:[];
       emit('low-test','while(low<high&&L.r[low].key<=pivotkey) ++low;',advance?'low继续右移':'低端扫描停止',advance?'当前关键字不大于枢轴。':'遇到较大记录或两端已经相遇。',1);if(!advance)break;
       ++state.low;emit('low-move','while(low<high&&L.r[low].key<=pivotkey) ++low;','++low','向右移动一个下标。',1);
      }
      if(state.low!==state.high)state.hole=state.low;
      copy(state.low,state.high,'copy-high','L.r[high]=L.r[low];','记录复制到高端',state.low===state.high?'两端相遇，教材本句仍执行自复制。':'较大记录填入高端；低端待回填。');
     }
     state.hole=null;copy(0,state.low,'pivot-place','L.r[low]=L.r[0];','枢轴记录到位','暂存记录写回两端相遇的位置。');
     const p=state.low;state.sorted.push(p);state.pivotloc=p;call.pivotloc=p;call.rows[0]='pivotloc = '+p+';';
     emit('partition-return','return low;','返回枢轴位置'+p,'左侧关键字不大于枢轴，右侧不小于枢轴。',1);
     state.low=lo;state.high=hi;call.activeRow=1;call.stage='等待左子表';emit('left-call','QSort(L, low, pivotloc-1);','递归左子表',`保留本层区间[${lo},${hi}]及pivotloc=${p}。`);node.left=key+'L';qsort(lo,p-1,node.left);
     state.activeCall=key;state.low=lo;state.high=hi;state.pivotloc=p;state.pivotkey=null;call.activeRow=2;call.stage='等待右子表';
     emit('right-call','QSort(L, pivotloc+1, high);','递归右子表',`恢复本层pivotloc=${p}，从${p+1}开始。`);node.right=key+'R';qsort(p+1,hi,node.right);
    }else if(lo===hi)state.sorted.push(lo);
    state.activeCall=key;state.low=lo;state.high=hi;state.pivotloc=call.pivotloc;state.pivotkey=null;call.returned=true;call.stage='已返回';state.returnedCall=key;
    emit('return',null,`返回区间[${lo},${hi}]`,'当前子表处理结束，恢复上一层。',2);
   }
   qsort(1,state.n,'root');state.activeCall=null;state.low=null;state.high=null;state.pivotloc=null;
  }
  state.hole=null;state.prefix=state.n;state.sorted=Array.from({length:state.n},(_,i)=>i+1);emit('done',null,root.SortContent[id].title+'完成',state.n?'记录已按关键字非递减排列。':'空表，无需移动记录。',2);
  const tree={root:'root',nodes};for(const f of frames){f.tree=tree;f.callStyle={leafStop:true,rows:3,leftRow:1,rightRow:2};}
  return frames;
 }
 function visibleInsertionRecords(frame){
  const temporaryInUse=['save','shift-first','scan','shift'].includes(frame.event);
  const vacant=frame.event==='save'?frame.i:frame.hole;
  return frame.r.map((record,index)=>index===vacant||index===0&&!temporaryInUse?null:record);
 }
 root.SortModels={parseValues,build,visibleInsertionRecords};
})(typeof window==='undefined'?globalThis:window);
