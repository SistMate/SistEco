/* Validación y lectura del formulario (gather) y acción Calcular. */
'use strict';

function gather(){
  const errs=[]; const E=(msg,id)=>errs.push({msg,id});
  const lives=state.showLives;
  const i0=parseNum(state.i);
  if(isNaN(i0)||i0<0) E('Ingresa una TMAR válida en % (por ejemplo 15).','f-i');
  const unitK=m=>lives?(m.lunit||state.unit):state.unit;
  // unidad común: la más fina de las usadas (todas las vidas se convierten a ella para el M.C.M.)
  const us=[...new Set(state.methods.map(unitK))];
  if(us.includes('Periodos')&&us.length>1) E('No se pueden mezclar «Periodos» con otras unidades de tiempo: usa la misma unidad o elige una unidad real en todos los métodos.','f-hmode');
  const mmax=Math.max(1,...us.map(u=>unitOf(u).m||1));
  const cu=us.length===1?us[0]:(Object.keys(UNITS).find(k=>UNITS[k].m===mmax)||us[0]);
  const U=unitOf(cu);
  const fac=u=>mmax/(unitOf(u).m||1);          // cuántos periodos de la unidad común hay en un periodo de la unidad u
  let n=parseNum(state.n);
  if(!lives){
    if(isNaN(n)||n<1||!Number.isInteger(n)) E('La vida útil debe ser un número entero mayor o igual a 1.','f-n');
    else if(n>200) E(`La vida útil no puede superar 200 ${U.p}.`,'f-n');
  }
  const multi=state.methods.length>1;
  const lockedR=(m,r)=>state.tramos.some(t=>String(t.mid)===String(m.id)&&t.rubro===r);
  const methods=state.methods.map((m,k)=>{
    const name=(m.name||'').trim()||(multi?'Método '+(k+1):'Método único');
    const u=unitK(m), Uk=unitOf(u);
    const o={id:m.id,name,unit:u};
    const inv=parseNum(m.inv,true);
    if(isNaN(inv)||inv<=0) E(`${name}: ingresa una inversión inicial mayor que cero.`,`m-${m.id}-inv`);
    o.inv=inv;
    const opt=(key,label)=>{ const raw=(m[key]||'').trim(); if(raw==='') return 0; const v=parseNum(raw,true); if(isNaN(v)||v<0){ E(`${name}: ${label} no es un número válido (≥ 0).`,`m-${m.id}-${key}`); return 0; } return v; };
    // un rubro definido por tramos/gradiente reemplaza al monto simple (no se suma: evita el doble conteo)
    o.ingT=lockedR(m,'ing'); o.omT=lockedR(m,'om');
    o.ing=o.ingT?0:opt('ing','los ingresos'); o.om=o.omT?0:opt('om','el costo de OyM');
    o.vs=state.showVS?opt('vs','el valor de salvamento'):0;
    if(lives){ const raw=(m.life||'').trim(); const v=raw===''?NaN:parseNum(raw);
      if(isNaN(v)||v<1||!Number.isInteger(v)||v>200){ E(`${name}: ingresa una vida útil entera entre 1 y 200 ${Uk.p}.`,`m-${m.id}-life`); o.life=1; } else o.life=v; }
    else o.life=n;
    o.f=fac(u);
    return o;
  });
  const tramos=state.tramos.map(t=>{
    const mm=methods.find(x=>x.id===t.mid)||methods[0];
    const idx=state.tramos.filter(x=>x.mid===t.mid).indexOf(t)+1;
    const Uk=unitOf(mm.unit);
    const lab=`${mm.name} · tramo #${idx}`; const o={mid:mm.id,rubro:t.rubro,tipo:t.tipo,tid:t.id};
    const d=parseNum(t.desde), h=parseNum(t.hasta);
    if(isNaN(d)||d<1||!Number.isInteger(d)) E(`${lab}: «Desde (${Uk.s})» debe ser un entero ≥ 1.`,`t-${t.id}-desde`);
    if(isNaN(h)||!Number.isInteger(h)||h<d) E(`${lab}: «Hasta (${Uk.s})» debe ser un entero ≥ «Desde (${Uk.s})».`,`t-${t.id}-hasta`);
    o.desde=d; o.hasta=h;
    const b=parseNum(t.base,true); if(isNaN(b)||b<0) E(`${lab}: ingresa un monto base válido (≥ 0).`,`t-${t.id}-base`); o.base=b;
    o.G=0;o.g=0;
    if(t.tipo==='ga'){ const raw=(t.grad||'').trim(); const v=raw===''?0:parseNum(raw,true); if(isNaN(v)) E(`${lab}: el gradiente G no es válido.`,`t-${t.id}-grad`); else o.G=v; }
    if(t.tipo==='gg'){ const raw=(t.grad||'').trim(); const v=raw===''?0:parseNum(raw); if(isNaN(v)||v<=-100) E(`${lab}: el gradiente g (%) no es válido.`,`t-${t.id}-grad`); else o.g=v/100; }
    return o;
  });
  // cada periodo debe pertenecer a UN solo flujo de su rubro: los tramos de un mismo método y rubro no pueden solaparse
  methods.forEach(m=>['ing','om'].forEach(r=>{
    const L=tramos.filter(t=>t.mid===m.id&&t.rubro===r&&!isNaN(t.desde)&&!isNaN(t.hasta)).sort((a,b)=>a.desde-b.desde);
    for(let q=1;q<L.length;q++) if(L[q].desde<=L[q-1].hasta){
      E(`${m.name}: los tramos de ${r==='ing'?'ingresos':'OyM'} se solapan (${L[q-1].desde}–${L[q-1].hasta} y ${L[q].desde}–${L[q].hasta}). Cada periodo debe pertenecer a un solo flujo.`,`t-${L[q].tid}-desde`);
    }
  }));
  // cada método recibe únicamente sus propios tramos
  methods.forEach(m=>{ m.tramos=tramos.filter(t=>t.mid===m.id); });
  let H=n, horizon={mode:'n'};
  if(lives){
    if(state.hmode==='custom'){ const y=parseNum(state.hyear); if(isNaN(y)||y<1||!Number.isInteger(y)||y>1000){ E(`El horizonte debe ser un entero entre 1 y 1000 ${U.p}.`,'f-hyear'); H=1; } else H=y; horizon={mode:'custom',year:H}; }
    else { H=methods.reduce((a,m)=>lcm(a,m.life*m.f),1); horizon={mode:'mcm',lives:methods.map(m=>m.life+' '+unitOf(m.unit).p),common:methods.map(m=>m.life*m.f)}; if(H>1000) E(`El MCM de las vidas (${H} ${U.p}) es demasiado grande. Usa un horizonte personalizado.`,'f-hmode'); }
  }
  // cada método trabaja en su propia unidad: horizonte y tasa equivalentes a esa unidad
  methods.forEach(m=>{
    m.H=H/m.f;
    if(!Number.isInteger(m.H)){ E(`${m.name}: el horizonte (${H} ${U.p}) debe ser múltiplo de su unidad de tiempo.`,'f-hyear'); m.H=Math.ceil(m.H); }
    m.i=isNaN(i0)?0:ratePeriodic(i0,'anual',m.unit).i;
  });
  const rp=isNaN(i0)?{i:0,label:'',formula:'',same:true}:ratePeriodic(i0,'anual',cu);
  const mixed=us.length>1;
  const meta={unit:cu,rtype:U.m==null?'per':'anual',rIn:i0,label:rp.label,formula:rp.formula,same:!!rp.same,mYear:U.m,mixed,
    perUnit:us.map(u=>({unit:u,i:isNaN(i0)?0:ratePeriodic(i0,'anual',u).i,formula:isNaN(i0)?'':ratePeriodic(i0,'anual',u).formula}))};
  return {errs,inp:{meta,i:rp.i,n:lives?H:n,base:state.base,methods,H,horizon,useLives:lives}};
}

function calculate(opts){
  opts=opts||{};
  $$('#datosCard input.err').forEach(x=>x.classList.remove('err'));
  const {errs,inp}=gather();
  const box=$('#errors');
  if(errs.length){
    box.innerHTML=`<div class="errbox" role="alert"><b>Revisa los datos:</b><ul>${errs.map(e=>`<li>${esc(e.msg)}</li>`).join('')}</ul></div>`;
    errs.forEach(e=>{ const el=document.getElementById(e.id); if(el) el.classList.add('err'); });
    const first=document.getElementById(errs[0].id); if(first&&!opts.silent) first.focus();
    return null;
  }
  box.innerHTML='';
  const res=solve(inp); S.lastResult=res;
  S.lastHtml={data:dataHTML(res),proc:procHTML(res),res:resHTML(res)};
  $('#procBox').innerHTML=S.lastHtml.proc; $('#resBox').innerHTML=PDF_TOOLBAR+S.lastHtml.res;
  renderCharts(res);
  if(!opts.noScroll) scrollToSec('resultados');
  return res;
}
