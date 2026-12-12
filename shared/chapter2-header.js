(function(root){
  'use strict';
  const labels={
    '2.1':['输入顺序表变量','返回初始化成功状态'],
    '2.2':['输入顺序表和取值位置','输出取值是否成功，值存入e'],
    '2.3':['输入顺序表和待查找元素','返回首个匹配位置，未找到为0'],
    '2.4':['输入顺序表、插入位置和元素','输出插入是否成功'],
    '2.5':['输入顺序表和删除位置','输出删除是否成功'],
    '2.6':['输入链表头指针','返回初始化成功状态'],
    '2.7':['输入链表指针和取值位置','输出取值是否成功，值存入e'],
    '2.8':['输入链表指针和待查找元素','返回首个匹配结点，未找到为NULL'],
    '2.9':['输入链表指针、插入位置和元素','输出插入是否成功'],
    '2.10':['输入链表指针和删除位置','输出删除是否成功'],
    '2.11':['输入链表指针和元素个数','创建结果保存在L中'],
    '2.12':['输入链表指针和元素个数','创建结果保存在L中'],
    '2.13':['输入双向链表、插入位置和元素','输出插入是否成功'],
    '2.14':['输入双向链表和删除位置','输出删除是否成功'],
    '2.15':['输入两个线性表','合并结果保存在LA中'],
    '2.16':['输入两个有序顺序表','合并结果保存在LC中'],
    '2.17':['输入两个有序链表','合并结果保存在LC中'],
    '2.18':['输入多项式指针和项数','创建结果保存在P中'],
    '2.19':['输入两个有序多项式','相加结果保存在Pa中'],
  };
  const compact={
    '2.1':['顺序表L','初始化成功'],
    '2.2':['顺序表、i','状态；值存e'],
    '2.3':['顺序表、e','位置；否则0'],
    '2.4':['顺序表、i、e','插入是否成功'],
    '2.5':['顺序表、i','删除是否成功'],
    '2.6':['头指针L','初始化成功'],
    '2.7':['链表、i','状态；值存e'],
    '2.8':['链表、e','结点地址或NULL'],
    '2.9':['链表、i、e','插入是否成功'],
    '2.10':['链表、i','删除是否成功'],
    '2.11':['头指针、n','结果存入L'],
    '2.12':['头指针、n','结果存入L'],
    '2.13':['双向链表、i、e','插入是否成功'],
    '2.14':['双向链表、i','删除是否成功'],
    '2.15':['线性表A、B','结果存入LA'],
    '2.16':['有序顺序表A、B','结果存入LC'],
    '2.17':['有序链表A、B','结果存入LC'],
    '2.18':['多项式P、n','结果存入P'],
    '2.19':['多项式Pa、Pb','结果存入Pa'],
  };
  let heading=null,currentId=null;
  function fit(){
    if(!heading||!heading.clientWidth)return;
    [heading.querySelector('.paneltitle'),heading.querySelector('.subtle')].forEach((element,i)=>{
      element.textContent=labels[currentId][i];
      element.title=labels[currentId][i];element.setAttribute('aria-label',labels[currentId][i]);
      if(element.scrollWidth>element.clientWidth)element.textContent=compact[currentId][i];
    });
  }
  const observer=new ResizeObserver(fit);
  root.addEventListener('resize',fit);
  document.fonts.ready.then(fit);
  root.Chapter2Header={apply(id){
    const nextHeading=document.querySelector('.panelhead');
    if(heading===nextHeading&&currentId===id)return;
    if(heading)observer.unobserve(heading);
    heading=nextHeading;currentId=id;
    heading.classList.add('parameter-result-heading');
    observer.observe(heading);fit();
  }};
})(window);
