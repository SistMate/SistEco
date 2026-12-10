import { Component, computed, input, model } from '@angular/core';

let siguienteId = 0;

@Component({
  selector: 'app-campo-slider',
  templateUrl: './campo-slider.html',
  styleUrl: './campo-slider.scss',
})
export class CampoSlider {
  etiqueta = input.required<string>();
  min = input(0);
  max = input(100);
  paso = input(1);
  prefijo = input('');
  sufijo = input('');
  grande = input(false);

  // model() permite enlazar con [(valor)] en ambos sentidos
  valor = model.required<number>();

  readonly id = `campo-slider-${siguienteId++}`;

  /** Porcentaje recorrido del slider, para pintar la pista. */
  protected readonly avance = computed(() => {
    const rango = this.max() - this.min();
    return rango > 0 ? ((this.valor() - this.min()) / rango) * 100 : 0;
  });

  protected readonly textoValor = computed(() =>
    [this.prefijo(), this.valor().toLocaleString('en-US'), this.sufijo()].filter(Boolean).join(' '),
  );

  /** Mientras se escribe solo se aceptan valores dentro del rango. */
  alEscribir(evento: Event): void {
    const n = (evento.target as HTMLInputElement).valueAsNumber;
    if (Number.isFinite(n) && n >= this.min() && n <= this.max()) this.valor.set(n);
  }

  /** Al salir del campo se corrige cualquier valor fuera de rango. */
  alConfirmar(evento: Event): void {
    const campo = evento.target as HTMLInputElement;
    const n = campo.valueAsNumber;
    const corregido = Number.isFinite(n) ? Math.min(Math.max(n, this.min()), this.max()) : this.valor();
    this.valor.set(corregido);
    campo.value = String(corregido);
  }

  alDeslizar(evento: Event): void {
    this.valor.set((evento.target as HTMLInputElement).valueAsNumber);
  }
}
