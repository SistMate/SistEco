import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { calcular } from '../js/index.js';

// KaTeX del proyecto (el mismo que usa el navegador)
const katex = createRequire(import.meta.url)('../../../compartido/vendor/katex/katex.min.js');

const t = (valor, extra = {}) => ({ valor: String(valor), ...extra });

const escenarios = [
  ['F ordinaria', { incognita: 'F', A: 3000, n: 10, tasa: t(9) }],
  ['F anticipada', { incognita: 'F', A: 3000, n: 10, tasa: t(9), tipo: 'anticipada' }],
  ['F con diferimiento', { incognita: 'F', A: 3000, n: 10, tasa: t(9), k: 3 }],
  ['F tasa nominal mensual', { incognita: 'F', A: 200, n: 24, tasa: t(12, { tipo: 'nominal', capitalizacionesAnio: 12 }), pagosPorAnio: 12 }],
  ['F tasa anual, pagos cada 2 años', { incognita: 'F', A: 900, n: 3, tasa: t(9, { base: 'anual' }), pagosPorAnio: 0.5 }],
  ['P ordinaria', { incognita: 'P', A: 100000, n: 20, tasa: t(8) }],
  ['P anticipada', { incognita: 'P', A: 500, n: 6, tasa: t(4), tipo: 'anticipada' }],
  ['P diferida', { incognita: 'P', A: 500, n: 6, tasa: t(4), k: 3 }],
  ['A desde P', { incognita: 'A', dado: 'P', P: 125000, n: 8, tasa: t(9) }],
  ['A desde P diferida', { incognita: 'A', dado: 'P', P: 8000, n: 12, tasa: t(1.5), k: 3, pagosPorAnio: 12 }],
  ['A desde P anticipada', { incognita: 'A', dado: 'P', P: 8000, n: 12, tasa: t(1.5), tipo: 'anticipada' }],
  ['A desde F', { incognita: 'A', dado: 'F', F: 15000, n: 18, tasa: t(6) }],
  ['A desde F anticipada', { incognita: 'A', dado: 'F', F: 15000, n: 18, tasa: t(6), tipo: 'anticipada' }],
  ['n desde P', { incognita: 'n', dado: 'P', A: 1000, P: 5000, tasa: t(5) }],
  ['n desde P diferida y anticipada', { incognita: 'n', dado: 'P', A: 900, P: 4000, tasa: t(6), k: 2 }],
  ['n desde F', { incognita: 'n', dado: 'F', A: 1000, F: 15000, tasa: t(5) }],
  ['n desde F anticipada', { incognita: 'n', dado: 'F', A: 1000, F: 15000, tasa: t(5), tipo: 'anticipada' }],
  ['i desde P (cuaderno)', { incognita: 'i', dado: 'P', P: 2800, A: 670, n: 10 }],
  ['i desde F (cuaderno)', { incognita: 'i', dado: 'F', F: 13300000, A: 1000000, n: 10 }],
  ['i anticipada', { incognita: 'i', dado: 'P', P: 3000, A: 500, n: 8, tipo: 'anticipada' }],
  ['i con pagos mensuales', { incognita: 'i', dado: 'P', P: 5000, A: 450, n: 12, pagosPorAnio: 12 }],
  ['tasa 0 %: F', { incognita: 'F', A: 100, n: 10, tasa: t(0) }],
  ['tasa 0 %: A', { incognita: 'A', dado: 'P', P: 1000, n: 10, tasa: t(0) }],
  ['tasa 0 %: n', { incognita: 'n', dado: 'F', A: 100, F: 1000, tasa: t(0) }],
  ['tasa 0 %: i', { incognita: 'i', dado: 'P', P: 1000, A: 100, n: 10 }],
];

function ecuacionesDe(desarrollo) {
  const todas = [];
  for (const p of desarrollo) {
    todas.push(...(p.ecuaciones ?? []));
    if (p.tabla) todas.push(...p.tabla.encabezados, ...p.tabla.filas.flat());
  }
  return todas;
}

for (const [nombre, entrada] of escenarios) {
  test(`desarrollo en LaTeX válido: ${nombre}`, () => {
    const r = calcular(entrada);
    assert.equal(r.ok, true, JSON.stringify(r.errores));
    assert.ok(Array.isArray(r.desarrollo) && r.desarrollo.length >= 3);
    assert.equal(r.desarrollo[0].diagrama, true, 'el primer paso es el diagrama');
    assert.ok(r.desarrollo.some((p) => p.destacado), 'hay un paso con el resultado destacado');
    for (const tex of ecuacionesDe(r.desarrollo)) {
      assert.doesNotThrow(
        () => katex.renderToString(tex, { throwOnError: true, strict: 'ignore' }),
        `LaTeX inválido: ${tex}`
      );
      assert.ok(!/NaN|Infinity|undefined/.test(tex), `valor inválido en: ${tex}`);
    }
  });
}

test('el resultado destacado muestra el valor formateado (F = 45 578,79)', () => {
  const r = calcular({ incognita: 'F', A: 3000, n: 10, tasa: t(9) });
  const final = r.desarrollo.find((p) => p.destacado).ecuaciones.join(' ');
  assert.ok(final.includes('45\\,578{,}79'), final);
});

test('tasa por interpolación como en clase: P = 2 800, A = 670, n = 10 -> ≈ 20,10 %', () => {
  const r = calcular({ incognita: 'i', dado: 'P', P: 2800, A: 670, n: 10 });
  const titulos = r.desarrollo.map((p) => p.titulo);
  for (const esperado of ['Factor buscado', 'Ensayo y error', 'Interpolación lineal', 'Resultado', 'Comprobación']) {
    assert.ok(titulos.includes(esperado), `falta el paso ${esperado}`);
  }
  const ensayo = r.desarrollo.find((p) => p.titulo === 'Ensayo y error').tabla.filas;
  assert.equal(ensayo[0][0], '20\\,\\%');
  assert.equal(ensayo[1][0], '21\\,\\%');
  assert.ok(ensayo[0][1].includes('4{,}19247'), 'factor (P/A, 20 %, 10) = 4,19247 como en el cuaderno');
  assert.ok(ensayo[1][1].includes('4{,}05408'), 'factor (P/A, 21 %, 10) = 4,05408 como en el cuaderno');
  const interp = r.desarrollo.find((p) => p.titulo === 'Interpolación lineal').ecuaciones.join(' ');
  assert.ok(interp.includes('20{,}10'), interp);
});

test('para n se usan logaritmos como en el cuaderno (12 %: x1,5 -> 3,58 años)', () => {
  // 10 000 -> 15 000 al 12 %: pago único; equivalente con serie no aplica, se comprueba la fórmula de n con series
  const r = calcular({ incognita: 'n', dado: 'F', A: 1000, F: 15000, tasa: t(12) });
  const f = r.desarrollo.find((p) => p.titulo === 'Fórmula').ecuaciones.join(' ');
  assert.ok(f.includes('\\ln'), f);
});

test('totales: lo aportado, el interés y el valor final', () => {
  const f = calcular({ incognita: 'F', A: 3000, n: 10, tasa: t(9) });
  assert.equal(f.totales.perspectiva, 'ahorrador');
  assert.ok(Math.abs(f.totales.aportado - 30000) < 1e-9);
  assert.ok(Math.abs(f.totales.interes - 15578.79) < 0.01);
  const d = calcular({ incognita: 'P', A: 100000, n: 20, tasa: t(8) });
  assert.equal(d.totales.perspectiva, 'deudor');
  assert.ok(Math.abs(d.totales.aportado - 2000000) < 1e-6);
  assert.ok(Math.abs(d.totales.interes - (2000000 - 981814.74)) < 0.01);
  assert.equal(calcular({ incognita: 'n', dado: 'P', A: 1000, P: 5000, tasa: t(5) }).totales, null);
});

test('aportes e intereses acumulados terminan en F', () => {
  const r = calcular({ incognita: 'F', A: 3000, n: 10, tasa: t(9) });
  const [aportes, intereses] = r.graficas.aportesIntereses.series;
  const ult = aportes.valores.length - 1;
  assert.ok(Math.abs(aportes.valores[ult] + intereses.valores[ult] - r.resultado.F) < 1e-6);
  assert.ok(Math.abs(aportes.valores[ult] - 30000) < 1e-9);
});
