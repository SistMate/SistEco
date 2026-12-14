/* Formulario de datos: estado, renderizado de métodos/tramos/horizonte y eventos. */
'use strict';

function newMethod(name){ return {id:nid(),name:name||'',inv:'',ing:'',om:'',vs:'',life:'',lunit:''}; }
/* Unidad de tiempo de un método: la propia si hay vidas diferentes; si no, la general. */
const mUnit=m=>state.showLives?(m.lunit||state.unit):state.unit;
/* Unidad común (la más fina) cuando las vidas están en unidades distintas. */
function commonUnit(){
  if(!state.showLives) return state.unit;
  const us=[...new Set(state.methods.map(mUnit))]; if(us.length===1) return us[0];
  const mm=Math.max(...us.map(u=>unitOf(u).m||1)); return Object.keys(UNITS).find(k=>UNITS[k].m===mm)||us[0];
}
const rubroLocked=(m,r)=>state.tramos.some(t=>String(t.mid)===String(m.id)&&t.rubro===r);
/* Un rubro definido por tramos/gradiente reemplaza al monto simple: el campo queda bloqueado (sin doble conteo). */
function syncLocks(){
  state.methods.forEach(m=>['ing','om'].forEach(r=>{
    const el=document.getElementById(`m-${m.id}-${r}`); if(!el) return;
    const lk=rubroLocked(m,r); el.disabled=lk; el.classList.toggle('locked',lk);
    if(lk){ el.value='Definido por tramos/gradiente'; el.classList.remove('err'); } else el.value=m[r]||'';
  }));
}
const state={i:'',n:'',unit:'Años',rtype:'anual',cap:'12',base:'VP',methods:[newMethod()],showVS:false,showLives:false,hmode:'mcm',hyear:'',tramos:[],tsel:''};

function resetState(){
  Object.assign(state,{i:'',n:'',unit:'Años',rtype:'anual',cap:'12',base:'VP',methods:[newMethod()],showVS:false,showLives:false,hmode:'mcm',hyear:'',tramos:[],tsel:''});
  S.methodCounter=0;
}
function fieldHTML(label,id,attrs,val,ph,cls){
  return `<div class="fld ${cls||''}"><label for="${id}">${label}</label><input id="${id}" type="text" inputmode="decimal" autocomplete="off" placeholder="${esc(ph)}" value="${esc(val)}" ${attrs}></div>`;
}
function renderMethods(){
  const multi=state.methods.length>1;
  $('#modeTitle').textContent=multi?'Métodos a comparar':'Método único';
  $('#methods').innerHTML=state.methods.map(m=>{
    const a=`data-mid="${m.id}"`;
    const f=[
      fieldHTML('Inversión inicial',`m-${m.id}-inv`,`${a} data-k="inv"`,m.inv,'Ej. 15000'),
      fieldHTML(unitIng(mUnit(m)),`m-${m.id}-ing`,`${a} data-k="ing"`,m.ing,'Ej. 15000'),
      fieldHTML(unitOm(mUnit(m)),`m-${m.id}-om`,`${a} data-k="om"`,m.om,'Ej. 10000')];
    if(state.showVS) f.push(fieldHTML('Valor de salvamento',`m-${m.id}-vs`,`${a} data-k="vs"`,m.vs,'Ej. 2000'));
    if(state.showLives) f.push(`<div class="fld"><label for="m-${m.id}-life">Vida útil</label><div class="combo"><input id="m-${m.id}-life" ${a} data-k="life" type="text" inputmode="numeric" autocomplete="off" placeholder="Ej. 10" value="${esc(m.life)}" aria-label="Vida útil de ${esc(m.name||'este método')}"><select ${a} data-k="lunit" aria-label="Unidad de tiempo">${['Años','Meses','Trimestres','Semestres','Periodos'].map(u=>`<option${u===mUnit(m)?' selected':''}>${u}</option>`).join('')}</select></div></div>`);
    const head=multi?`<div class="mhd"><input class="nameinp" id="m-${m.id}-name" ${a} data-k="name" value="${esc(m.name)}" aria-label="Nombre del método" maxlength="40"><button type="button" class="qt" data-act="rm-method" data-mid="${m.id}">Quitar</button></div>`:'';
    return `<div class="mbox">${head}<div class="fields">${f.join('')}</div></div>`;
  }).join('');
  $('#fldN').hidden=state.showLives; syncLocks(); syncRateUI();
  $('#pillVS').classList.toggle('on',state.showVS); $('#pillVS').setAttribute('aria-pressed',state.showVS);
  $('#pillLives').classList.toggle('on',state.showLives); $('#pillLives').setAttribute('aria-pressed',state.showLives);
}
/* El horizonte se obtiene siempre por M.C.M. de las vidas (sin tarjeta de selección). */
function renderHorizon(){ const box=$('#horizon'); if(box) box.innerHTML=''; state.hmode='mcm'; }
/* ---- Métodos ↔ tramos: cada tramo / gradiente pertenece a UN método ---- */
const methName=(m,k)=>(m.name||'').trim()||(state.methods.length>1?'Método '+(k+1):'Método único');
function methOptions(sel,withNew){
  return state.methods.map((m,k)=>`<option value="${m.id}" data-mopt="${m.id}" ${String(m.id)===String(sel)?'selected':''}>${esc(methName(m,k))}</option>`).join('')+(withNew?'<option value="new">➕ Método nuevo</option>':'');
}
function addMethodObj(){
  if(state.methods.length===1&&!state.methods[0].name.trim()){ state.methods[0].name='Método 1'; S.methodCounter=1; }
  if(!S.methodCounter) S.methodCounter=state.methods.length;
  S.methodCounter++; const m=newMethod('Método '+S.methodCounter); state.methods.push(m); return m;
}
function tramoHTML(t,idx){
  const o=(v,l,cur)=>`<option value="${v}" ${cur===v?'selected':''}>${l}</option>`;
  const at=`data-tid="${t.id}"`;
  const mk=state.methods.findIndex(m=>String(m.id)===String(t.mid)); const mname=mk>=0?methName(state.methods[mk],mk):'';
  let extra='';
  if(t.tipo==='ga') extra=fieldHTML('Gradiente G',`t-${t.id}-grad`,`${at} data-t="grad"`,t.grad,'Ej. 500','f-monto');
  if(t.tipo==='gg') extra=fieldHTML('Gradiente g (%)',`t-${t.id}-grad`,`${at} data-t="grad"`,t.grad,'Ej. 5','f-monto');
  return `<div class="card tcard"><div class="thd"><h4>Tramo / gradiente #${idx+1} </h4><button type="button" class="qt" data-act="rm-tramo" ${at}>Quitar</button></div>
  <div class="tbox">
    <div class="trow">
      <div class="fld f-met"><label for="t-${t.id}-mid">Método</label><select id="t-${t.id}-mid" ${at} data-t="mid">${methOptions(t.mid,true)}</select></div>
      <div class="fld f-rubro"><label for="t-${t.id}-rubro">Rubro</label><select id="t-${t.id}-rubro" ${at} data-t="rubro">${o('ing','Ingresos (+)',t.rubro)}${o('om','Costo de OyM (-)',t.rubro)}</select></div>
      <div class="fld f-tipo"><label for="t-${t.id}-tipo">Tipo</label><select id="t-${t.id}-tipo" ${at} data-t="tipo">${o('uni','Uniforme',t.tipo)}${o('ga','Gradiente aritmético (G)',t.tipo)}${o('gg','Gradiente geométrico (g%)',t.tipo)}</select></div>
    </div>
    <div class="trow">
      ${fieldHTML(`Desde (${unitOf(mUnit(state.methods.find(x=>String(x.id)===String(t.mid))||state.methods[0])).s})`,`t-${t.id}-desde`,`${at} data-t="desde"`,t.desde,'1','f-per')}
      ${fieldHTML(`Hasta (${unitOf(mUnit(state.methods.find(x=>String(x.id)===String(t.mid))||state.methods[0])).s})`,`t-${t.id}-hasta`,`${at} data-t="hasta"`,t.hasta,'n','f-per')}
      ${fieldHTML('Monto base',`t-${t.id}-base`,`${at} data-t="base"`,t.base,'Ej. 2000','f-monto')}${extra}
    </div>
  </div></div>`;
}
function renderTramos(){
  // método destino para "+ Otro tramo / gradiente"
  const bar='';
  // los tramos se muestran agrupados por método
  const cnt={}; const list=state.methods.flatMap(m=>state.tramos.filter(t=>String(t.mid)===String(m.id)));
  const html=list.map(t=>{ const k=String(t.mid); cnt[k]=(cnt[k]||0)+1; return tramoHTML(t,cnt[k]-1); }).join('');
  $('#tramos').innerHTML=bar+html+(state.tramos.length?`<p class="hint">El tramo reemplaza al monto simple de su rubro. En los gradientes, el monto base es el flujo del primer periodo.</p>`:'');
  syncLocks();
}
/* Controles compuestos: opciones válidas según la unidad, selector de capitalización y tasa periódica resultante. */
function syncRateUI(){
  const cu=commonUnit(), u=unitOf(cu), h=$('#rateHint');
  state.rtype=u.m==null?'per':'anual';
  $('label[for="f-i"]').textContent=u.m==null?'TMAR (por periodo)':'TMAR (anual)';
  const r=parseNum(state.i);
  const us=state.showLives?[...new Set(state.methods.map(mUnit))]:[state.unit];
  const conv=us.filter(x=>unitOf(x).m>1);
  if(u.m==null){ h.textContent='Con «Periodos» la tasa se usa tal cual, por periodo.'; h.title=''; return; }
  if(isNaN(r)||r<0||!conv.length){ h.textContent=''; h.title=''; return; }
  h.textContent=`TMAR anual ${pctStr(r/100)}% → tasa efectiva: `+conv.map(x=>`${pctStr(ratePeriodic(r,'anual',x).i)}% por ${unitOf(x).s}`).join(' · ');
  h.title=conv.map(x=>ratePeriodic(r,'anual',x).formula).join('\n');
}
/* Al cambiar unidad / tasa se actualizan las etiquetas que dependen de la unidad. */
/* Al crear un tramo de un rubro (o cambiarle el rubro), su monto base toma el monto simple que el método ya tenía: no hay que ingresarlo dos veces. */
function prefillBase(t){
  const m=state.methods.find(x=>String(x.id)===String(t.mid)); if(!m) return;
  if(!(t.base||'').trim()&&(m[t.rubro]||'').trim()) t.base=m[t.rubro];
}
function refreshUnitLabels(){ syncRateUI(); renderMethods(); renderHorizon(); renderTramos(); }
function renderForm(){
  $('#f-i').value=state.i; $('#f-n').value=state.n; 
  $('#f-unit').value=state.unit; syncRateUI();
  renderMethods(); renderHorizon(); renderTramos();
}

/* ---- eventos del formulario ---- */
const card=$('#datosCard');
card.addEventListener('input',e=>{
  const el=e.target; if(el.tagName!=='INPUT') return;
  el.classList.remove('err');
  if(el.dataset.g){
    const k=el.dataset.g; state[k]=el.value; if(k==='i') syncRateUI();
    if(k==='n'){ state.tramos.forEach(t=>{ if(t.hastaAuto){ t.hasta=state.n; const h=$(`#t-${t.id}-hasta`); if(h) h.value=state.n; } });
    }
  } else if(el.dataset.mid){
    const m=state.methods.find(x=>String(x.id)===el.dataset.mid); if(m){ m[el.dataset.k]=el.value; if(el.dataset.k==='name') syncMethodNames();
      if(el.dataset.k==='life') state.tramos.forEach(t=>{ if(t.hastaAuto&&String(t.mid)===String(m.id)){ t.hasta=el.value||state.n; const h=$(`#t-${t.id}-hasta`); if(h) h.value=t.hasta; } }); }
  } else if(el.dataset.t){
    const t=state.tramos.find(x=>String(x.id)===el.dataset.tid); if(!t) return;
    t[el.dataset.t]=el.value; if(el.dataset.t==='hasta') t.hastaAuto=false;
  }
});
/* Actualiza en vivo el nombre del método en los selectores de tramos (sin redibujar los campos). */
function syncMethodNames(){
  state.methods.forEach((m,k)=>{
    $$(`#tramos [data-mopt="${m.id}"]`).forEach(o=>o.textContent=methName(m,k));
  });
  state.tramos.forEach(t=>{ const sp=$(`[data-tmeth="${t.id}"]`); const k=state.methods.findIndex(m=>String(m.id)===String(t.mid)); if(sp&&k>=0) sp.textContent=methName(state.methods[k],k); });
}
card.addEventListener('change',e=>{
  const el=e.target; if(el.tagName!=='SELECT') return;
  if(el.dataset.g){ state[el.dataset.g]=el.value; const g=el.dataset.g;
    if(g==='hmode') renderHorizon(); else if(g==='unit') refreshUnitLabels();  }
  else if(el.dataset.mid&&el.dataset.k==='lunit'){
    const m=state.methods.find(x=>String(x.id)===el.dataset.mid); if(m){ m.lunit=el.value; refreshUnitLabels(); }
  }
  else if(el.dataset.t){
    const t=state.tramos.find(x=>String(x.id)===el.dataset.tid); if(!t) return;
    if(el.dataset.t==='mid'){
      // reasigna el tramo a otro método (o crea uno nuevo) sin tocar los demás
      if(el.value==='new'){ const nm=addMethodObj(); t.mid=nm.id; renderMethods(); }
      else t.mid=state.methods.find(m=>String(m.id)===el.value).id;
      prefillBase(t); renderTramos(); return;
    }
    t[el.dataset.t]=el.value;
    if(el.dataset.t==='mid'){
      if(el.value==='new'){ const nm=addMethodObj(); t.mid=nm.id; renderMethods(); }
      t.hasta=t.hastaAuto?((state.showLives&&(state.methods.find(x=>String(x.id)===String(t.mid))||{}).life)||state.n):t.hasta;
      prefillBase(t); renderTramos(); return;
    }
    if(el.dataset.t==='rubro'){ prefillBase(t); renderTramos(); }
    if(el.dataset.t==='tipo') renderTramos();
  }
});
card.addEventListener('keydown',e=>{ if(e.key==='Enter'&&e.target.tagName==='INPUT'){ e.preventDefault(); calculate(); } });
card.addEventListener('click',e=>{
  const b=e.target.closest('[data-act]'); if(!b) return;
  const act=b.dataset.act;
  if(act==='add-method'){
    const last=addMethodObj(); renderMethods(); renderTramos();
    const el=$(`#m-${last.id}-inv`); if(el) el.focus();
  } else if(act==='rm-method'){
    // al quitar un método se quitan también sus tramos / gradientes
    state.methods=state.methods.filter(m=>String(m.id)!==b.dataset.mid);
    state.tramos=state.tramos.filter(t=>String(t.mid)!==b.dataset.mid);
    renderMethods(); renderTramos();
  } else if(act==='tog-vs'){ state.showVS=!state.showVS; renderMethods(); }
  else if(act==='tog-lives'){ state.showLives=!state.showLives;
    // al activar: cada método conserva la unidad y la vida que ya tenía el formulario general
    if(state.showLives) state.methods.forEach(m=>{ m.lunit=m.lunit||state.unit; if(!m.life) m.life=state.n; });
    renderMethods(); renderHorizon(); renderTramos(); syncRateUI(); }
  else if(act==='add-tramo'){
    // el tramo se agrega al método elegido en el selector (o a un método nuevo)
    const lastT=state.tramos[state.tramos.length-1];
    const target=(lastT&&state.methods.find(m=>String(m.id)===String(lastT.mid)))||state.methods[0];
    const nt={id:nid(),mid:target.id,rubro:'ing',tipo:'uni',desde:'1',hasta:(state.showLives&&target.life)||state.n,hastaAuto:true,base:'',grad:''};
    prefillBase(nt); state.tramos.push(nt);
    renderTramos(); const t=state.tramos[state.tramos.length-1]; const el=$(`#t-${t.id}-base`); if(el) el.focus({preventScroll:false});
  }
  else if(act==='rm-tramo'){
    // al quitar el último tramo de un rubro, el campo simple del método vuelve a estar disponible (con el monto base del tramo si estaba vacío)
    const t=state.tramos.find(x=>String(x.id)===b.dataset.tid); state.tramos=state.tramos.filter(x=>String(x.id)!==b.dataset.tid);
    if(t){ const m=state.methods.find(x=>String(x.id)===String(t.mid)); if(m&&!rubroLocked(m,t.rubro)&&t.tipo==='uni'&&!(m[t.rubro]||'').trim()) m[t.rubro]=t.base||''; }
    renderTramos(); }
});
$('#btnCalc').addEventListener('click',()=>calculate());
$('#btnClear').addEventListener('click',()=>clearAll());
$('#sideClear').addEventListener('click',()=>clearAll());

function clearAll(){
  resetState(); renderForm(); $('#errors').innerHTML='';
  S.lastResult=null; S.lastHtml=null; destroyCharts(); renderEmpty();
  toast('Datos limpiados');
}
