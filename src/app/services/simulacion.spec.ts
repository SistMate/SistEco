import { TestBed } from '@angular/core/testing';
import { Simulacion, compararSerie, montoEn } from './simulacion';

describe('Simulación', () => {
  it('interés simple: $1,000 al 10 % en 10 años = $2,000', () => {
    expect(montoEn(1000, 10, 10, 'simple')).toBeCloseTo(2000, 6);
  });

  it('interés compuesto anual: $1,000 al 10 % en 10 años ≈ $2,593.74', () => {
    expect(montoEn(1000, 10, 10, 'compuesto', 1)).toBeCloseTo(2593.742, 2);
  });

  it('la comparación incluye el año 0 con el capital inicial', () => {
    const serie = compararSerie(500, 8, 5);
    expect(serie).toHaveLength(6);
    expect(serie[0]).toEqual({ anio: 0, principal: 500, referencia: 500 });
  });

  it('calcula el resultado compuesto y los años para duplicar', () => {
    const sim = TestBed.inject(Simulacion);
    sim.capital.set(1000);
    sim.tasa.set(10);
    sim.anios.set(10);
    sim.capitalizaciones.set(1);
    const r = sim.resultado();
    expect(r.final).toBeCloseTo(2593.742, 2);
    expect(r.interes).toBeCloseTo(1593.742, 2);
    expect(r.aniosDuplicar).toBeCloseTo(7.27, 2);
    expect(sim.tabla()).toHaveLength(10);
    expect(sim.tabla()[0].interes).toBeCloseTo(100, 6);
  });

  it('"¿y si?" no cambia los datos actuales', () => {
    const sim = TestBed.inject(Simulacion);
    const antes = sim.resultado().final;
    expect(sim.calcularCon({ anios: sim.anios() + 5 })).toBeGreaterThan(antes);
    expect(sim.resultado().final).toBe(antes);
  });
});
