// Fórmulas bonitas con KaTeX (incluido en compartido/vendor/katex).
// Si KaTeX no carga, se muestra el LaTeX como texto: la página sigue siendo usable.
//
// Uso en HTML:  <span data-tex="F = A\,(F/A,i,n)"></span>
//               <div data-tex="..." data-modo="bloque"></div>
// Uso en JS:    texHTML('P = \\frac{F}{(1+i)^n}', true)

const OPCIONES = { throwOnError: false, strict: 'ignore', output: 'htmlAndMathml' };

const escapar = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export function katexDisponible() {
  return typeof window !== 'undefined' && !!window.katex;
}

/** Devuelve HTML con la fórmula dibujada (o el LaTeX como texto si KaTeX no está). */
export function texHTML(tex, bloque = false) {
  if (katexDisponible()) {
    try {
      return window.katex.renderToString(tex, { ...OPCIONES, displayMode: bloque });
    } catch { /* cae al texto */ }
  }
  return `<code class="tex-sin-render">${escapar(tex)}</code>`;
}

/** Dibuja todos los elementos con data-tex dentro de `raiz`. */
export function dibujarFormulas(raiz = document) {
  for (const el of raiz.querySelectorAll('[data-tex]')) {
    el.innerHTML = texHTML(el.dataset.tex, el.dataset.modo === 'bloque');
  }
}

/**
 * Ejecuta `fn` cuando KaTeX esté listo. Útil porque el <script defer> de KaTeX
 * puede terminar de cargar después que los módulos de la página.
 */
export function cuandoKatexListo(fn) {
  if (katexDisponible()) { fn(); return; }
  const script = document.querySelector('script[data-katex]');
  if (script) script.addEventListener('load', fn, { once: true });
  window.addEventListener('load', () => { if (katexDisponible()) fn(); }, { once: true });
}
