# Calculadora Financiera de VAN y VFN

Aplicación web educativa desarrollada en **HTML, CSS y JavaScript puro** (sin frameworks, dependencias ni servidor) para la evaluación de proyectos de inversión.

## Cómo ejecutarlo

1. Descarga o clona esta carpeta.
2. Haz doble clic sobre el archivo `index.html` (o ábrelo directamente desde tu navegador web favorito: Chrome, Edge, Firefox, Safari).
3. No requiere instalación ni servidor web.

## Estructura de archivos

- `index.html`: Estructura semántica de la aplicación y pestañas (Evaluación Principal, Convertidor de Tasas, Cálculos Inversos y Comparar Proyectos).
- `styles.css`: Estilos responsivos (adaptables a escritorio y celular) y reglas de impresión (`@media print`).
- `calculos.js`: Módulo independiente con todas las fórmulas financieras, validaciones de entrada y métodos numéricos.
- `app.js`: Controlador de la interfaz, tablas dinámicas, exportación CSV y gráficos en Canvas 2D.
- `README.md`: Documentación de uso y fórmulas utilizadas.

---

## Fórmulas implementadas

Sea $I_0 \ge 0$ la inversión inicial en $t = 0$, $FC_t$ el flujo de caja del periodo $t \in \{1, \dots, n\}$, $VR$ el valor de rescate opcional (sumado al periodo $n$) y $r_t > -1$ la tasa de descuento del periodo $t$ (en decimal).

Se define el **factor de capitalización acumulado** desde $0$ hasta $t$ como:
$$F_0 = 1, \qquad F_t = \prod_{k=1}^{t} (1 + r_k)$$
(Para tasa constante $r$, simplemente $F_t = (1 + r)^t$).

### 1. Valor Actual Neto (VAN)
$$VAN = -I_0 + \sum_{t=1}^{n} \frac{FC_t}{F_t}$$
- Si $VAN > 0$: el proyecto conviene.
- Si $VAN < 0$: el proyecto no conviene.
- Si $VAN = 0$: el proyecto es indiferente.

### 2. Valor Futuro Neto (VFN)
$$VFN = -I_0 \cdot F_n + \sum_{t=1}^{n} FC_t \cdot \frac{F_n}{F_t} = VAN \cdot F_n$$

### 3. Tasa Interna de Retorno (TIR)
Tasa constante $r > -100\%$ que anula el VAN:
$$-I_0 + \sum_{t=1}^{n} \frac{FC_t}{(1 + r)^t} = 0$$
Se calcula mediante exploración de intervalos y refinamiento híbrido (Bisección + Newton-Raphson), advirtiendo cuando no existe raíz real o cuando la regla de los signos de Descartes indica más de una posible TIR.

### 4. Índice de Rentabilidad (IR) y Relación Beneficio/Costo (B/C)
$$IR = \frac{\sum_{t=1}^{n} \frac{FC_t}{F_t}}{I_0} \qquad (I_0 \neq 0)$$
$$B/C = \frac{VA(\text{Flujos positivos})}{I_0 + VA(|\text{Flujos negativos}|)}$$

### 5. Periodo de Recuperación Simple (PRI) y Descontado (PRD)
Periodo en que el flujo acumulado alcanza $0$ mediante interpolación lineal dentro del periodo de cruce:
$$PR = (t - 1) + \frac{|\text{Acumulado}_{t-1}|}{\text{Flujo}_t}$$
En el PRI se utilizan flujos nominales ($FC_t$) y en el PRD los flujos descontados ($VA_t$).

### 6. Valor Anual / Periódico Equivalente (VAE)
$$VAE = \frac{VAN}{\sum_{t=1}^{n} \frac{1}{F_t}}$$
Para tasa constante $r \neq 0$, equivale a:
$$VAE = VAN \cdot \frac{r(1 + r)^n}{(1 + r)^n - 1}$$

### 7. Conversión de Tasas Nominales y Efectivas
Dada una tasa nominal anual $j$ con $m$ capitalizaciones al año:
$$i_{\text{anual}} = \left(1 + \frac{j}{m}\right)^m - 1$$
$$i_{\text{periodo}} = (1 + i_{\text{anual}})^{1/k} - 1$$
donde $k$ es el número de periodos por año ($1$ anual, $2$ semestral, $4$ trimestral, $12$ mensual).

---

## Caso de control verificado

- **Inversión inicial:** `1000`
- **Tasa:** `10%` anual
- **Flujos:** `500`, `500`, `500`
- **Resultado esperado:**
  - **VAN** = `243,43`
  - **VFN** = `324,00`
