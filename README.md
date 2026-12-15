# SistEco · Series variables con gradiente aritmético

Calculadora del grupo 20 para Sistemas Económicos, UMSS, semestre II/2026. Trabaja con pagos vencidos cuyo importe cambia en una cantidad fija por periodo.

La calculadora está desplegada en [sis-eco-g20.hermesoft.com](https://sis-eco-g20.hermesoft.com/).

## Uso

Para usarla sin conexión, abre [index.html](index.html) directamente en el navegador. No requiere instalación, servidor ni compilación.

1. En **Calculadora**, abre **Ejercicios del tema** y elige un enunciado. Al iniciar se muestra el ejercicio 11 de la página 26.
2. Para trabajar con otros datos, selecciona la incógnita y modifica los campos. Ingresa importes sin separador de miles. Se acepta coma o punto decimal.
3. Pulsa **Calcular**. Revisa **Flujo de caja**, **Paso a paso** o **Tabla**. En el gráfico usa el puntero o las flechas izquierda y derecha para consultar cada barra.
4. En **Guía teórica** encontrarás las fórmulas. **Historial** conserva los últimos 50 cálculos manuales en el navegador si permite almacenamiento local. Abrir un ejemplo o recuperar un resultado no lo duplica.

## Casos y supuestos

| Opción | Qué resuelve |
| --- | --- |
| Valor presente | Descuenta los pagos al periodo cero. |
| Valor futuro | Acumula los pagos al final del plazo. |
| Primer pago | Despeja la base de la serie desde un valor presente o futuro. |
| Pago o número de periodos | Halla el pago en un periodo, el plazo desde el último pago o el primer plazo que cubre un valor presente. |
| Conversión de tasas | Convierte una tasa efectiva o nominal anual y permite aplicarla a los pagos. |
| Amortización con prepago | Calcula la cuota original y el pago que liquida el saldo. Detiene el plan al saldar la deuda. |

El primer flujo es A. A partir del segundo, cada pago aumenta o disminuye en G. Ingresa G sin signo y elige la dirección. La tasa efectiva debe corresponder al periodo de los pagos. Por ejemplo, ingresa 15 para indicar 15 %. Se admite tasa cero y un máximo de 1.200 periodos. En series largas, el gráfico selecciona una muestra y la tabla conserva todos los periodos.

## Material de clase

Ejercicios adaptados de Emir Vargas, *Valor del dinero en el tiempo*, unidad 2, según la numeración impresa.

- **Página 26, ejercicios 11 a 16.** Ingresos, compra a plazos, préstamos, alquiler y ahorro.
- **Página 35, ejercicios 1 a 7.** En los ejercicios 1 y 4, después de hallar el plazo usa **Calcular valor presente** para resolver la segunda parte. En el 7 consulta el último pago.
- **Página 35, ejercicio 3.** Con el 0,5 % mensual convertido a tasa semestral, 24 pagos equivalen a $ 32.245,12 y 25 a $ 34.138,12. El valor de $ 33.558 queda entre ambos. El primer plazo que cubre la meta es de 25 semestres.

## Versión web y pruebas

La aplicación usa HTML, CSS, JavaScript y SVG sin dependencias de red. Para la versión web, sirve juntos `index.html`, `app.webmanifest`, `icon.svg` y `sw.js` mediante HTTPS o en localhost. Tras la primera carga y activación del service worker, se puede volver a abrir sin red. La opción de instalar depende del navegador.

Con Node.js se pueden ejecutar las pruebas numéricas sin instalar paquetes.

```powershell
node --test calculos.test.cjs
```

## Equipo

- Rudy Daniel Contreras Rojas
- Escobar Vasquez Ignacio Alex
- Arnold Anthony Mendoza Hinojosa
- Jhohan David Ojeda Santos
- Natalie Saravia Camacho
- Santiago Jose Maria Salguero López
