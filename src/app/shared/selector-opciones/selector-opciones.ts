import { Component, inject, input, model } from '@angular/core';
import { Sonido } from '../../services/sonido';

export interface Opcion {
  valor: string;
  etiqueta: string;
}

@Component({
  selector: 'app-selector-opciones',
  templateUrl: './selector-opciones.html',
  styleUrl: './selector-opciones.scss',
})
export class SelectorOpciones {
  private readonly sonido = inject(Sonido);

  opciones = input.required<Opcion[]>();
  etiqueta = input.required<string>();
  valor = model.required<string>();

  protected elegir(valor: string): void {
    this.valor.set(valor);
    this.sonido.tic();
  }
}
