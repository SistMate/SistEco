# Ejemplo: calculadora de series uniformes

Brief de ejemplo que aplica Marbled Editorial UI a un tema de ingeniería económica. Sirve de plantilla: para otro proyecto, copiar este formato.

## Tema y función

Calculadora de **series uniformes** (anualidades): pagos iguales A repetidos durante n periodos con tasa de interés i por periodo. El usuario ingresa los datos que conoce y obtiene el valor que busca, con una gráfica y una tabla por periodo.

## Fórmulas (factores estándar)

Con i = tasa por periodo (decimal) y n = número de periodos:

- Valor presente dado A: `P = A * [(1+i)^n - 1] / [i * (1+i)^n]`  → (P/A, i, n)
- Valor futuro dado A: `F = A * [(1+i)^n - 1] / i`  → (F/A, i, n)
- A dado P: `A = P * [i * (1+i)^n] / [(1+i)^n - 1]`  → (A/P, i, n)
- A dado F: `A = F * i / [(1+i)^n - 1]`  → (A/F, i, n)

**Caso i = 0:** las fórmulas dividen entre cero. Usar `P = A*n` y `F = A*n`; `A = P/n` y `A = F/n`.

## Validaciones

- `i >= 0`, expresada en % por periodo y convertida a decimal.
- `n` entero ≥ 1.
- Montos numéricos positivos.
- Mostrar el error junto al campo, en texto con color `--accent-ink`, no solo con color (agregar mensaje).
- Redondear solo al mostrar, no en el cálculo.

## Aplicación del diseño

**ADN conservado:** papel crema, titular serif grande, eyebrows en mayúsculas, botones pill, líneas finas, motivo de anillos, franja de 4 beneficios.

**Piel adaptada:**

- Acento terracota → se usa para el **resultado** (el dato más importante) y los botones circulares. Casi no cambia la paleta: el azul marino ya comunica confianza financiera.
- Pieza protagonista → la **gráfica** (en vez de la ilustración de papel marmolado): barras o línea del saldo acumulado por periodo, en tinta y `--wash`, con el resultado resaltado en acento.
- Anillos concéntricos → representan periodos; pueden usarse como icono del logo y como bullets.

## Estructura de la pantalla

1. **Hero** (izquierda): eyebrow `INGENIERÍA ECONÓMICA`, titular serif corto (ej. "El tiempo le pone precio al dinero."), párrafo de una línea, botón primario "Calcular" y secundario "Ver fórmulas".
2. **Hero** (derecha): gráfica protagonista, que se actualiza con el cálculo.
3. **Fila de 3 tarjetas**: (a) panel de entradas (tipo de cálculo, A/P/F, i, n); (b) resultado grande en serif con acento; (c) enlace "Ver tabla por periodo".
4. **Tabla por periodo**: periodo, pago, interés, saldo. Divisores de 1px, sin cajas pesadas.
5. **Franja de 4 iconos**: las cuatro fórmulas (P/A, F/A, A/P, A/F), una línea de explicación cada una.

## Pasos de construcción sugeridos

1. Maquetar con HTML + `tokens.css` (sin lógica).
2. Funciones de cálculo puras en JS, probadas con casos conocidos (ej. A=1000, i=10%, n=5 → P≈3790.79, F≈6105.10).
3. Conectar formulario → resultado.
4. Gráfica (SVG propio o librería ligera).
5. Tabla por periodo.
6. Revisión responsive y de accesibilidad con el checklist de `SKILL.md`.

## Qué debe explicar el agente al usuario

Al terminar cada paso, una o dos frases sobre qué decisión visual o de código produjo qué efecto (por ejemplo, por qué el resultado va en acento y no en tinta, o por qué la gráfica es la pieza protagonista).
