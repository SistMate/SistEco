import { Component, computed, inject, signal } from '@angular/core';
import { MARCA } from '../../marca';
import { Navegacion } from '../../services/navegacion';
import { Sonido } from '../../services/sonido';
import { Logo } from '../../shared/logo/logo';
import { Enfocar } from '../../shared/enfocar/enfocar';
import { dinero } from '../../shared/formato/formato';

const MAX_ANIOS = 7;
const TASA = 0.1;
const BASE = 100;

/** Escena 1: portada. Interacción: tocar la moneda la hace crecer año a año. */
@Component({
  selector: 'app-hero',
  imports: [Logo, Enfocar],
  templateUrl: './hero.html',
  styleUrl: './hero.scss',
})
export class Hero {
  protected readonly nav = inject(Navegacion);
  protected readonly sonido = inject(Sonido);
  protected readonly marca = MARCA;

  protected readonly maximo = MAX_ANIOS;
  protected readonly anios = signal(0);

  protected readonly barras = computed(() =>
    Array.from({ length: MAX_ANIOS + 1 }, (_, k) => ({
      k,
      alto: (Math.pow(1 + TASA, k) / Math.pow(1 + TASA, MAX_ANIOS)) * 100,
      activa: k <= this.anios(),
    })),
  );

  protected readonly monto = computed(() => dinero(BASE * Math.pow(1 + TASA, this.anios()), true));

  protected crecer(): void {
    this.anios.update((a) => (a >= MAX_ANIOS ? 0 : a + 1));
    this.sonido.moneda();
  }

  protected iniciar(): void {
    this.nav.siguiente('moneda');
  }
}
