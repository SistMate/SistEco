import { Component, input } from '@angular/core';

/** Logo de Rédito: barras que crecen con una curva exponencial. Decorativo. */
@Component({
  selector: 'app-logo',
  host: { 'aria-hidden': 'true' },
  template: `
    <svg viewBox="0 0 64 64" [attr.width]="tamano()" [attr.height]="tamano()" focusable="false">
      <rect width="64" height="64" rx="18" fill="#eb6b6f" />
      <rect x="13" y="38" width="9" height="14" rx="3" fill="#5e1b3c" />
      <rect x="27.5" y="30" width="9" height="22" rx="3" fill="#5e1b3c" />
      <rect x="42" y="18" width="9" height="34" rx="3" fill="#5e1b3c" />
      <path d="M11 33 C 26 32, 38 24, 50 10" fill="none" stroke="#fff6d3" stroke-width="4" stroke-linecap="round" />
      <circle cx="50" cy="10" r="4.5" fill="#fff6d3" />
    </svg>
  `,
  styles: `
    :host { display: inline-flex; }
  `,
})
export class Logo {
  tamano = input(40);
}
