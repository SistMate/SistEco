import { describe, expect, it } from "vitest";
import { Ejercicio } from "@amortizacion/contratos";
import { resolverEjercicio } from "../src/resolverEjercicio";

/** Convierte "$ 2159.22" en 2159.22 para comparar con tolerancia. */
const num = (dinero: string) => Number(dinero.replace(/[^0-9.-]/g, ""));

function unico(ejercicio: Ejercicio) {
  const r = resolverEjercicio(ejercicio);
  if (r.sistema === "Ambos") throw new Error("Se esperaba un solo sistema");
  return r;
}

const base: Ejercicio = {
  monto: 15000,
  tasa: { valor: 15, tipo: "Efectiva", periodo: "Anual" },
  pagos: { cuotas: 10, frecuencia: "Semestral" },
  sistema: "PRICE",
  gracia: 0,
  supuestos: [],
};

describe("HU-07 · PRICE (ejercicios del libro)", () => {
  it("Clase 1: i = 7,2381 %, A = 2 159,22, interés total = 6 592,24", () => {
    const r = unico(base);
    expect(Number(r.metricas.tasaPeriodica)).toBeCloseTo(7.2381, 4);
    expect(num(r.metricas.cuota)).toBeCloseTo(2159.22, 2);
    expect(num(r.metricas.interesTotal)).toBeCloseTo(6592.24, 1);
    expect(num(r.metricas.totalPagado)).toBeCloseTo(21592.24, 1);
  });

  it("Clase 1: primera cuota = interés 1 085,71 + capital 1 073,52", () => {
    const r = unico(base);
    expect(num(r.metricas.composicionPrimeraCuota.interes)).toBeCloseTo(1085.71, 2);
    expect(num(r.metricas.composicionPrimeraCuota.capital)).toBeCloseTo(1073.52, 2);
  });

  it("Clase 2: P = 100 000, 16 % nominal cap. mensual, 6 meses → A = 17 453,03", () => {
    const r = unico({
      ...base,
      monto: 100000,
      tasa: { valor: 16, tipo: "Nominal", periodo: "Anual" },
      pagos: { cuotas: 6, frecuencia: "Mensual" },
    });
    expect(num(r.metricas.cuota)).toBeCloseTo(17453.03, 1);
    expect(num(r.metricas.interesTotal)).toBeCloseTo(4718.17, 0);
  });

  it("cuota constante: todas las cuotas regulares son iguales", () => {
    const r = unico(base);
    const cuotas = r.tabla.slice(0, -1).map((f) => num(f.cuota));
    cuotas.forEach((c) => expect(c).toBeCloseTo(cuotas[0], 2));
  });
});

describe("HU-07 · SAC (ejercicios del libro)", () => {
  const sac: Ejercicio = {
    ...base,
    monto: 15000,
    tasa: { valor: 19, tipo: "Nominal", periodo: "Anual" },
    pagos: { cuotas: 6, frecuencia: "Mensual" },
    sistema: "SAC",
  };

  it("Clase 3: k = 2 500 e interés total = 831,25", () => {
    const r = unico(sac);
    r.tabla.forEach((f) => expect(num(f.amortizacion)).toBeCloseTo(2500, 2));
    expect(num(r.metricas.interesTotal)).toBeCloseTo(831.25, 0);
  });

  it("la amortización es constante y el interés decrece", () => {
    const r = unico(sac);
    const intereses = r.tabla.map((f) => num(f.interes));
    for (let i = 1; i < intereses.length; i++) {
      expect(intereses[i]).toBeLessThan(intereses[i - 1]);
    }
  });
});

describe("HU-07 · Gracia", () => {
  const gracia: Ejercicio = {
    ...base,
    monto: 900,
    tasa: { valor: 1.5, tipo: "Efectiva", periodo: "Mensual" },
    pagos: { cuotas: 7, frecuencia: "Mensual" },
    gracia: 1,
  };

  it("Clase 6: en la gracia se paga solo interés I = 13,50 y el saldo no cambia", () => {
    const r = unico(gracia);
    expect(num(r.tabla[0].interes)).toBeCloseTo(13.5, 2);
    expect(num(r.tabla[0].amortizacion)).toBe(0);
    expect(r.tabla[0].saldoFinal).toBe(r.tabla[0].saldoInicial);
  });

  it("Clase 6: PRICE → A = 157,97 después de la gracia", () => {
    const r = unico(gracia);
    expect(num(r.tabla[1].cuota)).toBeCloseTo(157.97, 2);
  });

  it("Clase 6: SAC → interés total = 60,75", () => {
    const r = unico({ ...gracia, sistema: "SAC" });
    expect(num(r.metricas.interesTotal)).toBeCloseTo(60.75, 1);
  });

  it("Ej. 6 precargado: gracia 13,50, PRICE 157,97 y SAC 60,75", () => {
    const price = unico(gracia);
    const sac = unico({ ...gracia, sistema: "SAC" });

    expect(num(price.tabla[0].interes)).toBeCloseTo(13.5, 2);
    expect(num(price.tabla[1].cuota)).toBeCloseTo(157.97, 2);
    expect(num(sac.metricas.interesTotal)).toBeCloseTo(60.75, 2);
  });
});

describe("HU-07 · Conversión de tasas", () => {
  it("1,5 % mensual con cuotas mensuales se conserva sin distorsión", () => {
    const r = unico({
      ...base,
      tasa: { valor: 1.5, tipo: "Efectiva", periodo: "Mensual" },
      pagos: { cuotas: 12, frecuencia: "Mensual" },
    });
    expect(Number(r.metricas.tasaPeriodica)).toBeCloseTo(1.5, 6);
  });

  it("nominal 19 % cap. mensual → 1,5833 % mensual", () => {
    const r = unico({
      ...base,
      tasa: { valor: 19, tipo: "Nominal", periodo: "Anual" },
      pagos: { cuotas: 6, frecuencia: "Mensual" },
    });
    expect(Number(r.metricas.tasaPeriodica)).toBeCloseTo(1.583333, 4);
  });

  it("la misma tasa periódica se usa en PRICE y SAC cuando se elige Ambos", () => {
    const r = resolverEjercicio({ ...base, sistema: "Ambos" });
    if (r.sistema !== "Ambos") throw new Error("Se esperaba Ambos");
    expect(r.resultados[0].metricas.tasaPeriodica).toBe(r.resultados[1].metricas.tasaPeriodica);
  });
});

describe("HU-07 · Casos borde", () => {
  it("la tabla cierra con saldo final 0,00 en PRICE, SAC y con gracia", () => {
    for (const sistema of ["PRICE", "SAC"] as const) {
      for (const gracia of [0, 2]) {
        const r = unico({ ...base, sistema, gracia });
        expect(r.tabla.at(-1)!.saldoFinal).toBe("$ 0.00");
      }
    }
  });

  it("una sola cuota regular funciona", () => {
    const r = unico({ ...base, pagos: { cuotas: 1, frecuencia: "Semestral" } });
    expect(r.tabla).toHaveLength(1);
    expect(r.tabla[0].saldoFinal).toBe("$ 0.00");
  });

  it("tasa 0 % reparte el capital en partes iguales", () => {
    const r = unico({ ...base, tasa: { valor: 0, tipo: "Efectiva", periodo: "Anual" } });
    expect(num(r.metricas.cuota)).toBeCloseTo(1500, 2);
    expect(num(r.metricas.interesTotal)).toBe(0);
  });

  it("acepta montos decimales", () => {
    const r = unico({ ...base, monto: 1234.56 });
    expect(r.tabla.at(-1)!.saldoFinal).toBe("$ 0.00");
  });

  it("precio − cuota inicial − bono define el monto financiado", () => {
    const r = unico({ ...base, precio: 47900, cuotaInicial: 11975, bono: 2500 });
    expect(num(r.metricas.monto)).toBeCloseTo(33425, 2);
  });
});

describe("HU-07 · Entradas inválidas", () => {
  const invalidos: [string, unknown][] = [
    ["tasa negativa", { ...base, tasa: { ...base.tasa, valor: -1 } }],
    ["cuotas en cero", { ...base, pagos: { ...base.pagos, cuotas: 0 } }],
    ["cuotas negativas", { ...base, pagos: { ...base.pagos, cuotas: -3 } }],
    ["cuotas decimales", { ...base, pagos: { ...base.pagos, cuotas: 2.5 } }],
    ["gracia igual al total de cuotas", { ...base, gracia: 10 }],
    ["gracia mayor al total de cuotas", { ...base, gracia: 11 }],
    ["gracia negativa", { ...base, gracia: -1 }],
    ["monto en cero", { ...base, monto: 0 }],
    ["monto NaN", { ...base, monto: Number.NaN }],
    ["monto Infinity", { ...base, monto: Number.POSITIVE_INFINITY }],
    ["frecuencia no soportada", { ...base, pagos: { ...base.pagos, frecuencia: "Diaria" } }],
    ["tipo de tasa no soportado", { ...base, tasa: { ...base.tasa, tipo: "Continua" } }],
    ["cuota inicial que deja monto ≤ 0", { ...base, precio: 1000, cuotaInicial: 1000 }],
  ];

  it.each(invalidos)("rechaza: %s", (_nombre, entrada) => {
    expect(() => resolverEjercicio(entrada as Ejercicio)).toThrow();
  });
});

describe("HU-07 · Pasos", () => {
  it("cada paso trae fórmula, datos, reemplazo y resultado", () => {
    const r = unico(base);
    for (const paso of r.pasos) {
      expect(paso.formula.length).toBeGreaterThan(0);
      expect(paso.datos.length).toBeGreaterThan(0);
      expect(paso.reemplazo.length).toBeGreaterThan(0);
      expect(paso.resultado.length).toBeGreaterThan(0);
    }
  });
});
