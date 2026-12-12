'use strict';

// Pure, reversible textbook execution states; no DOM or student-code execution.
window.SequentialListModels = (() => {
  const definitions = {
    init: {
      title: '初始化空表', name: 'InitList',
      source: ['Status InitList(SqList &L)', '{', '   L.elem=new ElemType[MAXSIZE];', '   if(!L.elem)', '      exit(OVERFLOW);', '   L.length=0;', '   return OK;', '}'],
      phases: ['申请数组', '检查分配', '表长置零', '返回成功'],
    },
    get: {
      title: '取得一个元素', name: 'GetElem',
      source: ['Status GetElem(SqList L,int i,ElemType &e)', '{', '   if (i<1||i>L.length)', '      return ERROR;', '   e=L.elem[i-1];', '   return OK;', '}'],
      phases: ['检查位置', '直接定位', '输出元素', '返回成功'],
    },
    find: {
      title: '按值查找元素', name: 'LocateElem',
      source: ['int LocateElem(SqList L,ElemType e)', '{', '   for(i=0;i< L.length;i++)', '      if(L.elem[i]==e)', '         return i+1;', '   return 0;', '}'],
      phases: ['顺序扫描', '比较元素', '返回首个位置', '查找结束'],
    },
    insert: {
      title: '插入一个元素', name: 'ListInsert',
      source: ['Status ListInsert(SqList &L,int i ,ElemType e)', '{', '   if((i<1)||(i>L.length+1))', '      return ERROR;', '   if(L.length==MAXSIZE)', '      return ERROR;', '   for(j=L.length-1;j>=i-1;j--)', '      L.elem[j+1]=L.elem[j];', '   L.elem[i-1]=e;', '   ++L.length;', '   return OK;', '}'],
      phases: ['检查位置与容量', '从后向前后移', '写入新值', '表长加一'],
    },
  };

  function build(kind, values = [], position = 3, value = 25, fail = false) {
    const frames = [];
    let state = { storage: kind === 'init' ? [] : [...values], allocated: kind !== 'init', length: kind === 'init' ? undefined : values.length,
      cursorIndex: undefined, cursorName: kind === 'find' ? 'i' : 'j', moves: 0, comparisons: 0, output: undefined, result: undefined,
      status: 'READY', phase: -1, line: 0 };
    const add = (change, title, text, condition = '') => {
      state = { ...state, copyFrom: undefined, copyTo: undefined, readIndex: undefined, writtenIndex: undefined, ...change };
      frames.push({ ...state, storage: [...state.storage], title, text, condition });
    };
    if (kind === 'init') {
      add({}, '准备构造空顺序表', '先申请数组空间，再将有效表长设为0。容量与有效元素个数是两回事。');
      add({ line: 3, phase: 0, allocated: !fail }, fail ? '模拟数组分配失败' : '数组空间已分配', fail ? '本示例模拟分配失败，elem为空；没有可用数组。' : 'L.elem指向MAXSIZE个ElemType单元。单元尚未赋值，不是有效元素。', 'MAXSIZE = 100');
      add({ line: 4, phase: 1 }, fail ? '分配失败条件成立' : '分配成功，继续初始化', fail ? '!L.elem为true，进入退出分支。' : '!L.elem为false，跳过exit语句。');
      if (fail) add({ line: 5, status: 'OVERFLOW' }, '分配失败：exit(OVERFLOW)', '按教材执行退出。本分支没有设置表长，也不会返回OK。');
      else {
        add({ line: 6, phase: 2, length: 0 }, '有效表长置为0', '空表有数组存储空间，但没有有效元素；不把100个存储单元误作100个元素。');
        add({ line: 7, phase: 3, status: 'OK', result: 'OK' }, '初始化完成：返回OK', 'L.elem已获得存储空间，L.length为0，空顺序表构造完成。');
      }
      return frames;
    }
    if (kind === 'get') {
      const valid = position >= 1 && position <= values.length;
      add({}, '准备取得第 ' + position + ' 个元素', '位置从1开始，下标从0开始。直接读取elem[i-1]，无需逐个遍历。');
      add({ line: 3, phase: 0 }, valid ? '取值位置合法' : '取值位置无效', valid ? '位置在1至L.length范围内，继续读取。' : '空表或位置越界，不读取数组，也不给输出参数e赋值。');
      if (!valid) add({ line: 4, status: 'ERROR', result: 'ERROR' }, '取值失败：返回ERROR', '顺序表保持不变，e未由本算法赋值。');
      else {
        add({ line: 5, phase: 1, readIndex: position - 1 }, '直接定位到elem[' + (position - 1) + ']', '利用数组随机存取，直接访问下标i-1；不需要循环查找。');
        add({ line: 5, phase: 2, output: values[position - 1], readIndex: position - 1 }, '把elem[' + (position - 1) + ']赋给e', '通过引用参数e输出值 ' + values[position - 1] + '，不修改原表。', 'i − 1 = ' + (position - 1));
        add({ line: 6, phase: 3, status: 'OK', result: 'OK' }, '取值完成：返回OK', '输出e = ' + values[position - 1] + '；数组和表长均不变。');
      }
      return frames;
    }
    if (kind === 'find') {
      add({}, '准备查找值 ' + value, '从下标0开始顺序比较，找到第一个相等元素立即返回位置序号；未找到返回0。');
      for (let i = 0; i <= values.length; i++) {
        add({ line: 3, phase: 0, cursorIndex: i }, i < values.length ? '检查下标i = ' + i : '循环结束：i等于表长', i < values.length ? 'i < L.length成立，可以比较这个有效单元。' : 'i < L.length不成立，不读取有效区外的单元。');
        if (i === values.length) break;
        const matched = values[i] === value;
        add({ line: 4, phase: 1, readIndex: i, comparisons: state.comparisons + 1 }, '比较 ' + values[i] + ' 与 ' + value, matched ? '值相等，即将返回该元素的位置序号。' : '值不相等，执行循环中的i++，继续检查后一个单元。', 'L.elem[' + i + '] == e 为 ' + matched);
        if (matched) {
          add({ line: 5, phase: 2, status: 'FOUND', result: i + 1, readIndex: i }, '查找成功：返回位置 ' + (i + 1), '返回i+1，不是下标i；后面的同值元素不再比较。', '返回值 = ' + (i + 1));
          return frames;
        }
      }
      add({ line: 6, phase: 3, status: 'NOT_FOUND', result: 0 }, '未找到：返回0', '已检查全部有效元素，没有匹配值。0是查找失败标记，不是数组下标。');
      return frames;
    }
    if (kind !== 'insert') throw new Error('Unknown sequential-list operation');
    const valid = position >= 1 && position <= values.length + 1;
    add({}, '准备在第 ' + position + ' 个位置插入 ' + value, '先检查位置和容量，从后向前搬移，再写入新值并增加表长。');
    add({ line: 3, phase: 0 }, valid ? '插入位置合法' : '插入位置无效', valid ? '允许位置1至L.length+1；尾后插入也合法。' : '位置超出1至L.length+1，原表不会改变。');
    if (!valid) {
      add({ line: 4, status: 'ERROR', result: 'ERROR' }, '位置越界：返回ERROR', '没有搬移元素或写入新值，数组和表长不变。'); return frames;
    }
    const full = values.length === 100;
    add({ line: 5, phase: 0 }, full ? '顺序表已满' : '仍有存储空间', full ? '当前表长100，等于教材MAXSIZE，拒绝插入。' : 'L.length小于MAXSIZE=100，继续插入。');
    if (full) {
      add({ line: 6, status: 'ERROR', result: 'ERROR' }, '满表：返回ERROR', '容量100已全部使用。本算法不扩容，也不搬移或写入。'); return frames;
    }
    for (let j = values.length - 1; j >= position - 2; j--) {
      add({ line: 7, phase: 1, cursorIndex: j }, j >= position - 1 ? '循环成立：后移下标 ' + j : '后移循环结束', j >= position - 1 ? '从后向前处理，先保存右侧元素，避免覆盖未搬移的数据。' : 'j >= i-1不成立，目标位置已腾出；保留j的最终值。', 'j = ' + j + '；j >= i−1 为 ' + (j >= position - 1));
      if (j < position - 1) break;
      state.storage[j + 1] = state.storage[j];
      add({ line: 8, phase: 1, copyFrom: j, copyTo: j + 1, moves: state.moves + 1 }, '把elem[' + j + ']复制到elem[' + (j + 1) + ']', '值向右复制一格，源单元暂时保留原值；有效表长尚未改变。');
    }
    state.storage[position - 1] = value;
    add({ line: 9, phase: 2, writtenIndex: position - 1 }, '写入新元素 ' + value, '把e放入位置i对应的elem[i-1]。原有元素的相对顺序保持不变。');
    add({ line: 10, phase: 3, length: values.length + 1 }, '有效表长加1', '执行++L.length，新增单元纳入有效区。');
    add({ line: 11, phase: 3, status: 'OK', result: 'OK' }, '插入完成：返回OK', '插入后的顺序为 ' + state.storage.slice(0, state.length).join(' → ') + '。');
    return frames;
  }
  return { definitions, build };
})();
