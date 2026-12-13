import type { Ejercicio, PasoResultado, ResultadoSistema } from "@amortizacion/contratos";
import { aNumero, formatoDinero, formatoNumero } from "../../utilidades/formatoNumeros";

/**
 * Arma los pasos como en el documento de ejercicios (convertir la tasa, calcular la cuota
 * o la amortización, fórmulas de cada fila…). Solo ordena y da formato a lo que entregó el
 * motor: la web no calcula nada.
 */

const SUPER = "⁰¹²³⁴⁵⁶⁷⁸⁹";
const sup = (n: number) => String(n).replace(/\d/g, (d) => SUPER[Number(d)]);

/** "$ 262.67" -> "$ 262,67" y "1.333333%" -> "1,333333%" dentro de un texto del motor. */
export function textoMotor(texto: string): string {
  return texto
    .replace(/\$\s*-?[\d,]+(?:\.\d+)?/g, (monto) => formatoDinero(monto))
    .replace(/(\d+)\.(\d+)(\s?%)/g, "$1,$2$3");
}

const num = (texto: string) => formatoNumero(aNumero(texto));

export function pasosDocx(sistema: ResultadoSistema, ejercicio: Ejercicio): PasoResultado[] {
  const { metricas, tabla, pasos } = sistema;
  const esPrice = sistema.sistema === "PRICE";
  const gracia = ejercicio.gracia;
  const cuotas = ejercicio.pagos.cuotas;
  const monto = num(metricas.monto);
  const i = `${metricas.tasaPeriodica.replace(".", ",")}%`;
  const primera = tabla[Math.min(gracia, tabla.length - 1)];
  const motor = (id: string) => pasos.find((p) => p.id === id);

  const lista: PasoResultado[] = [];

  const tasa = motor("tasa-periodica");
  if (tasa) {
    lista.push({
      id: "tasa",
      titulo: "Convertir la tasa",
      formula: tasa.formula,
      datos: tasa.datos.map(textoMotor),
      reemplazo: textoMotor(tasa.reemplazo),
      resultado: `i = ${i} ${ejercicio.pagos.frecuencia.toLowerCase()}`,
    });
  }

  if (esPrice) {
    lista.push({
      id: "cuota-fija",
      titulo: "Calcular la cuota fija A",
      formula: "A = P · i / [1 − (1+i)⁻ⁿ]",
      datos: [`P = ${monto}`, `i = ${i}`, `n = ${cuotas}`],
      reemplazo: `A = ${monto} · ${i} / [1 − (1 + ${i})⁻${sup(cuotas)}]`,
      resultado: `A = ${formatoDinero(metricas.cuota)}`,
    });
  } else {
    lista.push({
      id: "amortizacion-constante",
      titulo: "Calcular la amortización constante",
      formula: "Aₘ = P / n",
      datos: [`P = ${monto}`, gracia > 0 ? `n = ${cuotas} − ${gracia} de gracia` : `n = ${cuotas}`],
      reemplazo: `Aₘ = ${monto} / ${gracia > 0 ? `(${cuotas} − ${gracia})` : cuotas}`,
      resultado: `Aₘ = ${formatoDinero(primera.amortizacion)}`,
    });
  }

  if (gracia > 0) {
    lista.push({
      id: "gracia",
      titulo: "Períodos de gracia",
      formula: "I = i · P (el saldo no cambia)",
      datos: [`${gracia} período(s) de gracia: solo se pagan intereses`],
      reemplazo: `I = ${i} · ${monto}`,
      resultado: `I = ${formatoDinero(tabla[0].interes)}`,
    });
  }

  lista.push({
    id: "formulas-fila",
    titulo: "Fórmulas de cada fila",
    formula: esPrice
      ? "Iₖ = i · Sₖ₋₁     Aₘ = A − Iₖ     Sₖ = Sₖ₋₁ − Aₘ"
      : "Iₖ = i · Sₖ₋₁     Cₖ = Aₘ + Iₖ     Sₖ = Sₖ₋₁ − Aₘ",
    datos: [`Fila ${primera.periodo}`],
    reemplazo: esPrice
      ? `I = ${i} · ${num(primera.saldoInicial)} = ${num(primera.interes)};  Aₘ = ${num(primera.cuota)} − ${num(primera.interes)} = ${num(primera.amortizacion)}`
      : `I = ${i} · ${num(primera.saldoInicial)} = ${num(primera.interes)};  C = ${num(primera.amortizacion)} + ${num(primera.interes)} = ${num(primera.cuota)}`,
    resultado: `S = ${formatoDinero(primera.saldoFinal)}`,
  });

  const composicion = motor("composicion-primer-pago");
  if (composicion) {
    lista.push({
      ...composicion,
      titulo: "Composición de la primera cuota",
      datos: composicion.datos.map(textoMotor),
      reemplazo: textoMotor(composicion.reemplazo),
      resultado: textoMotor(composicion.resultado),
    });
  }

  const total = motor("interes-total");
  if (total) {
    lista.push({
      ...total,
      titulo: "Interés total pagado",
      datos: total.datos.map(textoMotor),
      reemplazo: textoMotor(total.reemplazo),
      resultado: textoMotor(total.resultado),
    });
  }

  return lista.map((paso, n) => ({ ...paso, titulo: `Paso ${n + 1}. ${paso.titulo}` }));
}
