import { Service, computed, inject, signal } from '@angular/core';
import { Sonido } from './sonido';

export const ESCENAS = [
  { id: 'portada', titulo: 'Inicio', icono: 'home' },
  { id: 'que-es', titulo: '¿Qué es?', icono: 'lightbulb' },
  { id: 'comparacion', titulo: 'Simple vs compuesto', icono: 'stacked_line_chart' },
  { id: 'beneficios', titulo: 'Beneficios y riesgos', icono: 'balance' },
  { id: 'calculadora', titulo: 'Calculadora', icono: 'calculate' },
  { id: 'formula', titulo: 'Fórmula', icono: 'function' },
] as const;

export type IdEscena = (typeof ESCENAS)[number]['id'];
export type SonidoCambio = 'paso' | 'moneda' | 'ninguno';

/** Controla qué escena se muestra y en qué dirección se anima el cambio. */
@Service()
export class Navegacion {
  private readonly sonido = inject(Sonido);

  readonly escenas = ESCENAS;
  readonly total = ESCENAS.length;

  private readonly _indice = signal(0);
  private readonly _direccion = signal<1 | -1>(1);

  readonly indice = this._indice.asReadonly();
  readonly direccion = this._direccion.asReadonly();
  readonly actual = computed<IdEscena>(() => ESCENAS[this._indice()].id);

  irA(indice: number, sonido: SonidoCambio = 'paso'): void {
    const destino = Math.min(Math.max(indice, 0), ESCENAS.length - 1);
    if (destino === this._indice()) return;
    this._direccion.set(destino > this._indice() ? 1 : -1);
    this._indice.set(destino);
    if (sonido === 'paso') this.sonido.paso();
    if (sonido === 'moneda') this.sonido.moneda();
  }

  irAEscena(id: IdEscena, sonido: SonidoCambio = 'paso'): void {
    this.irA(
      ESCENAS.findIndex((e) => e.id === id),
      sonido,
    );
  }

  siguiente(sonido: SonidoCambio = 'paso'): void {
    this.irA(this._indice() + 1, sonido);
  }

  anterior(): void {
    this.irA(this._indice() - 1);
  }
}
