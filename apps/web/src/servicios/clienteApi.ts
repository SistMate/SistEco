import {
  EntradaInterpretacionSchema,
  Ejercicio,
  EjercicioSchema,
  ErrorResponseSchema,
  RespuestaInterpretacion,
  RespuestaInterpretacionSchema,
  RespuestaPractica,
  RespuestaPracticaSchema,
  Resultado,
  ResultadoSchema,
} from "@amortizacion/contratos";

export async function interpretarEjercicio(entrada: unknown): Promise<RespuestaInterpretacion> {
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

export type EntradaInterpretacion = { texto: string } | { imagen: string };

export type RespuestaInterpretacion = {
  ejercicio: Ejercicio;
  confianza: "alta" | "media" | "baja";
  enunciado: string | null;
};

/** La IA solo lee: devuelve un Ejercicio para que el estudiante lo confirme. */
export async function interpretar(entrada: EntradaInterpretacion): Promise<RespuestaInterpretacion> {
  let respuesta: Response;
  try {
    respuesta = await fetch("/api/v1/interpretar", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(entrada),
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

  const datos = cuerpo as { ejercicio?: unknown; confianza?: unknown; enunciado?: unknown } | null;
  const ejercicio = EjercicioSchema.safeParse(datos?.ejercicio);
  if (!ejercicio.success) {
    throw new ErrorApi("EJERCICIO_INVALIDO", "La respuesta de la interpretación no es válida.");
  }
  const confianza = datos?.confianza === "alta" || datos?.confianza === "baja" ? datos.confianza : "media";
  return {
    ejercicio: ejercicio.data,
    confianza,
    enunciado: typeof datos?.enunciado === "string" ? datos.enunciado : null,
  };
}
