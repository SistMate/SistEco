import { Component, computed, inject, signal } from '@angular/core';
import { Navegacion } from '../../services/navegacion';
import { Sonido } from '../../services/sonido';
import { Enfocar } from '../../shared/enfocar/enfocar';
import { dinero } from '../../shared/formato/formato';

const CAPITAL = 1000;
const TASA = 0.1;
const MAX_ANIOS = 10;

/**
 * Escena: qué es el interés compuesto.
 * Interacción: "bola de nieve" que avanza año a año y separa en capas
 * el capital, el interés sobre el capital y el interés sobre intereses.
 */
@Component({
  selector: 'app-que-es',
  imports: [Enfocar],
  templateUrl: './que-es.html',
  styleUrl: './que-es.scss',
})
export class QueEs {
  protected readonly nav = inject(Navegacion);
  private readonly sonido = inject(Sonido);

  protected readonly maximo = MAX_ANIOS;
  protected readonly anio = signal(0);

  private readonly saldo = (k: number) => CAPITAL * Math.pow(1 + TASA, k);
  private readonly tope = this.saldo(MAX_ANIOS);

  protected readonly barras = computed(() =>
    Array.from({ length: MAX_ANIOS + 1 }, (_, k) => {
      const total = this.saldo(k);
      const sobreCapital = CAPITAL * TASA * k;
      return {
        k,
        capital: (CAPITAL / this.tope) * 100,
        sobreCapital: (sobreCapital / this.tope) * 100,
        sobreIntereses: ((total - CAPITAL - sobreCapital) / this.tope) * 100,
        activa: k <= this.anio(),
        actual: k === this.anio(),
        etiqueta: `Ver año ${k}: ${dinero(total)}`,
      };
    }),
  );

  protected readonly total = computed(() => dinero(this.saldo(this.anio())));

  protected readonly explicacion = computed(() => {
    const k = this.anio();
    if (k === 0) {
      return { titulo: 'Año 0', texto: `Depositas ${dinero(CAPITAL)}. Aún no hay intereses.`, extra: '' };
    }
    const previo = this.saldo(k - 1);
    const interes = previo * TASA;
    const extra = interes - CAPITAL * TASA;
    return {
      titulo: `Año ${k}`,
      texto: `Ganas 10 % de ${dinero(previo, true)} = ${dinero(interes, true)}.`,
      extra:
        extra > 0.005
          ? `De esos, ${dinero(extra, true)} son intereses que generaron tus intereses.`
          : 'Este año todo el interés sale de tu capital.',
    };
  });

  protected avanzar(): void {
    if (this.anio() >= MAX_ANIOS) {
      this.anio.set(0);
      this.sonido.tic();
      return;
    }
    this.anio.update((a) => a + 1);
    this.sonido.moneda();
  }

  protected elegir(k: number): void {
    this.anio.set(k);
    this.sonido.tic();
  }
}
