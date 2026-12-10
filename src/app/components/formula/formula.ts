import { NgTemplateOutlet } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { Navegacion } from '../../services/navegacion';
import { Simulacion } from '../../services/simulacion';
import { Sonido } from '../../services/sonido';
import { Enfocar } from '../../shared/enfocar/enfocar';
import { dinero } from '../../shared/formato/formato';

export type Simbolo = 'F' | 'P' | 'i' | 'm' | 'n';

const SIMBOLOS: Record<Simbolo, { nombre: string; descripcion: string }> = {
  F: { nombre: 'Valor futuro', descripcion: 'Lo que tendrás al final: capital más todos los intereses.' },
  P: { nombre: 'Capital inicial', descripcion: 'El dinero que depositas hoy.' },
  i: { nombre: 'Tasa nominal anual', descripcion: 'El porcentaje anual que te pagan, escrito en decimal (8 % = 0.08).' },
  m: { nombre: 'Capitalizaciones por año', descripcion: 'Cuántas veces al año los intereses se suman al capital.' },
  n: { nombre: 'Plazo en años', descripcion: 'Cuánto tiempo dejas el dinero invertido.' },
};

/** Escena: la fórmula. Interacción: símbolos que se explican y resolución paso a paso. */
@Component({
  selector: 'app-formula',
  imports: [Enfocar, NgTemplateOutlet],
  templateUrl: './formula.html',
  styleUrl: './formula.scss',
})
export class Formula {
  protected readonly nav = inject(Navegacion);
  private readonly sim = inject(Simulacion);
  private readonly sonido = inject(Sonido);

  protected readonly seleccionado = signal<Simbolo>('F');
  protected readonly revelados = signal(0);

  protected readonly detalle = computed(() => {
    const s = this.seleccionado();
    const { capital, tasa, anios, capitalizaciones } = this.sim.datos();
    const valores: Record<Simbolo, string> = {
      F: dinero(this.sim.resultado().final, true),
      P: dinero(capital),
      i: `${tasa} % = ${tasa / 100}`,
      m: `${capitalizaciones} (${this.sim.etiquetaCapitalizacion()})`,
      n: `${anios} ${anios === 1 ? 'año' : 'años'}`,
    };
    return { simbolo: s, ...SIMBOLOS[s], valor: valores[s] };
  });

  protected readonly pasos = computed(() => {
    const { capital, tasa, anios, capitalizaciones: m } = this.sim.datos();
    const r = tasa / 100;
    const porPeriodo = r / m;
    const periodos = m * anios;
    const factor = Math.pow(1 + porPeriodo, periodos);
    const F = capital * factor;
    const decimal = (x: number) => x.toLocaleString('en-US', { maximumFractionDigits: 6 });
    return [
      { titulo: 'Tasa por periodo', expresion: `i / m = ${r} / ${m}`, resultado: decimal(porPeriodo), simbolos: ['i', 'm'] },
      { titulo: 'Número de periodos', expresion: `m · n = ${m} · ${anios}`, resultado: periodos.toLocaleString('en-US'), simbolos: ['m', 'n'] },
      {
        titulo: 'Factor de crecimiento',
        expresion: `(1 + ${decimal(porPeriodo)})^${periodos}`,
        resultado: factor.toLocaleString('en-US', { maximumFractionDigits: 4 }),
        simbolos: ['i', 'm', 'n'],
      },
      {
        titulo: 'Valor futuro',
        expresion: `F = ${dinero(capital)} × ${factor.toLocaleString('en-US', { maximumFractionDigits: 4 })}`,
        resultado: dinero(F, true),
        simbolos: ['F', 'P'],
      },
      { titulo: 'Intereses ganados', expresion: 'I = F − P', resultado: dinero(F - capital, true), simbolos: ['F', 'P'] },
    ] satisfies { titulo: string; expresion: string; resultado: string; simbolos: Simbolo[] }[];
  });

  protected readonly visibles = computed(() => this.pasos().slice(0, this.revelados()));
  protected readonly terminado = computed(() => this.revelados() >= this.pasos().length);

  /** Símbolos iluminados: los del último paso revelado o el elegido. */
  protected readonly resaltados = computed<readonly Simbolo[]>(() => {
    const n = this.revelados();
    return n > 0 ? this.pasos()[n - 1].simbolos : [this.seleccionado()];
  });

  protected elegir(s: Simbolo): void {
    this.seleccionado.set(s);
    this.revelados.set(0);
    this.sonido.tic();
  }

  protected siguientePaso(): void {
    if (this.terminado()) {
      this.revelados.set(0);
      this.sonido.tic();
      return;
    }
    this.revelados.update((n) => n + 1);
    if (this.terminado()) this.sonido.exito();
    else this.sonido.paso();
  }
}
