// Tablas periodo a periodo. Requieren n entero.
// Las dos usan la misma línea de tiempo: periodos 1 ... k+n.

function pagaEn(t, { tipo, k, n }) {
  // Ordinaria: pago al final de los periodos k+1 ... k+n. Anticipada: al inicio de 1 ... n.
  return tipo === 'anticipada' ? t >= 1 && t <= n : t > k && t <= k + n;
}

/**
 * Tabla de amortización de un préstamo P pagado con la serie A.
 * Filas: { periodo, saldoInicial, pago, interes, abono, saldoFinal }
 * (En periodos de diferimiento el interés se capitaliza y el abono es negativo.)
 */
export function tablaAmortizacion({ P, A, i, n, tipo = 'ordinaria', k = 0 }) {
  const filas = [];
  let saldo = P;
  for (let t = 1; t <= k + n; t++) {
    const pago = pagaEn(t, { tipo, k, n }) ? A : 0;
    const saldoInicial = saldo;
    let interes;
    if (tipo === 'anticipada') {
      interes = (saldoInicial - pago) * i; // el pago baja la base sobre la que se cobra interés
      saldo = saldoInicial - pago + interes;
    } else {
      interes = saldoInicial * i;
      saldo = saldoInicial + interes - pago;
    }
    filas.push({
      periodo: t,
      saldoInicial,
      pago,
      interes,
      abono: pago - interes,
      saldoFinal: Math.abs(saldo) < 1e-6 ? 0 : saldo,
    });
  }
  return filas;
}

/**
 * Tabla de acumulación (fondo): depósitos A que forman F.
 * Filas: { periodo, saldoInicial, deposito, interes, saldoFinal }
 */
export function tablaAcumulacion({ A, i, n, tipo = 'ordinaria', k = 0 }) {
  const filas = [];
  let saldo = 0;
  for (let t = 1; t <= k + n; t++) {
    const deposito = pagaEn(t, { tipo, k, n }) ? A : 0;
    const saldoInicial = saldo;
    let interes;
    if (tipo === 'anticipada') {
      interes = (saldoInicial + deposito) * i;
      saldo = saldoInicial + deposito + interes;
    } else {
      interes = saldoInicial * i;
      saldo = saldoInicial + interes + deposito;
    }
    filas.push({ periodo: t, saldoInicial, deposito, interes, saldoFinal: saldo });
  }
  return filas;
}

// Flujos del diagrama de flujo de caja: [{ t, monto, rol }]  (rol: 'P' | 'A' | 'F').
// Positivo = entra dinero, negativo = sale. No se suman flujos del mismo instante:
// así el diagrama puede dibujar P y el primer A por separado (serie anticipada).
// "perspectiva" 'deudor': recibe P en t = 0 y paga A. 'ahorrador': deposita A y recibe F al final.
export function flujoDeCaja({ P, A, F, n, tipo = 'ordinaria', k = 0, perspectiva = 'deudor' }) {
  const puntos = [];
  const ultimo = tipo === 'anticipada' ? n : k + n;
  const instantePago = (j) => (tipo === 'anticipada' ? j - 1 : k + j); // j = 1..n

  if (perspectiva === 'deudor') puntos.push({ t: 0, monto: P, rol: 'P' });
  for (let j = 1; j <= n; j++) puntos.push({ t: instantePago(j), monto: -A, rol: 'A' });
  if (perspectiva === 'ahorrador') puntos.push({ t: ultimo, monto: F, rol: 'F' });
  return puntos.sort((a, b) => a.t - b.t);
}
