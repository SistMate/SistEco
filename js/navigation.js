/* Navegación entre vistas, scroll suave y scrollspy del RESOLVER. */
'use strict';

const SECS=['datos','procedimiento','resultados','graficos'];
function offsetTop(){ const hdr=$('.top').offsetHeight; const mob=matchMedia('(max-width:860px)').matches; return hdr+(mob?$('#side').offsetHeight:0)+16; }
function setActive(id){ $$('.side .item[data-sec]').forEach(b=>b.classList.toggle('active',b.dataset.sec===id)); }
let lock=false, lockT;
function scrollToSec(id){
  const el=document.getElementById('sec-'+id); if(!el) return;
  setActive(id); lock=true; clearTimeout(lockT); lockT=setTimeout(()=>{lock=false;spy();},700);
  window.scrollTo({top:Math.max(0,el.getBoundingClientRect().top+window.scrollY-offsetTop()+1),behavior:'smooth'});
}
function spy(){
  if(lock||!document.body.classList.contains('resolver')) return;
  const off=offsetTop()+10; let cur=SECS[0];
  for(const id of SECS){ if(document.getElementById('sec-'+id).getBoundingClientRect().top<=off) cur=id; }
  setActive(cur);
}
let ticking=false;
window.addEventListener('scroll',()=>{
  if(lock){ clearTimeout(lockT); lockT=setTimeout(()=>{lock=false;spy();},140); return; }
  if(!ticking){ ticking=true; requestAnimationFrame(()=>{ticking=false;spy();}); }
},{passive:true});
$$('.side .item[data-sec]').forEach(b=>b.addEventListener('click',()=>scrollToSec(b.dataset.sec)));

const VIEWS=['inicio','resolver','fundamentos','ejemplos','conocenos'];
function show(v){
  if(!VIEWS.includes(v)) v='inicio';
  $$('.view').forEach(x=>x.classList.toggle('active',x.id==='view-'+v));
  $$('.nav a').forEach(a=>a.classList.toggle('active',a.dataset.view===v));
  document.body.classList.toggle('resolver',v==='resolver');
  window.scrollTo({top:0,behavior:'instant'});
  if(v==='resolver'){ setActive('datos'); if(S.lastResult&&charts.ch1) Object.values(charts).forEach(c=>c.resize()); }
}
function go(v){ if(location.hash==='#'+v) show(v); else location.hash=v; }
window.addEventListener('hashchange',()=>show(location.hash.slice(1)));
$$('.nav a').forEach(a=>a.addEventListener('click',()=>go(a.dataset.view)));
document.addEventListener('click',e=>{ const g=e.target.closest('[data-go]'); if(g) go(g.dataset.go); });
