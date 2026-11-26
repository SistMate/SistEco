import { describe, expect, it } from "vitest";
import app from "../src";
import { validarInterpretacionIA } from "../src/servicios/interpretarEjercicio";

const entradaValida = {
  monto: 15000,
  tasa: { valor: 15, tipo: "Efectiva", periodo: "Anual" },
  pagos: { cuotas: 10, frecuencia: "Semestral" },
  sistema: "PRICE",
  gracia: 0,
  supuestos: ["Las cuotas son iguales."],
};

describe("validarInterpretacionIA", () => {
  it("valida y conserva supuestos devueltos por la interpretación", () => {
    const resultado = validarInterpretacionIA(entradaValida);

    expect(resultado.valida).toBe(true);
    if (resultado.valida) expect(resultado.ejercicio.supuestos).toEqual(["Las cuotas son iguales."]);
  });

  it("convierte una interpretación inválida en un error estructurado", () => {
    const resultado = validarInterpretacionIA({ ...entradaValida, monto: "incorrecto" });

    expect(resultado.valida).toBe(false);
    if (!resultado.valida) expect(resultado.error.error.codigo).toBe("EJERCICIO_INVALIDO");
  });
});

describe("POST /api/v1/resolver", () => {
  it("devuelve un resultado con forma compartida", async () => {
    const respuesta = await app.request("/api/v1/resolver", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(entradaValida),
    });
    const resultado = await respuesta.json();

    expect(respuesta.status).toBe(200);
    expect(resultado.ejercicio.supuestos).toEqual(["Las cuotas son iguales."]);
    expect(resultado.tabla[0]).toHaveProperty("saldoInicial");
    expect(resultado.tabla[0]).toHaveProperty("interes");
    expect(resultado.tabla[0]).toHaveProperty("amortizacion");
    expect(resultado.tabla[0]).toHaveProperty("cuota");
    expect(resultado.tabla[0]).toHaveProperty("saldoFinal");
  });

  it("devuelve errores tipados cuando la entrada no es válida", async () => {
    const respuesta = await app.request("/api/v1/resolver", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...entradaValida, tasa: { ...entradaValida.tasa, valor: -2 } }),
    });
    const cuerpo = await respuesta.json();

    expect(respuesta.status).toBe(400);
    expect(cuerpo.error.codigo).toBe("EJERCICIO_INVALIDO");
    expect(cuerpo.error.detalles[0]).toMatchObject({
      campo: "tasa.valor",
    });
  });

  it("devuelve PRICE y SAC separados al solicitar Ambos", async () => {
    const respuesta = await app.request("/api/v1/resolver", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...entradaValida, sistema: "Ambos" }),
    });
    const cuerpo = await respuesta.json();

    expect(respuesta.status).toBe(200);
    expect(cuerpo.resultados.map((sistema: { sistema: string }) => sistema.sistema)).toEqual(["PRICE", "SAC"]);
  });
});
