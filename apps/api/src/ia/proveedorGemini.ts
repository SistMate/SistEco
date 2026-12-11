import type { EntradaInterpretacion } from "@amortizacion/contratos";
import { ErrorProveedorIA, type ProveedorIA } from "./ProveedorIA";
import { instruccionesInterpretacion } from "./instrucciones/amortizacion";
import { instruccionesPractica } from "./instrucciones/practica";

const modeloPredeterminado = "gemini-2.5-flash";
const tiempoMaximoMs = 30_000;

export const proveedorGemini: ProveedorIA = {
  async interpretar(entrada) {
    return omitirOpcionalesNulos(
      await solicitarJsonGemini(crearPartesSolicitud(entrada), "interpretacion"),
    );
  },
  async generarPractica() {
    return omitirOpcionalesNulos(
      await solicitarJsonGemini([{ text: instruccionesPractica }], "practica"),
    );
  },
};

type UsoGemini = "interpretacion" | "practica";
type ParteSolicitudGemini = { text: string } | { inlineData: { mimeType: string; data: string } };

async function solicitarJsonGemini(partes: ParteSolicitudGemini[], uso: UsoGemini): Promise<unknown> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new ErrorProveedorIA(
      "IA_NO_DISPONIBLE",
      "Nuestro asistente virtual AmortiCore no está configurado. Puedes completar el formulario manualmente.",
      503,
    );
  }

  const modelo = process.env.GEMINI_MODEL?.trim() || modeloPredeterminado;
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(modelo)}:generateContent`;

  let respuesta: Response;
  try {
    respuesta = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": apiKey,
      },
      body: JSON.stringify({
        contents: [{ parts: partes }],
        generationConfig: {
          responseMimeType: "application/json",
          temperature: uso === "practica" ? 0.7 : 0.1,
        },
      }),
      signal: AbortSignal.timeout(tiempoMaximoMs),
    });
  } catch (error) {
    console.error("No se pudo contactar el proveedor de IA de AmortiCore.", error);
    throw new ErrorProveedorIA(
      "IA_NO_DISPONIBLE",
      "No se pudo conectar con AmortiCore. Inténtalo de nuevo o completa el formulario manualmente.",
      503,
    );
  }

  if (!respuesta.ok) {
    console.error(`El proveedor de IA de AmortiCore respondió con estado HTTP ${respuesta.status}.`);
    throw new ErrorProveedorIA(
      "IA_NO_DISPONIBLE",
      "AmortiCore no está disponible en este momento. Inténtalo de nuevo o completa el formulario manualmente.",
      503,
    );
  }

  let cuerpo: unknown;
  try {
    cuerpo = await respuesta.json();
  } catch (error) {
    console.error("AmortiCore devolvió una respuesta que no es JSON válido.", error);
    throw new ErrorProveedorIA(
      codigoErrorFormato(uso),
      "AmortiCore devolvió una respuesta que no se pudo interpretar.",
      502,
    );
  }

  const texto = extraerTexto(cuerpo, uso);
  try {
    const resultado: unknown = JSON.parse(texto);
    return resultado;
  } catch {
    throw new ErrorProveedorIA(
      codigoErrorFormato(uso),
      uso === "practica"
        ? "AmortiCore no devolvió los ejercicios en un formato válido."
        : "AmortiCore no devolvió los datos del ejercicio en un formato válido.",
      502,
    );
  }
}

function codigoErrorFormato(uso: UsoGemini): "INTERPRETACION_FALLIDA" | "PRACTICA_FALLIDA" {
  return uso === "practica" ? "PRACTICA_FALLIDA" : "INTERPRETACION_FALLIDA";
}

function crearPartesSolicitud(entrada: EntradaInterpretacion) {
  const textoAclaracion = entrada.aclaracion
    ? `\n\nAclaración del usuario: ${entrada.aclaracion}`
    : "";
  if ("texto" in entrada) {
    return [{ text: `${instruccionesInterpretacion}\n\nEnunciado:\n${entrada.texto}${textoAclaracion}` }];
  }

  const coincidencia = /^data:(image\/(?:jpeg|png|webp));base64,(.+)$/.exec(entrada.imagen);
  if (!coincidencia) {
    throw new ErrorProveedorIA(
      "INTERPRETACION_FALLIDA",
      "La imagen debe ser JPEG, PNG o WebP.",
      502,
    );
  }

  return [
    { text: `${instruccionesInterpretacion}${textoAclaracion}` },
    { inlineData: { mimeType: coincidencia[1], data: coincidencia[2] } },
  ];
}

function extraerTexto(respuesta: unknown, uso: UsoGemini): string {
  if (!esObjeto(respuesta) || !Array.isArray(respuesta.candidates)) {
    throw new ErrorProveedorIA(
      codigoErrorFormato(uso),
      uso === "practica" ? "AmortiCore no devolvió ejercicios." : "AmortiCore no devolvió una interpretación del ejercicio.",
      502,
    );
  }

  const candidato = respuesta.candidates[0];
  if (!esObjeto(candidato) || !esObjeto(candidato.content) || !Array.isArray(candidato.content.parts)) {
    throw new ErrorProveedorIA(
      codigoErrorFormato(uso),
      uso === "practica" ? "AmortiCore no devolvió ejercicios." : "AmortiCore no devolvió una interpretación del ejercicio.",
      502,
    );
  }

  const texto = candidato.content.parts
    .filter(esObjeto)
    .map((parte) => parte.text)
    .filter((parte): parte is string => typeof parte === "string")
    .join("")
    .trim();

  if (!texto) {
    throw new ErrorProveedorIA(
      codigoErrorFormato(uso),
      uso === "practica"
        ? "AmortiCore no pudo generar ejercicios de práctica."
        : "AmortiCore no pudo leer los datos del ejercicio. Prueba con otra imagen o completa el formulario manualmente.",
      502,
    );
  }

  return texto;
}

function omitirOpcionalesNulos(interpretacion: unknown): unknown {
  if (!esObjeto(interpretacion)) return interpretacion;

  if (Array.isArray(interpretacion.ejercicios)) {
    return {
      ...interpretacion,
      ejercicios: interpretacion.ejercicios.map((ejercicio) => {
        if (!esObjeto(ejercicio) || !esObjeto(ejercicio.ejercicio)) return ejercicio;
        return { ...ejercicio, ejercicio: limpiarCamposOpcionales(ejercicio.ejercicio) };
      }),
    };
  }

  if (interpretacion.estado === "completa" && esObjeto(interpretacion.ejercicio)) {
    return { ...interpretacion, ejercicio: limpiarCamposOpcionales(interpretacion.ejercicio) };
  }

  return limpiarCamposOpcionales(interpretacion);
}

function limpiarCamposOpcionales(ejercicio: Record<string, unknown>): Record<string, unknown> {
  const normalizada = { ...ejercicio };
  for (const campo of ["precio", "cuotaInicial", "bono", "incognita"]) {
    if (normalizada[campo] === null) delete normalizada[campo];
  }
  if (normalizada.incognita === "cuota") delete normalizada.incognita;
  return normalizada;
}

function esObjeto(valor: unknown): valor is Record<string, unknown> {
  return typeof valor === "object" && valor !== null && !Array.isArray(valor);
}