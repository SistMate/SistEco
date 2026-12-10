import { Component, computed, inject } from '@angular/core';
import { Simulacion } from '../../services/simulacion';
import { dinero } from '../../shared/formato/formato';

/** Vista previa en vivo de la calculadora: monto, curva y monedas que se apilan. */
@Component({
  selector: 'app-vista-previa',
  templateUrl: './vista-previa.html',
  styleUrl: './vista-previa.scss',
})
export class VistaPrevia {
  private readonly sim = inject(Simulacion);

  protected readonly final = computed(() => dinero(this.sim.resultado().final));
  protected readonly multiplicador = computed(() =>
    this.sim.resultado().multiplicador.toLocaleString('en-US', { maximumFractionDigits: 2 }),
  );
  protected readonly resumen = computed(() => {
    const { capital, tasa, anios } = this.sim.datos();
    return `${dinero(capital)} al ${tasa} % · ${anios} ${anios === 1 ? 'año' : 'años'} · ${this.sim.etiquetaCapitalizacion()}`;
  });

  /** Más monedas cuanto más se multiplica el dinero (entre 1 y 14). */
  protected readonly monedas = computed(() => {
    const n = Math.min(Math.max(Math.round(this.sim.resultado().multiplicador * 3), 1), 14);
    return Array.from({ length: n }, (_, i) => i);
  });

  protected readonly curva = computed(() => {
    const serie = this.sim.serie();
    const max = serie[serie.length - 1].principal;
    const n = Math.max(serie.length - 1, 1);
    return serie
      .map((p, i) => `${i ? 'L' : 'M'}${((i / n) * 200).toFixed(1)},${(58 - (p.principal / max) * 52).toFixed(1)}`)
      .join(' ');
  });
}
