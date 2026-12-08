import type { Resultado } from "@amortizacion/contratos";

/**
 * Ej. 1 del libro (PRICE): $15 000, 15 % efectiva anual, 10 cuotas semestrales.
 * SOLO PARA VER LA PANTALLA. Cuando se conecte al motor, este archivo se deja de usar.
 */
export const enunciadoEjemplo =
  "Una persona consigue un préstamo de $15 000 a pagar en 10 cuotas semestrales iguales a una tasa de interés efectiva del 15 % anual. Calcular: a) la tasa semestral; b) el valor de las cuotas; c) qué proporción de la primera cuota es amortización a capital y cuál es interés; d) el interés total pagado.";

export const resultadoEjemplo: Resultado = {
  sistema: "PRICE",
  ejercicio: {
    monto: 15000,
    tasa: { valor: 15, tipo: "Efectiva", periodo: "Anual" },
    pagos: { cuotas: 10, frecuencia: "Semestral" },
    sistema: "PRICE",
    gracia: 0,
    supuestos: ["«Cuotas iguales» se tomó como sistema PRICE."],
  },
  metricas: {
    monto: "$ 15000.00",
    cuota: "$ 2159.22",
    tasaPeriodica: "7.2381",
    interesTotal: "$ 6592.24",
    totalPagado: "$ 21592.24",
    composicionPrimeraCuota: { interes: "$ 1085.71", capital: "$ 1073.52" },
  },
  pasos: [
    {
      id: "tasa-periodica",
      titulo: "a) Tasa semestral",
      formula: "i_s = (1 + i_a)^(1/m) − 1",
      datos: ["i_a = 0,15 (efectiva anual)", "m = 2 semestres por año"],
      reemplazo: "i_s = (1 + 0,15)^(1/2) − 1",
      resultado: "i_s = 0,072381 = 7,2381 %",
    },
    {
      id: "cuota",
      titulo: "b) Valor de la cuota",
      formula: "A = P · i / [1 − (1 + i)^(−n)]",
      datos: ["P = 15 000", "i = 0,072381 (inciso a)", "n = 10"],
      reemplazo: "A = 15 000 · 0,072381 / [1 − (1,072381)^(−10)]",
      resultado: "A = $ 2 159,22",
    },
    {
      id: "composicion-primer-pago",
      titulo: "c) Interés y capital de la 1.ª cuota",
      formula: "I₁ = P · i      K₁ = A − I₁",
      datos: ["P = 15 000", "i = 0,072381", "A = 2 159,22"],
      reemplazo: "I₁ = 15 000 · 0,072381 = 1 085,71      K₁ = 2 159,22 − 1 085,71 = 1 073,52",
      resultado: "Interés $ 1 085,71 (50,28 %) · Capital $ 1 073,52 (49,72 %)",
    },
    {
      id: "interes-total",
      titulo: "d) Interés total pagado",
      formula: "I_total = n · A − P",
      datos: ["n = 10", "A = 2 159,22", "P = 15 000"],
      reemplazo: "I_total = 10 · 2 159,22 − 15 000",
      resultado: "I_total = $ 6 592,24",
    },
  ],
  tabla: [
    { periodo: 1, saldoInicial: "$ 15000.00", interes: "$ 1085.71", amortizacion: "$ 1073.52", cuota: "$ 2159.22", saldoFinal: "$ 13926.48" },
    { periodo: 2, saldoInicial: "$ 13926.48", interes: "$ 1008.01", amortizacion: "$ 1151.22", cuota: "$ 2159.22", saldoFinal: "$ 12775.27" },
    { periodo: 3, saldoInicial: "$ 12775.27", interes: "$ 924.68", amortizacion: "$ 1234.54", cuota: "$ 2159.22", saldoFinal: "$ 11540.72" },
    { periodo: 4, saldoInicial: "$ 11540.72", interes: "$ 835.32", amortizacion: "$ 1323.90", cuota: "$ 2159.22", saldoFinal: "$ 10216.82" },
    { periodo: 5, saldoInicial: "$ 10216.82", interes: "$ 739.50", amortizacion: "$ 1419.72", cuota: "$ 2159.22", saldoFinal: "$ 8797.10" },
    { periodo: 6, saldoInicial: "$ 8797.10", interes: "$ 636.74", amortizacion: "$ 1522.49", cuota: "$ 2159.22", saldoFinal: "$ 7274.61" },
    { periodo: 7, saldoInicial: "$ 7274.61", interes: "$ 526.54", amortizacion: "$ 1632.68", cuota: "$ 2159.22", saldoFinal: "$ 5641.93" },
    { periodo: 8, saldoInicial: "$ 5641.93", interes: "$ 408.37", amortizacion: "$ 1750.86", cuota: "$ 2159.22", saldoFinal: "$ 3891.07" },
    { periodo: 9, saldoInicial: "$ 3891.07", interes: "$ 281.64", amortizacion: "$ 1877.59", cuota: "$ 2159.22", saldoFinal: "$ 2013.49" },
    { periodo: 10, saldoInicial: "$ 2013.49", interes: "$ 145.74", amortizacion: "$ 2013.49", cuota: "$ 2159.22", saldoFinal: "$ 0.00" },
  ],
  grafico: [
    { periodo: 1, interes: 1085.71, capital: 1073.52 },
    { periodo: 2, interes: 1008.01, capital: 1151.22 },
    { periodo: 3, interes: 924.68, capital: 1234.54 },
    { periodo: 4, interes: 835.32, capital: 1323.9 },
    { periodo: 5, interes: 739.5, capital: 1419.72 },
    { periodo: 6, interes: 636.74, capital: 1522.49 },
    { periodo: 7, interes: 526.54, capital: 1632.68 },
    { periodo: 8, interes: 408.37, capital: 1750.86 },
    { periodo: 9, interes: 281.64, capital: 1877.59 },
    { periodo: 10, interes: 145.74, capital: 2013.49 },
  ],
};