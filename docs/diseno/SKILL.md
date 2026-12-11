---
name: marbled-editorial-ui
description: Sistema de diseño editorial cálido (papel crema + tinta azul marino + acento terracota, titulares serif grandes, botones pill con anillo, motivo de anillos concéntricos). Úsalo cuando el usuario pida construir o rediseñar una interfaz web con esta estética o adaptar esta referencia a otro tema (finanzas, ciencia, educación, etc.).
---

# Marbled Editorial UI

Sistema de diseño extraído de una referencia visual (sitio de papel marmolado "Ripple Dragora"). Sirve como punto de partida para cualquier proyecto web: se conserva el **ADN estructural** y se adapta la **piel temática**.

## Archivos de este skill

- `tokens.css`: variables CSS (colores, tipografía, espaciado, radios). Importarlas siempre; nunca escribir colores sueltos en los componentes.
- `adaptation-guide.md`: cómo decidir qué se conserva y qué se cambia según el tema, y cómo leer cualquier referencia nueva.
- `example-calculator-uniform-series.md`: brief de ejemplo (calculadora de series uniformes) aplicando este sistema.

## Proceso (seguir en orden)

1. **Leer el brief**: tema, público, función principal de la pantalla.
2. **Leer `adaptation-guide.md`** y decidir qué parte es ADN (se conserva) y qué parte es piel (se adapta al tema).
3. **Copiar `tokens.css`** y ajustar solo los tokens de piel (acento, imagen protagonista). No tocar los de ADN sin explicar por qué.
4. **Maquetar** con los patrones de abajo.
5. **Verificar** con el checklist final.
6. **Explicar al usuario** qué decisión de diseño produjo cada efecto visual (el usuario está aprendiendo frontend; cada elección importante debe llevar una frase de porqué).

## ADN (se conserva siempre)

- **Fondo de papel**: crema cálido, nunca blanco puro. Textura de ruido muy sutil (opcional pero recomendada).
- **Regla 60/30/10**: ~60% papel, ~30% tinta (azul marino) para texto y botones principales, ~10% acento cálido solo para puntos de atención.
- **Titular serif enorme**: tamaño fluido (`clamp`), interlineado apretado (~0.95), color tinta, con punto final. Una sola idea corta.
- **Eyebrow**: etiqueta pequeña en MAYÚSCULAS con `letter-spacing` amplio sobre cada título o tarjeta.
- **Botones pill**: primario relleno en tinta con segundo anillo fino interior; secundario solo contorno con pequeño círculo-icono al final.
- **Motivo de anillos concéntricos**: logo, bullets, iconos y botones circulares comparten esta forma. Es la firma visual.
- **Líneas finas de 1px color tinta** como divisores de secciones (en vez de sombras o cajas pesadas).
- **Una sola pieza protagonista** a la derecha del hero (imagen, gráfico o ilustración orgánica). No poner dos protagonistas.
- **Fila de 3 tarjetas** debajo del hero: eyebrow con icono de anillo, título serif, texto corto, enlace subrayado en MAYÚSCULAS + botón circular terracota con flecha.
- **Franja de 4 beneficios** al pie: icono de línea + título en MAYÚSCULAS + una línea de texto, separados por divisores verticales finos.
- **Separador ondulado** (SVG) bajo el titular como detalle decorativo, una sola vez por pantalla.

## Piel (se adapta al tema)

- La imagen o ilustración protagonista.
- El acento cálido (puede cambiar de tono según la semántica del tema).
- La voz del copy y el vocabulario de las etiquetas.

## Checklist final

- [ ] Hay máximo 3 colores base + neutros derivados; ningún color suelto fuera de `tokens.css`.
- [ ] El texto pequeño NO usa el acento terracota (contraste ~3:1, insuficiente); usarlo solo en texto grande, iconos y botones.
- [ ] Un solo titular grande por pantalla y una sola pieza protagonista.
- [ ] Espaciado generoso y consistente (escala de `tokens.css`).
- [ ] Funciona en móvil: el hero apila titular arriba y pieza protagonista abajo; las 3 tarjetas pasan a columna.
- [ ] Foco visible en botones e inputs (outline en tinta o acento).
- [ ] Se explicó al usuario el porqué de las decisiones clave.
