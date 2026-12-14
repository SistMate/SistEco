/* Exportación: descarga directa de la resolución en PDF (html2pdf.js). */
'use strict';

/* Contenido del PDF: se monta en un contenedor fuera de pantalla que hereda los estilos de la app.
   Orden: 1. Datos → 2. Procedimiento → 3. Resultados → 4. Gráficos (diagramas de flujo y, si aplican, gráficos de comparación). */
async function buildPdfNode(){
  const r=S.lastResult;
  const flows=await Promise.all($$('#chartBox svg.flowsvg').map(async(svg,k)=>{
    const png=await svgToPng(svg,2); const nm=r.methods.length>1?` · ${esc(r.methods[k].name)}`:'';
    return `<div class="pdfimg flow"><p class="cap">Diagrama de flujo de efectivo${nm}</p><img alt="Diagrama de flujo de efectivo" style="aspect-ratio:${png.w} / ${png.h}" src="${png.url}"></div>`;
  }));
  const cmp=['ch1','ch2','ch3','ch4'].filter(id=>charts[id])
    .map((id,k)=>`${k===2?'<div class="html2pdf__page-break"></div>':''}<div class="pdfimg"><img alt="Gráfico" style="aspect-ratio:${charts[id].canvas.width} / ${charts[id].canvas.height}" src="${charts[id].toBase64Image('image/png',1)}"></div>`).join('');
  const d=new Date().toLocaleString('es-BO');
  const node=document.createElement('div');
  node.className='rpt pdfroot';
  node.innerHTML=`<h1>Resolución · Relación Beneficio/Costo Modificada</h1>
    <div class="meta">Generado el ${esc(d)} · Unidad: ${unitOf(r.meta.unit).P} · TMAR ${rateText(r)} · Base ${r.base} · Horizonte ${r.H} ${unitOf(r.meta.unit).p}</div>
    <h2 class="rs">1. Datos</h2>${S.lastHtml.data}
    <h2 class="rs">2. Procedimiento</h2>${S.lastHtml.proc}
    <h2 class="rs">3. Resultados</h2>${S.lastHtml.res}
    <div class="html2pdf__page-break"></div><h2 class="rs">4. Gráficos</h2>${flows.join('')}${cmp}`;
  return node;
}

let pdfBusy=false;
async function downloadPDF(){
  if(pdfBusy) return;
  if(!S.lastResult){
    const r=calculate({noScroll:true});
    if(!r){ toast('Completa los datos y calcula antes de descargar el PDF'); scrollToSec('datos'); return; }
  }
  if(typeof html2pdf==='undefined'){ toast('No se pudo cargar el generador de PDF. Revisa tu conexión a internet.'); return; }
  pdfBusy=true; $$('[data-pdf]').forEach(b=>b.disabled=true);
  toast('Generando PDF…');
  const node=await buildPdfNode();
  try{
    await html2pdf().set({
      margin:[10,8,12,8],
      filename:'BC_Modificado_ejercicio.pdf',
      image:{type:'jpeg',quality:0.96},
      html2canvas:{scale:2,useCORS:true,backgroundColor:'#ffffff',scrollX:0,scrollY:0},
      jsPDF:{unit:'mm',format:'a4',orientation:'portrait'},
      pagebreak:{mode:['css','legacy'],avoid:['.step-h','.cmp','.mcard','.stat','.banner','.pdfimg','tr','h2.rs','h4']}
    }).from(node).save();
    toast('PDF descargado');
  }catch(e){
    console.error(e); toast('No se pudo generar el PDF');
  }finally{
    pdfBusy=false; $$('[data-pdf]').forEach(b=>b.disabled=false);
  }
}
$('#sideExport').addEventListener('click',downloadPDF);
document.addEventListener('click',e=>{ if(e.target.closest('[data-pdf]')) downloadPDF(); });
