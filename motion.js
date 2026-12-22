const mast = document.querySelector('#mast');
const menu = mast.querySelector('.menu');
const links = [...mast.querySelectorAll('nav a')];
const sections = links.map(a => document.querySelector(a.hash));
function setMenu(on) {
  mast.classList.toggle('opened',on);
  menu.setAttribute('aria-expanded',String(on));
  menu.firstChild.data = on ? 'Close' : 'Menu';
}
menu.addEventListener('click',()=>setMenu(!mast.classList.contains('opened')));
document.addEventListener('click',e=>{
  if (!menu.contains(e.target)) setMenu(false);
});
document.addEventListener('keydown',e=>{
  if(e.key==='Escape' && mast.classList.contains('opened')) { setMenu(false); menu.focus(); }
});
mast.addEventListener('focusout',e=>{ if(e.relatedTarget && !mast.contains(e.relatedTarget)) setMenu(false) });
const desktop = matchMedia('(min-width:861px)');
desktop.addEventListener('change',()=>setMenu(false));
let pending = false;
function track(){
  pending = false;
  const offset = mast.offsetHeight + 32;
  mast.classList.toggle('solid',scrollY > 50);
  const bottom = innerHeight + scrollY >= document.documentElement.scrollHeight - 2;
  const contact = sections.at(-1).getBoundingClientRect().top <= innerHeight * .6;
  const active = bottom || contact ? links.length-1 : sections.reduce((a,s,i)=>s.getBoundingClientRect().top<=offset?i:a,-1);
  links.forEach((a,i)=>{
    if(i===active) a.setAttribute('aria-current','location');
    else a.removeAttribute('aria-current');
  });
}
function tick(){
  if(!pending){ pending=true; requestAnimationFrame(track) }
}
addEventListener('scroll',tick,{passive:true});
addEventListener('resize',tick); addEventListener('pageshow',tick);
track();

document.querySelectorAll('[data-open]').forEach(button=>{
  const dialog = document.getElementById(button.dataset.open);
  button.addEventListener('click',()=>{dialog.showModal();dialog.scrollTop=0});
  dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close()});
});

// A single contour language: riverbank, wake, and the returning loop.
function stroke(svg, d, opacity, delay){
  const p = document.createElementNS('http://www.w3.org/2000/svg','path');
  p.setAttribute('d',d); p.setAttribute('pathLength','1');
  p.setAttribute('opacity',opacity);
  p.style.setProperty('--delay', delay+'s');
  svg.appendChild(p);
}
const thread = document.querySelector('.traces');
for(let i=0;i<6;i++){
  const curve='M '+(22+i*31)+' 352 C '+(317+i*12)+' '+(296+i*11)+' '+(265+i*37)+' '+(93+i*18)+' '+(553+i*26)+' '+(128+i*13)+' S '+(825+i*24)+' '+(14+i*13)+' 962 '+(-12+i*10);
  stroke(thread, curve, i === 0 ? .92 : .5 - i * .06, i * .085);
}
const rings = document.querySelector('.loops');
for(let i=0;i<20;i++){
  const theta = -.34 + i * .08;
  const rx = 210-i*2.43, ry=110+i*2.48;
  let d='';
  for(let j=0;j<=200;j++){
    const a=j*Math.PI/100;
    const radius=1+.04*Math.cos(a*3-i*.04)+.015*Math.sin(a*5+i*.04);
    const x=rx*Math.cos(a)*radius, y=ry*Math.sin(a)*radius;
    const X=242+x*Math.cos(theta)-y*Math.sin(theta);
    const Y=211+x*Math.sin(theta)+y*Math.cos(theta);
    d+=(j===0?'M':'L')+X.toFixed(2)+' '+Y.toFixed(2);
  }
  stroke(rings, d+'Z', i % 10 === 0 ? .91 : .56, i * .045);
}
const observer = new IntersectionObserver(items=>{
  items.forEach(({target,isIntersecting})=>{
    if(isIntersecting){target.classList.add('drawing');observer.unobserve(target)}
  });
},{threshold:.08});
document.querySelectorAll('.traces,.crossing,.loops').forEach(svg=>observer.observe(svg));
