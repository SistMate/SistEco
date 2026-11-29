export {
  EjercicioSchema,
  FrecuenciaSchema,
  SistemaAmortizacionSchema,
  TasaSchema,
  TipoTasaSchema,
  IncognitaSchema,
} from "./ejercicio.esquema";
export type {
  Ejercicio,
  Frecuencia,
  SistemaAmortizacion,
  Tasa,
  TipoTasa,
  Incognita,
} from "./ejercicio.esquema";

export {
  ResultadoSchema,
  ResultadoSistemaSchema,
  FilaAmortizacionSchema,
  PasoResultadoSchema,
  PuntoGraficoSchema,
  MetricasResultadoSchema,
} from "./resultado.esquema";
export type {
  Resultado,
  ResultadoSistema,
  FilaAmortizacion,
  PasoResultado,
  PuntoGrafico,
  MetricasResultado,
} from "./resultado.esquema";

export { ErrorResponseSchema, ErrorCodigoSchema, DetalleErrorSchema } from "./errores.esquema";
export type { ErrorResponse, ErrorCodigo, DetalleError } from "./errores.esquema";
