# AmortizaciondeDeudas
Proyecto Sistemas economicos 

1. Qué es

Calculadora de amortización de deudas para la exposición. La persona elige un ejercicio (foto, texto o formulario), la app muestra "esto entendí" con los datos editables y entrega la solución paso a paso con su tabla de amortización.

Sistemas a cubrir: PRICE (francés), SAC, americano, tasas, periodos de gracia, gradientes, saldo insoluto y búsqueda de incógnitas (cuota, n, tasa o monto).

2. Stack
Parte	                    Tecnología
Lenguaje	                TypeScript en todo el proyecto
Frontend	                Next.js, React, Tailwind CSS, shadcn/ui
Formularios y datos	        react-hook-form, zod, @tanstack/react-query
Fórmulas y gráficos	        KaTeX, Recharts
Backend (API)	            Hono
Inteligencia artificial	    Asistente virtual AmortiCore para interpretar y generar ejercicios
Cálculo	                    decimal.js (precisión decimal, sin errores de coma flotante)
Pruebas	                    vitest
Monorepo	                pnpm + Turborepo
Deploy	                    Vercel
3. Cómo fluyen los datos
La persona sube una foto, escribe el enunciado o llena el formulario.
La web llama a la API (interpretar): AmortiCore lee el enunciado y devuelve un Ejercicio validado con zod, o pregunta por un dato ambiguo o faltante.
La pantalla /resolver muestra los datos interpretados en campos editables para que la persona los corrija.
La web llama a la API (resolver): el motor calcula y devuelve un Resultado con la tabla y los pasos.
La pantalla /resultado lo muestra y permite exportarlo.

AmortiCore también puede generar tres ejercicios de práctica en /ejemplos. Sus datos se validan y el motor comprueba que se puedan resolver. Los cálculos y las soluciones siempre los produce el motor, no la IA.

Para usar la interpretación local, copia `apps/web/.env.example` como
`apps/web/.env.local` y configura `GEMINI_API_KEY`. La clave se usa únicamente
en el servidor; no uses el prefijo `NEXT_PUBLIC_` ni la subas al repositorio.
En Vercel, configura `GEMINI_API_KEY` como variable de entorno. `GEMINI_MODEL`
es opcional y por defecto usa `gemini-2.5-flash`.

La interpretación acepta texto e imágenes JPEG, PNG o WebP. La aplicación valida
la respuesta con Zod y deja los campos editables para que la persona los revise
antes de enviarlos al motor de amortización. Si hacen falta datos o hay una
ambigüedad, AmortiCore puede solicitar una aclaración; la respuesta se incorpora al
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

5. Contratos compartidos

El paquete packages/contratos es la fuente única de validación y tipos para el
ejercicio, los errores y los resultados. Sus esquemas Zod se importan desde
@amortizacion/contratos en la API, el motor y la web.

EjercicioSchema valida préstamo, tasa, frecuencia de pagos, sistema y gracia;
también acepta precio, cuota inicial y bono como datos opcionales, y conserva
los supuestos de la interpretación. ResultadoSchema valida métricas, pasos,
filas de amortización y puntos del gráfico. Para el sistema Ambos, la respuesta
incluye resultados separados y explícitos para PRICE y SAC.

Las respuestas de error usan ErrorResponseSchema, con código, mensaje y detalles
por campo cuando corresponde. La web vuelve a validar tanto las solicitudes como
las respuestas de la API antes de utilizarlas.

El motor calcula PRICE, SAC y Ambos con decimal.js. La gracia paga intereses sin
amortizar capital. El ejercicio puede incluir precio, cuota inicial y bono para
calcular el monto efectivo financiado. También puede solicitar una incógnita
distinta de la cuota regular: interés total, composición de la primera cuota,
total pagado, número de cuotas, tasa o monto.

La página /teoria presenta las fórmulas de PRICE, SAC y gracia. El resultado
incluye los pasos numéricos, la tabla completa y un gráfico de interés/capital.
La tabla puede exportarse como archivo CSV compatible con Excel.

La pantalla principal permite acceder al escaneo de una foto, escribir texto,
abrir el formulario o cargar casos precargados. /ejemplos reúne ejercicios de
PRICE, SAC, gracia y comparación Ambos, y permite generar tres casos nuevos con
AmortiCore. Los ejemplos escriben el ejercicio inicial
en sessionStorage y el formulario mantiene los datos entre pantallas. Volver al
inicio o cambiar de sección limpia la navegación sin recargar datos obsoletos.

6. Deploy: un solo proyecto en Vercel

Se despliega un solo proyecto de Vercel, con Root Directory apps/web.

La API de Hono se monta dentro de Next.js (ruta app/api/...), así que web y API comparten dominio. 
Las rutas de la API quedan bajo /api (por ejemplo GET /api/v1/salud).
Las claves van como variables de entorno en Vercel (GEMINI_API_KEY y, cuando se integre Groq, GROQ_API_KEY). Nunca se suben al repo; solo se versionan archivos `.env.example` sin claves.
Revisar en la configuración del proyecto que esté activada la opción de incluir archivos fuera del Root Directory, porque la web usa packages/.
Si configuras manualmente el Build Command, usa `cd ../.. && pnpm exec turbo build --filter=web`. Turbo construye los paquetes workspace requeridos y cachea `dist/` y `.next/` para restaurarlos en builds posteriores.
7. Diseño visual

Colores

Rol	                 Hex	                        Dónde se usa
Fondo	             #F6F0EA	                   Fondo de todas las pantallas
Tarjetas	         #FFFFFF	                   Tarjetas y paneles
Texto principal	     #541C25	                   Títulos y texto general
Texto secundario	 #7A4B45	                   Etiquetas y texto de apoyo
Primario	         #FDAC97	                   Botones y la cuota
Crema	             #FEE2CC	                   Accesos, pestañas y tabla
Rosa claro	         #FFF2F3	                   Recuadros de resultado
Salmón	             #F5BCA9	                   Avisos
Arena	             #F6E9D9	                   Separadores

Además hay colores de apoyo (bordes, interés, error y visor de cámara) 

Variables CSS para globals.css (con los colores de la tabla de arriba):

css
:root {
  --fondo: #F6F0EA;
  --tarjeta: #FFFFFF;
  --texto: #541C25;
  --texto-secundario: #7A4B45;
  --primario: #FDAC97;
  --crema: #FEE2CC;
  --rosa-claro: #FFF2F3;
  --salmon: #F5BCA9;
  --arena: #F6E9D9;
}

Tipografía

Fuente: Plus Jakarta Sans 
Los números van alineados en columnas (font-variant-numeric: tabular-nums), sobre todo en la tabla de amortización.
Tamaños: título de 29 px, cifra destacada de 34 px, botones de 16 px y etiquetas de 11 px. La tabla completa de tamaños por uso está en el documento de diseño.
Las fórmulas se dibujan con KaTeX (componentes/comunes/Formula.tsx).

