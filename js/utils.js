/* Utilidades generales: selectores, formato de números, lectura de números, estado compartido (S) y toasts. */
'use strict';

const S={lastResult:null,lastHtml:null,methodCounter:0};
const $=(s,r=document)=>r.querySelector(s);
const $$=(s,r=document)=>Array.from(r.querySelectorAll(s));
let uid=0; const nid=()=>++uid;
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const NFc={};
function fmt(x,d=2){
  if(x==null||!isFinite(x)) return '—';
  if(Math.abs(x)<0.5*Math.pow(10,-d)) x=0;
  if(!NFc[d]) NFc[d]=new Intl.NumberFormat('de-DE',{minimumFractionDigits:d,maximumFractionDigits:d});
  return NFc[d].format(x);
}
const fF=x=>fmt(x,5);
function fmtR(r){ if(r==null||!isFinite(r)) return '—'; let s=fmt(r,2); if(s==='1,00'&&Math.abs(r-1)>1e-9) s=fmt(r,4); return s; }
function pctStr(i){ return String(parseFloat((i*100).toFixed(6))).replace('.',','); }
function parseNum(str,money){
  if(str==null) return NaN;
  let s=String(str).trim().replace(/\s/g,'').replace(/%|\$|Bs\.?/gi,'');
  if(s==='') return NaN;
  const c=(s.match(/,/g)||[]).length, d=(s.match(/\./g)||[]).length;
  if(c&&d){ if(s.lastIndexOf(',')>s.lastIndexOf('.')) s=s.replace(/\./g,'').replace(',','.'); else s=s.replace(/,/g,''); }
  else if(c>1){ if(/^-?\d{1,3}(,\d{3})+$/.test(s)) s=s.replace(/,/g,''); else return NaN; }
  else if(c===1){ s=s.replace(',','.'); }
  else if(d&&money&&/^-?\d{1,3}(\.\d{3})+$/.test(s)){ s=s.replace(/\./g,''); }
  if(!/^-?\d*\.?\d+$/.test(s)) return NaN;
  return parseFloat(s);
}
const gcd=(a,b)=>b?gcd(b,a%b):a; const lcm=(a,b)=>a/gcd(a,b)*b;
function toast(msg){ const t=$('#toast'); t.textContent=msg; t.classList.add('on'); clearTimeout(toast._t); toast._t=setTimeout(()=>t.classList.remove('on'),2600); }
function frac(n,d){ return `<span class="frac"><span class="n">${n}</span><span class="d">${d}</span></span>`; }

/* ---- Unidad de tiempo y tipo de tasa ---- */
/* m = periodos por año (null: unidad genérica, la tasa se ingresa ya por periodo). */
const UNITS={
  'Años':{s:'año',p:'años',P:'Años',m:1,ing:'Ingresos anuales',om:'Costo anual de OyM',omT:'Costo anual OyM'},
  'Meses':{s:'mes',p:'meses',P:'Meses',m:12},
  'Trimestres':{s:'trimestre',p:'trimestres',P:'Trimestres',m:4},
  'Semestres':{s:'semestre',p:'semestres',P:'Semestres',m:2},
  'Periodos':{s:'periodo',p:'periodos',P:'Periodos',m:null}
};
const CAPS=[[12,'mensual'],[6,'bimestral'],[4,'trimestral'],[3,'cuatrimestral'],[2,'semestral'],[1,'anual']];
const unitOf=u=>UNITS[u]||UNITS['Años'];
const unitIng=u=>{ const x=unitOf(u); return x.ing||'Ingreso por '+x.s; };
const unitOm=u=>{ const x=unitOf(u); return x.om||'Costo de OyM por '+x.s; };
const unitOmT=u=>{ const x=unitOf(u); return x.omT||'Costo OyM por '+x.s; };
const capName=c=>(CAPS.find(x=>x[0]===+c)||[0,'cada '+c+' veces/año'])[1];
/* Tasa efectiva por periodo a partir de lo ingresado. r en %, devuelve {i (decimal), label, formula, short} */
function ratePeriodic(r,rtype,unit,cap){
  const u=unitOf(unit), m=u.m, rr=r/100, c=+cap||12;
  const pct=x=>pctStr(x);
  if(rtype==='per'||m==null){
    return {i:rr,rtype:'per',same:true,label:`${pct(rr)}% efectiva por ${u.s}`,short:`% Efectiva del periodo`,formula:`i = ${pct(rr)}% (se usa tal cual)`};
  }
  if(rtype==='nominal'){
    const i=Math.pow(1+rr/c,c/m)-1;
    return {i,rtype,same:false,label:`${pct(i)}% efectiva por ${u.s}`,short:`% Nominal anual cap. ${capName(c)}`,
      formula:`i = (1 + ${pct(rr)}% / ${c})^(${c}/${m}) − 1 = ${pct(i)}% por ${u.s}`};
  }
  const i=Math.pow(1+rr,1/m)-1;
  return {i,rtype:'anual',same:m===1,label:`${pct(i)}% efectiva por ${u.s}`,short:`% Efectiva anual`,
    formula:m===1?`i = ${pct(rr)}% efectiva anual (sin conversión)`:`i = (1 + ${pct(rr)}%)^(1/${m}) − 1 = ${pct(i)}% por ${u.s}`};
}
