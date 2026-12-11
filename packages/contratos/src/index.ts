export {
  EjercicioSchema,
  FrecuenciaSchema,
  SistemaAmortizacionSchema,
  TasaSchema,
  TipoTasaSchema,
  IncognitaSchema,
} from "./ejercicio.esquema.js";
export type {
  Ejercicio,
  Frecuencia,
  SistemaAmortizacion,
  Tasa,
  TipoTasa,
  Incognita,
} from "./ejercicio.esquema.js";

export {
  EntradaInterpretacionSchema,
  RespuestaInterpretacionSchema,
} from "./interpretacion.esquema.js";
export type {
  EntradaInterpretacion,
  RespuestaInterpretacion,
} from "./interpretacion.esquema.js";
export { EjercicioPracticaSchema, RespuestaPracticaSchema } from "./practica.esquema.js";
export type { EjercicioPractica, RespuestaPractica } from "./practica.esquema.js";

export {
  ResultadoSchema,
  ResultadoSistemaSchema,
  FilaAmortizacionSchema,
  PasoResultadoSchema,
  PuntoGraficoSchema,
  MetricasResultadoSchema,
} from "./resultado.esquema.js";
export type {
  Resultado,
  ResultadoSistema,
  FilaAmortizacion,
  PasoResultado,
  PuntoGrafico,
  MetricasResultado,
} from "./resultado.esquema.js";

export { ErrorResponseSchema, ErrorCodigoSchema, DetalleErrorSchema } from "./errores.esquema.js";
export type { ErrorResponse, ErrorCodigo, DetalleError } from "./errores.esquema.js";
