import test from 'node:test';
import assert from 'node:assert/strict';
import { calcular } from '../js/index.js';
import { parsearNumero, formatearNumero } from '../../../compartido/js/formato.js';
import { tasaPorPeriodoDePago } from '../../../compartido/js/tasas.js';

const cerca = (a, b, tol = 0.01) =>
  assert.ok(Math.abs(a - b) <= tol, `esperado ${b}, obtenido ${a}`);
const ok = (r) => { assert.equal(r.ok, true, JSON.stringify(r.errores)); return r; };
const t = (valor, extra = {}) => ({ valor: String(valor), ...extra });

// --- Casos de los apuntes -------------------------------------------------------------
test('F dado A: 3 000, 9 %, 10 años -> 45 578,79', () => {
  cerca(ok(calcular({ incognita: 'F', A: 3000, n: 10, tasa: t(9) })).resultado.F, 45578.79);
});

test('P dado A: 100 000, 8 %, 20 años -> 981 814,74', () => {
  cerca(ok(calcular({ incognita: 'P', A: 100000, n: 20, tasa: t(8) })).resultado.P, 981814.74);
});

test('P dado A: 2 000, 6 %, 4 años -> 6 930,21', () => {
  cerca(ok(calcular({ incognita: 'P', A: 2000, n: 4, tasa: t(6) })).resultado.P, 6930.21);
});

test('P dado A: 24 000, 10 %, 21 años -> 207 568,66', () => {
  cerca(ok(calcular({ incognita: 'P', A: 24000, n: 21, tasa: t(10) })).resultado.P, 207568.66);
});

test('A dado P: 100 000, 8 %, 5 años -> 25 045,65', () => {
  cerca(ok(calcular({ incognita: 'A', dado: 'P', P: 100000, n: 5, tasa: t(8) })).resultado.A, 25045.65);
});

test('A dado F: 15 000, 6 %, 18 años -> 485,35', () => {
  cerca(ok(calcular({ incognita: 'A', dado: 'F', F: 15000, n: 18, tasa: t(6) })).resultado.A, 485.35);
});

test('A para F = 5 000 con 500 hoy a 7 % (5 años) -> 747,51', () => {
  // 500 hoy crecen a 500·1.07^5; el resto lo cubre la serie.
  const faltante = 5000 - 500 * Math.pow(1.07, 5);
  cerca(ok(calcular({ incognita: 'A', dado: 'F', F: faltante, n: 5, tasa: t(7) })).resultado.A, 747.51);
});

// --- Consistencia: ida y vuelta --------------------------------------------------------
test('ida y vuelta: P -> A -> P, F -> A -> F', () => {
  const base = { n: 12, tasa: t(1.5) };
  const p = ok(calcular({ incognita: 'P', A: 750, ...base })).resultado.P;
  cerca(ok(calcular({ incognita: 'A', dado: 'P', P: p, ...base })).resultado.A, 750, 1e-6);
  const f = ok(calcular({ incognita: 'F', A: 750, ...base })).resultado.F;
  cerca(ok(calcular({ incognita: 'A', dado: 'F', F: f, ...base })).resultado.A, 750, 1e-6);
});

test('encuentra n (entero) desde P y desde F', () => {
  const p = ok(calcular({ incognita: 'P', A: 1000, n: 11, tasa: t(5) })).resultado.P;
  cerca(ok(calcular({ incognita: 'n', dado: 'P', A: 1000, P: p, tasa: t(5) })).resultado.n, 11, 1e-9);
  const f = ok(calcular({ incognita: 'F', A: 1000, n: 11, tasa: t(5) })).resultado.F;
  cerca(ok(calcular({ incognita: 'n', dado: 'F', A: 1000, F: f, tasa: t(5) })).resultado.n, 11, 1e-9);
});

test('encuentra i desde P y desde F', () => {
  const p = ok(calcular({ incognita: 'P', A: 1000, n: 10, tasa: t(7.5) })).resultado.P;
  cerca(ok(calcular({ incognita: 'i', dado: 'P', A: 1000, n: 10, P: p })).resultado.i, 0.075, 1e-9);
  const f = ok(calcular({ incognita: 'F', A: 1000, n: 10, tasa: t(7.5) })).resultado.F;
  cerca(ok(calcular({ incognita: 'i', dado: 'F', A: 1000, n: 10, F: f })).resultado.i, 0.075, 1e-9);
});

// --- Anticipada y diferida -------------------------------------------------------------
test('anticipada = ordinaria · (1+i)', () => {
  const ord = ok(calcular({ incognita: 'P', A: 500, n: 6, tasa: t(4) })).resultado.P;
  const ant = ok(calcular({ incognita: 'P', A: 500, n: 6, tasa: t(4), tipo: 'anticipada' })).resultado.P;
  cerca(ant, ord * 1.04, 1e-6);
});

test('diferida: P = A·(P/A)·(P/F, k)', () => {
  const ord = ok(calcular({ incognita: 'P', A: 500, n: 6, tasa: t(4) })).resultado.P;
  const dif = ok(calcular({ incognita: 'P', A: 500, n: 6, tasa: t(4), k: 3 })).resultado.P;
  cerca(dif, ord / Math.pow(1.04, 3), 1e-6);
});

test('i e incógnitas también funcionan en anticipada y diferida', () => {
  for (const extra of [{ tipo: 'anticipada' }, { k: 4 }]) {
    const p = ok(calcular({ incognita: 'P', A: 900, n: 8, tasa: t(6), ...extra })).resultado.P;
    cerca(ok(calcular({ incognita: 'i', dado: 'P', A: 900, n: 8, P: p, ...extra })).resultado.i, 0.06, 1e-9);
    cerca(ok(calcular({ incognita: 'n', dado: 'P', A: 900, P: p, tasa: t(6), ...extra })).resultado.n, 8, 1e-9);
    cerca(ok(calcular({ incognita: 'A', dado: 'P', P: p, n: 8, tasa: t(6), ...extra })).resultado.A, 900, 1e-6);
  }
});

// --- Tablas ----------------------------------------------------------------------------
test('la tabla de amortización cierra en 0 (ordinaria, anticipada y diferida)', () => {
  for (const extra of [{}, { tipo: 'anticipada' }, { k: 3 }]) {
    const r = ok(calcular({ incognita: 'P', A: 1200, n: 10, tasa: t(3), ...extra }));
    const filas = r.tablas.amortizacion;
    assert.equal(filas.length, 10 + (extra.k ?? 0));
    cerca(filas.at(-1).saldoFinal, 0, 1e-6);
  }
});

test('la tabla de acumulación termina en F', () => {
  for (const extra of [{}, { tipo: 'anticipada' }, { k: 2 }]) {
    const r = ok(calcular({ incognita: 'F', A: 800, n: 7, tasa: t(5), ...extra }));
    cerca(r.tablas.acumulacion.at(-1).saldoFinal, r.resultado.F, 1e-6);
  }
});

// --- Tasas -----------------------------------------------------------------------------
test('tasa nominal 12 % capitalizable mensual con pagos mensuales -> 1 % por periodo', () => {
  cerca(tasaPorPeriodoDePago({ valor: 0.12, tipo: 'nominal', capitalizacionesAnio: 12 }, 12), 0.01, 1e-12);
});

test('efectiva anual 12 % con pagos mensuales -> (1,12)^(1/12) − 1', () => {
  cerca(tasaPorPeriodoDePago({ valor: 0.12, tipo: 'efectiva', base: 'anual' }, 12), Math.pow(1.12, 1 / 12) - 1, 1e-12);
});

test('i = 0 no rompe las fórmulas (P = A·n)', () => {
  cerca(ok(calcular({ incognita: 'P', A: 100, n: 10, tasa: t(0) })).resultado.P, 1000, 1e-9);
});

// --- Validación ------------------------------------------------------------------------
test('errores claros y por campo', () => {
  const r = calcular({ incognita: 'P', A: '-5', n: '2.5', tasa: t('abc') });
  assert.equal(r.ok, false);
  const campos = r.errores.map((e) => e.campo).sort();
  assert.deepEqual(campos, ['A', 'n', 'tasa']);
});

test('anticipada con diferimiento es rechazada', () => {
  const r = calcular({ incognita: 'P', A: 100, n: 5, tasa: t(5), tipo: 'anticipada', k: 2 });
  assert.equal(r.ok, false);
  assert.equal(r.errores[0].campo, 'k');
});

test('pago que no cubre los intereses -> error, no NaN', () => {
  const r = calcular({ incognita: 'n', dado: 'P', A: 10, P: 1000, tasa: t(5) });
  assert.equal(r.ok, false);
  assert.equal(r.errores[0].campo, 'A');
});

test('i imposible (P > A·n) -> error', () => {
  const r = calcular({ incognita: 'i', dado: 'P', A: 10, n: 5, P: 100 });
  assert.equal(r.ok, false);
});

test('n no entero: advierte y no genera tablas', () => {
  const r = ok(calcular({ incognita: 'n', dado: 'P', A: 1000, P: 5000, tasa: t(5) }));
  assert.equal(r.tablas, null);
  assert.ok(r.advertencias.length > 0);
});

// --- Formato ---------------------------------------------------------------------------
test('formato y lectura de números', () => {
  assert.equal(formatearNumero(45578.789), '45 578,79');
  assert.equal(formatearNumero(-1234.5), '-1 234,50');
  assert.equal(parsearNumero('1.234,56'), 1234.56);
  assert.equal(parsearNumero('1,234.56'), 1234.56);
  assert.equal(parsearNumero('8,5%'), 8.5);
  assert.equal(parsearNumero('1 000'), 1000);
  assert.equal(parsearNumero('100.000'), 100); // por defecto un punto es decimal
  assert.equal(parsearNumero('100.000', { puntoEsMiles: true }), 100000);
  assert.equal(parsearNumero('1.500,5', { puntoEsMiles: true }), 1500.5);
  cerca(ok(calcular({ incognita: 'P', A: '100.000', n: 20, tasa: t(8) })).resultado.P, 981814.74);
  assert.ok(Number.isNaN(parsearNumero('abc')));
});
