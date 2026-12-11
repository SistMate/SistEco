# Contrato entre la lógica y la interfaz

La interfaz solo usa `calcular(entrada)` de `modulos/series-uniformes/js/index.js`.

## Entrada (todo puede ser texto tal como lo escribe la persona)

| Campo | Valores | Notas |
|---|---|---|
| `incognita` | `'F' 'P' 'A' 'n' 'i'` | Qué se calcula |
| `dado` | `'P' 'F'` | Solo si la incógnita es A, n o i |
| `A`, `P`, `F`, `n` | texto/número | Solo los que pide la incógnita. Acepta `1 000,50`, `1.000,50`, `100.000` |
| `tasa.valor` | `'8'` | **En porcentaje** (8 = 8 %) |
| `tasa.tipo` | `'efectiva' 'nominal'` | |
| `tasa.base` | `'periodo' 'anual'` | Solo efectiva: ¿ya viene por periodo de pago o es anual? |
| `tasa.capitalizacionesAnio` | `'12'` | Solo nominal |
| `pagosPorAnio` | `'1' '2' '4' '12'` | Por defecto 1 |
| `tipo` | `'ordinaria' 'anticipada'` | Pago al final / al inicio |
| `k` | `'0'` | Periodos de diferimiento (no combinable con anticipada) |

Qué datos pide cada incógnita: F y P → A, i, n · A → (P o F), i, n · n → A, i, (P o F) · i → A, n, (P o F).

## Salida

```js
// Error
{ ok: false, errores: [{ campo: 'A', mensaje: '...' }] }   // campo = nombre del input o 'tasa' / 'general'

// Éxito
{
  ok: true,
  resumen: 'P = 981 814,74',
  resultado: { A, P, F, i, n, nEntero, tipo, k },      // i en decimal por periodo
  tasa: { porPeriodo, efectivaAnual, nominalAnual, pagosPorAnio },
  pasos: [{ titulo, lineas: [texto] }],                // versión en texto plano (se conserva por compatibilidad)
  desarrollo: [{ titulo, texto?, ecuaciones?: [LaTeX], tabla?: { encabezados, filas }, diagrama?: true, destacado?: true }],
  perspectiva: 'deudor' | 'ahorrador',
  totales: { perspectiva, aportado, interes, final } | null,   // lo que pones/pagas, el interés y el valor final
  flujoCaja: [{ t, monto }],                            // null si n no es entero
  tablas: { perspectiva: 'deudor'|'ahorrador', amortizacion: [...], acumulacion: [...] },
  graficas: {
    saldoFondo:      { titulo, etiquetas, valores },
    saldoDeuda:      { titulo, etiquetas, valores },
    composicionPago: { titulo, etiquetas, series: [{ nombre, valores }] },
    aportesIntereses:{ titulo, etiquetas, series: [{ nombre, valores }] },
    flujoCaja:       { titulo, etiquetas, valores, roles }   // roles: 'P' | 'A' | 'F'
  },
  advertencias: [texto]
}
```

Filas de `amortizacion`: `periodo, saldoInicial, pago, interes, abono, saldoFinal`.
Filas de `acumulacion`: `periodo, saldoInicial, deposito, interes, saldoFinal`.

## Atributos que el HTML debe respetar

- `<form data-serie="form">` con inputs por `name` (`incognita`, `dado`, `A`, `P`, `F`, `n`, `tasa.valor`, `tasa.tipo`, `tasa.base`, `tasa.capitalizacionesAnio`, `pagosPorAnio`, `tipo`, `k`).
- Contenedores `data-campo="A|P|F|n|tasa|dado"`: se ocultan solos según la incógnita (atributo `hidden`; el CSS debe respetarlo: `[hidden]{display:none !important}`).
- `data-error-de="<campo>"`: aquí se escribe el error de ese campo; el input recibe `aria-invalid="true"`.
- Salidas: `data-serie="resumen" | "pasos" | "advertencias" | "errores" | "tabla-amortizacion" | "tabla-acumulacion"`.
- Eventos en el form: `serie:resultado` (detail = respuesta de `calcular`) y `serie:error`. Las gráficas se dibujan escuchando `serie:resultado`.

## Desarrollo en LaTeX

`desarrollo` trae cada paso con sus ecuaciones en LaTeX. Se dibujan con KaTeX (`compartido/js/matematica.js`, función `texHTML`).
El paso con `diagrama: true` es el lugar donde se inserta el diagrama de flujo de caja.

## Enlaces que rellenan la calculadora

`index.html?incognita=P&A=100000&n=20&tasa.valor=8#calculadora` rellena el formulario y calcula al abrir.
Cualquier campo del formulario (por su `name`) puede ir en la URL. La página `teoria.html` los usa en sus ejemplos.
