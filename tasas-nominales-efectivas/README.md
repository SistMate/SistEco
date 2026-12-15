# Calculadora de Tasas Nominales y Efectivas

Módulo del **Grupo 22** · Sistemas Económicos · Tema: Tasas nominales y efectivas.

## Qué incluye
- **Calculadora:** convierte una tasa nominal (capitalizable m veces al año), una tasa nominal con capitalización continua o una tasa efectiva de un periodo a la tasa efectiva de cualquier otro periodo (anual, semestral, cuatrimestral, trimestral, bimestral, mensual, diaria). Muestra el procedimiento paso a paso con las fórmulas, una comparación por periodos, el crecimiento de un capital y una tabla de capitalización periodo a periodo.
- **Ejercicios:** 44 ejercicios del libro (resueltos, propuestos y para clase). Los que traen respuesta en el libro se verifican con ✓.
- **Teoría:** diferencia entre tasa nominal y efectiva, interpretación de enunciados, fórmulas y los 6 casos del libro.

## Fórmulas
- Nominal → efectiva anual: `i = (1 + r/m)^m − 1`
- Capitalización continua → efectiva anual: `i = e^r − 1`
- Efectiva periódica → anual: `i = (1 + i_p)^p − 1`
- Equivalencia entre periodos: `i_q = (1 + i_anual)^(1/q) − 1`

## Cómo ejecutarlo
Un único archivo HTML con Tailwind CSS por CDN (necesita internet). Abre `index.html` en el navegador.

Desplegado en: *localhost (no desplegado)*
