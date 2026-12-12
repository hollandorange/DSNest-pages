'use strict';

const $ = id => document.getElementById(id);
const source = [
  'Status ListDelete(SqList &L,int i)', '{',
  '   if((i<1)||(i>L.length))', '      return ERROR;',
  '   for(j=i;j<=L.length-1;j++)',
  '      L.elem[j-1]=L.elem[j];', '   --L.length;', '   return OK;', '}',
];
source.forEach((text, index) => {
  const row = document.createElement('div'); row.className = 'code-row'; row.dataset.line = index + 1;
  const escaped = text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  row.innerHTML = '<code class="syntax-code">' + escaped.replace(/\b(Status|SqList|int|if|for|return|ListDelete|ERROR|OK|\d+)\b/g, token => {
    const c = /^(Status|SqList|int)$/.test(token) ? 'type' : /^(if|for|return)$/.test(token) ? 'keyword' : /^(ERROR|OK)$/.test(token) ? 'constant' : /^\d+$/.test(token) ? 'number' : 'function';
    return '<span class="syntax-' + c + '">' + token + '</span>';
  }) + '</code>'; $('code').appendChild(row);
});

function buildFrames(data, i) {
  const result = []; let state = { storage: [...data], length: data.length, j: undefined, moves: 0, copy: false, status: '待执行', phase: -1, line: 0 };
  const add = (changes, title, text, condition = '') => { state = { ...state, copy: false, ...changes }; result.push({ ...state, storage: [...state.storage], title, text, condition }); };
  const valid = i >= 1 && i <= data.length;
  add({}, '准备删除第 ' + i + ' 个元素', '位置序号从 1 开始，数组下标从 0 开始。第 i 个元素存放在 elem[i−1]。', '原表长 = ' + data.length + '；删除位置 i = ' + i);
  add({ line: 3, phase: 0, status: '执行中' }, valid ? '删除位置合法' : '删除位置不合法', valid ? 'i 位于 1 至 L.length，可以开始前移后续元素。' : data.length ? 'i 必须位于 1 至 L.length，当前输入超出范围。' : '当前是空表，没有可以删除的元素。', '(i<1)||(i>L.length) 为 ' + !valid);
  if (!valid) {
    add({ line: 4, status: 'ERROR' }, '删除失败：返回 ERROR', '没有进行元素前移，表长和全部存储单元保持不变。'); return result;
  }
  for (let j = i; j <= data.length; j++) {
    add({ line: 5, phase: 1, j }, j < data.length ? '循环成立：处理源下标 j=' + j : '循环结束：没有更多元素需要前移', j === i ? 'j 从 i 开始，对应删除位置右边第一个元素的数组下标。' : '执行循环头中的 j++ 后，继续检查是否达到原表末尾。', 'j = ' + j + '；j<=L.length−1 为 ' + (j <= state.length - 1));
    if (j === data.length) break;
    state.storage[j - 1] = state.storage[j];
    add({ line: 6, copy: true, moves: state.moves + 1 }, '把 elem[' + j + '] 复制到 elem[' + (j - 1) + ']', '执行 L.elem[j−1]=L.elem[j]，右侧元素向左前移一格。源单元的数值并没有被清空。', '本次复制值 = ' + state.storage[j] + '；已前移 ' + (state.moves + 1) + ' 次');
  }
  add({ line: 7, phase: 2, length: state.length - 1 }, '表长减 1，缩短有效区', '执行 --L.length。原最后一个有效单元退出有效区，旧值可能仍留在数组中；本算法不清空或释放数组。', 'L.length = ' + (state.length - 1));
  add({ line: 8, phase: 3, status: 'OK' }, '删除完成：返回 OK', '已删除原第 ' + i + ' 个元素（值为 ' + data[i - 1] + '），其后元素的相对顺序保持不变。', '结果：' + (state.storage.slice(0, state.length).join(' → ') || '空表') + '；返回 OK。');
  return result;
}

const NS = 'http://www.w3.org/2000/svg', WIDTH = 92, Y = 154;
const x = index => 36 + index * 104;
let data = [10, 20, 30, 40, 50], position = 3, frames = [], cursor = 0, playing = false, timer = null;
let cells, iMarker, jMarker, effective, copyGroup;
function svg(tag, attrs = {}, parent = $('stage')) { const el = document.createElementNS(NS, tag); Object.entries(attrs).forEach(([key, value]) => el.setAttribute(key, value)); parent.appendChild(el); return el; }
function label(text, attrs, parent) { const el = svg('text', attrs, parent); el.textContent = text; return el; }
function visible(node, value) { node.setAttribute('opacity', value ? 1 : 0); node.setAttribute('aria-hidden', String(!value)); }
function createDiagram() {
  const stage = $('stage'); stage.replaceChildren(); stage.setAttribute('viewBox', '0 0 ' + Math.max(720, x(data.length) + WIDTH) + ' 350');
  svg('title', { id: 'diagramTitle' }).textContent = '顺序表删除：后续元素依次前移'; svg('desc', { id: 'diagramDesc' });
  const defs = svg('defs');
  for (const [id, color] of [['blue', '#2766cc'], ['green', '#16856d'], ['ink', '#162d41']]) {
    const marker = svg('marker', { id: 'arrow-' + id, viewBox: '0 0 10 10', refX: 9, refY: 5, markerWidth: 7, markerHeight: 7, orient: 'auto' }, defs);
    svg('path', { d: 'M 1 1 L 9 5 L 1 9 Z', fill: color }, marker);
  }
  cells = Array.from({ length: 6 }, (_, n) => {
    const g = svg('g', { class: 'array-cell', transform: 'translate(' + x(n) + ' ' + Y + ')', 'data-index': n });
    svg('rect', { width: WIDTH, height: 64, rx: 4 }, g);
    label('', { x: WIDTH / 2, y: 41, class: 'cell-value' }, g);
    label('位置 ' + (n + 1), { x: WIDTH / 2, y: 89, class: 'index' }, g);
    label('elem[' + n + ']', { x: WIDTH / 2, y: 115, class: 'index' }, g); return g;
  });
  label('…', { x: 679, y: Y + 43, 'font-size': 26, fill: '#7b8e9b', 'text-anchor': 'middle' });
  iMarker = svg('g', { id: 'iMarker', class: 'position-marker' });
  svg('rect', { x: -36, y: -22, width: 72, height: 30, rx: 15, fill: '#fff0b3', stroke: '#d4a52d' }, iMarker);
  label('i = ' + position, { x: 0, y: -2, 'text-anchor': 'middle' }, iMarker);
  svg('path', { d: 'M 0 12 V 62', stroke: '#162d41', 'stroke-width': 2, fill: 'none', 'marker-end': 'url(#arrow-ink)' }, iMarker);
  jMarker = svg('g', { id: 'jMarker', class: 'pointer' });
  label('', { id: 'jValue', x: 0, y: 0, fill: '#2766cc' }, jMarker); svg('path', { d: 'M 0 9 V 29', stroke: '#2766cc', 'marker-end': 'url(#arrow-blue)' }, jMarker);
  effective = svg('g', { id: 'effectiveRange' });
  copyGroup = svg('g', { id: 'copyGroup' });
}
function render() {
  const f = frames[cursor], valid = position >= 1 && position <= data.length;
  cells.forEach((cell, index) => {
    const active = index < f.length;
    cell.setAttribute('class', 'array-cell' + (!active ? ' inactive' : '') + (f.copy && index === f.j ? ' source' : '') + (f.copy && index === f.j - 1 ? ' destination' : ''));
    cell.querySelector('.cell-value').textContent = f.storage[index] === undefined ? '—' : f.storage[index];
    cell.dataset.active = String(active); cell.dataset.value = f.storage[index] ?? 'unassigned';
    cell.querySelector('.index').textContent = active ? '位置 ' + (index + 1) : '有效区外';
  });
  const summary = 'L.length = ' + f.length + '；j = ' + (f.j === undefined ? '未初始化' : f.j) + '；前移次数 = ' + f.moves;
  $('stateSummary').textContent = summary + (f.j === data.length ? '。循环已结束，不再读取 elem[j]。' : '');
  visible(iMarker, valid); iMarker.setAttribute('transform', 'translate(' + (x(valid ? position - 1 : 0) + WIDTH / 2) + ' 78)');
  visible(jMarker, f.j !== undefined); jMarker.setAttribute('transform', 'translate(' + (x(f.j ?? 0) + WIDTH / 2) + ' 116)');
  $('jValue').textContent = f.j === undefined ? '' : 'j = ' + f.j;
  effective.replaceChildren();
  if (f.length) svg('path', { d: 'M 36 288 V 298 H ' + (x(f.length - 1) + WIDTH) + ' V 288', fill: 'none', stroke: '#16856d', 'stroke-width': 2 }, effective);
  label('有效区：' + f.length + ' 个元素', { x: 36, y: 329, 'font-size': 18, fill: '#16856d', 'font-weight': 600 }, effective);
  copyGroup.replaceChildren(); visible(copyGroup, f.copy);
  if (f.copy) {
    const start = x(f.j) + WIDTH / 2, end = x(f.j - 1) + WIDTH / 2;
    svg('path', { d: 'M ' + start + ' 146 Q ' + ((start + end) / 2) + ' 83 ' + end + ' 146', fill: 'none', stroke: '#16856d', 'stroke-width': 3, 'marker-end': 'url(#arrow-green)', id: 'copyArrow', 'data-source': f.j, 'data-destination': f.j - 1 }, copyGroup);
    const token = svg('g', { class: 'copy-token', style: '--copy-from:translate(' + (start - 20) + 'px,92px);--copy-to:translate(' + (end - 20) + 'px,92px);animation:copy-value var(--duration) ease both' }, copyGroup);
    svg('rect', { width: 40, height: 30, rx: 7, fill: '#e4f5ed', stroke: '#16856d' }, token);
    label(f.storage[f.j], { x: 20, y: 22, 'text-anchor': 'middle', 'font-size': 19, fill: '#16856d', 'font-weight': 700 }, token);
  }
  window.Chapter2Header.apply('2.5');
  $('explainTitle').textContent = f.title; $('explainText').textContent = f.text; $('condition').textContent = f.condition;
  $('explain').className = 'panel explain' + (f.status === 'OK' ? ' success' : f.status === 'ERROR' ? ' error' : ''); $('condition').className = 'condition' + (f.status === 'OK' ? ' resultline' : '');
  $('stepTag').textContent = cursor === 0 ? 'READY' : 'STEP ' + String(cursor).padStart(2, '0');
  document.querySelectorAll('.code-row').forEach(row => { const active = Number(row.dataset.line) === f.line; row.classList.toggle('active', active); if (active) row.setAttribute('aria-current', 'step'); else row.removeAttribute('aria-current'); });
  revealAnimationCodeRow(document.querySelector('.code-row.active'));
  document.querySelectorAll('.phase').forEach(phase => { phase.classList.toggle('active', Number(phase.dataset.phase) === f.phase); phase.classList.toggle('done', Number(phase.dataset.phase) < f.phase); });
  $('timeline').max = frames.length - 1; $('timeline').value = cursor; $('timeline').setAttribute('aria-valuetext', '第 ' + cursor + ' 步：' + f.title); $('stepCount').textContent = cursor + ' / ' + (frames.length - 1);
  $('prev').disabled = cursor === 0; $('next').disabled = cursor === frames.length - 1; $('play').textContent = playing ? 'Ⅱ 暂停' : cursor === frames.length - 1 ? '↺ 重新播放' : '▶ 自动播放'; $('play').setAttribute('aria-pressed', String(playing));
  Object.assign($('stage').dataset, { storage: JSON.stringify(f.storage), length: f.length, j: f.j ?? 'unassigned', moves: f.moves, copy: f.copy, status: f.status });
  $('diagramDesc').textContent = f.title + '。' + f.text + summary;
  const focusIndex = f.j ?? (valid ? position - 1 : 0), stageBox = $('stage').getBoundingClientRect();
  const scale = Math.min(stageBox.height / 350, stageBox.width / $('stage').viewBox.baseVal.width), offset = (stageBox.width - $('stage').viewBox.baseVal.width * scale) / 2;
  const center = stageBox.left + offset + (x(focusIndex) + WIDTH / 2) * scale;
  const box = { left: center - WIDTH / 2 * scale, right: center + WIDTH / 2 * scale }, view = $('stageScroll').getBoundingClientRect();
  if (box.right > view.right - 20) $('stageScroll').scrollLeft += box.right - view.right + 40; else if (box.left < view.left + 15) $('stageScroll').scrollLeft -= view.left - box.left + 30;
}
function pause() { clearTimeout(timer); timer = null; playing = false; }
function go(next) { pause(); cursor = Math.max(0, Math.min(frames.length - 1, next)); render(); }
function schedule() { clearTimeout(timer); timer = setTimeout(() => { if (!playing) return; if (cursor < frames.length - 1) cursor++; if (cursor === frames.length - 1) pause(); render(); if (playing) schedule(); }, Number($('speed').value)); }
function togglePlay() { if (playing) { pause(); render(); return; } if (cursor === frames.length - 1) cursor = 0; playing = true; render(); schedule(); }
function applyData(values, i) { pause(); data = [...values]; position = i; frames = buildFrames(data, position); cursor = 0; createDiagram(); render(); $('validation').className = 'validation'; }
$('settings').addEventListener('submit', event => {
  event.preventDefault();
  try {
    const raw = $('values').value.trim(), tokens = raw ? raw.split(/[\s,，;；]+/).filter(Boolean) : [];
    if (tokens.length > 6) throw new Error('最多输入六个数字，请减少数据后再应用。');
    if (tokens.some(t => !/^[-+]?\d+$/.test(t) || !Number.isSafeInteger(Number(t)) || Math.abs(Number(t)) > 999)) throw new Error('数据请输入 −999 到 999 之间的整数，用逗号或空格分隔。');
    const value = $('position').value.trim(), i = Number(value); if (!value || !Number.isInteger(i) || Math.abs(i) > 999) throw new Error('删除位置请输入 −999 到 999 之间的整数。');
    applyData(tokens.map(Number), i);
  } catch (error) { pause(); render(); $('validation').textContent = error.message; $('validation').className = 'validation visible'; }
});
document.querySelectorAll('[data-example]').forEach(button => button.addEventListener('click', () => {
  const kind = button.dataset.example, values = kind === 'empty' ? [] : [10, 20, 30, 40, 50], i = kind === 'last' ? 5 : kind === 'invalid' ? 6 : 1;
  $('values').value = values.join(', '); $('position').value = i; applyData(values, i);
}));
$('prev').addEventListener('click', () => go(cursor - 1)); $('next').addEventListener('click', () => go(cursor + 1)); $('reset').addEventListener('click', () => go(0)); $('play').addEventListener('click', togglePlay);
$('timeline').addEventListener('input', () => go(Number($('timeline').value))); $('speed').addEventListener('change', () => { if (playing) schedule(); });
document.addEventListener('keydown', event => {
  if (event.target.closest('input,select,textarea,button') || event.ctrlKey || event.altKey || event.metaKey) return;
  if (event.code === 'Space') { event.preventDefault(); togglePlay(); } else if (event.code === 'ArrowRight') { event.preventDefault(); go(cursor + 1); } else if (event.code === 'ArrowLeft') { event.preventDefault(); go(cursor - 1); } else if (event.code === 'KeyR') go(0);
});
document.addEventListener('visibilitychange', () => { if (document.hidden && playing) { pause(); render(); } });
applyData(data, position);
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
