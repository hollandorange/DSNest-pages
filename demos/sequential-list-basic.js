'use strict';

const $ = id => document.getElementById(id);
const kind = document.body.dataset.mode;
const { definitions, build } = window.SequentialListModels;
const definition = definitions[kind], NS = 'http://www.w3.org/2000/svg', CELL = 92, Y = 154;
let data = kind === 'init' ? [] : [10, 20, 30, 40, 50], position = 3, value = kind === 'find' ? 30 : 25, fail = false;
let frames = [], cursor = 0, playing = false, timer = null;
let cells, indices, targetMarker, cursorMarker, effective, copyGroup, outputGroup, allocation;
const x = index => 90 + index * 104;
const slot = index => data.length === 100 ? ([0, 1, 2, 97, 98, 99].includes(index) ? [0, 1, 2, 97, 98, 99].indexOf(index) + (index >= 97 ? 1 : 0) : undefined) : index;
const center = index => slot(index) === undefined ? undefined : x(slot(index)) + CELL / 2;
function svg(tag, attrs = {}, parent = $('stage')) { const e = document.createElementNS(NS, tag); Object.entries(attrs).forEach(([k, v]) => e.setAttribute(k, v)); parent.appendChild(e); return e; }
function label(text, attrs, parent) { const e = svg('text', attrs, parent); e.textContent = text; return e; }
function visible(e, on) { e.setAttribute('opacity', on ? 1 : 0); e.setAttribute('aria-hidden', String(!on)); }
definition.source.forEach((text, n) => {
  const row = document.createElement('div'); row.className = 'code-row'; row.dataset.line = n + 1;
  const escaped = text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  row.innerHTML = '<code class="syntax-code">' + escaped.replace(/\b(Status|SqList|ElemType|int|if|for|return|new|exit|InitList|GetElem|LocateElem|ListInsert|MAXSIZE|OVERFLOW|ERROR|OK|\d+)\b/g, token => {
    const c = /^(Status|SqList|ElemType|int)$/.test(token) ? 'type' : /^(if|for|return|new)$/.test(token) ? 'keyword' : /^(MAXSIZE|OVERFLOW|ERROR|OK)$/.test(token) ? 'constant' : /^\d+$/.test(token) ? 'number' : 'function';
    return '<span class="syntax-' + c + '">' + token + '</span>';
  }) + '</code>'; $('code').appendChild(row);
});
document.querySelectorAll('.phase').forEach((e, n) => { e.textContent = '0' + (n + 1) + ' ' + definition.phases[n]; });

function createDiagram() {
  $('stage').replaceChildren(); $('stage').setAttribute('viewBox', '0 0 ' + (['insert', 'find'].includes(kind) ? 850 : 760) + ' 390');
  svg('title', { id: 'diagramTitle' }).textContent = '顺序表' + definition.title; svg('desc', { id: 'diagramDesc' });
  const defs = svg('defs');
  for (const [name, color] of [['blue', '#2766cc'], ['green', '#16856d'], ['ink', '#162d41']]) {
    const marker = svg('marker', { id: 'arrow-' + name, viewBox: '0 0 10 10', refX: 9, refY: 5, markerWidth: 7, markerHeight: 7, orient: 'auto' }, defs);
    svg('path', { d: 'M 1 1 L 9 5 L 1 9 Z', fill: color }, marker);
  }
  indices = data.length === 100 ? [0, 1, 2, 97, 98, 99] : Array.from({ length: kind === 'insert' ? 7 : 6 }, (_, n) => n);
  cells = indices.map(index => {
    const g = svg('g', { class: 'array-cell', transform: 'translate(' + x(slot(index)) + ' ' + Y + ')', 'data-index': index });
    svg('rect', { width: CELL, height: 64, rx: 4 }, g);
    label('', { x: CELL / 2, y: 41, class: 'cell-value' }, g);
    label('', { x: CELL / 2, y: 89, class: 'index' }, g);
    label('elem[' + index + ']', { x: CELL / 2, y: 115, class: 'index' }, g); return g;
  });
  if (data.length === 100) label('…', { id: 'arrayContinuation', x: x(3) + CELL / 2, y: Y + 40, 'font-size': 26, 'text-anchor': 'middle', fill: '#526675' });
  else label('…', { id: 'arrayContinuation', x: kind === 'insert' ? 830 : 727, y: Y + 40, 'font-size': 26, fill: '#7b8e9b' });
  targetMarker = svg('g', { id: 'targetMarker', class: 'position-marker' });
  svg('rect', { x: -36, y: -22, width: 72, height: 30, rx: 15, fill: '#fff0b3', stroke: '#d4a52d' }, targetMarker);
  label('i = ' + position, { x: 0, y: -2, 'text-anchor': 'middle' }, targetMarker);
  svg('path', { d: 'M 0 12 V 65', stroke: '#162d41', 'stroke-width': 2, fill: 'none', 'marker-end': 'url(#arrow-ink)' }, targetMarker);
  cursorMarker = svg('g', { id: 'cursorMarker', class: 'pointer' });
  label('', { id: 'cursorValue', x: 0, y: 21, fill: '#2766cc' }, cursorMarker);
  svg('path', { d: 'M 0 0 V -22', stroke: '#2766cc', 'marker-end': 'url(#arrow-blue)' }, cursorMarker);
  effective = svg('g', { id: 'effectiveRange' }); copyGroup = svg('g', { id: 'copyGroup' }); outputGroup = svg('g', { id: 'outputGroup' }); allocation = svg('g', { id: 'allocation' });
}
function render() {
  const f = frames[cursor];
  visible($('arrayContinuation'), f.allocated);
  cells.forEach((cell, n) => {
    const index = indices[n], active = f.length !== undefined && index < f.length;
    visible(cell, f.allocated);
    cell.setAttribute('class', 'array-cell' + (!active ? ' inactive' : '') + (index === f.copyFrom || index === f.readIndex ? ' source' : '') + (index === f.copyTo || index === f.writtenIndex ? ' destination' : ''));
    cell.querySelector('.cell-value').textContent = f.storage[index] ?? (kind === 'init' ? '?' : '—');
    cell.querySelector('.index').textContent = active ? '位置 ' + (index + 1) : '有效区外';
    Object.assign(cell.dataset, { active, value: f.storage[index] ?? 'unassigned' });
  });
  const target = (kind === 'get' || kind === 'insert') && position >= 1 && position <= data.length + (kind === 'insert' ? 1 : 0) ? center(position - 1) : undefined;
  visible(targetMarker, target !== undefined); targetMarker.setAttribute('transform', 'translate(' + (target ?? 0) + ' 78)');
  visible(cursorMarker, f.cursorIndex !== undefined); cursorMarker.setAttribute('transform', 'translate(' + (center(f.cursorIndex ?? 0) ?? 0) + ' 300)');
  $('cursorValue').textContent = f.cursorIndex === undefined ? '' : f.cursorName + ' = ' + f.cursorIndex;
  allocation.replaceChildren();
  if (kind === 'init') {
    if (f.allocated) {
      label('L.elem', { x: center(0), y: 95, 'text-anchor': 'middle', fill: '#2766cc', 'font-size': 22, 'font-weight': 650 }, allocation);
      svg('path', { d: 'M ' + center(0) + ' 105 V 145', stroke: '#2766cc', 'stroke-width': 2, fill: 'none', 'marker-end': 'url(#arrow-blue)' }, allocation);
    } else label(cursor ? '分配失败：elem为空' : '尚未申请数组空间', { x: 380, y: 190, 'text-anchor': 'middle', fill: '#526675', 'font-size': 22 }, allocation);
  }
  effective.replaceChildren();
  if (f.allocated && f.length !== undefined) {
    if (f.length) {
      const last = [...indices].reverse().find(n => n < f.length);
      svg('path', { d: 'M 90 342 V 352 H ' + (x(slot(last)) + CELL) + ' V 342', stroke: '#16856d', 'stroke-width': 2, fill: 'none' }, effective);
    }
    label('有效区：' + f.length + ' 个元素', { x: 90, y: 379, fill: '#16856d', 'font-size': 18, 'font-weight': 650 }, effective);
  }
  copyGroup.replaceChildren();
  if (f.copyFrom !== undefined) {
    const from = center(f.copyFrom), to = center(f.copyTo);
    svg('path', { d: 'M ' + from + ' 146 Q ' + ((from + to) / 2) + ' 83 ' + to + ' 146', fill: 'none', stroke: '#16856d', 'stroke-width': 3, 'marker-end': 'url(#arrow-green)', 'data-source': f.copyFrom, 'data-destination': f.copyTo }, copyGroup);
    const token = svg('g', { class: 'copy-token', style: '--copy-from:translate(' + (from - 20) + 'px,92px);--copy-to:translate(' + (to - 20) + 'px,92px)' }, copyGroup);
    svg('rect', { width: 40, height: 30, rx: 7, fill: '#e4f5ed', stroke: '#16856d' }, token);
    label(f.storage[f.copyFrom], { x: 20, y: 22 }, token);
  }
  outputGroup.replaceChildren();
  const outputX = Math.min(Math.max((target ?? center(0)) - 140, 90), $('stage').viewBox.baseVal.width - 300);
  if (kind === 'get') {
    svg('rect', { x: outputX, y: 296, width: 280, height: 34, rx: 8, fill: f.output === undefined ? '#f1f4f8' : '#e4f5ed', stroke: '#b8cccf' }, outputGroup);
    label('e = ' + (f.output === undefined ? '未由本算法赋值' : f.output), { x: outputX + 14, y: 320, 'font-size': 19, fill: '#162d41' }, outputGroup);
  }
  const variable = f.cursorIndex === undefined ? '未初始化' : f.cursorIndex;
  let summary = 'L.length = ' + (f.length ?? '未设置');
  if (kind === 'init') summary += '；L.elem ' + (f.allocated ? '已获得数组空间' : '未获得数组空间') + '；MAXSIZE = 100';
  if (kind === 'get') summary += '；e = ' + (f.output ?? '未由本算法赋值');
  if (kind === 'find') summary += '；i = ' + variable + '；比较次数 = ' + f.comparisons + (f.result !== undefined ? '；返回位置 = ' + f.result : '');
  if (kind === 'insert') summary += '；j = ' + variable + '；后移次数 = ' + f.moves + (data.length === 100 ? '；MAXSIZE = 100（图示省略中间单元）' : '');
  window.Chapter2Header.apply({init:'2.1',get:'2.2',find:'2.3',insert:'2.4'}[kind]);
  $('explainTitle').textContent = f.title; $('explainText').textContent = f.text; $('stateSummary').textContent = summary; $('condition').textContent = f.condition;
  $('explain').className = 'panel explain' + (['OK', 'FOUND'].includes(f.status) ? ' success' : ['ERROR', 'OVERFLOW'].includes(f.status) ? ' error' : '');
  $('stepTag').textContent = cursor ? 'STEP ' + String(cursor).padStart(2, '0') : 'READY';
  document.querySelectorAll('.code-row').forEach(row => { const active = Number(row.dataset.line) === f.line; row.classList.toggle('active', active); if (active) row.setAttribute('aria-current', 'step'); else row.removeAttribute('aria-current'); });
  revealAnimationCodeRow(document.querySelector('.code-row.active'));
  document.querySelectorAll('.phase').forEach(e => { e.classList.toggle('active', Number(e.dataset.phase) === f.phase); e.classList.toggle('done', Number(e.dataset.phase) < f.phase); });
  $('timeline').max = frames.length - 1; $('timeline').value = cursor; $('timeline').setAttribute('aria-valuetext', '第 ' + cursor + ' 步：' + f.title); $('stepCount').textContent = cursor + ' / ' + (frames.length - 1);
  $('prev').disabled = cursor === 0; $('next').disabled = cursor === frames.length - 1; $('play').textContent = playing ? 'Ⅱ 暂停' : cursor === frames.length - 1 ? '↺ 重新播放' : '▶ 自动播放'; $('play').setAttribute('aria-pressed', String(playing));
  Object.assign($('stage').dataset, { storage: JSON.stringify(f.storage), length: f.length ?? 'unassigned', cursor: f.cursorIndex ?? 'unassigned', moves: f.moves, comparisons: f.comparisons, allocated: f.allocated, output: f.output ?? 'unassigned', result: f.result ?? 'unassigned', status: f.status });
  $('diagramDesc').textContent = f.title + '。' + f.text + summary;
  const focusIndex = f.copyTo ?? f.cursorIndex ?? (target !== undefined ? position - 1 : 0), focusX = kind === 'get' ? outputX + 140 : center(focusIndex), focusWidth = kind === 'get' ? 280 : CELL;
  if (focusX !== undefined) {
    const box = $('stage').getBoundingClientRect(), viewBox = $('stage').viewBox.baseVal, view = $('stageScroll').getBoundingClientRect();
    const scale = Math.min(box.width / viewBox.width, box.height / viewBox.height), offset = (box.width - viewBox.width * scale) / 2, mid = box.left + offset + focusX * scale;
    if (mid + focusWidth / 2 * scale > view.right - 20) $('stageScroll').scrollLeft += mid + focusWidth / 2 * scale - view.right + 40;
    else if (mid - focusWidth / 2 * scale < view.left + 15) $('stageScroll').scrollLeft -= view.left - mid + focusWidth / 2 * scale + 30;
  }
}
function pause() { clearTimeout(timer); timer = null; playing = false; }
function go(next) { pause(); cursor = Math.max(0, Math.min(frames.length - 1, next)); render(); }
function schedule() { clearTimeout(timer); timer = setTimeout(() => { if (!playing) return; if (cursor < frames.length - 1) cursor++; if (cursor === frames.length - 1) pause(); render(); if (playing) schedule(); }, Number($('speed').value)); }
function togglePlay() { if (playing) { pause(); render(); return; } if (cursor === frames.length - 1) cursor = 0; playing = true; render(); schedule(); }
function apply(values, i, e, failure = false) { pause(); data = [...values]; position = i; value = e; fail = failure; frames = build(kind, data, position, value, fail); cursor = 0; createDiagram(); render(); $('validation').className = 'validation'; }
function integer(input, name) { const text = input.value.trim(), number = Number(text); if (!/^[-+]?\d+$/.test(text) || !Number.isSafeInteger(number) || Math.abs(number) > 999) throw new Error(name + '请输入−999到999之间的整数。'); return number; }
$('settings').addEventListener('submit', event => {
  event.preventDefault();
  try {
    if (kind === 'init') { apply([], 0, 0, fail); return; }
    const tokens = $('values').value.trim().split(/[\s,，;；]+/).filter(Boolean);
    if (!$('values').readOnly && tokens.length > 6) throw new Error('最多输入六个数字，请减少数据后再应用。');
    const values = $('values').readOnly ? data : tokens.map(t => integer({ value: t }, '元素'));
    apply(values, $('position') ? integer($('position'), '位置') : 0, $('element') ? integer($('element'), '元素值') : 0);
  } catch (error) { pause(); render(); $('validation').textContent = error.message; $('validation').className = 'validation visible'; }
});
document.querySelectorAll('[data-example]').forEach(button => button.addEventListener('click', () => {
  const example = button.dataset.example;
  if (kind === 'init') { apply([], 0, 0, example === 'failure'); return; }
  let values = [10, 20, 30, 40, 50], i = 3, e = kind === 'find' ? 30 : 25;
  if (example === 'first') i = 1;
  if (example === 'last') i = kind === 'insert' ? 6 : 5;
  if (example === 'invalid') i = kind === 'insert' ? 7 : 6;
  if (example === 'empty') { values = []; i = 1; }
  if (example === 'missing') e = 99;
  if (example === 'duplicate') { values = [10, 30, 20, 30, 40]; e = 30; }
  if (example === 'full') values = Array.from({ length: 100 }, (_, n) => n + 1);
  $('values').readOnly = example === 'full'; $('values').value = example === 'full' ? '满表示例：1, 2, 3, …, 100' : values.join(', ');
  if ($('position')) $('position').value = i; if ($('element')) $('element').value = e;
  apply(values, i, e);
}));
$('prev').addEventListener('click', () => go(cursor - 1)); $('next').addEventListener('click', () => go(cursor + 1)); $('reset').addEventListener('click', () => go(0)); $('play').addEventListener('click', togglePlay);
$('timeline').addEventListener('input', () => go(Number($('timeline').value))); $('speed').addEventListener('change', () => { if (playing) schedule(); });
document.addEventListener('keydown', event => { if (event.target.closest('input,select,textarea,button') || event.ctrlKey || event.altKey || event.metaKey) return; if (event.code === 'Space') { event.preventDefault(); togglePlay(); } else if (event.code === 'ArrowRight') { event.preventDefault(); go(cursor + 1); } else if (event.code === 'ArrowLeft') { event.preventDefault(); go(cursor - 1); } else if (event.code === 'KeyR') go(0); });
document.addEventListener('visibilitychange', () => { if (document.hidden && playing) { pause(); render(); } });
apply(data, position, value);
window.addEventListener('message', event => {
  if (event.source !== window.parent || event.data?.type !== 'dsnest:practice-state') return;
  const state = event.data;
  for (const [name, value] of Object.entries(state.codeStyle ?? {})) if (/^--(?:code-(?:bg|header|ink|rule|muted|size)|mono|exercise-(?:row-height|row-gap|row-padding|code-line-height|heading-height))$/.test(name) && typeof value === 'string') document.documentElement.style.setProperty(name, value);
  $('startPractice').textContent = (state.started ? '继续练习' : '开始练习') + ' →'; $('startPractice').disabled = Boolean(state.disabled);
  const count = Math.max(0, Math.min(4, Number(state.completed) || 0)); $('practiceProgress').textContent = '已完成 ' + count + '/4' + (count === 4 ? '，全部完成' : ''); $('practiceProgress').classList.toggle('complete', count === 4);
});
$('startPractice').addEventListener('click', () => window.parent.postMessage({ type: 'dsnest:start-practice' }, '*'));
let previousHeight = 0;
const reportHeight = () => { const height = Math.ceil($('app').getBoundingClientRect().height); if (height !== previousHeight) { previousHeight = height; window.parent.postMessage({ type: 'dsnest:animation-height', height }, '*'); } };
new ResizeObserver(reportHeight).observe($('app')); reportHeight();
