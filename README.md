# AmortiCalc — Calculadora de amortización de deudas

Aplicación web para resolver ejercicios de **amortización de deudas** de Sistemas Económicos. La persona ingresa el ejercicio con una **foto**, un **texto** o en la **calculadora**; la app muestra «Esto entendí» con los datos editables y entrega la **solución paso a paso**, con su tabla de amortización y su gráfico.

> **La IA solo lee; el motor calcula.** El agente A.D.D. convierte el enunciado en datos, pero todas las cuentas las hace el motor con `decimal.js`, sin errores de coma flotante.

## Enlace del deploy

**https://amortizacionde-deudas.vercel.app/**

## Contenido

1. [Funcionalidades](#funcionalidades)
2. [Cómo fluyen los datos](#cómo-fluyen-los-datos)
3. [Pantallas](#pantallas)
4. [Tecnologías](#tecnologías)
5. [Estructura del repositorio](#estructura-del-repositorio)
6. [Reglas de la arquitectura](#reglas-de-la-arquitectura)
7. [Contratos compartidos](#contratos-compartidos)
8. [API](#api)
9. [Requisitos](#requisitos)
10. [Instalación y ejecución local](#instalación-y-ejecución-local)
11. [Variables de entorno](#variables-de-entorno)
12. [Uso](#uso)
13. [Ejemplos del libro](#ejemplos-del-libro)
14. [Pruebas](#pruebas)
15. [Despliegue en Vercel](#despliegue-en-vercel)
16. [Diseño visual](#diseño-visual)
17. [Seguridad y privacidad](#seguridad-y-privacidad)
18. [Solución de problemas](#solución-de-problemas)
19. [Equipo y forma de trabajo](#equipo-y-forma-de-trabajo)
20. [Limitaciones conocidas y próximos pasos](#limitaciones-conocidas-y-próximos-pasos)

## Funcionalidades

**Cálculo**
- Sistema **PRICE** (cuota fija), **SAC** (amortización constante) y **Ambos**, para comparar los dos con el mismo escenario.
- **Períodos de gracia** en los que solo se pagan intereses y el saldo no cambia.
- **Conversión de tasas**: efectiva o nominal, con períodos mensual, bimensual, trimestral, cuatrimestral, semestral o anual, alineadas con la frecuencia de pago.
- **Monto a financiar** a partir de precio, cuota inicial y bono.
- Dato pedido por el ejercicio: cuota, interés total, composición de la primera cuota o total pagado.

**Resultado**
- Pasos con fórmula, datos, reemplazo numérico y resultado.
- Tabla de amortización con período, saldo, interés, amortización y cuota, y verificación de que el saldo final cierra en 0,00.
- Gráfico de interés y capital por período.
- Exportación de la tabla como **CSV compatible con Excel** e impresión de la solución.

**Entrada y aprendizaje**
- **Interpretación con A.D.D.** de texto o de imágenes JPEG, PNG y WebP. Si falta un dato o hay una ambigüedad, A.D.D. hace una pregunta de aclaración (hasta **tres rondas**).
- Todo lo que interpreta A.D.D. pasa primero por la pantalla de revisión, donde la persona lo corrige antes de calcular.
- **Ejemplos del libro** precargados y **tres ejercicios de práctica** nuevos generados por A.D.D., sin mostrar la solución. Los datos se validan y el motor comprueba que se puedan resolver.
- Página de **teoría** con las fórmulas de PRICE, SAC y gracia.
- Diseño adaptable a celular, tablet y laptop.

## Cómo fluyen los datos

```mermaid
flowchart LR
    A["Foto o texto<br/>/nuevo"] -->|"POST /api/v1/interpretar"| B{"A.D.D. lee<br/>el enunciado"}
    B -->|"falta o es ambiguo un dato"| C["Pregunta de aclaración<br/>(hasta 3 rondas)"]
    C --> A
    B -->|"ejercicio completo"| D["Esto entendí<br/>/revisar"]
    F["Formulario<br/>/resolver"] --> E
    D -->|"la persona confirma"| E["POST /api/v1/resolver<br/>motor de amortización"]
    E --> G["Solución paso a paso<br/>tabla · gráfico · exportar"]
```

1. La persona sube una foto, escribe el enunciado o llena el formulario.
2. Con foto o texto, la web llama a la API (**interpretar**). A.D.D. lee el enunciado y devuelve un `Ejercicio` validado con Zod, o una pregunta si hace falta aclarar algo.
3. Los datos interpretados se muestran en campos editables, con los supuestos de A.D.D.: en la pantalla **Esto entendí** (`/revisar`) o en el propio formulario (`/resolver`). Nada se calcula hasta que la persona confirma.
4. La web llama a la API (**resolver**). El motor calcula y devuelve un `Resultado` con la tabla, los pasos y los datos del gráfico.
5. La pantalla de solución lo muestra y permite exportarlo.

> Hoy hay dos recorridos para foto y texto: el de `/nuevo` → `/revisar` → `/solucion` y el de `/resolver` → `/resultado`. Hacen lo mismo y comparten la API, el motor y los contratos (ver [Limitaciones](#limitaciones-conocidas-y-próximos-pasos)).

Los cálculos y las soluciones siempre los produce el motor, nunca la IA.

## Pantallas

| Ruta | Para qué sirve |
|---|---|
| `/` | Portada e inicio: acceso a foto, texto, formulario y ejemplos |
| `/nuevo` | Nuevo ejercicio: pestañas Foto y Texto, y preguntas de aclaración |
| `/nuevo/no-se-lee-bien` | Aviso cuando la foto no se pudo leer, con las alternativas |
| `/revisar` | «Esto entendí»: datos interpretados, supuestos y confianza, editables |
| `/resolver` | Formulario con préstamo, tasa, pagos, sistema y gracia. También interpreta una foto o un texto con A.D.D. y rellena los campos para revisarlos |
| `/solucion` | Solución del ejercicio que pasó por la revisión |
| `/resultado` | Solución del ejercicio resuelto desde el formulario |
| `/ejemplos` | Ejercicios del libro y generador de práctica con A.D.D. |
| `/teoria` | Fórmulas de PRICE, SAC y gracia |

## Tecnologías

| Parte | Tecnología |
|---|---|
| Lenguaje | TypeScript en todo el proyecto |
| Frontend | Next.js 15 (App Router), React 19 y CSS Modules |
| Backend (API) | Hono, montado dentro de Next.js |
| Validación de datos | Zod, en el paquete `contratos` |
| Inteligencia artificial | Agente A.D.D. sobre la API de Gemini (texto e imágenes) |
| Cálculo | decimal.js (precisión decimal) |
| Pruebas | Vitest |
| Monorepo | pnpm workspaces + Turborepo |
| Deploy | Vercel |

## Estructura del repositorio

```
AmortizaciondeDeudas/
├── apps/
│   ├── web/                      Frontend Next.js
│   │   └── src/
│   │       ├── app/              Páginas y rutas /api/v1/...
│   │       ├── modulos/          captura · revision · resultado
│   │       ├── componentes/      Piezas compartidas de la interfaz
│   │       ├── servicios/        clienteApi.ts (única puerta hacia la API)
│   │       ├── estado/           Ejercicio actual entre pantallas
│   │       └── utilidades/       Formato de números
│   └── api/                      Backend Hono
│       └── src/
│           ├── rutas/            interpretar · practica · resolver
│           ├── servicios/        Casos de uso
│           ├── ia/               Conexión con Gemini e instrucciones de A.D.D.
│           └── intermedios/      Validación y manejo de errores
├── packages/
│   ├── motor-amortizacion/       Matemática pura: tasas, sistemas, gracia, tabla y pasos
│   ├── contratos/                Esquemas Zod: ejercicio, resultado, errores, interpretación
│   └── configuracion/            Reservado para tsconfig, eslint y prettier compartidos
├── docs/
├── turbo.json
├── pnpm-workspace.yaml
└── README.md
```

## Reglas de la arquitectura

- **La web nunca calcula:** solo muestra lo que devuelve el motor. Dar formato a un número (por ejemplo, `2159.22` → `$ 2 159,22`) sí es trabajo de la web.
- El **único lugar de la web que llama a la API** es `servicios/clienteApi.ts`.
- `motor-amortizacion` **no depende** de la web, de la API ni de la IA, y se prueba solo con Vitest.
- **Todo cambio en el formato de los datos empieza en `packages/contratos`.**
- La IA **solo interpreta** enunciados o genera ejercicios; sus respuestas siempre pasan por Zod.

## Contratos compartidos

El paquete `packages/contratos` es la fuente única de validación y tipos. Sus esquemas se importan desde `@amortizacion/contratos` en la API, el motor y la web.

- `EjercicioSchema`: préstamo, tasa (valor, tipo y período), pagos (cuotas y frecuencia), sistema, gracia y supuestos de la interpretación. Acepta además precio, cuota inicial y bono, y la incógnita que pide el ejercicio.
- `ResultadoSchema`: métricas, pasos, filas de la tabla y puntos del gráfico. Con el sistema **Ambos** incluye resultados separados y explícitos para PRICE y SAC.
- `EntradaInterpretacionSchema` y `RespuestaInterpretacionSchema`: texto o imagen (más la respuesta de aclaración) y su respuesta, que es `completa` (con el ejercicio) o `aclaracion` (con la pregunta).
- `RespuestaPracticaSchema`: exactamente tres ejercicios de práctica con su enunciado.
- `ErrorResponseSchema`: código, mensaje y, cuando corresponde, detalles por campo.

La web vuelve a validar con estos esquemas tanto lo que envía como lo que recibe.

## API

Todas las rutas viven bajo `/api/v1`, reciben y devuelven JSON, y comparten dominio con la web.

| Método | Ruta | Qué hace | Usa IA |
|---|---|---|---|
| `POST` | `/api/v1/interpretar` | Convierte un texto (hasta 12 000 caracteres) o una imagen en un `Ejercicio`, o devuelve una pregunta de aclaración | Sí |
| `POST` | `/api/v1/practica` | Genera tres ejercicios de práctica | Sí |
| `POST` | `/api/v1/resolver` | Resuelve un `Ejercicio` ya confirmado y devuelve el `Resultado` | No |

Los errores siempre tienen esta forma:

```json
{ "error": { "codigo": "EJERCICIO_INVALIDO", "mensaje": "Revisa los datos del ejercicio.", "detalles": [{ "campo": "pagos.cuotas", "mensaje": "..." }] } }
```

| Código | Cuándo ocurre |
|---|---|
| `ENTRADA_INVALIDA` | La solicitud no es JSON válido o supera el tamaño permitido |
| `EJERCICIO_INVALIDO` | Falta un dato o está fuera de rango (por ejemplo, gracia mayor o igual que las cuotas) |
| `CALCULO_FALLIDO` | El motor no pudo resolver el ejercicio |
| `FOTO_ILEGIBLE` | No se pudo leer la imagen |
| `NO_ES_AMORTIZACION` | El enunciado no es de amortización de deudas |
| `IA_NO_DISPONIBLE` | Falta la clave de Gemini o se agotó su cuota |
| `INTERPRETACION_FALLIDA`, `PRACTICA_FALLIDA` | A.D.D. no devolvió un resultado válido |
| `ERROR_INTERNO` | Cualquier otro fallo del servidor |

## Requisitos

- **Node.js 20 o superior** (probado con la versión 22).
- **pnpm 10** (el repositorio fija `pnpm@10.15.1`). Si no lo tienes: `npm install -g pnpm@10.15.1`.
- **Git**.
- Una **clave de Gemini** y conexión a internet, únicamente para la interpretación de enunciados y los ejercicios de práctica.

El formulario, los ejemplos, el motor, la tabla y el gráfico funcionan sin configurar Gemini.

## Instalación y ejecución local

Clona el repositorio y entra en su carpeta:

```bash
git clone https://github.com/AneRod/AmortizaciondeDeudas.git
cd AmortizaciondeDeudas
```

El repositorio es privado: necesitas haber aceptado la invitación como colaborador.

### Windows (PowerShell)

```powershell
pnpm install
pnpm build
if (-not (Test-Path apps\web\.env.local)) { Copy-Item apps\web\.env.example apps\web\.env.local }
pnpm dev
```

Abre **http://localhost:3000**. Para detener la aplicación, pulsa `Ctrl + C` en la terminal.

> `pnpm build` es necesario la primera vez y después de cada `git pull` que cambie `contratos` o `motor-amortizacion`: esos paquetes se consumen desde su carpeta `dist/`.

Para habilitar A.D.D., abre `apps/web/.env.local` y escribe tu clave (ver la tabla siguiente). Después de cambiar ese archivo, reinicia `pnpm dev`.

## Variables de entorno

| Variable | Obligatoria | Descripción |
|---|---|---|
| `GEMINI_API_KEY` | Solo para A.D.D. | Clave de [Google AI Studio](https://aistudio.google.com/apikey). Sin ella, interpretar y practicar responden «IA no disponible» y el resto funciona. |
| `GEMINI_MODEL` | No | Modelo de Gemini. Por defecto, `gemini-2.5-flash`. |

La clave se usa **únicamente en el servidor**. No uses el prefijo `NEXT_PUBLIC_`, no la pegues en el código ni en el chat y no subas `.env.local` a GitHub (ya está en `.gitignore`). Solo se versiona `apps/web/.env.example`, sin claves.

## Uso

1. Desde Inicio elige **Escanear foto**, **Escribir texto**, **Formulario** o un ejemplo.
2. Con foto o texto, pulsa **Resuelve con el agente A.D.D**. Si A.D.D. pregunta algo, respóndelo (hasta tres veces). Si la foto no se lee, la app propone sacar otra, escribir el ejercicio o usar el formulario.
3. En **Esto entendí**, revisa el supuesto de A.D.D. y corrige monto, tasa, tipo y período de la tasa, número de cuotas, frecuencia, sistema o gracia.
4. Pulsa **Resolver paso a paso**.
5. En la solución, alterna entre **Pasos**, **Tabla** y **Gráfico**. Usa **Excel** para descargar la tabla, **Imprimir** para sacar una copia, **Editar datos** para ajustar el ejercicio o **Nuevo** para empezar otro.
6. En **Ejemplos**, pulsa **Generar ejercicios** para practicar con tres casos nuevos.

## Ejemplos del libro

Estos casos están cargados en `/ejemplos` y se comprueban automáticamente con el motor:

| Ejemplo | Datos | Resultado esperado |
|---|---|---|
| Ej. 1 · PRICE | P = 15 000; 15 % efectiva anual; 10 cuotas semestrales | i = 7,2381 %; cuota = 2 159,22; 1.ª cuota: interés 1 085,71 y capital 1 073,52; interés total = 6 592,24 |
| Ej. 2 · PRICE | P = 100 000; 16 % anual capitalizable mensualmente; 6 meses | cuota = 17 453,03; interés total = 4 718,17 |
| Ej. 3 · SAC | P = 15 000; 19 % anual capitalizable mensualmente; 6 meses | amortización = 2 500; interés total = 831,25 |
| Ej. 6 · Gracia | P = 900; 1,5 % mensual; 7 meses con 1 de gracia | interés de gracia = 13,50; PRICE: cuota = 157,97; SAC: interés total = 60,75 |

## Pruebas

```bash
pnpm test
```

Turborepo compila los paquetes necesarios y ejecuta Vitest en cada uno:

| Paquete | Qué comprueba |
|---|---|
| `contratos` | Los esquemas Zod aceptan lo válido y rechazan lo incorrecto |
| `motor-amortizacion` | Cálculos de PRICE, SAC, tasas y gracia contra los ejercicios del libro, casos borde y entradas inválidas |
| `api` | Las rutas de interpretar, practicar y resolver, incluidos sus errores |

El comando termina con código `0` si todo pasa y distinto de `0` si algo falla. También están disponibles `pnpm build` y `pnpm typecheck`.

## Despliegue en Vercel

Se despliega **un solo proyecto**. Como la API de Hono se monta dentro de Next.js (`app/api/...`), la web y la API comparten dominio y no hace falta configurar CORS.

1. Importa el repositorio de GitHub en Vercel.
2. En **Root Directory** escribe `apps/web`.
3. Activa la opción **Include source files outside of the Root Directory**, porque la web usa `packages/`.
4. En **Environment Variables** agrega `GEMINI_API_KEY` y, si quieres cambiar el modelo, `GEMINI_MODEL`.
5. Si configuras el **Build Command** a mano, usa `cd ../.. && pnpm exec turbo build --filter=web`. Turbo construye los paquetes del workspace y cachea `dist/` y `.next/`.
6. Despliega y comprueba la página principal. Abre **Ejemplos**, carga el Ej. 1 y resuélvelo: la cuota debe dar 2 159,22.





