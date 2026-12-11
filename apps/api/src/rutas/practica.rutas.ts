import { Hono } from "hono";
import { ErrorResponseSchema, RespuestaPracticaSchema } from "@amortizacion/contratos";
import { ErrorProveedorIA } from "../ia/ProveedorIA";
import { generarEjerciciosPractica } from "../servicios/practica";

export const practicaRutas = new Hono();

practicaRutas.post("/practica", async (contexto) => {
  try {
    const ejercicios = await generarEjerciciosPractica();
    return contexto.json(RespuestaPracticaSchema.parse(ejercicios));
  } catch (error) {
    if (error instanceof ErrorProveedorIA) {
      return contexto.json(ErrorResponseSchema.parse({
        error: { codigo: error.codigo, mensaje: error.message },
      }), error.status);
    }

    console.error("Falló la generación de ejercicios de práctica.", error);
    return contexto.json(ErrorResponseSchema.parse({
      error: { codigo: "ERROR_INTERNO", mensaje: "No fue posible generar ejercicios de práctica." },
    }), 500);
  }
});
