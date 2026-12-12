/* ==========================================================================
   vaue.js  |  Grupo 16  |  VAUE (Persona 3)
   --------------------------------------------------------------------------
   Calcula el Valor Anual Uniforme Equivalente.
   Depende de los factores definidos en formulas.js.
   Todo vive dentro del objeto global G16. No usa import/export.
   La tasa i siempre entra como decimal (10 % = 0.10).
   ========================================================================== */

(function (global) {
    const G16 = global.G16 || {};

    // ---------------------------------------------------------
    // 1. VALIDACIONES Y FACTORES
    // ---------------------------------------------------------

    function validarTasa(i) {
        if (typeof i !== 'number' || !Number.isFinite(i) || i <= 0) {
            throw new Error(
                'La tasa i debe ser un número decimal mayor que 0 (ej. 0.08 para 8 %).'
            );
        }
    }

    function validarAlternativa(alt) {
        if (!alt || typeof alt !== 'object') {
            throw new Error('Debe proporcionar una alternativa válida.');
        }

        if (typeof alt.ingreso !== 'number' || !Number.isFinite(alt.ingreso)) {
            throw new Error('El ingreso anual debe ser un número válido.');
        }

        if (typeof alt.inversion !== 'number' || !Number.isFinite(alt.inversion)) {
            throw new Error('La inversión inicial debe ser un número válido.');
        }

        if (
            typeof alt.vida !== 'number' ||
            !Number.isInteger(alt.vida) ||
            alt.vida < 1
        ) {
            throw new Error('La vida útil debe ser un entero mayor o igual a 1.');
        }

        // Si falta costoOperativo o valorResidual, se toma como 0
        const costoOperativo = alt.costoOperativo ?? 0;
        const valorResidual = alt.valorResidual ?? 0;

        if (
            typeof costoOperativo !== 'number' ||
            !Number.isFinite(costoOperativo)
        ) {
            throw new Error('El costo operativo debe ser un número válido.');
        }

        if (typeof valorResidual !== 'number' || !Number.isFinite(valorResidual)) {
            throw new Error('El valor residual debe ser un número válido.');
        }

        return {
            ingreso: alt.ingreso,
            costoOperativo,
            inversion: alt.inversion,
            valorResidual,
            vida: alt.vida
        };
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
    // 2. CÁLCULO DEL VAUE
    // ---------------------------------------------------------

    /*
      Fórmula:
      VAUE = (ingreso - costoOperativo) - inversion * (A/P) + valorResidual * (A/F)
    */

    function vaue(alt, i) {
        const datos = validarAlternativa(alt);
        validarTasa(i);

        const factores = obtenerFactores(i, datos.vida);

        const flujoNetoAnual = datos.ingreso - datos.costoOperativo;
        const costoAnualInversion = datos.inversion * factores.ap;
        const ingresoAnualResidual = datos.valorResidual * factores.af;

        return flujoNetoAnual - costoAnualInversion + ingresoAnualResidual;
    }

    // ---------------------------------------------------------
    // 3. COMPARACIÓN DE ALTERNATIVAS
    // ---------------------------------------------------------

    function compararVaue(altA, altB, i) {
        validarTasa(i);

        const datosA = validarAlternativa(altA);
        const datosB = validarAlternativa(altB);

        const vaueA = vaue(datosA, i);
        const vaueB = vaue(datosB, i);

        const diferencia = Math.abs(vaueA - vaueB);

        let ganadora = null;

        // Reglas:
        // - Si ambos VAUE son negativos, ganadora es null (ninguna cumple con la TMA).
        // - Si la diferencia es menor a 0.005, es empate técnico (ganadora es null).
        // - En otro caso, gana el mayor VAUE.
        if (vaueA >= 0 || vaueB >= 0) {
            if (diferencia >= 0.005) {
                ganadora = vaueA > vaueB ? 'A' : 'B';
            }
        }

        return {
            altA: datosA,
            altB: datosB,
            i,
            vaueA,
            vaueB,
            ganadora,
            diferencia
        };
    }

    // ---------------------------------------------------------
    // 4. CONFIGURACIÓN DEL FORMULARIO
    // ---------------------------------------------------------

    const CONFIG_VAUE = {
        title: 'Grupo 16 · VAUE (Valor Anual Uniforme Equivalente)',

        desc:
            'Compara dos alternativas mediante el Valor Anual Uniforme Equivalente. Conviene la alternativa con el mayor VAUE, siempre que sea mayor o igual a cero (cumpla con la TMA).',

        fields: [
            {
                id: 'i',
                label: 'Tasa mínima atractiva - TMA (i) en porcentaje',
                placeholder: 'Ej. 10',
                type: 'number',
                step: 'any',
                hint: 'Ejemplo: 10 para una tasa del 10 %.'
            },

            {
                id: 'ingresoA',
                label: 'Ingreso anual - Alternativa A',
                placeholder: 'Ej. 95000',
                type: 'number',
                step: 'any'
            },
            {
                id: 'costoA',
                label: 'Costo operativo anual - Alternativa A',
                placeholder: 'Ej. 35000',
                type: 'number',
                step: 'any'
            },
            {
                id: 'inversionA',
                label: 'Inversión inicial - Alternativa A',
                placeholder: 'Ej. 150000',
                type: 'number',
                step: 'any'
            },
            {
                id: 'vrA',
                label: 'Valor residual - Alternativa A',
                placeholder: 'Ej. 10000',
                type: 'number',
                step: 'any'
            },
            {
                id: 'vidaA',
                label: 'Vida útil (periodos) - Alternativa A',
                placeholder: 'Ej. 5',
                type: 'number',
                step: '1'
            },

            {
                id: 'ingresoB',
                label: 'Ingreso anual - Alternativa B',
                placeholder: 'Ej. 92500',
                type: 'number',
                step: 'any'
            },
            {
                id: 'costoB',
                label: 'Costo operativo anual - Alternativa B',
                placeholder: 'Ej. 28500',
                type: 'number',
                step: 'any'
            },
            {
                id: 'inversionB',
                label: 'Inversión inicial - Alternativa B',
                placeholder: 'Ej. 130000',
                type: 'number',
                step: 'any'
            },
            {
                id: 'vrB',
                label: 'Valor residual - Alternativa B',
                placeholder: 'Ej. 10000',
                type: 'number',
                step: 'any'
            },
            {
                id: 'vidaB',
                label: 'Vida útil (periodos) - Alternativa B',
                placeholder: 'Ej. 3',
                type: 'number',
                step: '1'
            }
        ],

        example: {
            i: 10,
            ingresoA: 95000,
            costoA: 35000,
            inversionA: 150000,
            vrA: 10000,
            vidaA: 5,
            ingresoB: 92500,
            costoB: 28500,
            inversionB: 130000,
            vrB: 10000,
            vidaB: 3
        }
    };

    // ---------------------------------------------------------
    // 5. FORMATO DE NÚMEROS
    // ---------------------------------------------------------

    function formatoNumero(valor) {
        if (typeof global.fmtMoney === 'function') {
            return global.fmtMoney(valor);
        }
        return Number(valor).toLocaleString('es-BO', {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        });
    }

    function formatoTasa(valor) {
        return Number(valor).toLocaleString('es-BO', {
            minimumFractionDigits: 2,
            maximumFractionDigits: 4
        });
    }

    function formatoFactor(valor) {
        return Number(valor).toFixed(8);
    }

    // ---------------------------------------------------------
    // 6. GRÁFICAS SVG (Paso 1)
    // ---------------------------------------------------------
    // Funciones puras: reciben datos y devuelven texto HTML/SVG.
    // No usan librerías externas ni tocan el DOM.

    const COLOR_VAUE = {
        inversion: '#ef4444',
        ingreso: '#10b981',
        costo: '#f59e0b',
        neto: '#0284c7',
        residual: '#3b82f6',
        positivo: '#10b981',
        negativo: '#ef4444'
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

    function r(v) {
        return Math.round(v * 10) / 10;
    }

    // Evita que un error en una gráfica rompa el resultado numérico.
    function seguro(fn) {
        try {
            return fn();
        } catch (e) {
            if (global.console) console.warn('Gráfica VAUE no disponible:', e);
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
    function svgFlujoVaue(d, i) {
        const y = 165;
        const alto = 50;
        const n = d.vida;
        const neto = d.ingreso - d.costoOperativo;
        let s = '';

        s += svgTexto(8, 18, `TMA = ${formatoTasa(i * 100)} %`, { tam: 12, peso: 700, ancla: 'start' });
        s += svgTexto(8, y - 22, '(+) Ingresos', { peso: 700, ancla: 'start', color: COLOR_VAUE.ingreso });
        s += svgTexto(8, y + 30, '(−) Egresos', { peso: 700, ancla: 'start', color: COLOR_VAUE.inversion });

        if (d.ingreso > 0) {
            s += svgBloque(y, n, -alto, COLOR_VAUE.ingreso);
            s += etiquetaSerie(n, y - 20, 'I = ' + moneda(d.ingreso) + '/periodo', COLOR_VAUE.ingreso);
        }
        if (d.costoOperativo > 0) {
            s += svgBloque(y, n, alto, COLOR_VAUE.costo);
            s += etiquetaSerie(n, y + 34, 'C = ' + moneda(d.costoOperativo) + '/periodo', COLOR_VAUE.costo);
        }

        s += svgEje(y, n);

        if (d.inversion > 0) {
            s += svgFlecha(SVG_X0, y, y + 95, COLOR_VAUE.inversion, 3);
            s += svgTexto(SVG_X0, y + 112, monedaConSigno(-d.inversion), { tam: 13, peso: 800, color: COLOR_VAUE.inversion });
            s += svgTexto(SVG_X0, y + 130, 'Inversión (P)', { peso: 700, color: COLOR_VAUE.inversion });
            s += svgTexto(SVG_X0, y + 146, SUB_P, { tam: 10, opacidad: 0.85 });
        }

        if (d.valorResidual > 0) {
            const base = d.ingreso > 0 ? y - alto : y;
            s += svgFlecha(SVG_XN, base, base - 50, COLOR_VAUE.residual, 3);
            s += svgTexto(SVG_XN, base - 58, 'VR = ' + moneda(d.valorResidual), { tam: 13, peso: 800, color: COLOR_VAUE.residual });
            s += svgTexto(SVG_XN, base - 74, SUB_VR, { tam: 10, opacidad: 0.85 });
            s += svgTexto(SVG_XN, base - 89, 'Valor residual (VR)', { peso: 700, color: COLOR_VAUE.residual });
        }

        if (d.ingreso !== 0 || d.costoOperativo !== 0) {
            s += etiquetaSerie(n, y + 76, 'Flujo neto (I − C) = ' + monedaConSigno(neto) + '/periodo', COLOR_VAUE.neto);
        }

        return svgContenedor(s, 330, 'Flujo de caja original');
    }

    // Nivel 2: serie uniforme equivalente A = VAUE de 1 a n (rectángulo).
    function svgSerieVaue(n, valor, i) {
        const alto = 35;
        const arriba = valor >= 0;
        const y = arriba ? 100 : 45;
        const color = arriba ? COLOR_VAUE.positivo : COLOR_VAUE.negativo;
        let s = '';

        s += svgTexto(8, 18, `TMA = ${formatoTasa(i * 100)} %`, { tam: 12, peso: 700, ancla: 'start' });
        s += svgTexto(8, arriba ? y - 15 : y + 24, arriba ? '(+) Beneficio' : '(−) Pérdida', { peso: 700, ancla: 'start', color });

        if (Math.abs(valor) >= 0.005) s += svgBloque(y, n, arriba ? -alto : alto, color);
        s += svgEje(y, n);
        s += etiquetaSerie(n, arriba ? y - alto - 10 : y + alto + 20, 'A = VAUE = ' + monedaConSigno(valor) + '/periodo', color, 13);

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

    function htmlLeyendaVaue(d, f, valor) {
        const aP = d.inversion * f.ap;
        const aVR = d.valorResidual * f.af;
        const neto = d.ingreso - d.costoOperativo;

        return `
          <div class="grid grid-cols-1 sm:grid-cols-3 gap-2">
            ${htmlTarjetaFormula(COLOR_VAUE.inversion, 'Inversión P · Recuperación de capital',
                '−P · [ i / (1 − (1+i)<sup>−n</sup>) ]',
                `−${moneda(d.inversion)} × ${formatoFactor(f.ap)} = ${monedaConSigno(-aP)}`)}
            ${htmlTarjetaFormula(COLOR_VAUE.ingreso, 'Serie neta · Ingresos − Costos',
                '+(I − C)',
                `${moneda(d.ingreso)} − ${moneda(d.costoOperativo)} = ${monedaConSigno(neto)}`)}
            ${htmlTarjetaFormula(COLOR_VAUE.residual, 'Valor residual VR · Fondo de amortización',
                '+VR · [ i / ((1+i)<sup>n</sup> − 1) ]',
                d.valorResidual > 0
                    ? `+${moneda(d.valorResidual)} × ${formatoFactor(f.af)} = ${monedaConSigno(aVR)}`
                    : 'Sin valor residual (VR = 0): no aporta.')}
          </div>
          <p class="text-xs text-center text-slate-600 dark:text-slate-300 tabular-nums">
            VAUE = ${monedaConSigno(neto)} − ${moneda(aP)} + ${moneda(aVR)} =
            <strong style="color:${valor >= 0 ? COLOR_VAUE.positivo : COLOR_VAUE.negativo}">${monedaConSigno(valor)}</strong>
          </p>`;
    }

    function htmlDiagramasVaue(letra, d, i, f, valor) {
        return seguro(() => `
          <div class="mt-4 space-y-3">
            <div class="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 p-3">
              <p class="text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400 mb-2">
                Nivel 1 · Flujo de caja original (t = 0 … ${d.vida})
              </p>
              ${svgFlujoVaue(d, i)}
            </div>
            <div class="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 p-3">
              <p class="text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400 mb-2">
                Nivel 2 · Serie uniforme equivalente (A = VAUE ${letra})
              </p>
              ${svgSerieVaue(d.vida, valor, i)}
            </div>
            ${htmlLeyendaVaue(d, f, valor)}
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

    function htmlComparacionVaue(vaueA, vaueB, ganadora, diferencia, vidaA, vidaB) {
        return seguro(() => {
            const ambosNegativos = vaueA < 0 && vaueB < 0;
            const colorDe = v => (v >= 0 ? COLOR_VAUE.positivo : COLOR_VAUE.negativo);

            const tarjeta = (letra, valor) => {
                const gana = ganadora === letra;
                const insignia = gana
                    ? '<span class="text-xs font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-200">✓ Conviene (Mayor VAUE)</span>'
                    : '';
                const borde = gana
                    ? 'border-emerald-400 dark:border-emerald-600 bg-emerald-50/60 dark:bg-emerald-900/20'
                    : 'border-slate-200 dark:border-slate-700';
                return `
                  <div class="rounded-xl border p-3 ${borde}">
                    <div class="flex flex-wrap items-center justify-between gap-2">
                      <span class="text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">VAUE ${letra}</span>
                      ${insignia}
                    </div>
                    <p class="mt-1 text-xl font-extrabold tabular-nums" style="color:${colorDe(valor)}">${monedaConSigno(valor)}</p>
                  </div>`;
            };

            let alerta = '';
            if (ambosNegativos) {
                alerta = '<div class="rounded-lg p-3 text-sm font-semibold bg-red-50 text-red-800 border border-red-200 dark:bg-red-900/30 dark:text-red-200 dark:border-red-800">⚠ Ambos VAUE son negativos: ninguna alternativa cumple con la TMA.</div>';
            } else if (ganadora === null) {
                alerta = '<div class="rounded-lg p-3 text-sm font-semibold bg-amber-50 text-amber-800 border border-amber-200 dark:bg-amber-900/30 dark:text-amber-200 dark:border-amber-800">⚖ Empate técnico: ambos VAUE son equivalentes.</div>';
            }

            const notaVidas = vidaA !== vidaB
                ? `<p class="text-xs text-slate-500 dark:text-slate-400">Vidas útiles distintas (n<sub>A</sub> = ${vidaA}, n<sub>B</sub> = ${vidaB}): el VAUE permite compararlas sin buscar un horizonte común.</p>`
                : '';

            return `
              <div class="rounded-xl border border-slate-200 dark:border-slate-700 p-4 space-y-3">
                <h3 class="font-bold text-lg">Comparación gráfica: VAUE A vs VAUE B</h3>
                <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  ${tarjeta('A', vaueA)}
                  ${tarjeta('B', vaueB)}
                </div>
                ${alerta}
                <div class="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3">
                  ${svgBarras([
                      { etiqueta: 'VAUE A', valor: vaueA, color: colorDe(vaueA) },
                      { etiqueta: 'VAUE B', valor: vaueB, color: colorDe(vaueB) }
                  ], '0 (TMA)')}
                </div>
                <p class="text-sm font-semibold tabular-nums">Diferencia |VAUE A − VAUE B| = ${moneda(diferencia)}</p>
                ${notaVidas}
              </div>`;
        });
    }

    // ---------------------------------------------------------
    // 7. RESULTADO HTML PASO A PASO
    // ---------------------------------------------------------

    function htmlResultadoVaue(resultado) {
        if (!resultado || !['A', 'B', null].includes(resultado.ganadora)) {
            throw new Error('El resultado de comparación no es válido.');
        }

        const { altA, altB, i, vaueA, vaueB, ganadora, diferencia } = resultado;

        const datosA = validarAlternativa(altA);
        const datosB = validarAlternativa(altB);
        validarTasa(i);

        const factoresA = obtenerFactores(i, datosA.vida);
        const factoresB = obtenerFactores(i, datosB.vida);

        const ambosNegativos = vaueA < 0 && vaueB < 0;

        let tituloDecision;
        let mensajeDecision;
        let claseCajaDecision;

        if (ambosNegativos) {
            tituloDecision = 'Ninguna alternativa conviene';
            mensajeDecision =
                'Ambos VAUE son negativos; ninguna alternativa cumple con la TMA.';
            claseCajaDecision = 'bg-red-50 dark:bg-red-900/20 text-red-900 dark:text-red-100';
        } else if (ganadora === null) {
            tituloDecision = 'Empate técnico';
            mensajeDecision =
                'Ambas alternativas tienen un VAUE equivalente (diferencia menor a 0,005).';
            claseCajaDecision = 'bg-amber-50 dark:bg-amber-900/20';
        } else {
            tituloDecision = `Conviene la Alternativa ${ganadora}`;
            mensajeDecision = `La alternativa ${ganadora} presenta el mayor VAUE positivo y supera la TMA.`;
            claseCajaDecision = 'bg-emerald-50 dark:bg-emerald-900/20';
        }

        return `
      <div class="space-y-5">

        <div class="rounded-xl p-4 bg-blue-50 dark:bg-blue-900/20">
          <h3 class="font-bold text-lg mb-2">
            Cálculo del VAUE
          </h3>
          <p class="text-sm">
            Se utiliza la fórmula:
          </p>
          <p class="font-bold text-center my-3">
            VAUE = (Ingreso - Costo operativo) - Inversión(A/P) + VR(A/F)
          </p>
          <p class="text-sm">
            Tasa mínima atractiva (TMA): ${formatoTasa(i * 100)} %
          </p>
        </div>

        ${htmlComparacionVaue(vaueA, vaueB, ganadora, diferencia, datosA.vida, datosB.vida)}

        <div class="rounded-xl border border-slate-200 dark:border-slate-700 p-4">
          <h3 class="font-bold text-lg mb-3">
            Alternativa A
          </h3>

          <p>Ingreso anual: ${formatoNumero(datosA.ingreso)}</p>
          <p>Costo operativo: ${formatoNumero(datosA.costoOperativo)}</p>
          <p>Inversión inicial: ${formatoNumero(datosA.inversion)}</p>
          <p>Valor residual: ${formatoNumero(datosA.valorResidual)}</p>
          <p>Vida útil: ${datosA.vida} periodos</p>

          <hr class="my-3">

          <p class="font-semibold">Paso 1: Factor A/P</p>
          <p>A/P = ${formatoFactor(factoresA.ap)}</p>

          <p class="font-semibold mt-3">Paso 2: Factor A/F</p>
          <p>A/F = ${formatoFactor(factoresA.af)}</p>

          <p class="font-semibold mt-3">Paso 3: Sustituir en la fórmula</p>
          <p>
            VAUE A = (${formatoNumero(datosA.ingreso)} - ${formatoNumero(datosA.costoOperativo)})
            - ${formatoNumero(datosA.inversion)} × ${formatoFactor(factoresA.ap)}
            + ${formatoNumero(datosA.valorResidual)} × ${formatoFactor(factoresA.af)}
          </p>

          <p class="font-bold text-lg mt-3">
            VAUE A = ${formatoNumero(vaueA)}
          </p>

          ${htmlDiagramasVaue('A', datosA, i, factoresA, vaueA)}
        </div>

        <div class="rounded-xl border border-slate-200 dark:border-slate-700 p-4">
          <h3 class="font-bold text-lg mb-3">
            Alternativa B
          </h3>

          <p>Ingreso anual: ${formatoNumero(datosB.ingreso)}</p>
          <p>Costo operativo: ${formatoNumero(datosB.costoOperativo)}</p>
          <p>Inversión inicial: ${formatoNumero(datosB.inversion)}</p>
          <p>Valor residual: ${formatoNumero(datosB.valorResidual)}</p>
          <p>Vida útil: ${datosB.vida} periodos</p>

          <hr class="my-3">

          <p class="font-semibold">Paso 1: Factor A/P</p>
          <p>A/P = ${formatoFactor(factoresB.ap)}</p>

          <p class="font-semibold mt-3">Paso 2: Factor A/F</p>
          <p>A/F = ${formatoFactor(factoresB.af)}</p>

          <p class="font-semibold mt-3">Paso 3: Sustituir en la fórmula</p>
          <p>
            VAUE B = (${formatoNumero(datosB.ingreso)} - ${formatoNumero(datosB.costoOperativo)})
            - ${formatoNumero(datosB.inversion)} × ${formatoFactor(factoresB.ap)}
            + ${formatoNumero(datosB.valorResidual)} × ${formatoFactor(factoresB.af)}
          </p>

          <p class="font-bold text-lg mt-3">
            VAUE B = ${formatoNumero(vaueB)}
          </p>

          ${htmlDiagramasVaue('B', datosB, i, factoresB, vaueB)}
        </div>

        <div class="rounded-xl p-4 ${claseCajaDecision}">
          <h3 class="font-bold text-lg mb-2">
            Comparación final
          </h3>

          <p>VAUE A: ${formatoNumero(vaueA)}</p>
          <p>VAUE B: ${formatoNumero(vaueB)}</p>
          <p>Diferencia: ${formatoNumero(diferencia)}</p>

          <hr class="my-3">

          <p class="font-bold text-lg">
            ${tituloDecision}
          </p>

          <p class="mt-2">
            ${mensajeDecision}
          </p>

          <p class="text-sm mt-2">
            Criterio: conviene la alternativa con el mayor Valor Anual Uniforme
            Equivalente positivo (VAUE ≥ 0).
          </p>
        </div>

      </div>
    `;
    }

    // ---------------------------------------------------------
    // 8. EXPORTACIÓN AL OBJETO GLOBAL G16
    // ---------------------------------------------------------

    G16.vaue = vaue;
    G16.compararVaue = compararVaue;
    G16.CONFIG_VAUE = CONFIG_VAUE;
    G16.htmlResultadoVaue = htmlResultadoVaue;

    global.G16 = G16;
})(globalThis);