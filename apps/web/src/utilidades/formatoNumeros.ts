/**
 * Solo formato de presentación: "$ 2159.22" -> "$ 2 159,22".
 * No calcula nada (la web nunca calcula: los valores vienen del motor).
 */

export function aNumero(texto: string): number {
  return Number(texto.replace(/[^0-9.-]/g, ""));
}

export function formatoNumero(valor: number, decimales = 2): string {
  const [entero, fraccion] = Math.abs(valor).toFixed(decimales).split(".");
  const miles = entero.replace(/\B(?=(\d{3})+(?!\d))/g, " ");
  const signo = valor < 0 ? "-" : "";
  return signo + miles + (fraccion ? "," + fraccion : "");
}

/** "$ 2159.22" -> "$ 2 159,22" */
export function formatoDinero(texto: string): string {
  return "$ " + formatoNumero(aNumero(texto), 2);
}

/** "7.238053" -> "7,2381 %" */
export function formatoPorcentaje(texto: string, decimales = 4): string {
  return formatoNumero(aNumero(texto), decimales) + " %";
}