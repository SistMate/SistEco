const moneda = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 0,
});

const monedaDecimales = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const monedaCorta = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  notation: 'compact',
  maximumFractionDigits: 1,
});

/** $12,345 (o $12,345.67 con decimales). */
export function dinero(valor: number, conDecimales = false): string {
  if (!Number.isFinite(valor)) return '—';
  return (conDecimales ? monedaDecimales : moneda).format(valor);
}

/** $12.3K — para ejes de gráficos. */
export function dineroCorto(valor: number): string {
  return monedaCorta.format(valor);
}
