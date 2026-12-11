import { DOCUMENT } from '@angular/common';
import {
  Component,
  DestroyRef,
  afterNextRender,
  computed,
  inject,
  output,
  signal,
} from '@angular/core';
import { Navegacion } from '../../services/navegacion';
import { DatosSimulacion, Simulacion } from '../../services/simulacion';
import { Sonido } from '../../services/sonido';
import { Enfocar } from '../../shared/enfocar/enfocar';
import { dinero } from '../../shared/formato/formato';
import { Modal } from '../../shared/modal/modal';
import { Tarjeta } from '../../shared/tarjeta/tarjeta';
import { GraficoTrayectoria } from '../grafico-trayectoria/grafico-trayectoria';

const DURACION_MS = 1400;

interface Escenario {
  id: string;
  icono: string;
  texto: string;
  cambio: (d: DatosSimulacion) => Partial<DatosSimulacion>;
}

const ESCENARIOS: Escenario[] = [
  { id: 'anios', icono: 'event_upcoming', texto: '+5 años', cambio: (d) => ({ anios: Math.min(d.anios + 5, 40) }) },
  { id: 'tasa', icono: 'percent', texto: '+1 % de tasa', cambio: (d) => ({ tasa: Math.min(d.tasa + 1, 30) }) },
  { id: 'capital', icono: 'add_card', texto: '+$1,000', cambio: (d) => ({ capital: Math.min(d.capital + 1000, 1000000) }) },
];

/** Resultado animado del interés compuesto. */
@Component({
  selector: 'app-resultado',
  imports: [Enfocar, GraficoTrayectoria, Modal, Tarjeta],
  templateUrl: './resultado.html',
  styleUrl: './resultado.scss',
})
export class Resultado {
  protected readonly nav = inject(Navegacion);
  protected readonly sim = inject(Simulacion);
  private readonly sonido = inject(Sonido);

  readonly otraVez = output<void>();

  /** Fracción 0..1 de la animación de conteo. */
  private readonly progreso = signal(0);
  protected readonly verTabla = signal(false);

  protected readonly r = this.sim.resultado;
  protected readonly dinero = dinero;
  protected readonly cifra = computed(() => dinero(this.r().final * this.progreso(), true));
  protected readonly cifraFinal = computed(() => dinero(this.r().final, true));
  protected readonly multiplicador = computed(() =>
    this.r().multiplicador.toLocaleString('en-US', { maximumFractionDigits: 2 }),
  );
  protected readonly duplica = computed(() => {
    const a = this.r().aniosDuplicar;
    return Number.isFinite(a) ? `${a.toLocaleString('en-US', { maximumFractionDigits: 1 })} años` : '—';
  });
  protected readonly pctCapital = computed(() => (100 - this.r().porcentajeInteres).toFixed(0));
  protected readonly pctInteres = computed(() => this.r().porcentajeInteres.toFixed(0));

  protected readonly descripcion = computed(() => {
    const n = this.sim.anios();
    return `en ${n} ${n === 1 ? 'año' : 'años'} al ${this.sim.tasa()} % anual, capitalización ${this.sim.etiquetaCapitalizacion()}`;
  });

  /** "¿Y si...?": cuánto más darían pequeños cambios. */
  protected readonly escenarios = computed(() => {
    const d = this.sim.datos();
    const actual = this.r().final;
    return ESCENARIOS.map((e) => {
      const cambios = e.cambio(d);
      const extra = this.sim.calcularCon(cambios) - actual;
      return { ...e, cambios, extra: extra > 0.5 ? `+${dinero(extra)}` : 'Al máximo' , posible: extra > 0.5 };
    });
  });

  constructor() {
    const ventana = inject(DOCUMENT).defaultView;
    const destroyRef = inject(DestroyRef);

    afterNextRender(() => {
      if (!ventana?.matchMedia || ventana.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        this.progreso.set(1);
        return;
      }
      let inicio: number | null = null;
      let id = 0;
      const paso = (t: number) => {
        inicio ??= t;
        const x = Math.min((t - inicio) / DURACION_MS, 1);
        this.progreso.set(1 - Math.pow(1 - x, 3)); // ease-out cúbico
        if (x < 1) id = ventana.requestAnimationFrame(paso);
      };
      id = ventana.requestAnimationFrame(paso);
      destroyRef.onDestroy(() => ventana.cancelAnimationFrame(id));
    });
  }

  protected aplicar(cambios: Partial<DatosSimulacion>): void {
    if (cambios.anios !== undefined) this.sim.anios.set(cambios.anios);
    if (cambios.tasa !== undefined) this.sim.tasa.set(cambios.tasa);
    if (cambios.capital !== undefined) this.sim.capital.set(cambios.capital);
    this.sonido.moneda();
  }

  protected abrirTabla(): void {
    this.verTabla.set(true);
    this.sonido.tic();
  }
}
