import { z } from "zod";

export const ErrorCodigoSchema = z.enum([
  "ENTRADA_INVALIDA",
  "EJERCICIO_INVALIDO",
  "CALCULO_FALLIDO",
  "IA_NO_DISPONIBLE",
  "INTERPRETACION_FALLIDA",
  "PRACTICA_FALLIDA",
  "ERROR_INTERNO",
  "FOTO_ILEGIBLE",
  "IA_NO_DISPONIBLE",
  "NO_ES_AMORTIZACION",
]);

export const DetalleErrorSchema = z.object({
  campo: z.string(),
  mensaje: z.string().min(1),
}).strict();

export const ErrorResponseSchema = z.object({
  error: z.object({
    codigo: ErrorCodigoSchema,
    mensaje: z.string().min(1),
    detalles: z.array(DetalleErrorSchema).optional(),
  }).strict(),
}).strict();

export type ErrorCodigo = z.infer<typeof ErrorCodigoSchema>;
export type DetalleError = z.infer<typeof DetalleErrorSchema>;
export type ErrorResponse = z.infer<typeof ErrorResponseSchema>;