/**
 * Motor de cálculo de Interés Simple
 * Basado en: Unidad 2 «Valor del dinero en el tiempo» - M. Sc. Emir Vargas (UMSS)
 *
 * Fórmulas fundamentales:
 *   I = P * i * n
 *   F = P + I = P * (1 + i * n)
 *   P = F / (1 + i * n)   |   P = I / (i * n)
 *   i = I / (P * n)       |   I = F - P
 *   n = I / (P * i)
 */

export const PERIODS_PER_YEAR = {
  anual: 1,
  semestral: 2,
  cuatrimestral: 3,
  trimestral: 4,
  bimestral: 6,
  mensual: 12,
  quincenal: 24,
  semanal: 52,
  diario: 360,
};

export const UNIT_LABELS = {
  anual: 'años',
  semestral: 'semestres',
  cuatrimestral: 'cuatrimestres',
  trimestral: 'trimestres',
  bimestral: 'bimestres',
  mensual: 'meses',
  quincenal: 'quincenas',
  semanal: 'semanas',
  diario: 'días',
};

export const RATE_UNIT_LABELS = {
  anual: 'anual',
  semestral: 'semestral',
  cuatrimestral: 'cuatrimestral',
  trimestral: 'trimestral',
  bimestral: 'bimestral',
  mensual: 'mensual',
  quincenal: 'quincenal',
  semanal: 'semanal',
  diario: 'diaria',
};

function getPeriodsPerYear(unit, daysPerYear = 360) {
  if (unit === 'diario') {
    return daysPerYear === 365 ? 365 : 360;
  }
  const factor = PERIODS_PER_YEAR[unit];
  if (!factor) {
    throw new Error(`Unidad no válida: "${unit}".`);
  }
  return factor;
}

/**
 * Convierte una tasa de interés simple de una unidad a otra de manera proporcional.
 */
export function convertSimpleRate(rateDecimal, fromUnit, toUnit, daysPerYear = 360) {
  const fromPerYear = getPeriodsPerYear(fromUnit, daysPerYear);
  const toPerYear = getPeriodsPerYear(toUnit, daysPerYear);
  const annualRate = rateDecimal * fromPerYear;
  return annualRate / toPerYear;
}

/**
 * Convierte un tiempo de una unidad a otra.
 */
export function convertTime(value, fromUnit, toUnit, daysPerYear = 360) {
  const fromPerYear = getPeriodsPerYear(fromUnit, daysPerYear);
  const toPerYear = getPeriodsPerYear(toUnit, daysPerYear);
  const years = value / fromPerYear;
  return years * toPerYear;
}

function round(value, decimals = 2) {
  const factor = 10 ** decimals;
  return Math.round((value + Number.EPSILON) * factor) / factor;
}

function assertPositive(value, fieldName) {
  if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0) {
    throw new Error(`El campo "${fieldName}" debe ser un número positivo mayor a 0.`);
  }
}

function assertNonNegative(value, fieldName) {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) {
    throw new Error(`El campo "${fieldName}" debe ser un número válido mayor o igual a 0.`);
  }
}

/**
 * Genera la tabla de crecimiento lineal del interés simple (Ejemplos 4 y 5 del libro).
 */
export function buildLinearSchedule(principal, rateInPeriod, periodsCount, unitLabel) {
  const maxRows = 120;
  const wholePeriods = Math.floor(periodsCount);
  const hasFraction = periodsCount - wholePeriods > 1e-6;
  const totalSteps = Math.min(wholePeriods, maxRows);
  const periodicInterest = principal * rateInPeriod;
  const rows = [
    {
      period: 0,
      label: `Inicio (0 ${unitLabel})`,
      principal: round(principal, 2),
      periodInterest: 0,
      accumulatedInterest: 0,
      futureAmount: round(principal, 2),
    },
  ];

  for (let p = 1; p <= totalSteps; p += 1) {
    const accInterest = periodicInterest * p;
    rows.push({
      period: p,
      label: `Período ${p}`,
      principal: round(principal, 2),
      periodInterest: round(periodicInterest, 2),
      accumulatedInterest: round(accInterest, 2),
      futureAmount: round(principal + accInterest, 2),
    });
  }

  if (wholePeriods > maxRows) {
    const totalAcc = periodicInterest * periodsCount;
    rows.push({
      period: round(periodsCount, 4),
      label: `Final (${round(periodsCount, 2)} ${unitLabel})`,
      principal: round(principal, 2),
      periodInterest: round(periodicInterest * (periodsCount - wholePeriods), 2),
      accumulatedInterest: round(totalAcc, 2),
      futureAmount: round(principal + totalAcc, 2),
      truncated: true,
    });
  } else if (hasFraction) {
    const fraction = periodsCount - wholePeriods;
    const totalAcc = periodicInterest * periodsCount;
    rows.push({
      period: round(periodsCount, 4),
      label: `Período final (${round(periodsCount, 2)})`,
      principal: round(principal, 2),
      periodInterest: round(periodicInterest * fraction, 2),
      accumulatedInterest: round(totalAcc, 2),
      futureAmount: round(principal + totalAcc, 2),
    });
  }

  return rows;
}

/**
 * Resuelve cualquier variable de interés simple: I, F, P, i, n.
 */
export function calculateSimpleInterest(input) {
  const {
    target,
    principal,
    futureAmount,
    interest,
    ratePercent,
    rateUnit = 'anual',
    timeValue,
    timeUnit = 'anual',
    targetTimeUnit,
    targetRateUnit,
    multiplier,
    daysPerYear = 360,
  } = input;

  if (!['I', 'F', 'P', 'i', 'n'].includes(target)) {
    throw new Error('La variable objetivo debe ser una de: "I", "F", "P", "i" o "n".');
  }

  let P;
  let F;
  let I;
  let iAligned;
  let nAligned;
  let finalRatePercent;
  let finalRateUnit = rateUnit;
  let finalTimeValue;
  let finalTimeUnit = timeUnit;
  let formulaUsed = '';
  const steps = [];

  if (target === 'I' || target === 'F') {
    assertPositive(principal, 'Capital (P)');
    assertNonNegative(ratePercent, 'Tasa de interés (%)');
    assertPositive(timeValue, 'Tiempo (n)');

    P = principal;
    const rInput = ratePercent / 100;
    iAligned = convertSimpleRate(rInput, rateUnit, timeUnit, daysPerYear);
    nAligned = timeValue;
    I = P * iAligned * nAligned;
    F = P + I;
    finalRatePercent = ratePercent;
    finalTimeValue = timeValue;

    if (rateUnit !== timeUnit) {
      steps.push(
        `Convertimos la tasa ${ratePercent}% ${RATE_UNIT_LABELS[rateUnit]} a unidad ${RATE_UNIT_LABELS[timeUnit]}: i = ${round(iAligned * 100, 6)}% (${round(iAligned, 6)}).`
      );
    } else {
      steps.push(`Tasa y tiempo en la misma unidad (${RATE_UNIT_LABELS[timeUnit]}): i = ${round(iAligned, 6)}, n = ${nAligned}.`);
    }

    if (target === 'I') {
      formulaUsed = 'I = P · i · n';
      steps.push(`Aplicamos I = ${round(P, 2)} · ${round(iAligned, 6)} · ${nAligned} = ${round(I, 2)}.`);
      steps.push(`Monto futuro equivalente: F = P + I = ${round(F, 2)}.`);
    } else {
      formulaUsed = 'F = P · (1 + i · n)';
      steps.push(`Aplicamos F = ${round(P, 2)} · (1 + ${round(iAligned, 6)} · ${nAligned}) = ${round(F, 2)}.`);
      steps.push(`Interés generado: I = F - P = ${round(I, 2)}.`);
    }
  } else if (target === 'P') {
    assertNonNegative(ratePercent, 'Tasa de interés (%)');
    assertPositive(timeValue, 'Tiempo (n)');
    const rInput = ratePercent / 100;
    iAligned = convertSimpleRate(rInput, rateUnit, timeUnit, daysPerYear);
    nAligned = timeValue;
    finalRatePercent = ratePercent;
    finalTimeValue = timeValue;

    if (rateUnit !== timeUnit) {
      steps.push(
        `Convertimos la tasa ${ratePercent}% ${RATE_UNIT_LABELS[rateUnit]} a unidad ${RATE_UNIT_LABELS[timeUnit]}: i = ${round(iAligned * 100, 6)}% (${round(iAligned, 6)}).`
      );
    }

    if (typeof futureAmount === 'number' && Number.isFinite(futureAmount) && futureAmount > 0) {
      F = futureAmount;
      const denom = 1 + iAligned * nAligned;
      P = F / denom;
      I = F - P;
      formulaUsed = 'P = F / (1 + i · n)';
      steps.push(`Calculamos el factor (1 + i · n) = 1 + ${round(iAligned, 6)} · ${nAligned} = ${round(denom, 6)}.`);
      steps.push(`Despejamos P = ${round(F, 2)} / ${round(denom, 6)} = ${round(P, 2)}.`);
      steps.push(`Interés acumulado: I = F - P = ${round(I, 2)}.`);
    } else if (typeof interest === 'number' && Number.isFinite(interest) && interest > 0) {
      I = interest;
      if (iAligned * nAligned === 0) {
        throw new Error('Con tasa 0% no es posible despejar el capital a partir del interés.');
      }
      P = I / (iAligned * nAligned);
      F = P + I;
      formulaUsed = 'P = I / (i · n)';
      steps.push(`Despejamos P = ${round(I, 2)} / (${round(iAligned, 6)} · ${nAligned}) = ${round(P, 2)}.`);
      steps.push(`Monto futuro resultante: F = P + I = ${round(F, 2)}.`);
    } else {
      throw new Error('Para despejar el capital (P) debes ingresar el Monto Futuro (F) o el Interés (I).');
    }
  } else if (target === 'i') {
    assertPositive(principal, 'Capital (P)');
    assertPositive(timeValue, 'Tiempo (n)');
    P = principal;
    nAligned = timeValue;
    finalTimeValue = timeValue;
    finalRateUnit = targetRateUnit || timeUnit;

    if (typeof interest === 'number' && Number.isFinite(interest) && interest >= 0) {
      I = interest;
      F = P + I;
      formulaUsed = 'i = I / (P · n)';
      steps.push(`Interés dado: I = ${round(I, 2)}.`);
    } else if (typeof futureAmount === 'number' && Number.isFinite(futureAmount) && futureAmount >= P) {
      F = futureAmount;
      I = F - P;
      formulaUsed = 'i = (F - P) / (P · n)';
      steps.push(`Calculamos el interés: I = F - P = ${round(F, 2)} - ${round(P, 2)} = ${round(I, 2)}.`);
    } else {
      throw new Error('Para despejar la tasa (i) debes ingresar un Monto Futuro (F >= P) o el Interés (I).');
    }

    iAligned = I / (P * nAligned);
    const rateInTargetUnit = convertSimpleRate(iAligned, timeUnit, finalRateUnit, daysPerYear);
    finalRatePercent = rateInTargetUnit * 100;

    steps.push(`Calculamos i (${RATE_UNIT_LABELS[timeUnit]}) = ${round(I, 2)} / (${round(P, 2)} · ${nAligned}) = ${round(iAligned * 100, 4)}%.`);
    if (finalRateUnit !== timeUnit) {
      steps.push(`Convertimos la tasa a unidad ${RATE_UNIT_LABELS[finalRateUnit]}: ${round(finalRatePercent, 4)}%.`);
    }
  } else if (target === 'n') {
    assertPositive(principal, 'Capital (P)');
    assertPositive(ratePercent, 'Tasa de interés (%)');
    P = principal;
    const rInput = ratePercent / 100;
    finalRatePercent = ratePercent;
    finalTimeUnit = targetTimeUnit || rateUnit;

    if (typeof multiplier === 'number' && Number.isFinite(multiplier) && multiplier > 1) {
      F = P * multiplier;
      I = F - P;
      steps.push(`Múltiplo del capital k = ${multiplier}: F = ${multiplier}·P = ${round(F, 2)}, por tanto I = ${round(I, 2)}.`);
    } else if (typeof interest === 'number' && Number.isFinite(interest) && interest >= 0) {
      I = interest;
      F = P + I;
      steps.push(`Interés dado: I = ${round(I, 2)}.`);
    } else if (typeof futureAmount === 'number' && Number.isFinite(futureAmount) && futureAmount >= P) {
      F = futureAmount;
      I = F - P;
      steps.push(`Calculamos el interés: I = F - P = ${round(F, 2)} - ${round(P, 2)} = ${round(I, 2)}.`);
    } else {
      throw new Error('Para despejar el tiempo (n) ingresa el Monto Futuro (F >= P), el Interés (I) o un múltiplo del capital (ej. 2 para duplicar, 3 para triplicar).');
    }

    const nInRateUnit = I / (P * rInput);
    nAligned = convertTime(nInRateUnit, rateUnit, finalTimeUnit, daysPerYear);
    iAligned = convertSimpleRate(rInput, rateUnit, finalTimeUnit, daysPerYear);
    finalTimeValue = nAligned;
    formulaUsed = 'n = I / (P · i)';

    steps.push(`En la unidad de la tasa (${UNIT_LABELS[rateUnit]}): n = ${round(I, 2)} / (${round(P, 2)} · ${round(rInput, 6)}) = ${round(nInRateUnit, 4)} ${UNIT_LABELS[rateUnit]}.`);
    if (finalTimeUnit !== rateUnit) {
      steps.push(`Convertido a ${UNIT_LABELS[finalTimeUnit]}: n = ${round(nAligned, 4)} ${UNIT_LABELS[finalTimeUnit]}.`);
    }
  }

  const interestPercentOfPrincipal = P > 0 ? (I / P) * 100 : 0;
  const schedule = buildLinearSchedule(P, iAligned, nAligned, UNIT_LABELS[finalTimeUnit]);

  return {
    target,
    formulaUsed,
    principal: round(P, 2),
    futureAmount: round(F, 2),
    interest: round(I, 2),
    interestPercentOfPrincipal: round(interestPercentOfPrincipal, 2),
    ratePercent: round(finalRatePercent, 4),
    rateUnit: finalRateUnit,
    rateInTimeUnitPercent: round(iAligned * 100, 6),
    timeValue: round(finalTimeValue, 4),
    timeUnit: finalTimeUnit,
    daysPerYear,
    steps,
    schedule,
  };
}

/**
 * Calcula los días exactos entre dos fechas ISO (YYYY-MM-DD) sin errores de zona horaria.
 */
export function calculateDaysBetweenDates(startDateStr, endDateStr) {
  const parseIsoDate = (str) => {
    if (typeof str !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(str)) {
      throw new Error(`Fecha inválida "${str}". Usa el formato YYYY-MM-DD.`);
    }
    const [y, m, d] = str.split('-').map(Number);
    const utcMs = Date.UTC(y, m - 1, d);
    const check = new Date(utcMs);
    if (check.getUTCFullYear() !== y || check.getUTCMonth() !== m - 1 || check.getUTCDate() !== d) {
      throw new Error(`Fecha inexistente en el calendario: "${str}".`);
    }
    return utcMs;
  };

  const startMs = parseIsoDate(startDateStr);
  const endMs = parseIsoDate(endDateStr);
  if (endMs < startMs) {
    throw new Error('La fecha final debe ser posterior o igual a la fecha inicial.');
  }

  const days = Math.round((endMs - startMs) / 86400000);
  return { startDate: startDateStr, endDate: endDateStr, days };
}

/**
 * Calcula interés simple entre dos fechas reales (Ej. 12: 20 de marzo al 15 de abril).
 */
export function calculateInterestByDates({
  principal,
  ratePercent,
  rateUnit = 'anual',
  startDate,
  endDate,
  daysPerYear = 360,
}) {
  assertPositive(principal, 'Capital (P)');
  assertNonNegative(ratePercent, 'Tasa de interés (%)');

  const { days } = calculateDaysBetweenDates(startDate, endDate);
  const dailyRate = convertSimpleRate(ratePercent / 100, rateUnit, 'diario', daysPerYear);
  const interest = principal * dailyRate * days;
  const futureAmount = principal + interest;

  return {
    principal: round(principal, 2),
    ratePercent: round(ratePercent, 4),
    rateUnit,
    startDate,
    endDate,
    days,
    daysPerYear,
    dailyRatePercent: round(dailyRate * 100, 6),
    interest: round(interest, 2),
    futureAmount: round(futureAmount, 2),
    steps: [
      `Días transcurridos entre ${startDate} y ${endDate}: ${days} días.`,
      `Base anual utilizada: ${daysPerYear} días (${daysPerYear === 360 ? 'año comercial' : 'año exacto'}).`,
      `Tasa diaria equivalente: i_diaria = ${round(dailyRate * 100, 6)}%.`,
      `I = ${round(principal, 2)} · ${round(dailyRate, 8)} · ${days} = ${round(interest, 2)}.`,
      `F = P + I = ${round(futureAmount, 2)}.`,
    ],
  };
}

function focalFactor(time, focalDate, rateInTimeUnit) {
  const delta = focalDate - time;
  if (delta >= 0) {
    const factor = 1 + rateInTimeUnit * delta;
    if (factor <= 0) {
      throw new Error('Factor de capitalización no válido en fecha focal.');
    }
    return { factor, direction: 'futuro', delta };
  }
  const denom = 1 + rateInTimeUnit * Math.abs(delta);
  if (denom <= 0) {
    throw new Error('Factor de descuento no válido en fecha focal.');
  }
  return { factor: 1 / denom, direction: 'descuento', delta: Math.abs(delta) };
}

/**
 * Resuelve ecuaciones de valor en interés simple con fecha focal (Ej. 4 y Ej. 13 de clase, Ej. 29).
 */
export function solveFocalDateEquivalence({
  mode = 'find_payment',
  obligations = [],
  knownPayments = [],
  unknownPaymentTime = 0,
  focalDate = 0,
  ratePercent,
  rateUnit = 'anual',
  timeUnit = 'meses',
  daysPerYear = 360,
}) {
  const normalizedTimeUnit = timeUnit === 'meses' ? 'mensual' : timeUnit === 'años' ? 'anual' : timeUnit;
  if (!Array.isArray(obligations) || obligations.length === 0) {
    throw new Error('Debes ingresar al menos una obligación o monto en el lado A.');
  }
  if (!Number.isFinite(focalDate)) {
    throw new Error('La fecha focal debe ser un número válido.');
  }

  if (mode === 'find_payment') {
    assertNonNegative(ratePercent, 'Tasa de interés (%)');
    assertFiniteNumber(unknownPaymentTime, 'Tiempo del pago único (X)');

    const iAligned = convertSimpleRate(ratePercent / 100, rateUnit, normalizedTimeUnit, daysPerYear);

    const obligationDetails = obligations.map((item, idx) => {
      assertPositive(item.amount, `Obligación #${idx + 1}`);
      assertFiniteNumber(item.time, `Tiempo de obligación #${idx + 1}`);
      const { factor, direction, delta } = focalFactor(item.time, focalDate, iAligned);
      const valueAtFocal = item.amount * factor;
      return {
        label: item.label || `Obligación ${idx + 1}`,
        amount: round(item.amount, 2),
        time: item.time,
        direction,
        delta,
        factor: round(factor, 6),
        valueAtFocal: round(valueAtFocal, 4),
        rawAtFocal: valueAtFocal,
      };
    });

    const paymentDetails = knownPayments.map((item, idx) => {
      assertPositive(item.amount, `Pago #${idx + 1}`);
      assertFiniteNumber(item.time, `Tiempo de pago #${idx + 1}`);
      const { factor, direction, delta } = focalFactor(item.time, focalDate, iAligned);
      const valueAtFocal = item.amount * factor;
      return {
        label: item.label || `Pago ${idx + 1}`,
        amount: round(item.amount, 2),
        time: item.time,
        direction,
        delta,
        factor: round(factor, 6),
        valueAtFocal: round(valueAtFocal, 4),
        rawAtFocal: valueAtFocal,
      };
    });

    const totalObligationsAtFocal = obligationDetails.reduce((s, d) => s + d.rawAtFocal, 0);
    const totalKnownPaymentsAtFocal = paymentDetails.reduce((s, d) => s + d.rawAtFocal, 0);
    const unknownInfo = focalFactor(unknownPaymentTime, focalDate, iAligned);
    const unknownPayment = (totalObligationsAtFocal - totalKnownPaymentsAtFocal) / unknownInfo.factor;

    return {
      mode,
      focalDate,
      timeUnit: normalizedTimeUnit,
      timeUnitLabel: UNIT_LABELS[normalizedTimeUnit],
      ratePercent: round(ratePercent, 4),
      rateUnit,
      rateInTimeUnitPercent: round(iAligned * 100, 6),
      unknownPaymentTime,
      unknownPaymentFactor: round(unknownInfo.factor, 6),
      unknownPayment: round(unknownPayment, 2),
      totalObligationsAtFocal: round(totalObligationsAtFocal, 2),
      totalKnownPaymentsAtFocal: round(totalKnownPaymentsAtFocal, 2),
      obligations: obligationDetails.map(({ rawAtFocal, ...rest }) => rest),
      knownPayments: paymentDetails.map(({ rawAtFocal, ...rest }) => rest),
      steps: [
        `Fecha focal elegida: t_f = ${focalDate} ${UNIT_LABELS[normalizedTimeUnit]}.`,
        `Tasa en la unidad del diagrama (${RATE_UNIT_LABELS[normalizedTimeUnit]}): i = ${round(iAligned * 100, 6)}%.`,
        `Total de obligaciones en fecha focal: ${round(totalObligationsAtFocal, 2)}.`,
        ...(paymentDetails.length > 0
          ? [`Total de pagos previos en fecha focal: ${round(totalKnownPaymentsAtFocal, 2)}.`]
          : []),
        `Factor del pago único X en t = ${unknownPaymentTime}: ${round(unknownInfo.factor, 6)}.`,
        `Pago único equivalente: X = ${round(unknownPayment, 2)}.`,
      ],
    };
  }

  if (mode === 'find_rate') {
    if (!Array.isArray(knownPayments) || knownPayments.length === 0) {
      throw new Error('Debes ingresar al menos un monto equivalente en el lado B para despejar la tasa.');
    }

    const evalDiff = (i) => {
      const sumA = obligations.reduce((acc, item) => acc + item.amount * focalFactor(item.time, focalDate, i).factor, 0);
      const sumB = knownPayments.reduce((acc, item) => acc + item.amount * focalFactor(item.time, focalDate, i).factor, 0);
      return sumA - sumB;
    };

    // Búsqueda de raíz por bisección en [0, 50] (hasta 5000% por período)
    const f0 = evalDiff(0);
    if (Math.abs(f0) < 1e-9) {
      return {
        mode,
        focalDate,
        timeUnit: normalizedTimeUnit,
        timeUnitLabel: UNIT_LABELS[normalizedTimeUnit],
        rateInTimeUnitPercent: 0,
        annualRatePercent: 0,
        steps: ['Ambos flujos ya suman igual sin interés (tasa = 0%).'],
      };
    }

    let low = 0;
    let high = 50;
    let fLow = f0;
    let fHigh = evalDiff(high);

    if (fLow * fHigh > 0) {
      throw new Error('No se encontró una tasa simple positiva que iguale ambos lados en esa fecha focal.');
    }

    for (let iter = 0; iter < 100; iter += 1) {
      const mid = (low + high) / 2;
      const fMid = evalDiff(mid);
      if (Math.abs(fMid) < 1e-10) {
        low = mid;
        high = mid;
        break;
      }
      if (fLow * fMid <= 0) {
        high = mid;
        fHigh = fMid;
      } else {
        low = mid;
        fLow = fMid;
      }
    }

    const solvedRate = (low + high) / 2;
    const annualRate = convertSimpleRate(solvedRate, normalizedTimeUnit, 'anual', daysPerYear);

    return {
      mode,
      focalDate,
      timeUnit: normalizedTimeUnit,
      timeUnitLabel: UNIT_LABELS[normalizedTimeUnit],
      rateInTimeUnitPercent: round(solvedRate * 100, 4),
      annualRatePercent: round(annualRate * 100, 4),
      obligations: obligations.map((item, idx) => {
        const { factor, direction, delta } = focalFactor(item.time, focalDate, solvedRate);
        return {
          label: item.label || `Monto A${idx + 1}`,
          amount: round(item.amount, 2),
          time: item.time,
          direction,
          delta,
          factor: round(factor, 6),
          valueAtFocal: round(item.amount * factor, 2),
        };
      }),
      knownPayments: knownPayments.map((item, idx) => {
        const { factor, direction, delta } = focalFactor(item.time, focalDate, solvedRate);
        return {
          label: item.label || `Monto B${idx + 1}`,
          amount: round(item.amount, 2),
          time: item.time,
          direction,
          delta,
          factor: round(factor, 6),
          valueAtFocal: round(item.amount * factor, 2),
        };
      }),
      steps: [
        `Fecha focal utilizada: t_f = ${focalDate} ${UNIT_LABELS[normalizedTimeUnit]}.`,
        `Se igualó la suma del lado A con la suma del lado B en t_f = ${focalDate}.`,
        `Tasa simple obtenida: ${round(solvedRate * 100, 4)}% ${RATE_UNIT_LABELS[normalizedTimeUnit]}.`,
        `Equivalente anual: ${round(annualRate * 100, 4)}% anual.`,
      ],
    };
  }

  throw new Error('Modo de fecha focal inválido. Usa "find_payment" o "find_rate".');
}

function assertFiniteNumber(value, fieldName) {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new Error(`El campo "${fieldName}" debe ser un número válido.`);
  }
}

/**
 * Evalúa proposiciones Verdadero/Falso sobre equivalencia simple (Ej. 27 del PDF).
 */
export function verifyPropositions({
  ratePercent,
  rateUnit = 'anual',
  timeUnit = 'anual',
  tolerance = 0.05,
  propositions = [],
  daysPerYear = 360,
}) {
  assertNonNegative(ratePercent, 'Tasa de interés (%)');
  if (!Array.isArray(propositions) || propositions.length === 0) {
    throw new Error('Debes enviar al menos una proposición para evaluar.');
  }

  const iAligned = convertSimpleRate(ratePercent / 100, rateUnit, timeUnit, daysPerYear);

  const results = propositions.map((prop, index) => {
    const id = prop.id || String.fromCharCode(97 + index);
    if (prop.kind === 'interest') {
      assertPositive(prop.principal, `Capital en proposición ${id}`);
      assertPositive(prop.duration, `Duración en proposición ${id}`);
      assertFiniteNumber(prop.expectedInterest, `Interés propuesto en ${id}`);

      const computedInterest = prop.principal * iAligned * prop.duration;
      const diff = Math.abs(computedInterest - prop.expectedInterest);
      const isTrue = diff <= tolerance;

      return {
        id,
        label: prop.label || `Interés de ${prop.principal} en ${prop.duration} ${UNIT_LABELS[timeUnit]}`,
        kind: 'interest',
        isTrue,
        verdict: isTrue ? 'Verdadera' : 'Falsa',
        proposedValue: round(prop.expectedInterest, 2),
        calculatedValue: round(computedInterest, 2),
        difference: round(diff, 2),
        explanation: `I = ${prop.principal} · ${round(iAligned, 6)} · ${prop.duration} = $${round(computedInterest, 2)} (propuesto: $${round(prop.expectedInterest, 2)}).`,
      };
    }

    // Por defecto: equivalencia entre (amountA, timeA) y (amountB, timeB) trasladando A hasta timeB
    assertPositive(prop.amountA, `Monto A en proposición ${id}`);
    assertFiniteNumber(prop.timeA, `Tiempo A en proposición ${id}`);
    assertPositive(prop.amountB, `Monto B en proposición ${id}`);
    assertFiniteNumber(prop.timeB, `Tiempo B en proposición ${id}`);

    const { factor } = focalFactor(prop.timeA, prop.timeB, iAligned);
    const equivalentAtB = prop.amountA * factor;
    const diff = Math.abs(equivalentAtB - prop.amountB);
    const isTrue = diff <= tolerance;

    return {
      id,
      label: prop.label || `$${prop.amountA} en t=${prop.timeA} = $${prop.amountB} en t=${prop.timeB}`,
      kind: 'equivalence',
      isTrue,
      verdict: isTrue ? 'Verdadera' : 'Falsa',
      proposedValue: round(prop.amountB, 2),
      calculatedValue: round(equivalentAtB, 2),
      difference: round(diff, 2),
      explanation: `Trasladando $${prop.amountA} de t=${prop.timeA} a t=${prop.timeB}: $${round(equivalentAtB, 2)} vs. $${round(prop.amountB, 2)} propuesto.`,
    };
  });

  return {
    ratePercent: round(ratePercent, 4),
    rateUnit,
    timeUnit,
    rateInTimeUnitPercent: round(iAligned * 100, 6),
    results,
  };
}
