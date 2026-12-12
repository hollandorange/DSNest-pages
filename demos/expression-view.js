'use strict';
const $ = id => document.getElementById(id), NS = 'http://www.w3.org/2000/svg';
const source = window.ExpressionContent.source;
let frames = [], cursor = 0, playing = false, timer = null, stream = '', tokens = [], cells = {};
const value = n => typeof n === 'number' ? Number(n.toPrecision(10)).toString() : n ?? '未赋值';
const escapeCode = text => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
source.forEach((text, index) => {
  const row = document.createElement('div'); row.className = 'code-row'; row.dataset.line = index + 1;
  const code = document.createElement('code'); code.className = 'syntax-code';
  code.innerHTML = escapeCode(text).replace(/'(?:[^'\\]|\\.)*'|\b(?:char|while|if|else|switch|case|break|return)\b|\b[A-Za-z_]\w*(?=\s*\()/g, token => {
    const type = token.startsWith("'") ? 'string' : token === 'char' ? 'type' : /^(while|if|else|switch|case|break|return)$/.test(token) ? 'keyword' : 'function';
    return '<span class="syntax-' + type + '">' + token + '</span>';
  });
  row.appendChild(code); $('code').appendChild(row);
});
function svg(tag, attrs = {}, parent = $('stage')) {
  const element = document.createElementNS(NS, tag);
  Object.entries(attrs).forEach(([key, entry]) => element.setAttribute(key, entry));
  parent.appendChild(element); return element;
}
function text(content, attrs, parent) { const label = svg('text', attrs, parent); label.textContent = content; return label; }
function resetGraph() {
  const width = Math.max(760, stream.length * 30 + 70, (Math.ceil(stream.length / 2) + 1) * 64 + 80);
  $('stage').replaceChildren(); $('stage').setAttribute('viewBox', '0 0 ' + width + ' 400');
  $('stage').style.width = width + 'px'; $('stage').style.height = '400px';
  svg('title', {id: 'diagramTitle'}).textContent = '表达式求值：输入流、运算符栈OPTR和操作数栈OPND';
  svg('desc', {id: 'diagramDesc'});
  text('输入字符 · 黄色为当前ch', {x: 24, y: 27, fill: '#526675', 'font-size': 16});
  tokens = [...stream].map((character, index) => {
    const group = svg('g', {transform: 'translate(' + (24 + index * 30) + ' 45)'});
    const rect = svg('rect', {width: 26, height: 34, rx: 5, class: 'expression-token'}, group);
    text(character, {x: 13, y: 23, 'text-anchor': 'middle', fill: '#162d41', 'font-size': 18, 'font-family': 'Consolas, monospace'}, group);
    return rect;
  });
  cells = {};
  for (const [name, y] of [['OPTR',155], ['OPND',285]]) {
    text(name + (name === 'OPTR' ? ' · 运算符栈' : ' · 操作数与中间结果栈'), {x:24, y:y-20, fill:'#162d41', 'font-size':17, 'font-weight':650});
    const empty = text('', {x: 30, y: y+31, fill:'#8193a2', 'font-size':16});
    const top = text('', {x:30, y:y+78, fill:'#2766cc', 'font-size':15, 'font-weight':650});
    const groups = Array.from({length:stream.length+1}, (_,index) => {
      const group = svg('g', {class:'stack-cell' + (name === 'OPTR' ? ' operator' : ''), transform:'translate(' + (24+index*64) + ' '+y+')'});
      svg('rect', {width:58,height:48,rx:5}, group);
      const label = text('', {x:29,y:31}, group);
      return {group,label};
    });
    cells[name] = {groups,empty,top,y};
  }
  $('stageScroll').scrollLeft = 0;
}
function render() {
  const frame = frames[cursor];
  window.Chapter3Header.apply('3.22');
  tokens.forEach((rect, index) => {
    rect.setAttribute('class', 'expression-token' + (index === frame.index ? ' current' : index < frame.index ? ' read' : ''));
  });
  for (const name of ['OPTR','OPND']) {
    const stack = frame[name.toLowerCase()], layer = cells[name];
    layer.empty.textContent = stack.length ? '' : frame[name === 'OPTR' ? 'initializedOPTR' : 'initializedOPND'] ? '空栈' : '尚未初始化';
    layer.groups.forEach(({group,label}, index) => {
      group.style.opacity = index < stack.length ? '1' : '0';
      group.classList.toggle('top', index === stack.length-1);
      group.dataset.stack = name; group.dataset.index = index;
      group.dataset.value = index < stack.length ? String(stack[index]) : '';
      let rendered = index < stack.length ? value(stack[index]) : '';
      if (index < stack.length && typeof stack[index] === 'number') {
        for (let precision=5; rendered.length>7 && precision>=1; precision--) rendered=Number(stack[index].toPrecision(precision)).toString();
      }
      label.textContent = rendered;
      label.style.fontSize = label.textContent.length > 6 ? '12px' : '18px';
    });
    layer.top.textContent = stack.length ? '↑ 栈顶：' + value(stack.at(-1)) : '';
    layer.top.setAttribute('x', 24 + Math.max(0,stack.length-1)*64);
  }
  $('explainTitle').textContent = frame.title; $('explainText').textContent = frame.text;
  const comparison = frame.comparison;
  const state = [frame.ch === null ? 'ch尚未读取' : 'ch = ' + frame.ch];
  if (comparison) state.push('Precede(' + comparison.top + ', ' + comparison.ch + ') = ' + comparison.relation);
  for (const name of ['theta','a','b','x']) if (frame[name] !== null) state.push(name + ' = ' + value(frame[name]));
  $('stateSummary').textContent = state.join('；');
  const calc = frame.calculation;
  $('condition').textContent = frame.status === 'DONE' ? '最终结果：' + value(frame.result) : calc ? value(calc.a) + ' ' + calc.theta + ' ' + value(calc.b) + ' = ' + value(calc.result) : 'OPTR／OPND：从左到右为栈底到栈顶。';
  $('explain').className = 'panel explain' + (frame.status === 'DONE' ? ' success' : frame.status === 'ERROR' ? ' error' : '');
  $('stepTag').textContent = cursor ? 'STEP ' + String(cursor).padStart(2,'0') : 'READY';
  document.querySelectorAll('.code-row').forEach(row => {
    const active = Number(row.dataset.line) === frame.line;
    row.classList.toggle('active',active);
    if (active) row.setAttribute('aria-current','step'); else row.removeAttribute('aria-current');
  });
  revealAnimationCodeRow(document.querySelector('.code-row.active'));
  document.querySelectorAll('.phase').forEach(phase => { phase.classList.toggle('active',Number(phase.dataset.phase) === frame.phase); phase.classList.toggle('done',Number(phase.dataset.phase) < frame.phase); });
  $('timeline').max = frames.length-1; $('timeline').value = cursor; $('timeline').setAttribute('aria-valuetext',frame.title);
  $('stepCount').textContent = cursor + ' / ' + (frames.length-1); $('prev').disabled = !cursor; $('next').disabled = cursor === frames.length-1;
  $('play').textContent = playing ? 'Ⅱ 暂停' : cursor === frames.length-1 ? '↺ 重新播放' : '▶ 自动播放'; $('play').setAttribute('aria-pressed',String(playing));
  $('stage').dataset.state = JSON.stringify(frame); $('diagramDesc').textContent = frame.title + '。' + frame.text + state.join('；');
  const position = frame.focus === 'input' ? 24+Math.max(0,frame.index)*30 : 24+Math.max(0,frame[frame.focus?.toLowerCase()]?.length-1)*64;
  const viewport = $('stageScroll'), offset = $('stage').getBoundingClientRect().left-viewport.getBoundingClientRect().left;
  if (offset+position < 14) viewport.scrollLeft += offset+position-24;
  else if (offset+position+60 > viewport.clientWidth-12) viewport.scrollLeft += offset+position+80-viewport.clientWidth;
}
function pause() { clearTimeout(timer); timer=null; playing=false; }
function go(position) { pause(); cursor=Math.max(0,Math.min(frames.length-1,position)); render(); }
function schedule() { clearTimeout(timer); timer=setTimeout(() => { if (!playing) return; cursor++; if (cursor>=frames.length-1) pause(); render(); if (playing) schedule(); },Number($('speed').value)); }
function togglePlay() { if (playing) { pause(); render(); return; } if (cursor===frames.length-1) cursor=0; playing=true; render(); schedule(); }
function apply(raw) {
  const built=window.ExpressionModels.build(raw);
  pause(); frames=built; stream=built[0].input; cursor=0; resetGraph(); render();
  $('validation').className='validation'; $('expression').value=stream;
}
$('settings').addEventListener('submit', event => { event.preventDefault(); try { apply($('expression').value); } catch (error) { pause(); render(); $('validation').textContent=error.message; $('validation').className='validation visible'; } });
document.querySelectorAll('[data-expression]').forEach(button => button.addEventListener('click',() => apply(button.dataset.expression)));
$('prev').addEventListener('click',() => go(cursor-1)); $('next').addEventListener('click',() => go(cursor+1)); $('reset').addEventListener('click',() => go(0)); $('play').addEventListener('click',togglePlay);
$('timeline').addEventListener('input',() => go(Number($('timeline').value))); $('speed').addEventListener('change',() => { if (playing) schedule(); });
document.addEventListener('keydown', event => {
  if (event.target.closest('input,select,textarea,button') || event.ctrlKey || event.altKey || event.metaKey) return;
  if (event.code==='Space') { event.preventDefault(); togglePlay(); } else if (event.code==='ArrowRight') { event.preventDefault(); go(cursor+1); } else if (event.code==='ArrowLeft') { event.preventDefault(); go(cursor-1); } else if (event.code==='KeyR') go(0);
});
document.addEventListener('visibilitychange',() => { if (document.hidden && playing) { pause(); render(); } });
apply($('expression').value);
window.addEventListener('message',event => {
  if (event.source!==window.parent || event.data?.type!=='dsnest:practice-state') return;
  const state=event.data;
  for (const [name,entry] of Object.entries(state.codeStyle ?? {})) if (/^--(?:code-(?:bg|header|ink|rule|muted|size)|mono|exercise-(?:row-height|row-gap|row-padding|code-line-height|heading-height))$/.test(name) && typeof entry==='string') document.documentElement.style.setProperty(name,entry);
  $('startPractice').textContent=(state.started?'继续练习':'开始练习')+' →'; $('startPractice').disabled=Boolean(state.disabled);
  const completed=Math.max(0,Math.min(4,Number(state.completed)||0)); $('practiceProgress').textContent='已完成 '+completed+'/4'+(completed===4?'，全部完成':''); $('practiceProgress').classList.toggle('complete',completed===4);
});
$('startPractice').addEventListener('click',() => window.parent.postMessage({type:'dsnest:start-practice'},'*'));
let previousHeight=0;
const reportHeight=() => { const height=Math.ceil($('app').getBoundingClientRect().height); if (height!==previousHeight) { previousHeight=height; window.parent.postMessage({type:'dsnest:animation-height',height},'*'); } };
new ResizeObserver(reportHeight).observe($('app')); reportHeight();
