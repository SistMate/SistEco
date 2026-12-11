import { Component, input } from '@angular/core';

let siguienteId = 0;

/**
 * Versión compacta del logo de CapiCrece para tamaños pequeños (menú, portada):
 * el mismo emblema, sin balanza ni texto, que no se leerían. Decorativo.
 */
@Component({
  selector: 'app-logo',
  host: { 'aria-hidden': 'true' },
  template: `
    <svg viewBox="0 0 64 64" [attr.width]="tamano()" [attr.height]="tamano()" focusable="false">
      <defs>
        <linearGradient [id]="idDegradado" x1="0" y1="1" x2="1" y2="0">
          <stop offset="0" stop-color="#eb6b6f" />
          <stop offset="1" stop-color="#2f0618" />
        </linearGradient>
      </defs>
      <circle cx="32" cy="32" r="30" fill="#fff6d3" stroke="#2f0618" stroke-width="2.5" />
      <rect x="15" y="40" width="6" height="6" rx="1" fill="#eebc9a" />
      <rect x="23" y="36" width="6" height="10" rx="1" fill="#a8606d" />
      <rect x="31" y="30" width="6" height="16" rx="1" fill="#5e1b3c" />
      <rect x="39" y="21" width="6" height="25" rx="1" fill="#2f0618" />
      <path d="M12 41 C 24 40, 36 34, 44 16" fill="none" stroke="#fff6d3" stroke-width="6" stroke-linecap="round" />
      <path d="M12 41 C 24 40, 36 34, 44 16" fill="none" [attr.stroke]="'url(#' + idDegradado + ')'" stroke-width="3.5" stroke-linecap="round" />
      <polygon points="46,10 49,20 40,17" fill="#2f0618" />
      <text x="22" y="27" text-anchor="middle" font-size="11" font-weight="800" fill="#2f0618" font-family="sans-serif">%</text>
    </svg>
  `,
  styles: `
    :host { display: inline-flex; }
  `,
})
export class Logo {
  tamano = input(40);
  protected readonly idDegradado = `logo-chico-${siguienteId++}`;
}
