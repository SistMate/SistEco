// Dibuja las gráficas en SVG propio, sin librerías.
// Solo recibe los datos que ya calcula la lógica (event.detail.graficas) y NO calcula nada financiero.
// Los colores no aparecen aquí: se asignan por clases CSS (estilos.css).
//
// Vistas: 'saldo' | 'composicion' | 'aportes' | 'flujo'
// Todas tienen información al pasar el mouse / tocar / usar las flechas del teclado.

import { formatearNumero } from '../index.js';

const NS = 'http://www.w3.org/2000/svg';
const MAX_BARRAS = 48; // más puntos que esto se dibujan como línea/área

const fmt0 = (v) => formatearNumero(v, { decimales: 0 });
const fmt2 = (v) => formatearNumero(v, { decimales: 2 });
const signo = (v) => (v >= 0 ? '+' : '−');

function el(nombre, atributos = {}, texto) {
  const nodo = document.createElementNS(NS, nombre);
  for (const [k, v] of Object.entries(atributos)) nodo.setAttribute(k, String(v));
  if (texto != null) nodo.textContent = texto;
  return nodo;
}

function ticksBonitos(min, max, cuantos = 4) {
  if (max === min) max = min + 1;
  const paso0 = (max - min) / cuantos;
  const mag = Math.pow(10, Math.floor(Math.log10(paso0)));
  const f = paso0 / mag;
  const paso = (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * mag;
  const ini = Math.floor(min / paso + 1e-9) * paso;
  const fin = Math.ceil(max / paso - 1e-9) * paso;
  const ticks = [];
  for (let j = 0; ini + j * paso <= fin + paso / 2; j++) ticks.push(Number((ini + j * paso).toFixed(10)));
  return ticks;
}

const escala = (d0, d1, r0, r1) => (v) => r0 + ((v - d0) / (d1 - d0 || 1)) * (r1 - r0);

let contadorGraficas = 0; // ids únicos: puede haber más de una gráfica en la página
function crearMarco(ancho, alto, titulo, descripcion) {
  const id = ++contadorGraficas;
  const svg = el('svg', { viewBox: `0 0 ${ancho} ${alto}`, role: 'img', 'aria-labelledby': `g-titulo-${id} g-desc-${id}` });
  svg.append(el('title', { id: `g-titulo-${id}` }, titulo), el('desc', { id: `g-desc-${id}` }, descripcion));
  return svg;
}

function ejeY(svg, m, ancho, alto, min, max) {
  const ticks = ticksBonitos(min, max);
  const y = escala(ticks[0], ticks.at(-1), alto - m.b, m.t);
  for (const t of ticks) {
    svg.append(el('line', { class: 'g-grid', x1: m.l, x2: ancho - m.r, y1: y(t), y2: y(t) }));
    svg.append(el('text', { class: 'g-texto g-texto-suave', x: m.l - 8, y: y(t) + 4, 'text-anchor': 'end' }, fmt0(t)));
  }
  return y;
}

function etiquetasX(svg, m, alto, ancho, etiquetas, posX, titulo = 'Periodo') {
  const paso = Math.max(1, Math.ceil(etiquetas.length / 8));
  etiquetas.forEach((e, idx) => {
    if (idx % paso !== 0 && idx !== etiquetas.length - 1) return;
    svg.append(el('text', { class: 'g-texto g-texto-suave', x: posX(idx), y: alto - m.b + 18, 'text-anchor': 'middle' }, e));
  });
  svg.append(el('text', { class: 'g-texto g-texto-suave', x: (m.l + ancho - m.r) / 2, y: alto - 6, 'text-anchor': 'middle' }, titulo));
}

const margenes = (ancho) => ({ l: ancho < 480 ? 62 : 76, r: 16, t: 28, b: 44 });

// Polilínea/área a partir de puntos [[x, y], ...]
const trazo = (ps) => ps.map(([px, py], idx) => `${idx ? 'L' : 'M'}${px.toFixed(1)} ${py.toFixed(1)}`).join(' ');

// ======================================================================
// Vista 1 · Saldo (fondo que crece, o deuda que baja)
// ======================================================================
function dibujarSaldo(datos, ancho, alto, perspectiva) {
  const m = margenes(ancho);
  const n = datos.valores.length;
  const ultimo = datos.valores.at(-1);
  const etiquetaFinal = perspectiva === 'ahorrador' ? 'F' : 'Saldo final';
  const desc = `${datos.titulo}. ${n} puntos, de periodo 0 a ${datos.etiquetas.at(-1)}. Valor final: ${fmt2(ultimo)}.`;
  const svg = crearMarco(ancho, alto, datos.titulo, desc);
  const y = ejeY(svg, m, ancho, alto, Math.min(0, ...datos.valores), Math.max(0, ...datos.valores));
  const cero = y(0);
  const banda = (ancho - m.l - m.r) / n;
  const xs = datos.valores.map((_, idx) => m.l + banda * (idx + 0.5));

  if (n <= MAX_BARRAS) {
    const anchoBarra = Math.max(2, banda * 0.7);
    datos.valores.forEach((v, idx) => {
      const py = y(v);
      svg.append(el('rect', {
        class: idx === n - 1 ? 'g-barra g-barra-final' : 'g-barra',
        x: xs[idx] - anchoBarra / 2, y: Math.min(cero, py),
        width: anchoBarra, height: Math.max(1, Math.abs(cero - py)),
      }));
    });
  } else {
    const puntos = datos.valores.map((v, idx) => [xs[idx], y(v)]);
    svg.append(el('path', { class: 'g-area', d: `${trazo(puntos)} L${puntos.at(-1)[0]} ${cero} L${puntos[0][0]} ${cero} Z` }));
    svg.append(el('path', { class: 'g-linea', d: trazo(puntos) }));
    svg.append(el('circle', { class: 'g-punto-final', cx: puntos.at(-1)[0], cy: puntos.at(-1)[1], r: 5 }));
  }
  svg.append(el('line', { class: 'g-eje', x1: m.l, x2: ancho - m.r, y1: cero, y2: cero }));
  svg.append(el('text', {
    class: 'g-texto g-texto-fuerte', x: ancho - m.r - (n > MAX_BARRAS ? 14 : 0), y: Math.max(14, y(ultimo) - 16), 'text-anchor': 'end',
  }, `${etiquetaFinal}: ${fmt2(ultimo)}`));
  etiquetasX(svg, m, alto, ancho, datos.etiquetas, (idx) => xs[idx]);

  return {
    svg, titulo: datos.titulo, descripcion: desc,
    leyenda: [
      { clase: 'barra', texto: perspectiva === 'ahorrador' ? 'Lo que tienes ahorrado al final de cada periodo' : 'Lo que aún debes al final de cada periodo' },
      { clase: 'final', texto: `Último periodo (${etiquetaFinal})` },
    ],
    interaccion: {
      m, ancho, alto, xs,
      detalle: (idx) => [`Periodo ${datos.etiquetas[idx]}`, `${perspectiva === 'ahorrador' ? 'Ahorrado' : 'Saldo'}: ${fmt2(datos.valores[idx])}`],
    },
  };
}

// ======================================================================
// Vista 2 · Cuánto de cada pago es interés y cuánto abono (deudas)
// ======================================================================
function dibujarComposicion(datos, ancho, alto) {
  const m = margenes(ancho);
  const [interes, abono] = datos.series.map((s) => s.valores.map((v) => Math.max(0, v)));
  const n = datos.etiquetas.length;
  const pago = interes[0] + abono[0];
  const desc = `${datos.titulo}. En el periodo 1 de ${fmt2(pago)}: interés ${fmt2(interes[0])} y abono ${fmt2(abono[0])}. En el último: interés ${fmt2(interes.at(-1))} y abono ${fmt2(abono.at(-1))}.`;
  const svg = crearMarco(ancho, alto, datos.titulo, desc);
  const y = ejeY(svg, m, ancho, alto, 0, Math.max(...interes.map((v, idx) => v + abono[idx])));
  const cero = y(0);
  const banda = (ancho - m.l - m.r) / n;
  const xs = interes.map((_, idx) => m.l + banda * (idx + 0.5));

  if (n <= MAX_BARRAS) {
    const anchoBarra = Math.max(2, banda * 0.7);
    for (let idx = 0; idx < n; idx++) {
      const yi = y(interes[idx]);
      const ya = y(interes[idx] + abono[idx]);
      svg.append(el('rect', { class: 'g-interes', x: xs[idx] - anchoBarra / 2, y: yi, width: anchoBarra, height: Math.max(0, cero - yi) }));
      svg.append(el('rect', { class: 'g-abono', x: xs[idx] - anchoBarra / 2, y: ya, width: anchoBarra, height: Math.max(0, yi - ya) }));
    }
  } else {
    const tope = interes.map((v, idx) => [xs[idx], y(v + abono[idx])]);
    const medio = interes.map((v, idx) => [xs[idx], y(v)]);
    const invertir = (ps) => [...ps].reverse().map(([px, py]) => `L${px.toFixed(1)} ${py.toFixed(1)}`).join(' ');
    svg.append(el('path', { class: 'g-abono', d: `${trazo(tope)} ${invertir(medio)} Z` }));
    svg.append(el('path', { class: 'g-interes', d: `${trazo(medio)} L${medio.at(-1)[0]} ${cero} L${medio[0][0]} ${cero} Z` }));
  }
  svg.append(el('line', { class: 'g-eje', x1: m.l, x2: ancho - m.r, y1: cero, y2: cero }));
  etiquetasX(svg, m, alto, ancho, datos.etiquetas, (idx) => xs[idx], 'Pago número');

  return {
    svg, titulo: datos.titulo, descripcion: desc,
    leyenda: [
      { clase: 'interes', texto: 'Interés (lo que cuesta el préstamo)' },
      { clase: 'barra', texto: 'Abono (lo que reduce la deuda)' },
    ],
    interaccion: {
      m, ancho, alto, xs,
      detalle: (idx) => [
        `Pago ${datos.etiquetas[idx]}: ${fmt2(interes[idx] + abono[idx])}`,
        `Interés: ${fmt2(interes[idx])}`,
        `Abono: ${fmt2(abono[idx])}`,
      ],
    },
  };
}

// ======================================================================
// Vista 3 · Aportes frente a intereses acumulados (ahorro)
// ======================================================================
function dibujarAportes(datos, ancho, alto) {
  const m = margenes(ancho);
  const [aportes, intereses] = datos.series.map((s) => s.valores);
  const n = aportes.length;
  const total = aportes.map((a, idx) => a + intereses[idx]);
  const final = total.at(-1);
  const pctInteres = final ? (intereses.at(-1) / final) * 100 : 0;
  const desc = `${datos.titulo}. Al final: aportes ${fmt2(aportes.at(-1))} e intereses ${fmt2(intereses.at(-1))}, en total ${fmt2(final)}.`;
  const svg = crearMarco(ancho, alto, datos.titulo, desc);
  const y = ejeY(svg, m, ancho, alto, 0, Math.max(...total));
  const cero = y(0);
  const banda = (ancho - m.l - m.r) / n;
  const xs = aportes.map((_, idx) => m.l + banda * (idx + 0.5));

  if (n <= MAX_BARRAS) {
    const anchoBarra = Math.max(2, banda * 0.7);
    for (let idx = 0; idx < n; idx++) {
      const ya = y(aportes[idx]);
      const yt = y(total[idx]);
      svg.append(el('rect', { class: 'g-abono', x: xs[idx] - anchoBarra / 2, y: ya, width: anchoBarra, height: Math.max(0, cero - ya) }));
      svg.append(el('rect', { class: 'g-interes-ganado', x: xs[idx] - anchoBarra / 2, y: yt, width: anchoBarra, height: Math.max(0, ya - yt) }));
    }
  } else {
    const tope = total.map((v, idx) => [xs[idx], y(v)]);
    const medio = aportes.map((v, idx) => [xs[idx], y(v)]);
    const invertir = (ps) => [...ps].reverse().map(([px, py]) => `L${px.toFixed(1)} ${py.toFixed(1)}`).join(' ');
    svg.append(el('path', { class: 'g-interes-ganado', d: `${trazo(tope)} ${invertir(medio)} Z` }));
    svg.append(el('path', { class: 'g-abono', d: `${trazo(medio)} L${medio.at(-1)[0]} ${cero} L${medio[0][0]} ${cero} Z` }));
  }
  svg.append(el('line', { class: 'g-eje', x1: m.l, x2: ancho - m.r, y1: cero, y2: cero }));
  svg.append(el('text', { class: 'g-texto g-texto-fuerte', x: ancho - m.r, y: Math.max(14, y(final) - 10), 'text-anchor': 'end' }, `F: ${fmt2(final)}`));
  etiquetasX(svg, m, alto, ancho, datos.etiquetas, (idx) => xs[idx]);

  return {
    svg, titulo: datos.titulo, descripcion: desc,
    leyenda: [
      { clase: 'barra', texto: 'Lo que tú pones (aportes)' },
      { clase: 'ingreso', texto: `Lo que gana el interés (${formatearNumero(pctInteres, { decimales: 1 })} % del total)` },
    ],
    interaccion: {
      m, ancho, alto, xs,
      detalle: (idx) => [
        `Periodo ${datos.etiquetas[idx]}`,
        `Aportes: ${fmt2(aportes[idx])}`,
        `Intereses: ${fmt2(intereses[idx])}`,
        `Total: ${fmt2(total[idx])}`,
      ],
    },
  };
}

// ======================================================================
// Vista 4 · Diagrama de flujo de caja (como en el cuaderno)
// Flechas hacia arriba: entra dinero. Hacia abajo: sale. Alturas esquemáticas.
// ======================================================================
function puntaDeFlecha(x, yPunta, haciaArriba, clase) {
  const d = 7;
  const base = haciaArriba ? yPunta + d * 1.6 : yPunta - d * 1.6;
  return el('polygon', { class: clase, points: `${x},${yPunta} ${x - d / 1.4},${base} ${x + d / 1.4},${base}` });
}

function dibujarFlujo(datos, ancho, alto, k) {
  const alturaDiagrama = Math.min(alto, ancho < 480 ? 280 : 330);
  const m = { l: 24, r: 24, t: 40, b: 46 };
  const ts = datos.etiquetas.map(Number);
  const vs = datos.valores;
  const roles = datos.roles ?? vs.map((v) => (v >= 0 ? 'P' : 'A'));
  const tMin = Math.min(0, ...ts);
  const tMax = Math.max(...ts);
  const desc = `${datos.titulo}. ${vs.length} flujos entre los periodos ${tMin} y ${tMax}. Hacia arriba entra dinero y hacia abajo sale. Las alturas son esquemáticas.`;
  const svg = crearMarco(ancho, alturaDiagrama, datos.titulo, desc);

  const x = escala(tMin, tMax || tMin + 1, m.l + 12, ancho - m.r - 12);
  const altoUtil = alturaDiagrama - m.t - m.b;
  const eje = m.t + altoUtil * 0.6;
  const largoArriba = altoUtil * 0.52;
  const largoAbajo = altoUtil * 0.34;
  const muchos = vs.length > MAX_BARRAS;

  // Periodos de diferimiento: franja sombreada de 0 a k
  if (k > 0) {
    svg.append(el('rect', { class: 'g-diferido', x: x(0), y: m.t - 14, width: Math.max(0, x(k) - x(0)), height: altoUtil + 14 }));
    svg.append(el('text', { class: 'g-texto g-texto-suave', x: (x(0) + x(k)) / 2, y: eje + largoAbajo * 0.6, 'text-anchor': 'middle' }, `diferido (k = ${k})`));
  }

  // Flechas
  const etiquetarTodos = vs.length <= 12;
  const gruposPorT = new Map();
  vs.forEach((v, idx) => {
    const sube = v >= 0;
    const clase = sube ? 'g-ingreso' : 'g-egreso';
    const px = x(ts[idx]);
    const punta = sube ? eje - largoArriba : eje + largoAbajo;
    svg.append(el('line', { class: clase, x1: px, x2: px, y1: eje, y2: sube ? punta + 6 : punta - 6, 'stroke-width': muchos ? 1 : 2.5 }));
    if (!muchos) svg.append(puntaDeFlecha(px, punta, sube, clase));

    const esExtremo = idx === 0 || idx === vs.length - 1;
    if (roles[idx] !== 'A' || etiquetarTodos || (esExtremo && !muchos)) {
      const rol = roles[idx];
      const texto = roles[idx] === 'A' ? 'A' : `${rol} = ${fmt0(Math.abs(v))}`;
      svg.append(el('text', {
        class: 'g-texto g-texto-fuerte',
        x: Math.min(Math.max(px, m.l + 30), ancho - m.r - 30),
        y: sube ? punta - 8 : punta + 18, 'text-anchor': 'middle',
      }, texto));
    }
    const g = gruposPorT.get(ts[idx]) ?? [];
    g.push({ rol: roles[idx], monto: v });
    gruposPorT.set(ts[idx], g);
  });

  // Se dibuja al final para que los números queden por encima de las flechas
  // Eje del tiempo con marcas
  svg.append(el('line', { class: 'g-eje', x1: m.l, x2: ancho - m.r + 6, y1: eje, y2: eje }));
  svg.append(el('polygon', { class: 'g-egreso', points: `${ancho - m.r + 10},${eje} ${ancho - m.r + 2},${eje - 4} ${ancho - m.r + 2},${eje + 4}` }));
  const paso = Math.max(1, Math.ceil((tMax - tMin) / 12));
  for (let t = tMin; t <= tMax; t += paso) {
    svg.append(el('line', { class: 'g-eje', x1: x(t), x2: x(t), y1: eje - 4, y2: eje + 4 }));
    svg.append(el('text', { class: 'g-texto g-texto-suave g-texto-halo', x: x(t), y: eje + 18, 'text-anchor': 'middle' }, String(t)));
  }
  svg.append(el('text', { class: 'g-texto g-texto-suave', x: (m.l + ancho - m.r) / 2, y: alturaDiagrama - 8, 'text-anchor': 'middle' }, 'Tiempo (periodos)'));

  const grupos = [...gruposPorT.entries()].sort((a, b) => a[0] - b[0]);
  const valorA = vs.find((_, idx) => roles[idx] === 'A');
  return {
    svg, titulo: datos.titulo, descripcion: desc,
    leyenda: [
      { clase: 'ingreso', texto: 'Flecha hacia arriba: entra dinero' },
      { clase: 'egreso', texto: `Flecha hacia abajo: sale dinero${valorA != null ? ` (A = ${fmt2(Math.abs(valorA))})` : ''}` },
      { clase: 'diferido', texto: 'Alturas esquemáticas, no a escala' },
    ],
    interaccion: {
      m: { ...m, t: m.t - 14, b: m.b }, ancho, alto: alturaDiagrama,
      xs: grupos.map(([t]) => x(t)),
      detalle: (idx) => {
        const [t, items] = grupos[idx];
        return [`Instante ${t}`, ...items.map((it) => `${it.rol}: ${signo(it.monto)}${fmt2(Math.abs(it.monto))}`)];
      },
    },
  };
}

// ======================================================================
// Estado vacío: anillos concéntricos (la firma visual)
// ======================================================================
export function dibujarVacio(contenedor, mensaje = 'Tu gráfica aparecerá aquí.', sub = 'Calcula para verla.') {
  const svg = crearMarco(400, 300, 'Gráfica vacía', mensaje);
  [120, 92, 66, 42].forEach((r) => svg.append(el('circle', { class: 'g-anillo', cx: 200, cy: 130, r })));
  svg.append(el('circle', { class: 'g-anillo-acento', cx: 200, cy: 130, r: 18 }));
  svg.append(el('text', { class: 'g-vacio-texto', x: 200, y: 274 }, mensaje));
  svg.append(el('text', { class: 'g-vacio-sub', x: 200, y: 294 }, sub));
  contenedor.replaceChildren(svg);
}

// ======================================================================
// Interacción: guía vertical + globo con los datos (mouse, toque y teclado)
// ======================================================================
function activarInteraccion(contenedor, hecho) {
  const { svg, interaccion: it } = hecho;
  const { m, ancho, alto, xs, detalle } = it;
  const guia = el('line', { class: 'g-guia', x1: 0, x2: 0, y1: m.t, y2: alto - m.b, visibility: 'hidden' });
  const captura = el('rect', { class: 'g-captura', x: 0, y: 0, width: ancho, height: alto });
  svg.append(guia, captura);

  const globo = document.createElement('div');
  globo.className = 'g-tooltip';
  globo.hidden = true;
  globo.setAttribute('role', 'status');
  contenedor.append(globo);

  let actual = -1;
  const mostrar = (idx) => {
    actual = Math.max(0, Math.min(xs.length - 1, idx));
    guia.setAttribute('x1', xs[actual]);
    guia.setAttribute('x2', xs[actual]);
    guia.setAttribute('visibility', 'visible');
    const [primera, ...resto] = detalle(actual);
    globo.innerHTML = `<strong>${primera}</strong>${resto.map((l) => `<span>${l}</span>`).join('')}`;
    globo.hidden = false;
    const anchoVisible = svg.getBoundingClientRect().width || ancho;
    const izq = (xs[actual] / ancho) * anchoVisible;
    globo.style.left = `${izq}px`;
    globo.classList.toggle('g-tooltip-izq', izq > anchoVisible * 0.55);
  };
  const ocultar = () => {
    actual = -1;
    guia.setAttribute('visibility', 'hidden');
    globo.hidden = true;
  };
  const cercano = (clientX) => {
    const r = svg.getBoundingClientRect();
    const px = ((clientX - r.left) * ancho) / (r.width || ancho);
    let mejor = 0;
    let distancia = Infinity;
    xs.forEach((xx, idx) => { const d = Math.abs(xx - px); if (d < distancia) { distancia = d; mejor = idx; } });
    return mejor;
  };

  captura.addEventListener('pointermove', (ev) => mostrar(cercano(ev.clientX)));
  captura.addEventListener('pointerdown', (ev) => mostrar(cercano(ev.clientX)));
  captura.addEventListener('pointerleave', ocultar);

  // Teclado: Tab entra en la gráfica, ← → recorren los puntos, Esc cierra
  svg.setAttribute('tabindex', '0');
  svg.setAttribute('aria-describedby', svg.querySelector('desc').id);
  svg.addEventListener('keydown', (ev) => {
    if (ev.key === 'ArrowRight') { ev.preventDefault(); mostrar(actual < 0 ? 0 : actual + 1); }
    else if (ev.key === 'ArrowLeft') { ev.preventDefault(); mostrar(actual < 0 ? xs.length - 1 : actual - 1); }
    else if (ev.key === 'Escape') ocultar();
  });
  svg.addEventListener('blur', ocultar);
}

/**
 * vista: 'saldo' | 'composicion' | 'aportes' | 'flujo'
 * opciones: { perspectiva: 'ahorrador'|'deudor', k: periodos de diferimiento }
 * Devuelve { titulo, descripcion, leyenda } o null si esa vista no tiene datos.
 */
export function dibujarGrafica(contenedor, vista, graficas, { perspectiva = 'deudor', k = 0 } = {}) {
  const ancho = Math.max(300, Math.round(contenedor.clientWidth || 560));
  const alto = ancho < 480 ? 300 : 380;
  let hecho = null;

  if (vista === 'saldo') {
    const datos = perspectiva === 'ahorrador' ? graficas.saldoFondo : graficas.saldoDeuda;
    if (datos) hecho = dibujarSaldo(datos, ancho, alto, perspectiva);
  } else if (vista === 'composicion') {
    if (graficas.composicionPago) hecho = dibujarComposicion(graficas.composicionPago, ancho, alto);
  } else if (vista === 'aportes') {
    if (graficas.aportesIntereses) hecho = dibujarAportes(graficas.aportesIntereses, ancho, alto);
  } else if (vista === 'flujo') {
    if (graficas.flujoCaja) hecho = dibujarFlujo(graficas.flujoCaja, ancho, alto, k);
  }
  if (!hecho) return null;
  contenedor.replaceChildren(hecho.svg);
  activarInteraccion(contenedor, hecho);
  return { titulo: hecho.titulo, descripcion: hecho.descripcion, leyenda: hecho.leyenda };
}
