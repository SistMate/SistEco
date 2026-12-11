// Convierte lo que escribió la persona (texto) en números limpios, o lista de errores por campo.
//
// Entrada cruda:
// {
//   incognita: 'F' | 'P' | 'A' | 'n' | 'i',
//   dado: 'P' | 'F',            // solo si la incógnita es A, n o i
//   tipo: 'ordinaria' | 'anticipada',
//   k: '0',                     // periodos de diferimiento
//   pagosPorAnio: '1',          // 1 anual, 2 semestral, 4 trimestral, 12 mensual
//   A, P, F, n: texto o número,
//   tasa: { valor: '8',         // EN PORCENTAJE (8 = 8 %)
//           tipo: 'efectiva' | 'nominal',
//           base: 'periodo' | 'anual',          // solo efectiva
//           capitalizacionesAnio: '12' }        // solo nominal
// }

import { parsearNumero } from '../../../../compartido/js/formato.js';
import { tasaPorPeriodoDePago } from '../../../../compartido/js/tasas.js';

export const INCOGNITAS = ['F', 'P', 'A', 'n', 'i'];
const MAX_PERIODOS = 1200;

const NOMBRES = {
  A: 'el pago uniforme A',
  P: 'el valor presente P',
  F: 'el valor futuro F',
  n: 'el número de periodos n',
  i: 'la tasa de interés',
};

// Qué datos pide cada incógnita.
export function datosRequeridos(incognita, dado) {
  switch (incognita) {
    case 'F': return ['A', 'i', 'n'];
    case 'P': return ['A', 'i', 'n'];
    case 'A': return [dado, 'i', 'n'];
    case 'n': return ['A', 'i', dado];
    case 'i': return ['A', 'n', dado];
    default: return [];
  }
}

export function validarEntrada(cruda = {}) {
  const errores = [];
  const err = (campo, mensaje) => errores.push({ campo, mensaje });

  const incognita = cruda.incognita;
  if (!INCOGNITAS.includes(incognita)) {
    err('incognita', 'Elige qué quieres calcular (F, P, A, n o i).');
    return { ok: false, errores };
  }

  const tipo = cruda.tipo === 'anticipada' ? 'anticipada' : 'ordinaria';
  let dado = cruda.dado;
  if (['A', 'n', 'i'].includes(incognita) && dado !== 'P' && dado !== 'F') {
    err('dado', 'Indica si conoces P (valor presente) o F (valor futuro).');
  }
  if (!['A', 'n', 'i'].includes(incognita)) dado = undefined;

  // Periodos de diferimiento
  let k = 0;
  if (cruda.k !== undefined && cruda.k !== '' && cruda.k !== null) {
    k = parsearNumero(cruda.k);
    if (!Number.isInteger(k) || k < 0) { err('k', 'El diferimiento k debe ser un entero mayor o igual a 0.'); k = 0; }
  }
  if (tipo === 'anticipada' && k > 0) {
    err('k', 'Una serie anticipada no puede ser diferida: usa k = 0 o cambia a serie ordinaria.');
  }

  // Pagos por año
  let pagosPorAnio = 1;
  if (cruda.pagosPorAnio !== undefined && cruda.pagosPorAnio !== '') {
    pagosPorAnio = parsearNumero(cruda.pagosPorAnio);
    if (!(pagosPorAnio > 0)) { err('pagosPorAnio', 'Los pagos por año deben ser un número mayor que 0.'); pagosPorAnio = 1; }
  }

  // Montos y n
  const requeridos = datosRequeridos(incognita, dado);
  const datos = {};
  for (const campo of ['A', 'P', 'F', 'n']) {
    if (!requeridos.includes(campo)) continue;
    const v = parsearNumero(cruda[campo], { puntoEsMiles: campo !== 'n' });
    if (Number.isNaN(v)) { err(campo, `Escribe ${NOMBRES[campo]} (solo números).`); continue; }
    if (v <= 0) { err(campo, `${capitalizar(NOMBRES[campo])} debe ser mayor que 0.`); continue; }
    datos[campo] = v;
  }
  if (datos.n !== undefined && incognita !== 'n') {
    if (!Number.isInteger(datos.n)) err('n', 'El número de periodos n debe ser un entero.');
    else if (datos.n + k > MAX_PERIODOS) err('n', `Máximo ${MAX_PERIODOS} periodos en total (n + k).`);
  }

  // Tasa
  let tasaInfo = null;
  if (requeridos.includes('i')) {
    const t = cruda.tasa ?? {};
    const pct = parsearNumero(t.valor);
    const tipoTasa = t.tipo === 'nominal' ? 'nominal' : 'efectiva';
    const base = t.base === 'anual' ? 'anual' : 'periodo';
    let m = 1;
    if (Number.isNaN(pct)) err('tasa', 'Escribe la tasa de interés (en %).');
    else if (pct < 0) err('tasa', 'La tasa no puede ser negativa.');
    else if (pct > 10000) err('tasa', 'La tasa es demasiado grande; revisa el valor.');
    if (tipoTasa === 'nominal') {
      m = parsearNumero(t.capitalizacionesAnio);
      if (!(m > 0)) { err('tasa', 'Indica cuántas veces al año se capitaliza la tasa nominal.'); m = 1; }
    }
    if (!Number.isNaN(pct) && pct >= 0) {
      tasaInfo = { valorPct: pct, tipo: tipoTasa, base, capitalizacionesAnio: m };
      datos.i = tasaPorPeriodoDePago(
        { valor: pct / 100, tipo: tipoTasa, base, capitalizacionesAnio: m },
        pagosPorAnio
      );
    }
  }

  if (errores.length) return { ok: false, errores };
  return {
    ok: true,
    errores: [],
    datos: { incognita, dado, tipo, k, pagosPorAnio, tasaInfo, ...datos },
  };
}

function capitalizar(s) {
  return s.charAt(0).toUpperCase() + s.slice(1);
}
