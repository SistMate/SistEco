/* Ejemplos precargados y su carga en RESOLVER. */
'use strict';

const P=(name,inv,ing,om,vs,life)=>({name,inv,ing,om,vs:vs||'',life:life||''});
const EXAMPLES=[
 {tag:'Método único · años',title:'1. Proyecto viable (base anual)',desc:'Horno industrial para una pastelería: inversión de 20.000, ingresos de 8.500 y OyM de 2.500 por año, salvamento de 3.000 a los 5 años.',
  st:{i:'10',n:'5',showVS:true,methods:[P('','20000','8500','2500','3000')]}},
 {tag:'Método único · años',title:'2. Proyecto no viable (R.B.C modificado < 1)',desc:'Panadería industrial a 7 años con TMAR de 9%. El numerador neto no alcanza a cubrir la inversión: se rechaza.',
  st:{i:'9',n:'7',showVS:true,methods:[P('','25000','7000','3000','2000')]}},
 {tag:'Método único · meses',title:'3. Flujos mensuales con TMAR anual (36 meses)',desc:'Equipo con flujos mensuales a 36 meses. La TMAR de 12% anual se convierte a tasa efectiva mensual: i = (1 + 0,12)^(1/12) − 1.',
  st:{i:'12',n:'36',unit:'Meses',showVS:true,methods:[P('','18000','700','120','2500')]}},
 {tag:'Método único · tramos',title:'4. Tramos y gradiente aritmético',desc:'Ingresos escalonados: 9.000 en los años 1–3 y 12.000 en los años 4–6. OyM con gradiente aritmético (base 1.000, G = 150). Cada rubro se define solo por sus tramos.',
  st:{i:'12',n:'6',showVS:true,methods:[P('','30000','','','4000')],
   tramos:[{rubro:'ing',tipo:'uni',desde:'1',hasta:'3',base:'9000',grad:''},{rubro:'ing',tipo:'uni',desde:'4',hasta:'6',base:'12000',grad:''},{rubro:'om',tipo:'ga',desde:'1',hasta:'6',base:'1000',grad:'150'}]}},
 {tag:'2 alternativas · incremental',title:'5. Comparación incremental (Defensor vs. Retador)',desc:'Dos alternativas excluyentes a 8 años. Se evalúa el R.B.C modificado de cada una y luego ΔB/ΔC del retador frente al defensor.',
  st:{i:'12',n:'8',showVS:true,methods:[P('Alternativa A','50000','18000','6000','5000'),P('Alternativa B','80000','27000','9000','8000')]}},
 {tag:'2 alternativas · M.C.M.',title:'6. Vidas útiles diferentes (M.C.M.)',desc:'Equipos de 3 y 4 años. Se comparan sobre el M.C.M. de 12 años, con reposición de la inversión y del salvamento en cada ciclo.',
  st:{i:'10',n:'3',showVS:true,showLives:true,methods:[P('Equipo A','30000','24000','9000','4000','3'),P('Equipo B','52000','30000','8500','8000','4')]}}
];
function loadState(st){
  resetState();
  Object.assign(state,{i:st.i,n:st.n,unit:st.unit||'Años',rtype:st.rtype||'anual',cap:st.cap||'12',base:'VP',showVS:!!st.showVS,showLives:!!st.showLives,hmode:st.hmode||'mcm',hyear:st.hyear||''});
  state.methods=st.methods.map(m=>Object.assign(newMethod(),m));
  S.methodCounter=state.methods.length;
  state.tramos=(st.tramos||[]).map(t=>{ const {m,...r}=t; return Object.assign({id:nid(),hastaAuto:false,mid:state.methods[m||0].id},r); });
}
function exSummary(ex){
  try{ loadState(ex.st); const {errs,inp}=gather(); if(errs.length) return null; const r=solve(inp); resetState(); return r; }catch(e){ return null; }
}
function exRateTxt(s){ return 'anual'; }
function renderExamples(){
  const keep=JSON.parse(JSON.stringify(state)); const keepC=S.methodCounter;
  $('#exGrid').innerHTML=EXAMPLES.map((ex,k)=>{
    const r=exSummary(ex); let res='';
    if(r){ res=r.single?`R.B.C modificado = ${fmtR(r.methods[0].ratio)} · ${r.methods[0].viable?'<span class="badge ok">Conveniente</span>':'<span class="badge no">No conveniente</span>'}`:(r.winner?`Seleccionada: ${esc(r.winner.name)} <span class="badge ok">${r.viable.length} viables de ${r.methods.length}</span>`:'<span class="badge no">Ninguna viable</span>'); }
    const s=ex.st; const dur=s.showLives?'vidas de '+s.methods.map(m=>m.life).join(' y ')+' '+unitOf(s.unit||'Años').p:s.n+' '+unitOf(s.unit||'Años').p; const kv=`TMAR ${s.i}% anual · ${dur}${s.methods.length>1?' · '+s.methods.length+' alternativas':''}`;
    return `<div class="card ex"><span class="tg">${esc(ex.tag)}</span><h3>${esc(ex.title)}</h3><p>${esc(ex.desc)}</p><div class="kv">${kv}</div><div class="res">${res}</div><button class="btn primary" type="button" data-ex="${k}">Cargar en RESOLVER</button></div>`;
  }).join('');
  Object.assign(state,keep); S.methodCounter=keepC;
}
$('#exGrid').addEventListener('click',e=>{
  const b=e.target.closest('[data-ex]'); if(!b) return;
  loadState(EXAMPLES[+b.dataset.ex].st); renderForm(); $('#errors').innerHTML='';
  go('resolver');
  setTimeout(()=>{ calculate({noScroll:true,silent:true}); window.scrollTo({top:0,behavior:'instant'}); setActive('datos'); toast('Ejemplo cargado y resuelto: revisa Procedimiento y Resultados'); },30);
});
