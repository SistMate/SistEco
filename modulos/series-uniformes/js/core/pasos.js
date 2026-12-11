// Solución paso a paso, en texto plano. La interfaz decide cómo mostrarla.
// Paso = { titulo, lineas: [string] }

import { formatearNumero as num } from '../../../../compartido/js/formato.js';
import { FORMULAS, factorFA, factorAF, factorPA, factorAP } from './factores.js';

const pct = (i) => `${num(i * 100, { decimales: 4 }).replace(/,?0+$/, '')} %`;
const f5 = (x) => num(x, { decimales: 5 });
const m2 = (x) => num(x, { decimales: 2 });

export function generarPasos({ datos, resultado, tasaInfo }) {
  const { incognita, dado, tipo, k, pagosPorAnio } = datos;
  const { A, P, F, i, n } = resultado;
  const pasos = [];
  const ant = tipo === 'anticipada';

  // 1. Datos
  const conocidos = [];
  if (incognita !== 'A') conocidos.push(`A = ${m2(A)}`);
  if (incognita === 'A' && dado === 'P') conocidos.push(`P = ${m2(P)}`);
  if (incognita === 'A' && dado === 'F') conocidos.push(`F = ${m2(F)}`);
  if (['n', 'i'].includes(incognita)) conocidos.push(dado === 'P' ? `P = ${m2(P)}` : `F = ${m2(F)}`);
  if (incognita !== 'n') conocidos.push(`n = ${n}`);
  if (incognita !== 'i') conocidos.push(`i = ${pct(i)} por periodo`);
  if (k > 0) conocidos.push(`k = ${k} periodos de diferimiento`);
  pasos.push({
    titulo: 'Datos del problema',
    lineas: [
      `Serie ${ant ? 'anticipada (pagos al inicio de cada periodo)' : 'ordinaria (pagos al final de cada periodo)'}${k > 0 ? ' diferida' : ''}.`,
      ...conocidos,
      `Incógnita: ${incognita}`,
    ],
  });

  // 2. Conversión de tasa
  if (incognita !== 'i' && tasaInfo) {
    const lineas = [];
    const j = tasaInfo.valorPct / 100;
    if (tasaInfo.tipo === 'nominal') {
      const m = tasaInfo.capitalizacionesAnio;
      const ie = Math.pow(1 + j / m, m) - 1;
      lineas.push(`Tasa nominal ${pct(j)} capitalizable ${m} veces al año.`);
      lineas.push(`Efectiva anual: ie = (1 + j/m)^m − 1 = (1 + ${f5(j)}/${m})^${m} − 1 = ${pct(ie)}`);
      lineas.push(`Efectiva por periodo de pago (${pagosPorAnio} pagos/año): i = (1 + ie)^(1/${pagosPorAnio}) − 1 = ${pct(i)}`);
    } else if (tasaInfo.base === 'anual' && pagosPorAnio !== 1) {
      lineas.push(`Tasa efectiva anual ${pct(j)} → efectiva por periodo de pago (${pagosPorAnio} pagos/año):`);
      lineas.push(`i = (1 + ie)^(1/${pagosPorAnio}) − 1 = ${pct(i)}`);
    }
    if (lineas.length) pasos.push({ titulo: 'Tasa por periodo de pago', lineas });
  }

  // 3. Planteamiento y cálculo
  const ajusteAnt = ant ? ` · (1 + i)` : '';
  const ajusteDif = k > 0 ? ` · (P/F, i, k)` : '';

  if (incognita === 'F') {
    const fa = factorFA(i, n);
    pasos.push({
      titulo: 'Fórmula',
      lineas: [FORMULAS.FA, `F = A · (F/A, i, n)${ajusteAnt}`],
    });
    pasos.push({
      titulo: 'Factor',
      lineas: [`(F/A, ${pct(i)}, ${n}) = ${f5(fa)}`],
    });
    if (ant) pasos.push({ titulo: 'Ajuste por serie anticipada', lineas: [`(1 + i) = ${f5(1 + i)}`] });
    pasos.push({
      titulo: 'Resultado',
      lineas: [`F = ${m2(A)} · ${f5(fa)}${ant ? ` · ${f5(1 + i)}` : ''} = ${m2(F)}`],
    });
  } else if (incognita === 'P') {
    const pa = factorPA(i, n);
    pasos.push({
      titulo: 'Fórmula',
      lineas: [FORMULAS.PA, ...(k > 0 ? [FORMULAS.PF] : []), `P = A · (P/A, i, n)${ajusteDif}${ajusteAnt}`],
    });
    pasos.push({ titulo: 'Factor', lineas: [`(P/A, ${pct(i)}, ${n}) = ${f5(pa)}`] });
    if (k > 0) pasos.push({ titulo: 'Ajuste por diferimiento', lineas: [`(P/F, ${pct(i)}, ${k}) = ${f5(Math.pow(1 + i, -k))}`] });
    if (ant) pasos.push({ titulo: 'Ajuste por serie anticipada', lineas: [`(1 + i) = ${f5(1 + i)}`] });
    pasos.push({
      titulo: 'Resultado',
      lineas: [`P = ${m2(A)} · ${f5(pa)}${k > 0 ? ` · ${f5(Math.pow(1 + i, -k))}` : ''}${ant ? ` · ${f5(1 + i)}` : ''} = ${m2(P)}`],
    });
  } else if (incognita === 'A' && dado === 'P') {
    const ap = factorAP(i, n);
    pasos.push({
      titulo: 'Fórmula',
      lineas: [FORMULAS.AP, ...(k > 0 ? [FORMULAS.FP] : []), `A = P${k > 0 ? ' · (F/P, i, k)' : ''} · (A/P, i, n)${ant ? ' / (1 + i)' : ''}`],
    });
    pasos.push({ titulo: 'Factor', lineas: [`(A/P, ${pct(i)}, ${n}) = ${f5(ap)}`] });
    if (k > 0) pasos.push({ titulo: 'Ajuste por diferimiento', lineas: [`(F/P, ${pct(i)}, ${k}) = ${f5(Math.pow(1 + i, k))}`] });
    pasos.push({
      titulo: 'Resultado',
      lineas: [`A = ${m2(P)}${k > 0 ? ` · ${f5(Math.pow(1 + i, k))}` : ''} · ${f5(ap)}${ant ? ` / ${f5(1 + i)}` : ''} = ${m2(A)}`],
    });
  } else if (incognita === 'A' && dado === 'F') {
    const af = factorAF(i, n);
    pasos.push({
      titulo: 'Fórmula',
      lineas: [FORMULAS.AF, `A = F · (A/F, i, n)${ant ? ' / (1 + i)' : ''}`],
    });
    pasos.push({ titulo: 'Factor', lineas: [`(A/F, ${pct(i)}, ${n}) = ${f5(af)}`] });
    pasos.push({
      titulo: 'Resultado',
      lineas: [`A = ${m2(F)} · ${f5(af)}${ant ? ` / ${f5(1 + i)}` : ''} = ${m2(A)}`],
    });
  } else if (incognita === 'n') {
    pasos.push({
      titulo: 'Fórmula (se despeja n)',
      lineas: dado === 'P'
        ? ['n = −ln[1 − P_eq · i / A] / ln(1 + i)', ant || k > 0 ? 'donde P_eq = P · (1+i)^k / u  (u = 1 + i si es anticipada, 1 si es ordinaria)' : 'donde P_eq = P']
        : ['n = ln[1 + F_eq · i / A] / ln(1 + i)', ant ? 'donde F_eq = F / (1 + i)' : 'donde F_eq = F'],
    });
    pasos.push({
      titulo: 'Resultado',
      lineas: [
        `n = ${num(n, { decimales: 4 })} periodos`,
        Number.isInteger(n) ? 'Es un número entero de pagos.' : `Como no es entero, se necesitan ${Math.ceil(n)} pagos (el último sería menor al resto).`,
      ],
    });
  } else if (incognita === 'i') {
    pasos.push({
      titulo: 'Método',
      lineas: [
        'La tasa no se puede despejar de forma cerrada; se busca por aproximaciones sucesivas (bisección)',
        `hasta que ${dado === 'P' ? 'A · (P/A, i, n)' : 'A · (F/A, i, n)'} coincida con ${dado} = ${m2(dado === 'P' ? P : F)}.`,
      ],
    });
    pasos.push({
      titulo: 'Resultado',
      lineas: [`i = ${pct(i)} por periodo`, ...(pagosPorAnio !== 1 ? [`Efectiva anual = ${pct(Math.pow(1 + i, pagosPorAnio) - 1)}`] : [])],
    });
  }

  return pasos;
}
