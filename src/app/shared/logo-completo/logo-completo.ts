import { Component, input } from '@angular/core';

let siguienteId = 0;

/** Una barra del gráfico del logo. */
const BARRAS = [
  { x: 128, alto: 12, color: '#f6d6bd' },
  { x: 150, alto: 18, color: '#eebc9a' },
  { x: 172, alto: 27, color: '#d99a83' },
  { x: 194, alto: 40, color: '#a8606d' },
  { x: 216, alto: 58, color: '#7c3f58' },
  { x: 238, alto: 82, color: '#5e1b3c' },
  { x: 260, alto: 112, color: '#2f0618' },
];

/**
 * Logo oficial completo de CapiCrece: balanza, monedas de Bitcoin,
 * barras que crecen, flecha y nombre. Con `animado`, se dibuja por partes.
 */
@Component({
  selector: 'app-logo-completo',
  templateUrl: './logo-completo.html',
  styleUrl: './logo-completo.scss',
  host: {
    role: 'img',
    '[attr.aria-label]': 'nombre() + ", logo"',
    '[class.animado]': 'animado()',
  },
})
export class LogoCompleto {
  nombre = input('CapiCrece');
  animado = input(false);

  protected readonly barras = BARRAS;
  /** Id único para el degradado de la flecha (puede haber varias instancias). */
  protected readonly idDegradado = `logo-flecha-${siguienteId++}`;
}
