import {
  Ejercicio,
  EjercicioSchema,
  ErrorResponse,
  ErrorResponseSchema,
} from "@amortizacion/contratos";

export type ValidacionInterpretacion =
  | { valida: true; ejercicio: Ejercicio }
  | { valida: false; error: ErrorResponse };

export function validarInterpretacionIA(salidaIA: unknown): ValidacionInterpretacion {
  const validacion = EjercicioSchema.safeParse(salidaIA);
  if (validacion.success) return { valida: true, ejercicio: validacion.data };

  return {
    valida: false,
    error: ErrorResponseSchema.parse({
      error: {
        codigo: "EJERCICIO_INVALIDO",
        mensaje: "La interpretación no contiene un ejercicio válido.",
        detalles: validacion.error.issues.map((incidencia) => ({
          campo: incidencia.path.join("."),
          mensaje: incidencia.message,
        })),
      },
    }),
  };
}