import {
  Ejercicio,
  EjercicioSchema,
  ErrorResponseSchema,
  Resultado,
  ResultadoSchema,
} from "@amortizacion/contratos";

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