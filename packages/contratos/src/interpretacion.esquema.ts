import { z } from "zod";
import { EjercicioSchema } from "./ejercicio.esquema.js";

const imagenBase64 = /^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/;
const respuestaAclaracion = z.string().trim().min(1).max(3_002);

export const EntradaInterpretacionSchema = z.union([
  z.object({
    texto: z.string().trim().min(1, "Escribe el enunciado del ejercicio.").max(12_000),
    aclaracion: respuestaAclaracion.optional(),
  }).strict(),
  z.object({
    imagen: z.string()
      .max(2_000_000, "La imagen supera el tamaño máximo permitido.")
      .regex(imagenBase64, "La imagen debe ser JPEG, PNG o WebP en formato base64."),
    aclaracion: respuestaAclaracion.optional(),
  }).strict(),
]);

export const RespuestaInterpretacionSchema = z.discriminatedUnion("estado", [
  z.object({
    estado: z.literal("completa"),
    ejercicio: EjercicioSchema,
  }).strict(),
  z.object({
    estado: z.literal("aclaracion"),
    pregunta: z.string().trim().min(1).max(500),
  }).strict(),
]);

export type EntradaInterpretacion = z.infer<typeof EntradaInterpretacionSchema>;
export type RespuestaInterpretacion = z.infer<typeof RespuestaInterpretacionSchema>;
