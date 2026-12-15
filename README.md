# CapiCrece · Calculadora de interés compuesto

Proyecto de **Sistemas Económicos · Grupo 2** (UMSS).
Aplicación web interactiva para aprender y calcular interés simple y compuesto, basada en la unidad *Valor del dinero en el tiempo*.

🔗 **Demo en línea:** [https://sistmate.github.io/SistEco/](https://tempra123.github.io/Calculadora-de-interes-compuesto/)

## ¿Qué hace?

No es una página para deslizar: es una experiencia de **pantalla única por escenas**. Se avanza con botones y el contenido cambia con animación, sin scroll.

- Introducción animada y portada con el logo.
- Explicación de qué es el interés compuesto y comparación con el simple.
- Beneficios y riesgos, y la fórmula explicada.
- Calculadora paso a paso, con resultado animado y gráfico de trayectoria.
- Menú superior para saltar a cualquier sección.

## Tecnologías

Angular 22 · TypeScript · SCSS · Signals · Vitest

## Cómo ejecutarlo en tu computador

Necesitas **Node.js 22.22.3 o superior** (o 24.15+) y npm. Con versiones anteriores, Angular no instala.

```bash
git clone -b G2-INTERES-COMPUESTO git@github.com:SistMate/SistEco.git
cd SistEco
npm install
npm start
```

Abre http://localhost:4200. La página se actualiza sola al guardar cambios.

| Comando | Para qué sirve |
|---|---|
| `npm start` | Servidor de desarrollo |
| `npm run build` | Compila la versión final en `dist/` |
| `npm test` | Ejecuta las pruebas |

## Estructura

```
src/app/
├── services/     # Lógica: fórmulas, simulación, navegación entre escenas
├── components/   # Escenas de la página (intro, hero, calculadora, resultado…)
├── shared/       # Piezas reutilizables (modal, tarjeta, campos, logo…)
└── marca.ts      # Nombre, logo y créditos, en un solo lugar
```

Regla del proyecto: **los componentes no llevan fórmulas**. Todo el cálculo vive en `services/formulas.ts` y los componentes solo lo llaman.

## Despliegue

Se publica con GitHub Pages mediante GitHub Actions (`.github/workflows/deploy.yml`). Cada `push` a la rama `G2-INTERES-COMPUESTO` compila y publica la página.
También puede ejecutarse a mano desde la pestaña **Actions → Deploy a GitHub Pages → Run workflow**.

## Integrantes

- Dylan Alex Temprano Villarpando 
- Madeline Melina Colque
- Ian Hans Escobar Urey
- Britany Ariel Blanco Quispe 
- Jazmin Cuizara Segarra 
