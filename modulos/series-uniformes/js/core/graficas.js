// Datos listos para cualquier librería de gráficas (Chart.js, SVG propio, etc.).
// Todas las series son { etiquetas: [...], valores: [...] } o con varias series.

export function datosGraficas({ acumulacion, amortizacion, flujo }) {
  const g = {};

  if (acumulacion) {
    g.saldoFondo = {
      titulo: 'Crecimiento del fondo',
      etiquetas: ['0', ...acumulacion.map((f) => String(f.periodo))],
      valores: [0, ...acumulacion.map((f) => f.saldoFinal)],
    };

    // Lo que pones de tu bolsillo frente a lo que gana el interés, acumulado periodo a periodo
    let aportado = 0;
    const aportes = [0];
    const intereses = [0];
    for (const f of acumulacion) {
      aportado += f.deposito;
      aportes.push(aportado);
      intereses.push(f.saldoFinal - aportado);
    }
    g.aportesIntereses = {
      titulo: 'Lo que aportas y lo que gana el interés',
      etiquetas: ['0', ...acumulacion.map((f) => String(f.periodo))],
      series: [
        { nombre: 'Aportes acumulados', valores: aportes },
        { nombre: 'Intereses acumulados', valores: intereses },
      ],
    };
  }

  if (amortizacion) {
    g.saldoDeuda = {
      titulo: 'Saldo de la deuda',
      etiquetas: ['0', ...amortizacion.map((f) => String(f.periodo))],
      valores: [amortizacion[0]?.saldoInicial ?? 0, ...amortizacion.map((f) => f.saldoFinal)],
    };
    const pagos = amortizacion.filter((f) => f.pago > 0);
    g.composicionPago = {
      titulo: 'Composición de cada pago',
      etiquetas: pagos.map((f) => String(f.periodo)),
      series: [
        { nombre: 'Interés', valores: pagos.map((f) => f.interes) },
        { nombre: 'Abono a capital', valores: pagos.map((f) => f.abono) },
      ],
    };
  }

  if (flujo) {
    g.flujoCaja = {
      titulo: 'Diagrama de flujo de caja',
      etiquetas: flujo.map((p) => String(p.t)),
      valores: flujo.map((p) => p.monto),
      roles: flujo.map((p) => p.rol),
    };
  }
  return g;
}
