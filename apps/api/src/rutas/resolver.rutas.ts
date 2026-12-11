import { Hono } from "hono";
import {
  ErrorResponseSchema,
  ResultadoSchema,
} from "@amortizacion/contratos";
import { resolverEjercicio } from "@amortizacion/motor-amortizacion";
import { validarEjercicio } from "../intermedios/validarDatos.js";
export const resolverRutas = new Hono();

resolverRutas.post("/resolver", async (contexto) => {
  let entrada: unknown;
  try {
    entrada = await contexto.req.json();
  } catch {
    return contexto.json(ErrorResponseSchema.parse({
      error: { codigo: "ENTRADA_INVALIDA", mensaje: "El cuerpo de la solicitud debe contener JSON válido." },
    }), 400);
  }

  const validacion = validarEjercicio(entrada);
  if (!validacion.success) {
    return contexto.json(ErrorResponseSchema.parse({
      error: {
        codigo: "EJERCICIO_INVALIDO",
        mensaje: "Revisa los datos del ejercicio.",
        detalles: validacion.error.issues.map((incidencia) => ({
          campo: incidencia.path.join("."),
          mensaje: incidencia.message,
        })),
      },
    }), 400);
  }

  try {
    const resultado = ResultadoSchema.parse(resolverEjercicio(validacion.data));
    return contexto.json(resultado);
  } catch (error) {
    console.error("Falló la resolución de un ejercicio.", error);
    return contexto.json(ErrorResponseSchema.parse({
      error: { codigo: "CALCULO_FALLIDO", mensaje: "No fue posible resolver el ejercicio." },
    }), 500);
  }
});