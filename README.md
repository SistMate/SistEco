# Calculadora de VAN y VFN · Grupo 17

Proyecto de **Sistemas Económicos** · Ingeniería de Sistemas · Universidad Mayor de San Simón.

Página web que calcula el **Valor Actual Neto (VAN)** y el **Valor Futuro Neto (VFN)** de un proyecto de inversión, muestra el procedimiento paso a paso y dice si el proyecto es rentable.

## Integrantes

- Monserrat Moscoso Pierola
- Miguel Garcia Castellon
- Adriana Ismena Reyes Avila
- Estefani Rocha
- Fabio Esteban Carrillo Veizaga
- Alberto Quispe Ramirez

## Estado

**Localhost (no deployado).** Todo el código está en un solo archivo, `index.html`.

## Cómo usarla

1. Descarga `index.html` (botón **Raw** o **Download**).
2. Ábrelo con doble clic en el navegador. No necesita instalar nada ni conexión a internet.
3. Elige la pestaña **VAN** o **VFN**.
4. Escribe la **inversión inicial**, la **tasa** en porcentaje y los **flujos de caja** de cada periodo (usa **+ Agregar periodo** si necesitas más).
5. Presiona **Calcular**. Con **Cargar ejemplo** se llenan datos de prueba.

El flujo del año 0 se escribe en **Inversión inicial** (sin signo menos). Los años 1 en adelante van como flujos de caja, con signo negativo si son costos.

## Fórmulas

- **VAN** = −I₀ + Σ FCₜ / (1 + r)ᵗ
- **VFN** = −I₀(1 + r)ⁿ + Σ FCₜ(1 + r)ⁿ⁻ᵗ
- Relación entre ambos: VFN = VAN × (1 + r)ⁿ

**Regla de decisión:** si el resultado es mayor que 0 el proyecto es rentable, si es igual a 0 es indiferente y si es menor que 0 no es rentable.

## Ejemplo

Inversión de 10 000, tasa de 10 % y flujos de 3 000, 4 000, 5 000 y 6 000:

- VAN = 3 887,71
- VFN = 5 692,00
- Decisión: VAN > 0, el proyecto es rentable.

## Pruebas realizadas

Se comparó la calculadora con los ejercicios resueltos del tema, con una tolerancia de ±0,01:

| Caso | VAN | VFN |
|---|---|---|
| Anualidad (10 000, 8 %, 3 000 por 5 años) | 1 978,13 | 2 906,52 |
| Flujos irregulares (10 %) | 938,94 | 1 374,70 |
| Tasa 0 % | 0,00 | 0,00 |
| Tasa 5 % con VAN negativo | −908,10 | −1 103,80 |
| Gradiente decreciente con salvamento (10 %) | 5 555,66 | 8 947,45 |
| Máquina eléctrica, VFN al 12 % | — | −9 923,42 |

## Tecnologías

HTML, CSS y JavaScript puros, sin librerías externas.
