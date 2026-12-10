import { Service, computed, signal } from '@angular/core';
import { Modo, factorFuturo, periodosParaMultiplicar } from './formulas';

/** Un punto del gráfico: la serie principal y una línea de referencia. */
export interface PuntoSerie {
  anio: number;
  principal: number;
  referencia: number;
}

export interface FilaAnual {
  anio: number;
  inicio: number;
  interes: number;
  fin: number;
}

export interface OpcionCapitalizacion {
  veces: number;
  etiqueta: string;
  detalle: string;
}

export const CAPITALIZACIONES: OpcionCapitalizacion[] = [
  { veces: 1, etiqueta: 'Anual', detalle: '1 vez al año' },
  { veces: 2, etiqueta: 'Semestral', detalle: '2 veces al año' },
  { veces: 4, etiqueta: 'Trimestral', detalle: '4 veces al año' },
  { veces: 12, etiqueta: 'Mensual', detalle: '12 veces al año' },
  { veces: 365, etiqueta: 'Diaria', detalle: '365 veces al año' },
];

export interface DatosSimulacion {
  capital: number;
  tasa: number;
  anios: number;
  capitalizaciones: number;
}

/** Valor de P al cabo de `anios` con tasa anual `tasaPct` (en %). */
export function montoEn(
  P: number,
  tasaPct: number,
  anios: number,
  modo: Modo,
  capitalizaciones = 1,
): number {
  const r = tasaPct / 100;
  return modo === 'simple'
    ? P * factorFuturo(r, anios, 'simple')
    : P * factorFuturo(r / capitalizaciones, capitalizaciones * anios, 'compuesto');
}

/** Serie año por año (0..anios): compuesto como principal y simple como referencia. */
export function compararSerie(P: number, tasaPct: number, anios: number): PuntoSerie[] {
  return Array.from({ length: anios + 1 }, (_, anio) => ({
    anio,
    principal: montoEn(P, tasaPct, anio, 'compuesto'),
    referencia: montoEn(P, tasaPct, anio, 'simple'),
  }));
}

/** Datos de la calculadora (solo interés compuesto) y sus resultados. */
@Service()
export class Simulacion {
  readonly capital = signal(10000);
  readonly tasa = signal(8);
  readonly anios = signal(15);
  readonly capitalizaciones = signal(12);

  readonly datos = computed<DatosSimulacion>(() => ({
    capital: this.capital(),
    tasa: this.tasa(),
    anios: this.anios(),
    capitalizaciones: this.capitalizaciones(),
  }));

  /** Saldo año por año, con el capital inicial como referencia. */
  readonly serie = computed<PuntoSerie[]>(() => {
    const { capital, tasa, anios, capitalizaciones } = this.datos();
    return Array.from({ length: anios + 1 }, (_, anio) => ({
      anio,
      principal: montoEn(capital, tasa, anio, 'compuesto', capitalizaciones),
      referencia: capital,
    }));
  });

  readonly tabla = computed<FilaAnual[]>(() =>
    this.serie()
      .slice(1)
      .map((p, k) => {
        const inicio = this.serie()[k].principal;
        return { anio: p.anio, inicio, interes: p.principal - inicio, fin: p.principal };
      }),
  );

  readonly resultado = computed(() => {
    const { capital, tasa, capitalizaciones } = this.datos();
    const final = this.calcularCon({});
    const r = tasa / 100;
    return {
      final,
      capital,
      interes: final - capital,
      multiplicador: capital > 0 ? final / capital : 0,
      porcentajeInteres: final > 0 ? ((final - capital) / final) * 100 : 0,
      aniosDuplicar: periodosParaMultiplicar(2, r / capitalizaciones, 'compuesto') / capitalizaciones,
    };
  });

  readonly etiquetaCapitalizacion = computed(
    () =>
      CAPITALIZACIONES.find((c) => c.veces === this.capitalizaciones())?.etiqueta.toLowerCase() ??
      `${this.capitalizaciones()} veces al año`,
  );

  /** Valor final con los datos actuales y algunos cambiados ("¿y si...?"). */
  calcularCon(cambios: Partial<DatosSimulacion>): number {
    const d = { ...this.datos(), ...cambios };
    return montoEn(d.capital, d.tasa, d.anios, 'compuesto', d.capitalizaciones);
  }
}
