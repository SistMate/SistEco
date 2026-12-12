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
    // 6. RESULTADO HTML PASO A PASO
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
    // 7. EXPORTACIÓN AL OBJETO GLOBAL G16
    // ---------------------------------------------------------

    G16.vaue = vaue;
    G16.compararVaue = compararVaue;
    G16.CONFIG_VAUE = CONFIG_VAUE;
    G16.htmlResultadoVaue = htmlResultadoVaue;

    global.G16 = G16;
})(globalThis);