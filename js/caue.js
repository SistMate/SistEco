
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
