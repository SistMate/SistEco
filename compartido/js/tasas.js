// Conversión de tasas. Todas las tasas internas son DECIMALES (8 % = 0.08).

// Nominal anual j capitalizada m veces al año -> efectiva anual.
export function nominalAEfectivaAnual(j, m) {
  return Math.pow(1 + j / m, m) - 1;
}

// Efectiva anual -> nominal anual capitalizada m veces al año.
export function efectivaAnualANominal(ie, m) {
  return m * (Math.pow(1 + ie, 1 / m) - 1);
}

// Efectiva anual -> efectiva por periodo (p periodos al año).
export function efectivaAnualAPeriodo(ie, periodosAnio) {
  return Math.pow(1 + ie, 1 / periodosAnio) - 1;
}

// Efectiva por periodo -> efectiva anual.
export function efectivaPeriodoAAnual(i, periodosAnio) {
  return Math.pow(1 + i, periodosAnio) - 1;
}

/**
 * Obtiene la tasa efectiva POR PERIODO DE PAGO a partir de lo que dice el enunciado.
 *
 * tasa = {
 *   valor: 0.08,                       // decimal
 *   tipo: 'efectiva' | 'nominal',
 *   base: 'periodo' | 'anual',         // solo efectiva: 'periodo' = ya viene por periodo de pago
 *   capitalizacionesAnio: 12           // solo nominal (m)
 * }
 * pagosPorAnio: cuántos pagos hay al año (1 anual, 2 semestral, 4 trimestral, 12 mensual)
 */
export function tasaPorPeriodoDePago(tasa, pagosPorAnio = 1) {
  const { valor, tipo = 'efectiva', base = 'periodo', capitalizacionesAnio = 1 } = tasa;
  if (tipo === 'nominal') {
    const ie = nominalAEfectivaAnual(valor, capitalizacionesAnio);
    return efectivaAnualAPeriodo(ie, pagosPorAnio);
  }
  if (base === 'anual') return efectivaAnualAPeriodo(valor, pagosPorAnio);
  return valor;
}
