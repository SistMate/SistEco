import { Hono } from "hono";
import {
  EntradaInterpretacionSchema,
  ErrorCodigo,
  ErrorResponseSchema,
  EjercicioSchema,
  RespuestaInterpretacionSchema,
} from "@amortizacion/contratos";
import {
  obtenerInterpretacion,
  validarInterpretacionIA,
} from "../servicios/interpretarEjercicio";
import { ErrorProveedorIA } from "../ia/ProveedorIA";

export const interpretarRutas = new Hono();

interpretarRutas.post("/interpretar", async (contexto) => {
  const longitud = Number(contexto.req.header("content-length"));
  if (Number.isFinite(longitud) && longitud > 7_500_000) {
    return contexto.json(crearError("ENTRADA_INVALIDA", "La solicitud supera el tamaño máximo permitido."), 413);
  }

  let cuerpo: unknown;
  try {
    cuerpo = await contexto.req.json();
  } catch {
    return contexto.json(crearError("ENTRADA_INVALIDA", "El cuerpo de la solicitud debe contener JSON válido."), 400);
  }

  const entradaValidada = EntradaInterpretacionSchema.safeParse(cuerpo);
  if (!entradaValidada.success) {
    return contexto.json(ErrorResponseSchema.parse({
      error: {
        codigo: "ENTRADA_INVALIDA",
        mensaje: "Envía un texto o una imagen compatible para interpretar.",
        detalles: entradaValidada.error.issues.map((incidencia) => ({
          campo: incidencia.path.join("."),
          mensaje: incidencia.message,
        })),
      },
    }), 400);
  }

  try {
    const salidaIA = await obtenerInterpretacion(entradaValidada.data);
    const resultado = validarInterpretacionIA(salidaIA);
    if (!resultado.valida) return contexto.json(resultado.error, 422);

    if (resultado.estado === "aclaracion") {
      return contexto.json(RespuestaInterpretacionSchema.parse({
        estado: "aclaracion",
        pregunta: resultado.pregunta,
      }));
    }

    return contexto.json(RespuestaInterpretacionSchema.parse({
      estado: "completa",
      ejercicio: EjercicioSchema.parse(resultado.ejercicio),
    }));
  } catch (error) {
    if (error instanceof ErrorProveedorIA) {
      return contexto.json(crearError(error.codigo, error.message), error.status);
    }

    console.error("Falló la interpretación de un ejercicio.", error);
    return contexto.json(crearError("ERROR_INTERNO", "No fue posible interpretar el ejercicio."), 500);
  }
});

function crearError(
  codigo: ErrorCodigo,
  mensaje: string,
) {
  return ErrorResponseSchema.parse({ error: { codigo, mensaje } });
}