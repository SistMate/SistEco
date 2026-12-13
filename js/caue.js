
/* ==========================================================================
   caue.js | Grupo 16 | CAUE (Persona 2)
   --------------------------------------------------------------------------
   Calcula el Costo Anual Uniforme Equivalente.
   Depende de los factores definidos en formulas.js.
   Todo vive dentro del objeto global G16.
   La tasa i siempre entra como decimal (10 % = 0.10).
   ========================================================================== */

(function (global) {
  const G16 = global.G16 || {};

  // ---------------------------------------------------------
  // 1. VALIDACIONES
  // ---------------------------------------------------------

  function validarAlternativa(alt) {
    if (!alt || typeof alt !== 'object') {
      throw new Error('Debe proporcionar una alternativa válida.');
    }

    if (
      typeof alt.inversion !== 'number' ||
      !Number.isFinite(alt.inversion)
    ) {
      throw new Error('La inversión debe ser un número válido.');
    }

    if (
      typeof alt.vida !== 'number' ||
      !Number.isInteger(alt.vida) ||
      alt.vida < 1
    ) {
      throw new Error('La vida útil debe ser un entero mayor o igual a 1.');
    }

    const costo = alt.costoAnual ?? 0;
    const residual = alt.valorResidual ?? 0;

    if (typeof costo !== 'number' || !Number.isFinite(costo)) {
      throw new Error('El costo anual debe ser un número válido.');
    }

    if (typeof residual !== 'number' || !Number.isFinite(residual)) {
      throw new Error('El valor residual debe ser un número válido.');
    }

    if (typeof alt.inversion !== 'number') {
      throw new Error('La inversión debe ser numérica.');
    }

    return {
      inversion: alt.inversion,
      costoAnual: costo,
      valorResidual: residual,
      vida: alt.vida
    };
  }

  function validarTasa(i) {
    if (typeof i !== 'number' || !Number.isFinite(i) || i <= 0) {
      throw new Error(
        'La tasa i debe ser un número decimal mayor que 0 (ej. 0.10).'
      );
    }
  }

  function obtenerFactores(i, n) {
    if (
      typeof G16.factorAP !== 'function' ||
      typeof G16.factorAF !== 'function'
    ) {
      throw new Error(
        'No se encontraron los factores financieros. Cargue formulas.js primero.'
      );
    }

    return {
      ap: G16.factorAP(i, n),
      af: G16.factorAF(i, n)
    };
  }

  // ---------------------------------------------------------
  // 2. CÁLCULO DEL CAUE
  // ---------------------------------------------------------

  /*
    Fórmula:
    CAUE = costoAnual + inversion(A/P) - valorResidual(A/F)
  */

  function caue(alt, i) {
    const datos = validarAlternativa(alt);
    validarTasa(i);

    const factores = obtenerFactores(i, datos.vida);

    const recuperacionCapital =
      datos.inversion * factores.ap;

    const recuperacionResidual =
      datos.valorResidual * factores.af;

    return (
      datos.costoAnual +
      recuperacionCapital -
      recuperacionResidual
    );
  }

  // ---------------------------------------------------------
  // 3. CAUE PARA VARIOS CICLOS
  // ---------------------------------------------------------

  /*
    Considera la reinversión al terminar cada ciclo.
    Se calcula el valor presente de todas las inversiones,
    costos anuales y valores residuales, y luego se convierte
    al costo anual equivalente del horizonte completo.

    Para ciclos idénticos debe dar el mismo resultado que caue().
  */

  function caueCiclos(alt, i, ciclos) {
    const datos = validarAlternativa(alt);
    validarTasa(i);

    if (
      typeof ciclos !== 'number' ||
      !Number.isInteger(ciclos) ||
      ciclos < 1
    ) {
      throw new Error('Los ciclos deben ser un entero mayor o igual a 1.');
    }

    const vidaTotal = datos.vida * ciclos;

    let valorPresenteTotal = 0;

    for (let ciclo = 0; ciclo < ciclos; ciclo++) {
      const inicio = ciclo * datos.vida;
      const fin = inicio + datos.vida;

      // Inversión al inicio de cada ciclo.
      valorPresenteTotal +=
        datos.inversion * Math.pow(1 + i, -inicio);

      // Costos anuales durante el ciclo.
      for (let periodo = 1; periodo <= datos.vida; periodo++) {
        const tiempo = inicio + periodo;

        valorPresenteTotal +=
          datos.costoAnual * Math.pow(1 + i, -tiempo);
      }

      // Valor residual al finalizar el ciclo.
      valorPresenteTotal -=
        datos.valorResidual * Math.pow(1 + i, -fin);
    }

    const factorAPTotal = G16.factorAP(i, vidaTotal);

    return valorPresenteTotal * factorAPTotal;
  }

  // ---------------------------------------------------------
  // 4. COMPARACIÓN DE ALTERNATIVAS
  // ---------------------------------------------------------

  function compararCaue(altA, altB, i) {
    validarTasa(i);

    const caueA = caue(altA, i);
    const caueB = caue(altB, i);

    const diferencia = Math.abs(caueA - caueB);

    let ganadora = null;

    // Gana el menor CAUE.
    // Una diferencia inferior a 0.005 se considera empate.

    if (diferencia >= 0.005) {
      ganadora = caueA < caueB ? 'A' : 'B';
    }

    return {
      altA: validarAlternativa(altA),
      altB: validarAlternativa(altB),
      i,
      caueA,
      caueB,
      ganadora,
      diferencia
    };
  }

  // ---------------------------------------------------------
  // 5. CONFIGURACIÓN DEL FORMULARIO
  // ---------------------------------------------------------

  const CONFIG_CAUE = {
    title: 'Grupo 16 · CAUE (Costo Anual Uniforme Equivalente)',

    desc:
      'Compara dos alternativas de inversión mediante el Costo Anual Uniforme Equivalente. La alternativa con el menor CAUE representa el menor costo anual.',

    fields: [
      {
        id: 'i',
        label: 'Tasa de interés (i) en porcentaje',
        placeholder: 'Ej. 10',
        type: 'number',
        step: 'any',
        hint: 'Ejemplo: 10 para una tasa del 10 %.'
      },

      {
        id: 'inversionA',
        label: 'Inversión inicial - Alternativa A',
        placeholder: 'Ej. 50000',
        type: 'number',
        step: 'any'
      },
      {
        id: 'costoA',
        label: 'Costo anual - Alternativa A',
        placeholder: 'Ej. 5000',
        type: 'number',
        step: 'any'
      },
      {
        id: 'vrA',
        label: 'Valor residual - Alternativa A',
        placeholder: 'Ej. 5000',
        type: 'number',
        step: 'any'
      },
      {
        id: 'vidaA',
        label: 'Vida útil (años) - Alternativa A',
        placeholder: 'Ej. 5',
        type: 'number',
        step: '1'
      },

      {
        id: 'inversionB',
        label: 'Inversión inicial - Alternativa B',
        placeholder: 'Ej. 70000',
        type: 'number',
        step: 'any'
      },
      {
        id: 'costoB',
        label: 'Costo anual - Alternativa B',
        placeholder: 'Ej. 4000',
        type: 'number',
        step: 'any'
      },
      {
        id: 'vrB',
        label: 'Valor residual - Alternativa B',
        placeholder: 'Ej. 8000',
        type: 'number',
        step: 'any'
      },
      {
        id: 'vidaB',
        label: 'Vida útil (años) - Alternativa B',
        placeholder: 'Ej. 6',
        type: 'number',
        step: '1'
      }
    ],

    example: {
      i: 10,
      inversionA: 50000,
      costoA: 5000,
      vrA: 5000,
      vidaA: 5,
      inversionB: 70000,
      costoB: 4000,
      vrB: 8000,
      vidaB: 6
    }
  };

  // ---------------------------------------------------------
  // 6. FORMATO DE NÚMEROS
  // ---------------------------------------------------------

  function formatoNumero(valor) {
    return Number(valor).toLocaleString('es-BO', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 4
    });
  }

  function formatoFactor(valor) {
    return Number(valor).toFixed(8);
  }

  // ---------------------------------------------------------
  // 6B. GRÁFICAS SVG (mismo estilo que vaue.js)
  // ---------------------------------------------------------
  // Funciones puras: reciben datos y devuelven texto HTML/SVG.
  // No usan librerías externas ni tocan el DOM.
  // Convención de pizarra para CAUE: los costos van hacia abajo (+)
  // y el valor residual hacia arriba (−), porque reduce el costo.

  const COLOR_CAUE = {
    inversion: '#ef4444',
    costo: '#f59e0b',
    residual: '#3b82f6',
    caue: '#8b5cf6',
    mejor: '#10b981',
    peor: '#f59e0b',
    neutro: '#0284c7'
  };

  const SVG_ANCHO = 680;
  const SVG_X0 = 110;
  const SVG_XN = 590;
  const SUB_P = 'A<tspan dy="3" font-size="8">P</tspan><tspan dy="-3"> = P(A/P, i, n)</tspan>';
  const SUB_VR = 'A<tspan dy="3" font-size="8">VR</tspan><tspan dy="-3"> = VR(A/F, i, n)</tspan>';

  function moneda(valor) {
    if (typeof global.fmtMoney === 'function') {
      return global.fmtMoney(valor);
    }
    return '$ ' + Number(valor).toLocaleString('es-BO', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    });
  }

  function monedaConSigno(valor) {
    return (valor < 0 ? '−' : '') + moneda(Math.abs(valor));
  }

  function formatoTasa(valor) {
    return Number(valor).toLocaleString('es-BO', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 4
    });
  }

  function r(v) {
    return Math.round(v * 10) / 10;
  }

  // Evita que un error en una gráfica rompa el resultado numérico.
  function seguro(fn) {
    try {
      return fn();
    } catch (e) {
      if (global.console) console.warn('Gráfica CAUE no disponible:', e);
      return '';
    }
  }

  function svgTexto(x, y, contenido, op = {}) {
    return `<text x="${r(x)}" y="${r(y)}" text-anchor="${op.ancla || 'middle'}" font-size="${op.tam || 11}" font-weight="${op.peso || 500}" fill="${op.color || 'currentColor'}" fill-opacity="${op.opacidad ?? 1}">${contenido}</text>`;
  }

  // Flecha vertical: si yHasta < yDesde apunta hacia arriba.
  function svgFlecha(x, yDesde, yHasta, color, grosor = 2.5) {
    const dir = yHasta < yDesde ? -1 : 1;
    const yBase = yHasta - dir * 8;
    return `<line x1="${r(x)}" y1="${r(yDesde)}" x2="${r(x)}" y2="${r(yBase)}" stroke="${color}" stroke-width="${grosor}" stroke-linecap="round"/>` +
      `<polygon points="${r(x - 5)},${r(yBase)} ${r(x + 5)},${r(yBase)} ${r(x)},${r(yHasta)}" fill="${color}"/>`;
  }

  function svgEje(y, n) {
    const paso = (SVG_XN - SVG_X0) / n;
    let s = `<line x1="${SVG_X0 - 15}" y1="${y}" x2="${SVG_XN + 28}" y2="${y}" stroke="currentColor" stroke-width="1.6"/>` +
      `<polygon points="${SVG_XN + 28},${y - 4} ${SVG_XN + 36},${y} ${SVG_XN + 28},${y + 4}" fill="currentColor"/>` +
      svgTexto(SVG_XN + 42, y + 4, 't', { tam: 11, peso: 700, ancla: 'start' });

    for (let k = 0; k <= n; k++) {
      const x = r(SVG_X0 + k * paso);
      s += `<line x1="${x}" y1="${y - 4}" x2="${x}" y2="${y + 4}" stroke="currentColor" stroke-width="1.4"/>`;
      // Como en pizarra: solo se rotulan 0, 1 y n.
      if (k === 0 || k === 1 || k === n) {
        s += svgTexto(x + 3, y + 14, String(k), { tam: 10, ancla: 'start', opacidad: 0.8 });
      }
    }
    return s;
  }

  // Serie uniforme de 1 a n dibujada como rectángulo (estilo del docente):
  // flechas solo en t = 1 y t = n unidas por la línea del borde.
  // alto < 0 dibuja hacia arriba.
  function svgBloque(y, n, alto, color) {
    const x1 = SVG_X0 + (SVG_XN - SVG_X0) / n;
    const yTope = y + alto;
    let s = '';
    if (n > 1) {
      s += `<rect x="${r(x1)}" y="${r(Math.min(y, yTope))}" width="${r(SVG_XN - x1)}" height="${Math.abs(alto)}" fill="${color}" fill-opacity="0.08"/>`;
      s += `<line x1="${r(x1)}" y1="${r(yTope)}" x2="${SVG_XN}" y2="${r(yTope)}" stroke="${color}" stroke-width="2"/>`;
      s += svgFlecha(SVG_XN, y, yTope, color, 2.5);
    }
    s += svgFlecha(x1, y, yTope, color, 2.5);
    return s;
  }

  function centroSerie(n) {
    return (SVG_X0 + (SVG_XN - SVG_X0) / n + SVG_XN) / 2;
  }

  // Texto dentro del rectángulo (si n = 1 se coloca a la izquierda de la flecha).
  function etiquetaSerie(n, y, texto, color, tam = 12) {
    if (n === 1) {
      return svgTexto(SVG_XN - 10, y, texto, { tam, peso: 700, ancla: 'end', color });
    }
    return svgTexto(centroSerie(n), y, texto, { tam, peso: 700, color });
  }

  function svgContenedor(contenido, alto, titulo) {
    return `<div class="overflow-x-auto"><svg viewBox="0 0 ${SVG_ANCHO} ${alto}" class="w-full min-w-[560px] h-auto text-slate-700 dark:text-slate-200" role="img" aria-label="${titulo}" font-family="Inter, system-ui, sans-serif">${contenido}</svg></div>`;
  }

  // Nivel 1: flujo de caja original de t = 0 a t = n (estilo pizarra).
  // Costos hacia abajo (+), valor residual hacia arriba (−).
  function svgFlujoCaue(d, i) {
    const y = 120;
    const alto = 50;
    const n = d.vida;
    let s = '';

    s += svgTexto(8, 18, `i = ${formatoTasa(i * 100)} %`, { tam: 12, peso: 700, ancla: 'start' });
    s += svgTexto(8, y - 22, '(−) Valor residual', { peso: 700, ancla: 'start', color: COLOR_CAUE.residual });
    s += svgTexto(8, y + 30, '(+) Costos', { peso: 700, ancla: 'start', color: COLOR_CAUE.inversion });

    if (d.costoAnual > 0) {
      s += svgBloque(y, n, alto, COLOR_CAUE.costo);
      s += etiquetaSerie(n, y + 34, 'C = ' + moneda(d.costoAnual) + '/periodo', COLOR_CAUE.costo);
    }

    s += svgEje(y, n);

    if (d.inversion > 0) {
      s += svgFlecha(SVG_X0, y, y + 95, COLOR_CAUE.inversion, 3);
      s += svgTexto(SVG_X0, y + 112, moneda(d.inversion), { tam: 13, peso: 800, color: COLOR_CAUE.inversion });
      s += svgTexto(SVG_X0, y + 130, 'Inversión (P)', { peso: 700, color: COLOR_CAUE.inversion });
      s += svgTexto(SVG_X0, y + 146, SUB_P, { tam: 10, opacidad: 0.85 });
    }

    if (d.valorResidual > 0) {
      s += svgFlecha(SVG_XN, y, y - 50, COLOR_CAUE.residual, 3);
      s += svgTexto(SVG_XN, y - 58, 'VR = ' + moneda(d.valorResidual), { tam: 13, peso: 800, color: COLOR_CAUE.residual });
      s += svgTexto(SVG_XN, y - 74, SUB_VR, { tam: 10, opacidad: 0.85 });
      s += svgTexto(SVG_XN, y - 89, 'Valor residual (VR)', { peso: 700, color: COLOR_CAUE.residual });
    }

    return svgContenedor(s, 285, 'Flujo de caja original');
  }

  // Nivel 2: serie uniforme equivalente A = CAUE de 1 a n (rectángulo).
  function svgSerieCaue(n, valor, i) {
    const alto = 35;
    const abajo = valor >= 0;
    const y = abajo ? 45 : 100;
    let s = '';

    s += svgTexto(8, 18, `i = ${formatoTasa(i * 100)} %`, { tam: 12, peso: 700, ancla: 'start' });
    s += svgTexto(8, abajo ? y + 24 : y - 15, abajo ? '(+) Costo' : '(−) Ahorro', { peso: 700, ancla: 'start', color: COLOR_CAUE.caue });

    if (Math.abs(valor) >= 0.005) s += svgBloque(y, n, abajo ? alto : -alto, COLOR_CAUE.caue);
    s += svgEje(y, n);
    s += etiquetaSerie(n, abajo ? y + alto + 20 : y - alto - 10, 'A = CAUE = ' + monedaConSigno(valor) + '/periodo', COLOR_CAUE.caue, 13);

    return svgContenedor(s, 130, 'Serie uniforme equivalente');
  }

  function htmlTarjetaFormula(color, titulo, formula, calculo) {
    return `
          <div class="rounded-xl border p-3 bg-white/70 dark:bg-slate-900/40" style="border-color:${color}66">
            <div class="flex items-center gap-2 text-xs font-bold" style="color:${color}">
              <span class="inline-block w-2.5 h-2.5 rounded-full" style="background:${color}"></span>${titulo}
            </div>
            <p class="mt-1 text-sm font-semibold text-slate-800 dark:text-slate-100">${formula}</p>
            <p class="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">${calculo}</p>
          </div>`;
  }

  function htmlLeyendaCaue(d, f, valor) {
    const aP = d.inversion * f.ap;
    const aVR = d.valorResidual * f.af;

    return `
          <div class="grid grid-cols-1 sm:grid-cols-3 gap-2">
            ${htmlTarjetaFormula(COLOR_CAUE.inversion, 'Inversión P · Recuperación de capital',
              '+P · [ i / (1 − (1+i)<sup>−n</sup>) ]',
              `${moneda(d.inversion)} × ${formatoFactor(f.ap)} = ${moneda(aP)}`)}
            ${htmlTarjetaFormula(COLOR_CAUE.costo, 'Costo anual · Serie uniforme',
              '+C',
              d.costoAnual > 0
                ? `${moneda(d.costoAnual)} por periodo`
                : 'Sin costo anual (C = 0): no aporta.')}
            ${htmlTarjetaFormula(COLOR_CAUE.residual, 'Valor residual VR · Fondo de amortización',
              '−VR · [ i / ((1+i)<sup>n</sup> − 1) ]',
              d.valorResidual > 0
                ? `−${moneda(d.valorResidual)} × ${formatoFactor(f.af)} = ${monedaConSigno(-aVR)}`
                : 'Sin valor residual (VR = 0): no aporta.')}
          </div>
          <p class="text-xs text-center text-slate-600 dark:text-slate-300 tabular-nums">
            CAUE = ${moneda(d.costoAnual)} + ${moneda(aP)} − ${moneda(aVR)} =
            <strong style="color:${COLOR_CAUE.caue}">${monedaConSigno(valor)}</strong>
          </p>`;
  }

  function htmlDiagramasCaue(letra, d, i, f, valor) {
    return seguro(() => `
          <div class="mt-4 space-y-3">
            <div class="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 p-3">
              <p class="text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400 mb-2">
                Nivel 1 · Flujo de caja original (t = 0 … ${d.vida})
              </p>
              ${svgFlujoCaue(d, i)}
            </div>
            <div class="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 p-3">
              <p class="text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400 mb-2">
                Nivel 2 · Serie uniforme equivalente (A = CAUE ${letra})
              </p>
              ${svgSerieCaue(d.vida, valor, i)}
            </div>
            ${htmlLeyendaCaue(d, f, valor)}
          </div>`);
  }

  // Barras horizontales respecto a la línea base 0.
  function svgBarras(filas, etiquetaCero) {
    const izq = 100;
    const ancho = 400;
    const alto = 50 + (filas.length - 1) * 46 + 30;
    const valores = filas.map(f => f.valor);
    const min = Math.min(0, ...valores);
    const max = Math.max(0, ...valores);
    const rango = (max - min) || 1;
    const xCero = izq + (-min / rango) * ancho;
    let s = '';

    filas.forEach((f, j) => {
      const yc = 50 + j * 46;
      const w = Math.max(2, (Math.abs(f.valor) / rango) * ancho);
      const x = f.valor >= 0 ? xCero : xCero - w;
      s += svgTexto(10, yc + 4, f.etiqueta, { tam: 12, peso: 700, ancla: 'start' });
      s += `<rect x="${r(x)}" y="${yc - 13}" width="${r(w)}" height="26" rx="6" fill="${f.color}"/>`;
      s += svgTexto(670, yc + 4, monedaConSigno(f.valor), { tam: 12, peso: 700, ancla: 'end', color: f.color });
    });

    s += `<line x1="${r(xCero)}" y1="26" x2="${r(xCero)}" y2="${alto - 6}" stroke="currentColor" stroke-width="1.4" stroke-dasharray="4 3"/>`;
    s += svgTexto(xCero, 18, etiquetaCero, { tam: 10, peso: 700, opacidad: 0.8 });

    return svgContenedor(s, alto, 'Comparación de alternativas');
  }

  function htmlComparacionCaue(caueA, caueB, ganadora, diferencia, vidaA, vidaB) {
    return seguro(() => {
      const colorDe = letra => {
        if (ganadora === null) return COLOR_CAUE.neutro;
        return ganadora === letra ? COLOR_CAUE.mejor : COLOR_CAUE.peor;
      };

      const tarjeta = (letra, valor) => {
        const gana = ganadora === letra;
        const insignia = gana
          ? '<span class="text-xs font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-200">✓ Conviene (Menor CAUE)</span>'
          : '';
        const borde = gana
          ? 'border-emerald-400 dark:border-emerald-600 bg-emerald-50/60 dark:bg-emerald-900/20'
          : 'border-slate-200 dark:border-slate-700';
        return `
                  <div class="rounded-xl border p-3 ${borde}">
                    <div class="flex flex-wrap items-center justify-between gap-2">
                      <span class="text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">CAUE ${letra}</span>
                      ${insignia}
                    </div>
                    <p class="mt-1 text-xl font-extrabold tabular-nums" style="color:${colorDe(letra)}">${monedaConSigno(valor)}</p>
                  </div>`;
      };

      const alerta = ganadora === null
        ? '<div class="rounded-lg p-3 text-sm font-semibold bg-amber-50 text-amber-800 border border-amber-200 dark:bg-amber-900/30 dark:text-amber-200 dark:border-amber-800">⚖ Empate técnico: ambos CAUE son equivalentes.</div>'
        : '';

      const notaVidas = vidaA !== vidaB
        ? `<p class="text-xs text-slate-500 dark:text-slate-400">Vidas útiles distintas (n<sub>A</sub> = ${vidaA}, n<sub>B</sub> = ${vidaB}): el CAUE permite compararlas sin buscar un horizonte común.</p>`
        : '';

      return `
              <div class="rounded-xl border border-slate-200 dark:border-slate-700 p-4 space-y-3">
                <h3 class="font-bold text-lg">Comparación gráfica: CAUE A vs CAUE B</h3>
                <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  ${tarjeta('A', caueA)}
                  ${tarjeta('B', caueB)}
                </div>
                ${alerta}
                <div class="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3">
                  ${svgBarras([
                    { etiqueta: 'CAUE A', valor: caueA, color: colorDe('A') },
                    { etiqueta: 'CAUE B', valor: caueB, color: colorDe('B') }
                  ], '0')}
                </div>
                <p class="text-sm font-semibold tabular-nums">Diferencia |CAUE A − CAUE B| = ${moneda(diferencia)}</p>
                ${notaVidas}
              </div>`;
    });
  }

  // ---------------------------------------------------------
  // 7. RESULTADO HTML PASO A PASO
  // ---------------------------------------------------------

  function htmlResultadoCaue(resultado) {
    if (!resultado || !['A', 'B', null].includes(resultado.ganadora)) {
      throw new Error('El resultado de comparación no es válido.');
    }

    const {
      altA,
      altB,
      i,
      caueA,
      caueB,
      ganadora,
      diferencia
    } = resultado;

    const datosA = validarAlternativa(altA);
    const datosB = validarAlternativa(altB);

    validarTasa(i);

    const factoresA = obtenerFactores(i, datosA.vida);
    const factoresB = obtenerFactores(i, datosB.vida);

    const nombreGanadora =
      ganadora === null
        ? 'Empate técnico: ambas alternativas tienen costos equivalentes.'
        : `La alternativa ${ganadora} tiene el menor CAUE y es la más económica.`;

    const resultadoGanador =
      ganadora === null
        ? 'No existe una alternativa ganadora.'
        : `Alternativa ${ganadora}`;

    return `
      <div class="space-y-5">

        <div class="rounded-xl p-4 bg-blue-50 dark:bg-blue-900/20">
          <h3 class="font-bold text-lg mb-2">
            Cálculo del CAUE
          </h3>
          <p class="text-sm">
            Se utiliza la fórmula:
          </p>
          <p class="font-bold text-center my-3">
            CAUE = Costo anual + Inversión(A/P) - VR(A/F)
          </p>
          <p class="text-sm">
            Tasa de interés: ${formatoNumero(i * 100)} %
          </p>
        </div>

        ${htmlComparacionCaue(caueA, caueB, ganadora, diferencia, datosA.vida, datosB.vida)}

        <div class="rounded-xl border border-slate-200 dark:border-slate-700 p-4">
          <h3 class="font-bold text-lg mb-3">
            Alternativa A
          </h3>

          <p>Inversión: ${formatoNumero(datosA.inversion)}</p>
          <p>Costo anual: ${formatoNumero(datosA.costoAnual)}</p>
          <p>Valor residual: ${formatoNumero(datosA.valorResidual)}</p>
          <p>Vida útil: ${datosA.vida} años</p>

          <hr class="my-3">

          <p class="font-semibold">Paso 1: Factor A/P</p>
          <p>A/P = ${formatoFactor(factoresA.ap)}</p>

          <p class="font-semibold mt-3">Paso 2: Factor A/F</p>
          <p>A/F = ${formatoFactor(factoresA.af)}</p>

          <p class="font-semibold mt-3">Paso 3: Sustituir en la fórmula</p>
          <p>
            CAUE A =
            ${formatoNumero(datosA.costoAnual)}
            + ${formatoNumero(datosA.inversion)}
            × ${formatoFactor(factoresA.ap)}
            - ${formatoNumero(datosA.valorResidual)}
            × ${formatoFactor(factoresA.af)}
          </p>

          <p class="font-bold text-lg mt-3">
            CAUE A = ${formatoNumero(caueA)}
          </p>

          ${htmlDiagramasCaue('A', datosA, i, factoresA, caueA)}
        </div>

        <div class="rounded-xl border border-slate-200 dark:border-slate-700 p-4">
          <h3 class="font-bold text-lg mb-3">
            Alternativa B
          </h3>

          <p>Inversión: ${formatoNumero(datosB.inversion)}</p>
          <p>Costo anual: ${formatoNumero(datosB.costoAnual)}</p>
          <p>Valor residual: ${formatoNumero(datosB.valorResidual)}</p>
          <p>Vida útil: ${datosB.vida} años</p>

          <hr class="my-3">

          <p class="font-semibold">Paso 1: Factor A/P</p>
          <p>A/P = ${formatoFactor(factoresB.ap)}</p>

          <p class="font-semibold mt-3">Paso 2: Factor A/F</p>
          <p>A/F = ${formatoFactor(factoresB.af)}</p>

          <p class="font-semibold mt-3">Paso 3: Sustituir en la fórmula</p>
          <p>
            CAUE B =
            ${formatoNumero(datosB.costoAnual)}
            + ${formatoNumero(datosB.inversion)}
            × ${formatoFactor(factoresB.ap)}
            - ${formatoNumero(datosB.valorResidual)}
            × ${formatoFactor(factoresB.af)}
          </p>

          <p class="font-bold text-lg mt-3">
            CAUE B = ${formatoNumero(caueB)}
          </p>

          ${htmlDiagramasCaue('B', datosB, i, factoresB, caueB)}
        </div>

        <div class="rounded-xl p-4 bg-emerald-50 dark:bg-emerald-900/20">
          <h3 class="font-bold text-lg mb-2">
            Comparación final
          </h3>

          <p>CAUE A: ${formatoNumero(caueA)}</p>
          <p>CAUE B: ${formatoNumero(caueB)}</p>
          <p>Diferencia: ${formatoNumero(diferencia)}</p>

          <hr class="my-3">

          <p class="font-bold text-lg">
            ${resultadoGanador}
          </p>

          <p class="mt-2">
            ${nombreGanadora}
          </p>

          <p class="text-sm mt-2">
            Criterio: gana la alternativa con el menor Costo Anual
            Uniforme Equivalente.
          </p>
        </div>

      </div>
    `;
  }

  // ---------------------------------------------------------
  // 8. EXPORTACIÓN AL OBJETO GLOBAL G16
  // ---------------------------------------------------------

  G16.caue = caue;
  G16.caueCiclos = caueCiclos;
  G16.compararCaue = compararCaue;
  G16.CONFIG_CAUE = CONFIG_CAUE;
  G16.htmlResultadoCaue = htmlResultadoCaue;

  global.G16 = G16;

})(globalThis);
