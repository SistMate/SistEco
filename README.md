# AmortizaciondeDeudas
Proyecto Sistemas economicos 

1. Qué es

Calculadora de amortización de deudas para la exposición. La persona elige un ejercicio (foto, texto o calculadora), la app muestra "esto entendí" con los datos editables y entrega la solución paso a paso con su tabla de amortización.

Sistemas a cubrir: PRICE (francés), SAC, americano, tasas, periodos de gracia, gradientes, saldo insoluto y búsqueda de incógnitas (cuota, n, tasa o monto).

2. Stack
Parte	                    Tecnología
Lenguaje	                TypeScript en todo el proyecto
Frontend	                Next.js, React, Tailwind CSS, shadcn/ui
Formularios y datos	        react-hook-form, zod, @tanstack/react-query
Fórmulas y gráficos	        KaTeX, Recharts
Backend (API)	            Hono
Inteligencia artificial	    Agente A.D.D. para interpretar y generar ejercicios
Cálculo	                    decimal.js (precisión decimal, sin errores de coma flotante)
Pruebas	                    vitest
Monorepo	                pnpm + Turborepo
Deploy	                    Vercel
3. Cómo fluyen los datos
La persona sube una foto, escribe el enunciado o llena la calculadora.
La web llama a la API (interpretar): A.D.D. lee el enunciado y devuelve un Ejercicio validado con zod, o pregunta por un dato ambiguo o faltante.
La pantalla /resolver muestra los datos interpretados en campos editables para que la persona los corrija.
La web llama a la API (resolver): el motor calcula y devuelve un Resultado con la tabla y los pasos.
La pantalla /resultado lo muestra y permite exportarlo.

A.D.D. también puede generar tres ejercicios de práctica en /ejemplos. Sus datos se validan y el motor comprueba que se puedan resolver. Los cálculos y las soluciones siempre los produce el motor, no la IA.

Para usar la interpretación local, copia `apps/web/.env.example` como
`apps/web/.env.local` y configura `GEMINI_API_KEY`. La clave se usa únicamente
en el servidor; no uses el prefijo `NEXT_PUBLIC_` ni la subas al repositorio.
En Vercel, configura `GEMINI_API_KEY` como variable de entorno. `GEMINI_MODEL`
es opcional y por defecto usa `gemini-2.5-flash`.

La interpretación acepta texto e imágenes JPEG, PNG o WebP. La aplicación valida
la respuesta con Zod y deja los campos editables para que la persona los revise
antes de enviarlos al motor de amortización. Si hacen falta datos o hay una
ambigüedad, A.D.D. puede solicitar una aclaración; la respuesta se incorpora al
enunciado para volver a interpretarlo (hasta tres rondas).

4. Estructura del repositorio
amorticalc/
├── apps/
│   ├── web/    Frontend Next.js: páginas, módulos (captura, revisión, resultado), componentes, servicios
│   └── api/    Backend Hono: rutas → controladores → servicios, conexión con la IA, intermedios
├── packages/
│   ├── motor-amortizacion/   Matemática pura (tasas, sistemas, gracia, incógnitas, saldos, tabla, pasos)
│   ├── contratos/            Formato de los datos (esquemas zod: ejercicio, resultado, errores)
│   └── configuracion/        tsconfig, eslint y prettier compartidos
├── docs/
├── turbo.json
├── pnpm-workspace.yaml
└── README.md

Reglas de la estructura:

La web nunca calcula: solo muestra lo que devuelve el motor.
El único lugar de la web que llama a la API es servicios/clienteApi.ts.
motor-amortizacion no depende de la web, de la API ni de la IA. Debe poder probarse solo con vitest.
Los componentes de componentes/ui los instala shadcn.

5. Deploy: un solo proyecto en Vercel

Se despliega un solo proyecto de Vercel, con Root Directory apps/web.

La API de Hono se monta dentro de Next.js (ruta app/api/...), así que web y API comparten dominio. 
Las rutas de la API quedan bajo /api (por ejemplo GET /api/v1/salud).
Las claves van como variables de entorno en Vercel (GEMINI_API_KEY y, cuando se integre Groq, GROQ_API_KEY). Nunca se suben al repo; solo se versionan archivos `.env.example` sin claves.
Revisar en la configuración del proyecto que esté activada la opción de incluir archivos fuera del Root Directory, porque la web usa packages/.
Si configuras manualmente el Build Command, usa `cd ../.. && pnpm exec turbo build --filter=web`. Turbo construye los paquetes workspace requeridos y cachea `dist/` y `.next/` para restaurarlos en builds posteriores.


