import { Directive, ElementRef, afterNextRender, inject } from '@angular/core';

/**
 * Lleva el foco al elemento cuando aparece (p. ej. el título de una escena),
 * para que el lector de pantalla anuncie el cambio de escena.
 */
@Directive({
  selector: '[appEnfocar]',
  host: { tabindex: '-1' },
})
export class Enfocar {
  private readonly el = inject<ElementRef<HTMLElement>>(ElementRef);

  constructor() {
    afterNextRender(() => this.el.nativeElement.focus({ preventScroll: true }));
  }
}
