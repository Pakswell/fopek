(() => {
  const calm=matchMedia('(prefers-reduced-motion: reduce)');
  const viewer=document.querySelector('.photo-viewer');
  const frame=viewer.querySelector('.viewer-frame');
  const full=frame.querySelector('img');
  const zoom=viewer.querySelector('[data-zoom]');
  const panels=new Map();
  const ease='cubic-bezier(.2,.75,.24,1)';
  const natural={opacity:1,transform:'translate(0px,0px) scale(1)'};
  const center=(a,b,k)=> a[k]-b[k]+(a[k==='left'?'width':'height']-b[k==='left'?'width':'height'])/2;
  function origin(dialog,source) {
    const a=source.getBoundingClientRect(), b=dialog.getBoundingClientRect();
    const dx=center(a,b,'left'), dy=center(a,b,'top');
    if(dialog===viewer){
      const img=(frame.classList.contains('is-zoomed')?frame:full).getBoundingClientRect();
      const ratio=Math.min(1, a.width/img.width, a.height/img.height);
      const x=dx-ratio*center(img,b,'left'), y=dy-ratio*center(img,b,'top');
      return {opacity:.12,transform:'translate('+x+'px,'+y+'px) scale('+ratio+')'};
    }
    // Keep text legible; the product row gives direction, not a long flight.
    const d=Math.min(.32,68/Math.max(1,Math.hypot(dx,dy)));
    return {opacity:0,transform:'translate('+dx*d+'px,'+dy*d+'px) scale(.94)'};
  }
  function stop(dialog) {
    const ctx=panels.get(dialog);
    if(ctx?.motion){ctx.motion.onfinish=null;ctx.motion.cancel();ctx.motion=null;}
  }
  function play(dialog,start,end,ms,done) {
    stop(dialog);
    if(calm.matches || !dialog.animate) { done?.();return; }
    const ctx=panels.get(dialog);
    ctx.motion=dialog.animate([start,end],{duration:ms,easing:ease,fill:'both'});
    ctx.motion.onfinish=()=>{done?.();stop(dialog);};
  }
  function show(dialog,button) {
    panels.set(dialog,{button,motion:null,closing:false});
    dialog.showModal();
    dialog.scrollTop=0;
    dialog.classList.add('lit');
    const source=dialog===viewer?button.querySelector('img'):button;
    play(dialog,origin(dialog,source),natural,dialog===viewer?265:205);
  }
  function current(dialog) {
    const style=getComputedStyle(dialog);
    return {transform:style.transform,opacity:style.opacity};
  }
  function close(dialog) {
    const ctx=panels.get(dialog);
    if(!ctx || ctx.closing || !dialog.open)return;
    ctx.closing=true;
    const start=current(dialog);
    stop(dialog);
    dialog.classList.remove('lit');
    dialog.style.transform='';dialog.style.opacity='';
    const source=dialog===viewer?ctx.button.querySelector('img'):ctx.button;
    const end=origin(dialog,source);
    end.opacity=0;
    play(dialog,start,end,dialog===viewer?205:160,()=>dialog.close());
  }
  for(const dialog of document.querySelectorAll('dialog')){
    dialog.addEventListener('cancel',e=>{e.preventDefault();close(dialog);});
    dialog.addEventListener('submit',e=>{e.preventDefault();close(dialog);});
    dialog.addEventListener('click',e=>{
      if(e.target!==dialog)return;
      const r=dialog.getBoundingClientRect();
      if(e.clientX<r.left || e.clientX>r.right || e.clientY<r.top || e.clientY>r.bottom)close(dialog);
    });
    dialog.addEventListener('close',()=>{
      if(dialog.open)return;
      stop(dialog);
      panels.get(dialog)?.button.focus({preventScroll:true});
      panels.delete(dialog);
    });
  }
  calm.addEventListener?.('change',()=>{if(calm.matches)for(const [dialog,ctx] of panels){stop(dialog);if(ctx.closing)dialog.close();}});
  for(const button of document.querySelectorAll('[data-dialog]')){
    button.addEventListener('click',()=>show(document.getElementById(button.dataset.dialog),button));
  }
  let drag=null, ticket=0;
  const zoomed=()=>frame.classList.contains('is-zoomed');
  function setZoom(on){
    frame.classList.toggle('is-zoomed',on);
    zoom.setAttribute('aria-pressed',String(on));
    zoom.textContent=on?'Fit photo':'Zoom in';
    frame.scrollTo((frame.scrollWidth-frame.clientWidth)/2,(frame.scrollHeight-frame.clientHeight)/2);
  }
  for(const entry of document.querySelectorAll('.photo-entry')){
    entry.addEventListener('click',()=>{
      const thumb=entry.querySelector('img'), version=++ticket;
      viewer.querySelector('h2').textContent=entry.dataset.title;
      // Keep the decoded thumbnail visible while the full-resolution image loads.
      full.alt=thumb.alt;
      full.width=Number(entry.dataset.width);
      full.height=Number(entry.dataset.height);
      full.style.setProperty('--native',entry.dataset.width+'px');
      full.style.setProperty('--ratio',String(Number(entry.dataset.width)/Number(entry.dataset.height)));
      full.src=thumb.currentSrc || thumb.src;
      zoom.disabled=true;
      setZoom(false);
      show(viewer,entry);
      const high=new Image();
      high.src=entry.dataset.full;
      high.decode().then(()=>{
        if(version!==ticket||!viewer.open)return;
        full.src=high.src;
        full.style.setProperty('--pixel-width',high.naturalWidth+'px');
        zoom.disabled=false;
      }).catch(()=>{
        if(version!==ticket||!viewer.open)return;
        full.style.setProperty('--pixel-width',thumb.naturalWidth+'px');
        zoom.disabled=!thumb.naturalWidth;
      });
    });
  }
  viewer.addEventListener('close',()=>{
    if(viewer.open)return;
    ticket++; drag=null; setZoom(false);
    full.removeAttribute('src'); full.style.removeProperty('--pixel-width');
    viewer.style.transform='';viewer.style.opacity='';
  });
  zoom.addEventListener('click',()=>{if(!panels.get(viewer)?.closing)setZoom(!zoomed());});
  viewer.querySelector('[data-dismiss]').addEventListener('click',()=>close(viewer));
  // Only the fitted image captures a vertical pull. Native pan and pinch stay available.
  frame.addEventListener('pointerdown',e=>{
    if(e.pointerType!=='touch'||zoomed()||panels.get(viewer)?.closing)return;
    if(!e.isPrimary){if(drag)settle(false);return;}
    if(viewer.scrollTop>0 || window.visualViewport?.scale>1.01)return;
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,dy:0,prev:e.clientY,t:e.timeStamp,v:0};
    frame.setPointerCapture(e.pointerId);
  });
  frame.addEventListener('pointermove',e=>{
    if(!drag||drag.id!==e.pointerId)return;
    const dy=e.clientY-drag.y;
    if(!drag.active){
      if(dy<6 || dy<Math.abs(e.clientX-drag.x)*1.2)return;
      stop(viewer);drag.active=true;
    }
    drag.v=(e.clientY-drag.prev)/Math.max(1,e.timeStamp-drag.t);
    drag.prev=e.clientY;drag.t=e.timeStamp;
    drag.dy=Math.max(0,dy);
    if(calm.matches)return;
    const f=Math.min(1,drag.dy/240);
    viewer.style.transform='translateY('+drag.dy+'px) scale('+(1-.055*f)+')';
    viewer.style.opacity=String(1-.18*f);
  });
  function settle(dismiss){
    const active=drag?.active;
    drag=null;
    if(!active||!viewer.open||panels.get(viewer)?.closing)return;
    if(dismiss){close(viewer);return;}
    const start=current(viewer);
    viewer.style.transform='';viewer.style.opacity='';
    play(viewer,start,natural,180);
  }
  frame.addEventListener('pointerup',e=>{
    if(drag?.id===e.pointerId)settle(drag.dy>=72 || (drag.dy>32 && drag.v>.55 && e.timeStamp-drag.t<70));
  });
  for(const event of ['pointercancel','lostpointercapture']){
    frame.addEventListener(event,e=>{if(e.pointerId===drag?.id)settle(false);});
  }
})();
