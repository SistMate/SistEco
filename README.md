# Analizador de Gradiente Geométrico

Aplicación web desarrollada para resolver ejercicios de Ingeniería Económica relacionados con el Valor del Dinero en el Tiempo, específicamente para series con Gradiente Geométrico (Creciente y Decreciente).

El sistema permite ingresar los datos del problema de forma manual o seleccionar un ejercicio precargado del libro. Proporciona resultados exactos, diagramas de flujo, tablas de amortización y el procedimiento matemático paso a paso.

## Enlace del Despliegue

[https://analizador-gradiente.vercel.app] 


## Contenido

1. Funcionalidades
2. Arquitectura y Flujo de Datos
3. Tecnologías Utilizadas
4. Estructura del Repositorio
5. Requisitos e Instalación Local
6. Uso de la Aplicación
7. Ejemplos Precargados
8. Despliegue

## Funcionalidades

**Cálculo**
- Resolución de series de gradiente geométrico (creciente y decreciente).
- Cálculo automático de Valor Presente (P), Valor Futuro (F) y Anualidades Equivalentes.
- Soporte para pagos iniciales, valores de salvamento y pagos iguales previos al gradiente.
- Conversión de tasas de interés (efectiva a nominal, y por períodos).

**Resultados**
- Diagrama de flujo (línea de tiempo) generado dinámicamente.
- Gráficas de barras comparativas de los pagos y del valor presente acumulado.
- Tabla detallada de flujos con factores de descuento.
- Procedimiento paso a paso con reemplazo de fórmulas matemáticas.
- Opción para imprimir el informe o descargarlo en formatos HTML y CSV.

**Entrada de Datos**
- **Ingreso Manual:** Formulario interactivo para digitar los parámetros del ejercicio.
- **Selección de Ejemplos:** Menú desplegable con los ejercicios del libro precargados.
- **Reconocimiento de Texto:** Procesamiento del enunciado escrito para extraer los datos automáticamente.

## Arquitectura y Flujo de Datos

El proyecto sigue una arquitectura de separación de responsabilidades para garantizar que el motor de cálculo no sea alterado por la interfaz de inicio.

1. **Capa de Inicio (`inicio.js`):** Gestiona la interfaz de selección de ejercicios. Si el usuario elige un ejemplo o escribe un texto, este script extrae los datos.
2. **Inyección de Datos:** Los datos identificados se inyectan en los campos del formulario principal y se envía la petición de cálculo de forma automática.
3. **Capa de Cálculo (`app.js`):** Recibe los datos, aplica las fórmulas de matemáticas financieras y genera los resultados, gráficos y tablas.
4. **Capa de Presentación (`index.html` y `estilos.css`):** Renderiza la información en pantalla con un diseño responsivo y corporativo.

## Tecnologías Utilizadas

| Componente | Tecnología |
| :--- | :--- |
| Frontend | HTML5 |
| Estilos | CSS3 (Diseño responsivo, variables nativas) |
| Lógica y Motor | JavaScript (Vanilla / Puro) |
| Despliegue | Vercel |

## Estructura del Repositorio

```text
analizador-gradiente/
├── index.html       # Estructura principal y maquetación del formulario
├── estilos.css      # Estilos visuales base y diseño de la interfaz
├── app.js           # Motor matemático y generador de gráficas SVG
├── inicio.css       # Estilos específicos para el módulo de inicio
└── inicio.js        # Controlador de la interfaz de selección de ejercicios