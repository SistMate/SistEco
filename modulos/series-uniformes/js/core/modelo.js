// Modelo único de serie uniforme.
//
//   tipo 'ordinaria'  : A al FINAL de cada periodo (periodos k+1 ... k+n)
//   tipo 'anticipada' : A al INICIO de cada periodo (periodos 1 ... n), k debe ser 0
//   k = periodos de diferimiento (P está en t = 0 y el primer pago llega después de k periodos)
//
//   P = A · (P/A,i,n) · (1+i)^-k · u        F = A · (F/A,i,n) · u
//   donde u = (1+i) si es anticipada y u = 1 si es ordinaria.
//   F se mide al final del último periodo de pago.

import { factorFA, factorPA } from './factores.js';
import { ErrorEconomico } from '../../../../compartido/js/errores.js';

const u = (i, tipo) => (tipo === 'anticipada' ? 1 + i : 1);

export function calcularP({ A, i, n, tipo = 'ordinaria', k = 0 }) {
  return A * factorPA(i, n) * Math.pow(1 + i, -k) * u(i, tipo);
}

export function calcularF({ A, i, n, tipo = 'ordinaria' }) {
  return A * factorFA(i, n) * u(i, tipo);
}

export function calcularAdesdeP({ P, i, n, tipo = 'ordinaria', k = 0 }) {
  return (P * Math.pow(1 + i, k)) / (factorPA(i, n) * u(i, tipo));
}

export function calcularAdesdeF({ F, i, n, tipo = 'ordinaria' }) {
  return F / (factorFA(i, n) * u(i, tipo));
}

// Número de pagos. Resultado NO entero (se redondea hacia arriba en la interfaz).
export function calcularN({ A, i, dado, valor, tipo = 'ordinaria', k = 0 }) {
  if (i === 0) return valor / A; // con i = 0 todo es lineal: n = monto / A
  const uu = u(i, tipo);
  if (dado === 'P') {
    const Peq = (valor * Math.pow(1 + i, k)) / uu; // = A·(P/A,i,n)
    const arg = 1 - (Peq * i) / A;
    if (arg <= 0) {
      throw new ErrorEconomico(
        'Con ese pago A no alcanzan a cubrirse los intereses: la deuda nunca se termina de pagar. Sube A o baja P.',
        'A'
      );
    }
    return -Math.log(arg) / Math.log1p(i);
  }
  const Feq = valor / uu; // = A·(F/A,i,n)
  return Math.log1p((Feq * i) / A) / Math.log1p(i);
}

// Tasa por periodo, por bisección sobre el modelo completo (sirve para anticipada y diferida).
export function calcularI({ A, n, dado, valor, tipo = 'ordinaria', k = 0 }) {
  const f = dado === 'P'
    ? (i) => calcularP({ A, i, n, tipo, k })
    : (i) => calcularF({ A, i, n, tipo });
  const total = A * n; // valor con i = 0

  if (dado === 'P') {
    if (valor > total + 1e-9) {
      throw new ErrorEconomico('P es mayor que A·n: eso implicaría una tasa negativa.', 'P');
    }
  } else if (valor < total - 1e-9) {
    throw new ErrorEconomico('F es menor que A·n: eso implicaría una tasa negativa.', 'F');
  }
  if (Math.abs(valor - total) < 1e-9) return 0;

  // f decrece con i (caso P) o crece con i (caso F).
  const creciente = dado === 'F';
  let lo = 0;
  let hi = 1;
  let guardia = 0;
  while ((creciente ? f(hi) < valor : f(hi) > valor) && guardia++ < 60) hi *= 2;

  for (let it = 0; it < 200; it++) {
    const mid = (lo + hi) / 2;
    const fm = f(mid);
    if ((fm < valor) === creciente) lo = mid; else hi = mid;
    if (hi - lo < 1e-14) break;
  }
  return (lo + hi) / 2;
}

/**
 * Resuelve la incógnita pedida.
 * entrada = { incognita: 'F'|'P'|'A'|'n'|'i',
 *             dado: 'P'|'F'   (necesario si la incógnita es A, n o i),
 *             A, P, F, i, n, tipo, k }
 * Devuelve todos los valores del problema ya completados.
 */
export function resolver(entrada) {
  const { incognita, dado, tipo = 'ordinaria', k = 0 } = entrada;
  let { A, P, F, i, n } = entrada;

  switch (incognita) {
    case 'F':
      F = calcularF({ A, i, n, tipo });
      P = calcularP({ A, i, n, tipo, k });
      break;
    case 'P':
      P = calcularP({ A, i, n, tipo, k });
      F = calcularF({ A, i, n, tipo });
      break;
    case 'A':
      A = dado === 'P'
        ? calcularAdesdeP({ P, i, n, tipo, k })
        : calcularAdesdeF({ F, i, n, tipo });
      P = calcularP({ A, i, n, tipo, k });
      F = calcularF({ A, i, n, tipo });
      break;
    case 'n':
      n = calcularN({ A, i, dado, valor: dado === 'P' ? P : F, tipo, k });
      P = calcularP({ A, i, n, tipo, k });
      F = calcularF({ A, i, n, tipo });
      break;
    case 'i':
      i = calcularI({ A, n, dado, valor: dado === 'P' ? P : F, tipo, k });
      P = calcularP({ A, i, n, tipo, k });
      F = calcularF({ A, i, n, tipo });
      break;
    default:
      throw new ErrorEconomico(`Incógnita no válida: ${incognita}`, 'incognita');
  }
  return { A, P, F, i, n, tipo, k };
}
