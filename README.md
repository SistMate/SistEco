# Sistemas Económicos · Calculadoras

Repositorio único de la materia. Cada grupo aporta **un módulo** en `modulos/<tema>/` y una tarjeta en el `index.html` principal.

## Cómo correrlo

```bash
npm run dev     # sirve la carpeta en http://localhost:5173  (requiere python3)
npm test        # corre las pruebas de la lógica (Node 20 o superior)
```

No hay dependencias ni paso de compilación: HTML + CSS + JavaScript (módulos ES).

## Estructura

```
sistemas-economicos/
├── index.html                      Menú principal (una tarjeta por tema)
├── compartido/                     Lo que pueden reutilizar TODOS los grupos
│   ├── css/tokens.css              Colores, tipografía, espaciado (sistema Marbled Editorial UI)
│   ├── css/base.css                Piezas comunes: botones, tarjetas, anillos, cabecera
│   ├── vendor/katex/               KaTeX (fórmulas), incluido para que funcione sin internet
│   └── js/
│       ├── matematica.js           texHTML() y dibujarFormulas(): fórmulas con KaTeX
│       ├── formato.js              Mostrar y leer números (45 578,79)
│       ├── tasas.js                Nominal ↔ efectiva ↔ por periodo
│       └── errores.js              ErrorEconomico (mensaje + campo)
├── modulos/
│   └── series-uniformes/           ← tema de nuestro grupo
│       ├── index.html              Formulario y resultados
│       ├── teoria.html             Teoría: variables, ejemplos cotidianos, deducciones
│       ├── css/estilos.css, teoria.css
│       ├── js/
│       │   ├── index.js            API pública: calcular(entrada)
│       │   ├── core/               LÓGICA pura (sin DOM): se prueba con Node
│       │   │   ├── factores.js     (F/A) (A/F) (P/A) (A/P) (P/F) (F/P)
│       │   │   ├── modelo.js       Resolver F, P, A, n, i · anticipada · diferida
│       │   │   ├── validar.js      Texto del formulario → números / errores por campo
│       │   │   ├── tablas.js       Amortización, acumulación, flujo de caja
│       │   │   ├── pasos.js        Solución paso a paso en texto plano
│       │   │   ├── desarrollo.js   Desarrollo en LaTeX (diagrama, fórmula, sustitución, resultado)
│       │   │   └── graficas.js     Datos para las gráficas
│       │   └── ui/                 Conecta el formulario con la lógica
│       │       ├── controlador.js  Lee el form, muestra errores/resultados
│       │       ├── graficas-svg.js Gráficas en SVG propio, con datos al pasar el mouse
│       │       ├── teoria.js       Esquemas, tabla de interés y ejemplos calculados de la teoría
│       │       └── main.js         Conecta eventos con gráfica, valores y pestañas
│       └── pruebas/series.test.js  Ejercicios de los apuntes como pruebas
└── docs/
    ├── CONTRATO-UI.md              Qué devuelve calcular() y qué data-* espera el HTML
    └── diseno/                     SKILL.md, guía de adaptación y ejemplo del sistema de diseño
```

## Regla de oro

`core/` **nunca** toca el DOM. Todo el diseño vive en `index.html` + `css/` + (si hace falta) `ui/`.
Así se puede cambiar la apariencia sin romper un solo cálculo, y las pruebas corren sin navegador.

## Diseño

Usa los tokens de `compartido/css/tokens.css`; no escribas colores sueltos. Las reglas están en `docs/diseno/`.
Las gráficas no llevan colores en JS: se asignan con clases en `estilos.css`.

## Para otros grupos

Copien la estructura de `modulos/series-uniformes/`, reutilicen `compartido/` y agreguen su tarjeta al menú.
