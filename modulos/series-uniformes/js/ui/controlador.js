// Controlador del formulario. NO define estilos ni estructura visual:
// solo busca elementos por atributos data-* y los conecta con la lógica.
//
// Contrato de HTML (ver docs/CONTRATO-UI.md):
//   <form data-serie="form">
//     <select|input name="incognita">, name="dado", name="tipo", name="k", name="pagosPorAnio"
//     <input name="A|P|F|n">, <input name="tasa.valor">, <select name="tasa.tipo">,
//     <select name="tasa.base">, <input name="tasa.capitalizacionesAnio">
//     [data-campo="A"] ... contenedores de cada campo (se muestran/ocultan según la incógnita)
//     [data-error-de="A"] ... lugar donde se escribe el mensaje de error de ese campo
//   </form>
//   [data-serie="resumen"], [data-serie="pasos"], [data-serie="tabla-amortizacion"],
//   [data-serie="tabla-acumulacion"], [data-serie="advertencias"], [data-serie="errores"]
//
// Además dispara el evento 'serie:resultado' (detail = respuesta de calcular) en el formulario,
// para que el código de las gráficas escuche ahí y dibuje.

import { calcular, datosRequeridos, formatearNumero } from '../index.js';

const $ = (raiz, sel) => raiz.querySelector(sel);
const $$ = (raiz, sel) => [...raiz.querySelectorAll(sel)];

export function leerFormulario(form) {
  const crudo = { tasa: {} };
  for (const el of $$(form, '[name]')) {
    if (el.type === 'radio' && !el.checked) continue;
    const [grupo, sub] = el.name.split('.');
    if (sub) crudo[grupo][sub] = el.value;
    else crudo[el.name] = el.value;
  }
  return crudo;
}

// Muestra solo los campos que la incógnita elegida necesita.
export function actualizarCamposVisibles(form) {
  const { incognita, dado } = leerFormulario(form);
  const pedidos = new Set(datosRequeridos(incognita, dado ?? 'P'));
  const mapa = { A: 'A', P: 'P', F: 'F', n: 'n', i: 'tasa' };
  for (const contenedor of $$(form, '[data-campo]')) {
    const campo = contenedor.dataset.campo;
    if (campo === 'dado') {
      contenedor.hidden = !['A', 'n', 'i'].includes(incognita);
      continue;
    }
    const clave = Object.keys(mapa).find((c) => mapa[c] === campo);
    if (!clave) continue; // incognita, tipo, k, pagosPorAnio: siempre visibles
    contenedor.hidden = !pedidos.has(clave);
  }
}

function limpiarErrores(raiz) {
  for (const el of $$(raiz, '[data-error-de]')) el.textContent = '';
  const general = $(raiz, '[data-serie="errores"]');
  if (general) general.textContent = '';
  for (const el of $$(raiz, '[aria-invalid="true"]')) el.removeAttribute('aria-invalid');
}

function mostrarErrores(raiz, form, errores) {
  const generales = [];
  for (const { campo, mensaje } of errores) {
    const lugar = $(raiz, `[data-error-de="${campo}"]`);
    if (lugar) {
      lugar.textContent = mensaje;
      const input = form.elements[campo] ?? form.elements[`${campo}.valor`];
      if (input) input.setAttribute('aria-invalid', 'true');
    } else generales.push(mensaje);
  }
  const caja = $(raiz, '[data-serie="errores"]');
  if (caja) caja.textContent = generales.join(' ');
}

const fmt = (x) => formatearNumero(x, { decimales: 2 });

function pintarTabla(contenedor, columnas, filas) {
  if (!contenedor) return;
  const th = columnas.map((c) => `<th>${c.titulo}</th>`).join('');
  const tr = filas
    .map((f) => `<tr>${columnas.map((c) => `<td>${c.valor(f)}</td>`).join('')}</tr>`)
    .join('');
  contenedor.innerHTML = `<table><thead><tr>${th}</tr></thead><tbody>${tr}</tbody></table>`;
}

function mostrarResultado(raiz, r) {
  const resumen = $(raiz, '[data-serie="resumen"]');
  if (resumen) resumen.textContent = r.resumen;

  const pasos = $(raiz, '[data-serie="pasos"]');
  if (pasos) {
    pasos.innerHTML = r.pasos
      .map((p, idx) => `<li><strong>${idx + 1}. ${p.titulo}</strong>${p.lineas.map((l) => `<div>${l}</div>`).join('')}</li>`)
      .join('');
  }

  const adv = $(raiz, '[data-serie="advertencias"]');
  if (adv) adv.textContent = r.advertencias.join(' ');

  pintarTabla($(raiz, '[data-serie="tabla-amortizacion"]'), [
    { titulo: 'Periodo', valor: (f) => f.periodo },
    { titulo: 'Saldo inicial', valor: (f) => fmt(f.saldoInicial) },
    { titulo: 'Pago', valor: (f) => fmt(f.pago) },
    { titulo: 'Interés', valor: (f) => fmt(f.interes) },
    { titulo: 'Abono', valor: (f) => fmt(f.abono) },
    { titulo: 'Saldo final', valor: (f) => fmt(f.saldoFinal) },
  ], r.tablas?.amortizacion ?? []);

  pintarTabla($(raiz, '[data-serie="tabla-acumulacion"]'), [
    { titulo: 'Periodo', valor: (f) => f.periodo },
    { titulo: 'Saldo inicial', valor: (f) => fmt(f.saldoInicial) },
    { titulo: 'Depósito', valor: (f) => fmt(f.deposito) },
    { titulo: 'Interés', valor: (f) => fmt(f.interes) },
    { titulo: 'Saldo final', valor: (f) => fmt(f.saldoFinal) },
  ], r.tablas?.acumulacion ?? []);
}

export function iniciar(raiz = document) {
  const form = $(raiz, '[data-serie="form"]');
  if (!form) return;

  const recalcularVisibilidad = () => actualizarCamposVisibles(form);
  form.addEventListener('change', recalcularVisibilidad);
  recalcularVisibilidad();

  form.addEventListener('submit', (ev) => {
    ev.preventDefault();
    limpiarErrores(raiz);
    const respuesta = calcular(leerFormulario(form));
    if (!respuesta.ok) {
      mostrarErrores(raiz, form, respuesta.errores);
      form.dispatchEvent(new CustomEvent('serie:error', { detail: respuesta }));
      return;
    }
    mostrarResultado(raiz, respuesta);
    form.dispatchEvent(new CustomEvent('serie:resultado', { detail: respuesta }));
  });
}
