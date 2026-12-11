import { DOCUMENT } from '@angular/common';
import { Component, DestroyRef, inject, signal } from '@angular/core';
import { Sonido } from '../../services/sonido';
import { IngresoDatos } from '../ingreso-datos/ingreso-datos';
import { Resultado } from '../resultado/resultado';

type Fase = 'datos' | 'calculando' | 'resultado';

/** Escena calculadora: datos → animación de cálculo → resultado → (otra vez). */
@Component({
  selector: 'app-calculadora',
  imports: [IngresoDatos, Resultado],
  templateUrl: './calculadora.html',
  styleUrl: './calculadora.scss',
})
export class Calculadora {
  private readonly sonido = inject(Sonido);
  private readonly ventana = inject(DOCUMENT).defaultView;

  protected readonly fase = signal<Fase>('datos');
  protected readonly monedas = [0, 1, 2, 3, 4, 5];
  private temporizador: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    inject(DestroyRef).onDestroy(() => clearTimeout(this.temporizador));
  }

  protected calcular(): void {
    this.fase.set('calculando');
    this.sonido.calcular();
    const reducido = this.ventana?.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    this.temporizador = setTimeout(
      () => {
        this.fase.set('resultado');
        this.sonido.exito();
      },
      reducido ? 300 : 1300,
    );
  }

  protected otraVez(): void {
    this.fase.set('datos');
    this.sonido.paso();
  }
}
