'use strict';

const $ = id => document.getElementById(id);
const kind = document.body.dataset.demo;
const creating = kind.endsWith('create');
const configs = {
  get: {
    title: '单链表 · 按位置取值', name: 'GetElem', target: '取值位置 i', value: 3,
    phases: ['初始化 p 与 j', '按位置查找', '检查位置', '取值并返回'],
    code: ['Status GetElem(LinkList L,int i,ElemType &e)', '{', '   p=L->next;j=1;', '   while(p&&j<i)', '   {', '      p=p->next;', '      ++j;', '   }', '   if(!p||j>i)', '      return ERROR;', '   e=p->data;', '   return OK;', '}'],
    examples: ['取首元', '取末尾', '位置越界', '空链表'],
  },
  find: {
    title: '单链表 · 按值查找', name: 'LocateElem', target: '查找值 e', value: 30,
    phases: ['指向首元结点', '比较并前进', '返回节点地址'],
    code: ['LNode *LocateElem(LinkList L,ElemType e)', '{', '   p=L->next;', '   while(p && p->data!=e)', '      p=p->next;', '   return p;', '}'],
    examples: ['查找首元', '查找末尾', '重复值', '查找不到'],
  },
  'head-create': {
    title: '单链表 · 前插法创建', name: 'CreateList_H',
    phases: ['创建空表', '检查循环', '申请并读入', '插入头部', '循环结束'],
    code: ['void CreateList_H(LinkList &L,int n)', '{', '   L=new LNode;', '   L->next=NULL;', '   for(i=0;i<n;++i)', '   {', '      p=new LNode;', '      cin>>p->data;', '      p->next=L->next;L->next=p;', '   }', '}'],
    examples: ['逆位序读入', '正序读入', '单个元素', '零个元素'],
  },
  'tail-create': {
    title: '单链表 · 后插法创建', name: 'CreateList_R',
    phases: ['创建空表', '检查循环', '申请并读入', '连接尾部', '移动尾指针', '循环结束'],
    code: ['void CreateList_R(LinkList &L,int n)', '{', '   L=new LNode;', '   L->next=NULL;', '   r=L;', '   for(i=0;i<n;++i)', '   {', '      p=new LNode;', '      cin>>p->data;', '      p->next=NULL; r->next=p;', '      r=p;', '   }', '}'],
    examples: ['正序读入', '重复值', '单个元素', '零个元素'],
  },
};
const config = configs[kind];
document.body.classList.toggle('creation-demo', creating);
document.body.style.setProperty('--exercise-code-lines', config.code.length);
const escapeHTML = value => String(value).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const copyrightFooter = document.querySelector('.animation-copyright')?.outerHTML ?? '';
document.body.innerHTML = `
<main class="app" id="app">
  <header class="top"><div class="brand"><div class="mark" aria-hidden="true">→</div><h1>${config.title}</h1></div><div class="practice-entry"><span id="practiceProgress" role="status">已完成 0/4</span><button type="button" class="primary" id="startPractice" disabled>开始练习 →</button></div></header>
  <form class="settings" id="settings">
    <div class="field wide"><label for="values">${creating ? '读入顺序' : '链表数据'} <span class="input-hint" id="valuesHint">最多六个数字</span></label><input id="values" value="${kind === 'head-create' ? '50, 40, 30, 20, 10' : '10, 20, 30, 40, 50'}" aria-describedby="valuesHint" autocomplete="off" spellcheck="false"></div>
    ${creating ? '' : `<div class="field"><label for="target">${config.target}</label><input type="number" id="target" value="${config.value}" step="1"></div>`}
    <button type="submit" class="primary">应用数据</button><div class="examples" aria-label="快捷示例">${config.examples.map((name, n) => `<button type="button" data-example="${n}">${name}</button>`).join('')}</div><div class="validation" id="validation" role="alert"></div>
  </form>
  <div class="workspace"><section class="left" aria-label="动画和讲解"><div class="panel">
    <div class="panelhead"><span class="paneltitle" id="diagramHeading"></span><span class="subtle"></span></div>
    <div class="stage-scroll" id="stageScroll"><svg class="stage" id="stage" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="diagramTitle diagramDesc"></svg></div>
    <div class="legend"><span><i class="dot"></i>p：${creating ? '新节点' : '当前节点'}</span>${kind === 'tail-create' ? '<span><i class="dot r-dot"></i>r：尾指针</span>' : '<span><i class="dot q"></i>?：尚未赋值</span>'}<span><i class="dot link"></i>${creating ? '本步更新的连接' : '找到的节点'}</span></div>
    </div><div class="panel explain" id="explain" role="status" aria-live="polite" aria-atomic="true"><div class="explain-top"><span class="step-tag" id="stepTag">READY</span><h2 id="explainTitle"></h2></div><p id="explainText"></p><div class="condition" id="condition"></div></div>
    </section><aside class="code-panel" aria-label="C++ 代码逐行执行"><header class="code-panel-heading"><span class="window-dots" aria-hidden="true"><i></i><i></i><i></i></span><span class="code-window-name">${config.name} <span>· C/C++</span></span><span class="code-window-label">代码</span></header><div class="code-panel-body"><div class="code" id="code"></div></div></aside>
  </div>
  <section class="panel controls" aria-label="播放控制"><div class="playback"><button type="button" id="reset" title="重新开始（R）" aria-label="重新开始">↺ 重置</button><button type="button" id="prev" title="上一步（左方向键）">上一步</button><button type="button" id="play" class="primary" title="播放 / 暂停（空格）">▶ 自动播放</button><button type="button" id="next" title="下一步（右方向键）">下一步</button></div><div class="progress"><label for="timeline" class="sr-only">执行进度</label><input type="range" id="timeline" min="0" max="1" value="0" step="1"><span id="stepCount"></span></div><label class="speed" for="speed">速度<select id="speed"><option value="2600">慢速</option><option value="1600" selected>标准</option><option value="900">快速</option></select></label></section>
  <nav class="flow" aria-label="算法阶段">${config.phases.map((name, n) => `<span class="phase" data-phase="${n}">${String(n + 1).padStart(2, '0')} ${name}</span>`).join('')}</nav>
  ${copyrightFooter}
</main>`;
config.code.forEach((line, n) => {
  const row = document.createElement('div'); row.className = 'code-row'; row.dataset.line = n + 1;
  const colored = escapeHTML(line).replace(/\b(Status|LinkList|ElemType|LNode|int|void|while|for|if|return|new|cin|GetElem|LocateElem|CreateList_H|CreateList_R|NULL|ERROR|OK|\d+)\b/g, token => {
    const c = /^(Status|LinkList|ElemType|LNode|int|void)$/.test(token) ? 'type' : /^(while|for|if|return|new)$/.test(token) ? 'keyword' : /^(NULL|ERROR|OK)$/.test(token) ? 'constant' : /^\d+$/.test(token) ? 'number' : 'function';
    return '<span class="syntax-' + c + '">' + token + '</span>';
  });
  row.innerHTML = '<code class="syntax-code">' + colored + '</code>'; $('code').appendChild(row);
});

const lineNumber = statement => config.code.findIndex(line => line.replace(/\s/g, '') === statement.replace(/\s/g, '')) + 1;
function buildFrames(values, target) {
  const frames = [];
  const state = { nodes: {}, order: [], head: !creating, headNext: creating ? undefined : values.length ? 'n1' : null, p: undefined, r: undefined, j: undefined, i: undefined, read: 0, pending: null, output: undefined, matched: null, returned: undefined, status: '待执行', phase: -1, line: 0, changedEdge: null };
  if (!creating) values.forEach((data, n) => { state.nodes['n' + (n + 1)] = { data, next: n < values.length - 1 ? 'n' + (n + 2) : null }; state.order.push('n' + (n + 1)); });
  const add = (changes, title, text, condition = '') => {
    Object.assign(state, { changedEdge: null }, changes);
    frames.push({ ...state, nodes: Object.fromEntries(Object.entries(state.nodes).map(([id, node]) => [id, { ...node }])), order: [...state.order], title, text, condition });
  };
  const at = statement => ({ line: lineNumber(statement) });
  const output = () => state.order.map(id => state.nodes[id].data).join(' → ') + (state.order.length ? ' → NULL' : 'NULL');
  if (kind === 'get') {
    add({}, '准备按位置取值', '从首元结点开始计数，头结点不计入数据位置。', '取值位置 i = ' + target);
    add({ ...at('p=L->next;j=1;'), p: state.headNext, j: 1, phase: 0, status: '执行中' }, '初始化：p 指向首元结点，j=1', values.length ? 'p 指向第 1 个数据节点。输出参数 e 尚未被本算法赋值。' : '当前为空表，L->next 为 NULL，所以 p 为 NULL；j 仍初始化为 1。');
    while (true) {
      const move = state.p !== null && state.j < target;
      add({ ...at('while(p&&j<i)'), phase: 1 }, move ? '循环条件成立：继续前进' : '停止查找，检查位置', state.p === null ? 'p 为 NULL，&& 短路，不再求值 j<i。' : 'p 非空；j<i 为 ' + (state.j < target) + '。', 'j = ' + state.j + '；i = ' + target);
      if (!move) break;
      add({ ...at('p=p->next;'), p: state.nodes[state.p].next }, 'p 移动到后继', '先执行 p=p->next。此时 j 还没有加 1。');
      add({ ...at('++j;'), j: state.j + 1 }, '计数器 j 加 1', '执行 ++j，计数与本次前进同步。', 'j = ' + (state.j + 1));
    }
    if (state.p === null || state.j > target) {
      add({ ...at('return ERROR;'), status: 'ERROR', phase: 2, returned: 'ERROR' }, '取值失败：返回 ERROR', '位置必须在 1 到 ' + values.length + ' 之间。本次没有给输出参数 e 赋值。', state.p === null ? '!p 为 true，|| 短路。' : 'j>i 为 true。');
    } else {
      add({ ...at('if(!p||j>i)'), phase: 2 }, '位置合法', 'p 非空且 j=i，可以读取当前节点。');
      add({ ...at('e=p->data;'), phase: 3, output: state.nodes[state.p].data, matched: state.p }, '将当前节点的数据写入 e', '执行 e=p->data，通过引用参数 e 返回第 ' + target + ' 个元素的值。', 'e = ' + state.nodes[state.p].data);
      add({ ...at('return OK;'), status: 'OK', returned: 'OK' }, '取值成功：返回 OK', '链表及其所有连接保持不变。', '结果：e = ' + state.output + '；返回 OK。');
    }
  } else if (kind === 'find') {
    add({}, '准备按值查找 ' + target, '逐个比较数据域，返回首个匹配节点的地址；找不到时返回 NULL。');
    add({ ...at('p=L->next;'), p: state.headNext, phase: 0, status: '执行中' }, 'p 指向首元结点', values.length ? '从第一个数据节点开始查找。' : '空链表没有首元结点，p 为 NULL。');
    while (true) {
      const move = state.p !== null && state.nodes[state.p].data !== target;
      add({ ...at('while(p && p->data!=e)'), phase: 1 }, move ? '当前值不匹配：继续查找' : state.p === null ? '已到达 NULL，停止查找' : '找到第一个匹配节点', state.p === null ? 'p 为 NULL，&& 短路，不会访问 p->data。' : 'p->data = ' + state.nodes[state.p].data + '，目标 e = ' + target + '。', 'p && p->data!=e 为 ' + move);
      if (!move) break;
      add({ ...at('p=p->next;'), p: state.nodes[state.p].next }, 'p 沿 next 前进', '继续检查后面的节点。');
    }
    add({ ...at('return p;'), phase: 2, matched: state.p, returned: state.p, status: state.p === null ? '未找到' : '找到' }, state.p === null ? '查找结束：返回 NULL' : '查找成功：返回节点地址 p', state.p === null ? '链表中不存在该值。' : '返回第 ' + (state.order.indexOf(state.p) + 1) + ' 个数据节点的地址；不是直接返回数据值。', state.p === null ? '返回 NULL。' : '首个匹配节点的数据值为 ' + target + '。');
  } else {
    const headInsertion = kind === 'head-create';
    add({}, '准备' + (headInsertion ? '前插法' : '后插法') + '创建', '输入框中的数字按从左到右的顺序依次读入，n 由数字个数确定。', 'n = ' + values.length);
    add({ ...at('L=new LNode;'), head: true, phase: 0, status: '执行中' }, '创建头结点', 'L 指向新头结点，next 尚未赋值，用问号表示。');
    add({ ...at('L->next=NULL;'), headNext: null }, '头结点的 next 置空', '先建立一个有头结点、没有数据节点的空表。');
    if (!headInsertion) add({ ...at('r=L;'), r: 'head' }, '尾指针 r 指向头结点', '当前没有数据节点，所以 r=L。');
    const loop = 'for(i=0;i<n;++i)';
    for (let i = 0; i <= values.length; i++) {
      add({ ...at(loop), i, phase: 1 }, i < values.length ? '检查循环：i<n 成立' : '检查循环：i<n 不成立', i === 0 ? '循环从 i=0 开始，n 为读入数字个数。' : '执行循环头中的 ++i 后，再判断 i<n。', 'i = ' + i + '；n = ' + values.length);
      if (i === values.length) break;
      const id = 'n' + (i + 1); state.nodes[id] = { data: undefined, next: undefined };
      add({ ...at('p=new LNode;'), p: id, pending: id, phase: 2 }, '为第 ' + (i + 1) + ' 次读入申请新节点', 'p 指向新节点，data 和 next 都尚未赋值，用问号表示。');
      state.nodes[id].data = values[i];
      add({ ...at('cin>>p->data;'), read: i + 1 }, '读入 ' + values[i] + '，写入 p->data', '这是输入序列中的第 ' + (i + 1) + ' 个数字，next 还未赋值。');
      if (headInsertion) {
        state.nodes[id].next = state.headNext;
        add({ ...at('p->next=L->next;L->next=p;'), phase: 3, changedEdge: id }, '先让新节点连接原首元结点', '执行本行第一条语句 p->next=L->next；头结点的 next 还没有改变。');
        state.headNext = id; state.order.unshift(id);
        add({ pending: null, changedEdge: 'head' }, '再让头结点连接新节点', '执行本行第二条语句 L->next=p。新节点成为首元结点，原有节点保持连通。', '当前链表：' + output());
      } else {
        state.nodes[id].next = null;
        add({ ...at('p->next=NULL; r->next=p;'), phase: 3, changedEdge: id }, '先将新节点的 next 置空', '执行本行第一条语句 p->next=NULL，原链表还没有连接新节点。');
        const oldTail = state.r;
        if (oldTail === 'head') state.headNext = id; else state.nodes[oldTail].next = id;
        state.order.push(id);
        add({ pending: null, changedEdge: oldTail }, '再把新节点接到尾部', '执行本行第二条语句 r->next=p。此时 r 仍指向原尾结点。');
        add({ ...at('r=p;'), r: id, phase: 4 }, 'r 移到新的尾结点', '执行 r=p，为下一次尾插保留正确的尾指针。', '当前链表：' + output());
      }
    }
    add({ line: config.code.length, phase: config.phases.length - 1, status: '完成' }, '创建完成：函数结束', headInsertion ? '每次插到头部，因此结果与实际读入顺序相反。教材约定逆位序读入。' : '每次接到尾部，因此结果与实际读入顺序一致。', '结果：' + output());
  }
  return frames;
}

let values = [], target = config.value, frames = [], cursor = 0, timer = null, playing = false;
const NS = 'http://www.w3.org/2000/svg', W = 90, H = 54, Y = 142;
const x = rank => 36 + rank * 133;
let groups = {}, edgeGroups = {}, pointers = {}, nullLabel, beforeHead, iMarker, jMarker, queue, outputLabel;
function svg(tag, attrs = {}, parent = $('stage')) {
  const node = document.createElementNS(NS, tag); Object.entries(attrs).forEach(([key, value]) => node.setAttribute(key, value)); parent.appendChild(node); return node;
}
function label(text, attrs, parent) { const node = svg('text', attrs, parent); node.textContent = text; return node; }
function visible(node, show) { node.setAttribute('opacity', show ? 1 : 0); node.setAttribute('aria-hidden', String(!show)); }
function createDiagram() {
  const stage = $('stage'); stage.replaceChildren(); groups = {}; edgeGroups = {}; pointers = {};
  stage.setAttribute('viewBox', '0 0 ' + Math.max(700, x(values.length) + W + 100) + ' ' + (creating ? 410 : 340));
  svg('title', { id: 'diagramTitle' }).textContent = config.title; svg('desc', { id: 'diagramDesc' });
  const defs = svg('defs');
  for (const [id, color] of [['normal', '#627888'], ['green', '#16856d'], ['p', '#2766cc'], ['r', '#6f4fc6'], ['L', '#263c4a'], ['i', '#162d41'], ['j', '#6f4fc6']]) {
    const marker = svg('marker', { id: 'arrow-' + id, viewBox: '0 0 10 10', refX: 9, refY: 5, markerWidth: 7, markerHeight: 7, orient: 'auto' }, defs);
    svg('path', { d: 'M 1 1 L 9 5 L 1 9 Z', fill: color }, marker);
  }
  const ids = ['head', ...values.map((_, n) => 'n' + (n + 1))];
  ids.forEach(id => { edgeGroups[id] = svg('path', { class: 'edge', 'data-from': id }); });
  ids.forEach(id => {
    const g = svg('g', { id: id === 'head' ? 'headNode' : 'node-' + id, class: 'node' + (id === 'head' ? ' head' : ''), 'data-node': id });
    svg('rect', { class: 'node-body', width: W, height: H, rx: 5 }, g);
    svg('path', { d: 'M 57 0 V 54', stroke: '#263c4a', 'stroke-width': 1.4 }, g);
    label('', { x: 29, y: 34, class: id === 'head' ? 'head-label' : 'data-value' }, g);
    label('next', { x: 73, y: 15, class: 'cell-label' }, g);
    svg('circle', { cx: 73, cy: 30, r: 2.5, fill: '#263c4a', class: 'next-dot' }, g);
    label('?', { x: 73, y: 35, class: 'next-unknown unknown' }, g);
    label('', { x: 45, y: 76, class: 'index' }, g); groups[id] = g;
  });
  beforeHead = label('尚未创建头结点', { x: 200, y: Y + 35, class: 'queue-text', 'text-anchor': 'middle', id: 'beforeHead' });
  nullLabel = label('NULL', { x: 0, y: Y + 35, fill: '#7b8e9b', 'font-size': 14, 'font-family': 'Consolas,monospace', 'text-anchor': 'middle', id: 'nullLabel' });
  for (const [id, color] of [['L', '#263c4a'], ['p', '#2766cc'], ['r', '#6f4fc6']]) {
    const g = svg('g', { class: 'pointer', id: id + 'Pointer' }); label(id, { x: 0, y: 0, fill: color }, g);
    svg('path', { d: 'M 0 9 V 35', stroke: color, 'marker-end': 'url(#arrow-' + id + ')' }, g); pointers[id] = g;
  }
  iMarker = svg('g', { id: 'iMarker', class: 'position-marker' });
  svg('rect', { x: -31, y: -22, width: 62, height: 30, rx: 15, fill: '#fff0b3', stroke: '#d4a52d' }, iMarker);
  label('i = ' + target, { x: 0, y: -2, 'text-anchor': 'middle' }, iMarker);
  svg('path', { d: 'M 0 12 V 72', stroke: '#162d41', 'stroke-width': 2, fill: 'none', 'marker-end': 'url(#arrow-i)' }, iMarker);
  jMarker = svg('g', { id: 'jMarker', class: 'counter-marker' });
  svg('path', { d: 'M 0 0 V -29', stroke: '#6f4fc6', 'stroke-width': 2, fill: 'none', 'marker-end': 'url(#arrow-j)' }, jMarker);
  svg('rect', { x: -36, y: 0, width: 72, height: 30, rx: 15, fill: '#f1edff', stroke: '#9580d6' }, jMarker);
  label('', { x: 0, y: 21, 'text-anchor': 'middle' }, jMarker);
  queue = svg('g', { id: 'inputQueue' });
  outputLabel = label('', { x: 36, y: creating ? 396 : 304, class: 'output-text', id: 'outputValue' });
}
function render() {
  const f = frames[cursor], ranks = new Map([['head', 0], ...f.order.map((id, n) => [id, n + 1])]);
  const pendingRank = kind === 'head-create' ? 1 : f.order.length + 1;
  const position = id => id === f.pending ? { x: x(pendingRank), y: Y + 145 } : { x: x(ranks.get(id) ?? 0), y: Y };
  const nullX = x(f.order.length) + W + 46;
  Object.entries(groups).forEach(([id, g]) => {
    const isHead = id === 'head', node = isHead ? { data: '头结点', next: f.headNext } : f.nodes[id], exists = isHead ? f.head : Boolean(node);
    visible(g, exists); if (!exists) return;
    const pos = position(id); g.setAttribute('transform', 'translate(' + pos.x + ' ' + pos.y + ')');
    g.setAttribute('class', 'node' + (isHead ? ' head' : '') + (id === f.p ? ' p-node' : '') + (id === f.pending ? ' pending' : '') + (id === f.matched ? ' matched' : ''));
    g.dataset.position = id === f.pending ? 'pending' : ranks.get(id); g.dataset.dataAssigned = node.data !== undefined;
    g.querySelector(isHead ? '.head-label' : '.data-value').textContent = node.data ?? '?';
    visible(g.querySelector('.next-dot'), node.next !== undefined); visible(g.querySelector('.next-unknown'), node.next === undefined);
    g.querySelector('.index').textContent = isHead ? '不计入位置' : id === f.pending ? '第 ' + (f.i + 1) + ' 次读入' : '第 ' + ranks.get(id) + ' 个';
  });
  Object.entries(edgeGroups).forEach(([id, edge]) => {
    const exists = id === 'head' ? f.head : Boolean(f.nodes[id]);
    const next = id === 'head' ? f.headNext : f.nodes[id]?.next;
    visible(edge, exists && next !== undefined); if (!exists || next === undefined) return;
    const p = position(id), end = next === null ? { x: nullX - 25, y: Y } : { ...position(next), x: position(next).x - 5 };
    const sx = p.x + 73, sy = p.y + 30, ty = end.y + 30;
    edge.setAttribute('d', id === f.pending ? 'M ' + sx + ' ' + sy + ' C ' + (sx + 50) + ' ' + sy + ' ' + (end.x - 45) + ' ' + (ty + 65) + ' ' + end.x + ' ' + ty : 'M ' + sx + ' ' + sy + ' L ' + end.x + ' ' + ty);
    edge.setAttribute('class', 'edge' + (f.changedEdge === id ? ' rewired' : ''));
    edge.setAttribute('marker-end', 'url(#arrow-' + (f.changedEdge === id ? 'green' : 'normal') + ')'); edge.dataset.to = next ?? 'NULL';
  });
  visible(beforeHead, !f.head); visible(nullLabel, f.headNext !== undefined);
  nullLabel.setAttribute('x', nullX);
  for (const id of ['L', 'p', 'r']) {
    const value = id === 'L' ? f.head ? 'head' : undefined : f[id];
    const g = pointers[id]; visible(g, value !== undefined); if (value === undefined) continue;
    const pos = value === null ? { x: nullX, y: Y } : position(value);
    const offset = value === null ? 0 : id === 'L' ? 18 : id === 'r' ? 66 : 24;
    g.setAttribute('transform', 'translate(' + (pos.x + offset) + ' ' + (pos.y - 44) + ')');
    g.querySelector('path').setAttribute('d', value === null ? 'M 0 9 V 53' : 'M 0 9 V 35'); g.dataset.node = value ?? 'NULL';
  }
  const hasTarget = kind === 'get' && target >= 1 && target <= values.length;
  visible(iMarker, hasTarget); iMarker.setAttribute('transform', 'translate(' + (x(hasTarget ? target : 0) + 45) + ' ' + (Y - 82) + ')');
  visible(jMarker, f.j !== undefined);
  jMarker.setAttribute('transform', 'translate(' + (f.j <= values.length ? x(f.j) + 45 : nullX) + ' ' + (Y + H + 50) + ')');
  jMarker.querySelector('text').textContent = 'j = ' + (f.j ?? '');
  queue.replaceChildren();
  if (creating) {
    label('读入顺序：', { x: 36, y: 31, class: 'queue-text' }, queue);
    values.forEach((value, n) => label(String(value), { x: 174 + n * 75, y: 31, class: 'queue-text', style: 'fill:' + (n < f.read ? '#16856d' : '#526675') + ';font-weight:' + (n === f.read && f.pending ? 750 : 600) }, queue));
    label('i = ' + (f.i ?? '未初始化') + '；n = ' + values.length, { x: 36, y: 68, class: 'queue-text' }, queue);
  }
  outputLabel.textContent = kind === 'get' ? '输出 e：' + (f.output === undefined ? '尚未赋值' : f.output)
    : kind === 'find' && f.returned !== undefined ? f.returned === null ? '返回 NULL：未找到' : '返回第 ' + (f.order.indexOf(f.returned) + 1) + ' 个节点的地址' : '';
  window.Chapter2Header.apply({get:'2.7',find:'2.8','head-create':'2.11','tail-create':'2.12'}[kind]);
  $('explainTitle').textContent = f.title; $('explainText').textContent = f.text; $('condition').textContent = f.condition;
  const done = ['OK', '完成', '找到'].includes(f.status);
  $('explain').className = 'panel explain' + (f.status === 'ERROR' ? ' error' : done ? ' success' : '');
  $('condition').className = 'condition' + (done ? ' resultline' : '');
  $('stepTag').textContent = cursor === 0 ? 'READY' : 'STEP ' + String(cursor).padStart(2, '0');
  document.querySelectorAll('.code-row').forEach(row => { const active = Number(row.dataset.line) === f.line; row.classList.toggle('active', active); if (active) row.setAttribute('aria-current', 'step'); else row.removeAttribute('aria-current'); });
  revealAnimationCodeRow(document.querySelector('.code-row.active'));
  document.querySelectorAll('.phase').forEach(phase => { phase.classList.toggle('active', Number(phase.dataset.phase) === f.phase); phase.classList.toggle('done', Number(phase.dataset.phase) < f.phase); });
  $('timeline').max = frames.length - 1; $('timeline').value = cursor; $('timeline').setAttribute('aria-valuetext', '第 ' + cursor + ' 步：' + f.title);
  $('stepCount').textContent = cursor + ' / ' + (frames.length - 1); $('prev').disabled = cursor === 0; $('next').disabled = cursor === frames.length - 1;
  $('play').textContent = playing ? 'Ⅱ 暂停' : cursor === frames.length - 1 ? '↺ 重新播放' : '▶ 自动播放'; $('play').setAttribute('aria-pressed', String(playing));
  $('diagramDesc').textContent = f.title + '。' + f.text;
  const stage = $('stage'); Object.assign(stage.dataset, { frame: cursor, status: f.status, p: f.p === undefined ? 'unassigned' : f.p ?? 'NULL', r: f.r === undefined ? 'unassigned' : f.r ?? 'NULL', j: f.j ?? 'unassigned', i: f.i ?? 'unassigned', output: f.output ?? 'unassigned', read: f.read, pending: f.pending ?? '', graph: JSON.stringify({ head: f.head, next: f.headNext, nodes: f.nodes, order: f.order }) });
  const focus = f.p === null ? nullLabel : groups[f.p] ?? groups.head;
  if (f.head) { const box = focus.getBoundingClientRect(), view = $('stageScroll').getBoundingClientRect(); if (box.right > view.right - 25) $('stageScroll').scrollLeft += box.right - view.right + 50; else if (box.left < view.left + 15) $('stageScroll').scrollLeft -= view.left - box.left + 30; }
}

function pause() { clearTimeout(timer); timer = null; playing = false; }
function go(next) { pause(); cursor = Math.max(0, Math.min(frames.length - 1, next)); render(); }
function schedule() {
  clearTimeout(timer); timer = setTimeout(() => {
    if (!playing) return; if (cursor < frames.length - 1) cursor++; if (cursor === frames.length - 1) pause(); render(); if (playing) schedule();
  }, Number($('speed').value));
}
function togglePlay() { if (playing) { pause(); render(); return; } if (cursor === frames.length - 1) cursor = 0; playing = true; render(); schedule(); }
function applyData(data, value) {
  pause(); values = [...data]; target = value; frames = buildFrames(values, target); cursor = 0; createDiagram(); render(); $('validation').className = 'validation';
}
function parseInputs() {
  const text = $('values').value.trim(), tokens = text ? text.split(/[\s,，;；]+/).filter(Boolean) : [];
  if (tokens.length > 6) throw new Error('最多输入六个数字，请减少数据后再应用。');
  if (tokens.some(t => !/^[-+]?\d+$/.test(t) || !Number.isSafeInteger(Number(t)) || Math.abs(Number(t)) > 999)) throw new Error('请输入 −999 到 999 之间的整数，用逗号或空格分隔。');
  let value;
  if (!creating) { const raw = $('target').value.trim(); value = Number(raw); if (!raw || !Number.isInteger(value) || Math.abs(value) > 999) throw new Error(config.target + '请输入 −999 到 999 之间的整数。'); }
  return { data: tokens.map(Number), target: value };
}
$('settings').addEventListener('submit', event => { event.preventDefault(); try { const input = parseInputs(); applyData(input.data, input.target); } catch (error) { pause(); render(); $('validation').textContent = error.message; $('validation').className = 'validation visible'; } });
document.querySelectorAll('[data-example]').forEach(button => button.addEventListener('click', () => {
  const n = Number(button.dataset.example); let data = [10, 20, 30, 40, 50], value;
  if (kind === 'get') { if (n === 3) data = []; value = [1, 5, 6, 1][n]; }
  else if (kind === 'find') { if (n === 2) data = [10, 20, 20, 30]; value = [10, 50, 20, 99][n]; }
  else if (kind === 'head-create') data = [[50, 40, 30, 20, 10], [10, 20, 30, 40, 50], [10], []][n];
  else data = [[10, 20, 30, 40, 50], [10, 20, 20, 30], [10], []][n];
  $('values').value = data.join(', '); if (!creating) $('target').value = value; applyData(data, value);
}));
$('prev').addEventListener('click', () => go(cursor - 1)); $('next').addEventListener('click', () => go(cursor + 1));
$('reset').addEventListener('click', () => go(0)); $('play').addEventListener('click', togglePlay);
$('timeline').addEventListener('input', () => go(Number($('timeline').value))); $('speed').addEventListener('change', () => { if (playing) schedule(); });
document.addEventListener('keydown', event => {
  if (event.target.closest('input,select,textarea,button') || event.ctrlKey || event.altKey || event.metaKey) return;
  if (event.code === 'Space') { event.preventDefault(); togglePlay(); } else if (event.code === 'ArrowRight') { event.preventDefault(); go(cursor + 1); } else if (event.code === 'ArrowLeft') { event.preventDefault(); go(cursor - 1); } else if (event.code === 'KeyR') go(0);
});
document.addEventListener('visibilitychange', () => { if (document.hidden && playing) { pause(); render(); } });
applyData($('values').value.split(',').map(Number), config.value);
window.addEventListener('message', event => {
  if (event.source !== window.parent || event.data?.type !== 'dsnest:practice-state') return;
  const state = event.data;
  for (const [name, value] of Object.entries(state.codeStyle ?? {})) if (/^--(?:code-(?:bg|header|ink|rule|muted|size)|mono|exercise-(?:row-height|row-gap|row-padding|code-line-height|heading-height))$/.test(name) && typeof value === 'string') document.documentElement.style.setProperty(name, value);
  $('startPractice').textContent = (state.started ? '继续练习' : '开始练习') + ' →'; $('startPractice').disabled = Boolean(state.disabled);
  const completed = Math.max(0, Math.min(4, Number(state.completed) || 0)); $('practiceProgress').textContent = '已完成 ' + completed + '/4' + (completed === 4 ? '，全部完成' : ''); $('practiceProgress').classList.toggle('complete', completed === 4);
});
$('startPractice').addEventListener('click', () => window.parent.postMessage({ type: 'dsnest:start-practice' }, '*'));
let previousHeight = 0;
const reportHeight = () => { const height = Math.ceil($('app').getBoundingClientRect().height); if (height !== previousHeight) { previousHeight = height; window.parent.postMessage({ type: 'dsnest:animation-height', height }, '*'); } };
new ResizeObserver(reportHeight).observe($('app')); reportHeight();
