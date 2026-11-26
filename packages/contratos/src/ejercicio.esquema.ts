import { z } from "zod";

export const FrecuenciaSchema = z.enum([
  "Mensual",
  "Bimensual",
  "Trimestral",
  "Cuatrimestral",
  "Semestral",
  "Anual",
]);

export const TipoTasaSchema = z.enum(["Efectiva", "Nominal"]);
export const SistemaAmortizacionSchema = z.enum(["PRICE", "SAC", "Ambos"]);

export const TasaSchema = z.object({
  valor: z.number().finite().min(0, "La tasa no puede ser negativa."),
  tipo: TipoTasaSchema,
  periodo: FrecuenciaSchema,
}).strict();

export const EjercicioSchema = z.object({
  monto: z.number().finite().positive("El monto debe ser mayor que cero."),
  tasa: TasaSchema,
  pagos: z.object({
    cuotas: z.number().int().positive("El número de cuotas debe ser un entero positivo."),
    frecuencia: FrecuenciaSchema,
  }).strict(),
  sistema: SistemaAmortizacionSchema,
  gracia: z.number().int().min(0, "Los períodos de gracia no pueden ser negativos."),
  supuestos: z.array(z.string().trim().min(1)).default([]),
  precio: z.number().finite().min(0).optional(),
  cuotaInicial: z.number().finite().min(0).optional(),
  bono: z.number().finite().min(0).optional(),
}).strict().superRefine((ejercicio, contexto) => {
  if (ejercicio.gracia > ejercicio.pagos.cuotas) {
    contexto.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["gracia"],
      message: "Los períodos de gracia no pueden superar el número de cuotas.",
    });
  }
});

export type Frecuencia = z.infer<typeof FrecuenciaSchema>;
export type TipoTasa = z.infer<typeof TipoTasaSchema>;
export type SistemaAmortizacion = z.infer<typeof SistemaAmortizacionSchema>;
export type Tasa = z.infer<typeof TasaSchema>;
export type Ejercicio = z.infer<typeof EjercicioSchema>;