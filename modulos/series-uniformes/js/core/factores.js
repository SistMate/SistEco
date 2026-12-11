// Factores de serie uniforme. i es DECIMAL (0.08), n es número de periodos.
// Se usan expm1/log1p para mantener precisión con tasas muy pequeñas.

const EPS = 1e-12;

const potencia = (i, n) => Math.expm1(n * Math.log1p(i)); // (1+i)^n - 1

// (F/A, i, n) = [(1+i)^n - 1] / i
export function factorFA(i, n) {
  return Math.abs(i) < EPS ? n : potencia(i, n) / i;
}

// (A/F, i, n) = i / [(1+i)^n - 1]
export function factorAF(i, n) {
  return Math.abs(i) < EPS ? 1 / n : i / potencia(i, n);
}

// (P/A, i, n) = [1 - (1+i)^-n] / i
export function factorPA(i, n) {
  return Math.abs(i) < EPS ? n : -potencia(i, -n) / i;
}

// (A/P, i, n) = i / [1 - (1+i)^-n]
export function factorAP(i, n) {
  return Math.abs(i) < EPS ? 1 / n : i / -potencia(i, -n);
}

// Factores de pago único (se usan para series diferidas y anticipadas)
export const factorFP = (i, n) => Math.pow(1 + i, n); // (F/P, i, n)
export const factorPF = (i, n) => Math.pow(1 + i, -n); // (P/F, i, n)

export const FORMULAS = {
  FA: '(F/A, i, n) = [(1+i)^n − 1] / i',
  AF: '(A/F, i, n) = i / [(1+i)^n − 1]',
  PA: '(P/A, i, n) = [1 − (1+i)^−n] / i',
  AP: '(A/P, i, n) = i / [1 − (1+i)^−n]',
  PF: '(P/F, i, n) = (1+i)^−n',
  FP: '(F/P, i, n) = (1+i)^n',
};
