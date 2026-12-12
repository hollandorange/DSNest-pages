'use strict';

const $ = id => document.getElementById(id);
const source = [
  'Status InitList(LinkList &L)',
  '{',
  '   L=new LNode;',
  '   L->next=NULL;',
  '   return OK;',
  '}',
];
source.forEach((line, index) => {
  const row = document.createElement('div');
  row.className = 'code-row'; row.dataset.line = index + 1;
  const escaped = line.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const colored = escaped.replace(/\b(Status|LinkList|LNode|new|return|InitList|NULL|OK)\b/g, token => {
    const kind = /^(Status|LinkList|LNode)$/.test(token) ? 'type'
      : /^(new|return)$/.test(token) ? 'keyword' : token === 'InitList' ? 'function' : 'constant';
    return '<span class="syntax-' + kind + '">' + token + '</span>';
  });
  row.innerHTML = '<code class="syntax-code">' + colored + '</code>';
  $('code').appendChild(row);
});

const frames = [
  { line: 0, phase: -1, allocated: false, nextAssigned: false, status: '待执行',
    heading: '准备构造空单链表', title: '准备初始化单链表',
    text: '点击“下一步”或“自动播放”，观察头结点的创建和 next 置空。初始化不需要输入数据。',
    condition: '此时尚未创建头结点，不能访问 L->next。' },
  { line: 3, phase: 0, allocated: true, nextAssigned: false, status: '执行中',
    heading: '创建头结点，L 指向新节点', title: '创建头结点：L=new LNode',
    text: '申请一个 LNode，并让头指针 L 指向它。头结点不存放有效数据，next 尚未赋值，用问号表示。',
    condition: '已创建头结点；next 尚未确定，还没有建立有效的空表。' },
  { line: 4, phase: 1, allocated: true, nextAssigned: true, status: '执行中',
    heading: '头结点的 next 已置空', title: '后继置空：L->next=NULL',
    text: '将头结点的 next 设置为 NULL，表示它后面没有数据节点。空表仍有头结点，L 本身不为空。',
    condition: 'L ≠ NULL；L->next = NULL；数据节点数 = 0。' },
  { line: 5, phase: 2, allocated: true, nextAssigned: true, status: 'OK',
    heading: '初始化完成：带头结点的空表', title: '初始化完成：返回 OK',
    text: '空单链表建立成功。保留一个头结点，数据节点数为 0，可以继续进行插入等操作。',
    condition: '结果：L → 头结点 → NULL；返回 OK。' },
];
let cursor = 0, playing = false, timer = null;

function visible(id, value) {
  $(id).setAttribute('opacity', value ? 1 : 0);
  $(id).setAttribute('aria-hidden', String(!value));
}
function render() {
  const f = frames[cursor];
  visible('beforeAllocation', !f.allocated);
  visible('headNode', f.allocated); visible('lPointer', f.allocated);
  visible('unknownNext', !f.nextAssigned); visible('nextDot', f.nextAssigned);
  visible('nextEdge', f.nextAssigned); visible('nullLabel', f.nextAssigned);
  Object.assign($('stage').dataset, { allocated: f.allocated, nextAssigned: f.nextAssigned, status: f.status });
  window.Chapter2Header.apply('2.6');
  $('diagramDesc').textContent = f.title + '。' + f.text;
  $('explainTitle').textContent = f.title; $('explainText').textContent = f.text; $('condition').textContent = f.condition;
  $('explain').className = 'panel explain' + (f.status === 'OK' ? ' success' : '');
  $('condition').className = 'condition' + (f.status === 'OK' ? ' resultline' : '');
  $('stepTag').textContent = cursor === 0 ? 'READY' : 'STEP ' + String(cursor).padStart(2, '0');
  document.querySelectorAll('.code-row').forEach(row => {
    const active = Number(row.dataset.line) === f.line;
    row.classList.toggle('active', active);
    if (active) row.setAttribute('aria-current', 'step'); else row.removeAttribute('aria-current');
  });
  revealAnimationCodeRow(document.querySelector('.code-row.active'));
  document.querySelectorAll('.phase').forEach(phase => {
    phase.classList.toggle('active', Number(phase.dataset.phase) === f.phase);
    phase.classList.toggle('done', Number(phase.dataset.phase) < f.phase);
  });
  $('timeline').value = cursor; $('timeline').setAttribute('aria-valuetext', '第 ' + cursor + ' 步：' + f.title);
  $('stepCount').textContent = cursor + ' / 3';
  $('prev').disabled = cursor === 0; $('next').disabled = cursor === frames.length - 1;
  $('play').textContent = playing ? 'Ⅱ 暂停' : cursor === frames.length - 1 ? '↺ 重新播放' : '▶ 自动播放';
  $('play').setAttribute('aria-pressed', String(playing));
  centerDiagram();
}
function centerDiagram() {
  const viewport = $('stageScroll');
  const frame = frames[cursor];
  const focus = $(frame.allocated ? 'headNode' : 'beforeAllocation').getBoundingClientRect();
  const right = frame.nextAssigned ? $('nullLabel').getBoundingClientRect().right : focus.right;
  const view = viewport.getBoundingClientRect();
  viewport.scrollLeft += (focus.left + right) / 2 - (view.left + viewport.clientWidth / 2);
}
window.addEventListener('resize', centerDiagram);
function pause() { clearTimeout(timer); timer = null; playing = false; }
function go(next) { pause(); cursor = Math.max(0, Math.min(frames.length - 1, next)); render(); }
function schedule() {
  clearTimeout(timer);
  timer = setTimeout(() => {
    if (!playing) return;
    if (cursor < frames.length - 1) cursor++;
    if (cursor === frames.length - 1) pause();
    render(); if (playing) schedule();
  }, Number($('speed').value));
}
function togglePlay() {
  if (playing) { pause(); render(); return; }
  if (cursor === frames.length - 1) cursor = 0;
  playing = true; render(); schedule();
}
$('prev').addEventListener('click', () => go(cursor - 1));
$('next').addEventListener('click', () => go(cursor + 1));
$('reset').addEventListener('click', () => go(0));
$('play').addEventListener('click', togglePlay);
$('timeline').addEventListener('input', () => go(Number($('timeline').value)));
$('speed').addEventListener('change', () => { if (playing) schedule(); });
document.addEventListener('keydown', event => {
  if (event.target.closest('input,select,textarea,button') || event.ctrlKey || event.altKey || event.metaKey) return;
  if (event.code === 'Space') { event.preventDefault(); togglePlay(); }
  else if (event.code === 'ArrowRight') { event.preventDefault(); go(cursor + 1); }
  else if (event.code === 'ArrowLeft') { event.preventDefault(); go(cursor - 1); }
  else if (event.code === 'KeyR') go(0);
});
document.addEventListener('visibilitychange', () => { if (document.hidden && playing) { pause(); render(); } });
render();

window.addEventListener('message', event => {
  if (event.source !== window.parent || event.data?.type !== 'dsnest:practice-state') return;
  const state = event.data;
  for (const [name, value] of Object.entries(state.codeStyle ?? {})) {
    if (/^--(?:code-(?:bg|header|ink|rule|muted|size)|mono|exercise-(?:row-height|row-gap|row-padding|code-line-height|heading-height))$/.test(name) && typeof value === 'string') document.documentElement.style.setProperty(name, value);
  }
  $('startPractice').textContent = (state.started ? '继续练习' : '开始练习') + ' →';
  $('startPractice').disabled = Boolean(state.disabled);
  const completed = Math.max(0, Math.min(4, Number(state.completed) || 0));
  $('practiceProgress').textContent = '已完成 ' + completed + '/4' + (completed === 4 ? '，全部完成' : '');
  $('practiceProgress').classList.toggle('complete', completed === 4);
});
$('startPractice').addEventListener('click', () => window.parent.postMessage({ type: 'dsnest:start-practice' }, '*'));
let previousHeight = 0;
const reportHeight = () => {
  const height = Math.ceil($('app').getBoundingClientRect().height);
  if (height !== previousHeight) { previousHeight = height; window.parent.postMessage({ type: 'dsnest:animation-height', height }, '*'); }
};
new ResizeObserver(reportHeight).observe($('app')); reportHeight();
