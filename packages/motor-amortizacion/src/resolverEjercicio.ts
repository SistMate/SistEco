import Decimal from "decimal.js";
import {
  Ejercicio,
  EjercicioSchema,
  FilaAmortizacion,
  MetricasResultado,
  PasoResultado,
  PuntoGrafico,
  Resultado,
  ResultadoSistema,
  ResultadoSchema,
} from "@amortizacion/contratos";

const periodosPorAnio: Record<Ejercicio["tasa"]["periodo"], number> = {
  Mensual: 12,
  Bimensual: 6,
  Trimestral: 4,
  Cuatrimestral: 3,
  Semestral: 2,
  Anual: 1,
};

type FilaCalculo = {
  periodo: number;
  saldoInicial: Decimal;
  interes: Decimal;
  amortizacion: Decimal;
  cuota: Decimal;
  saldoFinal: Decimal;
};

export function resolverEjercicio(entrada: Ejercicio): Resultado {
  const ejercicio = EjercicioSchema.parse(entrada);
  const resultados: ResultadoSistema[] = ejercicio.sistema === "Ambos"
    ? [calcularSistema(ejercicio, "PRICE"), calcularSistema(ejercicio, "SAC")]
    : [calcularSistema(ejercicio, ejercicio.sistema)];

  const salida: Resultado = ejercicio.sistema === "Ambos"
    ? { ejercicio, sistema: "Ambos", resultados: [resultados[0], resultados[1]] }
    : { ...resultados[0], ejercicio };

  return ResultadoSchema.parse(salida);
}

function calcularSistema(ejercicio: Ejercicio, sistema: "PRICE" | "SAC"): ResultadoSistema {
  const monto = new Decimal(ejercicio.monto);
  const tasa = tasaPorPeriodo(ejercicio);
  const periodosActivos = ejercicio.pagos.cuotas - ejercicio.gracia;
  const amortizacionSAC = periodosActivos > 0 ? monto.div(periodosActivos) : new Decimal(0);
  const cuotaPrice = periodosActivos > 0
    ? calcularCuotaPrice(monto, tasa, periodosActivos)
    : new Decimal(0);
  let saldo = monto;
  let interesTotal = new Decimal(0);
  const filas: FilaCalculo[] = [];

  for (let periodo = 1; periodo <= ejercicio.pagos.cuotas; periodo++) {
    const saldoInicial = saldo;
    const interes = saldo.mul(tasa);
    const enGracia = periodo <= ejercicio.gracia;
    let amortizacion = new Decimal(0);
    let cuota = interes;

    if (!enGracia) {
      amortizacion = sistema === "PRICE" ? cuotaPrice.minus(interes) : amortizacionSAC;
      if (periodo === ejercicio.pagos.cuotas) amortizacion = saldo;
      cuota = interes.plus(amortizacion);
    }

    saldo = Decimal.max(0, saldo.minus(amortizacion));
    interesTotal = interesTotal.plus(interes);
    filas.push({ periodo, saldoInicial, interes, amortizacion, cuota, saldoFinal: saldo });
  }

  const tabla: FilaAmortizacion[] = filas.map((fila) => ({
    periodo: fila.periodo,
    saldoInicial: formatoDinero(fila.saldoInicial),
    interes: formatoDinero(fila.interes),
    amortizacion: formatoDinero(fila.amortizacion),
    cuota: formatoDinero(fila.cuota),
    saldoFinal: formatoDinero(fila.saldoFinal),
  }));
  const totalPagado = filas.reduce((total, fila) => total.plus(fila.cuota), new Decimal(0));
  const metricas: MetricasResultado = {
    monto: formatoDinero(monto),
    cuota: formatoDinero(sistema === "SAC" ? amortizacionSAC.plus(monto.mul(tasa)) : cuotaPrice),
    tasaPeriodica: tasa.mul(100).toDecimalPlaces(6).toString(),
    interesTotal: formatoDinero(interesTotal),
    totalPagado: formatoDinero(totalPagado),
  };
  const tasaFormateada = `${metricas.tasaPeriodica}%`;
  const pasos: PasoResultado[] = [
    {
      id: "tasa-periodica",
      titulo: "Tasa periódica",
      formula: ejercicio.tasa.tipo === "Efectiva"
        ? "iₚ = (1 + iₑ)^(mₑ/mₚ) − 1"
        : "iₚ = (1 + j/mₑ)^(mₑ/mₚ) − 1",
      datos: [`Tasa ${ejercicio.tasa.tipo.toLowerCase()}: ${ejercicio.tasa.valor}% ${ejercicio.tasa.periodo.toLowerCase()}`],
      reemplazo: `iₚ = ${tasaFormateada}`,
      resultado: tasaFormateada,
    },
    {
      id: "cuota",
      titulo: "Valor de la cuota",
      formula: sistema === "PRICE" ? "A = P · i / [1 − (1+i)⁻ⁿ]" : "Aₖ = P/n + Iₖ",
      datos: [`Préstamo: ${metricas.monto}`, `Número de cuotas: ${ejercicio.pagos.cuotas}`],
      reemplazo: `${sistema} · ${metricas.cuota}`,
      resultado: metricas.cuota,
    },
    {
      id: "interes-total",
      titulo: "Interés total pagado",
      formula: "I total = suma de los intereses de cada período",
      datos: [`Sistema: ${sistema}`],
      reemplazo: `I total = ${metricas.interesTotal}`,
      resultado: metricas.interesTotal,
    },
  ];
  const grafico: PuntoGrafico[] = filas.map((fila) => ({
    periodo: fila.periodo,
    interes: fila.interes.toNumber(),
    capital: fila.amortizacion.toNumber(),
  }));

  return { sistema, metricas, pasos, tabla, grafico };
}

function tasaPorPeriodo(ejercicio: Ejercicio): Decimal {
  const periodosTasa = periodosPorAnio[ejercicio.tasa.periodo];
  const periodosPago = periodosPorAnio[ejercicio.pagos.frecuencia];
  const exponente = new Decimal(periodosTasa).div(periodosPago);

  if (ejercicio.tasa.tipo === "Efectiva") {
    return new Decimal(1).plus(new Decimal(ejercicio.tasa.valor).div(100)).pow(exponente).minus(1);
  }

  const tasaCapitalizable = new Decimal(ejercicio.tasa.valor).div(100).div(periodosTasa);
  return new Decimal(1).plus(tasaCapitalizable).pow(exponente).minus(1);
}

function calcularCuotaPrice(monto: Decimal, tasa: Decimal, periodos: number): Decimal {
  if (tasa.isZero()) return monto.div(periodos);
  return monto.mul(tasa).div(new Decimal(1).minus(new Decimal(1).plus(tasa).pow(-periodos)));
}

function formatoDinero(valor: Decimal): string {
  return `$ ${valor.toDecimalPlaces(2).toFixed(2)}`;
}