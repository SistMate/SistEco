import {
  EntradaInterpretacionSchema,
  Ejercicio,
  EjercicioSchema,
  ErrorResponseSchema,
  RespuestaInterpretacion as RespuestaInterpretacionApi,
  RespuestaInterpretacionSchema,
  RespuestaPractica,
  RespuestaPracticaSchema,
  Resultado,
  ResultadoSchema,
} from "@amortizacion/contratos";

export async function interpretarEjercicio(entrada: unknown): Promise<RespuestaInterpretacionApi> {
  const entradaValidada = EntradaInterpretacionSchema.parse(entrada);
  const respuesta = await fetch("/api/v1/interpretar", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(entradaValidada),
  });
  const cuerpo: unknown = await respuesta.json();

  if (!respuesta.ok) {
    const errorValidado = ErrorResponseSchema.safeParse(cuerpo);
    if (errorValidado.success) {
      const { mensaje, detalles } = errorValidado.data.error;
      const textoDetalles = detalles?.map((detalle) => `${detalle.campo}: ${detalle.mensaje}`).join("\n");
      throw new Error(textoDetalles ? `${mensaje}\n${textoDetalles}` : mensaje);
    }

    throw new Error(`La solicitud falló con el estado HTTP ${respuesta.status}.`);
  }

  return RespuestaInterpretacionSchema.parse(cuerpo);
}

export async function generarEjerciciosPractica(): Promise<RespuestaPractica> {
  const respuesta = await fetch("/api/v1/practica", { method: "POST" });
  const cuerpo: unknown = await respuesta.json();

  if (!respuesta.ok) {
    const errorValidado = ErrorResponseSchema.safeParse(cuerpo);
    if (errorValidado.success) throw new Error(errorValidado.data.error.mensaje);
    throw new Error(`La solicitud falló con el estado HTTP ${respuesta.status}.`);
  }

  return RespuestaPracticaSchema.parse(cuerpo);
}

export async function resolverEjercicio(ejercicio: Ejercicio): Promise<Resultado> {
  const entradaValidada = EjercicioSchema.parse(ejercicio);
  const respuesta = await fetch("/api/v1/resolver", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(entradaValidada),
  });
  const cuerpo: unknown = await respuesta.json();

  if (!respuesta.ok) {
    const errorValidado = ErrorResponseSchema.safeParse(cuerpo);
    if (errorValidado.success) {
      const { mensaje, detalles } = errorValidado.data.error;
      const textoDetalles = detalles?.map((detalle) => `${detalle.campo}: ${detalle.mensaje}`).join("\n");
      throw new Error(textoDetalles ? `${mensaje}\n${textoDetalles}` : mensaje);
    }

    throw new Error(`La solicitud falló con el estado HTTP ${respuesta.status}.`);
  }

  return ResultadoSchema.parse(cuerpo);
}

/* ---------- Interpretar (foto o texto) ---------- */

export class ErrorApi extends Error {
  constructor(public codigo: string, mensaje: string) {
    super(mensaje);
    this.name = "ErrorApi";
  }
}

export type EntradaInterpretacion = {
  texto: string;
  aclaracion?: string;
} | {
  imagen: string;
  aclaracion?: string;
};

/** La interpretación puede quedar completa o solicitar una aclaración. */
export async function interpretar(entrada: EntradaInterpretacion): Promise<RespuestaInterpretacionApi> {
  const entradaValidada = EntradaInterpretacionSchema.safeParse(entrada);
  if (!entradaValidada.success) {
    throw new ErrorApi("ENTRADA_INVALIDA", "El texto o la imagen no tiene un formato válido.");
  }

  let respuesta: Response;
  try {
    respuesta = await fetch("/api/v1/interpretar", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(entradaValidada.data),
    });
  } catch {
    throw new ErrorApi("SIN_CONEXION", "No hay conexión. Revisa tu internet o usa el formulario.");
  }

  const cuerpo: unknown = await respuesta.json().catch(() => null);

  if (!respuesta.ok) {
    const error = ErrorResponseSchema.safeParse(cuerpo);
    if (error.success) throw new ErrorApi(error.data.error.codigo, error.data.error.mensaje);
    throw new ErrorApi("ERROR_INTERNO", `La solicitud falló con el estado HTTP ${respuesta.status}.`);
  }

  const interpretacion = RespuestaInterpretacionSchema.safeParse(cuerpo);
  if (!interpretacion.success) {
    throw new ErrorApi("INTERPRETACION_FALLIDA", "La respuesta de la interpretación no es válida.");
  }
  return interpretacion.data;
}
