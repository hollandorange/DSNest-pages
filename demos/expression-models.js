'use strict';
window.ExpressionModels = (() => {
  const symbols = ['+', '-', '*', '/', '(', ')', '#'];
  // Rows: stack-top operator. Columns: current input character (textbook table 3.1).
  const relations = ['>><<<>>', '>><<<>>', '>>>><>>', '>>>><>>', '<<<<<= ', '>>>> >>', '<<<<< ='];
  function precede(top, current) {
    const row = symbols.indexOf(top), column = symbols.indexOf(current);
    return row < 0 || column < 0 ? null : relations[row][column].trim() || null;
  }
  function normalize(raw) {
    let text = String(raw).replace(/\s/g, '');
    if (text.startsWith('#')) {
      if (!text.endsWith('#') || text.length < 3) throw Error('起始#需要与末尾#成对。');
      text = text.slice(1);
    }
    if (text.endsWith('#')) text = text.slice(0, -1);
    if (!text || text.length > 31) throw Error('请输入1至31个字符的表达式，操作数为一位数字。');
    if (/[^0-9+*/()\-]/.test(text)) throw Error('仅支持0–9、二元+ - * /和圆括号。');
    let expected = true, depth = 0;
    for (const token of text) {
      if (/\d/.test(token)) {
        if (!expected) throw Error('每个操作数只能是一位数字，两个操作数之间需要运算符。');
        expected = false;
      } else if (token === '(') {
        if (!expected) throw Error('左括号前需要二元运算符。');
        depth++;
      } else if (token === ')') {
        if (expected || !depth) throw Error('括号不匹配或括号内缺少操作数。');
        depth--; expected = false;
      } else {
        if (expected) throw Error('缺少操作数；本教材算法不支持一元正负号。');
        expected = true;
      }
    }
    if (expected || depth) throw Error('表达式未完成或括号不匹配。');
    return text + '#';
  }
  // Exact fractions keep mathematical zero exact across intermediate divisions.
  // Frames expose numeric values; BigInt storage stays private to this model.
  function operate([an, ad], theta, [bn, bd]) {
    if (theta === '/' && bn === 0n) throw Error('除数为0，无法执行本次运算。');
    let numerator, denominator;
    if (theta === '+' || theta === '-') {
      numerator = an * bd + (theta === '+' ? bn * ad : -bn * ad); denominator = ad * bd;
    } else if (theta === '*') { numerator = an * bn; denominator = ad * bd; }
    else { numerator = an * bd; denominator = ad * bn; }
    if (denominator < 0n) { numerator = -numerator; denominator = -denominator; }
    let a = numerator < 0n ? -numerator : numerator, b = denominator;
    while (b !== 0n) { const rest = a % b; a = b; b = rest; }
    return [numerator / a, denominator / a];
  }
  function build(raw) {
    const input = normalize(raw), frames = [], fractions = [];
    const state = {input, optr: [], opnd: [], initializedOPND: false, initializedOPTR: false,
      index: -1, ch: null, theta: null, a: null, b: null, x: null, relation: null,
      calculation: null, result: null, status: 'READY', phase: 0, focus: null, line: 0};
    const line = (code, occurrence = 0) => {
      const rows = window.ExpressionContent.source.map((text, n) => [text.replace(/\s/g, ''), n + 1]);
      const item = rows.filter(([text]) => text === code.replace(/\s/g, ''))[occurrence];
      if (!item) throw Error('Missing textbook statement: ' + code);
      return item[1];
    };
    const emit = (code, title, text, occurrence = 0) => {
      state.line = code ? line(code, occurrence) : 0;
      frames.push({...JSON.parse(JSON.stringify(state)), title, text});
    };
    const read = (code, title) => {
      state.index++; state.ch = input[state.index]; state.focus = 'input';
      state.relation = null; state.comparison = null; state.calculation = null;
      emit(code, title, '当前ch = ' + state.ch + '。尚未消费的字符保持原顺序。');
    };
    emit(null, '准备表达式求值', '输入只含一位操作数，#为结束符。按数值显示中间结果与最终值，不模拟字符编码；两个栈尚未初始化。');
    state.initializedOPND = true; state.focus = 'OPND';
    emit('InitStack(OPND);', '初始化操作数栈OPND', '此时操作数栈为空。');
    state.initializedOPTR = true; state.focus = 'OPTR';
    emit('InitStack(OPTR);', '初始化运算符栈OPTR', '此时运算符栈为空。');
    state.optr.push('#');
    emit("Push(OPTR,'#');", '将起始符#压入OPTR', '起始符由算法入栈，不当作操作数读取。');
    read('cin>>ch;', '读入首字符');
    const condition = "while(ch!='#'||GetTop(OPTR)!='#')";
    while (state.ch !== '#' || state.optr.at(-1) !== '#') {
      state.relation = null; state.comparison = null;
      state.phase = 1;
      emit(condition, '检查循环条件', 'ch与OPTR栈顶只要有一个不是#，就要继续处理。');
      const operand = !symbols.includes(state.ch);
      emit('if(!In(ch)){Push(OPND,ch);cin>>ch;}', operand ? 'ch是操作数' : 'ch是算符', operand ? '将它压入OPND，然后读取下一字符。' : '比较栈顶算符与当前ch的优先关系。');
      if (operand) {
        fractions.push([BigInt(state.ch), 1n]);
        state.opnd.push(Number(state.ch)); state.focus = 'OPND';
        emit('if(!In(ch)){Push(OPND,ch);cin>>ch;}', '操作数 ' + state.ch + ' 入栈', '栈顶位于右侧；按数值含义展示教材字符操作数。');
        read('if(!In(ch)){Push(OPND,ch);cin>>ch;}', '操作数入栈后读入下一字符');
        continue;
      }
      state.relation = precede(state.optr.at(-1), state.ch);
      state.comparison = {top: state.optr.at(-1), ch: state.ch, relation: state.relation};
      emit('switch(Precede(GetTop(OPTR),ch))', '比较：' + state.optr.at(-1) + ' ' + state.relation + ' ' + state.ch, '优先关系按教材表3.1，行是栈顶，列是当前ch。');
      if (state.relation === '<') {
        emit("case '<':", '栈顶优先级较低', '当前算符需要先处理，将其压入OPTR。');
        state.optr.push(state.ch); state.focus = 'OPTR';
        emit('Push(OPTR,ch);cin>>ch;', '算符 ' + state.ch + ' 入栈', '先压栈，随后才读新字符。');
        read('Push(OPTR,ch);cin>>ch;', '算符入栈后读入下一字符');
        emit('break;', '结束压栈分支', '返回外层while检查。', 0);
      } else if (state.relation === '>') {
        state.phase = 2;
        emit("case '>':", '栈顶优先级较高，开始归约', '当前ch不变，先完成栈顶运算。');
        state.theta = state.optr.pop(); state.focus = 'OPTR';
        emit('Pop(OPTR,theta);', '弹出算符theta = ' + state.theta, '从OPTR取出本次要执行的算符。');
        const right = fractions.pop();
        state.b = state.opnd.pop(); state.focus = 'OPND';
        emit('Pop(OPND,b);Pop(OPND,a);', '先弹右操作数b = ' + state.b, 'b是后入栈的右操作数，尚未弹出a。');
        const left = fractions.pop();
        state.a = state.opnd.pop();
        emit('Pop(OPND,b);Pop(OPND,a);', '再弹左操作数a = ' + state.a, '必须计算a theta b，减法和除法不能颠倒。');
        try {
          const fraction = operate(left, state.theta, right);
          const result = Number(fraction[0]) / Number(fraction[1]);
          fractions.push(fraction);
          state.calculation = {a: state.a, theta: state.theta, b: state.b, result};
          state.opnd.push(result);
          emit('Push(OPND,Operate(a,theta,b));', '计算并将结果压回OPND', '归约期间不读新字符：当前ch仍为 ' + state.ch + '。');
        } catch (error) {
          state.status = 'ERROR';
          emit('Push(OPND,Operate(a,theta,b));', '停止：除数为0', error.message + '这是辅助函数的未定义运算，未到教材return语句。');
          return frames;
        }
        emit('break;', '结束归约分支', '保持当前ch，继续比较剩余算符。', 1);
      } else if (state.relation === '=') {
        state.phase = 2; emit("case '=':", '左右括号匹配', '栈顶(与当前)匹配，不进行数值运算。');
        state.x = state.optr.pop(); state.focus = 'OPTR';
        emit('Pop(OPTR,x);cin>>ch;', '弹出左括号(', '只从OPTR弹出左括号，不弹操作数。');
        read('Pop(OPTR,x);cin>>ch;', '消去括号后读入下一字符');
        emit('break;', '结束括号分支', '进入下一次while检查。', 2);
      } else throw Error('Invalid operator relation');
    }
    state.phase = 3;
    state.relation = null; state.comparison = null;
    emit(condition, '两个结束符相遇', 'ch为#且OPTR栈顶为#，循环条件为假。');
    state.result = state.opnd.at(-1); state.status = 'DONE'; state.focus = 'OPND';
    emit('return GetTop(OPND);', '返回操作数栈顶', '表达式求值完成；#保留在OPTR，OPND顶保存最终算术值。');
    return frames;
  }
  return {normalize, precede, build};
})();
