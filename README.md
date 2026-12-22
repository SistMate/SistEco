# TIR+ — Calculadora de VAN y TIR

Aplicación web para resolver ejercicios de ingeniería económica. Permite
ingresar flujos de caja manualmente o extraerlos de un enunciado con ayuda de
Groq. Groq organiza los datos; los cálculos de VAN y TIR se realizan en Python.

## Enlace del deployado

<https://sistemas-economicos-tir-tmar.vercel.app/>

## Estructura del proyecto

```text
tir_calculator/
├── .vscode/
│   └── settings.json
├── api/
│   └── index.py
├── static/
│   ├── css/
│   │   └── style.css
│   ├── img/
│   │   ├── favicon.svg
│   │   ├── hero-cashflows.webp
│   │   ├── icons.svg
│   │   └── tir-logo.svg
│   └── js/
│       └── app.js
├── templates/
│   └── index.html
├── tests/
│   ├── test_app.py
│   └── test_groq_service.py
├── .env.example
├── .gitignore
├── .python-version
├── app.py
├── groq_service.py
├── Procfile
├── README.md
├── render.yaml
├── requirements.txt
├── solver.py
└── vercel.json
```

## Funcionalidades

- Cálculo de la TIR de un proyecto, incluidas las raíces reales múltiples.
- Cálculo del VAN a una TMAR y explicación de los pasos.
- Análisis incremental para comparar alternativas con una TMAR.
- Gráficos de flujos de caja y de la curva VAN/tasa.
- Asistentes para registrar inversiones, flujos repetidos, gradientes
  aritméticos y valores de salvamento.
- Análisis opcional de texto e imágenes con Groq. Los flujos extraídos se
  pueden revisar y editar antes de resolver el ejercicio.
- Periodos en años o meses, interfaz con temas claro, oscuro y del sistema.

## Cómo se representan los flujos

Cada periodo contiene el flujo neto de ese periodo. La inversión inicial suele
ser negativa y se registra en el periodo 0; los ingresos son positivos y los
costos, negativos. Si hay un salvamento o valor de venta, se suma al flujo del
último periodo, sin añadir un periodo extra.

La tabla muestra los flujos que usará el cálculo y permite editar cualquier
celda. Los asistentes pueden reemplazar o sumar flujos repetidos. El gradiente
aritmético genera los flujos desde el periodo 1 con `A + (t - 1) × G`, donde `A`
es el flujo inicial y `G` el cambio fijo por periodo.

Las tasas se interpretan según la unidad de los periodos. Si se seleccionan
meses, la aplicación muestra la TIR mensual y su equivalente anual; la TMAR
ingresada como anual se convierte a su equivalente mensual. Para ingresar una
tasa directamente por periodo, selecciona «Otra / no especificada». La TMAR es
obligatoria para el análisis incremental.

## Requisitos

- Python 3.11, 3.12 o 3.13 para ejecutar localmente.
- Una clave de Groq y conexión a internet únicamente para el análisis avanzado.

La entrada manual y los gráficos funcionan sin configurar Groq. La clave se
guarda en `GROQ_API_KEY`; `GROQ_MODEL` permite cambiar el modelo y, si se omite,
se usa `qwen/qwen3.8-27b`.

## Instalación y ejecución local

Clona el repositorio y entra en su directorio:

```powershell
git clone https://github.com/ChecoAgudo/tir_calculator.git
cd tir_calculator
```

### Windows (PowerShell)

Instala Python 3.11, 3.12 o 3.13. En los comandos siguientes se usa Python
3.13; si tienes otra versión, cambia `py -3.13` por `py -3.11` o `py -3.12`.

```powershell
py -3.13 -m venv .venv
.\.venv\Scripts\python.exe -m pip install --upgrade pip
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
.\.venv\Scripts\python.exe app.py
```

No es necesario activar el entorno virtual. Deja abierta la terminal mientras
uses la aplicación y pulsa `Ctrl+C` para detenerla.

### macOS y Linux

```bash
python3 -m venv .venv
source .venv/bin/activate
python -m pip install --upgrade pip
python -m pip install -r requirements.txt
test -f .env || cp .env.example .env
python app.py
```

Abre <http://localhost:5000>. La ruta <http://localhost:5000/api/salud> debe
responder `{"estado":"ok"}`. Si el puerto 5000 está ocupado, detén el proceso
que lo utiliza antes de iniciar la aplicación.

Para habilitar el análisis avanzado, edita `.env` y añade tu clave:

```text
GROQ_API_KEY=tu_clave_de_groq
GROQ_MODEL=qwen/qwen3.8-27b
```

No subas `.env` ni la clave a GitHub. Si la clave no está configurada, las
funciones manuales siguen disponibles y el análisis avanzado informa que falta
la configuración.

## Uso

1. Selecciona TIR individual o comparación incremental. Para comparar, agrega
   al menos dos alternativas y una TMAR.
2. Ingresa la inversión inicial con el asistente de inversión o directamente en
   el periodo 0. El asistente recibe el monto positivo y lo registra como
   egreso.
3. Registra ingresos y costos en la tabla. Para un monto repetido, indica los
   periodos inicial y final y elige si deseas reemplazar o sumar los valores.
4. Si el flujo cambia en una cantidad fija por periodo, usa el asistente de
   gradiente aritmético. Ingresa el flujo del periodo 1 (`A`), el cambio (`G`)
   y el último periodo (`N`).
5. Si existe un valor de salvamento o venta, ingresa su monto o el porcentaje
   de la inversión inicial en el asistente correspondiente. Se suma al flujo
   del último periodo; no lo vuelvas a ingresar en la tabla.
6. Ajusta la duración con «Agregar periodo» o «Quitar último periodo». Las
   alternativas del análisis incremental deben tener la misma cantidad de
   periodos.
7. Ingresa la TMAR como porcentaje (por ejemplo, `13` para 13 %) y selecciona
   la unidad de los periodos.
8. Pulsa «Resolver ejercicio» para ver los resultados, los pasos y los
   gráficos.

Para usar «Funciones avanzadas», escribe el enunciado, adjunta una imagen
legible o proporciona ambos y pulsa «Analizar con Groq». Revisa y corrige los
flujos propuestos antes de resolver. Groq no calcula la TIR ni el VAN. Si el
ejercicio requiere obtener primero un importe (por ejemplo, una cuota o un
impuesto), calcula ese valor e ingrésalo como parte del flujo correspondiente.

## Ejemplos

Con los flujos `-1000, 1000, 250`, la TIR es aproximadamente `20.71 %` por
periodo.

Para una inversión de 35 000, un ingreso inicial de 7 800 que aumenta 600 por
año durante cinco años y un salvamento de 6 000, los flujos son
`-35000, 7800, 8400, 9000, 9600, 16200`. A una TMAR de 8 %, la TIR es
aproximadamente `12.37 %` y el VAN es `$4,650.09`.

## Estructura del proyecto

- `app.py`: aplicación Flask y rutas para la página, la resolución y el estado
  del servicio.
- `solver.py`: cálculos de VAN, TIR, análisis incremental y datos para los
  gráficos.
- `groq_service.py`: extracción de datos de texto o imágenes mediante Groq.
- `templates/` y `static/`: interfaz, estilos, JavaScript e imágenes.
- `api/index.py`: adaptador WSGI que utiliza el despliegue de Vercel.
- `tests/`: pruebas automatizadas.
- `requirements.txt`: dependencias de Python.

Los recursos visuales están en `static/img/`: `favicon.svg`, `tir-logo.svg`,
`icons.svg` y `hero-cashflows.webp`. Para añadir un icono, agrega un `<symbol>`
con su identificador a `icons.svg` y referencia ese identificador en la
interfaz. Si cambias los identificadores del tema, actualiza también el mapeo
correspondiente en `static/js/app.js`.

## Pruebas

En Windows (PowerShell):

```powershell
.\.venv\Scripts\python.exe -m unittest discover -s tests
```

En macOS o Linux, con el entorno virtual activado:

```bash
python -m unittest discover -s tests
```

## Despliegue

El repositorio incluye configuración para desplegar en **Render** y **Vercel**.
Esto documenta las plataformas compatibles, pero no confirma por sí solo que
haya un despliegue activo ni indica su URL pública. Consulta el panel de la
plataforma para identificar el servicio y el dominio actualmente publicados.

La configuración del proyecto fija Python 3.12 mediante `.python-version`.
Configura `GROQ_API_KEY` como variable de entorno en la plataforma si necesitas
las funciones avanzadas; `GROQ_MODEL` es opcional. No guardes estas claves en
los archivos del repositorio.

### Render

`render.yaml` define un servicio web llamado `tir-calculadora`, con el comando
de instalación `pip install -r requirements.txt` y el inicio
`gunicorn app:app`.

1. Sube el repositorio a GitHub.
2. En Render, crea un **Blueprint** y conecta el repositorio.
3. Revisa la configuración detectada desde `render.yaml` y aplica el Blueprint.
4. Al finalizar el despliegue, abre la URL `.onrender.com` que muestra Render.
5. Comprueba la página principal y `/api/salud`; esta última debe responder
   `{"estado":"ok"}`.

También se puede crear un Web Service manualmente con el directorio raíz del
repositorio, el comando de compilación `pip install -r requirements.txt` y el
comando de inicio `gunicorn app:app`. Los servicios gratuitos de Render pueden
suspenderse cuando están inactivos y tardar en responder al siguiente acceso.

### Vercel

`vercel.json` enruta la aplicación Flask a `api/index.py` y configura los
archivos de `static/`. El adaptador importa la aplicación Flask definida en
`app.py`.

1. Importa el repositorio en Vercel y mantén la raíz del proyecto como
   **Root Directory**.
2. Conserva la configuración de builds y rutas de `vercel.json`; no establezcas
   un directorio de salida personalizado.
3. Si Vercel solicita un framework, selecciona **Other**.
4. Configura las variables de entorno necesarias, incluida `GROQ_API_KEY` si
   usarás las funciones avanzadas.
5. Despliega y comprueba la página principal y `/api/salud`.

Los nuevos cambios de la rama conectada se despliegan mediante la integración
de Vercel con GitHub. Si la página no carga sus estilos, revisa los registros
del despliegue y confirma que se estén usando `vercel.json` y la raíz correcta
del repositorio.
