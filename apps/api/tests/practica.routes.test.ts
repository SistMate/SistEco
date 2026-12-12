import { afterEach, describe, expect, it, vi } from "vitest";
import app from "../src";

const ejercicios = [
  {
    enunciado: "Un préstamo de 10 000 se pagará en 12 cuotas mensuales por el sistema PRICE.",
    ejercicio: {
      monto: 10000,
      tasa: { valor: 12, tipo: "Efectiva", periodo: "Anual" },
      pagos: { cuotas: 12, frecuencia: "Mensual" },
      sistema: "PRICE",
      gracia: 0,
      supuestos: [],
    },
  },
  {
    enunciado: "Una deuda de 8 000 se amortiza en 8 pagos trimestrales con el sistema SAC.",
    ejercicio: {
      monto: 8000,
      tasa: { valor: 10, tipo: "Efectiva", periodo: "Anual" },
      pagos: { cuotas: 8, frecuencia: "Trimestral" },
      sistema: "SAC",
      gracia: 0,
      supuestos: [],
    },
  },
  {
    enunciado: "Financia 5 000 con 6 cuotas mensuales y compara los sistemas PRICE y SAC.",
    ejercicio: {
      monto: 5000,
      tasa: { valor: 9, tipo: "Nominal", periodo: "Anual" },
      pagos: { cuotas: 6, frecuencia: "Mensual" },
      sistema: "Ambos",
      gracia: 0,
      supuestos: [],
    },
  },
];

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("POST /api/v1/practica", () => {
  it("devuelve tres ejercicios validados y sin soluciones", async () => {
    vi.stubEnv("GEMINI_API_KEY", "test-key");
    const solicitudGemini = vi.fn().mockResolvedValue(new Response(JSON.stringify({
      candidates: [{ content: { parts: [{ text: JSON.stringify({ ejercicios }) }] } }],
    }), { status: 200, headers: { "Content-Type": "application/json" } }));
    vi.stubGlobal("fetch", solicitudGemini);

    const respuesta = await app.request("/api/v1/practica", { method: "POST" });
    const resultado = await respuesta.json();

    expect(respuesta.status).toBe(200);
    expect(resultado.ejercicios).toHaveLength(3);
    expect(resultado.ejercicios[0]).toMatchObject(ejercicios[0]);
    expect(resultado.ejercicios[0]).not.toHaveProperty("resultado");
    expect(solicitudGemini).toHaveBeenCalledOnce();
    const opcionesSolicitud = solicitudGemini.mock.calls[0][1] as RequestInit;
    const cuerpoSolicitud = JSON.parse(String(opcionesSolicitud.body));
    expect(cuerpoSolicitud.contents[0].parts[0].text).toContain(
      "CONOCIMIENTO EXPERTO DEL TEMA",
    );
    expect(cuerpoSolicitud.contents[0].parts[0].text).toContain(
      "Períodos de gracia:",
    );
  });

  it("rechaza si Gemini no genera exactamente tres ejercicios", async () => {
    vi.stubEnv("GEMINI_API_KEY", "test-key");
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(JSON.stringify({
      candidates: [{ content: { parts: [{ text: JSON.stringify({ ejercicios: ejercicios.slice(0, 2) }) }] } }],
    }), { status: 200, headers: { "Content-Type": "application/json" } })));

    const respuesta = await app.request("/api/v1/practica", { method: "POST" });

    expect(respuesta.status).toBe(502);
    expect((await respuesta.json()).error.codigo).toBe("PRACTICA_FALLIDA");
  });
});
