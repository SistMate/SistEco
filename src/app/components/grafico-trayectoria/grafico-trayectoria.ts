import {
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  computed,
  inject,
  input,
  linkedSignal,
  signal,
  viewChild,
} from '@angular/core';
import { PuntoSerie } from '../../services/simulacion';
import { dinero, dineroCorto } from '../../shared/formato/formato';

const MARGEN = { arriba: 14, derecha: 14, abajo: 26, izquierda: 14 };

/**
 * Muestra una serie principal (área + línea) y una línea de referencia punteada.
 * Reacciona al puntero y al teclado: un slider invisible recorre los años.
 */
@Component({
  selector: 'app-grafico-trayectoria',
  templateUrl: './grafico-trayectoria.html',
  styleUrl: './grafico-trayectoria.scss',
})
export class GraficoTrayectoria {
  puntos = input.required<PuntoSerie[]>();
  nombrePrincipal = input('Interés compuesto');
  nombreReferencia = input('Interés simple');
  etiqueta = input('Año a consultar en el gráfico');

  private readonly lienzo = viewChild.required<ElementRef<HTMLElement>>('lienzo');
  protected readonly ancho = signal(600);
  protected readonly alto = signal(260);
  protected readonly margen = MARGEN;
  protected readonly dinero = dinero;

  /** Año señalado: vuelve al último cada vez que cambian los datos. */
  protected readonly seleccion = linkedSignal(() => this.puntos().length - 1);

  private readonly ultimoAnio = computed(() => Math.max(this.puntos().length - 1, 1));
  private readonly maxY = computed(
    () => Math.max(...this.puntos().map((p) => Math.max(p.principal, p.referencia)), 1) * 1.08,
  );

  protected readonly x = (anio: number) =>
    MARGEN.izquierda + (anio / this.ultimoAnio()) * (this.ancho() - MARGEN.izquierda - MARGEN.derecha);
  protected readonly y = (valor: number) =>
    this.alto() - MARGEN.abajo - (valor / this.maxY()) * (this.alto() - MARGEN.arriba - MARGEN.abajo);

  private ruta(clave: 'principal' | 'referencia'): string {
    return this.puntos()
      .map((p, i) => `${i ? 'L' : 'M'}${this.x(p.anio).toFixed(1)},${this.y(p[clave]).toFixed(1)}`)
      .join(' ');
  }

  protected readonly rutaReferencia = computed(() => this.ruta('referencia'));
  protected readonly rutaPrincipal = computed(() => this.ruta('principal'));
  protected readonly areaPrincipal = computed(() => {
    const base = (this.alto() - MARGEN.abajo).toFixed(1);
    return `${this.rutaPrincipal()} L${this.x(this.ultimoAnio()).toFixed(1)},${base} L${this.x(0).toFixed(1)},${base} Z`;
  });

  /** Líneas guía en valores redondos (1, 2, 2.5 o 5 × 10^k). */
  protected readonly rejilla = computed(() => {
    const bruto = this.maxY() / 4;
    const potencia = Math.pow(10, Math.floor(Math.log10(bruto)));
    const paso = [1, 2, 2.5, 5, 10].map((m) => m * potencia).find((p) => p >= bruto) ?? bruto;
    const lineas = [];
    for (let v = paso; v < this.maxY(); v += paso) {
      lineas.push({ y: this.y(v), texto: dineroCorto(v) });
    }
    return lineas;
  });

  protected readonly marcasAnio = computed(() => {
    const n = this.ultimoAnio();
    const paso = n <= 10 ? Math.max(1, Math.ceil(n / 5)) : Math.ceil(n / 5 / 5) * 5;
    const marcas: number[] = [];
    for (let a = 0; a <= n; a += paso) marcas.push(a);
    return marcas;
  });

  protected readonly punto = computed(
    () => this.puntos()[Math.min(this.seleccion(), this.puntos().length - 1)],
  );

  /**
   * Posición de la lectura en % del ancho. Se desplaza ese mismo % de su propio
   * ancho, así queda alineada a la izquierda al inicio y a la derecha al final.
   */
  protected readonly posicionLectura = computed(
    () => ((this.punto().anio / this.ultimoAnio()) * 100).toFixed(2),
  );

  protected readonly textoValor = computed(() => {
    const p = this.punto();
    return `Año ${p.anio}: ${this.nombrePrincipal()} ${dinero(p.principal)}, ${this.nombreReferencia()} ${dinero(p.referencia)}`;
  });

  protected readonly resumen = computed(() => {
    const p = this.puntos()[this.puntos().length - 1];
    return `Gráfico de líneas. Al año ${p.anio}: ${this.nombrePrincipal()} ${dinero(p.principal)}; ${this.nombreReferencia()} ${dinero(p.referencia)}.`;
  });

  constructor() {
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      const el = this.lienzo().nativeElement;
      const medir = () => {
        const { width, height } = el.getBoundingClientRect();
        if (width > 0 && height > 0) {
          this.ancho.set(width);
          this.alto.set(height);
        }
      };
      medir();
      const observador = new ResizeObserver(medir);
      observador.observe(el);
      destroyRef.onDestroy(() => observador.disconnect());
    });
  }

  protected alMoverPuntero(evento: PointerEvent): void {
    const caja = this.lienzo().nativeElement.getBoundingClientRect();
    const util = caja.width - MARGEN.izquierda - MARGEN.derecha;
    const fraccion = (evento.clientX - caja.left - MARGEN.izquierda) / util;
    const anio = Math.round(Math.min(Math.max(fraccion, 0), 1) * this.ultimoAnio());
    this.seleccion.set(anio);
  }

  protected alDeslizar(evento: Event): void {
    this.seleccion.set((evento.target as HTMLInputElement).valueAsNumber);
  }
}
