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