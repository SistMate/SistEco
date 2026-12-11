import { DOCUMENT } from '@angular/common';
import { Component, DestroyRef, inject, output } from '@angular/core';
import { MARCA } from '../../marca';
import { LogoCompleto } from '../../shared/logo-completo/logo-completo';

const DURACION_MS = 3300;
const DURACION_REDUCIDA_MS = 700;

/** Intro al entrar: el logo se dibuja en el centro y luego da paso a la portada. */
@Component({
  selector: 'app-intro',
  imports: [LogoCompleto],
  template: `
    <div class="intro">
      <app-logo-completo class="logo" [nombre]="marca.nombre" [animado]="true" />
      <button type="button" class="saltar" (click)="terminar.emit()">
        Saltar <span class="icono" aria-hidden="true">skip_next</span>
      </button>
    </div>
  `,
  styleUrl: './intro.scss',
})
export class Intro {
  readonly terminar = output<void>();
  protected readonly marca = MARCA;

  constructor() {
    const ventana = inject(DOCUMENT).defaultView;
    const reducido = ventana?.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const id = setTimeout(() => this.terminar.emit(), reducido ? DURACION_REDUCIDA_MS : DURACION_MS);
    inject(DestroyRef).onDestroy(() => clearTimeout(id));
  }
}
