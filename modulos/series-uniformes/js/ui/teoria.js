// Página de teoría: dibuja las fórmulas (KaTeX), los esquemas, la tabla de interés
// y calcula los ejemplos con la MISMA lógica de la calculadora (calcular()).

import { calcular, formatearNumero } from '../index.js';
import { dibujarFormulas, cuandoKatexListo } from '../../../../compartido/js/matematica.js';

const $$ = (sel, raiz = document) => [...raiz.querySelectorAll(sel)];
const NS = 'http://www.w3.org/2000/svg';
const m2 = (x) => formatearNumero(x, { decimales: 2 });

function el(nombre, atributos = {}, texto) {
  const nodo = document.createElementNS(NS, nombre);
  for (const [k, v] of Object.entries(atributos)) nodo.setAttribute(k, String(v));
  if (texto != null) nodo.textContent = texto;
  return nodo;
}

// ---------- Fórmulas ----------
dibujarFormulas(document);
cuandoKatexListo(() => dibujarFormulas(document));

// ---------- Tabla: interés simple frente a compuesto ----------
for (const caja of $$('[data-tabla-interes]')) {
  const p = Number(caja.dataset.p);
  const i = Number(caja.dataset.i) / 100;
  const anios = Number(caja.dataset.anios);
  const filas = [];
  for (let t = 1; t <= anios; t++) {
    const simple = p * (1 + i * t);
    const compuesto = p * Math.pow(1 + i, t);
    filas.push(`<tr><td>${t}</td><td>${m2(simple)}</td><td>${m2(compuesto)}</td><td>${m2(compuesto - simple)}</td></tr>`);
  }
  caja.innerHTML = `<div class="tabla-scroll"><table class="tabla-datos">
    <thead><tr><th scope="col">Año</th><th scope="col">Con interés simple</th><th scope="col">Con interés compuesto</th><th scope="col">Diferencia</th></tr></thead>
    <tbody>${filas.join('')}</tbody></table></div>`;
}

// ---------- Esquemas de flujo de caja ----------
const ESQUEMAS = {
  fa: { marcas: ['0', '1', '2', '3', '…', 'n'], abajo: [1, 2, 3, 5], puntos: [4], arriba: { slot: 5, texto: 'F = ?' } },
  pa: { marcas: ['0', '1', '2', '3', '…', 'n'], abajo: [1, 2, 3, 5], puntos: [4], arriba: { slot: 0, texto: 'P = ?' } },
  ant: { marcas: ['0', '1', '2', '…', 'n−1', 'n'], abajo: [0, 1, 2, 4], puntos: [3], arriba: { slot: 0, texto: 'P = ?' } },
  dif: { marcas: ['0', '1', '…', 'k', 'k+1', '…', 'k+n'], abajo: [4, 6], puntos: [5], arriba: { slot: 0, texto: 'P = ?' }, banda: [0, 3] },
};

function dibujarEsquema(caja, tipo) {
  const cfg = ESQUEMAS[tipo];
  if (!cfg) return;
  const W = 560;
  const H = 232;
  const margen = 34;
  const eje = 112;
  const slots = cfg.marcas.length;
  const x = (s) => margen + (s * (W - 2 * margen)) / (slots - 1);
  const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, 'aria-hidden': 'true' });

  if (cfg.banda) {
    const [a, b] = cfg.banda;
    svg.append(el('rect', { class: 'g-diferido', x: x(a), y: 34, width: x(b) - x(a), height: 138 }));
    svg.append(el('text', { class: 'g-texto g-texto-suave', x: (x(a) + x(b)) / 2, y: 160, 'text-anchor': 'middle' }, 'k periodos sin pagar'));
  }

  svg.append(el('line', { class: 'g-eje', x1: margen - 10, x2: W - margen + 12, y1: eje, y2: eje }));
  svg.append(el('polygon', { class: 'g-egreso', points: `${W - margen + 18},${eje} ${W - margen + 10},${eje - 4} ${W - margen + 10},${eje + 4}` }));

  const cabeza = (px, py, arriba, clase) => {
    const base = arriba ? py + 11 : py - 11;
    return el('polygon', { class: clase, points: `${px},${py} ${px - 5.5},${base} ${px + 5.5},${base}` });
  };

  for (const s of cfg.abajo) {
    svg.append(el('line', { class: 'g-egreso', x1: x(s), x2: x(s), y1: eje, y2: eje + 50, 'stroke-width': 2.5 }));
    svg.append(cabeza(x(s), eje + 58, false, 'g-egreso'));
    svg.append(el('text', { class: 'g-texto g-texto-fuerte', x: x(s), y: eje + 80, 'text-anchor': 'middle' }, 'A'));
  }
  const { slot, texto } = cfg.arriba;
  svg.append(el('line', { class: 'g-ingreso', x1: x(slot), x2: x(slot), y1: eje, y2: eje - 62, 'stroke-width': 2.5 }));
  svg.append(cabeza(x(slot), eje - 70, true, 'g-ingreso'));
  svg.append(el('text', { class: 'g-texto g-texto-fuerte', x: Math.min(Math.max(x(slot), 40), W - 40), y: eje - 80, 'text-anchor': 'middle' }, texto));

  for (const s of cfg.puntos) svg.append(el('text', { class: 'g-texto g-texto-suave', x: x(s), y: eje + 52, 'text-anchor': 'middle' }, '···'));
  cfg.marcas.forEach((marca, s) => {
    svg.append(el('line', { class: 'g-eje', x1: x(s), x2: x(s), y1: eje - 4, y2: eje + 4 }));
    svg.append(el('text', { class: 'g-texto g-texto-suave g-texto-halo', x: x(s), y: eje + 20, 'text-anchor': 'middle' }, marca));
  });
  svg.append(el('text', { class: 'g-texto g-texto-suave', x: W / 2, y: H - 6, 'text-anchor': 'middle' }, 'Tiempo (periodos)'));
  caja.replaceChildren(svg);
}
for (const caja of $$('[data-esquema]')) dibujarEsquema(caja, caja.dataset.esquema);

// ---------- Ejemplos: se calculan con la lógica real ----------
function crudoDesdeConsulta(consulta) {
  const crudo = { tasa: {} };
  for (const [k, v] of new URLSearchParams(consulta)) {
    if (k.startsWith('tasa.')) crudo.tasa[k.slice(5)] = v;
    else crudo[k] = v;
  }
  return crudo;
}

for (const tarjeta of $$('.ejemplo[data-query]')) {
  const consulta = tarjeta.dataset.query;
  const r = calcular(crudoDesdeConsulta(consulta));
  const salida = $$('.ejemplo-resultado', tarjeta)[0];
  if (salida) {
    if (r.ok) {
      const extra = r.entrada.incognita === 'n' && !Number.isInteger(r.resultado.n)
        ? ` → se necesitan ${r.resultado.nEntero} pagos` : '';
      salida.innerHTML = `<span class="etiqueta-res">Resultado</span> <strong>${r.resumen}</strong>${extra}`;
    } else {
      salida.textContent = r.errores.map((e) => e.mensaje).join(' ');
    }
  }
  const enlace = $$('a[data-probar]', tarjeta)[0];
  if (enlace) enlace.href = `index.html?${consulta}#calculadora`;
}

// ---------- Índice: marca la sección que se está leyendo ----------
const enlacesToc = new Map($$('.toc a').map((a) => [a.getAttribute('href').slice(1), a]));
if ('IntersectionObserver' in window) {
  const observador = new IntersectionObserver((entradas) => {
    for (const e of entradas) {
      if (!e.isIntersecting) continue;
      for (const a of enlacesToc.values()) a.removeAttribute('aria-current');
      enlacesToc.get(e.target.id)?.setAttribute('aria-current', 'true');
    }
  }, { rootMargin: '-20% 0px -65% 0px' });
  for (const id of enlacesToc.keys()) {
    const seccion = document.getElementById(id);
    if (seccion) observador.observe(seccion);
  }
}
