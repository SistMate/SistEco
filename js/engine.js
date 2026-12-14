/* Motor de cálculo: factores financieros, tramos/gradientes, ciclos y análisis incremental. No toca el DOM. */
'use strict';

const F={
  pf:(i,n)=>Math.pow(1+i,-n),
  pa:(i,n)=>i===0?n:(1-Math.pow(1+i,-n))/i,
  ap:(i,n)=>i===0?1/n:i/(1-Math.pow(1+i,-n)),
  af:(i,n)=>i===0?1/n:i/(Math.pow(1+i,n)-1),
  pg:(i,n)=>i===0?n*(n-1)/2:(Math.pow(1+i,n)-i*n-1)/(i*i*Math.pow(1+i,n)),
  gg:(i,g,m)=>Math.abs(i-g)<1e-12?m/(1+i):(1-Math.pow((1+g)/(1+i),m))/(i-g)
};
const TIPO_LBL={uni:'Uniforme',ga:'Gradiente aritmético (G)',gg:'Gradiente geométrico (g%)'};
const RUBRO_LBL={ing:'Ingresos (+)',om:'Costo de OyM (−)'};

/* VP (en t=0) de un tramo dentro de un ciclo, periodos relativos a..b */
function tramoPV(t,i,a,b){
  const m=b-a+1, sh=F.pf(i,a-1);
  if(t.tipo==='uni') return t.base*F.pa(i,m)*sh;
  if(t.tipo==='ga') return (t.base*F.pa(i,m)+t.G*F.pg(i,m))*sh;
  return t.base*F.gg(i,t.g,m)*sh;
}
function tramoExpr(t,i,a,b){
  const m=b-a+1, pl=pctStr(i)+'%', sh=F.pf(i,a-1);
  const shift=a>1?` × (P/F, ${pl}, ${a-1}) = … × ${fF(sh)}`:'';
  if(t.tipo==='uni') return `${fmt(t.base)} × (P/A, ${pl}, ${m}) = ${fmt(t.base)} × ${fF(F.pa(i,m))}${shift}`;
  if(t.tipo==='ga') return `[${fmt(t.base)} × (P/A, ${pl}, ${m}) + ${fmt(t.G)} × (P/G, ${pl}, ${m})] = [${fmt(t.base)} × ${fF(F.pa(i,m))} + ${fmt(t.G)} × ${fF(F.pg(i,m))}]${shift}`;
  return `${fmt(t.base)} × [1 − ((1+${pctStr(t.g)}%)/(1+${pl}))^${m}] / (${pl} − ${pctStr(t.g)}%) = ${fmt(t.base)} × ${fF(F.gg(i,t.g,m))}${shift}`;
}
function cyclesOf(L,H){ const a=[]; for(let o=0;o<H;o+=L) a.push({o,len:Math.min(L,H-o),full:o+L<=H}); return a; }

function solve(inp){
  const iC=inp.i, HC=inp.H, notes=[], baseKey=inp.base==='VP'?'vp':'caue';
  const apH=F.ap(iC,HC);
  const methods=inp.methods.map(m=>{
    // cada método se calcula en SU unidad de tiempo, con la tasa equivalente y el horizonte expresados en esa unidad
    const i=m.i!=null?m.i:iC, H=m.H!=null?m.H:HC, U=unitOf(m.unit||(inp.meta&&inp.meta.unit)), pl=pctStr(i)+'%';
    const L=m.life, cyc=cyclesOf(L,H), nc=cyc.length, multi=nc>1, comps=[];
    const push=(kind,label,vp,expr,extra)=>comps.push(Object.assign({kind,label,vp,caue:vp*apH,expr},extra||{}));
    const wrap=f=>multi?`Ciclo 1: ${f}. Se repite en ${nc} ciclos de ${L} ${U.p} (cada ciclo se descuenta a su inicio).`:f;
    // Inversión
    let vpInv=0; cyc.forEach(c=>vpInv+=m.inv*F.pf(i,c.o));
    push('inv',multi?'Inversión (inicial + reposiciones)':'Inversión inicial',vpInv,
      multi?`${fmt(m.inv)} en t = 0 y al inicio de cada ciclo = ${fmt(m.inv)} × ${fF(vpInv/m.inv)}`:'Se desembolsa en t = 0 (no se descuenta)',
      {when:multi?`t = ${cyc.map(c=>c.o).join(', ')} (inicio de cada ciclo)`:'t = 0 (inicio)'});
    // Uniformes base
    const uni=(kind,label,A)=>{ if(!A) return; let vp=0; cyc.forEach(c=>vp+=A*F.pa(i,c.len)*F.pf(i,c.o));
      push(kind,label,vp,wrap(`${fmt(A)} × (P/A, ${pl}, ${cyc[0].len}) = ${fmt(A)} × ${fF(F.pa(i,cyc[0].len))}`),
        {when:multi?`Fin de los ${U.p} 1 a ${L} de cada ciclo`:`Fin de cada ${U.s}, del 1 al ${cyc[0].len}`}); };
    uni('ing',unitIng(U.P),m.ing);
    uni('om',unitOm(U.P),m.om);
    // Tramos
    (m.tramos||[]).forEach((t,k)=>{
      let vp=0, first=null;
      cyc.forEach(c=>{ const a=t.desde,b=Math.min(t.hasta,c.len); if(a>b) return; vp+=tramoPV(t,i,a,b)*F.pf(i,c.o); if(!first) first=tramoExpr(t,i,a,b); });
      if(!first){ notes.push(`«${m.name}» · tramo #${k+1}: inicia en el ${U.s} ${t.desde}, después de su vida útil (${L}): se ignora.`); return; }
      if(t.hasta>Math.min(L,H)) notes.push(`«${m.name}» · tramo #${k+1}: se recorta al ${U.s} ${Math.min(L,H)} (fin de su ciclo).`);
      push(t.rubro,`Tramo #${k+1} · ${RUBRO_LBL[t.rubro].replace(/ \(.\)/,'')} · ${TIPO_LBL[t.tipo]} (${t.desde}–${Math.min(t.hasta,L)})`,vp,wrap(first),{when:`${U.P} ${t.desde} a ${Math.min(t.hasta,L)}${multi?' de cada ciclo':''}`});
    });
    // Periodos sin flujo dentro de un rubro definido por tramos
    ['ing','om'].forEach(r=>{
      const trs=(m.tramos||[]).filter(t=>t.rubro===r); if(!trs.length) return;
      const top=Math.min(L,H), miss=[]; for(let p=1;p<=top;p++) if(!trs.some(t=>p>=t.desde&&p<=t.hasta)) miss.push(p);
      if(miss.length){ const rg=[]; let a=miss[0],b=a; for(let q=1;q<=miss.length;q++){ if(miss[q]===b+1){b=miss[q];} else { rg.push(a===b?`${a}`:`${a}–${b}`); a=miss[q]; b=a; } }
        notes.push(`«${m.name}»: sin ${r==='ing'?'ingresos':'costo de OyM'} en los ${U.p} ${rg.join(', ')} (no pertenecen a ningún tramo).`); }
    });
    // Salvamento
    if(m.vs){
      let vp=0; cyc.forEach(c=>{ if(c.full) vp+=m.vs*F.pf(i,c.o+L); });
      let ex;
      if(vp===0){ ex='Sin salvamento: el horizonte corta la vida útil.'; notes.push(`«${m.name}»: el horizonte (${H}) es menor que su vida útil (${L}): sin salvamento.`); }
      else if(multi) ex=`Se recibe al final de cada ciclo completo: ${fmt(m.vs)} × ${fF(vp/m.vs)}`;
      else ex=`${fmt(m.vs)} × (P/F, ${pl}, ${L}) = ${fmt(m.vs)} × ${fF(F.pf(i,L))}`;
      push('vs','Valor de salvamento',vp,ex,{when:vp===0?'No se recibe':(multi?`t = ${cyc.filter(c=>c.full).map(c=>c.o+L).join(', ')} (fin de cada ciclo)`:`t = ${L} (fin de la vida útil)`)});
    }
    if(multi&&!cyc[nc-1].full) notes.push(`«${m.name}»: último ciclo truncado en el ${U.s} ${H}: sin salvamento.`);
    const sum=k=>comps.filter(c=>c.kind===k).reduce((s,c)=>({vp:s.vp+c.vp,caue:s.caue+c.caue}),{vp:0,caue:0});
    const ing=sum('ing'), om=sum('om'), vs=sum('vs'), invT=sum('inv');
    const N={vp:ing.vp-om.vp+vs.vp,caue:ing.caue-om.caue+vs.caue};
    const Nb=N[baseKey], Db=invT[baseKey], ratio=Db>0?Nb/Db:NaN;
    return {id:m.id,name:m.name,inv0:m.inv,life:L,i,H,unit:U.P,cyc,tr:m.tramos||[],comps,ing,om,vs,invT,N,Nb,Db,
      ingB:ing[baseKey],omB:om[baseKey],vsB:vs[baseKey],ratio,viable:ratio>=1-1e-9};
  });
  const single=methods.length===1;
  const viable=methods.filter(m=>m.viable).sort((a,b)=>a.inv0-b.inv0||a.Db-b.Db);
  const steps=[]; let def=viable[0]||null;
  for(let k=1;k<viable.length;k++){
    const ret=viable[k];
    const d={ing:ret.ingB-def.ingB,om:ret.omB-def.omB,vs:ret.vsB-def.vsB,D:ret.Db-def.Db};
    d.N=d.ing-d.om+d.vs;
    let ratio,accepted,mode='std';
    if(d.D>1e-9){ ratio=d.N/d.D; accepted=ratio>=1-1e-9; }
    else if(d.D<-1e-9){ mode='rev'; ratio=(-d.N)/(-d.D); accepted=ratio<1-1e-9; }
    else { mode='eq'; ratio=null; accepted=d.N>=0; }
    steps.push({def,ret,d,ratio,accepted,mode});
    if(accepted) def=ret;
  }
  statusOf(methods,viable,def,single);
  return {meta:inp.meta||{unit:'Años',rtype:'per',same:true,rIn:iC*100,label:'',formula:''},i:iC,H:HC,base:inp.base,baseKey,apH,methods,inputs:inp.methods.map(m=>({id:m.id,name:m.name,inv:m.inv,ing:m.ing,om:m.om,vs:m.vs,life:m.life,unit:m.unit,ingT:!!m.ingT,omT:!!m.omT,tramos:m.tramos||[]})),viable,steps,winner:def,single,notes:[...new Set(notes)],tramos:inp.methods.flatMap(m=>(m.tramos||[]).map(t=>Object.assign({},t,{mid:m.id,mname:m.name}))),useLives:inp.useLives,horizon:inp.horizon,n:inp.n};
}
function statusOf(methods,viable,winner,single){
  methods.forEach(m=>{ m.status=!m.viable?'dropped':(winner&&m===winner?'winner':'viable'); });
}
