import { afterEach, describe, expect, it, vi } from "vitest";
import app from "../src";

const ejercicioInterpretado = {
  monto: 15000,
  tasa: { valor: 15, tipo: "Efectiva", periodo: "Anual" },
  pagos: { cuotas: 10, frecuencia: "Semestral" },
  sistema: "PRICE",
  gracia: 0,
  supuestos: [],
};

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("POST /api/v1/interpretar", () => {
  it("permite content-length hasta 2_100_000 y valida el cuerpo", async () => {
    const respuesta = await app.request("/api/v1/interpretar", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Content-Length": "2100000",
      },
      body: JSON.stringify({ desconocido: true }),
    });

    expect(respuesta.status).toBe(400);
    expect((await respuesta.json()).error.mensaje).toBe(
      "Envía un texto o una imagen compatible para interpretar.",
    );
  });

  it("rechaza content-length mayor a 2_100_000 con error estructurado", async () => {
    const respuesta = await app.request("/api/v1/interpretar", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Content-Length": "2100001",
      },
      body: JSON.stringify({ texto: "Ejercicio" }),
    });

    expect(respuesta.status).toBe(413);
    expect(await respuesta.json()).toEqual({
      error: {
        codigo: "ENTRADA_INVALIDA",
        mensaje: "La solicitud supera el tamaño máximo permitido.",
      },
    });
  });

  it("interpreta texto con Gemini y devuelve un ejercicio validado", async () => {
    vi.stubEnv("GEMINI_API_KEY", "test-key");
    const solicitudGemini = vi.fn().mockResolvedValue(new Response(JSON.stringify({
      candidates: [{
        content: {
          parts: [{
            text: JSON.stringify({
              ...ejercicioInterpretado,
              precio: null,
              cuotaInicial: null,
              bono: null,
              incognita: "cuota",
            }),
          }],
        },
      }],
    }), { status: 200, headers: { "Content-Type": "application/json" } }));
    vi.stubGlobal("fetch", solicitudGemini);

    const respuesta = await app.request("/api/v1/interpretar", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ texto: "Deuda de 15000 al 15% anual en 10 cuotas semestrales por PRICE" }),
    });

    expect(respuesta.status).toBe(200);
    const resultado = await respuesta.json();
    expect(resultado.estado).toBe("completa");
    expect(resultado.ejercicio).toMatchObject(ejercicioInterpretado);
    expect(resultado.ejercicio).not.toHaveProperty("precio");
    expect(resultado.ejercicio).not.toHaveProperty("incognita");
    expect(solicitudGemini).toHaveBeenCalledOnce();
  });

  it("pregunta por datos dudosos y usa la aclaración en el siguiente intento", async () => {
    vi.stubEnv("GEMINI_API_KEY", "test-key");
    const solicitudGemini = vi.fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({
        candidates: [{ content: { parts: [{ text: JSON.stringify({
          estado: "aclaracion",
          pregunta: "¿La tasa indicada es efectiva o nominal?",
        }) }] } }],
      }), { status: 200, headers: { "Content-Type": "application/json" } }))
      .mockResolvedValueOnce(new Response(JSON.stringify({
        candidates: [{ content: { parts: [{ text: JSON.stringify({
          estado: "completa",
          ejercicio: ejercicioInterpretado,
        }) }] } }],
      }), { status: 200, headers: { "Content-Type": "application/json" } }));
    vi.stubGlobal("fetch", solicitudGemini);
    const texto = "Préstamo de 15000 en 10 cuotas semestrales al 15% anual.";

    const primera = await app.request("/api/v1/interpretar", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ texto }),
    });
    const respuestaAclaracion = await primera.json();
    const segunda = await app.request("/api/v1/interpretar", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ texto, aclaracion: "Es efectiva.\nSe expresa anualmente." }),
    });
    const respuestaCompleta = await segunda.json();
    const opcionesSegundaSolicitud = solicitudGemini.mock.calls[1][1] as RequestInit;
    const cuerpoSegundaSolicitud = JSON.parse(String(opcionesSegundaSolicitud.body));

    expect(primera.status).toBe(200);
    expect(respuestaAclaracion).toEqual({
      estado: "aclaracion",
      pregunta: "¿La tasa indicada es efectiva o nominal?",
    });
    expect(segunda.status).toBe(200);
    expect(respuestaCompleta.estado).toBe("completa");
    expect(cuerpoSegundaSolicitud.contents[0].parts[0].text).toContain(
      "Aclaración del usuario: Es efectiva.\nSe expresa anualmente.",
    );
  });

  it("envía una imagen a Gemini como contenido inline", async () => {
    vi.stubEnv("GEMINI_API_KEY", "test-key");
    const solicitudGemini = vi.fn().mockResolvedValue(new Response(JSON.stringify({
      candidates: [{
        content: {
          parts: [{
            text: JSON.stringify({ estado: "completa", ejercicio: ejercicioInterpretado }),
          }],
        },
      }],
    }), { status: 200, headers: { "Content-Type": "application/json" } }));
    vi.stubGlobal("fetch", solicitudGemini);

    const respuesta = await app.request("/api/v1/interpretar", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ imagen: "data:image/png;base64,aGVsbG8=" }),
    });

    const opciones = solicitudGemini.mock.calls[0][1] as RequestInit;
    const cuerpoGemini = JSON.parse(String(opciones.body));
    expect(respuesta.status).toBe(200);
    expect(cuerpoGemini.contents[0].parts[1].inlineData).toEqual({
      mimeType: "image/png",
      data: "aGVsbG8=",
    });
    expect(cuerpoGemini.contents[0].parts[0].text).toContain(
      "CONOCIMIENTO EXPERTO DEL TEMA",
    );
    expect(cuerpoGemini.contents[0].parts[0].text).toContain(
      "Sistema SAC:",
    );
  });

  it("rechaza una interpretación de Gemini que no cumple el contrato", async () => {
    vi.stubEnv("GEMINI_API_KEY", "test-key");
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(JSON.stringify({
      candidates: [{ content: { parts: [{ text: JSON.stringify({ ...ejercicioInterpretado, monto: null }) }] } }],
    }), { status: 200, headers: { "Content-Type": "application/json" } })));

    const respuesta = await app.request("/api/v1/interpretar", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ texto: "Ejercicio incompleto" }),
    });

    expect(respuesta.status).toBe(422);
    expect((await respuesta.json()).error.codigo).toBe("EJERCICIO_INVALIDO");
  });

  it("informa cuando falta configurar la clave de Gemini", async () => {
    vi.stubEnv("GEMINI_API_KEY", "");

    const respuesta = await app.request("/api/v1/interpretar", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ texto: "Deuda de 15000 al 15% anual en 10 cuotas" }),
    });

    expect(respuesta.status).toBe(503);
    expect((await respuesta.json()).error.codigo).toBe("IA_NO_DISPONIBLE");
  });
});
