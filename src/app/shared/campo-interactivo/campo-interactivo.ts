import { Component, computed, inject, input, model } from '@angular/core';
import { Sonido } from '../../services/sonido';

let siguienteId = 0;

/**
 * Campo numérico grande e interactivo: se puede escribir el valor directamente,
 * ajustarlo con − / +, deslizarlo o elegir un atajo.
 */
@Component({
  selector: 'app-campo-interactivo',
  templateUrl: './campo-interactivo.html',
  styleUrl: './campo-interactivo.scss',
})
export class CampoInteractivo {
  private readonly sonido = inject(Sonido);

  etiqueta = input.required<string>();
  min = input(0);
  max = input(100);
  /** Paso del slider. */
  paso = input(1);
  /** Cuánto suman o restan los botones − / +. */
  incremento = input(1);
  prefijo = input('');
  sufijo = input('');
  atajos = input<number[]>([]);

  valor = model.required<number>();

  readonly id = `campo-interactivo-${siguienteId++}`;

  protected readonly avance = computed(() => {
    const rango = this.max() - this.min();
    return rango > 0 ? ((this.valor() - this.min()) / rango) * 100 : 0;
  });

  /** Ancho del input según los dígitos, para que el número quede centrado. */
  protected readonly ancho = computed(() => Math.max(String(this.valor()).length, 1) + 0.6);

  protected readonly atajosTexto = computed(() =>
    this.atajos().map((a) => ({ valor: a, texto: this.formatear(a) })),
  );

  protected readonly textoValor = computed(() => this.formatear(this.valor()));

  protected ajustar(signo: 1 | -1): void {
    const n = this.redondear(this.valor() + signo * this.incremento());
    this.valor.set(Math.min(Math.max(n, this.min()), this.max()));
    this.sonido.tic();
  }

  protected elegir(n: number): void {
    this.valor.set(n);
    this.sonido.tic();
  }

  protected alEscribir(evento: Event): void {
    const n = (evento.target as HTMLInputElement).valueAsNumber;
    if (Number.isFinite(n) && n >= this.min() && n <= this.max()) this.valor.set(n);
  }

  protected alConfirmar(evento: Event): void {
    const campo = evento.target as HTMLInputElement;
    const n = campo.valueAsNumber;
    const corregido = Number.isFinite(n) ? Math.min(Math.max(n, this.min()), this.max()) : this.valor();
    this.valor.set(corregido);
    campo.value = String(corregido);
  }

  /** Al tocar el número se selecciona todo para escribir encima. */
  protected seleccionar(evento: Event): void {
    (evento.target as HTMLInputElement).select();
  }

  protected alDeslizar(evento: Event): void {
    this.valor.set((evento.target as HTMLInputElement).valueAsNumber);
  }

  private redondear(n: number): number {
    return Math.round(n * 1000) / 1000;
  }

  private formatear(n: number): string {
    return [this.prefijo(), n.toLocaleString('en-US'), this.sufijo()].filter(Boolean).join(' ');
  }
}
