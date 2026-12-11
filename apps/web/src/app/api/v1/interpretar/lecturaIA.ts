import { Ejercicio, EjercicioSchema } from "@amortizacion/contratos";

/**
 * Lógica pura de la interpretación (sin red): prompt y lectura de la respuesta de la IA.
 * Regla del proyecto: la IA solo LEE el enunciado; nunca calcula.
 */

export const INSTRUCCIONES_IA = `Eres un lector de ejercicios de amortización de deudas (Ingeniería Económica, Bolivia).
Tu único trabajo es EXTRAER los datos del enunciado. NO resuelvas nada y NO calcules nada.

Responde SOLO con un JSON con esta forma exacta:
{
  "legible": boolean,          // false si la foto está borrosa, cortada o no se puede leer
  "esAmortizacion": boolean,   // false si el texto no es un ejercicio de amortización de deudas
  "confianza": "alta" | "media" | "baja",
  "enunciado": string,         // transcripción del enunciado tal como se lee
  "supuestos": string[],       // cada cosa que tuviste que asumir, en español claro
  "ejercicio": {
    "monto": number,           // préstamo a financiar (sin símbolos ni separadores)
    "tasa": { "valor": number, "tipo": "Efectiva" | "Nominal", "periodo": "Mensual"|"Bimensual"|"Trimestral"|"Cuatrimestral"|"Semestral"|"Anual" },
    "pagos": { "cuotas": number, "frecuencia": "Mensual"|"Bimensual"|"Trimestral"|"Cuatrimestral"|"Semestral"|"Anual" },
    "sistema": "PRICE" | "SAC" | "Ambos",
    "gracia": number,          // períodos de gracia (0 si no hay)
    "precio"?: number, "cuotaInicial"?: number, "bono"?: number,
    "incognita"?: "interesesTotales" | "primerComposicion" | "totalPagado" | "n" | "tasa" | "monto"
  }
}

Reglas:
- La tasa va como porcentaje: "15 %" -> 15 (no 0.15).
- "Cuotas iguales" o "cuota fija" -> sistema "PRICE" y agrega el supuesto. "Amortización constante" -> "SAC". Si pide comparar -> "Ambos".
- Si el enunciado no dice si la tasa es efectiva o nominal, usa "Efectiva" y agrégalo en "supuestos".
- Si hay precio, cuota inicial o bono, llénalos y pon en "monto" el monto a financiar solo si el enunciado lo da; si no, usa el precio.
- Si no es legible o no es de amortización, deja "ejercicio" en null.
- No inventes datos que no estén en el enunciado.`;

export type LecturaIA = {
  legible: boolean;
  esAmortizacion: boolean;
  confianza: "alta" | "media" | "baja";
  enunciado: string | null;
  ejercicio: Ejercicio | null;
  detallesInvalidos: { campo: string; mensaje: string }[];
};

function extraerJson(texto: string): unknown {
  const limpio = texto.trim().replace(/^```(?:json)?\s*/i, "").replace(/```\s*$/, "").trim();
  return JSON.parse(limpio);
}

/** Convierte el texto que devolvió la IA en una lectura validada con los contratos. */
export function leerRespuestaIA(textoRespuesta: string): LecturaIA {
  let crudo: Record<string, unknown>;
  try {
    const parseado = extraerJson(textoRespuesta);
    if (typeof parseado !== "object" || parseado === null) throw new Error("no es un objeto");
    crudo = parseado as Record<string, unknown>;
  } catch {
    return { legible: false, esAmortizacion: true, confianza: "baja", enunciado: null, ejercicio: null, detallesInvalidos: [] };
  }

  const legible = crudo.legible !== false;
  const esAmortizacion = crudo.esAmortizacion !== false;
  const confianza = crudo.confianza === "alta" || crudo.confianza === "baja" ? crudo.confianza : "media";
  const enunciado = typeof crudo.enunciado === "string" && crudo.enunciado.trim() ? crudo.enunciado.trim() : null;

  if (!legible || !esAmortizacion || !crudo.ejercicio) {
    return { legible, esAmortizacion, confianza, enunciado, ejercicio: null, detallesInvalidos: [] };
  }

  const supuestosIA = Array.isArray(crudo.supuestos)
    ? crudo.supuestos.filter((s): s is string => typeof s === "string" && s.trim().length > 0)
    : [];
  const candidato = { ...(crudo.ejercicio as object), supuestos: supuestosIA };
  const validacion = EjercicioSchema.safeParse(candidato);

  if (!validacion.success) {
    return {
      legible,
      esAmortizacion,
      confianza: "baja",
      enunciado,
      ejercicio: null,
      detallesInvalidos: validacion.error.issues.map((i) => ({ campo: i.path.join("."), mensaje: i.message })),
    };
  }
  return { legible, esAmortizacion, confianza, enunciado, ejercicio: validacion.data, detallesInvalidos: [] };
}
