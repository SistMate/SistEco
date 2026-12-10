import { Component, computed, inject, signal } from '@angular/core';
import { Navegacion } from '../../services/navegacion';
import { compararSerie } from '../../services/simulacion';
import { CampoSlider } from '../../shared/campo-slider/campo-slider';
import { Enfocar } from '../../shared/enfocar/enfocar';
import { dinero } from '../../shared/formato/formato';
import { Opcion, SelectorOpciones } from '../../shared/selector-opciones/selector-opciones';
import { GraficoTrayectoria } from '../grafico-trayectoria/grafico-trayectoria';

const CAPITAL = 1000;

/** Escena: simple vs compuesto. Interacción: slider de años, tasa y gráfico. */
@Component({
  selector: 'app-comparacion',
  imports: [CampoSlider, Enfocar, GraficoTrayectoria, SelectorOpciones],
  templateUrl: './comparacion.html',
  styleUrl: './comparacion.scss',
})
export class Comparacion {
  protected readonly nav = inject(Navegacion);

  protected readonly tasas: Opcion[] = ['5', '10', '15'].map((t) => ({ valor: t, etiqueta: `${t} %` }));
  protected readonly tasaTexto = signal('10');
  protected readonly anios = signal(10);

  protected readonly serie = computed(() =>
    compararSerie(CAPITAL, Number(this.tasaTexto()), this.anios()),
  );

  protected readonly diferencia = computed(() => {
    const ultimo = this.serie()[this.serie().length - 1];
    return dinero(ultimo.principal - ultimo.referencia);
  });
}
