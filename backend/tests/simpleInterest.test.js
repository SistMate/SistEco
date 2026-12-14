import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateSimpleInterest,
  calculateInterestByDates,
  solveFocalDateEquivalence,
  verifyPropositions,
} from '../src/services/simpleInterest.js';

describe('Casos de prueba del libro (M. Sc. Emir Vargas - Unidad 2: Interés Simple)', () => {
  it('Ejemplo 1: $20 000 a 1 año, 15% simple -> I = $3 000, F = $23 000', () => {
    const res = calculateSimpleInterest({
      target: 'I',
      principal: 20000,
      ratePercent: 15,
      rateUnit: 'anual',
      timeValue: 1,
      timeUnit: 'anual',
    });
    assert.equal(res.interest, 3000);
    assert.equal(res.futureAmount, 23000);
  });

  it('Ejemplo 3: Se acumulan $8 000 en 5 años al 15% simple -> P = $4 571,43, I = $3 428,57', () => {
    const res = calculateSimpleInterest({
      target: 'P',
      futureAmount: 8000,
      ratePercent: 15,
      rateUnit: 'anual',
      timeValue: 5,
      timeUnit: 'anual',
    });
    assert.equal(res.principal, 4571.43);
    assert.equal(res.interest, 3428.57);
  });

  it('Ejemplo 5: Tabla $1 000, 5 años, 12% -> $120 cada año, total $600, F = $1 600', () => {
    const res = calculateSimpleInterest({
      target: 'F',
      principal: 1000,
      ratePercent: 12,
      rateUnit: 'anual',
      timeValue: 5,
      timeUnit: 'anual',
    });
    assert.equal(res.interest, 600);
    assert.equal(res.futureAmount, 1600);
    assert.equal(res.schedule.length, 6);
    assert.equal(res.schedule[1].periodInterest, 120);
    assert.equal(res.schedule[5].futureAmount, 1600);
  });

  it('Clase #1: $5 800 a $17 250 en 3 años -> tasa anual 65,80%', () => {
    const res = calculateSimpleInterest({
      target: 'i',
      principal: 5800,
      futureAmount: 17250,
      timeValue: 3,
      timeUnit: 'anual',
      targetRateUnit: 'anual',
    });
    assert.ok(Math.abs(res.ratePercent - 65.8046) < 0.01);
  });

  it('Clase #2: Capital al 6% simple para ganar $550 en 3 años -> $3 055,56', () => {
    const res = calculateSimpleInterest({
      target: 'P',
      interest: 550,
      ratePercent: 6,
      rateUnit: 'anual',
      timeValue: 3,
      timeUnit: 'anual',
    });
    assert.equal(res.principal, 3055.56);
  });

  it('Práctica 03 #1: ¿En cuánto tiempo $800 rendirán $72 al 4%? -> 2,25 años', () => {
    const res = calculateSimpleInterest({
      target: 'n',
      principal: 800,
      interest: 72,
      ratePercent: 4,
      rateUnit: 'anual',
      targetTimeUnit: 'anual',
    });
    assert.equal(res.timeValue, 2.25);
  });

  it('Práctica 03 #2: $4 500 por 4 años al 18% simple -> $7 740', () => {
    const res = calculateSimpleInterest({
      target: 'F',
      principal: 4500,
      ratePercent: 18,
      rateUnit: 'anual',
      timeValue: 4,
      timeUnit: 'anual',
    });
    assert.equal(res.futureAmount, 7740);
  });

  it('Práctica 03 #3: $1 000 al 12% simple hasta duplicar -> 8,33 años', () => {
    const res = calculateSimpleInterest({
      target: 'n',
      principal: 1000,
      multiplier: 2,
      ratePercent: 12,
      rateUnit: 'anual',
      targetTimeUnit: 'anual',
    });
    assert.ok(Math.abs(res.timeValue - 8.3333) < 0.01);
  });

  it('Varios #13: $500 durante 7 años al 3% mensual -> $1 760', () => {
    const res = calculateSimpleInterest({
      target: 'F',
      principal: 500,
      ratePercent: 3,
      rateUnit: 'mensual',
      timeValue: 7,
      timeUnit: 'anual',
    });
    assert.equal(res.futureAmount, 1760);
  });

  it('Varios #14: Tiempo para triplicar suma al 3% mensual -> 66,67 meses', () => {
    const res = calculateSimpleInterest({
      target: 'n',
      principal: 100,
      multiplier: 3,
      ratePercent: 3,
      rateUnit: 'mensual',
      targetTimeUnit: 'mensual',
    });
    assert.ok(Math.abs(res.timeValue - 66.6667) < 0.01);
  });

  it('Clase #12: $80 000 al 18% anual del 20 de marzo al 15 de abril -> 26 días', () => {
    const res = calculateInterestByDates({
      principal: 80000,
      ratePercent: 18,
      rateUnit: 'anual',
      startDate: '2026-03-20',
      endDate: '2026-04-15',
      daysPerYear: 360,
    });
    assert.equal(res.days, 26);
    assert.equal(res.interest, 1040);
  });

  it('Clase #13: Fecha focal hoy (mes 0), $21 000 (6m) y $30 000 (12m), pago único mes 6 al 24% anual', () => {
    const res = solveFocalDateEquivalence({
      mode: 'find_payment',
      focalDate: 0,
      unknownPaymentTime: 6,
      ratePercent: 24,
      rateUnit: 'anual',
      timeUnit: 'mensual',
      obligations: [
        { amount: 21000, time: 6 },
        { amount: 30000, time: 12 },
      ],
    });
    assert.equal(res.unknownPayment, 48096.77);
  });

  it('Clase #4: Tasa simple equivalente entre $1 500 (t=-2) y $2 750 (t=2)', () => {
    const res = solveFocalDateEquivalence({
      mode: 'find_rate',
      focalDate: 2,
      timeUnit: 'anual',
      obligations: [{ amount: 1500, time: -2 }],
      knownPayments: [{ amount: 2750, time: 2 }],
    });
    assert.ok(Math.abs(res.annualRatePercent - 20.8333) < 0.01);
  });

  it('Varios #27: Verificador de proposiciones al 5% simple anual -> a F, b F, c V, d F, e V', () => {
    const res = verifyPropositions({
      ratePercent: 5,
      rateUnit: 'anual',
      timeUnit: 'anual',
      propositions: [
        { id: 'a', kind: 'equivalence', amountA: 98, timeA: 0, amountB: 105.6, timeB: 1 },
        { id: 'b', kind: 'equivalence', amountA: 200, timeA: -1, amountB: 205, timeB: 0 },
        { id: 'c', kind: 'equivalence', amountA: 3000, timeA: 0, amountB: 3150, timeB: 1 },
        { id: 'd', kind: 'equivalence', amountA: 2887.14, timeA: -1, amountB: 3000, timeB: 0 },
        { id: 'e', kind: 'interest', principal: 2000, duration: 1, expectedInterest: 100 },
      ],
    });
    assert.deepEqual(
      res.results.map((r) => r.isTrue),
      [false, false, true, false, true]
    );
  });
});
