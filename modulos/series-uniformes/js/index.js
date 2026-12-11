// API pública del módulo "Series uniformes".
// La interfaz SOLO necesita esta función: calcular(entradaCruda).

import { validarEntrada } from './core/validar.js';
import { resolver } from './core/modelo.js';
import { tablaAmortizacion, tablaAcumulacion, flujoDeCaja } from './core/tablas.js';
import { generarPasos } from './core/pasos.js';
import { generarDesarrollo } from './core/desarrollo.js';
import { datosGraficas } from './core/graficas.js';
import { ErrorEconomico } from '../../../compartido/js/errores.js';
import { formatearNumero, formatearPorcentaje } from '../../../compartido/js/formato.js';

export { validarEntrada, datosRequeridos } from './core/validar.js';
export { formatearNumero, formatearPorcentaje, parsearNumero } from '../../../compartido/js/formato.js';

/**
 * @returns {{ok:false, errores:{campo:string,mensaje:string}[]}
 *         | {ok:true, entrada, resultado, tasa, resumen, pasos, flujoCaja,
 *            tablas, graficas, advertencias}}
 */
export function calcular(cruda) {
  const validacion = validarEntrada(cruda);
  if (!validacion.ok) return { ok: false, errores: validacion.errores };

  const datos = validacion.datos;
  let resultado;
  try {
    resultado = resolver(datos);
  } catch (e) {
    if (e instanceof ErrorEconomico) {
      return { ok: false, errores: [{ campo: e.campo ?? 'general', mensaje: e.message }] };
    }
    throw e;
  }

  const { incognita, dado, tipo, k, pagosPorAnio, tasaInfo } = datos;
  const { A, P, F, i, n } = resultado;
  const advertencias = [];

  // Tasas equivalentes (útil mostrarlas, sobre todo cuando la incógnita es i)
  const efectivaAnual = Math.pow(1 + i, pagosPorAnio) - 1;
  const tasa = {
    porPeriodo: i,
    efectivaAnual,
    nominalAnual: i * pagosPorAnio, // capitalizada en cada periodo de pago
    pagosPorAnio,
  };

  // 'ahorrador': deposita A y al final tiene F. 'deudor': recibe P y paga con A.
  const perspectiva = (incognita === 'F' || (incognita !== 'P' && dado === 'F')) ? 'ahorrador' : 'deudor';

  // Tablas y gráficas solo si n es entero
  const nEsEntero = Number.isInteger(n);
  let tablas = null;
  let flujo = null;
  let totales = null;
  if (nEsEntero) {
    const amortizacion = tablaAmortizacion({ P, A, i, n, tipo, k });
    const acumulacion = tablaAcumulacion({ A, i, n, tipo, k });
    tablas = { amortizacion, acumulacion };
    flujo = flujoDeCaja({ P, A, F, n, tipo, k, perspectiva });
    tablas.perspectiva = perspectiva;
    // Cuánto sale del bolsillo en total y cuánto es interés
    const aportado = A * n;
    totales = perspectiva === 'ahorrador'
      ? { perspectiva, aportado, interes: F - aportado, final: F }
      : { perspectiva, aportado, interes: aportado - P, final: P };
  } else {
    advertencias.push(
      `n = ${formatearNumero(n, { decimales: 4 })} no es entero: no se generan tablas. Se necesitarían ${Math.ceil(n)} pagos (el último menor).`
    );
  }

  return {
    ok: true,
    entrada: datos,
    resultado: { ...resultado, nEntero: Math.ceil(n) },
    tasa,
    resumen: construirResumen(incognita, resultado),
    pasos: generarPasos({ datos, resultado, tasaInfo }),
    desarrollo: generarDesarrollo({ datos, resultado, perspectiva }),
    perspectiva,
    totales,
    flujoCaja: flujo,
    tablas,
    graficas: tablas ? datosGraficas({ ...tablas, flujo }) : {},
    advertencias,
  };
}

function construirResumen(incognita, r) {
  const m = (x) => formatearNumero(x, { decimales: 2 });
  switch (incognita) {
    case 'F': return `F = ${m(r.F)}`;
    case 'P': return `P = ${m(r.P)}`;
    case 'A': return `A = ${m(r.A)}`;
    case 'n': return `n = ${formatearNumero(r.n, { decimales: 2 })} periodos`;
    case 'i': return `i = ${formatearPorcentaje(r.i, 4)} por periodo`;
    default: return '';
  }
}
