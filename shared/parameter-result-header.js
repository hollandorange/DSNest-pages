(function(root){
  'use strict';
  root.createParameterResultHeader=function(labels,compact){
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
    root.addEventListener('resize',fit);document.fonts.ready.then(fit);
    return {apply(id){
      const nextHeading=document.querySelector('.panelhead');
      if(heading===nextHeading&&currentId===id)return;
      if(heading)observer.unobserve(heading);
      heading=nextHeading;currentId=id;
      heading.classList.add('parameter-result-heading');observer.observe(heading);fit();
    }};
  };
})(window);
