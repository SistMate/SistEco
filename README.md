# Calculadora Web de Interés Simple (UMSS - Sistemas Económicos)

Proyecto web full-stack (**Backend Express + Frontend React/Vite**) enfocado exclusivamente en **Interés Simple**, basado en el documento *«Interés simple: teoría y ejercicios»* (Unidad 2: *Valor del dinero en el tiempo*, **M. Sc. Emir Vargas**).

## Estructura del proyecto

```text
PROYECTO-INTERES-SIMPLE/
├── package.json              # Scripts raíz del monorepo
├── backend/
│   ├── package.json
│   ├── src/
│   │   ├── app.js            # Express app (API + archivos estáticos en producción)
│   │   ├── server.js         # Servidor HTTP (usa process.env.PORT)
│   │   ├── routes/interestRoutes.js
│   │   ├── services/simpleInterest.js
│   │   └── data/bookExercises.js
│   └── tests/simpleInterest.test.js
└── frontend/
    ├── package.json
    ├── vite.config.js        # Proxy /api -> http://localhost:3001
    ├── index.html
    └── src/
        ├── App.jsx
        ├── services/api.js
        └── components/
            ├── BasicCalculator.jsx
            ├── DateInterestCalc.jsx
            ├── FocalEquivalence.jsx
            └── PropositionChecker.jsx
```

## Funcionalidades implementadas

- **Calculadora básica (`I`, `F`, `P`, `i`, `n`)**:
  - `I = P · i · n`, `F = P(1 + i·n)`, `P = F / (1 + i·n)` o `P = I / (i·n)`, `i = I / (P·n)`, `n = I / (P·i)`.
  - Conversión automática de unidades de tasa y tiempo (anual, semestral, cuatrimestral, trimestral, bimestral, mensual, quincenal, semanal, diario 360/365).
  - Cálculo por múltiplo del capital (duplicar, triplicar).
  - Diagrama de flujo de caja SVG, desarrollo paso a paso y tabla de crecimiento lineal período a período.
- **Cálculo por fechas reales**: días exactos entre fecha de apertura y cancelación (base 360 comercial o 365 exacto).
- **Equivalencia con fecha focal**: resolución de pago único equivalente (`X`) o tasa simple equivalente (`i`).
- **Verificador Verdadero / Falso**: evaluación de proposiciones de equivalencia e interés.
- **Ejercicios del libro precargados** para validar resultados impresos (`$1 760`, `66,67 meses`, `2,25 años`, `$7 740`, `8,33 años`, etc.).

## Ejecución en desarrollo

1. Instalar dependencias:
   ```bash
   npm run install:all
   ```
2. Ejecutar pruebas unitarias del backend:
   ```bash
   npm test
   ```
3. Levantar backend y frontend en dos terminales:
   ```bash
   npm run dev:backend
   npm run dev:frontend
   ```
   - Backend: `http://localhost:3001`
   - Frontend: `http://localhost:5173`

## Deploy en producción (un solo servicio: Render / Railway / Fly.io)

El servidor Express sirve automáticamente `frontend/dist` cuando existe el build:

- **Build command:** `npm run install:all && npm run build`
- **Start command:** `npm start`

Si prefieres desplegar el **frontend aparte** (ej. Vercel/Netlify), configura la variable de entorno `VITE_API_URL` apuntando a la URL pública de tu backend.
