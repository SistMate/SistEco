import { z } from "zod";
import { EjercicioSchema } from "./ejercicio.esquema.js";

export const EjercicioPracticaSchema = z.object({
  enunciado: z.string().trim().min(20).max(700),
  ejercicio: EjercicioSchema,
}).strict();

export const RespuestaPracticaSchema = z.object({
  ejercicios: z.array(EjercicioPracticaSchema).length(3),
}).strict();

export type EjercicioPractica = z.infer<typeof EjercicioPracticaSchema>;
export type RespuestaPractica = z.infer<typeof RespuestaPracticaSchema>;
