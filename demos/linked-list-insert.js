'use strict';

const $ = id => document.getElementById(id);
const SVG_NS = 'http://www.w3.org/2000/svg';
const source = [
  'Status ListInsert(LinkList &L,int i,ElemType e)',
  '{',
  '   p=L;j=0;',
  '   while(p && (j<i-1))',
  '      {p=p->next;++j;}',
  '   if(!p||j>i-1)',
  '      return ERROR;',
  '   s=new LNode;',
  '   s->data=e;',
  '   s->next=p->next;',
  '   p->next=s;',
  '   return OK;',
  '}',
];

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
}
source.forEach((line, index) => {
  const row = document.createElement('div');
  row.className = 'code-row'; row.dataset.line = index + 1;
  const colored = escapeHTML(line).replace(/\b(Status|LinkList|ElemType|LNode|int|while|if|return|new|ListInsert|ERROR|OK|\d+)\b/g, token => {
    const kind = /^(Status|LinkList|ElemType|LNode|int)$/.test(token) ? 'type'
      : /^(while|if|return|new)$/.test(token) ? 'keyword'
        : /^(ERROR|OK)$/.test(token) ? 'constant' : /^\d+$/.test(token) ? 'number' : 'function';
    return '<span class="syntax-' + kind + '">' + token + '</span>';
  });
  row.innerHTML = '<code class="syntax-code">' + colored + '</code>'; $('code').appendChild(row);
});

// Frames describe the state AFTER the highlighted statement executes.
// A null p means NULL; ordinal 0 is the valid head node.
function buildFrames(values, i, e) {
  const result = [];
  let state = { p: null, j: null, allocated: false, dataAssigned: false, nextAssigned: false, linked: false, status: '待执行', phase: -1, line: 0 };
  const add = (changes, title, text, condition = '') => {
    state = { ...state, ...changes }; result.push({ ...state, title, text, condition });
  };
  add({}, '准备在第 ' + i + ' 个位置插入 ' + e, values.length
    ? '点击“下一步”或“自动播放”，先寻找前驱，再创建新节点并依次设置两条连接。'
    : '当前只有头结点。在第 1 个位置插入后，新节点会成为首元结点。');
  add({ p: 0, j: 0, line: 3, phase: 0, status: '执行中' }, '初始化：p 指向头结点',
    '执行 p=L、j=0。头结点记作位置 0，目标是第 i−1 个位置。', 'j = 0；目标 i − 1 = ' + (i - 1));
  while (true) {
    const hasP = state.p !== null, canMove = state.j < i - 1;
    add({ line: 4, phase: 1 }, hasP && canMove ? '循环条件成立：继续寻找前驱' : '循环条件不成立：停止移动',
      !hasP ? 'p 已为 NULL，结束循环；不会再访问 p->next。'
        : canMove ? 'p 非空，j 尚未达到 i−1，继续沿 next 移动。' : 'j 已不小于 i−1，结束查找，接下来检查位置是否合法。',
      !hasP ? 'p 为 NULL；&& 短路，不再求值 j<i−1' : 'p 非空；j < i−1：' + state.j + ' < ' + (i - 1) + ' 为 ' + canMove);
    if (!hasP || !canMove) break;
    const nextP = state.p < values.length ? state.p + 1 : null, nextJ = state.j + 1;
    add({ p: nextP, j: nextJ, line: 5 }, nextP === null ? 'p 到达 NULL，j 加 1' : 'p 向后移动一格，j 加 1',
      '执行 p=p->next；++j。' + (nextP === null ? '末尾节点的 next 为 NULL。' : 'p 指向原链表第 ' + nextP + ' 个数据节点。'),
      'j = ' + nextJ + '；目标 i − 1 = ' + (i - 1));
  }
  if (state.p === null || state.j > i - 1) {
    add({ line: 7, phase: 2, status: 'ERROR' }, '插入失败：返回 ERROR',
      '位置 ' + i + ' 不在 1 到 ' + (values.length + 1) + ' 之间。原链表保持不变，没有申请新节点。',
      state.p === null ? '!p 为 true；|| 短路，直接 return ERROR' : 'j > i−1：' + state.j + ' > ' + (i - 1) + ' 为 true');
    return result;
  }
  add({ line: 6, phase: 2 }, '位置有效：前驱已经找到', state.p === 0
    ? values.length ? 'p 指向头结点，新节点将插在第一个数据节点之前。' : 'p 指向头结点，后继为 NULL。新节点将成为首元结点。'
    : 'p 指向原链表第 ' + state.p + ' 个数据节点，新节点将插在它之后。', '!p 为 false；j > i−1 为 false');
  add({ allocated: true, line: 8, phase: 3 }, '申请新节点：s=new LNode',
    's 指向新申请的节点。此时 data 和 next 都尚未赋值，图中用问号表示。');
  add({ dataAssigned: true, line: 9, phase: 4 }, '给新节点的数据域赋值',
    '执行 s->data=e，把 ' + e + ' 存入新节点。next 仍未赋值。', 's->data = ' + e);
  add({ nextAssigned: true, line: 10, phase: 5 }, '先连接新节点与原后继', i === values.length + 1
    ? '执行 s->next=p->next。前驱原来的 next 为 NULL，因此 s->next 为 NULL。'
    : '执行 s->next=p->next。s 的 next 指向原来的第 ' + i + ' 个数据节点，原链表连接尚未改变。',
    '先保留原后继，再改变前驱的 next');
  add({ linked: true, line: 11, phase: 6 }, '再让前驱指向新节点',
    '执行 p->next=s。新节点接入第 ' + i + ' 个位置，原来的后继及其后方节点保持连通。',
    'p → s → ' + (i <= values.length ? '原第 ' + i + ' 个节点' : 'NULL'));
  const output = [...values]; output.splice(i - 1, 0, e);
  add({ line: 12, phase: 7, status: 'OK' }, '插入完成：返回 OK',
    '已在第 ' + i + ' 个位置插入 ' + e + '。原有数据节点和头结点均保留。', '结果：' + output.join(' → ') + ' → NULL');
  return result;
}

let data = [10, 20, 30, 40, 50], position = 3, element = 25, frames = [], cursor = 0, timer = null, playing = false;
let nodes = [], edges = [], newNode, newValue, newNext, newCircle, newIndex, newEdge, pPointer, sPointer, lPointer, iMarker, jMarker, nullLabel;
const W = 90, H = 54, GAP = 43, START = 36, Y = 142, DOWN = 145;
const x = k => START + k * (W + GAP);
function el(tag, attrs = {}, parent = $('stage')) {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [name, value] of Object.entries(attrs)) node.setAttribute(name, value);
  parent.appendChild(node); return node;
}
function label(text, attrs, parent) { const node = el('text', attrs, parent); node.textContent = text; return node; }
function pointer(name, color) {
  const group = el('g', { class: 'pointer', opacity: 0, id: name + 'Pointer' });
  label(name, { x: 0, y: 0, fill: color }, group);
  el('path', { d: 'M 0 9 V 35', stroke: color, 'marker-end': 'url(#arrow-' + name + ')' }, group); return group;
}
function nodeShape(group, value, index) {
  el('rect', { class: 'node-body', width: W, height: H, rx: 5 }, group);
  el('path', { d: 'M 57 0 V ' + H, stroke: '#263c4a', 'stroke-width': 1.4 }, group);
  const text = label(value, { x: 29, y: 34, class: index === 0 ? 'head-label' : 'data-value' }, group);
  label('next', { x: 73, y: 15, class: 'cell-label' }, group);
  const circle = el('circle', { cx: 73, cy: 30, r: 2.5, fill: '#263c4a' }, group);
  const ordinal = label(index === 0 ? '不计入位置' : '第 ' + index + ' 个', { x: 45, y: 76, class: 'index' }, group);
  return { text, circle, ordinal };
}
function createDiagram() {
  const svg = $('stage'); svg.replaceChildren();
  const title = el('title', { id: 'diagramTitle' }); title.textContent = '单链表插入动画';
  el('desc', { id: 'diagramDesc' });
  svg.setAttribute('viewBox', '0 0 ' + Math.max(700, x(data.length + 1) + W + 100) + ' 390'); svg.style.minWidth = '620px';
  const defs = el('defs');
  for (const [name, color] of [['normal', '#627888'], ['p', '#2766cc'], ['s', '#d97127'], ['L', '#263c4a'], ['green', '#16856d'], ['j', '#6f4fc6'], ['i', '#162d41']]) {
    const marker = el('marker', { id: 'arrow-' + name, viewBox: '0 0 10 10', refX: 9, refY: 5, markerWidth: 7, markerHeight: 7, orient: 'auto-start-reverse' }, defs);
    el('path', { d: 'M 1 1 L 9 5 L 1 9 Z', fill: color }, marker);
  }
  edges = Array.from({ length: data.length + 1 }, (_, k) => el('path', { class: 'edge', 'data-from': k, 'marker-end': 'url(#arrow-normal)' }));
  newEdge = el('path', { class: 'edge rewired', opacity: 0, 'marker-end': 'url(#arrow-green)', id: 'newNextEdge' });
  nodes = Array.from({ length: data.length + 1 }, (_, k) => {
    const node = el('g', { class: 'node' + (k === 0 ? ' head' : ''), 'data-original-position': k, transform: 'translate(' + x(k) + ' ' + Y + ')' });
    nodeShape(node, k === 0 ? '头结点' : data[k - 1], k); return node;
  });
  newNode = el('g', { class: 'node new-node', id: 'newNode', opacity: 0 });
  const shape = nodeShape(newNode, '?', 1);
  newValue = shape.text; newCircle = shape.circle; newIndex = shape.ordinal;
  newNext = label('?', { x: 73, y: 35, class: 'next-value', 'text-anchor': 'middle' }, newNode);
  nullLabel = label('NULL', { x: 0, y: 0, class: 'pointer', fill: '#7b8e9b', 'font-size': 14, 'font-family': 'Consolas,monospace', 'text-anchor': 'middle', id: 'nullLabel' });
  lPointer = pointer('L', '#263c4a'); pPointer = pointer('p', '#2766cc'); sPointer = pointer('s', '#d97127');
  iMarker = el('g', { id: 'iMarker', class: 'position-marker', opacity: 0 });
  el('rect', { x: -31, y: -22, width: 62, height: 30, rx: 15, fill: '#fff0b3', stroke: '#d4a52d' }, iMarker);
  label('i = ' + position, { x: 0, y: -2, 'text-anchor': 'middle' }, iMarker);
  el('path', { d: 'M 0 12 V 72', stroke: '#162d41', 'stroke-width': 2, fill: 'none', 'marker-end': 'url(#arrow-i)' }, iMarker);
  jMarker = el('g', { id: 'jMarker', class: 'counter-marker', opacity: 0 });
  el('path', { d: 'M 0 0 V -29', stroke: '#6f4fc6', 'stroke-width': 2, fill: 'none', 'marker-end': 'url(#arrow-j)' }, jMarker);
  el('rect', { x: -36, y: 0, width: 72, height: 30, rx: 15, fill: '#f1edff', stroke: '#9580d6' }, jMarker);
  label('j = 0', { x: 0, y: 21, class: 'counter-value', 'text-anchor': 'middle' }, jMarker);
}

function render() {
  const f = frames[cursor], rank = k => k + (f.linked && k >= position ? 1 : 0);
  const nullX = x(data.length + (f.linked ? 1 : 0)) + W + 46, floatingY = f.linked ? Y : Y + DOWN;
  nodes.forEach((node, k) => {
    node.setAttribute('transform', 'translate(' + x(rank(k)) + ' ' + Y + ')');
    node.setAttribute('class', 'node' + (k === 0 ? ' head' : '') + (k === f.p && f.j !== null ? ' p-node' : ''));
    node.dataset.position = rank(k); node.querySelector('.index').textContent = k === 0 ? '不计入位置' : '第 ' + rank(k) + ' 个';
  });
  edges.forEach((edge, k) => {
    const rewired = f.linked && k === f.p;
    const targetX = rewired ? x(position) - 5 : k === data.length ? nullX - 25 : x(rank(k + 1)) - 5;
    edge.setAttribute('d', 'M ' + (x(rank(k)) + 73) + ' ' + (Y + 30) + ' L ' + targetX + ' ' + (Y + 30));
    edge.setAttribute('class', 'edge' + (rewired ? ' rewired' : '')); edge.setAttribute('marker-end', 'url(#arrow-' + (rewired ? 'green' : 'normal') + ')');
    edge.dataset.to = rewired ? 'new' : k === data.length ? 'NULL' : String(k + 1);
  });
  newNode.setAttribute('opacity', f.allocated ? 1 : 0); newNode.setAttribute('aria-hidden', String(!f.allocated));
  newNode.setAttribute('transform', 'translate(' + x(position) + ' ' + floatingY + ')'); newNode.setAttribute('class', 'node new-node' + (f.linked ? ' inserted' : ''));
  Object.assign(newNode.dataset, { allocated: f.allocated, dataAssigned: f.dataAssigned, nextAssigned: f.nextAssigned, linked: f.linked, position });
  newValue.textContent = f.dataAssigned ? element : '?'; newIndex.textContent = f.linked ? '第 ' + position + ' 个' : '新节点 s';
  newNext.textContent = !f.nextAssigned ? '?' : position === data.length + 1 ? 'NULL' : '';
  newCircle.setAttribute('opacity', f.nextAssigned && position <= data.length ? 1 : 0);
  newEdge.setAttribute('opacity', f.nextAssigned ? 1 : 0); newEdge.dataset.to = position <= data.length ? String(position) : 'NULL';
  const sx = x(position) + 73, sy = floatingY + 30, tx = position <= data.length ? x(rank(position)) - 5 : nullX - 25;
  newEdge.setAttribute('d', f.linked ? 'M ' + sx + ' ' + sy + ' L ' + tx + ' ' + (Y + 30)
    : 'M ' + sx + ' ' + sy + ' C ' + (sx + 48) + ' ' + sy + ' ' + (tx - 45) + ' ' + (Y + 95) + ' ' + tx + ' ' + (Y + 30));
  nullLabel.setAttribute('transform', 'translate(' + nullX + ' ' + (Y + 35) + ')');
  lPointer.setAttribute('opacity', 1); lPointer.setAttribute('transform', 'translate(' + (x(0) + 20) + ' ' + (Y - 44) + ')');
  pPointer.setAttribute('opacity', f.j === null ? 0 : 1); pPointer.setAttribute('transform', 'translate(' + (f.p === null ? nullX : x(f.p) + 61) + ' ' + (Y - 44) + ')');
  pPointer.querySelector('path').setAttribute('d', f.p === null ? 'M 0 9 V 76' : 'M 0 9 V 35'); pPointer.dataset.position = f.p === null ? 'NULL' : f.p;
  sPointer.setAttribute('opacity', f.allocated ? 1 : 0); sPointer.setAttribute('transform', 'translate(' + (x(position) + 30) + ' ' + (floatingY - 44) + ')');
  const valid = position >= 1 && position <= data.length + 1;
  iMarker.setAttribute('opacity', valid ? 1 : 0); iMarker.setAttribute('transform', 'translate(' + (x(valid ? position : 0) + 45) + ' ' + (Y - 82) + ')');
  iMarker.setAttribute('aria-label', valid ? '插入位置 i = ' + position : '插入位置无效');
  jMarker.setAttribute('opacity', f.j === null ? 0 : 1); jMarker.setAttribute('transform', 'translate(' + (f.p === null && f.j !== null ? nullX : x(f.j ?? 0) + 45) + ' ' + (Y + H + 63) + ')');
  jMarker.querySelector('path').setAttribute('d', f.p === null && f.j !== null ? 'M 0 0 V -77' : 'M 0 0 V -29');
  jMarker.querySelector('.counter-value').textContent = 'j = ' + (f.j ?? 0); jMarker.dataset.position = f.j === null ? '' : f.j;
  $('explainTitle').textContent = f.title; $('explainText').textContent = f.text; $('condition').textContent = f.condition;
  $('condition').className = 'condition' + (f.status === 'OK' ? ' resultline' : ''); $('explain').className = 'panel explain' + (f.status === 'ERROR' ? ' error' : f.status === 'OK' ? ' success' : '');
  $('stepTag').textContent = cursor === 0 ? 'READY' : 'STEP ' + String(cursor).padStart(2, '0');
  document.querySelectorAll('.code-row').forEach(row => {
    const active = Number(row.dataset.line) === f.line; row.classList.toggle('active', active);
    if (active) {
      row.setAttribute('aria-current', 'step');
    } else row.removeAttribute('aria-current');
  });
  revealAnimationCodeRow(document.querySelector('.code-row.active'));
  document.querySelectorAll('.phase').forEach(phase => { phase.classList.toggle('active', Number(phase.dataset.phase) === f.phase); phase.classList.toggle('done', Number(phase.dataset.phase) < f.phase); });
  $('timeline').max = frames.length - 1; $('timeline').value = cursor; $('timeline').setAttribute('aria-valuetext', '第 ' + cursor + ' 步：' + f.title);
  $('stepCount').textContent = cursor + ' / ' + (frames.length - 1); $('prev').disabled = cursor === 0; $('next').disabled = cursor === frames.length - 1;
  $('play').textContent = playing ? 'Ⅱ 暂停' : cursor === frames.length - 1 ? '↺ 重新播放' : '▶ 自动播放'; $('play').setAttribute('aria-pressed', String(playing));
  const pName = f.j === null ? '未赋值' : f.p === null ? 'NULL' : f.p === 0 ? '头结点' : '原第 ' + f.p + ' 个节点';
  $('diagramDesc').textContent = f.title + '。' + f.text + ' p：' + pName + '；j：' + (f.j ?? '未初始化') + '；s：' + (f.allocated ? '新节点' : '未赋值') + '。';
  const activeNode = f.allocated ? newNode : f.p === null ? (f.j === null ? nodes[0] : nullLabel) : nodes[f.p];
  const bounds = activeNode.getBoundingClientRect(), container = $('stageScroll'), view = container.getBoundingClientRect();
  if (bounds.right > view.right - 35) container.scrollLeft += bounds.right - view.right + 60; else if (bounds.left < view.left + 20) container.scrollLeft -= view.left - bounds.left + 40;
}

function pause() { clearTimeout(timer); timer = null; playing = false; }
function go(next) { pause(); cursor = Math.max(0, Math.min(frames.length - 1, next)); render(); }
function schedule() {
  clearTimeout(timer); timer = setTimeout(() => {
    if (!playing) return; if (cursor < frames.length - 1) cursor++; if (cursor === frames.length - 1) pause(); render(); if (playing) schedule();
  }, Number($('speed').value));
}
function togglePlay() { if (playing) { pause(); render(); return; } if (cursor === frames.length - 1) cursor = 0; playing = true; render(); schedule(); }
function applyData(values, i, e) {
  pause(); data = [...values]; position = i; element = e;
  window.Chapter2Header.apply('2.9');
  frames = buildFrames(data, i, e); cursor = 0; createDiagram(); render(); $('validation').className = 'validation';
}
function integerInput(id, name) {
  const raw = $(id).value.trim(), value = Number(raw);
  if (!raw || !Number.isInteger(value) || Math.abs(value) > 999) throw new Error(name + '请输入 −999 到 999 之间的整数。'); return value;
}
function parseInputs() {
  const raw = $('values').value.trim(), tokens = raw ? raw.split(/[\s,，;；]+/).filter(Boolean) : [];
  if (tokens.length > 6) throw new Error('最多输入六个数字，请减少数据后再应用。');
  if (tokens.some(value => !/^[-+]?\d+$/.test(value) || !Number.isSafeInteger(Number(value)) || Math.abs(Number(value)) > 999)) throw new Error('节点数据请输入 −999 到 999 之间的整数，用逗号或空格分隔。');
  return { values: tokens.map(Number), i: integerInput('position', '插入位置 i '), e: integerInput('element', '插入值 e ') };
}
$('settings').addEventListener('submit', event => {
  event.preventDefault(); try { const input = parseInputs(); applyData(input.values, input.i, input.e); }
  catch (error) { pause(); render(); $('validation').textContent = error.message; $('validation').className = 'validation visible'; }
});
document.querySelectorAll('[data-example]').forEach(button => button.addEventListener('click', () => {
  const kind = button.dataset.example, values = kind === 'empty' ? [] : [10, 20, 30, 40, 50];
  const i = kind === 'last' ? 6 : kind === 'invalid' ? 7 : 1, e = kind === 'first' ? 5 : kind === 'last' ? 60 : 25;
  $('values').value = values.join(', '); $('position').value = i; $('element').value = e; applyData(values, i, e);
}));
$('prev').addEventListener('click', () => go(cursor - 1)); $('next').addEventListener('click', () => go(cursor + 1));
$('reset').addEventListener('click', () => go(0)); $('play').addEventListener('click', togglePlay);
$('timeline').addEventListener('input', () => go(Number($('timeline').value))); $('speed').addEventListener('change', () => { if (playing) schedule(); });
document.addEventListener('keydown', event => {
  if (event.target.closest('input,select,textarea,button') || event.ctrlKey || event.altKey || event.metaKey) return;
  if (event.code === 'Space') { event.preventDefault(); togglePlay(); }
  else if (event.code === 'ArrowRight') { event.preventDefault(); go(cursor + 1); } else if (event.code === 'ArrowLeft') { event.preventDefault(); go(cursor - 1); } else if (event.code === 'KeyR') go(0);
});
document.addEventListener('visibilitychange', () => { if (document.hidden && playing) { pause(); render(); } });
applyData(data, position, element);
window.addEventListener('message', event => {
  if (event.source !== window.parent || event.data?.type !== 'dsnest:practice-state') return;
  const state = event.data;
  for (const [name, value] of Object.entries(state.codeStyle ?? {})) {
    if (/^--(?:code-(?:bg|header|ink|rule|muted|size)|mono|exercise-(?:row-height|row-gap|row-padding|code-line-height|heading-height))$/.test(name) && typeof value === 'string') document.documentElement.style.setProperty(name, value);
  }
  $('startPractice').textContent = (state.started ? '继续练习' : '开始练习') + ' →'; $('startPractice').disabled = Boolean(state.disabled);
  const completed = Math.max(0, Math.min(4, Number(state.completed) || 0));
  $('practiceProgress').textContent = '已完成 ' + completed + '/4' + (completed === 4 ? '，全部完成' : ''); $('practiceProgress').classList.toggle('complete', completed === 4);
});
$('startPractice').addEventListener('click', () => window.parent.postMessage({ type: 'dsnest:start-practice' }, '*'));
let previousHeight = 0;
const reportHeight = () => {
  const height = Math.ceil($('app').getBoundingClientRect().height);
  if (height !== previousHeight) { previousHeight = height; window.parent.postMessage({ type: 'dsnest:animation-height', height }, '*'); }
};
new ResizeObserver(reportHeight).observe($('app')); reportHeight();
