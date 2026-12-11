import { z } from "zod";
import { EjercicioSchema } from "./ejercicio.esquema.js";

export const MetricasResultadoSchema = z.object({
  monto: z.string().min(1),
  cuota: z.string().min(1),
  tasaPeriodica: z.string().min(1),
  interesTotal: z.string().min(1),
  totalPagado: z.string().min(1),
  composicionPrimeraCuota: z.object({
    interes: z.string().min(1),
    capital: z.string().min(1),
  }).strict(),
}).strict();

export const PasoResultadoSchema = z.object({
  id: z.string().min(1),
  titulo: z.string().min(1),
  formula: z.string().min(1),
  datos: z.array(z.string()),
  reemplazo: z.string().min(1),
  resultado: z.string().min(1),
}).strict();

export const FilaAmortizacionSchema = z.object({
  periodo: z.number().int().positive(),
  saldoInicial: z.string().min(1),
  interes: z.string().min(1),
  amortizacion: z.string().min(1),
  cuota: z.string().min(1),
  saldoFinal: z.string().min(1),
}).strict();

export const PuntoGraficoSchema = z.object({
  periodo: z.number().int().positive(),
  interes: z.number().finite().nonnegative(),
  capital: z.number().finite().nonnegative(),
}).strict();

export const ResultadoSistemaSchema = z.object({
  sistema: z.enum(["PRICE", "SAC"]),
  metricas: MetricasResultadoSchema,
  pasos: z.array(PasoResultadoSchema).min(1),
  tabla: z.array(FilaAmortizacionSchema).min(1),
  grafico: z.array(PuntoGraficoSchema).min(1),
}).strict();

const ejercicioResultado = { ejercicio: EjercicioSchema };
const resultadoIndividual = ResultadoSistemaSchema.extend(ejercicioResultado);
const resultadoAmbos = z.object({
  ...ejercicioResultado,
  sistema: z.literal("Ambos"),
  resultados: z.tuple([ResultadoSistemaSchema, ResultadoSistemaSchema])
    .refine(
      ([primero, segundo]) => primero.sistema === "PRICE" && segundo.sistema === "SAC",
      "Los resultados de Ambos deben contener PRICE y SAC, en ese orden.",
    ),
}).strict();

export const ResultadoSchema = z.discriminatedUnion("sistema", [
  resultadoIndividual.extend({ sistema: z.literal("PRICE") }),
  resultadoIndividual.extend({ sistema: z.literal("SAC") }),
  resultadoAmbos,
]);

export type MetricasResultado = z.infer<typeof MetricasResultadoSchema>;
export type PasoResultado = z.infer<typeof PasoResultadoSchema>;
export type FilaAmortizacion = z.infer<typeof FilaAmortizacionSchema>;
export type PuntoGrafico = z.infer<typeof PuntoGraficoSchema>;
export type ResultadoSistema = z.infer<typeof ResultadoSistemaSchema>;
export type Resultado = z.infer<typeof ResultadoSchema>;