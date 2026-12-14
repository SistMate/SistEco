/* Analizador de Gradiente Geométrico
   Sin dependencias ni base de datos. Todo se calcula en el navegador.
   El procedimiento queda en memoria (y en sessionStorage de la pestaña) hasta que se presione «Limpiar». */
'use strict';
(function () {

/* =====================  utilidades  ===================== */
const $ = id => document.getElementById(id);
const C = { navy:'#12304f', teal:'#0e7c86', amber:'#c98200', grey:'#8793a1', line:'#d8dee6', ink:'#1b2733', soft:'#eef2f6' };
const UNITS = { 'año':['año','años'], 'mes':['mes','meses'], 'trimestre':['trimestre','trimestres'], 'semestre':['semestre','semestres'] };
const STORE_KEY = 'gradiente_geometrico_sesion';
const state = { res: null };

function num(v){ if(v==null) return NaN; v=String(v).trim().replace(/\s/g,'').replace(',','.'); return v===''?NaN:Number(v); }
function fmt(x,d=2){
  if(!isFinite(x)) return '—';
  const neg = x<0 && Math.abs(x)>=Math.pow(10,-d)/2;
  const s = Math.abs(x).toFixed(d); const parts = s.split('.');
  const a = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g,' ');
  return (neg?'−':'')+a+(parts[1]?','+parts[1]:'');
}
function dec(x){ let s=x.toFixed(5); while(s.endsWith('0') && s.split('.')[1].length>2) s=s.slice(0,-1); return s.replace('.',','); }
function fr(a,b){ return '<span class="fr"><span>'+a+'</span><span>'+b+'</span></span>'; }
function br(inner){ return '<span class="br">[</span>'+inner+'<span class="br">]</span>'; }
function pw(base,e){ return '('+base+')<sup>'+e+'</sup>'; }
function esc(t){ return String(t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])); }
function fechaLarga(iso){ if(!iso) return ''; const p=iso.split('-'); return p.length===3?p[2]+'/'+p[1]+'/'+p[0]:iso; }
function money(meta,x,d=2){ return meta.cur+' '+fmt(x,d); }

/* =====================  motor de cálculo  ===================== */
function factors(i,g,m,up){
  if(up && Math.abs(i-g)<1e-12) return {eq:true,Fp:m/(1+i),Ff:m*Math.pow(1+i,m-1)};
  const gg = up ? g : -g, d = i-gg;
  return {eq:false,gg,d,
    Fp:(1-Math.pow(1+gg,m)*Math.pow(1+i,-m))/d,
    Ff:(Math.pow(1+i,m)-Math.pow(1+gg,m))/d};
}

function calc(s){
  const {up,mode,amt,g,i,n,k,i0,sv,hoy}=s;
  const gg=up?g:-g, m=n-k;
  const f=factors(i,g,m,up);
  const sh=hoy?(1+i):1;
  const partsP=A=>{ const Cc=k>0?A*(1+gg):A; const Pu=k>0?A*(1-Math.pow(1+i,-k))/i:0; const Pg=Cc*f.Fp*Math.pow(1+i,-k); return {C:Cc,Pu,Pg}; };
  const partsF=A=>{ const Cc=k>0?A*(1+gg):A; const Fu=k>0?A*(Math.pow(1+i,k)-1)/i*Math.pow(1+i,m):0; const Fg=Cc*f.Ff; return {C:Cc,Fu,Fg}; };
  const q=partsP(1);
  const K=sh*(q.Pu+q.Pg);
  const v=Math.pow(1+i,-n), sP=sv*v;
  let A,PT,FT,Pser;
  if(mode==='A'){ A=amt; const p=partsP(A); Pser=sh*(p.Pu+p.Pg); PT=i0+Pser-sP; FT=PT*Math.pow(1+i,n); }
  else if(mode==='P'){ PT=amt; Pser=PT-i0+sP; A=Pser/K; FT=PT*Math.pow(1+i,n); }
  else { FT=amt; PT=FT*v; Pser=PT-i0+sP; A=Pser/K; }
  const pP=partsP(A), pF=partsF(A);
  const Fser=sh*(pF.Fu+pF.Fg);
  const Aeq=PT*i/(1-Math.pow(1+i,-n));
  const pays=[];
  for(let j=1;j<=n;j++){
    const x=j<=k?A:(k>0?A*Math.pow(1+gg,j-k):A*Math.pow(1+gg,j-1));
    pays.push({j,t:hoy?j-1:j,x});
  }
  return {f,gg,m,sh,K,v,sP,A,PT,FT,Pser,Fser,pP,pF,Aeq,pays,
    Ku:q.Pu, Kg:q.Pg};
}

/* =====================  lectura y validación  ===================== */
function val(name){ return document.querySelector('input[name="'+name+'"]:checked').value; }
function readForm(){
  const g = id => $(id).value;
  const meta = { empresa:g('empresa').trim(), proyecto:g('proyecto').trim(), analista:g('analista').trim(),
                 fecha:g('fecha'), cur:(g('moneda').trim()||'$'), unit:g('unidad') };
  const up=val('dir')==='cre', mode=val('mode'), hoy=val('tim')==='hoy';
  const opt = id => g(id).trim()===''?0:num(g(id));
  const raw = { amt:num(g('amt')), g:num(g('g')), i:num(g('i')), n:num(g('n')), k:opt('k'), i0:opt('i0'), sv:opt('sv') };
  const bad=(field,error)=>({error,field});
  const names={amt:'el dato conocido',g:'el gradiente g',i:'la tasa de interés i',n:'el número de pagos n',k:'los pagos iguales k',i0:'el pago inicial',sv:'el valor de salvamento'};
  for(const key of ['amt','g','i','n','k','i0','sv']){
    if(!isFinite(raw[key])) return bad(key,'Revisa '+names[key]+': escribe un número válido.');
  }
  if(raw.amt<=0) return bad('amt','El dato conocido debe ser mayor que 0.');
  if(!Number.isInteger(raw.n)||raw.n<1||raw.n>600) return bad('n','El número de pagos n debe ser un entero entre 1 y 600.');
  if(!Number.isInteger(raw.k)||raw.k<0||raw.k>=raw.n) return bad('k','Los pagos iguales k deben ser un entero entre 0 y n − 1.');
  if(raw.i<=0) return bad('i','La tasa de interés i debe ser mayor que 0.');
  if(raw.g<0) return bad('g','Escribe g como número positivo. Para que la serie baje elige «Decreciente».');
  if(!up && raw.g>=100) return bad('g','En una serie decreciente g debe ser menor que 100 %.');
  if(raw.i0<0||raw.sv<0) return bad(raw.i0<0?'i0':'sv','El pago inicial y el salvamento no pueden ser negativos.');
  return { s:{up,mode,hoy,amt:raw.amt,g:raw.g/100,i:raw.i/100,n:raw.n,k:raw.k,i0:raw.i0,sv:raw.sv}, meta,
           raw:{amt:g('amt'),g:g('g'),i:g('i'),n:g('n'),k:g('k'),i0:g('i0'),sv:g('sv')} };
}

/* =====================  textos y etiquetas  ===================== */
function uS(meta){ return UNITS[meta.unit][0]; }
function uP(meta){ return UNITS[meta.unit][1]; }
function cap(t){ return t.charAt(0).toUpperCase()+t.slice(1); }

/* =====================  diagrama de flujo (SVG)  ===================== */
function diagram(s,r,meta){
  const {n,k,i0,sv,mode,amt,hoy,up}=s, pays=r.pays;
  const W=700,H=250,x0=50,x1=590,y0=96;
  const xs=t=>x0+(t/n)*(x1-x0);
  const mx=Math.max(...pays.map(p=>p.x),i0,1);
  const len=x=>26+84*(x/mx);
  const T=(x,y,t,a,extra)=>'<text x="'+x+'" y="'+y+'" text-anchor="'+(a||'middle')+'" font-size="12" fill="'+C.ink+'" '+(extra||'')+'>'+t+'</text>';
  let o='<svg viewBox="0 0 '+W+' '+H+'" role="img" aria-label="Diagrama de flujo de la serie" xmlns="http://www.w3.org/2000/svg" style="width:100%;height:auto;max-width:760px">';
  o+='<line x1="'+(x0-14)+'" y1="'+y0+'" x2="'+(x1+24)+'" y2="'+y0+'" stroke="'+C.ink+'" stroke-width="1.5"/>';
  const step=n<=16?1:Math.ceil(n/12);
  for(let t=0;t<=n;t++){
    if(t%step===0||t===n){
      const edge=(t===0||t===n);
      o+='<line x1="'+xs(t)+'" y1="'+(y0-4)+'" x2="'+xs(t)+'" y2="'+(y0+4)+'" stroke="'+C.ink+'"/>';
      o+=T(xs(t)+(edge?10:0),y0-9,t,edge?'start':'middle');
    }
  }
  o+=T(x1+28,y0+4,uP(meta),'start','fill-opacity=".7"');
  const dn=(x,y2)=>'<line x1="'+x+'" y1="'+y0+'" x2="'+x+'" y2="'+(y2-6)+'" stroke="'+C.teal+'" stroke-width="2"/><polygon points="'+(x-4.5)+','+(y2-7)+' '+(x+4.5)+','+(y2-7)+' '+x+','+y2+'" fill="'+C.teal+'"/>';
  const upA=(x,y2)=>'<line x1="'+x+'" y1="'+y0+'" x2="'+x+'" y2="'+(y2+6)+'" stroke="'+C.navy+'" stroke-width="2"/><polygon points="'+(x-4.5)+','+(y2+7)+' '+(x+4.5)+','+(y2+7)+' '+x+','+y2+'" fill="'+C.navy+'"/>';
  const lb=(x,y,t,a)=>T(x,y,t,a,'font-weight="700"');
  pays.forEach(p=>{ o+=dn(xs(p.t),y0+len(p.x)); });
  const gm=up?'(1+g)':'(1−g)';
  const sym=j=>{
    if(k>0){ if(j<=k) return j===1?'A':''; return j===k+1?'A'+gm:(j===n?'A'+gm+'<tspan dy="-5" font-size="9">'+(n-k)+'</tspan>':''); }
    if(j===1) return 'A₁'; if(j===2) return 'A₁'+gm; if(j===n) return 'A₁'+gm+'<tspan dy="-5" font-size="9">'+(n-1)+'</tspan>'; return '';
  };
  pays.forEach(p=>{ const t=sym(p.j); if(t&&(n<=24||p.j<=2||p.j===n)) o+=lb(xs(p.t),y0+len(p.x)+17,t); });
  if(i0){ const xx=xs(0)+(hoy?-12:0); o+=dn(xx,y0+len(i0)); o+=lb(xx,y0+len(i0)+17,'I₀'); }
  const xn=xs(n)+(sv?20:0);
  if(sv){ o+=upA(xs(n),y0-62); o+=lb(xs(n),y0-70,'S'); }
  const pl={A:'P = ?',P:'P = '+fmt(amt,0),F:'P'}[mode], fl={A:'F = ?',P:'F',F:'F = '+fmt(amt,0)}[mode];
  o+=upA(xs(0),y0-62); o+=lb(xs(0),y0-70,pl);
  o+=upA(xn,y0-62);   o+=lb(xn,y0-70,fl);
  if(k>0){
    const a=xs(hoy?0:1), b=xs(hoy?k-1:k);
    o+='<line x1="'+a+'" y1="'+(H-24)+'" x2="'+b+'" y2="'+(H-24)+'" stroke="'+C.grey+'" stroke-width="2"/>'+T((a+b)/2,H-8,k+' pagos iguales','middle','fill-opacity=".8"');
  }
  o+='</svg>';
  return o;
}

/* =====================  gráficas (SVG)  ===================== */
function niceScale(max){
  if(max<=0) return {max:1,step:0.2};
  const raw=max/5, p=Math.pow(10,Math.floor(Math.log10(raw))), f=raw/p;
  let st=f<=1?1:f<=2?2:f<=5?5:10; st*=p;
  return {step:st,max:Math.ceil(max/st-1e-9)*st};
}
function short(x){ return fmt(Math.round(x),0); }

function chartBars(s,r,meta){
  const pays=r.pays, n=pays.length, k=s.k;
  const W=700,H=320,L=78,R=18,Tp=26,B=50, pw_=W-L-R, ph=H-Tp-B;
  const sc=niceScale(Math.max(...pays.map(p=>p.x)));
  const y=v=>Tp+ph-(v/sc.max)*ph;
  const slot=pw_/n, bw=Math.min(54,slot*0.64);
  let o='<svg viewBox="0 0 '+W+' '+H+'" role="img" aria-label="Pagos por período" xmlns="http://www.w3.org/2000/svg" style="width:100%;height:auto">';
  for(let v=0;v<=sc.max+1e-9;v+=sc.step){
    o+='<line x1="'+L+'" y1="'+y(v)+'" x2="'+(W-R)+'" y2="'+y(v)+'" stroke="'+C.line+'"/><text x="'+(L-8)+'" y="'+(y(v)+4)+'" text-anchor="end" font-size="11" fill="'+C.grey+'">'+short(v)+'</text>';
  }
  const lab=Math.ceil(n/14);
  pays.forEach((p,idx)=>{
    const cx=L+slot*idx+slot/2, col=(p.j<=k)?C.grey:C.teal;
    o+='<rect x="'+(cx-bw/2)+'" y="'+y(p.x)+'" width="'+bw+'" height="'+(Tp+ph-y(p.x))+'" fill="'+col+'" rx="2"/>';
    if(n<=12) o+='<text x="'+cx+'" y="'+(y(p.x)-6)+'" text-anchor="middle" font-size="11" font-weight="600" fill="'+C.ink+'">'+short(p.x)+'</text>';
    if(idx%lab===0||idx===n-1) o+='<text x="'+cx+'" y="'+(H-B+16)+'" text-anchor="middle" font-size="11" fill="'+C.ink+'">'+p.t+'</text>';
  });
  o+='<line x1="'+L+'" y1="'+(Tp+ph)+'" x2="'+(W-R)+'" y2="'+(Tp+ph)+'" stroke="'+C.ink+'"/>';
  o+='<text x="'+(L+pw_/2)+'" y="'+(H-8)+'" text-anchor="middle" font-size="12" fill="'+C.grey+'">'+cap(uS(meta))+' del pago</text>';
  o+='<text transform="translate(14 '+(Tp+ph/2)+') rotate(-90)" text-anchor="middle" font-size="12" fill="'+C.grey+'">Pago ('+esc(meta.cur)+')</text>';
  if(k>0){ o+='<rect x="'+(W-190)+'" y="4" width="10" height="10" fill="'+C.grey+'"/><text x="'+(W-176)+'" y="13" font-size="11" fill="'+C.ink+'">Pagos iguales</text><rect x="'+(W-92)+'" y="4" width="10" height="10" fill="'+C.teal+'"/><text x="'+(W-78)+'" y="13" font-size="11" fill="'+C.ink+'">Gradiente</text>'; }
  o+='</svg>';
  return o;
}

function chartCum(s,r,meta){
  const pays=r.pays, i=s.i, n=s.n;
  const pts=[]; let acc=0;
  pays.forEach(p=>{ acc+=p.x*Math.pow(1+i,-p.t); pts.push({t:p.t,v:acc}); });
  const W=700,H=320,L=78,R=34,Tp=26,B=50, pw_=W-L-R, ph=H-Tp-B;
  const sc=niceScale(Math.max(acc,1));
  const tmax=Math.max(...pays.map(p=>p.t)), tmin=Math.min(...pays.map(p=>p.t));
  const X=t=>L+((t-tmin)/Math.max(tmax-tmin,1))*pw_;
  const Y=v=>Tp+ph-(v/sc.max)*ph;
  let o='<svg viewBox="0 0 '+W+' '+H+'" role="img" aria-label="Valor presente acumulado" xmlns="http://www.w3.org/2000/svg" style="width:100%;height:auto">';
  for(let v=0;v<=sc.max+1e-9;v+=sc.step){
    o+='<line x1="'+L+'" y1="'+Y(v)+'" x2="'+(W-R)+'" y2="'+Y(v)+'" stroke="'+C.line+'"/><text x="'+(L-8)+'" y="'+(Y(v)+4)+'" text-anchor="end" font-size="11" fill="'+C.grey+'">'+short(v)+'</text>';
  }
  const line=pts.map(p=>X(p.t)+','+Y(p.v)).join(' ');
  o+='<polygon points="'+X(pts[0].t)+','+(Tp+ph)+' '+line+' '+X(pts[pts.length-1].t)+','+(Tp+ph)+'" fill="'+C.teal+'" fill-opacity=".12"/>';
  o+='<polyline points="'+line+'" fill="none" stroke="'+C.teal+'" stroke-width="2.5" stroke-linejoin="round"/>';
  const lab=Math.ceil(pts.length/14);
  pts.forEach((p,idx)=>{
    o+='<circle cx="'+X(p.t)+'" cy="'+Y(p.v)+'" r="3.5" fill="'+C.teal+'"/>';
    if(idx%lab===0||idx===pts.length-1) o+='<text x="'+X(p.t)+'" y="'+(H-B+16)+'" text-anchor="middle" font-size="11" fill="'+C.ink+'">'+p.t+'</text>';
  });
  const last=pts[pts.length-1];
  o+='<text x="'+(X(last.t)-6)+'" y="'+(Y(last.v)-10)+'" text-anchor="end" font-size="12" font-weight="700" fill="'+C.navy+'">'+esc(meta.cur)+' '+fmt(last.v)+'</text>';
  o+='<line x1="'+L+'" y1="'+(Tp+ph)+'" x2="'+(W-R)+'" y2="'+(Tp+ph)+'" stroke="'+C.ink+'"/>';
  o+='<text x="'+(L+pw_/2)+'" y="'+(H-8)+'" text-anchor="middle" font-size="12" fill="'+C.grey+'">'+cap(uS(meta))+'</text>';
  o+='<text transform="translate(14 '+(Tp+ph/2)+') rotate(-90)" text-anchor="middle" font-size="12" fill="'+C.grey+'">Valor presente acumulado ('+esc(meta.cur)+')</text>';
  o+='</svg>';
  return o;
}

/* =====================  tabla de flujos  ===================== */
function tableRows(s,r){
  const n=s.n,i=s.i; let acc=0;
  return r.pays.map(p=>{
    const fac=Math.pow(1+i,-p.t), pv=p.x*fac, fu=p.x*Math.pow(1+i,n-p.t); acc+=pv;
    return {t:p.t,x:p.x,fac,pv,fu,acc};
  });
}
function buildTable(s,r,meta){
  const rows=tableRows(s,r); let sx=0,sp=0,sf=0;
  let h='<div class="tw"><table><thead><tr><th>'+cap(uS(meta))+'</th><th>Pago ('+esc(meta.cur)+')</th><th>Factor (1+i)<sup>−t</sup></th><th>Valor presente</th><th>Valor futuro (período '+s.n+')</th><th>V. presente acumulado</th></tr></thead><tbody>';
  rows.forEach(w=>{ sx+=w.x;sp+=w.pv;sf+=w.fu;
    h+='<tr><td>'+w.t+'</td><td>'+fmt(w.x)+'</td><td>'+fmt(w.fac,5)+'</td><td>'+fmt(w.pv)+'</td><td>'+fmt(w.fu)+'</td><td>'+fmt(w.acc)+'</td></tr>'; });
  h+='</tbody><tfoot><tr><td>Σ</td><td>'+fmt(sx)+'</td><td></td><td>'+fmt(sp)+'</td><td>'+fmt(sf)+'</td><td></td></tr></tfoot></table></div>';
  h+='<p class="note">La suma de los valores presentes y futuros debe coincidir con los de la serie ('+fmt(r.Pser)+' y '+fmt(r.Fser)+').</p>';
  return h;
}

/* =====================  fórmulas del procedimiento  ===================== */
function geoP(Cs,s,r,rep){
  const {up,i,g}=s, f=r.f, m=r.m, sg=up?'−':'+';
  if(f.eq) return rep? fr(m+' · '+Cs,'1 + '+dec(i)) : fr('m · C','1 + i');
  const gm=up?'(1+g)':'(1−g)';
  if(!rep) return br(fr('1 − '+gm+'<sup>m</sup> (1+i)<sup>−m</sup>','i '+sg+' g'));
  return Cs+' '+br(fr('1 − '+pw(dec(1+r.gg),m)+' '+pw(dec(1+i),'−'+m),dec(i)+' '+sg+' '+dec(g)));
}
function geoF(Cs,s,r,rep){
  const {up,i,g}=s, f=r.f, m=r.m, sg=up?'−':'+';
  if(f.eq) return rep? Cs+' · '+m+' · '+pw(dec(1+i),m-1) : 'm · C · (1+i)<sup>m−1</sup>';
  const gm=up?'(1+g)':'(1−g)';
  if(!rep) return br(fr('(1+i)<sup>m</sup> − '+gm+'<sup>m</sup>','i '+sg+' g'));
  return Cs+' '+br(fr(pw(dec(1+i),m)+' − '+pw(dec(1+r.gg),m),dec(i)+' '+sg+' '+dec(g)));
}

function buildProcedure(s,r,meta,withDiagram){
  const {up,mode,hoy,g,i,n,k,i0,sv}=s;
  const {f,gg,m,A,PT,FT,Pser,Fser,pP,pF,Aeq}=r;
  const gP=g*100, iP=i*100;
  const caso=f.eq?'i = g':(up?'i ≠ g · G.G.C.':'i ≠ g · G.G.D.');
  const hasExtra=i0!==0||sv!==0, gseg=k>0, Asym=gseg?'A':'A₁', Csym=gseg?'C':'A₁';
  const shS=hoy?' (1+i)':'', sf=hoy?' '+pw(dec(1+i),'1'):'';
  let h='';
  if(hoy) h+='<p class="warn">Primer pago hoy: los pagos caen en los períodos 0 a '+(n-1)+'. Se multiplica por (1+i) lo calculado para pagos al final de cada período. El valor futuro queda en el período '+n+'.</p>';

  h+='<div class="step"><div class="t">Datos</div><div class="data">';
  if(mode==='A') h+='<span>'+Asym+' = '+fmt(A)+' '+esc(meta.cur)+'</span>';
  if(mode==='P') h+='<span>P = '+fmt(PT)+' '+esc(meta.cur)+'</span>';
  if(mode==='F') h+='<span>F = '+fmt(FT)+' '+esc(meta.cur)+'</span>';
  h+='<span>g = '+dec(gP)+' % '+(up?'(creciente)':'(decreciente)')+'</span><span>i = '+dec(iP)+' %</span><span>n = '+n+'</span>';
  if(gseg) h+='<span>k = '+k+' pagos iguales</span><span>m = n − k = '+m+'</span>';
  if(i0) h+='<span>I₀ = '+fmt(i0)+' '+esc(meta.cur)+'</span>';
  if(sv) h+='<span>S = '+fmt(sv)+' '+esc(meta.cur)+'</span>';
  h+='</div></div>';

  if(withDiagram) h+='<div class="step"><div class="t">Diagrama de flujo</div><div class="diagram">'+diagram(s,r,meta)+'</div></div>';

  h+='<div class="step"><div class="t">1° Comparar g con i</div><div class="math">g = '+dec(gP)+' % '+(f.eq?'=':'≠')+' i = '+dec(iP)+' % &nbsp;<span class="badge">'+caso+'</span></div></div>';

  let fP,fF;
  if(gseg){
    fP='P = ['+Asym+' '+br(fr('1 − (1+i)<sup>−k</sup>','i'))+' + '+(f.eq?'':Csym+' ')+geoP(Csym,s,r,false)+' (1+i)<sup>−k</sup>]'+shS;
    fF='F = ['+Asym+' '+br(fr('(1+i)<sup>k</sup> − 1','i'))+' (1+i)<sup>m</sup> + '+(f.eq?'':Csym+' ')+geoF(Csym,s,r,false)+']'+shS;
  } else {
    const sw=t=>t.replace(/<sup>m<\/sup>/g,'<sup>n</sup>').replace(/<sup>−m<\/sup>/g,'<sup>−n</sup>');
    fP='P = '+(f.eq?fr('n · A₁','1 + i'):'A₁ '+sw(geoP('A₁',s,r,false)))+shS;
    fF='F = '+(f.eq?'n · A₁ · (1+i)<sup>n−1</sup>':'A₁ '+sw(geoF('A₁',s,r,false)))+shS;
  }
  h+='<div class="step"><div class="t">2° Fórmulas</div>';
  if(gseg) h+='<p class="note">C = '+Asym+(up?'(1+g)':'(1−g)')+' es el primer pago con gradiente (período '+(k+1)+'); m = n − k.</p>';
  h+='<div class="math">'+fP+'</div><div class="math">'+fF+'</div></div>';

  h+='<div class="step"><div class="t">3° Reemplazo</div>';
  if(mode==='F') h+='<div class="math">P<sub>total</sub> = '+fr('F','(1+i)<sup>n</sup>')+' = '+fr(fmt(FT),pw(dec(1+i),n))+' = '+fmt(PT)+'</div>';
  if(mode!=='A' && hasExtra) h+='<div class="math">P<sub>serie</sub> = P<sub>total</sub> − I₀ + '+fr('S','(1+i)<sup>n</sup>')+' = '+fmt(PT)+' − '+fmt(i0)+' + '+fr(fmt(sv),pw(dec(1+i),n))+' = '+fmt(Pser)+'</div>';
  if(mode==='A'){
    if(gseg){
      h+='<div class="math">C = '+fmt(A)+' '+pw(dec(1+gg),'1')+' = '+fmt(pP.C)+'</div>';
      h+='<div class="math">P<sub>iguales</sub> = '+fmt(A)+' '+br(fr('1 − '+pw(dec(1+i),'−'+k),dec(i)))+' = '+fmt(pP.Pu)+'</div>';
      h+='<div class="math">P<sub>gradiente</sub> = '+geoP(fmt(pP.C),s,r,true)+' '+pw(dec(1+i),'−'+k)+' = '+fmt(pP.C)+' ('+fmt(f.Fp,5)+') '+pw(dec(1+i),'−'+k)+' = '+fmt(pP.Pg)+'</div>';
      h+='<div class="math">P = '+(hoy?'(':'')+fmt(pP.Pu)+' + '+fmt(pP.Pg)+(hoy?')'+sf:'')+' = '+fmt(Pser)+'</div>';
      h+='<div class="math">F<sub>iguales</sub> = '+fmt(A)+' '+br(fr(pw(dec(1+i),k)+' − 1',dec(i)))+' '+pw(dec(1+i),m)+' = '+fmt(pF.Fu)+'</div>';
      h+='<div class="math">F<sub>gradiente</sub> = '+geoF(fmt(pF.C),s,r,true)+' = '+fmt(pF.C)+' ('+fmt(f.Ff,5)+') = '+fmt(pF.Fg)+'</div>';
      h+='<div class="math">F = '+(hoy?'(':'')+fmt(pF.Fu)+' + '+fmt(pF.Fg)+(hoy?')'+sf:'')+' = '+fmt(Fser)+'</div>';
    } else if(f.eq){
      h+='<div class="math">P = '+fr(n+' · '+fmt(A),'1 + '+dec(i))+sf+' = '+fmt(Pser)+'</div>';
      h+='<div class="math">F = '+n+' · '+fmt(A)+' · '+pw(dec(1+i),n-1)+sf+' = '+fmt(Fser)+'</div>';
    } else {
      const sg=up?'−':'+', dn=dec(i)+' '+sg+' '+dec(g), b1=dec(1+gg);
      h+='<div class="math">P = '+fmt(A)+' '+br(fr('1 − '+pw(b1,n)+' '+pw(dec(1+i),'−'+n),dn))+sf+' = '+fmt(A)+' ('+fmt(f.Fp,5)+')'+sf+' = '+fmt(Pser)+'</div>';
      h+='<div class="math">F = '+fmt(A)+' '+br(fr(pw(dec(1+i),n)+' − '+pw(b1,n),dn))+sf+' = '+fmt(A)+' ('+fmt(f.Ff,5)+')'+sf+' = '+fmt(Fser)+'</div>';
    }
  } else {
    if(gseg){
      h+='<div class="math">Coeficiente de A: K = '+(hoy?'(':'')+fmt(r.Ku,5)+' + '+fmt(r.Kg,5)+(hoy?')'+sf:'')+' = '+fmt(r.K,5)+'</div>';
      h+='<p class="note">con K<sub>iguales</sub> = '+fr('1 − '+pw(dec(1+i),'−'+k),dec(i))+' y K<sub>gradiente</sub> = (1'+(up?'+':'−')+'g) · '+fmt(f.Fp,5)+' · '+pw(dec(1+i),'−'+k)+'.</p>';
    } else {
      h+='<div class="math">Coeficiente de A₁: K = '+(f.eq?fr(n,'1 + '+dec(i)):'factor P/A₁ = '+fmt(f.Fp,5))+(hoy?' · '+pw(dec(1+i),'1'):'')+' = '+fmt(r.K,5)+'</div>';
    }
    h+='<div class="math">'+Asym+' = '+fr('P<sub>serie</sub>','K')+' = '+fr(fmt(Pser),fmt(r.K,5))+' = '+fmt(A)+'</div>';
  }
  h+='</div>';

  if(mode==='A' && hasExtra){
    h+='<div class="step"><div class="t">4° Total (con pago inicial y salvamento)</div><div class="math">P<sub>T</sub> = I₀ + P − '+fr('S','(1+i)<sup>n</sup>')+' = '+fmt(i0)+' + '+fmt(Pser)+' − '+fmt(r.sP)+' = '+fmt(PT)+'</div></div>';
  }

  h+='<div class="step"><div class="t">Resultado</div>';
  const res=(l,v)=>'<div class="res"><span class="l">'+l+'</span><span class="v">'+esc(meta.cur)+' '+v+'</span></div>';
  if(mode==='A'){
    h+=res('Valor presente '+(hasExtra?'total P<sub>T</sub>':'P'),fmt(PT));
    h+=res('Valor futuro '+(hasExtra?'total F<sub>T</sub>':'F'),fmt(FT));
  } else {
    h+=res(gseg?'Pago uniforme A':'Primer pago A₁',fmt(A));
    h+=res('Último pago',fmt(r.pays[n-1].x));
    h+= mode==='P'? res('Valor futuro equivalente',fmt(FT)) : res('Valor presente equivalente',fmt(PT));
  }
  h+=res('Anualidad uniforme equivalente A (por '+uS(meta)+')',fmt(Aeq));
  h+='<p class="note">A = P<sub>T</sub> · '+fr('i','1 − (1+i)<sup>−n</sup>')+' = '+fmt(PT)+' · '+fr(dec(i),'1 − '+pw(dec(1+i),'−'+n))+' = '+fmt(Aeq)+'. Es la cuota fija en los períodos 1 a n que equivale a toda la serie.</p></div>';
  return h;
}

/* =====================  resumen, KPI, informe  ===================== */
function buildKPIs(s,r,meta){
  const hasExtra=s.i0!==0||s.sv!==0;
  const card=(cls,l,v,sub)=>'<div class="kpi '+cls+'"><div class="l">'+l+'</div><div class="v">'+v+'</div>'+(sub?'<div class="s">'+sub+'</div>':'')+'</div>';
  let h='';
  h+=card('main','Valor presente'+(hasExtra?' total':''),money(meta,r.PT),'en el período 0');
  h+=card('','Valor futuro'+(hasExtra?' total':''),money(meta,r.FT),'en el período '+s.n);
  h+=card('','Anualidad equivalente',money(meta,r.Aeq),'por '+uS(meta)+', '+s.n+' pagos');
  h+=card('',s.k>0?'Pago uniforme A':'Primer pago A₁',money(meta,r.A),s.mode==='A'?'dato del ejercicio':'resultado');
  h+=card('','Último pago',money(meta,r.pays[s.n-1].x),'período '+r.pays[s.n-1].t);
  return h;
}
function summaryText(s,r,meta){
  const tipo=s.up?'creciente':'decreciente';
  let t='Se analizó una serie de <strong>'+s.n+' pagos</strong> con gradiente geométrico <strong>'+tipo+' de '+dec(s.g*100)+' %</strong> por '+uS(meta)+', evaluada a una tasa de interés de <strong>'+dec(s.i*100)+' %</strong> por '+uS(meta)+'.';
  if(s.k>0) t+=' Los primeros '+s.k+' pagos son iguales y el gradiente comienza después.';
  t+=' El primer pago es de <strong>'+money(meta,r.pays[0].x)+'</strong> y el último de <strong>'+money(meta,r.pays[s.n-1].x)+'</strong>.';
  if(s.i0) t+=' Incluye un pago inicial de '+money(meta,s.i0)+'.';
  if(s.sv) t+=' Se considera un valor de salvamento de '+money(meta,s.sv)+' al final.';
  t+='<br>El valor presente '+((s.i0||s.sv)?'total ':'')+'equivalente es <strong>'+money(meta,r.PT)+'</strong> y el valor futuro, <strong>'+money(meta,r.FT)+'</strong>. Equivale a pagar una cuota fija de <strong>'+money(meta,r.Aeq)+'</strong> por '+uS(meta)+' durante '+s.n+' '+uP(meta)+'.';
  return t;
}
function inputsTable(s,r,meta){
  const rows=[
    ['Tipo de gradiente',s.up?'Creciente (G.G.C.)':'Decreciente (G.G.D.)'],
    ['Dato conocido',{A:'Primer pago A₁',P:'Valor presente P',F:'Valor futuro F'}[s.mode]+' = '+money(meta,s.amt)],
    ['Gradiente g',dec(s.g*100)+' % por '+uS(meta)],
    ['Tasa de interés i',dec(s.i*100)+' % por '+uS(meta)],
    ['Número de pagos n',s.n+' '+uP(meta)],
    ['Primer pago',s.hoy?'Hoy (período 0)':'Al final del período 1']
  ];
  if(s.k>0) rows.push(['Pagos iguales previos',s.k+' períodos']);
  if(s.i0) rows.push(['Pago inicial',money(meta,s.i0)]);
  if(s.sv) rows.push(['Valor de salvamento',money(meta,s.sv)]);
  return '<table class="kv"><tbody>'+rows.map(a=>'<tr><th>'+a[0]+'</th><td>'+esc(a[1]).replace(/&amp;nbsp;/g,' ')+'</td></tr>').join('')+'</tbody></table>';
}

function buildReport(){
  const {s,r,meta}=state.res;
  const hoy=fechaLarga(meta.fecha);
  let h='<div class="doc-head"><div class="doc-brand"><svg width="30" height="30" viewBox="0 0 32 32"><rect width="32" height="32" rx="7" fill="'+C.teal+'"/><rect x="6" y="19" width="4" height="7" fill="#fff"/><rect x="12" y="15" width="4" height="11" fill="#fff"/><rect x="18" y="10" width="4" height="16" fill="#fff"/><rect x="24" y="5" width="4" height="21" fill="#f2b84b"/></svg><span>Informe de evaluación económica</span></div>';
  h+='<h1>'+(meta.proyecto?esc(meta.proyecto):'Serie con gradiente geométrico')+'</h1>';
  h+='<div class="meta">';
  if(meta.empresa) h+='<div><span>Empresa / cliente</span>'+esc(meta.empresa)+'</div>';
  if(meta.analista) h+='<div><span>Elaborado por</span>'+esc(meta.analista)+'</div>';
  if(hoy) h+='<div><span>Fecha</span>'+hoy+'</div>';
  h+='<div><span>Método</span>Gradiente geométrico (valor del dinero en el tiempo)</div></div></div>';
  h+='<h2>1. Resumen ejecutivo</h2><div class="kpis-r">'+buildKPIs(s,r,meta)+'</div><p class="lead">'+summaryText(s,r,meta)+'</p>';
  h+='<h2>2. Datos del ejercicio</h2>'+inputsTable(s,r,meta);
  h+='<h2>3. Diagrama de flujo</h2><div class="diagram">'+diagram(s,r,meta)+'</div>';
  h+='<h2 class="pb">4. Procedimiento</h2>'+buildProcedure(s,r,meta,false);
  h+='<h2 class="pb">5. Gráficas</h2><h3>Pagos por '+uS(meta)+'</h3><div class="chart">'+chartBars(s,r,meta)+'</div><h3>Valor presente acumulado</h3><div class="chart">'+chartCum(s,r,meta)+'</div>';
  h+='<h2 class="pb">6. Tabla de flujos</h2>'+buildTable(s,r,meta);
  h+='<p class="foot">Documento generado con el Analizador de Gradiente Geométrico'+(hoy?' · '+hoy:'')+'. Los valores se calcularon con precisión completa y se muestran redondeados.</p>';
  return h;
}

const REPORT_CSS = `
.rep{font-family:"Segoe UI",system-ui,-apple-system,Arial,sans-serif;color:#1b2733;font-size:14px;line-height:1.5}
.rep *{box-sizing:border-box}
.rep h1{font-size:1.7rem;color:#12304f;margin:8px 0 10px;line-height:1.2}
.rep h2{font-size:1.1rem;color:#12304f;border-bottom:2px solid #0e7c86;padding-bottom:4px;margin:24px 0 12px}
.rep h3{font-size:.95rem;color:#0a626a;margin:14px 0 6px}
.rep .doc-head{border-bottom:4px solid #12304f;padding-bottom:12px;margin-bottom:6px}
.rep .doc-brand{display:flex;align-items:center;gap:10px;font-weight:700;color:#0e7c86;letter-spacing:.03em;text-transform:uppercase;font-size:.82rem}
.rep .meta{display:flex;flex-wrap:wrap;gap:6px 28px;font-size:.92rem}
.rep .meta span{display:block;font-size:.7rem;color:#5f6c7b;text-transform:uppercase;letter-spacing:.05em}
.rep .kpis-r{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px;margin-bottom:12px}
.rep .kpi{border:1px solid #d8dee6;border-left:5px solid #0e7c86;border-radius:8px;padding:8px 12px;background:#fff}
.rep .kpi.main{border-left-color:#f2b84b;background:#fffbf1}
.rep .kpi .l{font-size:.68rem;color:#5f6c7b;font-weight:600;text-transform:uppercase;letter-spacing:.04em}
.rep .kpi .v{font-size:1.15rem;font-weight:700;color:#12304f;font-variant-numeric:tabular-nums}
.rep .kpi .s{font-size:.72rem;color:#5f6c7b}
.rep .lead{font-size:.98rem;margin:8px 0}
.rep table{border-collapse:collapse;width:100%;font-variant-numeric:tabular-nums;font-size:.86rem}
.rep th,.rep td{padding:6px 10px;border-bottom:1px solid #d8dee6;text-align:right;white-space:nowrap}
.rep th:first-child,.rep td:first-child{text-align:center}
.rep thead th{background:#eef2f6;color:#12304f;font-weight:700}
.rep tfoot td{font-weight:700;color:#12304f;border-top:2px solid #12304f;border-bottom:0}
.rep table.kv th{text-align:left;background:#f6f8fb;color:#5f6c7b;width:42%;font-weight:600}
.rep table.kv td{text-align:left;white-space:normal}
.rep .tw{overflow-x:auto;border:1px solid #d8dee6;border-radius:8px}
.rep .step{margin:0 0 14px;break-inside:avoid}
.rep .step .t{font-size:.76rem;font-weight:700;color:#0e7c86;text-transform:uppercase;letter-spacing:.07em;margin-bottom:3px}
.rep .data{display:flex;flex-wrap:wrap;gap:4px 18px;color:#1f3fa8;font-weight:600}
.rep .math{color:#1f3fa8;font-size:1.02rem;padding:5px 2px;overflow-x:auto;white-space:nowrap}
.rep .fr{display:inline-flex;flex-direction:column;vertical-align:middle;text-align:center;margin:0 .2em}
.rep .fr>span:first-child{border-bottom:1.5px solid currentColor;padding:0 .35em .12em}
.rep .fr>span:last-child{padding:.12em .35em 0}
.rep .br{font-size:2.3em;font-weight:200;line-height:1;vertical-align:middle;display:inline-block;transform:scaleY(1.05)}
.rep .badge{display:inline-block;background:#e8edfb;color:#1f3fa8;border-radius:5px;padding:1px 8px;font-size:.78rem;font-weight:700}
.rep .res{border:2px solid #0e7c86;background:#e6f4f5;border-radius:8px;padding:8px 14px;margin-top:8px;display:flex;flex-wrap:wrap;align-items:baseline;gap:4px 14px;break-inside:avoid}
.rep .res .l{color:#0a626a;font-weight:700;font-size:.88rem}
.rep .res .v{color:#12304f;font-weight:700;font-size:1.3rem;font-variant-numeric:tabular-nums}
.rep .note{color:#5f6c7b;font-size:.82rem;margin:6px 0}
.rep .warn{background:#fff4e0;color:#8a5a00;border-radius:6px;padding:7px 11px;font-size:.84rem;margin:0 0 10px}
.rep .diagram,.rep .chart{border:1px solid #d8dee6;border-radius:8px;padding:6px;background:#fff;break-inside:avoid}
.rep svg{display:block;margin:0 auto}
.rep sup{font-size:.7em}
.rep .foot{margin-top:26px;border-top:1px solid #d8dee6;padding-top:8px;color:#5f6c7b;font-size:.76rem}
@media print{.rep .pb{break-before:page}.rep tr{break-inside:avoid}.rep .tw{overflow:visible}.rep .math{overflow:visible}}
`;

/* =====================  pantalla  ===================== */
function setTab(name){
  document.querySelectorAll('.tabs button').forEach(b=>b.setAttribute('aria-selected',b.dataset.tab===name?'true':'false'));
  ['resumen','proc','graf','tabla'].forEach(t=>{ $('tab-'+t).hidden=(t!==name); });
}
function renderAll(){
  const {s,r,meta}=state.res;
  $('kpis').innerHTML=buildKPIs(s,r,meta);
  $('tab-resumen').innerHTML='<div class="rep"><h3>Resumen</h3><p class="lead">'+summaryText(s,r,meta)+'</p><h3>Datos del ejercicio</h3>'+inputsTable(s,r,meta)+'<h3>Diagrama de flujo</h3><div class="diagram">'+diagram(s,r,meta)+'</div></div>';
  $('tab-proc').innerHTML='<div class="rep">'+buildProcedure(s,r,meta,true)+'</div>';
  $('tab-graf').innerHTML='<div class="rep"><h3>Pagos por '+uS(meta)+'</h3><div class="chart">'+chartBars(s,r,meta)+'</div><h3>Valor presente acumulado</h3><div class="chart">'+chartCum(s,r,meta)+'</div></div>';
  $('tab-tabla').innerHTML='<div class="rep">'+buildTable(s,r,meta)+'</div>';
  $('empty').hidden=true; $('results').hidden=false;
  ['btnProc','btnPrint'].forEach(id=>$(id).disabled=false);
  $('sumDl').setAttribute('aria-disabled','false');
}
function showMsg(t,field){
  const m=$('msg'); m.textContent=t; m.hidden=false;
  document.querySelectorAll('input.bad').forEach(e=>e.classList.remove('bad'));
  if(field && $(field)){ $(field).classList.add('bad'); if(field==='k'||field==='i0'||field==='sv') $('boxOpc').open=true; $(field).focus(); }
}
function clearMsg(){ const m=$('msg'); m.hidden=true; m.textContent=''; document.querySelectorAll('input.bad').forEach(e=>e.classList.remove('bad')); }
let toastT;
function toast(t){ const el=$('toast'); el.textContent=t; el.hidden=false; clearTimeout(toastT); toastT=setTimeout(()=>{el.hidden=true;},2600); }

function run(silent){
  const rd=readForm();
  if(rd.error){ showMsg(rd.error,rd.field); return false; }
  clearMsg();
  const r=calc(rd.s);
  if(![r.f.Fp,r.f.Ff,r.K,r.A,r.PT,r.FT].every(isFinite)||r.A<=0){
    showMsg('Con esos datos el cálculo no es posible (el primer pago resultante no es positivo). Revisa los valores ingresados.','amt'); return false;
  }
  state.res={s:rd.s,r,meta:rd.meta,raw:rd.raw};
  renderAll(); saveTemp();
  if(!silent){ setTab('resumen'); if(window.matchMedia('(max-width:900px)').matches) $('results').scrollIntoView({behavior:'smooth'}); }
  return true;
}

/* =====================  guardado temporal  ===================== */
function saveTemp(){
  try{
    const form={}; document.querySelectorAll('#frm input[type=text],#frm input[type=date],#frm select').forEach(e=>{form[e.id]=e.value;});
    ['dir','mode','tim'].forEach(n=>{form['r_'+n]=val(n);});
    sessionStorage.setItem(STORE_KEY,JSON.stringify({form,calculado:true}));
  }catch(e){}
}
function loadTemp(){
  try{
    const raw=sessionStorage.getItem(STORE_KEY); if(!raw) return false;
    const d=JSON.parse(raw); if(!d||!d.form) return false;
    Object.keys(d.form).forEach(id=>{ if(id.startsWith('r_')) return; const el=$(id); if(el) el.value=d.form[id]; });
    ['dir','mode','tim'].forEach(n=>{ const v=d.form['r_'+n]; if(v){ const el=document.querySelector('input[name="'+n+'"][value="'+v+'"]'); if(el) el.checked=true; } });
    syncLabels();
    return d.calculado?run(true):false;
  }catch(e){ return false; }
}

/* =====================  limpiar  ===================== */
function limpiar(todo){
  ['amt','g','i','n','k','i0','sv'].forEach(id=>{$(id).value='';});
  $('ejemplo').value='';
  document.querySelector('input[name="dir"][value="cre"]').checked=true;
  document.querySelector('input[name="mode"][value="A"]').checked=true;
  document.querySelector('input[name="tim"][value="fin"]').checked=true;
  $('unidad').value='año';
  if(todo){ ['empresa','proyecto','analista'].forEach(id=>{$(id).value='';}); $('moneda').value='$'; $('fecha').value=hoyISO(); }
  state.res=null;
  ['kpis','tab-resumen','tab-proc','tab-graf','tab-tabla'].forEach(id=>{$(id).innerHTML='';});
  $('printArea').innerHTML='';
  $('results').hidden=true; $('empty').hidden=false;
  ['btnProc','btnPrint'].forEach(id=>$(id).disabled=true);
  $('sumDl').setAttribute('aria-disabled','true'); $('menuDl').open=false;
  clearMsg(); setTab('resumen'); syncLabels();
  try{ sessionStorage.removeItem(STORE_KEY); }catch(e){}
  window.scrollTo({top:0,behavior:'smooth'}); $('amt').focus();
  toast('Listo para un nuevo ejercicio');
}

/* =====================  imprimir y descargar  ===================== */
function imprimir(){
  if(!state.res){ toast('Primero calcula un ejercicio'); return; }
  $('printArea').innerHTML='<div class="rep">'+buildReport()+'</div>';
  const t=document.title; document.title=(state.res.meta.proyecto||'Informe gradiente geométrico');
  const done=()=>{ document.title=t; $('printArea').innerHTML=''; window.removeEventListener('afterprint',done); };
  window.addEventListener('afterprint',done);
  window.print();
}
function baja(nombre,contenido,tipo){
  const blob=new Blob([contenido],{type:tipo});
  const url=URL.createObjectURL(blob), a=document.createElement('a');
  a.href=url; a.download=nombre; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),1500);
}
function nombreBase(){
  const p=(state.res.meta.proyecto||'gradiente-geometrico').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
  return 'informe-'+(p||'gradiente');
}
function descargarHTML(){
  if(!state.res){ toast('Primero calcula un ejercicio'); return; }
  const doc='<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+esc(state.res.meta.proyecto||'Informe de gradiente geométrico')+'</title><style>body{margin:0;padding:24px;background:#fff}.rep{max-width:900px;margin:0 auto}@page{size:A4;margin:14mm}'+REPORT_CSS+'</style></head><body><div class="rep">'+buildReport()+'</div></body></html>';
  baja(nombreBase()+'.html',doc,'text/html;charset=utf-8'); toast('Informe descargado');
}
function descargarCSV(){
  if(!state.res){ toast('Primero calcula un ejercicio'); return; }
  const {s,r,meta}=state.res, rows=tableRows(s,r);
  const c=x=>String(x.toFixed(6)).replace('.',',');
  let t='Periodo;Pago;Factor;Valor presente;Valor futuro;VP acumulado\r\n';
  rows.forEach(w=>{ t+=[w.t,c(w.x),c(w.fac),c(w.pv),c(w.fu),c(w.acc)].join(';')+'\r\n'; });
  baja(nombreBase()+'-tabla.csv','﻿'+t,'text/csv;charset=utf-8'); toast('Tabla descargada');
}

/* =====================  ejemplos y conversor  ===================== */
const EJ={
  ej17:{dir:'cre',mode:'A',amt:'500',g:'20',i:'10',n:'8',k:'',i0:'',sv:'',tim:'fin',proyecto:'Ejercicio 17, pág. 27'},
  ej18:{dir:'cre',mode:'A',amt:'1900',g:'11',i:'12',n:'8',k:'',i0:'9000',sv:'1500',tim:'fin',proyecto:'Ejercicio 18, pág. 27'},
  ej19:{dir:'cre',mode:'A',amt:'7000',g:'5',i:'15',n:'10',k:'',i0:'',sv:'',tim:'fin',proyecto:'Ejercicio 19'},
  pag42:{dir:'cre',mode:'F',amt:'30000',g:'15',i:'10',n:'16',k:'',i0:'',sv:'',tim:'fin',proyecto:'Pág. 42, ejercicio 1'},
  dec:{dir:'dec',mode:'A',amt:'130000',g:'3',i:'12',n:'8',k:'',i0:'',sv:'',tim:'fin',proyecto:'Gradiente decreciente'},
  maq:{dir:'cre',mode:'A',amt:'14900',g:'12',i:'18',n:'10',k:'4',i0:'35000',sv:'',tim:'fin',proyecto:'Máquina, ejercicio 5 del libro'},
  p45:{dir:'cre',mode:'A',amt:'9000',g:'20',i:'10',n:'8',k:'',i0:'45000',sv:'',tim:'fin',proyecto:'Inversión inicial con gradiente'}
};
function cargarEjemplo(key){
  const p=EJ[key]; if(!p) return;
  document.querySelector('input[name="dir"][value="'+p.dir+'"]').checked=true;
  document.querySelector('input[name="mode"][value="'+p.mode+'"]').checked=true;
  document.querySelector('input[name="tim"][value="'+p.tim+'"]').checked=true;
  ['amt','g','i','n','k','i0','sv'].forEach(id=>{$(id).value=p[id];});
  $('proyecto').value=p.proyecto; $('unidad').value='año';
  if(p.k) $('boxOpc').open=true; else if(p.i0||p.sv) $('boxOpc').open=true;
  syncLabels(); run();
}
function conv(){
  const ta=num($('ta').value), p=+$('tp').value, tn=num($('tn').value), mm=+$('tm').value;
  const a=isFinite(ta)&&ta>-100?(Math.pow(1+ta/100,1/p)-1)*100:NaN;
  $('ta_out').textContent=isFinite(a)?'Tasa efectiva por período = '+fmt(a,4)+' %':'—';
  const per=isFinite(tn)?tn/mm:NaN, ef=isFinite(tn)?(Math.pow(1+tn/100/mm,mm)-1)*100:NaN;
  $('tn_out').textContent=isFinite(per)?'Por período = '+fmt(per,4)+' % · efectiva anual = '+fmt(ef,4)+' %':'—';
  conv.a=a; conv.per=per;
}
function useRate(v){ if(isFinite(v)){ $('i').value=String(+v.toFixed(6)).replace('.',','); toast('Tasa i actualizada'); $('i').focus(); } }

function syncLabels(){
  const mode=val('mode'), k=num($('k').value||'0');
  $('amtLbl').textContent=({A:(k>0?'Pago uniforme A (primeros k períodos)':'Primer pago A₁'),P:'Valor presente total P (período 0)',F:'Valor futuro total F (período n)'})[mode];
}
function hoyISO(){ const d=new Date(); const p=x=>String(x).padStart(2,'0'); return d.getFullYear()+'-'+p(d.getMonth()+1)+'-'+p(d.getDate()); }

/* =====================  eventos  ===================== */
const st=document.createElement('style'); st.id='repStyle'; st.textContent=REPORT_CSS; document.head.appendChild(st);
$('fecha').value=hoyISO();

$('frm').addEventListener('submit',e=>{ e.preventDefault(); run(); });
document.querySelectorAll('input[name="mode"]').forEach(e=>e.addEventListener('change',syncLabels));
$('k').addEventListener('input',syncLabels);
$('ejemplo').addEventListener('change',e=>{ if(e.target.value) cargarEjemplo(e.target.value); });
document.querySelectorAll('.tabs button').forEach(b=>b.addEventListener('click',()=>setTab(b.dataset.tab)));
$('btnProc').addEventListener('click',()=>{ setTab('proc'); $('tab-proc').scrollIntoView({behavior:'smooth',block:'start'}); });
$('btnPrint').addEventListener('click',imprimir);
$('dlHtml').addEventListener('click',()=>{ $('menuDl').open=false; descargarHTML(); });
$('dlCsv').addEventListener('click',()=>{ $('menuDl').open=false; descargarCSV(); });
$('sumDl').addEventListener('click',e=>{ if(!state.res){ e.preventDefault(); toast('Primero calcula un ejercicio'); } });
document.addEventListener('click',e=>{ const m=$('menuDl'); if(m.open && !m.contains(e.target)) m.open=false; });
$('btnClear').addEventListener('click',()=>{
  if(!state.res && !$('amt').value && !$('g').value && !$('i').value && !$('n').value){ limpiar(false); return; }
  $('chkAll').checked=false; $('dlgClear').showModal();
});
$('dlgClear').addEventListener('close',()=>{ if($('dlgClear').returnValue==='ok') limpiar($('chkAll').checked); });
document.querySelectorAll('#boxConv input').forEach(e=>e.addEventListener('input',conv));
document.querySelectorAll('#boxConv select').forEach(e=>e.addEventListener('change',conv));
$('ta_use').addEventListener('click',()=>useRate(conv.a));
$('tn_use').addEventListener('click',()=>useRate(conv.per));
document.querySelectorAll('#frm input').forEach(e=>e.addEventListener('input',()=>{ e.classList.remove('bad'); }));

conv(); syncLabels(); loadTemp();

})();
