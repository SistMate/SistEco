/**
 * app.js
 * Controlador de interfaz de usuario, eventos, validaciones visuales,
 * exportación CSV y gráficos en Canvas 2D para la Calculadora VAN & VFN.
 * Depende de CalculadoraFinanciera (calculos.js).
 */

(function () {
  'use strict';

  var CF = window.CalculadoraFinanciera;

  // Estado en memoria de la aplicación
  var estado = {
    ultimoResultado: null,
    ultimaConversion: null,
    ultimaComparacion: null,
    proyectosComp: [
      {
        nombre: 'Proyecto A',
        inversionInicial: '1000',
        tipoPeriodo: 'anual',
        tasaConstante: '10',
        flujosTexto: '500, 500, 500',
        valorRescate: '0'
      },
      {
        nombre: 'Proyecto B',
        inversionInicial: '1200',
        tipoPeriodo: 'anual',
        tasaConstante: '10',
        flujosTexto: '400, 600, 700',
        valorRescate: '100'
      }
    ]
  };

  // =========================================================================
  // Utilidades de DOM y formato
  // =========================================================================

  function $(id) {
    return document.getElementById(id);
  }

  function mostrarErrores(contenedor, listaErrores) {
    if (!listaErrores || listaErrores.length === 0) {
      contenedor.innerHTML = '';
      contenedor.classList.add('hidden');
      return;
    }
    var html = '<strong>Por favor corrige lo siguiente:</strong><ul>';
    for (var i = 0; i < listaErrores.length; i++) {
      html += '<li>' + escaparHTML(listaErrores[i]) + '</li>';
    }
    html += '</ul>';
    contenedor.innerHTML = html;
    contenedor.classList.remove('hidden');
  }

  function escaparHTML(texto) {
    return String(texto)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function formatoMoneda(num, dec) {
    if (num === null || num === undefined || !Number.isFinite(num)) return '—';
    return CF.fmtNum(num, typeof dec === 'number' ? dec : 2);
  }

  function claseSigno(num) {
    if (!Number.isFinite(num) || Math.abs(num) < 1e-9) return '';
    return num > 0 ? 'val-pos' : 'val-neg';
  }

  /**
   * Convierte una cadena separada por comas o punto y coma en un arreglo de strings crudos
   * para que validarDatosProyecto valide vacíos o texto inválido con mensajes claros.
   */
  function parsearListaFlujosTexto(texto) {
    var limpio = String(texto || '').trim();
    if (limpio === '') return [];
    return limpio.split(/[;,]+/).map(function (parte) {
      return parte.trim();
    });
  }

  // =========================================================================
  // Navegación por pestañas
  // =========================================================================

  function inicializarTabs() {
    var botones = document.querySelectorAll('.tab-btn');
    var paneles = document.querySelectorAll('.tab-panel');

    botones.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var destino = btn.getAttribute('data-tab');
        botones.forEach(function (b) {
          b.classList.remove('active');
        });
        paneles.forEach(function (p) {
          p.classList.remove('active');
        });
        btn.classList.add('active');
        $(destino).classList.add('active');

        // Redibujar gráficos si estaban ocultos al cambiar de pestaña
        if (destino === 'tab-principal' && estado.ultimoResultado && estado.ultimoResultado.ok) {
          dibujarGraficosPrincipales(estado.ultimoResultado);
        }
        if (destino === 'tab-comparador' && estado.ultimaComparacion && estado.ultimaComparacion.ok) {
          dibujarGraficoComparacion(estado.ultimaComparacion);
        }
      });
    });
  }

  // =========================================================================
  // Tabla dinámica de flujos y tasas (Evaluación Principal)
  // =========================================================================

  function obtenerFilasEntradaActuales() {
    var tbody = $('tbody-flujos-entrada');
    var filas = tbody.querySelectorAll('tr');
    var flujos = [];
    var tasas = [];

    filas.forEach(function (tr) {
      var inputFlujo = tr.querySelector('.input-flujo-row');
      var inputTasa = tr.querySelector('.input-tasa-row');
      flujos.push(inputFlujo ? inputFlujo.value : '');
      tasas.push(inputTasa ? inputTasa.value : '');
    });

    return { flujos: flujos, tasas: tasas };
  }

  function renderizarTablaEntrada(flujos, tasas) {
    var tbody = $('tbody-flujos-entrada');
    var esVar = $('chk-tasa-variable').checked;
    var tasaDefecto = $('tasa-constante').value !== '' ? $('tasa-constante').value : '10';

    document.querySelectorAll('.col-tasa-var').forEach(function (el) {
      el.classList.toggle('hidden', !esVar);
    });

    tbody.innerHTML = '';
    for (var i = 0; i < flujos.length; i++) {
      var tr = document.createElement('tr');
      var valorTasa = tasas && tasas[i] !== undefined && tasas[i] !== '' ? tasas[i] : tasaDefecto;

      tr.innerHTML =
        '<td><strong>' +
        (i + 1) +
        '</strong></td>' +
        '<td><input type="number" step="any" class="input-flujo-row" placeholder="Ej. 500" value="' +
        escaparHTML(flujos[i]) +
        '" aria-label="Flujo periodo ' +
        (i + 1) +
        '" /></td>' +
        '<td class="col-tasa-var ' +
        (esVar ? '' : 'hidden') +
        '"><input type="number" step="any" class="input-tasa-row" placeholder="Ej. 10" value="' +
        escaparHTML(valorTasa) +
        '" aria-label="Tasa periodo ' +
        (i + 1) +
        '" /></td>' +
        '<td><button type="button" class="btn-danger-ghost btn-quitar-fila" data-idx="' +
        i +
        '" title="Quitar periodo">✕</button></td>';

      tbody.appendChild(tr);
    }

    // Eventos para quitar fila individual
    tbody.querySelectorAll('.btn-quitar-fila').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var actual = obtenerFilasEntradaActuales();
        if (actual.flujos.length <= 1) {
          mostrarErrores($('errores-principal'), [
            'El proyecto debe tener al menos un periodo de flujo de caja.'
          ]);
          return;
        }
        var idx = Number(btn.getAttribute('data-idx'));
        actual.flujos.splice(idx, 1);
        actual.tasas.splice(idx, 1);
        renderizarTablaEntrada(actual.flujos, actual.tasas);
        mostrarErrores($('errores-principal'), []);
      });
    });
  }

  function inicializarFormularioPrincipal() {
    // Iniciar con 3 periodos vacíos
    renderizarTablaEntrada(['', '', ''], ['10', '10', '10']);

    $('chk-tasa-variable').addEventListener('change', function () {
      var esVar = this.checked;
      $('grupo-tasa-constante').classList.toggle('hidden', esVar);
      $('nota-tasa-variable').classList.toggle('hidden', !esVar);
      var actual = obtenerFilasEntradaActuales();
      renderizarTablaEntrada(actual.flujos, actual.tasas);
    });

    $('chk-flujo-constante').addEventListener('change', function () {
      $('grupo-flujo-constante').classList.toggle('hidden', !this.checked);
    });

    $('btn-aplicar-flujo-constante').addEventListener('click', function () {
      var valFlujo = CF.validarNumero($('flujo-constante-valor').value, 'Flujo constante');
      var valN = CF.validarNumero($('flujo-constante-periodos').value, 'N.º de periodos');
      var errs = [];
      if (!valFlujo.valido) errs.push(valFlujo.error);
      if (!valN.valido) {
        errs.push(valN.error);
      } else if (!Number.isInteger(valN.valor) || valN.valor < 1 || valN.valor > 120) {
        errs.push('El número de periodos debe ser un entero entre 1 y 120.');
      }
      if (errs.length > 0) {
        mostrarErrores($('errores-principal'), errs);
        return;
      }
      mostrarErrores($('errores-principal'), []);

      var actual = obtenerFilasEntradaActuales();
      var nuevosFlujos = [];
      var nuevasTasas = [];
      var tasaDef = $('tasa-constante').value !== '' ? $('tasa-constante').value : '10';
      for (var i = 0; i < valN.valor; i++) {
        nuevosFlujos.push(String(valFlujo.valor));
        nuevasTasas.push(actual.tasas[i] !== undefined ? actual.tasas[i] : tasaDef);
      }
      renderizarTablaEntrada(nuevosFlujos, nuevasTasas);
    });

    $('btn-agregar-periodo').addEventListener('click', function () {
      var actual = obtenerFilasEntradaActuales();
      var tasaDef = $('tasa-constante').value !== '' ? $('tasa-constante').value : '10';
      actual.flujos.push('');
      actual.tasas.push(actual.tasas.length > 0 ? actual.tasas[actual.tasas.length - 1] : tasaDef);
      renderizarTablaEntrada(actual.flujos, actual.tasas);
    });

    $('btn-quitar-ultimo').addEventListener('click', function () {
      var actual = obtenerFilasEntradaActuales();
      if (actual.flujos.length <= 1) {
        mostrarErrores($('errores-principal'), [
          'El proyecto debe tener al menos un periodo de flujo de caja.'
        ]);
        return;
      }
      actual.flujos.pop();
      actual.tasas.pop();
      renderizarTablaEntrada(actual.flujos, actual.tasas);
      mostrarErrores($('errores-principal'), []);
    });

    $('btn-ir-convertidor').addEventListener('click', function () {
      document.querySelector('.tab-btn[data-tab="tab-tasas"]').click();
    });

    $('form-principal').addEventListener('submit', function (e) {
      e.preventDefault();
      ejecutarCalculoPrincipal(true);
    });

    // Botones de barra superior
    $('btn-ejemplo-control').addEventListener('click', cargarEjemploControl);
    $('btn-ejemplo-mixto').addEventListener('click', cargarEjemploMixto);
    $('btn-limpiar').addEventListener('click', limpiarPrincipal);
    $('btn-exportar-csv').addEventListener('click', exportarCSV);
    $('btn-imprimir').addEventListener('click', function () {
      window.print();
    });

    // Menú compacto de encabezado en móvil (<= 600px)
    var mobileMenu = $('mobile-actions-menu');
    if (mobileMenu) {
      mobileMenu.querySelectorAll('.mobile-menu-item').forEach(function (item) {
        item.addEventListener('click', function () {
          var accion = item.getAttribute('data-action');
          mobileMenu.removeAttribute('open');
          if (accion === 'ejemplo-mixto') {
            cargarEjemploMixto();
          } else if (accion === 'exportar-csv') {
            exportarCSV();
          } else if (accion === 'imprimir') {
            window.print();
          }
        });
      });

      document.addEventListener('click', function (ev) {
        if (mobileMenu.hasAttribute('open') && !mobileMenu.contains(ev.target)) {
          mobileMenu.removeAttribute('open');
        }
      });
    }
  }

  function desplazarEnMovil(elemento) {
    if (!elemento || window.innerWidth > 600) return;
    var tabsBar = document.querySelector('.tabs-bar');
    var offsetTabs = tabsBar ? tabsBar.offsetHeight + 10 : 12;
    var top = elemento.getBoundingClientRect().top + window.pageYOffset - offsetTabs;
    window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
  }

  function ejecutarCalculoPrincipal(debeDesplazar) {
    var actual = obtenerFilasEntradaActuales();
    var esVar = $('chk-tasa-variable').checked;

    var payload = {
      inversionInicial: $('inversion-inicial').value,
      tipoPeriodo: $('tipo-periodo').value,
      valorRescate: $('valor-rescate').value,
      esTasaVariable: esVar,
      tasaConstante: $('tasa-constante').value,
      tasasPorcentaje: actual.tasas,
      flujos: actual.flujos
    };

    var resultado = CF.calcularProyecto(payload);
    if (!resultado.ok) {
      mostrarErrores($('errores-principal'), resultado.errores);
      if (debeDesplazar) {
        desplazarEnMovil($('errores-principal'));
      }
      return;
    }

    mostrarErrores($('errores-principal'), []);
    estado.ultimoResultado = resultado;
    renderizarResultadosPrincipales(resultado);

    if (debeDesplazar) {
      desplazarEnMovil($('resultados-contenido'));
    }
  }

  function renderizarResultadosPrincipales(res) {
    $('resultados-vacio').classList.add('hidden');
    $('resultados-contenido').classList.remove('hidden');

    // 1. Banner de decisión
    var banner = $('banner-decision');
    banner.className = 'decision-banner';
    if (res.decision.codigo === 'conviene') {
      banner.classList.add('decision-conviene');
      $('decision-badge').textContent = 'Conviene';
    } else if (res.decision.codigo === 'no_conviene') {
      banner.classList.add('decision-no-conviene');
      $('decision-badge').textContent = 'No conviene';
    } else {
      banner.classList.add('decision-indiferente');
      $('decision-badge').textContent = 'Indiferente';
    }
    $('decision-titulo').textContent = res.decision.titulo;
    $('decision-detalle').textContent = res.decision.detalle;

    // 2. KPIs destacados (VAN, VFN, TIR en verde si conviene o rojo si no)
    var claseEstadoHero =
      res.decision.codigo === 'conviene'
        ? 'kpi-conviene'
        : res.decision.codigo === 'no_conviene'
          ? 'kpi-no-conviene'
          : 'kpi-indiferente';

    ['card-hero-van', 'card-hero-vfn', 'card-hero-tir'].forEach(function (cardId) {
      var cardEl = $(cardId);
      cardEl.classList.remove('kpi-conviene', 'kpi-no-conviene', 'kpi-indiferente');
      cardEl.classList.add(claseEstadoHero);
    });

    $('res-van').textContent = formatoMoneda(res.van, 2);
    $('res-van-nota').textContent =
      res.decision.codigo === 'conviene'
        ? 'VAN > 0: el proyecto genera valor'
        : res.decision.codigo === 'no_conviene'
          ? 'VAN < 0: el proyecto destruye valor'
          : 'VAN = 0: punto de equilibrio';
    $('res-vfn').textContent = formatoMoneda(res.vfn, 2);

    // TIR
    if (!res.tir.existe) {
      $('res-tir').textContent = 'No existe';
      $('res-tir-nota').textContent = res.tir.mensaje;
    } else {
      $('res-tir').textContent = res.tir.raicesPorcentaje
        .map(function (t) {
          return CF.fmtNum(t, 2) + '%';
        })
        .join(' / ');
      $('res-tir-nota').textContent = res.tir.multiplePosible
        ? 'Advertencia: ' + res.tir.cambiosSigno + ' cambios de signo (posible múltiple TIR).'
        : 'TIR única por periodo (' + res.metaPeriodo.singular + ').';
    }

    // IR y B/C
    $('res-ir').textContent = res.ir.valor !== null ? CF.fmtNum(res.ir.valor, 4) : 'Indefinido';
    $('res-bc').textContent = res.bc.valor !== null ? CF.fmtNum(res.bc.valor, 4) : 'Indefinido';

    // PRI y PRD
    var sufijoPeriodo = res.metaPeriodo.plural;
    if (res.pri.recuperado) {
      $('res-pri').textContent = CF.fmtNum(res.pri.periodo, 2) + ' ' + sufijoPeriodo;
      $('res-pri-nota').textContent = res.pri.recaeLuego ? res.pri.mensaje : 'Sin flujos negativos posteriores que lo reviertan.';
    } else {
      $('res-pri').textContent = 'No recupera';
      $('res-pri-nota').textContent = res.pri.mensaje;
    }

    if (res.prd.recuperado) {
      $('res-prd').textContent = CF.fmtNum(res.prd.periodo, 2) + ' ' + sufijoPeriodo;
      $('res-prd-nota').textContent = res.prd.recaeLuego ? res.prd.mensaje : 'Considerando el valor del dinero en el tiempo.';
    } else {
      $('res-prd').textContent = 'No recupera';
      $('res-prd-nota').textContent = res.prd.mensaje;
    }

    // VAE
    $('label-vae').textContent =
      res.entrada.tipoPeriodo === 'anual'
        ? 'Valor Anual Equivalente (VAE)'
        : 'Valor Equivalente (' + res.metaPeriodo.nombre + ')';
    $('res-vae').textContent =
      res.vaePorPeriodo !== null ? formatoMoneda(res.vaePorPeriodo, 2) : '—';
    if (res.vaeAnualizado !== null && res.entrada.tipoPeriodo !== 'anual') {
      $('res-vae-nota').textContent =
        'Equivalente anualizado: ' + formatoMoneda(res.vaeAnualizado, 2) + ' / año';
    } else {
      $('res-vae-nota').textContent = 'Serie uniforme equivalente por ' + res.metaPeriodo.singular + '.';
    }

    // 3. Tabla por periodo
    var tbody = $('tbody-resultados');
    tbody.innerHTML = '';
    for (var i = 0; i < res.tabla.length; i++) {
      var fila = res.tabla[i];
      var tr = document.createElement('tr');
      var tasaTxt = fila.tasaPorcentaje === null ? '—' : CF.fmtNum(fila.tasaPorcentaje, 2) + '%';

      tr.innerHTML =
        '<td>' +
        escaparHTML(fila.etiqueta) +
        '</td>' +
        '<td>' +
        tasaTxt +
        '</td>' +
        '<td class="' +
        claseSigno(fila.flujoTotal) +
        '">' +
        formatoMoneda(fila.flujoTotal, 2) +
        '</td>' +
        '<td>' +
        CF.fmtNum(fila.factorDescuento, 6) +
        '</td>' +
        '<td>' +
        CF.fmtNum(fila.factorCapitalizacion, 6) +
        '</td>' +
        '<td class="' +
        claseSigno(fila.valorActual) +
        '">' +
        formatoMoneda(fila.valorActual, 2) +
        '</td>' +
        '<td class="' +
        claseSigno(fila.valorFuturo) +
        '">' +
        formatoMoneda(fila.valorFuturo, 2) +
        '</td>' +
        '<td class="' +
        claseSigno(fila.acumuladoSimple) +
        '">' +
        formatoMoneda(fila.acumuladoSimple, 2) +
        '</td>' +
        '<td class="' +
        claseSigno(fila.acumuladoDescontado) +
        '">' +
        formatoMoneda(fila.acumuladoDescontado, 2) +
        '</td>';

      tbody.appendChild(tr);
    }

    // 4. Procedimiento paso a paso
    if (res.procedimiento.notaRescate) {
      $('nota-rescate-box').textContent = res.procedimiento.notaRescate;
      $('nota-rescate-box').classList.remove('hidden');
    } else {
      $('nota-rescate-box').classList.add('hidden');
    }

    $('proc-van-formula').textContent = res.procedimiento.formulaVANGeneral;
    $('proc-van-pasos').textContent = res.procedimiento.pasoVAN;
    $('proc-vfn-formula').textContent = res.procedimiento.formulaVFNGeneral;
    $('proc-vfn-pasos').textContent = res.procedimiento.pasoVFN;
    $('proc-indicadores-pasos').textContent =
      res.procedimiento.pasoTIR +
      '\n\n' +
      res.procedimiento.pasoIR +
      '\n' +
      res.procedimiento.pasoBC;
    $('proc-vae-pasos').textContent = res.procedimiento.pasoVAE;

    // 5. Gráficos
    dibujarGraficosPrincipales(res);
  }

  // =========================================================================
  // Ejemplos, limpiar y exportar
  // =========================================================================

  function cargarEjemploControl() {
    $('inversion-inicial').value = '1000';
    $('tipo-periodo').value = 'anual';
    $('valor-rescate').value = '';
    $('chk-tasa-variable').checked = false;
    $('grupo-tasa-constante').classList.remove('hidden');
    $('nota-tasa-variable').classList.add('hidden');
    $('tasa-constante').value = '10';
    $('chk-flujo-constante').checked = false;
    $('grupo-flujo-constante').classList.add('hidden');
    renderizarTablaEntrada(['500', '500', '500'], ['10', '10', '10']);
    document.querySelector('.tab-btn[data-tab="tab-principal"]').click();
    ejecutarCalculoPrincipal();
  }

  function cargarEjemploMixto() {
    $('inversion-inicial').value = '5000';
    $('tipo-periodo').value = 'anual';
    $('valor-rescate').value = '800';
    $('chk-tasa-variable').checked = true;
    $('grupo-tasa-constante').classList.add('hidden');
    $('nota-tasa-variable').classList.remove('hidden');
    $('tasa-constante').value = '12';
    $('chk-flujo-constante').checked = false;
    $('grupo-flujo-constante').classList.add('hidden');
    renderizarTablaEntrada(['1800', '2200', '-500', '2600'], ['10', '12', '12', '14']);
    document.querySelector('.tab-btn[data-tab="tab-principal"]').click();
    ejecutarCalculoPrincipal();
  }

  function limpiarPrincipal() {
    $('inversion-inicial').value = '';
    $('tipo-periodo').value = 'anual';
    $('valor-rescate').value = '';
    $('chk-tasa-variable').checked = false;
    $('grupo-tasa-constante').classList.remove('hidden');
    $('nota-tasa-variable').classList.add('hidden');
    $('tasa-constante').value = '';
    $('chk-flujo-constante').checked = false;
    $('grupo-flujo-constante').classList.add('hidden');
    $('flujo-constante-valor').value = '';
    $('flujo-constante-periodos').value = '3';
    renderizarTablaEntrada(['', '', ''], ['', '', '']);
    mostrarErrores($('errores-principal'), []);
    estado.ultimoResultado = null;
    $('resultados-contenido').classList.add('hidden');
    $('resultados-vacio').classList.remove('hidden');
  }

  function exportarCSV() {
    var res = estado.ultimoResultado;
    if (!res || !res.ok) {
      mostrarErrores($('errores-principal'), [
        'Primero calcula un proyecto válido antes de exportar a CSV.'
      ]);
      document.querySelector('.tab-btn[data-tab="tab-principal"]').click();
      return;
    }

    var lineas = [];
    lineas.push('RESUMEN DEL PROYECTO');
    lineas.push('Criterio;' + res.decision.titulo);
    lineas.push('Tipo de periodo;' + res.metaPeriodo.nombre);
    lineas.push('Inversion inicial;' + res.entrada.inversionInicial.toFixed(2));
    lineas.push('Valor de rescate;' + res.entrada.valorRescate.toFixed(2));
    lineas.push('VAN;' + res.van.toFixed(2));
    lineas.push('VFN;' + res.vfn.toFixed(2));
    lineas.push(
      'TIR (%);' +
        (res.tir.existe
          ? res.tir.raicesPorcentaje
              .map(function (t) {
                return t.toFixed(4);
              })
              .join(' | ')
          : 'No existe')
    );
    lineas.push('Indice de Rentabilidad;' + (res.ir.valor !== null ? res.ir.valor.toFixed(4) : 'Indefinido'));
    lineas.push('Relacion Beneficio/Costo;' + (res.bc.valor !== null ? res.bc.valor.toFixed(4) : 'Indefinido'));
    lineas.push('PRI;' + (res.pri.recuperado ? res.pri.periodo.toFixed(2) : 'No recupera'));
    lineas.push('PRD;' + (res.prd.recuperado ? res.prd.periodo.toFixed(2) : 'No recupera'));
    lineas.push('VAE por periodo;' + (res.vaePorPeriodo !== null ? res.vaePorPeriodo.toFixed(2) : '—'));
    lineas.push('');
    lineas.push(
      'Periodo;Tasa (%);Flujo Total;Factor Descuento;Factor Futuro;Valor Actual;Valor Futuro;Acumulado Simple;Acumulado Descontado'
    );

    for (var i = 0; i < res.tabla.length; i++) {
      var f = res.tabla[i];
      lineas.push(
        [
          f.etiqueta,
          f.tasaPorcentaje === null ? '' : f.tasaPorcentaje.toFixed(4),
          f.flujoTotal.toFixed(2),
          f.factorDescuento.toFixed(6),
          f.factorCapitalizacion.toFixed(6),
          f.valorActual.toFixed(2),
          f.valorFuturo.toFixed(2),
          f.acumuladoSimple.toFixed(2),
          f.acumuladoDescontado.toFixed(2)
        ].join(';')
      );
    }

    var contenido = '\uFEFF' + lineas.join('\r\n');
    var blob = new Blob([contenido], { type: 'text/csv;charset=utf-8;' });
    var url = URL.createObjectURL(blob);
    var enlace = document.createElement('a');
    enlace.href = url;
    enlace.download = 'evaluacion_van_vfn.csv';
    document.body.appendChild(enlace);
    enlace.click();
    document.body.removeChild(enlace);
    URL.revokeObjectURL(url);
  }

  // =========================================================================
  // Gráficos en Canvas 2D (sin librerías externas)
  // =========================================================================

  function prepararCanvas(canvas) {
    var dpr = window.devicePixelRatio || 1;
    var anchoCSS = canvas.clientWidth || 560;
    var altoCSS = 320;
    canvas.width = Math.round(anchoCSS * dpr);
    canvas.height = Math.round(altoCSS * dpr);
    var ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, anchoCSS, altoCSS);
    return { ctx: ctx, w: anchoCSS, h: altoCSS };
  }

  function formatearEjeCorto(val) {
    var abs = Math.abs(val);
    if (abs >= 1e6) return (val / 1e6).toFixed(1) + 'M';
    if (abs >= 1e3) return (val / 1e3).toFixed(1) + 'k';
    return val.toFixed(0);
  }

  function dibujarGraficosPrincipales(res) {
    dibujarGraficoFlujos(res);
    dibujarGraficoVANvsTasa(res);
  }

  function dibujarGraficoFlujos(res) {
    var canvas = $('canvas-flujos');
    if (!canvas) return;
    var info = prepararCanvas(canvas);
    var ctx = info.ctx;
    var w = info.w;
    var h = info.h;
    var compacto = w < 420;

    var pad = {
      top: compacto ? 50 : 42,
      right: compacto ? 12 : 20,
      bottom: 54,
      left: compacto ? 58 : 74
    };
    var plotW = w - pad.left - pad.right;
    var plotH = h - pad.top - pad.bottom;

    var datos = res.tabla;
    var valores = [];
    for (var i = 0; i < datos.length; i++) {
      valores.push(datos[i].flujoTotal, datos[i].acumuladoDescontado);
    }
    var minY = Math.min(0, Math.min.apply(null, valores));
    var maxY = Math.max(0, Math.max.apply(null, valores));
    if (Math.abs(maxY - minY) < 1e-6) {
      maxY += 100;
      minY -= 100;
    }
    var margenY = (maxY - minY) * 0.16;
    minY -= margenY;
    maxY += margenY;

    function mapY(v) {
      return pad.top + ((maxY - v) / (maxY - minY)) * plotH;
    }

    // Rejilla horizontal y eje Y
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 1;
    ctx.font = '11px Segoe UI, sans-serif';
    ctx.fillStyle = '#475569';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';

    for (var g = 0; g <= 4; g++) {
      var valG = minY + ((maxY - minY) * g) / 4;
      var yG = mapY(valG);
      ctx.beginPath();
      ctx.moveTo(pad.left, yG);
      ctx.lineTo(w - pad.right, yG);
      ctx.stroke();
      ctx.fillText(formatearEjeCorto(valG), pad.left - 8, yG);
    }

    // Línea de cero
    var yCero = mapY(0);
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(pad.left, yCero);
    ctx.lineTo(w - pad.right, yCero);
    ctx.stroke();

    // Barras de flujos con etiquetas de valor
    var n = datos.length;
    var anchoSlot = plotW / n;
    var anchoBarra = Math.max(12, Math.min(42, anchoSlot * 0.56));
    var mostrarEtiquetasBarras = n <= 12;

    for (var j = 0; j < n; j++) {
      var xCentro = pad.left + anchoSlot * (j + 0.5);
      var fVal = datos[j].flujoTotal;
      var yVal = mapY(fVal);
      var barTop = Math.min(yCero, yVal);
      var barHeight = Math.max(2, Math.abs(yVal - yCero));

      ctx.fillStyle = fVal >= 0 ? '#059669' : '#dc2626';
      ctx.fillRect(xCentro - anchoBarra / 2, barTop, anchoBarra, barHeight);

      if (mostrarEtiquetasBarras) {
        ctx.fillStyle = fVal >= 0 ? '#065f46' : '#991b1b';
        ctx.font = 'bold 10px Segoe UI, sans-serif';
        ctx.textAlign = 'center';
        if (fVal >= 0) {
          ctx.textBaseline = 'bottom';
          ctx.fillText(formatearEjeCorto(fVal), xCentro, barTop - 4);
        } else {
          ctx.textBaseline = 'top';
          ctx.fillText(formatearEjeCorto(fVal), xCentro, barTop + barHeight + 4);
        }
      }

      // Etiqueta eje X
      ctx.font = '11px Segoe UI, sans-serif';
      ctx.fillStyle = '#1e293b';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText('t=' + datos[j].periodo, xCentro, h - pad.bottom + 8);
    }

    // Línea de acumulado descontado
    ctx.strokeStyle = '#1e40af';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    for (var k = 0; k < n; k++) {
      var xP = pad.left + anchoSlot * (k + 0.5);
      var yP = mapY(datos[k].acumuladoDescontado);
      if (k === 0) ctx.moveTo(xP, yP);
      else ctx.lineTo(xP, yP);
    }
    ctx.stroke();

    for (var m = 0; m < n; m++) {
      var xDot = pad.left + anchoSlot * (m + 0.5);
      var yDot = mapY(datos[m].acumuladoDescontado);
      ctx.fillStyle = '#1e40af';
      ctx.beginPath();
      ctx.arc(xDot, yDot, 3.8, 0, Math.PI * 2);
      ctx.fill();
    }

    // Títulos de ejes
    ctx.fillStyle = '#334155';
    ctx.font = 'bold 11px Segoe UI, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillText('Periodo (t)', pad.left + plotW / 2, h - 6);

    ctx.save();
    ctx.translate(16, pad.top + plotH / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText('Monto', 0, 0);
    ctx.restore();

    // Leyenda superior (se adapta en dos filas si el ancho es estrecho)
    ctx.font = (compacto ? '10px' : '11px') + ' Segoe UI, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#059669';
    ctx.fillRect(pad.left, 10, 10, 10);
    ctx.fillStyle = '#1e293b';
    ctx.fillText('Flujo (+)', pad.left + 14, 15);

    ctx.fillStyle = '#dc2626';
    ctx.fillRect(pad.left + (compacto ? 74 : 78), 10, 10, 10);
    ctx.fillStyle = '#1e293b';
    ctx.fillText('Flujo (-)', pad.left + (compacto ? 88 : 92), 15);

    if (compacto) {
      ctx.fillStyle = '#1e40af';
      ctx.fillRect(pad.left, 29, 14, 3);
      ctx.fillStyle = '#1e293b';
      ctx.fillText('Acum. descontado', pad.left + 18, 30);
    } else {
      ctx.fillStyle = '#1e40af';
      ctx.fillRect(pad.left + 156, 13, 14, 3);
      ctx.fillStyle = '#1e293b';
      ctx.fillText('Acum. descontado', pad.left + 174, 15);
    }
  }

  function dibujarGraficoVANvsTasa(res) {
    var canvas = $('canvas-van-tasa');
    if (!canvas || !res.curvaVAN || res.curvaVAN.puntos.length === 0) return;
    var info = prepararCanvas(canvas);
    var ctx = info.ctx;
    var w = info.w;
    var h = info.h;
    var compacto = w < 420;

    var pad = {
      top: compacto ? 50 : 42,
      right: compacto ? 14 : 24,
      bottom: 54,
      left: compacto ? 58 : 74
    };
    var plotW = w - pad.left - pad.right;
    var plotH = h - pad.top - pad.bottom;

    var curva = res.curvaVAN;
    var puntos = curva.puntos;
    var minX = curva.minTasa;
    var maxX = curva.maxTasa;

    var ys = puntos.map(function (p) {
      return p.van;
    });
    ys.push(0);
    var minY = Math.min.apply(null, ys);
    var maxY = Math.max.apply(null, ys);
    if (Math.abs(maxY - minY) < 1e-6) {
      maxY += 100;
      minY -= 100;
    }
    var margenY = (maxY - minY) * 0.14;
    minY -= margenY;
    maxY += margenY;

    function mapX(tasa) {
      return pad.left + ((tasa - minX) / (maxX - minX)) * plotW;
    }
    function mapY(van) {
      return pad.top + ((maxY - van) / (maxY - minY)) * plotH;
    }

    // Rejilla
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 1;
    ctx.font = '11px Segoe UI, sans-serif';
    ctx.fillStyle = '#475569';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';

    for (var g = 0; g <= 4; g++) {
      var valY = minY + ((maxY - minY) * g) / 4;
      var py = mapY(valY);
      ctx.beginPath();
      ctx.moveTo(pad.left, py);
      ctx.lineTo(w - pad.right, py);
      ctx.stroke();
      ctx.fillText(formatearEjeCorto(valY), pad.left - 8, py);
    }

    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    for (var gx = 0; gx <= 4; gx++) {
      var valX = minX + ((maxX - minX) * gx) / 4;
      var px = mapX(valX);
      ctx.beginPath();
      ctx.moveTo(px, pad.top);
      ctx.lineTo(px, h - pad.bottom);
      ctx.stroke();
      ctx.fillText(valX.toFixed(0) + '%', px, h - pad.bottom + 8);
    }

    // Línea VAN = 0
    var yZero = mapY(0);
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(pad.left, yZero);
    ctx.lineTo(w - pad.right, yZero);
    ctx.stroke();

    // Curva VAN(r)
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    for (var i = 0; i < puntos.length; i++) {
      var cx = mapX(puntos[i].tasa);
      var cy = mapY(puntos[i].van);
      if (i === 0) ctx.moveTo(cx, cy);
      else ctx.lineTo(cx, cy);
    }
    ctx.stroke();

    // Marcador de tasa actual (si es constante)
    if (curva.tasaActualPorc !== null && curva.tasaActualPorc >= minX && curva.tasaActualPorc <= maxX) {
      var xAct = mapX(curva.tasaActualPorc);
      var yAct = mapY(res.van);
      ctx.save();
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = '#1e40af';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(xAct, pad.top);
      ctx.lineTo(xAct, h - pad.bottom);
      ctx.stroke();
      ctx.restore();

      ctx.fillStyle = '#1e40af';
      ctx.beginPath();
      ctx.arc(xAct, yAct, 5.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.font = 'bold 10px Segoe UI, sans-serif';
      ctx.textAlign = xAct > w - 120 ? 'right' : 'left';
      ctx.textBaseline = 'bottom';
      ctx.fillText(
        'Actual ' + CF.fmtNum(curva.tasaActualPorc, 1) + '% (' + formatearEjeCorto(res.van) + ')',
        xAct + (xAct > w - 120 ? -8 : 8),
        Math.max(pad.top + 14, yAct - 6)
      );
    }

    // Marcadores de TIR (VAN = 0)
    if (curva.raicesPorcentaje) {
      for (var r = 0; r < curva.raicesPorcentaje.length; r++) {
        var tirVal = curva.raicesPorcentaje[r];
        if (tirVal >= minX && tirVal <= maxX) {
          var xTir = mapX(tirVal);
          ctx.fillStyle = '#047857';
          ctx.beginPath();
          ctx.arc(xTir, yZero, 5.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#065f46';
          ctx.font = 'bold 10px Segoe UI, sans-serif';
          ctx.textAlign = xTir > w - 80 ? 'right' : 'center';
          ctx.textBaseline = 'bottom';
          ctx.fillText('TIR ' + CF.fmtNum(tirVal, 1) + '%', xTir, yZero - 8);
        }
      }
    }

    // Títulos de ejes
    ctx.fillStyle = '#334155';
    ctx.font = 'bold 11px Segoe UI, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillText('Tasa de descuento (%)', pad.left + plotW / 2, h - 6);

    ctx.save();
    ctx.translate(16, pad.top + plotH / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText('VAN', 0, 0);
    ctx.restore();

    // Leyenda superior (adaptativa en pantallas pequeñas)
    ctx.font = (compacto ? '10px' : '11px') + ' Segoe UI, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(pad.left, 14, 14, 3);
    ctx.fillStyle = '#1e293b';
    ctx.fillText('VAN(r)', pad.left + 18, 15);

    ctx.fillStyle = '#1e40af';
    ctx.beginPath();
    ctx.arc(pad.left + 74, 15, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1e293b';
    ctx.fillText('Tasa actual', pad.left + 82, 15);

    if (compacto) {
      ctx.fillStyle = '#047857';
      ctx.beginPath();
      ctx.arc(pad.left + 4, 31, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#1e293b';
      ctx.fillText('TIR (VAN=0)', pad.left + 12, 31);
    } else {
      ctx.fillStyle = '#047857';
      ctx.beginPath();
      ctx.arc(pad.left + 165, 15, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#1e293b';
      ctx.fillText('TIR (VAN=0)', pad.left + 173, 15);
    }
  }

  // =========================================================================
  // Convertidor de Tasas
  // =========================================================================

  function inicializarConvertidorTasas() {
    $('conv-modo').addEventListener('change', function () {
      var esEfANom = this.value === 'efectiva_a_nominal';
      $('grupo-conv-origen').classList.toggle('hidden', !esEfANom);
      $('label-conv-tasa').textContent = esEfANom
        ? 'Tasa efectiva origen (%)'
        : 'Tasa nominal anual j (%)';
    });

    document.querySelectorAll('.chip-btn[data-m]').forEach(function (chip) {
      chip.addEventListener('click', function () {
        $('conv-m').value = chip.getAttribute('data-m');
      });
    });

    $('form-tasas').addEventListener('submit', function (e) {
      e.preventDefault();
      var res = CF.convertirTasa({
        modo: $('conv-modo').value,
        tasaPorcentaje: $('conv-tasa').value,
        capitalizacionesAnio: $('conv-m').value,
        periodoOrigen: $('conv-periodo-origen').value,
        periodoDestino: $('conv-periodo-destino').value
      });

      if (!res.ok) {
        mostrarErrores($('errores-tasas'), res.errores);
        return;
      }

      mostrarErrores($('errores-tasas'), []);
      estado.ultimaConversion = res;

      $('conv-resultados-vacio').classList.add('hidden');
      $('conv-resultados-contenido').classList.remove('hidden');

      $('conv-res-principal-label').textContent =
        'Tasa Efectiva ' + res.periodoDestino.nombre;
      $('conv-res-principal').textContent = CF.fmtNum(res.efectivaDestinoPorc, 4) + '%';
      $('conv-res-tea').textContent = CF.fmtNum(res.efectivaAnualPorc, 4) + '%';
      $('conv-res-nominal').textContent = CF.fmtNum(res.nominalAnualPorc, 4) + '%';
      $('conv-res-cap').textContent = CF.fmtNum(res.tasaCapPorc, 4) + '%';
      $('conv-procedimiento').textContent = res.procedimiento;
    });

    $('btn-usar-tasa-convertida').addEventListener('click', function () {
      if (!estado.ultimaConversion || !estado.ultimaConversion.ok) return;
      var conv = estado.ultimaConversion;

      $('chk-tasa-variable').checked = false;
      $('grupo-tasa-constante').classList.remove('hidden');
      $('nota-tasa-variable').classList.add('hidden');
      $('tasa-constante').value = conv.efectivaDestinoPorc.toFixed(6);
      $('tipo-periodo').value = conv.periodoDestino.id;

      var actual = obtenerFilasEntradaActuales();
      renderizarTablaEntrada(actual.flujos, actual.tasas);

      document.querySelector('.tab-btn[data-tab="tab-principal"]').click();
      // Si el usuario ya tiene flujos llenos, recalcular automáticamente
      if ($('inversion-inicial').value !== '' && actual.flujos.every(function (f) { return f !== ''; })) {
        ejecutarCalculoPrincipal();
      }
    });
  }

  // =========================================================================
  // Cálculos Inversos
  // =========================================================================

  function actualizarCamposInverso() {
    var inc = $('inv-incognita').value;
    $('inv-wrap-inversion').classList.toggle('hidden', inc === 'inversion');
    $('inv-wrap-tasa').classList.toggle('hidden', inc === 'tasa');
    $('inv-wrap-num-periodos').classList.toggle('hidden', inc !== 'flujo_constante');
    $('inv-wrap-flujos').classList.toggle('hidden', inc === 'flujo_constante');
  }

  function inicializarCalculosInversos() {
    actualizarCamposInverso();
    $('inv-incognita').addEventListener('change', actualizarCamposInverso);

    $('btn-copiar-actual-inverso').addEventListener('click', function () {
      var actual = obtenerFilasEntradaActuales();
      if ($('inversion-inicial').value !== '') {
        $('inv-inversion').value = $('inversion-inicial').value;
      }
      if ($('tasa-constante').value !== '') {
        $('inv-tasa').value = $('tasa-constante').value;
      }
      $('inv-rescate').value = $('valor-rescate').value;
      if (actual.flujos.length > 0 && actual.flujos.some(function (f) { return f !== ''; })) {
        $('inv-flujos-texto').value = actual.flujos.join(', ');
        $('inv-num-periodos').value = String(actual.flujos.length);
      }
    });

    $('form-inversos').addEventListener('submit', function (e) {
      e.preventDefault();
      var inc = $('inv-incognita').value;
      var flujosParsed = parsearListaFlujosTexto($('inv-flujos-texto').value);

      var res = CF.calcularInverso({
        incognita: inc,
        objetivoTipo: $('inv-objetivo-tipo').value,
        valorObjetivo: $('inv-valor-objetivo').value,
        valorRescate: $('inv-rescate').value,
        inversionInicial: $('inv-inversion').value,
        tasaConstante: $('inv-tasa').value,
        esTasaVariable: false,
        numPeriodos: $('inv-num-periodos').value,
        flujos: flujosParsed,
        tipoPeriodo: $('tipo-periodo').value
      });

      if (!res.ok) {
        mostrarErrores($('errores-inversos'), res.errores);
        return;
      }

      mostrarErrores($('errores-inversos'), []);
      $('inv-resultados-vacio').classList.add('hidden');
      $('inv-resultados-contenido').classList.remove('hidden');

      var etiqueta = 'Resultado';
      var valorTxt = '';
      if (inc === 'inversion') {
        etiqueta = 'Inversión inicial necesaria (I₀)';
        valorTxt = formatoMoneda(res.resultadoPrincipal, 2);
      } else if (inc === 'flujo_constante') {
        etiqueta = 'Flujo constante necesario (FC)';
        valorTxt = formatoMoneda(res.resultadoPrincipal, 2);
      } else {
        etiqueta = 'Tasa de interés necesaria (%)';
        valorTxt = res.todasLasTasas
          .map(function (t) {
            return CF.fmtNum(t, 4) + '%';
          })
          .join(' / ');
      }

      $('inv-res-label').textContent = etiqueta;
      $('inv-res-valor').textContent = valorTxt;
      $('inv-formula').textContent = res.formula;
      $('inv-procedimiento').textContent = res.procedimiento;

      if (res.advertencia) {
        $('inv-advertencia').textContent = res.advertencia;
        $('inv-advertencia').classList.remove('hidden');
      } else {
        $('inv-advertencia').classList.add('hidden');
      }
    });
  }

  // =========================================================================
  // Comparador de Proyectos
  // =========================================================================

  function leerProyectosCompDesdeDOM() {
    var tarjetas = document.querySelectorAll('.comp-project-card');
    var lista = [];
    tarjetas.forEach(function (card) {
      lista.push({
        nombre: card.querySelector('.comp-nombre').value,
        inversionInicial: card.querySelector('.comp-inversion').value,
        tipoPeriodo: card.querySelector('.comp-periodo').value,
        tasaConstante: card.querySelector('.comp-tasa').value,
        flujosTexto: card.querySelector('.comp-flujos').value,
        valorRescate: card.querySelector('.comp-rescate').value
      });
    });
    estado.proyectosComp = lista;
    return lista;
  }

  function renderizarTarjetasComparacion() {
    var contenedor = $('contenedor-proyectos-comp');
    contenedor.innerHTML = '';

    for (var i = 0; i < estado.proyectosComp.length; i++) {
      var p = estado.proyectosComp[i];
      var card = document.createElement('div');
      card.className = 'comp-project-card';

      card.innerHTML =
        '<div class="comp-project-head">' +
        '<input type="text" class="comp-nombre" value="' +
        escaparHTML(p.nombre) +
        '" aria-label="Nombre del proyecto" />' +
        '<button type="button" class="btn btn-small btn-secondary btn-comp-copiar" data-idx="' +
        i +
        '" title="Traer datos de la calculadora principal">Usar actual</button>' +
        (estado.proyectosComp.length > 2
          ? '<button type="button" class="btn-danger-ghost btn-comp-eliminar" data-idx="' +
            i +
            '" title="Eliminar proyecto">✕</button>'
          : '') +
        '</div>' +
        '<div class="form-row">' +
        '<div class="form-group">' +
        '<label>Inversión inicial (I₀)</label>' +
        '<input type="number" step="any" min="0" inputmode="decimal" class="comp-inversion" value="' +
        escaparHTML(p.inversionInicial) +
        '" />' +
        '<small class="help-text">Desembolso inicial en t = 0.</small>' +
        '</div>' +
        '<div class="form-group">' +
        '<label>Tipo de periodo</label>' +
        '<select class="comp-periodo">' +
        '<option value="anual"' +
        (p.tipoPeriodo === 'anual' ? ' selected' : '') +
        '>Anual</option>' +
        '<option value="semestral"' +
        (p.tipoPeriodo === 'semestral' ? ' selected' : '') +
        '>Semestral</option>' +
        '<option value="trimestral"' +
        (p.tipoPeriodo === 'trimestral' ? ' selected' : '') +
        '>Trimestral</option>' +
        '<option value="mensual"' +
        (p.tipoPeriodo === 'mensual' ? ' selected' : '') +
        '>Mensual</option>' +
        '</select>' +
        '<small class="help-text">Frecuencia de los flujos.</small>' +
        '</div>' +
        '</div>' +
        '<div class="form-row">' +
        '<div class="form-group">' +
        '<label>Tasa por periodo (%)</label>' +
        '<input type="number" step="any" class="comp-tasa" value="' +
        escaparHTML(p.tasaConstante) +
        '" />' +
        '<small class="help-text">Mayor a -100%.</small>' +
        '</div>' +
        '<div class="form-group">' +
        '<label>Valor de rescate (opc.)</label>' +
        '<input type="number" step="any" class="comp-rescate" value="' +
        escaparHTML(p.valorRescate) +
        '" />' +
        '<small class="help-text">Ingreso residual final.</small>' +
        '</div>' +
        '</div>' +
        '<div class="form-group" style="margin-bottom:0;">' +
        '<label>Flujos de caja (separados por coma)</label>' +
        '<input type="text" class="comp-flujos" value="' +
        escaparHTML(p.flujosTexto) +
        '" placeholder="Ej. 500, 500, 500" />' +
        '<small class="help-text">Admite montos negativos separados por coma.</small>' +
        '</div>';

      contenedor.appendChild(card);
    }

    contenedor.querySelectorAll('.btn-comp-eliminar').forEach(function (btn) {
      btn.addEventListener('click', function () {
        leerProyectosCompDesdeDOM();
        var idx = Number(btn.getAttribute('data-idx'));
        if (estado.proyectosComp.length > 2) {
          estado.proyectosComp.splice(idx, 1);
          renderizarTarjetasComparacion();
        }
      });
    });

    contenedor.querySelectorAll('.btn-comp-copiar').forEach(function (btn) {
      btn.addEventListener('click', function () {
        leerProyectosCompDesdeDOM();
        var idx = Number(btn.getAttribute('data-idx'));
        var actual = obtenerFilasEntradaActuales();
        estado.proyectosComp[idx].inversionInicial = $('inversion-inicial').value || '0';
        estado.proyectosComp[idx].tipoPeriodo = $('tipo-periodo').value;
        estado.proyectosComp[idx].tasaConstante = $('tasa-constante').value || '10';
        estado.proyectosComp[idx].valorRescate = $('valor-rescate').value || '0';
        estado.proyectosComp[idx].flujosTexto = actual.flujos.join(', ');
        renderizarTarjetasComparacion();
      });
    });
  }

  function inicializarComparador() {
    renderizarTarjetasComparacion();

    $('btn-agregar-proyecto').addEventListener('click', function () {
      leerProyectosCompDesdeDOM();
      var letra = String.fromCharCode(65 + estado.proyectosComp.length);
      estado.proyectosComp.push({
        nombre: 'Proyecto ' + letra,
        inversionInicial: '1500',
        tipoPeriodo: 'anual',
        tasaConstante: '10',
        flujosTexto: '600, 700, 800',
        valorRescate: '0'
      });
      renderizarTarjetasComparacion();
    });

    $('btn-ejemplo-comparacion').addEventListener('click', function () {
      estado.proyectosComp = [
        {
          nombre: 'Proyecto A (3 años)',
          inversionInicial: '1000',
          tipoPeriodo: 'anual',
          tasaConstante: '10',
          flujosTexto: '500, 500, 500',
          valorRescate: '0'
        },
        {
          nombre: 'Proyecto B (4 años)',
          inversionInicial: '1400',
          tipoPeriodo: 'anual',
          tasaConstante: '10',
          flujosTexto: '450, 550, 600, 650',
          valorRescate: '150'
        },
        {
          nombre: 'Proyecto C (No rentable)',
          inversionInicial: '2000',
          tipoPeriodo: 'anual',
          tasaConstante: '10',
          flujosTexto: '500, 600, 700',
          valorRescate: '0'
        }
      ];
      renderizarTarjetasComparacion();
      ejecutarComparacion();
    });

    $('btn-comparar').addEventListener('click', ejecutarComparacion);
  }

  function ejecutarComparacion() {
    var listaCruda = leerProyectosCompDesdeDOM();
    var listaParaCalculo = listaCruda.map(function (p) {
      return {
        nombre: p.nombre,
        inversionInicial: p.inversionInicial,
        tipoPeriodo: p.tipoPeriodo,
        tasaConstante: p.tasaConstante,
        esTasaVariable: false,
        flujos: parsearListaFlujosTexto(p.flujosTexto),
        valorRescate: p.valorRescate
      };
    });

    var comp = CF.compararProyectos(listaParaCalculo);
    if (!comp.ok) {
      mostrarErrores($('errores-comparador'), comp.errores);
      $('comp-resultados').classList.add('hidden');
      return;
    }

    mostrarErrores($('errores-comparador'), []);
    estado.ultimaComparacion = comp;
    $('comp-resultados').classList.remove('hidden');

    var banner = $('comp-banner');
    banner.className = 'decision-banner';
    if (comp.algunoConviene) {
      banner.classList.add('decision-conviene');
      $('comp-badge').textContent = 'Mejor: ' + comp.proyectoRecomendado;
    } else {
      banner.classList.add('decision-no-conviene');
      $('comp-badge').textContent = 'Ninguno conviene';
    }
    $('comp-recomendacion').textContent = comp.recomendacion;

    var tbody = $('tbody-comparacion');
    tbody.innerHTML = '';

    for (var i = 0; i < comp.proyectos.length; i++) {
      var item = comp.proyectos[i];
      var r = item.resultado;
      var esGanador = comp.proyectoRecomendado === item.nombre;
      var tr = document.createElement('tr');
      if (esGanador) tr.className = 'row-winner';

      var tirTxt = r.tir.existe
        ? r.tir.raicesPorcentaje
            .map(function (t) {
              return CF.fmtNum(t, 2) + '%';
            })
            .join(' / ')
        : 'No existe';

      tr.innerHTML =
        '<td>' +
        escaparHTML(item.nombre) +
        (esGanador ? ' ★' : '') +
        '</td>' +
        '<td>' +
        formatoMoneda(r.entrada.inversionInicial, 2) +
        '</td>' +
        '<td>' +
        item.nPeriodos +
        ' (' +
        r.metaPeriodo.plural +
        ')</td>' +
        '<td class="' +
        claseSigno(r.van) +
        '">' +
        formatoMoneda(r.van, 2) +
        '</td>' +
        '<td class="' +
        claseSigno(r.vfn) +
        '">' +
        formatoMoneda(r.vfn, 2) +
        '</td>' +
        '<td>' +
        tirTxt +
        '</td>' +
        '<td>' +
        (r.ir.valor !== null ? CF.fmtNum(r.ir.valor, 3) : 'Indef.') +
        '</td>' +
        '<td>' +
        (r.bc.valor !== null ? CF.fmtNum(r.bc.valor, 3) : 'Indef.') +
        '</td>' +
        '<td>' +
        (r.pri.recuperado ? CF.fmtNum(r.pri.periodo, 2) : 'No rec.') +
        '</td>' +
        '<td>' +
        (r.prd.recuperado ? CF.fmtNum(r.prd.periodo, 2) : 'No rec.') +
        '</td>' +
        '<td class="' +
        claseSigno(item.vaeComparativo) +
        '">' +
        formatoMoneda(item.vaeComparativo, 2) +
        '</td>' +
        '<td>' +
        (r.decision.codigo === 'conviene'
          ? 'Conviene'
          : r.decision.codigo === 'no_conviene'
            ? 'No conviene'
            : 'Indiferente') +
        '</td>';

      tbody.appendChild(tr);
    }

    dibujarGraficoComparacion(comp);
  }

  function dibujarGraficoComparacion(comp) {
    var canvas = $('canvas-comparacion');
    if (!canvas) return;
    var info = prepararCanvas(canvas);
    var ctx = info.ctx;
    var w = info.w;
    var h = info.h;
    var compacto = w < 420;

    var pad = {
      top: 42,
      right: compacto ? 12 : 20,
      bottom: compacto ? 62 : 54,
      left: compacto ? 58 : 74
    };
    var plotW = w - pad.left - pad.right;
    var plotH = h - pad.top - pad.bottom;

    var vals = [0];
    comp.proyectos.forEach(function (p) {
      vals.push(p.resultado.van);
      if (p.vaeComparativo !== null) vals.push(p.vaeComparativo);
    });
    var minY = Math.min.apply(null, vals);
    var maxY = Math.max.apply(null, vals);
    if (Math.abs(maxY - minY) < 1e-6) {
      maxY += 100;
      minY -= 100;
    }
    var margen = (maxY - minY) * 0.16;
    minY -= margen;
    maxY += margen;

    function mapY(v) {
      return pad.top + ((maxY - v) / (maxY - minY)) * plotH;
    }

    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 1;
    ctx.font = '11px Segoe UI, sans-serif';
    ctx.fillStyle = '#475569';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';

    for (var g = 0; g <= 4; g++) {
      var valG = minY + ((maxY - minY) * g) / 4;
      var yG = mapY(valG);
      ctx.beginPath();
      ctx.moveTo(pad.left, yG);
      ctx.lineTo(w - pad.right, yG);
      ctx.stroke();
      ctx.fillText(formatearEjeCorto(valG), pad.left - 8, yG);
    }

    var yCero = mapY(0);
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(pad.left, yCero);
    ctx.lineTo(w - pad.right, yCero);
    ctx.stroke();

    var n = comp.proyectos.length;
    var anchoGrupo = plotW / n;
    var anchoBarra = Math.max(14, Math.min(38, anchoGrupo * 0.28));
    var maxAnchoEtiqueta = Math.max(36, anchoGrupo - 6);

    function ajustarLinea(txt) {
      if (ctx.measureText(txt).width <= maxAnchoEtiqueta) return txt;
      var resTxt = txt;
      while (resTxt.length > 1 && ctx.measureText(resTxt + '…').width > maxAnchoEtiqueta) {
        resTxt = resTxt.slice(0, -1);
      }
      return resTxt + '…';
    }

    for (var i = 0; i < n; i++) {
      var item = comp.proyectos[i];
      var xCentro = pad.left + anchoGrupo * (i + 0.5);

      // Barra VAN
      var yVan = mapY(item.resultado.van);
      var vanTop = Math.min(yCero, yVan);
      var vanH = Math.max(2, Math.abs(yVan - yCero));
      ctx.fillStyle = '#1e40af';
      ctx.fillRect(xCentro - anchoBarra - 3, vanTop, anchoBarra, vanH);

      ctx.fillStyle = '#1e3a8a';
      ctx.font = (compacto ? 'bold 9.5px' : 'bold 10px') + ' Segoe UI, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = item.resultado.van >= 0 ? 'bottom' : 'top';
      ctx.fillText(
        formatearEjeCorto(item.resultado.van),
        xCentro - anchoBarra / 2 - 3,
        item.resultado.van >= 0 ? vanTop - 4 : vanTop + vanH + 4
      );

      // Barra VAE anualizado
      var vae = item.vaeComparativo || 0;
      var yVae = mapY(vae);
      var vaeTop = Math.min(yCero, yVae);
      var vaeH = Math.max(2, Math.abs(yVae - yCero));
      ctx.fillStyle = '#059669';
      ctx.fillRect(xCentro + 3, vaeTop, anchoBarra, vaeH);

      ctx.fillStyle = '#065f46';
      ctx.textBaseline = vae >= 0 ? 'bottom' : 'top';
      ctx.fillText(
        formatearEjeCorto(vae),
        xCentro + anchoBarra / 2 + 3,
        vae >= 0 ? vaeTop - 4 : vaeTop + vaeH + 4
      );

      // Etiqueta del proyecto acotada al ancho de su grupo (hasta 2 líneas en compacto)
      ctx.font = (compacto ? '10px' : '11px') + ' Segoe UI, sans-serif';
      ctx.fillStyle = '#1e293b';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      if (compacto && ctx.measureText(item.nombre).width > maxAnchoEtiqueta && item.nombre.indexOf(' ') !== -1) {
        var partes = item.nombre.split(/\s+/);
        var l1 = '';
        var idxSplit = 0;
        while (idxSplit < partes.length) {
          var cand = l1 ? l1 + ' ' + partes[idxSplit] : partes[idxSplit];
          if (l1 && ctx.measureText(cand).width > maxAnchoEtiqueta) break;
          l1 = cand;
          idxSplit++;
        }
        var l2 = partes.slice(idxSplit).join(' ');
        ctx.fillText(ajustarLinea(l1), xCentro, h - pad.bottom + 6);
        if (l2) {
          ctx.fillText(ajustarLinea(l2), xCentro, h - pad.bottom + 19);
        }
      } else {
        ctx.fillText(ajustarLinea(item.nombre), xCentro, h - pad.bottom + 8);
      }
    }

    // Títulos de ejes
    ctx.fillStyle = '#334155';
    ctx.font = 'bold 11px Segoe UI, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillText('Proyectos comparados', pad.left + plotW / 2, h - 6);

    ctx.save();
    ctx.translate(16, pad.top + plotH / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText('Monto', 0, 0);
    ctx.restore();

    // Leyenda
    ctx.font = '11px Segoe UI, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#1e40af';
    ctx.fillRect(pad.left, 12, 10, 10);
    ctx.fillStyle = '#1e293b';
    ctx.fillText('VAN', pad.left + 14, 17);

    ctx.fillStyle = '#059669';
    ctx.fillRect(pad.left + 64, 12, 10, 10);
    ctx.fillStyle = '#1e293b';
    ctx.fillText('VAE anualizado', pad.left + 78, 17);
  }

  // =========================================================================
  // Inicialización general y redimensionado responsivo de gráficos
  // =========================================================================

  window.addEventListener('resize', function () {
    if (estado.ultimoResultado && estado.ultimoResultado.ok) {
      dibujarGraficosPrincipales(estado.ultimoResultado);
    }
    if (estado.ultimaComparacion && estado.ultimaComparacion.ok) {
      dibujarGraficoComparacion(estado.ultimaComparacion);
    }
  });

  document.addEventListener('DOMContentLoaded', function () {
    inicializarTabs();
    inicializarFormularioPrincipal();
    inicializarConvertidorTasas();
    inicializarCalculosInversos();
    inicializarComparador();
  });
})();
