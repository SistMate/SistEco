// Desarrollo de la operación "como en el cuaderno": diagrama, datos, fórmula, sustitución,
// valor de los factores, resultado y comprobación. Todo en LaTeX (se dibuja con KaTeX).
//
// Paso = {
//   titulo: string,
//   texto?: string,                       explicación corta en texto plano
//   ecuaciones?: string[],                cada una en LaTeX, en modo bloque
//   tabla?: { encabezados: string[], filas: string[][] }   celdas en LaTeX
//   diagrama?: true,                      la interfaz inserta aquí el diagrama de flujo de caja
//   destacado?: true                      el paso del resultado final
// }

import { formatearNumero } from '../../../../compartido/js/formato.js';
import { factorFA, factorAF, factorPA, factorAP } from './factores.js';
import { calcularP, calcularF } from './modelo.js';

// ---------- Formato LaTeX ----------
// 45578.789 -> 45\,578{,}79   (espacio fino para miles, coma decimal)
const N = (x, d = 2) =>
  formatearNumero(x, { decimales: d }).replace(',', '{,}').replace(/ /g, '\\,');

// Igual pero sin ceros sobrantes: 0.0900 -> 0{,}09
const L = (x, max = 6) => {
  let s = formatearNumero(x, { decimales: max });
  if (s.includes(',')) s = s.replace(/0+$/, '').replace(/,$/, '');
  return s.replace(',', '{,}').replace(/ /g, '\\,');
};
const PCT = (i, max = 4) => `${L(i * 100, max)}\\,\\%`;
const txt = (x, d = 2) => formatearNumero(x, { decimales: d }); // para texto plano

// Corchetes de cada factor, simbólicos o con números
const corchete = {
  FA: (i, n) => `\\left[\\frac{(1+${i})^{${n}}-1}{${i}}\\right]`,
  PA: (i, n) => `\\left[\\frac{1-(1+${i})^{-${n}}}{${i}}\\right]`,
  AF: (i, n) => `\\left[\\frac{${i}}{(1+${i})^{${n}}-1}\\right]`,
  AP: (i, n) => `\\left[\\frac{${i}}{1-(1+${i})^{-${n}}}\\right]`,
};
const NOTACION = { FA: 'F/A', PA: 'P/A', AF: 'A/F', AP: 'A/P' };

function explicacionDiagrama({ perspectiva, tipo, k, A, n }) {
  const cuando = tipo === 'anticipada'
    ? 'al inicio de cada periodo (el primero en el instante 0)'
    : k > 0
      ? `al final de cada periodo, pero el primero llega recién en el periodo ${k + 1} (diferimiento k = ${k})`
      : 'al final de cada periodo';
  return perspectiva === 'ahorrador'
    ? `Depositas el pago uniforme A ${cuando}, durante ${n} periodos. Al final se acumula F. Las flechas hacia abajo son dinero que sale y la flecha hacia arriba es lo que tienes al final.`
    : `Recibes P hoy y lo devuelves con ${n} pagos iguales A, ${cuando}. La flecha hacia arriba es el dinero que recibes y las flechas hacia abajo son los pagos.`;
}

function pasoDatos({ datos, resultado }) {
  const { incognita, dado, tipo, k } = datos;
  const { A, P, F, i, n } = resultado;
  const eq = [];
  const conocido = (sim, valor) => eq.push(`${sim} = ${valor}`);
  const buscado = (sim) => eq.push(`${sim} = \\;?`);

  if (incognita === 'A') buscado('A'); else conocido('A', N(A));
  if (incognita === 'P') buscado('P');
  else if ((incognita === 'A' || incognita === 'n' || incognita === 'i') && dado === 'P') conocido('P', N(P));
  if (incognita === 'F') buscado('F');
  else if ((incognita === 'A' || incognita === 'n' || incognita === 'i') && dado === 'F') conocido('F', N(F));
  if (incognita === 'n') buscado('n'); else conocido('n', `${n}\\ \\text{periodos}`);
  if (incognita === 'i') buscado('i'); else conocido('i', `${PCT(i)}\\ \\text{por periodo}`);
  if (k > 0) conocido('k', `${k}\\ \\text{periodos}`);

  const clase = tipo === 'anticipada' ? 'anticipada (los pagos van al inicio de cada periodo)'
    : k > 0 ? 'ordinaria diferida (los pagos van al final de cada periodo y empiezan tras k periodos)'
      : 'ordinaria (los pagos van al final de cada periodo)';
  return {
    titulo: 'Datos del problema',
    texto: `Serie ${clase}. Lo que se busca está marcado con «?».`,
    ecuaciones: eq,
  };
}

function pasoTasa({ datos, resultado }) {
  const { tasaInfo, pagosPorAnio } = datos;
  if (!tasaInfo) return null;
  const j = tasaInfo.valorPct / 100;
  const i = resultado.i;
  const eq = [];
  if (tasaInfo.tipo === 'nominal') {
    const m = tasaInfo.capitalizacionesAnio;
    const ie = Math.pow(1 + j / m, m) - 1;
    eq.push(`i_e = \\left(1+\\frac{j}{m}\\right)^{m}-1 = \\left(1+\\frac{${L(j)}}{${L(m)}}\\right)^{${L(m)}}-1 = ${PCT(ie)}`);
    eq.push(`i = (1+i_e)^{1/${L(pagosPorAnio)}}-1 = ${PCT(i)}`);
    return { titulo: 'Tasa por periodo de pago', texto: `La tasa es nominal (${txt(j * 100, 2)} %, capitalizable ${m} veces al año). Primero se pasa a efectiva anual y luego a efectiva por periodo de pago.`, ecuaciones: eq };
  }
  if (tasaInfo.base === 'anual' && pagosPorAnio !== 1) {
    eq.push(`i = (1+i_e)^{1/${L(pagosPorAnio)}}-1 = (1+${L(j)})^{1/${L(pagosPorAnio)}}-1 = ${PCT(i)}`);
    return { titulo: 'Tasa por periodo de pago', texto: `La tasa efectiva es anual, pero hay ${txt(pagosPorAnio, 2)} pagos al año: se convierte a la tasa de cada periodo de pago.`, ecuaciones: eq };
  }
  return null;
}

// ---------- Interpolación lineal (método del cuaderno para hallar i) ----------
function pasosTasaPorInterpolacion({ datos, resultado }) {
  const { dado, tipo, k } = datos;
  const { A, P, F, i, n } = resultado;
  const objetivo = dado === 'P' ? P : F;
  const valor = (tasa) => (dado === 'P' ? calcularP({ A, i: tasa, n, tipo, k }) : calcularF({ A, i: tasa, n, tipo }));
  const factor = (tasa) => valor(tasa) / A;
  const fObj = objetivo / A;
  const sim = dado === 'P' ? 'P' : 'F';
  const nombreFactor = dado === 'P' ? 'P/A' : 'F/A';

  const iPct = i * 100;
  const paso = iPct >= 2 ? 1 : iPct >= 0.2 ? 0.1 : 0.01;
  const lo = Math.floor(iPct / paso + 1e-9) * paso;
  const hi = lo + paso;
  const f1 = factor(lo / 100);
  const f2 = factor(hi / 100);

  const pasos = [];
  pasos.push({
    titulo: 'Factor buscado',
    texto: 'La tasa no se puede despejar con una fórmula. Se calcula el valor que debería tener el factor y se busca la tasa que lo produce.',
    ecuaciones: [
      `\\frac{${sim}}{A} = \\frac{${N(objetivo)}}{${N(A)}} = ${N(fObj, 5)}`,
      `\\text{es decir: }\\ (${nombreFactor},\\ i,\\ ${n}) = ${N(fObj, 5)}`,
    ],
  });

  pasos.push({
    titulo: 'Ensayo y error',
    texto: `Se prueban tasas hasta encontrar dos que encierren ${txt(fObj, 5)}. ${dado === 'P' ? 'Al subir la tasa el factor baja.' : 'Al subir la tasa el factor sube.'}`,
    tabla: {
      encabezados: ['i', `(${nombreFactor},\\ i,\\ ${n})`, '\\text{¿encierra el valor?}'],
      filas: dado === 'P'
        ? [[`${L(lo)}\\,\\%`, N(f1, 5), `${N(f1, 5)} \\ge ${N(fObj, 5)}`], [`${L(hi)}\\,\\%`, N(f2, 5), `${N(f2, 5)} \\le ${N(fObj, 5)}`]]
        : [[`${L(lo)}\\,\\%`, N(f1, 5), `${N(f1, 5)} \\le ${N(fObj, 5)}`], [`${L(hi)}\\,\\%`, N(f2, 5), `${N(f2, 5)} \\ge ${N(fObj, 5)}`]],
    },
  });

  const ia = lo + paso * ((fObj - f1) / (f2 - f1));
  pasos.push({
    titulo: 'Interpolación lineal',
    texto: 'Se supone que entre las dos tasas el factor cambia en línea recta, y se calcula en qué punto de ese tramo está el valor buscado.',
    ecuaciones: [
      `\\frac{i-${L(lo)}}{${L(hi)}-${L(lo)}} = \\frac{${N(fObj, 5)}-${N(f1, 5)}}{${N(f2, 5)}-${N(f1, 5)}}`,
      `i \\approx ${L(lo)} + ${L(paso)}\\cdot\\frac{${N(fObj - f1, 5)}}{${N(f2 - f1, 5)}} = ${N(ia, 2)}\\,\\%`,
    ],
  });
  return { pasos, aprox: ia };
}

/**
 * @param {object} p { datos, resultado, perspectiva }
 */
export function generarDesarrollo({ datos, resultado, perspectiva }) {
  const { incognita, dado, tipo, k, pagosPorAnio } = datos;
  const { A, P, F, i, n } = resultado;
  const ant = tipo === 'anticipada';
  const pasos = [];

  pasos.push({
    titulo: 'Diagrama de flujo de caja',
    texto: explicacionDiagrama({ perspectiva, tipo, k, A, n }),
    diagrama: true,
  });
  pasos.push(pasoDatos({ datos, resultado }));
  const tasa = pasoTasa({ datos, resultado });
  if (tasa) pasos.push(tasa);

  const I = L(i); // tasa decimal para sustituir
  const f5 = (x) => N(x, 5);
  const ajusteAnt = ant ? '\\,(1+i)' : '';
  const ajusteAntNum = ant ? `\\,(1+${I})` : '';

  // Caso especial: tasa 0 (las fórmulas dividen entre cero)
  if (i === 0 && incognita !== 'i') {
    const eq = {
      F: `F = A\\cdot n = ${N(A)}\\cdot ${n} = ${N(F)}`,
      P: `P = A\\cdot n = ${N(A)}\\cdot ${n} = ${N(P)}`,
      A: dado === 'P' ? `A = \\frac{P}{n} = \\frac{${N(P)}}{${n}} = ${N(A)}` : `A = \\frac{F}{n} = \\frac{${N(F)}}{${n}} = ${N(A)}`,
      n: `n = \\frac{${dado === 'P' ? 'P' : 'F'}}{A} = \\frac{${N(dado === 'P' ? P : F)}}{${N(A)}} = ${L(n, 4)}`,
    }[incognita];
    pasos.push({
      titulo: 'Resultado (tasa 0 %)',
      texto: 'Sin interés el dinero no cambia con el tiempo, así que las fórmulas con factores se reducen a una multiplicación simple.',
      ecuaciones: [eq],
      destacado: true,
    });
    return pasos;
  }

  if (incognita === 'F') {
    pasos.push({
      titulo: 'Fórmula',
      texto: 'Valor futuro de una serie uniforme: cada pago se lleva al final con su interés compuesto y se suman.',
      ecuaciones: [`F = A\\,${corchete.FA('i', 'n')}${ajusteAnt}`, `F = A\\,(${NOTACION.FA},\\ i,\\ n)${ajusteAnt}`],
    });
    pasos.push({
      titulo: 'Sustitución',
      ecuaciones: [`F = ${N(A)}\\,${corchete.FA(I, n)}${ajusteAntNum}`],
    });
    const fa = factorFA(i, n);
    pasos.push({
      titulo: 'Valor del factor',
      texto: k > 0 ? 'El diferimiento k no cambia F, porque F se mide al final del último pago.' : '',
      ecuaciones: [
        `(${NOTACION.FA},\\ ${PCT(i)},\\ ${n}) = ${corchete.FA(I, n)} = ${f5(fa)}`,
        ...(ant ? [`(1+i) = ${f5(1 + i)}`] : []),
      ],
    });
    pasos.push({
      titulo: 'Resultado',
      texto: 'El producto se calcula con todos los decimales; por eso puede diferir en centavos de multiplicar los números redondeados.',
      ecuaciones: [`F = ${N(A)}\\cdot ${f5(fa)}${ant ? `\\cdot ${f5(1 + i)}` : ''} = \\boxed{${N(F)}}`],
      destacado: true,
    });
  } else if (incognita === 'P') {
    const ajusteDif = k > 0 ? '\\,(1+i)^{-k}' : '';
    const ajusteDifNum = k > 0 ? `\\,(1+${I})^{-${k}}` : '';
    pasos.push({
      titulo: 'Fórmula',
      texto: 'Valor presente de una serie uniforme: cada pago se descuenta hasta hoy y se suman.',
      ecuaciones: [`P = A\\,${corchete.PA('i', 'n')}${ajusteDif}${ajusteAnt}`, `P = A\\,(${NOTACION.PA},\\ i,\\ n)${ajusteDif}${ajusteAnt}`],
    });
    pasos.push({
      titulo: 'Sustitución',
      ecuaciones: [`P = ${N(A)}\\,${corchete.PA(I, n)}${ajusteDifNum}${ajusteAntNum}`],
    });
    const pa = factorPA(i, n);
    pasos.push({
      titulo: 'Valor del factor',
      ecuaciones: [
        `(${NOTACION.PA},\\ ${PCT(i)},\\ ${n}) = ${corchete.PA(I, n)} = ${f5(pa)}`,
        ...(k > 0 ? [`(1+i)^{-k} = (1+${I})^{-${k}} = ${f5(Math.pow(1 + i, -k))}`] : []),
        ...(ant ? [`(1+i) = ${f5(1 + i)}`] : []),
      ],
    });
    pasos.push({
      titulo: 'Resultado',
      ecuaciones: [`P = ${N(A)}\\cdot ${f5(pa)}${k > 0 ? `\\cdot ${f5(Math.pow(1 + i, -k))}` : ''}${ant ? `\\cdot ${f5(1 + i)}` : ''} = \\boxed{${N(P)}}`],
      destacado: true,
    });
  } else if (incognita === 'A') {
    const esP = dado === 'P';
    const fac = esP ? factorAP(i, n) : factorAF(i, n);
    const clave = esP ? 'AP' : 'AF';
    const base = esP ? 'P' : 'F';
    const baseVal = esP ? P : F;
    const ajusteDif = esP && k > 0 ? '\\,(1+i)^{k}' : '';
    const ajusteDifNum = esP && k > 0 ? `\\,(1+${I})^{${k}}` : '';
    const dividir = ant ? '\\Big/(1+i)' : '';
    const dividirNum = ant ? `\\Big/(1+${I})` : '';
    pasos.push({
      titulo: 'Fórmula',
      texto: esP
        ? 'Pago uniforme que saldaría una deuda P: es el inverso del factor del valor presente.'
        : 'Depósito uniforme que forma un monto F: es el inverso del factor del valor futuro.',
      ecuaciones: [`A = ${base}${ajusteDif}\\,${corchete[clave]('i', 'n')}${dividir}`, `A = ${base}${ajusteDif}\\,(${NOTACION[clave]},\\ i,\\ n)${dividir}`],
    });
    pasos.push({ titulo: 'Sustitución', ecuaciones: [`A = ${N(baseVal)}${ajusteDifNum}\\,${corchete[clave](I, n)}${dividirNum}`] });
    pasos.push({
      titulo: 'Valor del factor',
      ecuaciones: [
        `(${NOTACION[clave]},\\ ${PCT(i)},\\ ${n}) = ${corchete[clave](I, n)} = ${f5(fac)}`,
        ...(esP && k > 0 ? [`(1+i)^{k} = (1+${I})^{${k}} = ${f5(Math.pow(1 + i, k))}`] : []),
        ...(ant ? [`(1+i) = ${f5(1 + i)}`] : []),
      ],
    });
    pasos.push({
      titulo: 'Resultado',
      ecuaciones: [`A = ${N(baseVal)}${esP && k > 0 ? `\\cdot ${f5(Math.pow(1 + i, k))}` : ''}\\cdot ${f5(fac)}${ant ? `\\div ${f5(1 + i)}` : ''} = \\boxed{${N(A)}}`],
      destacado: true,
    });
    // Comprobación: volver a calcular la incógnita original con el A encontrado
    if (esP) {
      const Pc = calcularP({ A, i, n, tipo, k });
      pasos.push({ titulo: 'Comprobación', texto: 'Se vuelve a calcular P con el A encontrado; debe dar el valor de partida.', ecuaciones: [`P = ${N(A)}\\cdot ${f5(factorPA(i, n))}${k > 0 ? `\\cdot ${f5(Math.pow(1 + i, -k))}` : ''}${ant ? `\\cdot ${f5(1 + i)}` : ''} = ${N(Pc)}\\ \\checkmark`] });
    } else {
      const Fc = calcularF({ A, i, n, tipo });
      pasos.push({ titulo: 'Comprobación', texto: 'Se vuelve a calcular F con el A encontrado; debe dar el valor de partida.', ecuaciones: [`F = ${N(A)}\\cdot ${f5(factorFA(i, n))}${ant ? `\\cdot ${f5(1 + i)}` : ''} = ${N(Fc)}\\ \\checkmark`] });
    }
  } else if (incognita === 'n') {
    const esP = dado === 'P';
    const uu = ant ? 1 + i : 1;
    const eq = esP ? (P * Math.pow(1 + i, k)) / uu : F / uu;
    const nombreEq = esP ? 'P_{eq}' : 'F_{eq}';
    const argLog = esP ? 1 - (eq * i) / A : 1 + (eq * i) / A;
    const lnArg = Math.log(argLog);
    const lnBase = Math.log1p(i);
    const aj = [];
    if (esP && (k > 0 || ant)) {
      aj.push(`P_{eq} = \\frac{P${k > 0 ? '\\,(1+i)^{k}' : ''}}{${ant ? '(1+i)' : '1'}} = ${N(eq)}`);
    } else if (!esP && ant) {
      aj.push(`F_{eq} = \\frac{F}{(1+i)} = ${N(eq)}`);
    }
    pasos.push({
      titulo: 'Fórmula',
      texto: 'El número de periodos está en el exponente, así que se despeja con logaritmos.',
      ecuaciones: [
        esP ? `n = \\frac{-\\ln\\left(1-\\dfrac{${nombreEq}\\,i}{A}\\right)}{\\ln(1+i)}` : `n = \\frac{\\ln\\left(1+\\dfrac{${nombreEq}\\,i}{A}\\right)}{\\ln(1+i)}`,
        ...aj,
      ],
    });
    pasos.push({
      titulo: 'Sustitución',
      ecuaciones: [
        esP
          ? `n = \\frac{-\\ln\\left(1-\\dfrac{${N(eq)}\\cdot ${I}}{${N(A)}}\\right)}{\\ln(1+${I})} = \\frac{-\\ln(${N(argLog, 6)})}{\\ln(${N(1 + i, 6)})}`
          : `n = \\frac{\\ln\\left(1+\\dfrac{${N(eq)}\\cdot ${I}}{${N(A)}}\\right)}{\\ln(1+${I})} = \\frac{\\ln(${N(argLog, 6)})}{\\ln(${N(1 + i, 6)})}`,
      ],
    });
    pasos.push({
      titulo: 'Resultado',
      texto: Number.isInteger(n)
        ? 'Es un número entero de pagos.'
        : `Como n no es entero, se necesitan ${Math.ceil(n)} pagos (el último sería menor que los demás).`,
      ecuaciones: [`n = \\frac{${N(esP ? -lnArg : lnArg, 6)}}{${N(lnBase, 6)}} = \\boxed{${L(n, 4)}\\ \\text{periodos}}`],
      destacado: true,
    });
  } else if (incognita === 'i') {
    if (i === 0) {
      pasos.push({
        titulo: 'Resultado',
        texto: 'El monto es exactamente A · n, así que no hay interés.',
        ecuaciones: ['i = \\boxed{0\\,\\%}'],
        destacado: true,
      });
    } else {
      const inter = pasosTasaPorInterpolacion({ datos, resultado });
      pasos.push(...inter.pasos);
      const ie = Math.pow(1 + i, pagosPorAnio) - 1;
      pasos.push({
        titulo: 'Resultado',
        texto: `La interpolación da ${txt(inter.aprox, 2)} %, una aproximación de clase. La calculadora refina el valor por iteración y obtiene la tasa exacta.`,
        ecuaciones: [
          `i \\approx ${N(inter.aprox, 2)}\\,\\%\\ \\text{(interpolación)}`,
          `i = \\boxed{${PCT(i)}}\\ \\text{por periodo (exacto)}`,
          ...(pagosPorAnio !== 1 ? [`i_e = (1+i)^{${L(pagosPorAnio)}}-1 = ${PCT(ie)}\\ \\text{efectiva anual}`] : []),
        ],
        destacado: true,
      });
      const Vc = dado === 'P' ? calcularP({ A, i, n, tipo, k }) : calcularF({ A, i, n, tipo });
      pasos.push({
        titulo: 'Comprobación',
        texto: `Con la tasa exacta, el valor ${dado} coincide con el dato.`,
        ecuaciones: [`${dado} = ${N(A)}\\cdot ${f5(Vc / A)} = ${N(Vc)}\\ \\checkmark`],
      });
    }
  }

  // Interpretación en palabras
  const frase = interpretacion({ datos, resultado, perspectiva });
  if (frase) pasos.push({ titulo: 'En palabras', texto: frase });
  return pasos;
}

function interpretacion({ datos, resultado, perspectiva }) {
  const { incognita, dado, tipo, k } = datos;
  const { A, P, F, i, n } = resultado;
  const cuando = tipo === 'anticipada' ? 'al inicio' : 'al final';
  const m = (x) => txt(x, 2);
  const tasa = `${txt(i * 100, 4).replace(/,?0+$/, '')} % por periodo`;
  const dif = k > 0 ? `, empezando después de ${k} periodos` : '';
  switch (incognita) {
    case 'F': return `Si aportas ${m(A)} ${cuando} de cada periodo durante ${n} periodos con ${tasa}, al final tendrás ${m(F)}.`;
    case 'P': return `${n} pagos de ${m(A)} ${cuando} de cada periodo${dif}, con ${tasa}, equivalen hoy a ${m(P)}.`;
    case 'A': return perspectiva === 'ahorrador'
      ? `Para reunir ${m(F)} en ${n} periodos con ${tasa}, necesitas aportar ${m(A)} ${cuando} de cada periodo.`
      : `Para pagar una deuda de ${m(P)} en ${n} periodos con ${tasa}${dif}, la cuota es de ${m(A)} ${cuando} de cada periodo.`;
    case 'n': return `Con pagos de ${m(A)} y ${tasa}, ${dado === 'P' ? `se paga una deuda de ${m(P)}` : `se reúnen ${m(F)}`} en ${txt(n, 2)} periodos.`;
    case 'i': return `Para que ${n} pagos de ${m(A)} equivalgan a ${dado === 'P' ? `${m(P)} hoy` : `${m(F)} al final`}, la tasa por periodo debe ser ${tasa}.`;
    default: return '';
  }
}
