/**
 * calculos.js
 * Módulo de lógica matemática y financiera para la calculadora de VAN y VFN.
 * No depende del DOM ni de librerías externas; puede usarse tanto en el navegador
 * como en Node.js para pruebas unitarias.
 */

(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.CalculadoraFinanciera = factory();
  }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  /**
   * Catálogo de tipos de periodo soportados y su equivalencia anual.
   */
  var TIPOS_PERIODO = {
    mensual: {
      id: 'mensual',
      nombre: 'Mensual',
      singular: 'mes',
      plural: 'meses',
      porAnio: 12
    },
    trimestral: {
      id: 'trimestral',
      nombre: 'Trimestral',
      singular: 'trimestre',
      plural: 'trimestres',
      porAnio: 4
    },
    semestral: {
      id: 'semestral',
      nombre: 'Semestral',
      singular: 'semestre',
      plural: 'semestres',
      porAnio: 2
    },
    anual: {
      id: 'anual',
      nombre: 'Anual',
      singular: 'año',
      plural: 'años',
      porAnio: 1
    }
  };

  /**
   * Valida que un valor ingresado pueda interpretarse como número finito.
   * Rechaza vacíos, null, undefined, NaN, Infinity o texto no numérico.
   * @param {*} valor - Valor crudo del formulario o entrada.
   * @param {string} nombreCampo - Nombre legible para el mensaje de error.
   * @returns {{ valido: boolean, valor: number|null, error: string|null }}
   */
  function validarNumero(valor, nombreCampo) {
    if (valor === null || valor === undefined) {
      return {
        valido: false,
        valor: null,
        error: 'El campo "' + nombreCampo + '" es obligatorio.'
      };
    }

    if (typeof valor === 'string') {
      var limpio = valor.trim().replace(',', '.');
      if (limpio === '') {
        return {
          valido: false,
          valor: null,
          error: 'El campo "' + nombreCampo + '" no puede estar vacío.'
        };
      }
      var parsed = Number(limpio);
      if (!Number.isFinite(parsed)) {
        return {
          valido: false,
          valor: null,
          error: 'El campo "' + nombreCampo + '" debe contener un número válido.'
        };
      }
      return { valido: true, valor: parsed, error: null };
    }

    if (typeof valor === 'number') {
      if (!Number.isFinite(valor)) {
        return {
          valido: false,
          valor: null,
          error: 'El campo "' + nombreCampo + '" debe ser un número finito válido.'
        };
      }
      return { valido: true, valor: valor, error: null };
    }

    return {
      valido: false,
      valor: null,
      error: 'El campo "' + nombreCampo + '" tiene un formato inválido.'
    };
  }

  /**
   * Formatea un número con decimales fijos en estilo español/latinoamericano legible.
   * @param {number} num
   * @param {number} decimales
   * @returns {string}
   */
  function fmtNum(num, decimales) {
    var dec = typeof decimales === 'number' ? decimales : 2;
    if (!Number.isFinite(num)) return '—';
    return num.toLocaleString('es-ES', {
      minimumFractionDigits: dec,
      maximumFractionDigits: dec
    });
  }

  /**
   * Valida todos los datos de entrada de un proyecto antes de calcular.
   * Verifica inversión inicial, tasas > -100%, flujos y valor de rescate opcional.
   * @param {Object} datos
   * @returns {{ valido: boolean, errores: string[], limpio: Object|null }}
   */
  function validarDatosProyecto(datos) {
    var errores = [];
    if (!datos || typeof datos !== 'object') {
      return {
        valido: false,
        errores: ['No se recibieron datos válidos para el proyecto.'],
        limpio: null
      };
    }

    var tipoPeriodo = TIPOS_PERIODO[datos.tipoPeriodo] ? datos.tipoPeriodo : 'anual';

    // 1. Validar inversión inicial (monto desembolsado >= 0)
    var valInv = validarNumero(datos.inversionInicial, 'Inversión inicial');
    var inversionInicial = 0;
    if (!valInv.valido) {
      errores.push(valInv.error);
    } else if (valInv.valor < 0) {
      errores.push(
        'La inversión inicial debe ser mayor o igual a 0 (ingresa el monto desembolsado como valor positivo; el sistema lo resta automáticamente en t = 0).'
      );
    } else {
      inversionInicial = valInv.valor;
    }

    // 2. Validar flujos de caja (mínimo 1 periodo, se permiten flujos negativos)
    if (!Array.isArray(datos.flujos) || datos.flujos.length === 0) {
      errores.push('Debes ingresar al menos un periodo con su flujo de caja.');
    }

    var flujos = [];
    if (Array.isArray(datos.flujos)) {
      for (var i = 0; i < datos.flujos.length; i++) {
        var valFlujo = validarNumero(datos.flujos[i], 'Flujo del periodo ' + (i + 1));
        if (!valFlujo.valido) {
          errores.push(valFlujo.error);
        } else {
          flujos.push(valFlujo.valor);
        }
      }
    }

    // 3. Validar valor de rescate opcional (si está vacío se asume 0)
    var valorRescate = 0;
    if (
      datos.valorRescate !== undefined &&
      datos.valorRescate !== null &&
      String(datos.valorRescate).trim() !== ''
    ) {
      var valRes = validarNumero(datos.valorRescate, 'Valor de rescate');
      if (!valRes.valido) {
        errores.push(valRes.error);
      } else {
        valorRescate = valRes.valor;
      }
    }

    // 4. Validar tasas de interés (> -100% para evitar división por cero o factores negativos)
    var esTasaVariable = Boolean(datos.esTasaVariable);
    var tasasPorcentaje = [];
    var numPeriodos = Array.isArray(datos.flujos) ? datos.flujos.length : 0;

    if (!esTasaVariable) {
      var valTasa = validarNumero(datos.tasaConstante, 'Tasa de interés (%)');
      if (!valTasa.valido) {
        errores.push(valTasa.error);
      } else if (valTasa.valor <= -100) {
        errores.push(
          'La tasa de interés debe ser mayor a -100% (una tasa menor o igual a -100% produce división por cero o factores inválidos).'
        );
      } else {
        for (var j = 0; j < numPeriodos; j++) {
          tasasPorcentaje.push(valTasa.valor);
        }
      }
    } else {
      if (!Array.isArray(datos.tasasPorcentaje) || datos.tasasPorcentaje.length !== numPeriodos) {
        errores.push('Debe existir una tasa de interés para cada periodo.');
      } else {
        for (var k = 0; k < numPeriodos; k++) {
          var valTasaP = validarNumero(
            datos.tasasPorcentaje[k],
            'Tasa del periodo ' + (k + 1) + ' (%)'
          );
          if (!valTasaP.valido) {
            errores.push(valTasaP.error);
          } else if (valTasaP.valor <= -100) {
            errores.push(
              'La tasa del periodo ' +
                (k + 1) +
                ' debe ser mayor a -100% (actualmente ' +
                valTasaP.valor +
                '%).'
            );
          } else {
            tasasPorcentaje.push(valTasaP.valor);
          }
        }
      }
    }

    if (errores.length > 0) {
      return { valido: false, errores: errores, limpio: null };
    }

    return {
      valido: true,
      errores: [],
      limpio: {
        inversionInicial: inversionInicial,
        flujos: flujos,
        valorRescate: valorRescate,
        tasaConstante: esTasaVariable ? null : tasasPorcentaje[0],
        tasasPorcentaje: tasasPorcentaje,
        esTasaVariable: esTasaVariable,
        tipoPeriodo: tipoPeriodo
      }
    };
  }

  /**
   * Evalúa el VAN para una tasa constante r (en decimal, ej. 0.10 = 10%)
   * dada una serie completa de flujos [F0, F1, ..., Fn].
   * @param {number[]} flujosCompletos - Donde flujosCompletos[0] es t = 0 (negativo si es inversión).
   * @param {number} r - Tasa decimal (> -1).
   * @returns {number}
   */
  function evaluarVANConstante(flujosCompletos, r) {
    var suma = 0;
    var factor = 1;
    var unoMasR = 1 + r;
    for (var t = 0; t < flujosCompletos.length; t++) {
      if (t > 0) {
        factor *= unoMasR;
      }
      suma += flujosCompletos[t] / factor;
    }
    return suma;
  }

  /**
   * Evalúa la derivada del VAN respecto a la tasa r: d(VAN)/dr.
   * @param {number[]} flujosCompletos
   * @param {number} r
   * @returns {number}
   */
  function evaluarDerivadaVAN(flujosCompletos, r) {
    var derivada = 0;
    var unoMasR = 1 + r;
    var factor = 1;
    for (var t = 1; t < flujosCompletos.length; t++) {
      factor *= unoMasR;
      derivada += (-t * flujosCompletos[t]) / (factor * unoMasR);
    }
    return derivada;
  }

  /**
   * Cuenta los cambios de signo en una secuencia de flujos ignorando los ceros.
   * (Regla de los signos de Descartes para anticipar posibles múltiples TIR).
   * @param {number[]} flujosCompletos
   * @returns {number}
   */
  function contarCambiosDeSigno(flujosCompletos) {
    var cambios = 0;
    var signoAnterior = 0;
    for (var i = 0; i < flujosCompletos.length; i++) {
      var val = flujosCompletos[i];
      if (Math.abs(val) < 1e-12) continue;
      var signoActual = val > 0 ? 1 : -1;
      if (signoAnterior !== 0 && signoActual !== signoAnterior) {
        cambios++;
      }
      signoAnterior = signoActual;
    }
    return cambios;
  }

  /**
   * Busca todas las tasas r > -1 donde evaluarVANConstante(flujosCompletos, r) = 0.
   * Se utiliza tanto para calcular la TIR como para el cálculo inverso de tasa objetivo.
   * @param {number[]} flujosCompletos - [F0, F1, ..., Fn].
   * @returns {{
   *   raicesPorcentaje: number[],
   *   cambiosSigno: number,
   *   existe: boolean,
   *   multiplePosible: boolean,
   *   mensaje: string
   * }}
   */
  function encontrarRaicesTasa(flujosCompletos) {
    var todosCero = flujosCompletos.every(function (v) {
      return Math.abs(v) < 1e-12;
    });
    if (todosCero) {
      return {
        raicesPorcentaje: [],
        cambiosSigno: 0,
        existe: false,
        multiplePosible: false,
        mensaje: 'Todos los flujos son iguales a 0; la tasa interna resulta indeterminada.'
      };
    }

    var cambiosSigno = contarCambiosDeSigno(flujosCompletos);
    if (cambiosSigno === 0) {
      return {
        raicesPorcentaje: [],
        cambiosSigno: 0,
        existe: false,
        multiplePosible: false,
        mensaje:
          'No existe solución real: todos los flujos tienen el mismo signo (no hay alternancia entre entradas y salidas).'
      };
    }

    // Malla adaptativa de tasas decimales en (-0.999, 10.0] (-99.9% a 1000%)
    var grilla = [];
    var r;
    for (r = -0.999; r < -0.9; r += 0.002) grilla.push(r);
    for (r = -0.9; r < 0.5; r += 0.005) grilla.push(r);
    for (r = 0.5; r < 2.0; r += 0.01) grilla.push(r);
    for (r = 2.0; r <= 10.0; r += 0.05) grilla.push(r);

    var intervalos = [];
    var raicesExactas = [];

    var rPrev = grilla[0];
    var fPrev = evaluarVANConstante(flujosCompletos, rPrev);
    if (Math.abs(fPrev) < 1e-12) {
      raicesExactas.push(rPrev);
    }

    for (var i = 1; i < grilla.length; i++) {
      var rAct = grilla[i];
      var fAct = evaluarVANConstante(flujosCompletos, rAct);
      if (!Number.isFinite(fAct)) continue;

      if (Math.abs(fAct) < 1e-12) {
        raicesExactas.push(rAct);
      } else if (Number.isFinite(fPrev) && fPrev * fAct < 0) {
        intervalos.push([rPrev, rAct]);
      }
      rPrev = rAct;
      fPrev = fAct;
    }

    // Refinamiento híbrido (Newton-Raphson acotado por Bisección) para cada intervalo
    var raices = raicesExactas.slice();
    for (var k = 0; k < intervalos.length; k++) {
      var a = intervalos[k][0];
      var b = intervalos[k][1];
      var fa = evaluarVANConstante(flujosCompletos, a);
      var x = 0.5 * (a + b);

      for (var iter = 0; iter < 80; iter++) {
        var fx = evaluarVANConstante(flujosCompletos, x);
        if (Math.abs(fx) < 1e-11 || Math.abs(b - a) < 1e-11) {
          break;
        }
        if (fa * fx < 0) {
          b = x;
        } else {
          a = x;
          fa = fx;
        }
        var dfx = evaluarDerivadaVAN(flujosCompletos, x);
        var xNewton = Math.abs(dfx) > 1e-14 ? x - fx / dfx : NaN;
        if (Number.isFinite(xNewton) && xNewton > a && xNewton < b) {
          x = xNewton;
        } else {
          x = 0.5 * (a + b);
        }
      }
      raices.push(x);
    }

    // Ordenar y deduplicar raíces cercanas
    raices.sort(function (x1, x2) {
      return x1 - x2;
    });
    var unicas = [];
    for (var u = 0; u < raices.length; u++) {
      if (unicas.length === 0 || Math.abs(raices[u] - unicas[unicas.length - 1]) > 1e-5) {
        unicas.push(raices[u]);
      }
    }

    var raicesPorcentaje = unicas.map(function (val) {
      return val * 100;
    });

    if (raicesPorcentaje.length === 0) {
      return {
        raicesPorcentaje: [],
        cambiosSigno: cambiosSigno,
        existe: false,
        multiplePosible: cambiosSigno > 1,
        mensaje:
          'No se encontró una raíz real en el rango de -99.9% a 1000% (el VAN nunca cruza cero en ese intervalo).'
      };
    }

    var multiplePosible = cambiosSigno > 1 || raicesPorcentaje.length > 1;
    var mensaje;
    if (raicesPorcentaje.length > 1) {
      mensaje =
        'Advertencia: Existen ' +
        cambiosSigno +
        ' cambios de signo y se encontraron ' +
        raicesPorcentaje.length +
        ' tasas que anulan el VAN. En proyectos no convencionales, la TIR puede ser ambigua; prioriza el criterio del VAN.';
    } else if (cambiosSigno > 1) {
      mensaje =
        'Advertencia: Hay ' +
        cambiosSigno +
        ' cambios de signo en los flujos, por lo que teóricamente puede haber más de una TIR (se halló 1 en el rango -99.9% a 1000%). Verifica con el gráfico VAN vs. Tasa.';
    } else {
      mensaje = 'Proyecto convencional (1 cambio de signo): la TIR es única.';
    }

    return {
      raicesPorcentaje: raicesPorcentaje,
      cambiosSigno: cambiosSigno,
      existe: true,
      multiplePosible: multiplePosible,
      mensaje: mensaje
    };
  }

  /**
   * Calcula el periodo de recuperación (simple o descontado) usando interpolación lineal
   * dentro del periodo donde el flujo acumulado pasa de negativo a mayor o igual a 0.
   * @param {number[]} flujosPeriodo - Flujos de t = 1..n (simples o ya descontados).
   * @param {number} inversionInicial
   * @returns {{
   *   recuperado: boolean,
   *   periodo: number|null,
   *   recaeLuego: boolean,
   *   mensaje: string
   * }}
   */
  function calcularPeriodoRecuperacion(flujosPeriodo, inversionInicial) {
    if (inversionInicial === 0) {
      return {
        recuperado: true,
        periodo: 0,
        recaeLuego: false,
        mensaje: 'Recuperación inmediata (inversión inicial = 0).'
      };
    }

    var acum = -inversionInicial;
    var periodoRecuperacion = null;
    var indiceRecuperacion = -1;

    for (var i = 0; i < flujosPeriodo.length; i++) {
      var acumAnterior = acum;
      var flujoActual = flujosPeriodo[i];
      acum += flujoActual;

      if (acum >= -1e-10) {
        if (Math.abs(flujoActual) < 1e-12) {
          periodoRecuperacion = i + 1;
        } else {
          // Proporción del periodo necesaria para cubrir el saldo negativo anterior
          var fraccion = Math.abs(acumAnterior) / flujoActual;
          periodoRecuperacion = i + fraccion;
        }
        indiceRecuperacion = i;
        break;
      }
    }

    if (periodoRecuperacion === null) {
      return {
        recuperado: false,
        periodo: null,
        recaeLuego: false,
        mensaje: 'No se recupera dentro de los ' + flujosPeriodo.length + ' periodos.'
      };
    }

    // Verificar si flujos negativos posteriores vuelven a dejar el acumulado por debajo de 0
    var recaeLuego = false;
    var acumCheck = acum;
    for (var j = indiceRecuperacion + 1; j < flujosPeriodo.length; j++) {
      acumCheck += flujosPeriodo[j];
      if (acumCheck < -1e-8) {
        recaeLuego = true;
        break;
      }
    }

    return {
      recuperado: true,
      periodo: periodoRecuperacion,
      recaeLuego: recaeLuego,
      mensaje: recaeLuego
        ? 'Se recupera inicialmente, pero flujos negativos posteriores vuelven negativo el acumulado.'
        : 'Recuperación completa dentro del horizonte.'
    };
  }

  /**
   * Calcula todos los indicadores financieros de un proyecto y genera la tabla
   * por periodo y los pasos detallados para mostrar en la interfaz.
   * @param {Object} datosCrudos
   * @returns {Object}
   */
  function calcularProyecto(datosCrudos) {
    var validacion = validarDatosProyecto(datosCrudos);
    if (!validacion.valido) {
      return {
        ok: false,
        errores: validacion.errores
      };
    }

    var d = validacion.limpio;
    var n = d.flujos.length;
    var metaPeriodo = TIPOS_PERIODO[d.tipoPeriodo];

    // Tasas decimales por periodo
    var tasasDec = d.tasasPorcentaje.map(function (p) {
      return p / 100;
    });

    // Factor de capitalización acumulado desde t = 0 hasta t: F_t = prod_{k=1..t} (1 + r_k)
    var factoresAcumulados = [1];
    for (var t = 1; t <= n; t++) {
      var fNext = factoresAcumulados[t - 1] * (1 + tasasDec[t - 1]);
      if (!Number.isFinite(fNext) || fNext === 0) {
        return {
          ok: false,
          errores: [
            'Desbordamiento numérico o división por cero al calcular el factor del periodo ' + t + '.'
          ]
        };
      }
      factoresAcumulados.push(fNext);
    }

    var factorTotalN = factoresAcumulados[n];

    // Construcción de flujos efectivos (sumando el valor de rescate al último periodo)
    var flujosEfectivos = [];
    for (var idx = 0; idx < n; idx++) {
      var extraRescate = idx === n - 1 ? d.valorRescate : 0;
      flujosEfectivos.push(d.flujos[idx] + extraRescate);
    }

    // Construcción de la tabla periodo a periodo (incluye t = 0)
    var tabla = [];
    var sumaVAFlujos = 0;
    var sumaVFFlujos = 0;
    var sumaFactoresDescuento = 0;
    var vaBeneficios = 0;
    var vaCostosFlujos = 0;
    var flujosSimplesParaPR = [];
    var flujosDescontadosParaPR = [];

    var vfInversion = -d.inversionInicial * factorTotalN;
    var acumSimple = -d.inversionInicial;
    var acumDescontado = -d.inversionInicial;

    tabla.push({
      periodo: 0,
      etiqueta: '0 (Inversión)',
      tasaPorcentaje: null,
      flujoBase: -d.inversionInicial,
      valorRescate: 0,
      flujoTotal: -d.inversionInicial,
      factorDescuento: 1,
      factorCapitalizacion: factorTotalN,
      valorActual: -d.inversionInicial,
      valorFuturo: vfInversion,
      acumuladoSimple: acumSimple,
      acumuladoDescontado: acumDescontado
    });

    for (var p = 1; p <= n; p++) {
      var flujoBase = d.flujos[p - 1];
      var rescatePeriodo = p === n ? d.valorRescate : 0;
      var flujoTotal = flujosEfectivos[p - 1];

      var factorDesc = 1 / factoresAcumulados[p];
      var factorCap = factorTotalN / factoresAcumulados[p];

      var va = flujoTotal * factorDesc;
      var vf = flujoTotal * factorCap;

      sumaVAFlujos += va;
      sumaVFFlujos += vf;
      sumaFactoresDescuento += factorDesc;

      if (flujoTotal > 0) {
        vaBeneficios += va;
      } else if (flujoTotal < 0) {
        vaCostosFlujos += Math.abs(va);
      }

      acumSimple += flujoTotal;
      acumDescontado += va;

      flujosSimplesParaPR.push(flujoTotal);
      flujosDescontadosParaPR.push(va);

      tabla.push({
        periodo: p,
        etiqueta: rescatePeriodo !== 0 && p === n ? p + ' (+ Rescate)' : String(p),
        tasaPorcentaje: d.tasasPorcentaje[p - 1],
        flujoBase: flujoBase,
        valorRescate: rescatePeriodo,
        flujoTotal: flujoTotal,
        factorDescuento: factorDesc,
        factorCapitalizacion: factorCap,
        valorActual: va,
        valorFuturo: vf,
        acumuladoSimple: acumSimple,
        acumuladoDescontado: acumDescontado
      });
    }

    var van = -d.inversionInicial + sumaVAFlujos;
    var vfn = vfInversion + sumaVFFlujos;

    // Criterio de decisión
    var decision;
    if (Math.abs(van) < 1e-6) {
      decision = {
        codigo: 'indiferente',
        titulo: 'Proyecto indiferente (VAN ≈ 0)',
        detalle:
          'El Valor Actual Neto es igual a cero: el proyecto rinde exactamente la tasa exigida sin generar ganancia ni pérdida adicional.'
      };
    } else if (van > 0) {
      decision = {
        codigo: 'conviene',
        titulo: 'El proyecto conviene (VAN > 0)',
        detalle:
          'Genera un valor presente neto positivo de ' +
          fmtNum(van, 2) +
          ' por encima de la inversión inicial y la tasa mínima exigida.'
      };
    } else {
      decision = {
        codigo: 'no_conviene',
        titulo: 'El proyecto no conviene (VAN < 0)',
        detalle:
          'El proyecto destruye valor por ' +
          fmtNum(Math.abs(van), 2) +
          ' en términos actuales respecto a la tasa exigida.'
      };
    }

    // TIR sobre la serie [-I0, FC1, ..., FCn + VR]
    var flujosStream = [-d.inversionInicial].concat(flujosEfectivos);
    var tir = encontrarRaicesTasa(flujosStream);

    // Índice de Rentabilidad (IR = suma VA de flujos / I0)
    var ir;
    if (d.inversionInicial === 0) {
      ir = {
        valor: null,
        error: 'Indefinido: la inversión inicial es 0 (división por cero).'
      };
    } else {
      ir = {
        valor: sumaVAFlujos / d.inversionInicial,
        error: null
      };
    }

    // Relación Beneficio / Costo (B/C = VA ingresos / (I0 + VA egresos))
    var vaCostosTotal = d.inversionInicial + vaCostosFlujos;
    var bc;
    if (vaCostosTotal === 0) {
      bc = {
        valor: null,
        vaBeneficios: vaBeneficios,
        vaCostos: vaCostosTotal,
        error: 'Indefinido: el valor actual de los costos totales es 0 (división por cero).'
      };
    } else {
      bc = {
        valor: vaBeneficios / vaCostosTotal,
        vaBeneficios: vaBeneficios,
        vaCostos: vaCostosTotal,
        error: null
      };
    }

    // Periodo de recuperación simple y descontado
    var pri = calcularPeriodoRecuperacion(flujosSimplesParaPR, d.inversionInicial);
    var prd = calcularPeriodoRecuperacion(flujosDescontadosParaPR, d.inversionInicial);

    // Valor Equivalente por Periodo / Valor Anual Equivalente (VAE)
    // Fórmula general: VAE_periodo = VAN / sum_{t=1..n}(1 / F_t)
    // Si la tasa es constante r != 0, equivale a VAN * [r(1+r)^n / ((1+r)^n - 1)].
    // Si r == 0, equivale a VAN / n.
    var vaePorPeriodo = sumaFactoresDescuento !== 0 ? van / sumaFactoresDescuento : null;
    var vaeAnualizado = null;
    if (vaePorPeriodo !== null) {
      if (d.tipoPeriodo === 'anual') {
        vaeAnualizado = vaePorPeriodo;
      } else if (!d.esTasaVariable) {
        var rP = tasasDec[0];
        // Anualidad anual equivalente desde el VAN usando la tasa efectiva anual equivalente
        var rAnual = Math.pow(1 + rP, metaPeriodo.porAnio) - 1;
        var anosTotales = n / metaPeriodo.porAnio;
        if (Math.abs(rAnual) < 1e-12) {
          vaeAnualizado = van / anosTotales;
        } else {
          var denomAnual = 1 - Math.pow(1 + rAnual, -anosTotales);
          vaeAnualizado = Math.abs(denomAnual) > 1e-12 ? (van * rAnual) / denomAnual : null;
        }
      }
    }

    // Construcción de fórmulas y procedimiento paso a paso
    var procedimiento = generarProcedimiento({
      datos: d,
      tabla: tabla,
      van: van,
      vfn: vfn,
      sumaVAFlujos: sumaVAFlujos,
      factorTotalN: factorTotalN,
      sumaFactoresDescuento: sumaFactoresDescuento,
      ir: ir,
      bc: bc,
      vaePorPeriodo: vaePorPeriodo,
      vaeAnualizado: vaeAnualizado,
      tir: tir,
      metaPeriodo: metaPeriodo
    });

    // Curva VAN(r) para graficar sensibilidad respecto a la tasa
    var curvaVAN = generarCurvaVAN(flujosStream, d.esTasaVariable ? null : d.tasasPorcentaje[0], tir);

    return {
      ok: true,
      errores: [],
      entrada: d,
      metaPeriodo: metaPeriodo,
      van: van,
      vfn: vfn,
      sumaVAFlujos: sumaVAFlujos,
      factorTotalN: factorTotalN,
      decision: decision,
      tir: tir,
      ir: ir,
      bc: bc,
      pri: pri,
      prd: prd,
      vaePorPeriodo: vaePorPeriodo,
      vaeAnualizado: vaeAnualizado,
      tabla: tabla,
      procedimiento: procedimiento,
      curvaVAN: curvaVAN
    };
  }

  /**
   * Genera los textos explicativos con fórmulas generales y sustitución paso a paso.
   */
  function generarProcedimiento(ctx) {
    var d = ctx.datos;
    var n = d.flujos.length;
    var esVar = d.esTasaVariable;
    var rConst = d.tasasPorcentaje[0] / 100;

    // Términos individuales de VAN
    var terminosVAN = [];
    var terminosVFN = [];
    for (var i = 1; i < ctx.tabla.length; i++) {
      var fila = ctx.tabla[i];
      if (esVar) {
        terminosVAN.push(
          '(' + fmtNum(fila.flujoTotal, 2) + ' × ' + fmtNum(fila.factorDescuento, 6) + ')'
        );
        terminosVFN.push(
          '(' + fmtNum(fila.flujoTotal, 2) + ' × ' + fmtNum(fila.factorCapitalizacion, 6) + ')'
        );
      } else {
        terminosVAN.push(
          fmtNum(fila.flujoTotal, 2) + ' / (1 + ' + fmtNum(rConst, 4) + ')^' + fila.periodo
        );
        terminosVFN.push(
          fmtNum(fila.flujoTotal, 2) +
            ' × (1 + ' +
            fmtNum(rConst, 4) +
            ')^' +
            (n - fila.periodo)
        );
      }
    }

    var valoresVAN = ctx.tabla.slice(1).map(function (f) {
      return fmtNum(f.valorActual, 2);
    });
    var valoresVFN = ctx.tabla.slice(1).map(function (f) {
      return fmtNum(f.valorFuturo, 2);
    });

    var formulaVANGeneral = esVar
      ? 'VAN = -I₀ + Σ [ FCₜ / ∏ₖ₌₁ᵗ (1 + rₖ) ]'
      : 'VAN = -I₀ + Σ [ FCₜ / (1 + r)ᵗ ]';

    var formulaVFNGeneral = esVar
      ? 'VFN = -I₀ · ∏ₖ₌₁ⁿ (1 + rₖ) + Σ [ FCₜ · ∏ₖ₌ₜ₊₁ⁿ (1 + rₖ) ] = VAN · ∏(1 + rₖ)'
      : 'VFN = -I₀ · (1 + r)ⁿ + Σ [ FCₜ · (1 + r)ⁿ⁻ᵗ ] = VAN · (1 + r)ⁿ';

    var pasoVAN =
      'VAN = -' +
      fmtNum(d.inversionInicial, 2) +
      ' + ' +
      terminosVAN.join(' + ') +
      '\nVAN = -' +
      fmtNum(d.inversionInicial, 2) +
      ' + (' +
      valoresVAN.join(' + ') +
      ')' +
      '\nVAN = -' +
      fmtNum(d.inversionInicial, 2) +
      ' + ' +
      fmtNum(ctx.sumaVAFlujos, 2) +
      ' = ' +
      fmtNum(ctx.van, 2);

    var pasoVFN =
      'VFN = -' +
      fmtNum(d.inversionInicial, 2) +
      ' × ' +
      fmtNum(ctx.factorTotalN, 6) +
      ' + ' +
      terminosVFN.join(' + ') +
      '\nVFN = ' +
      fmtNum(ctx.tabla[0].valorFuturo, 2) +
      ' + (' +
      valoresVFN.join(' + ') +
      ')' +
      '\nVFN = ' +
      fmtNum(ctx.vfn, 2) +
      '  (comprobación: VAN × Fₙ = ' +
      fmtNum(ctx.van, 2) +
      ' × ' +
      fmtNum(ctx.factorTotalN, 6) +
      ' = ' +
      fmtNum(ctx.van * ctx.factorTotalN, 2) +
      ')';

    var notaRescate =
      d.valorRescate !== 0
        ? 'Nota: Al flujo del periodo ' +
          n +
          ' (' +
          fmtNum(d.flujos[n - 1], 2) +
          ') se sumó el valor de rescate (' +
          fmtNum(d.valorRescate, 2) +
          '), dando un flujo final de ' +
          fmtNum(d.flujos[n - 1] + d.valorRescate, 2) +
          '.'
        : null;

    var pasoIR =
      ctx.ir.error !== null
        ? 'IR = Σ(VA flujos) / I₀ → ' + ctx.ir.error
        : 'IR = Σ(VA flujos) / I₀ = ' +
          fmtNum(ctx.sumaVAFlujos, 2) +
          ' / ' +
          fmtNum(d.inversionInicial, 2) +
          ' = ' +
          fmtNum(ctx.ir.valor, 4);

    var pasoBC =
      ctx.bc.error !== null
        ? 'B/C = VA(Beneficios) / (I₀ + VA(Costos)) → ' + ctx.bc.error
        : 'B/C = ' +
          fmtNum(ctx.bc.vaBeneficios, 2) +
          ' / ' +
          fmtNum(ctx.bc.vaCostos, 2) +
          ' = ' +
          fmtNum(ctx.bc.valor, 4);

    var formulaVAE = esVar
      ? 'VAE (por ' + ctx.metaPeriodo.singular + ') = VAN / Σ(1 / Fₜ)'
      : 'VAE (por ' + ctx.metaPeriodo.singular + ') = VAN · [ r(1 + r)ⁿ / ((1 + r)ⁿ - 1) ]';

    var pasoVAE =
      formulaVAE +
      '\nVAE = ' +
      fmtNum(ctx.van, 2) +
      ' / ' +
      fmtNum(ctx.sumaFactoresDescuento, 6) +
      ' = ' +
      fmtNum(ctx.vaePorPeriodo, 2) +
      ' por ' +
      ctx.metaPeriodo.singular;

    if (ctx.vaeAnualizado !== null && d.tipoPeriodo !== 'anual') {
      pasoVAE += '\nEquivalente anualizado = ' + fmtNum(ctx.vaeAnualizado, 2) + ' por año';
    }

    var pasoTIR;
    if (!ctx.tir.existe) {
      pasoTIR = 'TIR: ' + ctx.tir.mensaje;
    } else {
      pasoTIR =
        'TIR: tasa r donde VAN(r) = 0 → ' +
        ctx.tir.raicesPorcentaje
          .map(function (t) {
            return fmtNum(t, 4) + '%';
          })
          .join(' ; ') +
        '\n' +
        ctx.tir.mensaje;
    }

    return {
      notaRescate: notaRescate,
      formulaVANGeneral: formulaVANGeneral,
      pasoVAN: pasoVAN,
      formulaVFNGeneral: formulaVFNGeneral,
      pasoVFN: pasoVFN,
      pasoIR: pasoIR,
      pasoBC: pasoBC,
      pasoVAE: pasoVAE,
      pasoTIR: pasoTIR
    };
  }

  /**
   * Genera puntos (tasa %, VAN) para graficar la curva de sensibilidad del VAN.
   * @param {number[]} flujosStream - [-I0, FC1, ..., FCn].
   * @param {number|null} tasaActualPorc - Tasa constante actual en %, o null si es variable.
   * @param {Object} tir - Resultado de encontrarRaicesTasa.
   * @returns {{ puntos: Array<{tasa: number, van: number}>, tasaActualPorc: number|null, raicesPorcentaje: number[] }}
   */
  function generarCurvaVAN(flujosStream, tasaActualPorc, tir) {
    var maxTasa = 50;
    if (tasaActualPorc !== null && tasaActualPorc > 35) {
      maxTasa = Math.min(200, Math.ceil(tasaActualPorc * 1.4));
    }
    if (tir && tir.raicesPorcentaje && tir.raicesPorcentaje.length > 0) {
      var maxTir = Math.max.apply(null, tir.raicesPorcentaje);
      if (maxTir > maxTasa * 0.85 && maxTir <= 250) {
        maxTasa = Math.ceil(maxTir * 1.25);
      }
    }

    var minTasa = -20;
    if (tasaActualPorc !== null && tasaActualPorc < -10) {
      minTasa = Math.max(-85, Math.floor(tasaActualPorc * 1.3));
    }
    if (tir && tir.raicesPorcentaje && tir.raicesPorcentaje.length > 0) {
      var minTir = Math.min.apply(null, tir.raicesPorcentaje);
      if (minTir < minTasa && minTir > -90) {
        minTasa = Math.max(-90, Math.floor(minTir - 10));
      }
    }

    var pasos = 60;
    var puntos = [];
    for (var i = 0; i <= pasos; i++) {
      var tPorc = minTasa + ((maxTasa - minTasa) * i) / pasos;
      if (tPorc <= -99.5) continue;
      var val = evaluarVANConstante(flujosStream, tPorc / 100);
      if (Number.isFinite(val)) {
        puntos.push({ tasa: tPorc, van: val });
      }
    }

    return {
      puntos: puntos,
      minTasa: minTasa,
      maxTasa: maxTasa,
      tasaActualPorc: tasaActualPorc,
      raicesPorcentaje: tir ? tir.raicesPorcentaje : []
    };
  }

  /**
   * Convertidor entre tasas nominales y efectivas.
   * @param {Object} params
   * @returns {Object}
   */
  function convertirTasa(params) {
    if (!params || typeof params !== 'object') {
      return { ok: false, errores: ['Parámetros de conversión inválidos.'] };
    }

    var modo = params.modo === 'efectiva_a_nominal' ? 'efectiva_a_nominal' : 'nominal_a_efectiva';
    var valTasa = validarNumero(params.tasaPorcentaje, 'Tasa de entrada (%)');
    var valCap = validarNumero(params.capitalizacionesAnio, 'Capitalizaciones por año (m)');

    var errores = [];
    if (!valTasa.valido) errores.push(valTasa.error);
    if (!valCap.valido) {
      errores.push(valCap.error);
    } else if (valCap.valor <= 0) {
      errores.push('Las capitalizaciones por año (m) deben ser mayores que 0 (división por cero).');
    }

    var metaDestino = TIPOS_PERIODO[params.periodoDestino] || TIPOS_PERIODO.anual;
    var metaOrigen = TIPOS_PERIODO[params.periodoOrigen] || TIPOS_PERIODO.anual;

    if (errores.length > 0) {
      return { ok: false, errores: errores };
    }

    var tasaDec = valTasa.valor / 100;
    var m = valCap.valor;

    if (modo === 'nominal_a_efectiva') {
      var tasaPorCap = tasaDec / m;
      if (tasaPorCap <= -1) {
        return {
          ok: false,
          errores: [
            'La tasa periódica nominal (j / m) debe ser mayor a -100% para evitar factores inválidos.'
          ]
        };
      }
      var efectivaAnual = Math.pow(1 + tasaPorCap, m) - 1;
      var efectivaDestino = Math.pow(1 + efectivaAnual, 1 / metaDestino.porAnio) - 1;

      var procedimiento =
        '1) Tasa efectiva por capitalización: i_cap = j / m = ' +
        fmtNum(valTasa.valor, 4) +
        '% / ' +
        m +
        ' = ' +
        fmtNum(tasaPorCap * 100, 6) +
        '%\n' +
        '2) Tasa Efectiva Anual (TEA): i_anual = (1 + j/m)^m - 1 = (1 + ' +
        fmtNum(tasaPorCap, 6) +
        ')^' +
        m +
        ' - 1 = ' +
        fmtNum(efectivaAnual * 100, 6) +
        '%\n' +
        '3) Tasa efectiva ' +
        metaDestino.nombre.toLowerCase() +
        ': i_' +
        metaDestino.id +
        ' = (1 + i_anual)^(1/' +
        metaDestino.porAnio +
        ') - 1 = ' +
        fmtNum(efectivaDestino * 100, 6) +
        '%';

      return {
        ok: true,
        modo: modo,
        efectivaAnualPorc: efectivaAnual * 100,
        efectivaDestinoPorc: efectivaDestino * 100,
        tasaCapPorc: tasaPorCap * 100,
        nominalAnualPorc: valTasa.valor,
        m: m,
        periodoDestino: metaDestino,
        procedimiento: procedimiento
      };
    } else {
      // Efectiva origen -> Efectiva anual -> Nominal anual (m) y Efectiva destino
      if (tasaDec <= -1) {
        return {
          ok: false,
          errores: ['La tasa efectiva debe ser mayor a -100%.']
        };
      }
      var efAnual = Math.pow(1 + tasaDec, metaOrigen.porAnio) - 1;
      var tasaCap = Math.pow(1 + efAnual, 1 / m) - 1;
      var nominalAnual = m * tasaCap;
      var efDestino = Math.pow(1 + efAnual, 1 / metaDestino.porAnio) - 1;

      var proc2 =
        '1) Tasa Efectiva Anual (TEA): i_anual = (1 + i_origen)^' +
        metaOrigen.porAnio +
        ' - 1 = (1 + ' +
        fmtNum(tasaDec, 6) +
        ')^' +
        metaOrigen.porAnio +
        ' - 1 = ' +
        fmtNum(efAnual * 100, 6) +
        '%\n' +
        '2) Tasa Nominal Anual (j con m=' +
        m +
        '): j = m · [(1 + i_anual)^(1/m) - 1] = ' +
        fmtNum(nominalAnual * 100, 6) +
        '%\n' +
        '3) Tasa efectiva ' +
        metaDestino.nombre.toLowerCase() +
        ' equivalente: i_' +
        metaDestino.id +
        ' = (1 + i_anual)^(1/' +
        metaDestino.porAnio +
        ') - 1 = ' +
        fmtNum(efDestino * 100, 6) +
        '%';

      return {
        ok: true,
        modo: modo,
        efectivaAnualPorc: efAnual * 100,
        efectivaDestinoPorc: efDestino * 100,
        nominalAnualPorc: nominalAnual * 100,
        tasaCapPorc: tasaCap * 100,
        m: m,
        periodoOrigen: metaOrigen,
        periodoDestino: metaDestino,
        procedimiento: proc2
      };
    }
  }

  /**
   * Cálculos inversos: hallar inversión inicial, flujo constante o tasa constante
   * necesarios para alcanzar un VAN o VFN objetivo.
   * @param {Object} params
   * @returns {Object}
   */
  function calcularInverso(params) {
    if (!params || typeof params !== 'object') {
      return { ok: false, errores: ['Datos inválidos para el cálculo inverso.'] };
    }

    var incognita = params.incognita; // 'inversion' | 'flujo_constante' | 'tasa'
    var objetivoTipo = params.objetivoTipo === 'vfn' ? 'vfn' : 'van';
    var valObj = validarNumero(
      params.valorObjetivo,
      objetivoTipo === 'van' ? 'VAN objetivo' : 'VFN objetivo'
    );
    if (!valObj.valido) {
      return { ok: false, errores: [valObj.error] };
    }
    var valorObjetivo = valObj.valor;

    // Valor de rescate opcional
    var valorRescate = 0;
    if (
      params.valorRescate !== undefined &&
      params.valorRescate !== null &&
      String(params.valorRescate).trim() !== ''
    ) {
      var valRes = validarNumero(params.valorRescate, 'Valor de rescate');
      if (!valRes.valido) {
        return { ok: false, errores: [valRes.error] };
      }
      valorRescate = valRes.valor;
    }

    // 1. Incógnita: Inversión inicial I0
    if (incognita === 'inversion') {
      var valFlujos = validarDatosProyecto({
        inversionInicial: 0,
        flujos: params.flujos,
        valorRescate: valorRescate,
        tasaConstante: params.tasaConstante,
        tasasPorcentaje: params.tasasPorcentaje,
        esTasaVariable: params.esTasaVariable,
        tipoPeriodo: params.tipoPeriodo || 'anual'
      });
      if (!valFlujos.valido) {
        return { ok: false, errores: valFlujos.errores };
      }
      var resBase = calcularProyecto(valFlujos.limpio);
      if (!resBase.ok) return resBase;

      var sumaVA = resBase.sumaVAFlujos;
      var fn = resBase.factorTotalN;
      var vanObj = objetivoTipo === 'vfn' ? valorObjetivo / fn : valorObjetivo;
      var inversionNecesaria = sumaVA - vanObj;

      var advertenciaInv =
        inversionNecesaria < 0
          ? 'Nota: El resultado es negativo (' +
            fmtNum(inversionNecesaria, 2) +
            '). Esto significa que los flujos actuales no alcanzan el objetivo ni siquiera con inversión inicial 0; en t = 0 se necesitaría una entrada neta de efectivo.'
          : null;

      var procInv =
        (objetivoTipo === 'vfn'
          ? '1) Convertir VFN objetivo a VAN objetivo: VAN_obj = VFN_obj / Fₙ = ' +
            fmtNum(valorObjetivo, 2) +
            ' / ' +
            fmtNum(fn, 6) +
            ' = ' +
            fmtNum(vanObj, 2) +
            '\n2) '
          : '1) ') +
        'Despejar I₀ de VAN_obj = -I₀ + Σ VA(FCₜ):\n' +
        '   I₀ = Σ VA(FCₜ) - VAN_obj = ' +
        fmtNum(sumaVA, 2) +
        ' - (' +
        fmtNum(vanObj, 2) +
        ') = ' +
        fmtNum(inversionNecesaria, 2);

      return {
        ok: true,
        incognita: 'inversion',
        objetivoTipo: objetivoTipo,
        valorObjetivo: valorObjetivo,
        resultadoPrincipal: inversionNecesaria,
        advertencia: advertenciaInv,
        formula: 'I₀ = Σ [ FCₜ / Fₜ ] - VAN_objetivo',
        procedimiento: procInv
      };
    }

    // 2. Incógnita: Flujo constante FC
    if (incognita === 'flujo_constante') {
      var valInv = validarNumero(params.inversionInicial, 'Inversión inicial');
      var valN = validarNumero(params.numPeriodos, 'Número de periodos');
      var errsFC = [];
      if (!valInv.valido) errsFC.push(valInv.error);
      else if (valInv.valor < 0) errsFC.push('La inversión inicial debe ser mayor o igual a 0.');

      if (!valN.valido) errsFC.push(valN.error);
      else if (!Number.isInteger(valN.valor) || valN.valor < 1 || valN.valor > 240) {
        errsFC.push('El número de periodos debe ser un entero entre 1 y 240.');
      }

      if (errsFC.length > 0) {
        return { ok: false, errores: errsFC };
      }

      var nPer = valN.valor;
      var ceros = [];
      for (var c = 0; c < nPer; c++) ceros.push(0);

      var valTasas = validarDatosProyecto({
        inversionInicial: valInv.valor,
        flujos: ceros,
        valorRescate: valorRescate,
        tasaConstante: params.tasaConstante,
        tasasPorcentaje: params.tasasPorcentaje,
        esTasaVariable: params.esTasaVariable,
        tipoPeriodo: params.tipoPeriodo || 'anual'
      });
      if (!valTasas.valido) {
        return { ok: false, errores: valTasas.errores };
      }

      var dClean = valTasas.limpio;
      var factor = 1;
      var sumaFD = 0;
      for (var t = 1; t <= nPer; t++) {
        factor *= 1 + dClean.tasasPorcentaje[t - 1] / 100;
        sumaFD += 1 / factor;
      }

      if (sumaFD === 0 || !Number.isFinite(sumaFD)) {
        return {
          ok: false,
          errores: ['División por cero al sumar los factores de descuento.']
        };
      }

      var vanObjFC = objetivoTipo === 'vfn' ? valorObjetivo / factor : valorObjetivo;
      var vaRescate = valorRescate / factor;
      var flujoConstante = (vanObjFC + dClean.inversionInicial - vaRescate) / sumaFD;

      var procFC =
        (objetivoTipo === 'vfn'
          ? '1) Convertir VFN objetivo a VAN objetivo: VAN_obj = ' +
            fmtNum(valorObjetivo, 2) +
            ' / ' +
            fmtNum(factor, 6) +
            ' = ' +
            fmtNum(vanObjFC, 2) +
            '\n2) '
          : '1) ') +
        'Suma de factores de descuento: Σ(1/Fₜ) = ' +
        fmtNum(sumaFD, 6) +
        '\n   Despejar FC de VAN_obj = -I₀ + FC · Σ(1/Fₜ) + VR/Fₙ:\n' +
        '   FC = (' +
        fmtNum(vanObjFC, 2) +
        ' + ' +
        fmtNum(dClean.inversionInicial, 2) +
        ' - ' +
        fmtNum(vaRescate, 2) +
        ') / ' +
        fmtNum(sumaFD, 6) +
        ' = ' +
        fmtNum(flujoConstante, 2);

      return {
        ok: true,
        incognita: 'flujo_constante',
        objetivoTipo: objetivoTipo,
        valorObjetivo: valorObjetivo,
        resultadoPrincipal: flujoConstante,
        advertencia: null,
        formula: 'FC = (VAN_objetivo + I₀ - VR / Fₙ) / Σ(1 / Fₜ)',
        procedimiento: procFC
      };
    }

    // 3. Incógnita: Tasa constante r (%)
    if (incognita === 'tasa') {
      var valParaTasa = validarDatosProyecto({
        inversionInicial: params.inversionInicial,
        flujos: params.flujos,
        valorRescate: valorRescate,
        tasaConstante: 0,
        esTasaVariable: false,
        tipoPeriodo: params.tipoPeriodo || 'anual'
      });
      if (!valParaTasa.valido) {
        return { ok: false, errores: valParaTasa.errores };
      }

      var dTasa = valParaTasa.limpio;
      var nT = dTasa.flujos.length;
      var flujosFinales = dTasa.flujos.slice();
      flujosFinales[nT - 1] += dTasa.valorRescate;

      // Para VAN(r) = VAN_obj: equivale a raíces de [-I0 - VAN_obj, FC1, ..., FCn + VR]
      // Para VFN(r) = VFN_obj: equivale a raíces de [-I0, FC1, ..., (FCn + VR) - VFN_obj]
      var serieEcuacion;
      if (objetivoTipo === 'van') {
        serieEcuacion = [-dTasa.inversionInicial - valorObjetivo].concat(flujosFinales);
      } else {
        serieEcuacion = [-dTasa.inversionInicial].concat(flujosFinales);
        serieEcuacion[nT] -= valorObjetivo;
      }

      var sol = encontrarRaicesTasa(serieEcuacion);
      if (!sol.existe) {
        return {
          ok: false,
          errores: [
            'No existe una tasa mayor a -100% que permita alcanzar un ' +
              objetivoTipo.toUpperCase() +
              ' de ' +
              fmtNum(valorObjetivo, 2) +
              '. ' +
              sol.mensaje
          ]
        };
      }

      var formulaTasa =
        objetivoTipo === 'van'
          ? 'Resolver: -I₀ + Σ [ FCₜ / (1 + r)ᵗ ] = VAN_objetivo'
          : 'Resolver: -I₀·(1 + r)ⁿ + Σ [ FCₜ · (1 + r)ⁿ⁻ᵗ ] = VFN_objetivo';

      var procTasa =
        'Se resolvió numéricamente (bisección + Newton-Raphson) para r > -100%.\n' +
        'Tasa(s) hallada(s): ' +
        sol.raicesPorcentaje
          .map(function (r) {
            return fmtNum(r, 4) + '%';
          })
          .join(' ; ') +
        '\n' +
        sol.mensaje;

      return {
        ok: true,
        incognita: 'tasa',
        objetivoTipo: objetivoTipo,
        valorObjetivo: valorObjetivo,
        resultadoPrincipal: sol.raicesPorcentaje[0],
        todasLasTasas: sol.raicesPorcentaje,
        advertencia: sol.multiplePosible ? sol.mensaje : null,
        formula: formulaTasa,
        procedimiento: procTasa
      };
    }

    return {
      ok: false,
      errores: ['Tipo de cálculo inverso no reconocido.']
    };
  }

  /**
   * Compara 2 o más proyectos e indica cuál conviene según VAN y VAE.
   * @param {Array<Object>} listaProyectos - Cada elemento incluye { nombre, ...datosProyecto }.
   * @returns {Object}
   */
  function compararProyectos(listaProyectos) {
    if (!Array.isArray(listaProyectos) || listaProyectos.length < 2) {
      return {
        ok: false,
        errores: ['Debes ingresar al menos 2 proyectos para poder compararlos.']
      };
    }

    var resultados = [];
    var errores = [];

    for (var i = 0; i < listaProyectos.length; i++) {
      var item = listaProyectos[i];
      var nombre =
        item && item.nombre && String(item.nombre).trim() !== ''
          ? String(item.nombre).trim()
          : 'Proyecto ' + (i + 1);

      var res = calcularProyecto(item);
      if (!res.ok) {
        for (var e = 0; e < res.errores.length; e++) {
          errores.push(nombre + ': ' + res.errores[e]);
        }
      } else {
        var nPeriodos = res.entrada.flujos.length;
        var duracionAnios = nPeriodos / res.metaPeriodo.porAnio;
        // VAE anual aproximado para comparar proyectos de distinta duración o tipo de periodo
        var vaeComparativo =
          res.vaeAnualizado !== null
            ? res.vaeAnualizado
            : res.vaePorPeriodo !== null
              ? res.vaePorPeriodo * res.metaPeriodo.porAnio
              : null;

        resultados.push({
          indice: i,
          nombre: nombre,
          resultado: res,
          nPeriodos: nPeriodos,
          duracionAnios: duracionAnios,
          vaeComparativo: vaeComparativo
        });
      }
    }

    if (errores.length > 0) {
      return { ok: false, errores: errores };
    }

    // Verificar si todos tienen la misma duración total en años y el mismo tipo de periodo
    var mismaDuracion = resultados.every(function (r) {
      return (
        Math.abs(r.duracionAnios - resultados[0].duracionAnios) < 1e-9 &&
        r.resultado.entrada.tipoPeriodo === resultados[0].resultado.entrada.tipoPeriodo
      );
    });

    // Ordenar copias para determinar ganador por VAN y ganador por VAE anualizado
    var ordenVAN = resultados.slice().sort(function (a, b) {
      return b.resultado.van - a.resultado.van;
    });
    var ordenVAE = resultados.slice().sort(function (a, b) {
      var va = a.vaeComparativo !== null ? a.vaeComparativo : -Infinity;
      var vb = b.vaeComparativo !== null ? b.vaeComparativo : -Infinity;
      return vb - va;
    });

    var mejorVAN = ordenVAN[0];
    var mejorVAE = ordenVAE[0];
    var algunoConviene = ordenVAN.some(function (r) {
      return r.resultado.van > 1e-6;
    });

    var recomendacion;
    var proyectoRecomendado;

    if (!algunoConviene) {
      proyectoRecomendado = null;
      recomendacion =
        'Ninguno de los proyectos conviene: todos presentan un VAN menor o igual a 0. Se recomienda rechazar las alternativas o revisar la tasa de descuento.';
    } else if (mismaDuracion) {
      proyectoRecomendado = mejorVAN.nombre;
      var segundo = ordenVAN[1];
      var empate = Math.abs(mejorVAN.resultado.van - segundo.resultado.van) < 1e-6;
      if (empate) {
        recomendacion =
          'Empate técnico en VAN entre ' +
          mejorVAN.nombre +
          ' y ' +
          segundo.nombre +
          ' (VAN = ' +
          fmtNum(mejorVAN.resultado.van, 2) +
          '). Considera elegir el de mayor Índice de Rentabilidad o menor periodo de recuperación.';
      } else {
        recomendacion =
          'Conviene ' +
          mejorVAN.nombre +
          ' porque tiene el mayor Valor Actual Neto (VAN = ' +
          fmtNum(mejorVAN.resultado.van, 2) +
          ' frente a ' +
          fmtNum(segundo.resultado.van, 2) +
          ' de ' +
          segundo.nombre +
          ') con el mismo horizonte temporal.';
      }
    } else {
      proyectoRecomendado = mejorVAE.nombre;
      recomendacion =
        'Los proyectos tienen horizontes distintos. Bajo el criterio del Valor Anual Equivalente (VAE), conviene ' +
        mejorVAE.nombre +
        ' (VAE = ' +
        fmtNum(mejorVAE.vaeComparativo, 2) +
        '/año). Nota: Por VAN absoluto el mayor es ' +
        mejorVAN.nombre +
        ' (VAN = ' +
        fmtNum(mejorVAN.resultado.van, 2) +
        ').';
    }

    return {
      ok: true,
      mismaDuracion: mismaDuracion,
      algunoConviene: algunoConviene,
      proyectoRecomendado: proyectoRecomendado,
      recomendacion: recomendacion,
      mejorPorVAN: mejorVAN.nombre,
      mejorPorVAE: mejorVAE.nombre,
      proyectos: resultados
    };
  }

  return {
    TIPOS_PERIODO: TIPOS_PERIODO,
    validarNumero: validarNumero,
    validarDatosProyecto: validarDatosProyecto,
    calcularProyecto: calcularProyecto,
    convertirTasa: convertirTasa,
    calcularInverso: calcularInverso,
    compararProyectos: compararProyectos,
    encontrarRaicesTasa: encontrarRaicesTasa,
    evaluarVANConstante: evaluarVANConstante,
    fmtNum: fmtNum
  };
});
