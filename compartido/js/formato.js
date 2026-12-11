// Formato numérico estilo Bolivia: 45 578,79  (miles con espacio, decimales con coma).

export function formatearNumero(x, { decimales = 2, miles = ' ', decimal = ',' } = {}) {
  if (typeof x !== 'number' || !Number.isFinite(x)) return '—';
  const negativo = x < 0;
  const [entera, fraccion] = Math.abs(x).toFixed(decimales).split('.');
  const conMiles = entera.replace(/\B(?=(\d{3})+(?!\d))/g, miles);
  const cuerpo = fraccion ? `${conMiles}${decimal}${fraccion}` : conMiles;
  return negativo && Number(`${entera}.${fraccion ?? 0}`) !== 0 ? `-${cuerpo}` : cuerpo;
}

export function formatearMoneda(x, simbolo = 'Bs', opciones = {}) {
  return `${formatearNumero(x, opciones)} ${simbolo}`;
}

// Tasa en decimales (0.08) -> "8,00 %"
export function formatearPorcentaje(i, decimales = 2) {
  return `${formatearNumero(i * 100, { decimales })} %`;
}

// Acepta lo que escribe una persona: "1 000,50", "1.000,50", "1,000.50", "8%", "8,5".
// Devuelve NaN si no se puede interpretar. Regla para un solo punto: es decimal ("1.5" -> 1.5).
// Con { puntoEsMiles: true } (úsalo en montos de dinero) un punto con exactamente 3 dígitos
// detrás, como "100.000" o "1.500", se lee como separador de miles.
export function parsearNumero(texto, { puntoEsMiles = false } = {}) {
  if (typeof texto === 'number') return texto;
  if (texto == null) return NaN;
  let t = String(texto).trim().replace(/[%\s ]/g, '').replace(/^Bs\.?/i, '');
  if (t === '') return NaN;
  if (puntoEsMiles && /^[-+]?\d{1,3}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, '');
  const ultimaComa = t.lastIndexOf(',');
  const ultimoPunto = t.lastIndexOf('.');
  if (ultimaComa >= 0 && ultimoPunto >= 0) {
    // El separador que aparece último es el decimal.
    if (ultimaComa > ultimoPunto) t = t.replace(/\./g, '').replace(',', '.');
    else t = t.replace(/,/g, '');
  } else if (ultimaComa >= 0) {
    t = (t.match(/,/g) || []).length > 1 ? t.replace(/,/g, '') : t.replace(',', '.');
  } else if ((t.match(/\./g) || []).length > 1) {
    t = t.replace(/\./g, '');
  }
  return /^[-+]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?$/i.test(t) ? Number(t) : NaN;
}
