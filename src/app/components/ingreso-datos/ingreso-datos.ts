import { Component, computed, inject, output, signal } from '@angular/core';
import { Navegacion } from '../../services/navegacion';
import { CAPITALIZACIONES, Simulacion } from '../../services/simulacion';
import { Sonido } from '../../services/sonido';
import { CampoInteractivo } from '../../shared/campo-interactivo/campo-interactivo';
import { Enfocar } from '../../shared/enfocar/enfocar';
import { dinero } from '../../shared/formato/formato';
import { VistaPrevia } from '../vista-previa/vista-previa';

type Paso = 'capital' | 'tasa' | 'tiempo' | 'capitalizacion';

const PASOS: { id: Paso; nombre: string; icono: string; pregunta: string; ayuda: string }[] = [
  {
    id: 'capital',
    nombre: 'Capital',
    icono: 'payments',
    pregunta: '¿Cuánto dinero vas a invertir?',
    ayuda: 'Es el capital inicial (P): lo que depositas hoy.',
  },
  {
    id: 'tasa',
    nombre: 'Tasa',
    icono: 'percent',
    pregunta: '¿Qué tasa de interés anual te ofrecen?',
    ayuda: 'Es la tasa nominal anual (i). Un depósito a plazo suele rondar entre 3 % y 8 %.',
  },
  {
    id: 'tiempo',
    nombre: 'Plazo',
    icono: 'schedule',
    pregunta: '¿Por cuánto tiempo lo dejarás?',
    ayuda: 'Es el plazo en años (n). El tiempo es el ingrediente secreto del interés compuesto.',
  },
  {
    id: 'capitalizacion',
    nombre: 'Capitalización',
    icono: 'autorenew',
    pregunta: '¿Cada cuánto se suman los intereses?',
    ayuda: 'Es la capitalización (m). Compara: mientras más seguido, un poco más crece tu dinero.',
  },
];

/** Ingreso de datos paso a paso, con vista previa en vivo. */
@Component({
  selector: 'app-ingreso-datos',
  imports: [CampoInteractivo, Enfocar, VistaPrevia],
  templateUrl: './ingreso-datos.html',
  styleUrl: './ingreso-datos.scss',
})
export class IngresoDatos {
  protected readonly nav = inject(Navegacion);
  protected readonly sim = inject(Simulacion);
  private readonly sonido = inject(Sonido);

  readonly calcular = output<void>();

  protected readonly pasos = PASOS;
  protected readonly indice = signal(0);
  protected readonly direccion = signal<1 | -1>(1);

  protected readonly paso = computed(() => PASOS[this.indice()]);
  protected readonly esUltimo = computed(() => this.indice() === PASOS.length - 1);
  protected readonly avance = computed(() => ((this.indice() + 1) / PASOS.length) * 100);

  /** Cada capitalización con el monto final que daría: para comparar antes de elegir. */
  protected readonly opcionesCapitalizacion = computed(() => {
    const anual = this.sim.calcularCon({ capitalizaciones: 1 });
    return CAPITALIZACIONES.map((c) => {
      const final = this.sim.calcularCon({ capitalizaciones: c.veces });
      return { ...c, final: dinero(final), extra: final - anual > 0.5 ? `+${dinero(final - anual)}` : '' };
    });
  });

  protected irA(i: number): void {
    if (i === this.indice()) return;
    this.direccion.set(i > this.indice() ? 1 : -1);
    this.indice.set(i);
    this.sonido.paso();
  }

  protected elegirCapitalizacion(veces: number): void {
    this.sim.capitalizaciones.set(veces);
    this.sonido.tic();
  }

  protected adelante(): void {
    if (this.esUltimo()) this.calcular.emit();
    else this.irA(this.indice() + 1);
  }

  protected atras(): void {
    if (this.indice() === 0) this.nav.anterior();
    else this.irA(this.indice() - 1);
  }
}
