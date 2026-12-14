/* Diagrama de flujo de efectivo de UN método (estilo pizarrón de ingeniería económica).
   - Eje de tiempo 0 … n (o … M.C.M.), con separadores por ciclo cuando las vidas son distintas.
   - ENTRADAS con flecha hacia ARRIBA (sobre el eje): ingresos (azul) y valor de salvamento (verde).
   - SALIDAS con flecha hacia ABAJO (bajo el eje): inversión (rojo) y costo de OyM (naranja).
   - Un solo flujo por rubro: en cada periodo se dibuja UNA flecha cuya altura sigue el flujo total que usa el cálculo
     (monto uniforme + los tramos/gradientes de ESTE método). Así un gradiente se ve como flechas que crecen o decrecen y
     nunca se superponen líneas de ingresos distintos. Solo se dibujan los tramos del método que se está mostrando. */
'use strict';

const FC={ing:'#2563eb',om:'#d97706',inv:'#dc2626',vs:'#16a34a',txt:'#111827',mut:'#6b7280',axis:'#111827',cyc:'#9ca3af'};
const FONT="Arial, Helvetica, sans-serif";
const fm0=x=>fmt(x,Math.abs(x-Math.round(x))<1e-9?0:2);

/* Flujo total por periodo relativo 1..len para ingresos y OyM, y qué tramos están activos en cada periodo. */
function flowVectors(m,inp,len){
  const v={ing:[],om:[],ai:[],ao:[]};
  for(let p=1;p<=len;p++){
    let a=inp.ing, b=inp.om; const ai=[], ao=[];
    m.tr.forEach((t,ti)=>{
      if(p<t.desde||p>t.hasta) return;
      const q=p-t.desde, val=t.tipo==='uni'?t.base:t.tipo==='ga'?t.base+t.G*q:t.base*Math.pow(1+t.g,q);
      if(t.rubro==='ing'){ a+=val; ai.push(ti); } else { b+=val; ao.push(ti); }
    });
    v.ing.push(a); v.om.push(b); v.ai.push(ai); v.ao.push(ao);
  }
  return v;
}
let FLOW_UNIT='Años';
/* Etiqueta de un tramo de periodos: monto uniforme del método + componentes activos. */
function segLabel(m,rubro,U,idxs,showPer){
  const parts=[]; if(U>0) parts.push(fm0(U));
  idxs.forEach(ti=>{ const t=m.tr[ti];
    if(t.tipo==='uni') parts.push(fm0(t.base));
    else if(t.tipo==='ga') parts.push(t.base>0?`${fm0(t.base)} + G ${fm0(t.G)}`:`G = ${fm0(t.G)}`);
    else parts.push(`${t.base>0?fm0(t.base)+' · ':''}g = ${pctStr(t.g)}%`);
  });
  return `${rubro} ${parts.join(' + ')}${showPer&&!idxs.length?` /${unitOf(FLOW_UNIT).s}`:''}`;
}
function sampleIdx(n,max){ if(n<=max) return [...Array(n).keys()]; const s=new Set(); for(let k=0;k<max;k++) s.add(Math.round(k*(n-1)/(max-1))); return [...s]; }

function flowSVG(res,k){
  const m=res.methods[k], inp=res.inputs[k], H=m.H; FLOW_UNIT=m.unit||(res.meta&&res.meta.unit)||'Años';
  const uid='f'+k+Math.random().toString(36).slice(2,6);
  const W=900, X0=70, X1=W-125, xs=t=>X0+(t/H)*(X1-X0);
  const UP=92, DN=70, INVH=104, VSH=UP+26;
  const hasVS=inp.vs>0&&m.cyc.some(c=>c.full);
  const Y=26+Math.max(UP,hasVS?VSH:0)+34, bot=Math.max(INVH+46,DN+36), Hh=Y+bot;
  const multi=m.cyc.length>1;
  let s='', tk='';
  const txt=(x,y,t,o={})=>`<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" font-family="${FONT}" font-size="${o.size||12.5}" font-weight="${o.w||400}" fill="${o.c||FC.txt}" text-anchor="${o.a||'middle'}" stroke="#fff" stroke-width="3.5" stroke-linejoin="round" paint-order="stroke">${esc(t)}</text>`;
  const line=(x1,y1,x2,y2,c,w,extra='')=>`<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="${c}" stroke-width="${w}" ${extra}/>`;
  const mk=(id,c,big)=>`<marker id="${uid}${id}" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="${big?7:5.5}" markerHeight="${big?7:5.5}" orient="auto"><path d="M0 0 10 5 0 10z" fill="${c}"/></marker>`;
  const defs=mk('inv',FC.inv,1)+mk('vs',FC.vs,1)+mk('ing',FC.ing)+mk('om',FC.om);

  // ---- ciclos
  if(multi) m.cyc.forEach((c,j)=>{
    if(j>0) s+=line(xs(c.o),12,xs(c.o),Hh-10,FC.cyc,1,'stroke-dasharray="4 4"');
    s+=txt(xs(c.o+c.len/2),20,`Ciclo ${j+1}`,{size:11.5,c:FC.mut});
  });

  // ---- eje de tiempo
  s+=line(X0-14,Y,X1+14,Y,FC.axis,2);
  s+=txt(X1+20,Y+4,unitOf(FLOW_UNIT).P,{a:'start',size:11.5,c:FC.mut});
  const every=H<=16?1:Math.ceil(H/12), marks=new Set([0,H]), lbl=new Set([0,H]);
  m.cyc.forEach(c=>{ marks.add(c.o); marks.add(c.o+c.len); lbl.add(c.o); lbl.add(c.o+c.len); });
  for(let t=0;t<=H;t+=every){ marks.add(t); if(H>16) lbl.add(t); }
  if(H<=16) for(let t=1;t<H;t++) lbl.add(t);
  marks.forEach(t=>{ s+=line(xs(t),Y-4,xs(t),Y+4,FC.axis,1.5); });
  const invAt=new Set(m.cyc.map(c=>c.o));
  [...lbl].sort((a,b)=>a-b).forEach(t=>{
    if(t===0) tk+=txt(xs(t)-8,Y-8,'0',{size:11.5,c:FC.mut,a:'end'});
    else tk+=txt(xs(t)+(invAt.has(t)?15:H>16?11:8),Y+15,String(t),{size:11.5,c:FC.mut,a:'start'});
  });

  // ---- escala común de ingresos y OyM (la altura de cada flecha sigue el flujo real del periodo)
  const L0=m.cyc[0].len, vec=flowVectors(m,inp,L0);
  const maxI=Math.max(0,...vec.ing), maxO=Math.max(0,...vec.om);
  const sc=Math.min(maxI>0?UP/maxI:Infinity,maxO>0?DN/maxO:Infinity);
  const hh=v=>v>1e-9?Math.max(10,v*(isFinite(sc)?sc:1)):0;
  const labelAll=m.cyc.length<=4;

  // ---- ingresos (↑) y OyM (↓): una flecha por periodo y la envolvente que une las puntas
  m.cyc.forEach((c,j)=>{
    ['ing','om'].forEach(r=>{
      const up=r==='ing', col=up?FC.ing:FC.om, U=up?inp.ing:inp.om, arr=up?vec.ing:vec.om, act=up?vec.ai:vec.ao;
      const pts=[]; for(let p=1;p<=c.len;p++) if(hh(arr[p-1])>0) pts.push(p);
      if(!pts.length) return;
      const endShift=(up&&c.full&&hasVS&&inp.vs>0)||(!up&&j<m.cyc.length-1);   // coincide con salvamento / reposición
      const X=p=>xs(c.o+p)-((p===c.len&&endShift)?6:0);
      const draw=H>16?pts.filter(p=>(c.o+p)%every===0||p===c.len):sampleIdx(pts.length,14).map(q=>pts[q]);
      const tips=[];
      draw.forEach(p=>{
        const h=hh(arr[p-1]), x=X(p), yt=up?Y-h:Y+h; tips.push([x,yt]);
        s+=line(x,Y,x,up?yt+2:yt-2,col,2.4,`marker-end="url(#${uid}${r})"`);
      });
      if(tips.length>1) s+=`<polyline points="${tips.map(q=>q[0].toFixed(1)+','+q[1].toFixed(1)).join(' ')}" fill="none" stroke="${col}" stroke-width="1.6" stroke-dasharray="${tips.length>1?'5 3':'0'}" opacity=".85"/>`;
      // etiquetas por segmento (mismos tramos activos)
      if(j>0&&!labelAll) return;
      let segs=[], cur=null;
      pts.forEach(p=>{ const key=act[p-1].join(','); if(cur&&cur.key===key&&p===cur.p2+1){ cur.p2=p; } else { cur={key,p1:p,p2:p,idx:act[p-1]}; segs.push(cur); } });
      segs.forEach((sg,q)=>{
        const xa=X(sg.p1), xb=X(sg.p2), maxh=Math.max(...pts.filter(p=>p>=sg.p1&&p<=sg.p2).map(p=>hh(arr[p-1])));
        const label=segLabel(m,up?'Ingresos':'OyM',U,sg.idx,m.cyc.length===1&&segs.length===1);
        const stag=(segs.length>1&&q%2===1)?15:0;
        s+=txt((xa+xb)/2,up?Y-maxh-9-stag:Y+maxh+18+stag,label,{c:col,w:700});
      });
    });
  });

  // ---- inversión (↓ al inicio de cada ciclo) y salvamento (↑ al final de cada ciclo completo)
  m.cyc.forEach((c,j)=>{
    const x=xs(c.o)+(c.o>0?6:0);
    s+=line(x,Y,x,Y+INVH,FC.inv,3.2,`marker-end="url(#${uid}inv)"`);
    s+=txt(x,Y+INVH+19,fm0(inp.inv),{c:FC.inv,w:700});
    s+=txt(x,Y+INVH+35,j>0?'reposición':'inversión',{size:11,c:FC.mut});
    if(inp.vs>0&&c.full){
      const xe=xs(c.o+m.life)+6;
      s+=line(xe,Y,xe,Y-VSH,FC.vs,3.2,`marker-end="url(#${uid}vs)"`);
      s+=txt(xe,Y-VSH-9,`VS ${fm0(inp.vs)}`,{c:FC.vs,w:700});
    }
  });
  s+=tk;
  return `<svg xmlns="http://www.w3.org/2000/svg" class="flowsvg" viewBox="0 0 ${W} ${Hh}" width="${W}" height="${Hh}" role="img" aria-label="Diagrama de flujo de efectivo de ${esc(inp.name)}"><defs>${defs}</defs><rect width="${W}" height="${Hh}" fill="#ffffff"/>${s}</svg>`;
}

function flowLegend(res,k){
  const inp=res.inputs[k], tr=inp.tramos||[];
  const anyIng=inp.ing>0||tr.some(t=>t.rubro==='ing'), anyOm=inp.om>0||tr.some(t=>t.rubro==='om'), anyVs=inp.vs>0;
  const chip=(c,l)=>`<span><i style="background:${c}"></i>${l}</span>`;
  return `<div class="legend">${anyIng?chip(FC.ing,'Ingresos (↑ entrada)'):''}${anyVs?chip(FC.vs,'Valor de salvamento (↑ entrada)'):''}${chip(FC.inv,'Inversión (↓ salida)')}${anyOm?chip(FC.om,'Costo de OyM (↓ salida)'):''}</div>`;
}
function flowCards(res){
  return res.methods.map((m,k)=>{
    FLOW_UNIT=m.unit||(res.meta&&res.meta.unit)||'Años';
    const multi=res.methods.length>1, B=res.base, inp=res.inputs[k];
    const ntr=(inp.tramos||[]).length;
    const sub=(m.cyc.length>1?`Vida útil de ${m.life} ${unitOf(FLOW_UNIT).p} repetida ${m.cyc.length} veces hasta el horizonte de ${m.H} ${unitOf(FLOW_UNIT).p} (la inversión se repone al inicio de cada ciclo). `:`Horizonte de ${m.H} ${unitOf(FLOW_UNIT).p}. `)
      +(ntr?`Incluye ${ntr===1?'el tramo/gradiente':'los '+ntr+' tramos/gradientes'} de este método. `:'')+'Altura de flechas proporcional al flujo de cada periodo; la inversión no está a escala.';
    const ch=(l,v,c)=>`<span><b style="color:${c}">${l}</b> ${fmt(v)}</span>`;
    const conv=`<div class="flowconv"><div class="chips">${ch('Ingresos',m.ingB,FC.ing)}${ch('− OyM',m.omB,FC.om)}${ch('+ Salvamento',m.vsB,FC.vs)}<span><b>= Numerador neto</b> ${fmt(m.Nb)}</span>${ch('Inversión',m.Db,FC.inv)}<span class="mut">(valores en ${B})</span></div><div class="fxline">R.B.C modificado = ${fmt(m.Nb)} / ${fmt(m.Db)} = <b>${fmtR(m.ratio)}</b> <span class="mut">· adimensional (sin unidades)</span></div></div>`;
    return `<div class="card chart-card flowcard"><h3>Diagrama de flujo de efectivo${multi?' · '+esc(m.name):''}</h3><p class="sub">${sub}</p><div class="flowwrap">${flowSVG(res,k)}</div>${flowLegend(res,k)}${conv}</div>`;
  }).join('');
}

/* Convierte un <svg> en imagen PNG (para el PDF): se ve igual que en pantalla sin depender de fuentes ni del renderizador del PDF. */
function svgToPng(svgEl,scale=2){
  return new Promise((ok,fail)=>{
    const w=+svgEl.getAttribute('width'), h=+svgEl.getAttribute('height');
    const xml=new XMLSerializer().serializeToString(svgEl);
    const img=new Image();
    img.onload=()=>{ const c=document.createElement('canvas'); c.width=w*scale; c.height=h*scale; const x=c.getContext('2d'); x.fillStyle='#fff'; x.fillRect(0,0,c.width,c.height); x.drawImage(img,0,0,c.width,c.height); ok({url:c.toDataURL('image/png'),w:c.width,h:c.height}); };
    img.onerror=()=>fail(new Error('No se pudo convertir el diagrama'));
    img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(xml);
  });
}
