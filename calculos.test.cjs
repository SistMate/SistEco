// Pruebas del mismo motor que usa index.html, sin dependencias de navegador.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { runInNewContext } = require('node:vm');
const { join } = require('node:path');

const html = readFileSync(join(__dirname, 'index.html'), 'utf8');
const source = html.match(/<script id="math">([\s\S]*?)<\/script>/)[1];
const solve = runInNewContext(source + '\nsolve');
const near = (actual, expected, tolerance = 0.005) =>
  assert.ok(Math.abs(actual - expected) < tolerance, `${actual} ≠ ${expected}`);

test('Página 35, ejercicio 1. Plazo y valor presente de las cuotas decrecientes', () => {
  const data = { A: 30000, G: 2000, sign: '-1', xn: 10000, subMode: 'find_n' };
  const n = solve('case4', data).value;
  assert.equal(n, 11);
  const result = solve('case1', { ...data, i: 9.27, n });
  near(result.value, 146111.54);
  assert.equal(result.rows.at(-1)[1], 10000);
});

test('Página 35, ejercicio 2. Ahorro de la mitad de los ingresos', () => {
  const data = { A: 150*180, G: 150*20, sign: '1', i: 0.66, n: 12 };
  near(solve('case2', data).value, 538445.20);
});

test('Página 35, ejercicio 3. La meta queda entre dos pagos', () => {
  const i = solve('case5', { rateVal: .5, rateType: 'effective', freqFrom: 12, freqTo: 2 }).value;
  near(i, 3.037750939376, 1e-9);
  const data = { subMode: 'find_p', targetVal: 33558, A: 400, G: 150, sign: '1', i };
  const result = solve('case4', data);
  assert.equal(result.value, 25);
  assert.match(result.warning, /32\.245,12.*34\.138,12/);
  const exact = solve('case1', { ...data, n: 24 }).value;
  assert.equal(solve('case4', { ...data, targetVal: exact }).warning, '');
});

test('Página 26, ejercicio 16. La liquidación sustituye la cuota 12', () => {
  const data = { P: 250000, N: 48, i: 1.25, k: 7, G: 12000, m: 12 };
  const plan = solve('case6', data);
  near(plan.value, 84639.68);
  near(plan.rows[7][1] - plan.rows[6][1], data.G);
  assert.equal(plan.rows.at(-1)[4], 0);
  near(plan.rows.reduce((sum, [t,x]) => sum + x / 1.0125**t, 0), data.P);
});

test('Tasa nominal trimestral convertida al periodo mensual', () => {
  const i = solve('case5', { rateVal: 8, rateType: 'nominal_annual', freqFrom: 4, freqTo: 12 }).value;
  near((1+i/100)**3, 1.02, 1e-12);
  near(solve('case6', { P: 300000, N: 36, i, G: 8000, k: 6, m: 12 }).value, 95335.29);
});

test('El plan termina al saldar la deuda, sin intereses sobre saldos negativos', () => {
  const plan = solve('case6', { P: 100, N: 10, i: 0, k: 1, G: 300, m: 6 });
  assert.equal(plan.rows.length, 2);
  assert.equal(plan.value, 90);
  assert.match(plan.warning, /ya no debes/);
});

test('La serie se recupera al despejar A desde P o F, incluso con tasa cero y n = 1', () => {
  for (const sign of ['1', '-1']) for (const i of [0, 1e-8, 12]) for (const n of [1, 5, 16]) {
    const data = { A: 1000, G: 80, sign, i, n };
    const P = solve('case1', data).value;
    const F = solve('case2', data).value;
    let balance = 0;
    for (let t = 0; t < n; t++) balance = balance * (1+i/100) + data.A + t*sign*data.G;
    near(balance, F, 1e-7);
    near(P*(1+i/100)**n, F, 1e-7);
    for (const [knownType,targetVal] of Object.entries({P,F})) {
      near(solve('case3', { ...data, knownType, targetVal }).value, data.A, 1e-8);
    }
  }
});

test('Rechaza plazos incompatibles y metas imposibles', () => {
  const data = { A: 20, G: 3, sign: '-1', xn: 10, subMode: 'find_n' };
  assert.throws(() => solve('case4', data), /no pertenece/);
  assert.throws(() => solve('case4', { ...data, G: 0 }), /mayor que cero/);
  assert.throws(() => solve('case4', { ...data, subMode: 'find_p', targetVal: 200, i: 0 }), /no alcanza/);
  assert.throws(() => solve('case6', { k: 7, m: 6, N: 12 }), /anterior/);
});
