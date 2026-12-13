import { describe, expect, it } from "vitest";
import {
  EjercicioSchema,
  ErrorResponseSchema,
  EntradaInterpretacionSchema,
  ResultadoSchema,
} from "../src";

const ejercicioBase = {
  monto: 15000,
  tasa: { valor: 15, tipo: "Efectiva", periodo: "Anual" },
  pagos: { cuotas: 10, frecuencia: "Semestral" },
  sistema: "PRICE",
  gracia: 0,
};

describe("contratos compartidos", () => {
  it("valida ejercicios y normaliza supuestos ausentes", () => {
    expect(EjercicioSchema.parse(ejercicioBase).supuestos).toEqual([]);
  });

  it("acepta campos opcionales y conserva supuestos interpretados", () => {
    const ejercicio = EjercicioSchema.parse({
      ...ejercicioBase,
      precio: 18000,
      cuotaInicial: 2000,
      bono: 500,
      supuestos: ["Las cuotas son iguales."],
    });

    expect(ejercicio).toMatchObject({
      precio: 18000,
      cuotaInicial: 2000,
      bono: 500,
      supuestos: ["Las cuotas son iguales."],
    });
  });

  it("rechaza tasas negativas, campos obligatorios ausentes y tipos incorrectos", () => {
    expect(EjercicioSchema.safeParse({
      ...ejercicioBase,
      tasa: { valor: -1, tipo: "Efectiva", periodo: "Anual" },
    }).success).toBe(false);
    expect(EjercicioSchema.safeParse({ ...ejercicioBase, pagos: { frecuencia: "Semestral" } }).success).toBe(false);
    expect(EjercicioSchema.safeParse({ ...ejercicioBase, monto: "15000" }).success).toBe(false);
  });

  it("serializa errores con código y mensaje estructurados", () => {
    expect(ErrorResponseSchema.parse({
      error: {
        codigo: "EJERCICIO_INVALIDO",
        mensaje: "Revisa los datos.",
        detalles: [{ campo: "tasa.valor", mensaje: "La tasa no puede ser negativa." }],
      },
    }).error.codigo).toBe("EJERCICIO_INVALIDO");
  });

  it("acepta imágenes base64 bajo el límite y rechaza las que lo superan", () => {
    const prefijo = "data:image/png;base64,";
    const imagenDebajo = `${prefijo}${"A".repeat(1_999_999 - prefijo.length)}`;
    const imagenEncima = `${prefijo}${"A".repeat(2_000_001 - prefijo.length)}`;

    expect(EntradaInterpretacionSchema.safeParse({ imagen: imagenDebajo }).success).toBe(true);
    expect(EntradaInterpretacionSchema.safeParse({ imagen: imagenEncima }).success).toBe(false);
  });

  it("representa ambos sistemas con resultados identificables", () => {
    const resumenSistema = {
      sistema: "PRICE",
      metricas: {
        monto: "$ 100.00",
        cuota: "$ 10.00",
        tasaPeriodica: "1",
        interesTotal: "$ 20.00",
        totalPagado: "$ 120.00",
        composicionPrimeraCuota: { interes: "$ 1.00", capital: "$ 9.00" },
      },
      pasos: [{
        id: "cuota",
        titulo: "Cuota",
        formula: "A = P/n",
        datos: [],
        reemplazo: "A = 10",
        resultado: "$ 10.00",
      }],
      tabla: [{
        periodo: 1,
        saldoInicial: "$ 100.00",
        interes: "$ 1.00",
        amortizacion: "$ 9.00",
        cuota: "$ 10.00",
        saldoFinal: "$ 91.00",
      }],
      grafico: [{ periodo: 1, interes: 1, capital: 9 }],
    };

    const resultado = ResultadoSchema.parse({
      ejercicio: EjercicioSchema.parse({ ...ejercicioBase, sistema: "Ambos" }),
      sistema: "Ambos",
      resultados: [
        resumenSistema,
        { ...resumenSistema, sistema: "SAC" },
      ],
    });

    expect(resultado.sistema).toBe("Ambos");
    if (resultado.sistema === "Ambos") {
      expect(resultado.resultados.map((opcion) => opcion.sistema)).toEqual(["PRICE", "SAC"]);
    }
  });
});
