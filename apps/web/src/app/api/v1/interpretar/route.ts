import { NextResponse } from "next/server";
import { ErrorCodigo, ErrorResponseSchema } from "@amortizacion/contratos";
import { INSTRUCCIONES_IA, leerRespuestaIA } from "./lecturaIA";

/**
 * POST /api/v1/interpretar
 * Recibe { texto } o { imagen: dataURL } y devuelve { ejercicio, confianza, enunciado }.
 * La IA solo lee: el ejercicio devuelto siempre pasa por EjercicioSchema y el estudiante
 * lo confirma en "Esto entendí" antes de que el motor calcule.
 * La clave GEMINI_API_KEY vive solo en el servidor (nunca con prefijo NEXT_PUBLIC_).
 */

const MAX_TEXTO = 5000;
const MAX_IMAGEN = 1_500_000; // ~1 MB en base64
const MODELO = process.env.GEMINI_MODEL ?? "gemini-2.5-flash-lite";

export async function POST(request: Request) {
  let cuerpo: { texto?: unknown; imagen?: unknown };
  try {
    cuerpo = await request.json();
  } catch {
    return error(400, "ENTRADA_INVALIDA", "El cuerpo de la solicitud debe contener JSON válido.");
  }

  const texto = typeof cuerpo.texto === "string" ? cuerpo.texto.trim() : "";
  const imagen = typeof cuerpo.imagen === "string" ? cuerpo.imagen : "";
  if (!texto && !imagen) return error(400, "ENTRADA_INVALIDA", "Envía el enunciado como texto o como foto.");
  if (texto.length > MAX_TEXTO) return error(400, "ENTRADA_INVALIDA", "El enunciado es demasiado largo.");

  let partes: object[];
  if (imagen) {
    const coincidencia = /^data:(image\/(?:jpeg|png|webp));base64,([\s\S]+)$/.exec(imagen);
    if (!coincidencia) return error(400, "ENTRADA_INVALIDA", "La imagen debe ser JPEG, PNG o WEBP.");
    if (imagen.length > MAX_IMAGEN) return error(400, "ENTRADA_INVALIDA", "La foto es demasiado pesada. Saca otra foto.");
    partes = [
      { text: "Lee el ejercicio de esta foto." },
      { inline_data: { mime_type: coincidencia[1], data: coincidencia[2] } },
    ];
  } else {
    partes = [{ text: `Enunciado:\n${texto}` }];
  }

  const clave = process.env.GEMINI_API_KEY;
  if (!clave) {
    return error(503, "IA_NO_DISPONIBLE", "La lectura automática no está disponible. Escribe el ejercicio o usa el formulario.");
  }

  let respuestaIA: Response;
  try {
    respuestaIA = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${MODELO}:generateContent`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": clave },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: INSTRUCCIONES_IA }] },
          contents: [{ role: "user", parts: partes }],
          generationConfig: { temperature: 0, responseMimeType: "application/json" },
        }),
        signal: AbortSignal.timeout(25_000),
      },
    );
  } catch {
    return error(503, "IA_NO_DISPONIBLE", "No pudimos contactar a la IA. Escribe el ejercicio o usa el formulario.");
  }

  if (respuestaIA.status === 429 || respuestaIA.status >= 500) {
    return error(503, "IA_NO_DISPONIBLE", "Se acabó la cuota de la IA por hoy. Escribe el ejercicio o usa el formulario.");
  }
  if (!respuestaIA.ok) {
    console.error("Gemini respondió con estado", respuestaIA.status);
    return error(502, "ERROR_INTERNO", "La IA no pudo procesar la solicitud.");
  }

  const datos = (await respuestaIA.json().catch(() => null)) as {
    candidates?: { content?: { parts?: { text?: string }[] } }[];
  } | null;
  const textoIA = datos?.candidates?.[0]?.content?.parts?.map((p) => p.text ?? "").join("") ?? "";
  const lectura = leerRespuestaIA(textoIA);

  if (!lectura.esAmortizacion) {
    return error(422, "NO_ES_AMORTIZACION", "Este ejercicio no es de amortización de deudas.");
  }
  if (!lectura.ejercicio) {
    if (lectura.detallesInvalidos.length > 0) {
      const cuerpoError = ErrorResponseSchema.parse({
        error: {
          codigo: "EJERCICIO_INVALIDO",
          mensaje: "No pudimos armar un ejercicio completo. Revisa los datos en el formulario.",
          detalles: lectura.detallesInvalidos,
        },
      });
      return NextResponse.json(cuerpoError, { status: 422 });
    }
    // Foto borrosa o respuesta que no se pudo leer.
    return error(422, imagen ? "FOTO_ILEGIBLE" : "EJERCICIO_INVALIDO", imagen ? "No se lee bien. Saca otra foto con más luz o escribe el ejercicio." : "No pudimos entender el enunciado. Revísalo o usa el formulario.");
  }

  return NextResponse.json({
    ejercicio: lectura.ejercicio,
    confianza: lectura.confianza,
    enunciado: texto || lectura.enunciado,
  });
}

function error(status: number, codigo: ErrorCodigo, mensaje: string) {
  return NextResponse.json(ErrorResponseSchema.parse({ error: { codigo, mensaje } }), { status });
}
