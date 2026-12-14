/* Gráficos con Chart.js. */
'use strict';

const charts={};
const COL={win:'#15803d',via:'#2563eb',drop:'#9ca3af',rej:'#9f1239',ing:'#2563eb',om:'#d97706',vs:'#0d9488',inv:'#dc2626'};
function destroyCharts(){ Object.keys(charts).forEach(k=>{ try{charts[k].destroy();}catch(e){} delete charts[k]; }); }
const valueLabels={id:'valueLabels',afterDatasetsDraw(chart,a,o){
  if(!o||!o.enabled) return; const c=chart.ctx; c.save(); c.font='700 12px Inter,system-ui,sans-serif'; c.fillStyle='#111827'; c.textAlign='center';
  chart.data.datasets.forEach((ds,di)=>{ const meta=chart.getDatasetMeta(di); if(meta.hidden) return;
    meta.data.forEach((bar,k)=>{ const v=ds.data[k]; if(v==null) return; c.fillText(o.fmt(v),bar.x,v>=0?bar.y-6:bar.y+14); }); });
  c.restore(); }};
const thresholdLine={id:'thresholdLine',afterDatasetsDraw(chart,a,o){
  if(!o||o.value==null) return; const y=chart.scales.y.getPixelForValue(o.value); const {left,right}=chart.chartArea; const c=chart.ctx;
  c.save(); c.setLineDash([6,4]); c.strokeStyle='#dc2626'; c.lineWidth=2; c.beginPath(); c.moveTo(left,y); c.lineTo(right,y); c.stroke(); c.setLineDash([]);
  c.restore(); }};
function mk(id,cfg){
  const cv=document.getElementById(id); if(!cv) return;
  if(charts[id]) charts[id].destroy();
  charts[id]=new Chart(cv.getContext('2d'),cfg);
}
function baseOpts(extra){
  return Object.assign({responsive:true,maintainAspectRatio:false,animation:{duration:500},
    plugins:{legend:{display:false},tooltip:{}},
    scales:{x:{grid:{display:false},ticks:{color:'#374151'}},y:{beginAtZero:true,grid:{color:'#eceef1'},ticks:{color:'#6b7280'},border:{display:false}}}},extra||{});
}
/* Gráficos de la sección "Gráficos":
   1) Diagrama de flujo de efectivo de cada método (siempre; es el gráfico que se usa en clase).
   2) Solo gráficos ADIMENSIONALES, que comparan contra el umbral 1:
      - R.B.C modificado por método: cuando hay 2 o más métodos.
      - ΔB/ΔC por comparación: cuando hay al menos 2 comparaciones incrementales.
   No se grafican montos (ingresos, costos, inversión): la razón B/C no depende de la magnitud y no se fuerzan gráficos que no aportan. */
function chartPlan(res){
  const multi=!res.single&&res.methods.length>=2;
  const inc=multi&&res.steps.length>=2;
  return {flow:true,ch1:multi,ch2:multi,ch3:inc,ch4:inc};
}
function renderCharts(res){
  const box=$('#chartBox'); destroyCharts();
  const plan=chartPlan(res);
  let html=`<div class="chart-grid flows">${flowCards(res)}</div>`;
  const B=res.base, wantCharts=plan.ch1||plan.ch2||plan.ch3;
  if(wantCharts&&typeof Chart==='undefined'){
    html+=`<div class="card empty">${ICON_EMPTY}<b>No se pudo cargar Chart.js</b><span>Los diagramas de flujo sí se muestran. Verifica tu conexión a internet para ver los gráficos de comparación.</span></div>`;
    box.innerHTML=html; return;
  }
  if(wantCharts){
    html+='<div class="chart-grid">';
    if(plan.ch1) html+=`<div class="card chart-card"><h3>R.B.C modificado por método</h3><p class="sub">La línea punteada marca el umbral de viabilidad (1,0). La razón es adimensional.</p><div class="cwrap"><canvas id="ch1" role="img" aria-label="R.B.C modificado por método"></canvas></div><div class="legend">${res.single?'':`<span><i style="background:${COL.win}"></i>Seleccionada</span>`}<span><i style="background:${COL.via}"></i>Viable</span><span><i style="background:${COL.drop}"></i>Descartada</span><span><i class="dash"></i>Umbral = 1,0</span></div></div>`;
    if(plan.ch2) html+=`<div class="card chart-card"><h3>Numerador neto vs. Inversión por método (${B})</h3><p class="sub">Numerador neto = Ingresos − OyM + Salvamento. Su cociente con la inversión es el R.B.C modificado.</p><div class="cwrap"><canvas id="ch2" role="img" aria-label="Numerador neto frente a inversión por método"></canvas></div></div>`;
    if(plan.ch3) html+=`<div class="card chart-card"><h3>ΔB/ΔC modificado por comparación</h3><p class="sub">Retador vs defensor; ≥ 1 acepta el incremento.</p><div class="cwrap"><canvas id="ch3" role="img" aria-label="ΔB/ΔC por comparación"></canvas></div><div class="legend"><span><i style="background:${COL.win}"></i>Acepta retador</span><span><i style="background:${COL.rej}"></i>Rechaza retador</span><span><i class="dash"></i>Umbral = 1,0</span></div></div>`;
    if(plan.ch4)  html+=`<div class="card chart-card"><h3>Δ Numerador neto vs. Δ Inversión (${B})</h3><p class="sub">Cuánto numerador adicional compra cada inversión adicional.</p><div class="cwrap"><canvas id="ch4" role="img" aria-label="Incremento de beneficio e inversión"></canvas></div></div>`;
    html+='</div>';
  }
  box.innerHTML=html;
  if(!wantCharts) return;
  Chart.defaults.font.family="Inter,system-ui,sans-serif"; Chart.defaults.color='#374151';

  if(plan.ch1){
    const lbls=res.methods.map(m=>[m.name,m.status==='winner'?'(seleccionada)':m.status==='viable'?'(viable)':'(descartada)']);
    const maxR=Math.max(1,...res.methods.map(m=>m.ratio||0));
    mk('ch1',{type:'bar',plugins:[valueLabels,thresholdLine],data:{labels:lbls,datasets:[{label:'R.B.C modificado',data:res.methods.map(m=>m.ratio),
        backgroundColor:res.methods.map(m=>m.status==='winner'?COL.win:m.status==='viable'?COL.via:COL.drop),borderRadius:{topLeft:4,topRight:4},maxBarThickness:56}]},
      options:baseOpts({plugins:{legend:{display:false},valueLabels:{enabled:true,fmt:fmtR},thresholdLine:{value:1,label:'Umbral = 1,0'},tooltip:{callbacks:{label:c=>' R.B.C modificado = '+fmtR(c.parsed.y)}}},
        scales:{x:{grid:{display:false}},y:{beginAtZero:true,suggestedMax:maxR*1.2,grid:{color:'#eceef1'},border:{display:false}}}})});
  }
  if(plan.ch2){
    const names=res.methods.map(m=>m.name);
    mk('ch2',{type:'bar',data:{labels:names,datasets:[
      {label:'Numerador neto',data:res.methods.map(m=>m.Nb),backgroundColor:COL.ing,borderRadius:{topLeft:3,topRight:3},maxBarThickness:36},
      {label:'Inversión',data:res.methods.map(m=>m.Db),backgroundColor:COL.inv,borderRadius:{topLeft:3,topRight:3},maxBarThickness:36}]},
    options:baseOpts({plugins:{legend:{display:true,position:'bottom',labels:{boxWidth:12,boxHeight:12,usePointStyle:false}},tooltip:{callbacks:{label:c=>` ${c.dataset.label}: ${fmt(c.parsed.y)}`}}},
      scales:{x:{grid:{display:false}},y:{beginAtZero:true,grid:{color:'#eceef1'},border:{display:false},ticks:{callback:v=>fmt(v,0)}}}})});
  }
  if(plan.ch3){
    const sl=res.steps.map(s=>[`${s.ret.name} vs ${s.def.name}`,s.accepted?'(acepta)':'(rechaza)']);
    const vals=res.steps.map(s=>s.ratio==null?0:s.ratio);
    const maxI=Math.max(1,...vals);
    mk('ch3',{type:'bar',plugins:[valueLabels,thresholdLine],data:{labels:sl,datasets:[{label:'ΔB/ΔC',data:vals,backgroundColor:res.steps.map(s=>s.accepted?COL.win:COL.rej),borderRadius:{topLeft:4,topRight:4},maxBarThickness:56}]},
      options:baseOpts({plugins:{legend:{display:false},valueLabels:{enabled:true,fmt:fmtR},thresholdLine:{value:1,label:'Umbral = 1,0'},tooltip:{callbacks:{label:c=>' ΔB/ΔC = '+fmtR(c.parsed.y)}}},
        scales:{x:{grid:{display:false}},y:{beginAtZero:true,suggestedMax:maxI*1.2,grid:{color:'#eceef1'},border:{display:false}}}})});
  }
  if(plan.ch4){
    mk('ch4',{type:'bar',data:{labels:res.steps.map(s=>`${s.ret.name} vs ${s.def.name}`),datasets:[
        {label:'Δ Numerador neto',data:res.steps.map(s=>s.d.N),backgroundColor:COL.ing,borderRadius:{topLeft:3,topRight:3},maxBarThickness:36},
        {label:'Δ Inversión',data:res.steps.map(s=>s.d.D),backgroundColor:COL.inv,borderRadius:{topLeft:3,topRight:3},maxBarThickness:36}]},
      options:baseOpts({plugins:{legend:{display:true,position:'bottom',labels:{boxWidth:12,boxHeight:12}},tooltip:{callbacks:{label:c=>` ${c.dataset.label}: ${fmt(c.parsed.y)}`}}},
        scales:{x:{grid:{display:false}},y:{grid:{color:'#eceef1'},border:{display:false},ticks:{callback:v=>fmt(v,0)}}}})});
  }
}
