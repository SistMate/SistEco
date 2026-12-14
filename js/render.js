/* Renderizado de Procedimiento y Resultados (HTML). */
'use strict';

const PDF_TOOLBAR='<div class="restools"><button type="button" class="btn primary" data-pdf><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12m0 0-4-4m4 4 4-4M5 21h14"/></svg>Descargar en PDF</button></div>';
const ICON_EMPTY='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="3"/><path d="M3 9h18M9 21V9"/></svg>';
function renderEmpty(){
  const e=(t)=>`<div class="card empty">${ICON_EMPTY}<b>${t}</b><span>Completa los datos y pulsa «Calcular».</span></div>`;
  $('#procBox').innerHTML=e('Aún no hay procedimiento');
  $('#resBox').innerHTML=e('Aún no hay resultados');
  $('#chartBox').innerHTML=e('Aún no hay gráficos');
}
function tbl(head,rows,cls){
  return `<table class="t ${cls||''}"><thead><tr>${head.map(h=>`<th class="${h.n?'num':h.c?'ctr':''}">${h.t}</th>`).join('')}</tr></thead><tbody>${rows.join('')}</tbody></table>`;
}
/* Un paso del procedimiento: número, título, frase guía (qué se hace) y contenido. */
function step(n,title,lead,body){ return `<div class="step"><div class="step-h"><span class="sn">${n}</span><h3>${title}</h3></div><div class="step-b">${lead?`<p class="lead">${lead}</p>`:''}${body}</div></div>`; }
const badge=m=>m.status==='winner'?'<span class="badge win">Seleccionada</span>':m.status==='viable'?'<span class="badge ok">Viable</span>':'<span class="badge no">Descartada</span>';
const badgeInd=m=>m.viable?'<span class="badge ok">Viable (≥ 1)</span>':'<span class="badge no">Se descarta (&lt; 1)</span>';

/* ---- DATOS: lo que se ingresó (va primero en el PDF) ---- */
/* Texto corto de la tasa aplicada: lo ingresado, su tipo y la tasa efectiva por periodo resultante. */
function rateText(res){
  const M=res.meta, u=unitOf(M.unit), r=pctStr(M.rIn/100);
  const kind=M.rtype==='nominal'?`nominal anual, cap. ${capName(M.cap)}`:M.rtype==='anual'?'efectiva anual':`efectiva del ${u.s}`;
  return M.same&&M.rtype!=='nominal'?`${r}% ${kind}`:`${r}% ${kind} → i = ${pctStr(res.i)}% efectiva por ${u.s}`;
}
function dataHTML(res){
  const pl=pctStr(res.i)+'%', U=unitOf(res.meta.unit);
  let b=`<p class="params"><b>Unidad de tiempo:</b> ${res.meta.mixed?'mixta (horizonte en '+U.p+')':U.P} &nbsp;·&nbsp; <b>TMAR:</b> ${res.meta.mixed?pctStr(res.meta.rIn/100)+'% efectiva anual (se convierte a la unidad de cada método)':rateText(res)} &nbsp;·&nbsp; <b>Base de análisis:</b> ${res.base} &nbsp;·&nbsp; <b>Horizonte:</b> ${res.H} ${U.p}`;
  if(res.useLives) b+=res.horizon.mode==='mcm'?` (MCM de ${res.horizon.lives.join(', ')})`:' (personalizado)';
  b+='</p>';
  b+=tbl([{t:'Método'},{t:'Inversión',n:1},{t:res.meta.mixed?'Ingresos (por periodo)':unitIng(res.meta.unit),n:1},{t:res.meta.mixed?'Costo OyM (por periodo)':unitOmT(res.meta.unit),n:1},{t:'Salvamento',n:1},{t:res.useLives?'Vida útil':`Vida útil (${U.p})`,n:1}],
    res.inputs.map(m=>`<tr><td>${esc(m.name)}</td><td class="num">${fmt(m.inv)}</td><td class="num">${m.ingT?'Por tramos':fmt(m.ing)}</td><td class="num">${m.omT?'Por tramos':fmt(m.om)}</td><td class="num">${fmt(m.vs)}</td><td class="num">${m.life}${res.useLives?' '+unitOf(m.unit).p:''}</td></tr>`));
  if(res.tramos.length){
    const mu=res.methods.length>1;
    const cnt={};
    b+=`<h4>Tramos / gradientes${mu?' por método':''}</h4>`+tbl([...(mu?[{t:'Método'}]:[]),{t:'#'},{t:'Rubro'},{t:'Tipo'},{t:res.meta.mixed?'Periodos':U.P,n:1},{t:'Monto base',n:1},{t:'Gradiente',n:1}],
      res.tramos.map(t=>{ cnt[t.mid]=(cnt[t.mid]||0)+1; return `<tr>${mu?`<td>${esc(t.mname)}</td>`:''}<td>${cnt[t.mid]}</td><td>${RUBRO_LBL[t.rubro]}</td><td>${TIPO_LBL[t.tipo]}</td><td class="num">${t.desde} – ${t.hasta}${res.meta.mixed?' '+unitOf((res.inputs.find(x=>x.id===t.mid)||{}).unit).p:''}</td><td class="num">${fmt(t.base)}</td><td class="num">${t.tipo==='ga'?'G = '+fmt(t.G):t.tipo==='gg'?'g = '+pctStr(t.g)+'%':'—'}</td></tr>`; }));
  }
  if(res.notes.length) b+=`<div class="note"><b>Observaciones</b><ul>${res.notes.map(n=>`<li>${esc(n)}</li>`).join('')}</ul></div>`;
  return `<div class="step"><div class="step-b">${b}</div></div>`;
}

/* ---- PROCEDIMIENTO: 4 pasos cortos, cada uno con su frase guía ---- */
function procHTML(res){
  const pl=pctStr(res.i)+'%', B=res.base, bk=res.baseKey, multiM=res.methods.length>1;
  let h='', n=0;

  // ---- Factores financieros
  const fr=new Map(); const add=(l,f,v)=>fr.set(l,[l,f,v]);
  const FP={pa:'[(1 + i)ⁿ − 1] / [i (1 + i)ⁿ]',pf:'1 / (1 + i)ⁿ',ap:'i (1 + i)ⁿ / [(1 + i)ⁿ − 1]',af:'i / [(1 + i)ⁿ − 1]',pg:'[(1 + i)ⁿ − i·n − 1] / [i² (1 + i)ⁿ]',gg:'[1 − ((1+g)/(1+i))ᵐ] / (i − g)'};
  res.methods.forEach(m=>{
    const i=m.i, pl=pctStr(i)+'%', len=m.cyc[0].len;
    if(m.comps.some(c=>c.kind==='ing'||c.kind==='om')) add(`(P/A, ${pl}, ${len})`,FP.pa,F.pa(i,len));
    if(m.vs.vp>0) add(`(P/F, ${pl}, ${m.life})`,FP.pf,F.pf(i,m.life));
    m.tr.forEach(t=>{
      const bb=Math.min(t.hasta,len); if(t.desde>bb) return; const mm=bb-t.desde+1;
      if(t.desde>1) add(`(P/F, ${pl}, ${t.desde-1})`,FP.pf,F.pf(i,t.desde-1));
      if(t.tipo!=='gg') add(`(P/A, ${pl}, ${mm})`,FP.pa,F.pa(i,mm));
      if(t.tipo==='ga') add(`(P/G, ${pl}, ${mm})`,FP.pg,F.pg(i,mm));
      if(t.tipo==='gg') add(`Factor geométrico (i=${pl}, g=${pctStr(t.g)}%, m=${mm})`,FP.gg,F.gg(i,t.g,mm));
    });
  });
  add(`(A/P, ${pl}, ${res.H})`,FP.ap,F.ap(res.i,res.H));
  h+=step(++n,'Factores financieros',(res.meta.mixed?`Tasa equivalente por unidad de tiempo: ${res.meta.perUnit.filter(p=>unitOf(p.unit).m>1).map(p=>p.formula).join('; ')}. Horizonte común (M.C.M.): ${res.H} ${unitOf(res.meta.unit).p}.`:res.meta.same?'Factores con la tasa y el horizonte del ejercicio.':`Tasa efectiva por ${unitOf(res.meta.unit).s} a partir de la TMAR anual: ${res.meta.formula}.`),
    tbl([{t:'Factor'},{t:'Fórmula',c:1},{t:'Valor',n:1}],[...fr.values()].map(r=>`<tr><td>${r[0]}</td><td class="expr">${r[1]}</td><td class="num">${fF(r[2])}</td></tr>`))+
    `<p class="hint">Para pasar de VP a CAUE: CAUE = VP × (A/P, ${pctStr(res.i)}%, ${res.H}) = VP × ${fF(res.apH)}.</p>`);

  // ---- Ubicación de cada flujo en el tiempo y conversión a VP / CAUE
  const hv=B==='VP'?'hl':'', hc=B==='CAUE'?'hl':'';
  let b2='';
  res.methods.forEach(m=>{
    const rows=m.comps.map(c=>`<tr><td>${esc(c.label)}</td><td class="ctr">${c.when||''}</td><td class="expr">${c.expr}</td><td class="num">${fmt(c.vp)}</td><td class="num">${fmt(c.caue)}</td></tr>`);
    const sr=(l,o,cls)=>`<tr class="${cls}"><td colspan="3">${l}</td><td class="num ${cls==='key'?hv:''}">${fmt(o.vp)}</td><td class="num ${cls==='key'?hc:''}">${fmt(o.caue)}</td></tr>`;
    // Los totales parciales solo se muestran cuando hay varios componentes del mismo rubro (tramos).
    [['ing','Ingresos totales',m.ing],['om','Costos de OyM totales',m.om],['vs','Valor de salvamento total',m.vs]].forEach(([k,l,o])=>{ if(m.comps.filter(c=>c.kind===k).length>1) rows.push(sr(l,o,'sum')); });
    rows.push(sr('Beneficio neto = Ingresos − OyM + Salvamento',m.N,'key'),sr('Inversión (capital)',m.invT,'key'));
    b2+=(multiM?`<h4>${esc(m.name)}</h4>`:'')+tbl([{t:'Flujo'},{t:'¿Cuándo ocurre?',c:1},{t:'Conversión a VP',c:1},{t:'VP',n:1},{t:'CAUE',n:1}],rows);
  });
  b2+=`<p class="hint">CAUE = VP × (A/P, ${pl}, ${res.H}) = VP × ${fF(res.apH)}. Numerador y denominador se arman en la base ${B}.</p>`;
  h+=step(++n,multiM?'Ubicación de los flujos y conversión a VP / CAUE (por método)':'Ubicación de los flujos y conversión a VP / CAUE','Cada flujo se ubica en el tiempo y se convierte a VP y CAUE.',b2);

  // ---- B/C individual
  const lab=B==='VP'?['VP(Ing)','VP(OyM)','VP(VS)','VP(Inv)']:['CAUE(Ing)','CAUE(OyM)','CAUE(VS)','CAUE(Inv)'];
  let b3=`<div class="fx">R.B.C modificado = ${frac(`${lab[0]} − ${lab[1]} + ${lab[2]}`,lab[3])}</div>`;
  res.methods.forEach(m=>{
    b3+=(multiM?`<h4>${esc(m.name)} ${badgeInd(m)}</h4>`:'')+
      `<div class="fx nd"><span><b>Numerador</b> = ${fmt(m.ingB)} − ${fmt(m.omB)} + ${fmt(m.vsB)} = <b>${fmt(m.Nb)}</b></span><span><b>Denominador</b> = Inversión = <b>${fmt(m.Db)}</b></span></div>`+
      `<div class="fx">R.B.C modificado = ${frac(fmt(m.Nb),fmt(m.Db))} = <b>${fmtR(m.ratio)}</b> ${m.viable?'≥':'<'} 1</div>`+(multiM?'':`<p class="concl">${m.viable?'Se acepta: el proyecto es viable.':'Se rechaza: el proyecto no es viable.'}</p>`);
  });
  b3+=`<p class="hint">Numerador y denominador están en la misma base (${B}): el R.B.C modificado es <b>adimensional</b>.</p>`;
  h+=step(++n,'Razón B/C modificada (adimensional)','Numerador: Ingresos − OyM + Salvamento. Denominador: Inversión. Viable si R.B.C modificado ≥ 1.',b3);

  // ---- Incremental
  if(!res.single){
    let b5='';
    if(res.viable.length===0) b5='<p style="margin:0">Ninguna alternativa superó la evaluación individual; no hay comparaciones incrementales.</p>';
    else if(res.viable.length===1) b5=`<p style="margin:0">Solo <b>${esc(res.viable[0].name)}</b> es viable; no se requiere análisis incremental.</p>`;
    else {
      b5=`<p class="params">Viables, de menor a mayor inversión inicial: <b>${res.viable.map(m=>`${esc(m.name)} (${fmt(m.inv0)})`).join(' → ')}</b>.</p>
      <div class="fx">ΔB/ΔC modificado = ${frac('ΔIngresos − ΔOyM + ΔSalvamento','ΔInversión')}</div>`;
      res.steps.forEach((s,k)=>{
        const d=s.d;
        b5+=`<div class="cmp ${s.accepted?'acc':'rej'}"><h4>Comparación ${k+1}: ${esc(s.ret.name)} (retador) vs ${esc(s.def.name)} (defensor) ${s.accepted?'<span class="badge ok">Gana el retador</span>':'<span class="badge no">Se mantiene el defensor</span>'}</h4>`+
        tbl([{t:'Concepto ('+B+')'},{t:'Retador',n:1},{t:'Defensor',n:1},{t:'Δ',n:1}],[
          ['Ingresos',s.ret.ingB,s.def.ingB,d.ing],['Costos de OyM',s.ret.omB,s.def.omB,d.om],['Valor de salvamento',s.ret.vsB,s.def.vsB,d.vs],['Inversión (capital)',s.ret.Db,s.def.Db,d.D]
        ].map(r=>`<tr><td>${r[0]}</td><td class="num">${fmt(r[1])}</td><td class="num">${fmt(r[2])}</td><td class="num">${fmt(r[3])}</td></tr>`));
        const sg=x=>x<0?`(${fmt(x)})`:fmt(x);
        if(s.mode==='std') b5+=`<div class="fx">ΔB/ΔC = ${frac(`${sg(d.ing)} − ${sg(d.om)} + ${sg(d.vs)}`,fmt(d.D))} = ${frac(fmt(d.N),fmt(d.D))} = <b>${fmtR(s.ratio)}</b> ${s.accepted?'≥':'<'} 1</div>`;
        else if(s.mode==='rev') b5+=`<div class="fx">El retador requiere menos capital que el defensor (ΔInversión &lt; 0). Se evalúa si el capital extra del defensor se justifica: ${frac(fmt(-d.N),fmt(-d.D))} = <b>${fmtR(s.ratio)}</b> ${s.ratio>=1?'≥':'<'} 1</div>`;
        else b5+=`<div class="fx">Ambas alternativas requieren el mismo capital (ΔInversión = 0): se prefiere la de mayor beneficio neto (Δ = ${fmt(d.N)}).</div>`;
        b5+=`<p class="concl">${s.accepted?`Se acepta el incremento: ${esc(s.ret.name)} pasa a ser el nuevo defensor.`:`Se rechaza el incremento: ${esc(s.ret.name)} queda eliminada y ${esc(s.def.name)} se mantiene como defensor.`}</p></div>`;
      });
      b5+=`<p class="concl final">Alternativa final: <b>${esc(res.winner.name)}</b>.</p>`;
    }
    h+=step(++n,'Análisis incremental (ΔB/ΔC modificado)','Cada alternativa viable se compara con el defensor vigente. ΔB/ΔC ≥ 1: se justifica la inversión adicional.',b5);
  }
  return h;
}

function justification(res){
  const w=res.winner;
  if(res.single){
    const m=res.methods[0];
    return m.viable
      ?`El R.B.C modificado es ${fmtR(m.ratio)} ≥ 1: el beneficio neto (${fmt(m.Nb)} en ${res.base}) supera a la inversión (${fmt(m.Db)}), por lo que el proyecto es económicamente conveniente a la TMAR de ${pctStr(res.i)}%.`
      :`El R.B.C modificado es ${fmtR(m.ratio)} < 1: el beneficio neto (${fmt(m.Nb)} en ${res.base}) no alcanza a cubrir la inversión (${fmt(m.Db)}), por lo que el proyecto no es conveniente a la TMAR de ${pctStr(res.i)}%.`;
  }
  if(!w) return 'Todas las alternativas tienen R.B.C modificado < 1, por lo que ninguna cubre su inversión a la TMAR. Se recomienda no invertir (alternativa cero).';
  if(res.viable.length===1) return `${w.name} es la única alternativa con R.B.C modificado ≥ 1 (${fmtR(w.ratio)}); las demás se descartaron en la evaluación individual.`;
  const parts=res.steps.map(s=>`${s.ret.name} frente a ${s.def.name} dio ${s.mode==='eq'?'igual capital':'ΔB/ΔC = '+fmtR(s.ratio)}${s.mode==='std'?(s.accepted?' (≥ 1, gana el retador)':' (< 1, se mantiene el defensor)'):''}`);
  const last=res.steps[res.steps.length-1];
  const tail=w===res.viable[res.viable.length-1]?'justificó cada incremento de inversión':'es la alternativa de mayor inversión cuyo incremento está justificado';
  return `${w.name} (R.B.C modificado individual ${fmtR(w.ratio)}) ${tail}. En el análisis incremental: ${parts.join('; ')}. Ninguna alternativa con mayor inversión justifica su costo adicional.`;
}

function resHTML(res){
  const w=res.winner, good=res.single?res.methods[0].viable:!!w;
  const title=res.single?(good?'El proyecto es económicamente conveniente':'El proyecto no es económicamente conveniente'):(w?`Alternativa seleccionada: ${esc(w.name)}`:'Ninguna alternativa es viable');
  const ic=good?'<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12 5 5 9-10"/></svg>':'<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M6 6l12 12M18 6 6 18"/></svg>';
  let h=`<div class="banner ${good?'good':'bad'}"><div class="ic">${ic}</div><div><h3>${title}</h3><p>${esc(justification(res))}</p></div></div>`;
  const nv=res.methods.filter(m=>m.viable).length;
  h+=`<div class="stats"><div class="stat"><b>${res.methods.length}</b><span>Alternativas evaluadas</span></div><div class="stat"><b>${nv}</b><span>Viables (≥ 1)</span></div><div class="stat"><b>${res.methods.length-nv}</b><span>Descartadas (&lt; 1)</span></div>${res.single?'':`<div class="stat"><b>${res.steps.length}</b><span>Comparaciones incrementales</span></div>`}<div class="stat"><b>${res.base}</b><span>Base · TMAR ${pctStr(res.i)}% · ${res.H} ${unitOf(res.meta.unit).p}</span></div></div>`;
  h+='<div class="mcards">'+res.methods.map(m=>`<div class="mcard ${m.status}"><div class="mh"><span class="mn">${esc(m.name)}</span>${badge(m)}</div><div class="mr">${fmtR(m.ratio)}</div><div class="ml">R.B.C modificado · adimensional</div><dl><dt>Beneficio neto (${res.base})</dt><dd>${fmt(m.Nb)}</dd><dt>Inversión (${res.base})</dt><dd>${fmt(m.Db)}</dd><dt>Inversión inicial</dt><dd>${fmt(m.inv0)}</dd></dl></div>`).join('')+'</div>';
  return h;
}
