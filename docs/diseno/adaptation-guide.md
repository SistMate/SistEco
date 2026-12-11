# Guía de adaptación

Cómo reutilizar el sistema Marbled Editorial UI en otros temas, y cómo leer cualquier referencia de diseño nueva.

## 1. Idea central: ADN vs piel

Un diseño tiene dos capas:

- **ADN**: estructura, jerarquía, ritmo, tipografía, formas. Es lo que hace que "se vea bien".
- **Piel**: colores con significado, imágenes, vocabulario. Es lo que dice "de qué trata esto".

Para otro tema se cambia la piel y se protege el ADN. Casi nunca hace falta sacrificar mucho: la mayoría de las "reglas de color por tema" se resuelven cambiando solo el acento y la pieza protagonista.

## 2. Semántica de color por tema

Regla práctica: la tinta y el papel se quedan; el **acento** y el **wash** cambian.

| Tema | Sensación buscada | Tinta | Acento | Nota |
|---|---|---|---|---|
| Finanzas / economía | confianza, rigor | azul marino (ya está) | terracota o dorado apagado | El azul marino ya transmite confianza; casi no hay que cambiar nada |
| Salud / bienestar | calma, cuidado | verde azulado oscuro | coral suave | Evitar rojos fuertes salvo para alertas |
| Ciencia / espacio | profundidad, precisión | índigo muy oscuro | ámbar | Papel puede pasar a un gris cálido más oscuro |
| Educación | cercanía, claridad | azul marino | amarillo mostaza | Acento más alegre, más aire |
| Naturaleza / sostenibilidad | orgánico, fresco | verde bosque | terracota o arena | Papel crema funciona muy bien |
| Gastronomía / cerámica | calidez, tacto | marrón tierra o azul | terracota | El caso original de la referencia |

Estos valores son punto de partida, no ley. Si el usuario sugiere otra paleta, evaluarla con la regla 60/30/10 y el contraste antes de rechazarla.

## 3. Cómo traducir la "pieza protagonista"

En la referencia es una ilustración de papel marmolado. En otros contextos, sustituirla por algo del tema que conserve el mismo rol visual (grande, orgánico, a la derecha, con los colores de la paleta):

- Finanzas: gráfica de flujo de caja con trazos curvos grandes, o anillos concéntricos que representan periodos.
- Ciencia: visualización de datos (campo, órbitas, ondas) con la misma paleta.
- Educación: ilustración de formas simples superpuestas.
- Producto / app: captura o mockup recortado con borde fino.

Regla: **una** pieza protagonista, que ocupe ~50% del ancho del hero en escritorio.

## 4. Cómo leer una referencia nueva (método de 7 pasos)

Cuando el usuario traiga otra imagen, desglosarla así y explicárselo:

1. **Fondo y paleta**: cuántos colores reales hay, cuál domina, cuál es el acento. Estimar proporciones.
2. **Tipografía**: ¿serif o sans? ¿tamaño del titular respecto al resto? ¿hay etiquetas en mayúsculas?
3. **Jerarquía**: ¿qué mira el ojo primero, segundo, tercero?
4. **Espaciado**: ¿denso o con aire? Medir márgenes aproximados en múltiplos de 8px.
5. **Formas**: radios de esquinas, grosor de líneas, estilo de iconos.
6. **Motivo repetido**: ¿qué forma o detalle se repite y da identidad? (aquí, los anillos).
7. **Qué es piel y qué es ADN**: decidir qué se transfiere al nuevo proyecto.

## 5. Por qué sale "diferente pero feo" y cómo evitarlo

- Demasiados colores, o dos acentos compitiendo.
- Tipografías que no contrastan (dos serif parecidas) o demasiadas (más de 2-3).
- Todo del mismo tamaño: sin jerarquía.
- Efectos sin motivo (degradados, sombras, bordes) que no se repiten en ningún otro sitio.

Antídoto: **una** idea diferente por pantalla, y todo lo demás sobrio y consistente. Lo "wow" viene de la ejecución limpia de un detalle, no de la cantidad de novedades.

## 6. Accesibilidad mínima

- Texto pequeño sobre crema: usar tinta (`--ink`) o `--accent-ink`, nunca el terracota claro (contraste ≈ 3:1).
- Texto sobre botones rellenos de tinta: usar el crema (`--paper`).
- Que ningún dato dependa solo del color (en gráficas, añadir etiquetas o patrones).
- Foco visible en todos los elementos interactivos.
