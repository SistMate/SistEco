# Calculadora de Series Uniformes

Grupo 23 · Sistemas Económicos

Aplicación web que resuelve problemas de **series uniformes** (anualidades) mostrando
el procedimiento paso a paso, el diagrama de flujo de efectivo y las gráficas de cada
problema.

**En línea:** https://goku673.github.io/series-uniformes-g23/

## Qué resuelve

Una serie uniforme es un conjunto de pagos iguales `A` al final de cada periodo,
durante `n` periodos, con una tasa de interés `i` por periodo.

La calculadora despeja cualquiera de las cinco variables:

| Incógnita | Factor | Fórmula |
|---|---|---|
| `F` dado `A` | Cantidad compuesta de una serie (F/A) | `F = A [((1+i)^n − 1) / i]` |
| `A` dado `F` | Fondo de amortización (A/F) | `A = F [i / ((1+i)^n − 1)]` |
| `P` dado `A` | Valor presente de una serie (P/A) | `P = A [(1 − (1+i)^-n) / i]` |
| `A` dado `P` | Recuperación de capital (A/P) | `A = P [i / (1 − (1+i)^-n)]` |
| `n` | — | `n = ln(1 + F·i/A) / ln(1+i)` |
| `i` | — | por tanteo e interpolación (solución numérica) |

Admite además un depósito o pago inicial en `t = 0`.

## Secciones

- **Calculadora** — formulario, resultado, procedimiento paso a paso, diagrama de flujo
  de efectivo, gráficas de saldo y composición, y tabla periodo por periodo.
- **Equivalencia de flujos** — halla la incógnita `X` que hace equivalentes dos series
  de flujos. Agrupa los pagos iguales consecutivos en bloques y los lleva al presente
  con los factores `(P/A)` y `(P/F)`.
- **Ejercicios del tema** — los diez ejercicios del tema, resueltos con un clic.
- **Teoría y fórmulas** — definición, los cuatro factores y la deducción del factor de
  valor presente.
- **Equipo** — integrantes del grupo.

## Ejercicios incluidos

| Ejercicio | Incógnita | Resultado |
|---|---|---|
| Resuelto 1 — meta de $ 5 000 en 5 años, con $ 500 iniciales, 7 % | A | $ 747,51 |
| Resuelto 2 — $ 3 000 anuales durante 10 años, 9 % | F | $ 45 578,79 |
| Resuelto 3 — préstamo de $ 100 000 a 5 años, 8 % | A | $ 25 045,65 |
| Resuelto 4 — 20 pagos anuales de $ 100 000, 8 % | P | $ 981 814,74 |
| Resuelto 5 — anualidad de 4 años de $ 2 000, 6 % | P | $ 6 930,21 |
| Resuelto 6 — lotería, 21 pagos de $ 24 000, 10 % | P | $ 207 568,66 |
| Para resolver 1 — equivalencia de flujos, 18 % | C | $ 409,01 |
| Para resolver 2 — lavadora, 12 pagos de $ 110, 1 % mensual | P | $ 1 238,06 |
| Para resolver 3 — ahorro de $ 1 000 anuales, 6 %, 10 años | F | $ 13 180,79 |
| Para resolver 4 — coche, $ 1 500 + $ 190 × 60 meses, 1,5 % mensual | P | $ 8 982,25 |

## Cómo ejecutarlo

Es un único archivo HTML sin dependencias ni paso de compilación. Basta con abrirlo:

```
index.html
```

O servirlo localmente, si se prefiere:

```
npx serve .
```

## Detalles técnicos

- HTML, CSS y JavaScript en un solo archivo, sin librerías externas.
- Gráficas y diagramas dibujados en SVG, generados por la propia página.
- Modo claro y oscuro.
- Diseño adaptable a celular.
- Botón para imprimir o guardar en PDF el resultado con su procedimiento y gráficas.

## Equipo

| Integrante | Correo |
|---|---|
| Freddy Amin Zapata Morato | 202105321@est.umss.edu |
| Kenin Diego Zarate Mamani | 202009981@est.umss.edu |
