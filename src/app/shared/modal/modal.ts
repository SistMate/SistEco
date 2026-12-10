import { Component, ElementRef, afterRenderEffect, input, output, viewChild } from '@angular/core';

let siguienteId = 0;

@Component({
  selector: 'app-modal',
  templateUrl: './modal.html',
  styleUrl: './modal.scss',
  host: { '(document:keydown.escape)': 'abierto() && cerrar.emit()' },
})
export class Modal {
  abierto = input(false);
  titulo = input('');
  cerrar = output<void>();

  protected readonly idTitulo = `modal-titulo-${siguienteId++}`;
  private readonly botonCerrar = viewChild<ElementRef<HTMLButtonElement>>('botonCerrar');

  constructor() {
    // Al abrir, el foco pasa al botón de cerrar.
    afterRenderEffect(() => this.botonCerrar()?.nativeElement.focus());
  }
}
