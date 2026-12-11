// Presentación: conecta los eventos del formulario con la gráfica, el desarrollo, los totales y las pestañas.
// No calcula nada financiero: todo viene de calcular() vía event.detail.

import { iniciar } from './controlador.js';
import { formatearNumero, formatearPorcentaje } from '../index.js';
import { dibujarGrafica, dibujarVacio } from './graficas-svg.js';
import { texHTML, cuandoKatexListo } from '../../../../compartido/js/matematica.js';

iniciar(document);

const $ = (sel, raiz = document) => raiz.querySelector(sel);
const $$ = (sel, raiz = document) => [...raiz.querySelectorAll(sel)];

const form = $('[data-serie="form"]');
const cont = $('[data-ui="grafica"]');
const leyenda = $('[data-ui="leyenda"]');
const valores = $('[data-ui="valores"]');
const totales = $('[data-ui="totales"]');
const botonesVista = $$('[data-vista]');
const botonesTabla = $$('[data-tabla]');

const estado = { ultimo: null, vista: 'saldo', tabla: 'amortizacion' };
const reducirMovimiento = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const m2 = (x) => formatearNumero(x, { decimales: 2 });
const escapar = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// ---------- Gráfica principal ----------
function pintarLeyenda(destino, items = []) {
  destino.innerHTML = items
    .map((i) => `<span class="item"><span class="muestra muestra-${i.clase}" aria-hidden="true"></span>${i.texto}</span>`)
    .join('');
}

function marcarPulsados(botones, atributo, activo) {
  for (const b of botones) b.setAttribute('aria-pressed', String(b.dataset[atributo] === activo));
}

function pintarGrafica() {
  const r = estado.ultimo;
  const titulo = $('[data-ui="grafica-titulo"]');
  if (!r) {
    titulo.textContent = '';
    dibujarVacio(cont);
    pintarLeyenda(leyenda);
    return;
  }
  // Pestañas según el tipo de problema: "interés y abono" es de deudas; "aportes e intereses", de ahorro
  $('[data-vista="composicion"]').hidden = r.perspectiva !== 'deudor' || !r.graficas.composicionPago;
  $('[data-vista="aportes"]').hidden = r.perspectiva !== 'ahorrador' || !r.graficas.aportesIntereses;
  $('[data-vista="flujo"]').hidden = !r.graficas.flujoCaja;
  const oculta = $(`[data-vista="${estado.vista}"]`)?.hidden;
  if (oculta) estado.vista = 'saldo';
  marcarPulsados(botonesVista, 'vista', estado.vista);

  const dibujada = dibujarGrafica(cont, estado.vista, r.graficas, { perspectiva: r.perspectiva, k: r.entrada.k });
  if (!dibujada) {
    titulo.textContent = '';
    dibujarVacio(cont, 'Sin gráfica para este cálculo.', 'Con n no entero no hay periodos que graficar.');
    pintarLeyenda(leyenda);
    return;
  }
  titulo.textContent = dibujada.titulo;
  pintarLeyenda(leyenda, dibujada.leyenda);
}

for (const b of botonesVista) {
  b.addEventListener('click', () => {
    estado.vista = b.dataset.vista;
    marcarPulsados(botonesVista, 'vista', estado.vista);
    pintarGrafica();
  });
}

// ---------- Tablas (pestañas) ----------
function mostrarTabla(cual) {
  estado.tabla = cual;
  marcarPulsados(botonesTabla, 'tabla', cual);
  $('[data-serie="tabla-amortizacion"]').hidden = cual !== 'amortizacion';
  $('[data-serie="tabla-acumulacion"]').hidden = cual !== 'acumulacion';
}
for (const b of botonesTabla) b.addEventListener('click', () => mostrarTabla(b.dataset.tabla));

// ---------- Valores y totales ----------
function pintarValores(r) {
  const { A, P, F, i, n } = r.resultado;
  const buscado = r.entrada.incognita;
  const filas = [
    ['A', 'Pago uniforme', m2(A)],
    ['P', 'Valor presente', m2(P)],
    ['F', 'Valor futuro', m2(F)],
    ['n', 'Periodos', formatearNumero(n, { decimales: Number.isInteger(n) ? 0 : 4 })],
    ['i', 'Tasa por periodo', formatearPorcentaje(i, buscado === 'i' ? 4 : 2)],
  ];
  if (r.tasa.pagosPorAnio !== 1) filas.push(['ie', 'Efectiva anual', formatearPorcentaje(r.tasa.efectivaAnual, 2)]);
  valores.innerHTML = filas
    .map(([k, nombre, v]) => {
      const marca = k === buscado;
      return `<div${marca ? ' class="es-incognita"' : ''}><dt>${k} · ${nombre}${marca ? '<span class="buscado">buscado</span>' : ''}</dt><dd>${v}</dd></div>`;
    })
    .join('');
}

function pintarTotales(r) {
  const t = r.totales;
  if (!t) { totales.innerHTML = ''; return; }
  const ahorro = t.perspectiva === 'ahorrador';
  const base = ahorro ? t.final : t.aportado;
  const peso = base ? (t.interes / base) * 100 : 0;
  const filas = ahorro
    ? [['Pones tú', t.aportado], ['Gana el interés', t.interes], ['Tendrás al final (F)', t.final]]
    : [['Recibes hoy (P)', t.final], ['Pagarás en total', t.aportado], ['De eso, intereses', t.interes]];
  totales.innerHTML = filas
    .map(([k, v]) => `<div><dt>${k}</dt><dd>${m2(v)}</dd></div>`)
    .join('') + `<div><dt>${ahorro ? 'El interés es' : 'Los intereses son'}</dt><dd>${formatearNumero(peso, { decimales: 1 })} % ${ahorro ? 'del total' : 'de lo que pagas'}</dd></div>`;
}

// ---------- Desarrollo de la operación (LaTeX) ----------
function tablaHTML(tabla) {
  const th = tabla.encabezados.map((h) => `<th scope="col">${texHTML(h)}</th>`).join('');
  const filas = tabla.filas.map((f) => `<tr>${f.map((c) => `<td>${texHTML(c)}</td>`).join('')}</tr>`).join('');
  return `<div class="paso-tabla"><table><thead><tr>${th}</tr></thead><tbody>${filas}</tbody></table></div>`;
}

function pintarDesarrollo(r) {
  const lista = $('[data-serie="pasos"]');
  lista.innerHTML = r.desarrollo
    .map((p, idx) => {
      const cuerpo = [
        p.texto ? `<p class="paso-texto">${escapar(p.texto)}</p>` : '',
        p.diagrama ? '<div class="grafica grafica-paso" data-ui="grafica-paso"></div><p class="leyenda" data-ui="leyenda-paso"></p>' : '',
        (p.ecuaciones ?? []).map((e) => `<div class="ecuacion">${texHTML(e, true)}</div>`).join(''),
        p.tabla ? tablaHTML(p.tabla) : '',
      ].join('');
      return `<li class="paso${p.destacado ? ' paso-destacado' : ''}"><span class="paso-num" aria-hidden="true">${idx + 1}</span><div class="paso-cuerpo"><h3 class="paso-titulo">${escapar(p.titulo)}</h3>${cuerpo}</div></li>`;
    })
    .join('');
  pintarDiagramaDelPaso();
}

function pintarDiagramaDelPaso() {
  const caja = $('[data-ui="grafica-paso"]');
  const r = estado.ultimo;
  if (!caja || !r) return;
  const info = dibujarGrafica(caja, 'flujo', r.graficas, { perspectiva: r.perspectiva, k: r.entrada.k });
  const leyendaPaso = $('[data-ui="leyenda-paso"]');
  if (!info) {
    caja.innerHTML = '<p class="paso-texto">Sin diagrama: con n no entero no hay periodos que dibujar.</p>';
    if (leyendaPaso) leyendaPaso.innerHTML = '';
    return;
  }
  if (leyendaPaso) pintarLeyenda(leyendaPaso, info.leyenda);
}

// ---------- Eventos de la lógica ----------
function mostrarResultado(r) {
  estado.ultimo = r;
  // Espacios duros: el número del resultado no se parte en dos líneas
  const resumen = $('[data-serie="resumen"]');
  resumen.textContent = resumen.textContent.replace(/ /g, ' ');
  pintarValores(r);
  pintarTotales(r);
  pintarDesarrollo(r);
  mostrarTabla(r.perspectiva === 'ahorrador' ? 'acumulacion' : 'amortizacion');
  pintarGrafica();
}

form.addEventListener('serie:resultado', (ev) => {
  mostrarResultado(ev.detail);
  $('[data-ui="tarjeta-resultado"]').scrollIntoView({ behavior: reducirMovimiento ? 'auto' : 'smooth', block: 'nearest' });
});

form.addEventListener('serie:error', () => {
  // Evita mostrar un resultado viejo junto a un error nuevo
  estado.ultimo = null;
  $('[data-serie="resumen"]').textContent = '';
  $('[data-serie="advertencias"]').textContent = '';
  $('[data-serie="pasos"]').innerHTML = '';
  $('[data-serie="tabla-amortizacion"]').innerHTML = '';
  $('[data-serie="tabla-acumulacion"]').innerHTML = '';
  valores.innerHTML = '';
  totales.innerHTML = '';
  pintarGrafica();
  form.querySelector('[aria-invalid="true"]')?.focus();
});

// Si KaTeX termina de cargar después del primer cálculo, se vuelve a dibujar el desarrollo
cuandoKatexListo(() => { if (estado.ultimo) pintarDesarrollo(estado.ultimo); });

// Redibuja al cambiar el ancho para que los textos del SVG no se encojan en el celular
function observarAncho(elemento, repintar) {
  let ultimoAncho = 0;
  new ResizeObserver(() => {
    const ancho = elemento.clientWidth;
    if (Math.abs(ancho - ultimoAncho) < 4) return;
    ultimoAncho = ancho;
    requestAnimationFrame(repintar);
  }).observe(elemento);
}
observarAncho(cont, pintarGrafica);
observarAncho($('[data-serie="pasos"]'), pintarDiagramaDelPaso);

// ---------- Detalles del formulario ----------
function actualizarTasa() {
  const nominal = form.elements['tasa.tipo'].value === 'nominal';
  $('[data-subcampo="base"]').hidden = nominal;
  $('[data-subcampo="capitalizaciones"]').hidden = !nominal;
}
function actualizarTipoSerie() {
  const anticipada = form.elements.tipo.value === 'anticipada';
  $('[data-ui="campo-k"]').hidden = anticipada;
  if (anticipada) form.elements.k.value = '0'; // la serie anticipada no admite diferimiento
}
form.addEventListener('change', () => { actualizarTasa(); actualizarTipoSerie(); });
actualizarTasa();
actualizarTipoSerie();

function rellenar(valores) {
  for (const [nombre, valor] of Object.entries(valores)) {
    const campo = form.elements[nombre];
    if (campo instanceof HTMLElement) campo.value = valor;
  }
  form.dispatchEvent(new Event('change', { bubbles: true }));
}

// Ejemplo del apunte: A = 3 000, 9 %, 10 años -> F = 45 578,79
$('[data-ui="ejemplo"]').addEventListener('click', () => {
  rellenar({
    incognita: 'F', A: '3000', n: '10', 'tasa.valor': '9', 'tasa.tipo': 'efectiva',
    pagosPorAnio: '1', tipo: 'ordinaria', k: '0',
  });
  form.requestSubmit();
});

pintarGrafica();

// Enlaces de la teoría: index.html?incognita=P&A=100000&n=20&tasa.valor=8 rellena y calcula
const parametros = new URLSearchParams(location.search);
if ([...parametros.keys()].length) {
  rellenar(Object.fromEntries(parametros));
  form.requestSubmit();
}
