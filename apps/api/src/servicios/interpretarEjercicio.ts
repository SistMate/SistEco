import {
  Ejercicio,
  EjercicioSchema,
  ErrorResponse,
  ErrorResponseSchema,
  RespuestaInterpretacionSchema,
} from "@amortizacion/contratos";

export type ValidacionInterpretacion =
  | { valida: true; estado: "completa"; ejercicio: Ejercicio }
  | { valida: true; estado: "aclaracion"; pregunta: string }
  | { valida: false; error: ErrorResponse };

export function validarInterpretacionIA(salidaIA: unknown): ValidacionInterpretacion {
  const respuesta = RespuestaInterpretacionSchema.safeParse(salidaIA);
  if (respuesta.success) {
    if (respuesta.data.estado === "aclaracion") {
      return { valida: true, estado: "aclaracion", pregunta: respuesta.data.pregunta };
    }
    return { valida: true, estado: "completa", ejercicio: respuesta.data.ejercicio };
  }

  const candidato = esObjeto(salidaIA) && salidaIA.estado === "completa"
    ? salidaIA.ejercicio
    : salidaIA;
  const ejercicio = EjercicioSchema.safeParse(candidato);
  if (ejercicio.success) {
    return { valida: true, estado: "completa", ejercicio: ejercicio.data };
  }

  return {
    valida: false,
    error: ErrorResponseSchema.parse({
      error: {
        codigo: "EJERCICIO_INVALIDO",
        mensaje: "La interpretación no contiene un ejercicio válido.",
        detalles: ejercicio.error.issues.map((incidencia) => ({
          campo: incidencia.path.join("."),
          mensaje: incidencia.message,
        })),
      },
    }),
  };
}

function esObjeto(valor: unknown): valor is Record<string, unknown> {
  return typeof valor === "object" && valor !== null && !Array.isArray(valor);
}
import type { EntradaInterpretacion } from "@amortizacion/contratos";
import { proveedorGemini } from "../ia/proveedorGemini";

export async function obtenerInterpretacion(entrada: EntradaInterpretacion): Promise<unknown> {
  return proveedorGemini.interpretar(entrada);
}