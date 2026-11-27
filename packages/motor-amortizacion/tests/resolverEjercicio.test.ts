import { describe, expect, it } from "vitest";
import { Ejercicio } from "@amortizacion/contratos";
import { resolverEjercicio } from "../src/resolverEjercicio";

const ejercicioBase: Ejercicio = {
  monto: 15000,
  tasa: { valor: 15, tipo: "Efectiva", periodo: "Anual" },
  pagos: { cuotas: 10, frecuencia: "Semestral" },
  sistema: "PRICE",
  gracia: 0,
  supuestos: [],
};

describe("resolverEjercicio", () => {
  it("genera una tasa efectiva semestral y una tabla validable", () => {
    const resultado = resolverEjercicio(ejercicioBase);

    expect(resultado.sistema).toBe("PRICE");
    if (resultado.sistema === "PRICE") {
      expect(Number(resultado.metricas.tasaPeriodica)).toBeCloseTo(7.2381, 4);
      expect(resultado.tabla).toHaveLength(10);
      expect(resultado.tabla[9].saldoFinal).toBe("$ 0.00");
      expect(resultado.tabla[0]).toHaveProperty("saldoInicial");
      expect(resultado.tabla[0]).toHaveProperty("interes");
      expect(resultado.tabla[0]).toHaveProperty("amortizacion");
      expect(resultado.tabla[0]).toHaveProperty("cuota");
      expect(resultado.tabla[0]).toHaveProperty("saldoFinal");
      expect(resultado.grafico).toHaveLength(10);
    }
  });

  it("devuelve ambos sistemas sin mezclar sus tablas", () => {
    const resultado = resolverEjercicio({ ...ejercicioBase, sistema: "Ambos" });

    expect(resultado.sistema).toBe("Ambos");
    if (resultado.sistema === "Ambos") {
      expect(resultado.resultados.map((sistema) => sistema.sistema)).toEqual(["PRICE", "SAC"]);
      expect(resultado.resultados[0].tabla).not.toEqual(resultado.resultados[1].tabla);
    }
  });

  it("aplica períodos de gracia sin amortizar capital durante ellos", () => {
    const resultado = resolverEjercicio({ ...ejercicioBase, gracia: 2, sistema: "SAC" });

    if (resultado.sistema === "SAC") {
      expect(resultado.tabla[0].amortizacion).toBe("$ 0.00");
      expect(resultado.tabla[0].cuota).not.toBe("$ 0.00");
      expect(resultado.tabla[1].amortizacion).toBe("$ 0.00");
      expect(resultado.tabla[2].amortizacion).not.toBe("$ 0.00");
      expect(resultado.tabla[9].saldoFinal).toBe("$ 0.00");
    }
  });

  it("calcula el monto efectivo desde precio, cuota inicial y bono", () => {
    const resultado = resolverEjercicio({
      ...ejercicioBase,
      monto: 15000,
      precio: 18000,
      cuotaInicial: 2000,
      bono: 500,
    });

    expect(resultado.sistema).not.toBe("Ambos");
    if (resultado.sistema !== "Ambos") {
      expect(resultado.metricas.monto).toBe("$ 15500.00");
    }
  });

  it("incluye el desarrollo de una incógnita solicitada", () => {
    const resultado = resolverEjercicio({ ...ejercicioBase, incognita: "interesesTotales" });

    if (resultado.sistema !== "Ambos") {
      expect(resultado.pasos.some((paso) => paso.id === "incognita-interesesTotales")).toBe(true);
    }
  });

  it("conserva los datos opcionales y los supuestos en la respuesta", () => {
    const resultado = resolverEjercicio({
      ...ejercicioBase,
      precio: 18000,
      cuotaInicial: 2000,
      bono: 500,
      supuestos: ["Las cuotas son iguales."],
    });

    expect(resultado.ejercicio).toMatchObject({
      precio: 18000,
      cuotaInicial: 2000,
      bono: 500,
      supuestos: ["Las cuotas son iguales."],
    });
  });
});
