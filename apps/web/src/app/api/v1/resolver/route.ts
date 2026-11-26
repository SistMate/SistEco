import { NextResponse } from "next/server";
import {
  EjercicioSchema,
  ErrorResponseSchema,
  ResultadoSchema,
} from "@amortizacion/contratos";
import { resolverEjercicio } from "@amortizacion/motor-amortizacion";

export async function POST(request: Request) {
  let entrada: unknown;
  try {
    entrada = await request.json();
  } catch {
    return respuestaError(400, "ENTRADA_INVALIDA", "El cuerpo de la solicitud debe contener JSON válido.");
  }

  const validacion = EjercicioSchema.safeParse(entrada);
  if (!validacion.success) {
    return NextResponse.json(ErrorResponseSchema.parse({
      error: {
        codigo: "EJERCICIO_INVALIDO",
        mensaje: "Revisa los datos del ejercicio.",
        detalles: validacion.error.issues.map((incidencia) => ({
          campo: incidencia.path.join("."),
          mensaje: incidencia.message,
        })),
      },
    }), { status: 400 });
  }

  try {
    const resultado = ResultadoSchema.parse(resolverEjercicio(validacion.data));
    return NextResponse.json(resultado);
  } catch (error) {
    console.error("Falló la resolución de un ejercicio.", error);
    return respuestaError(500, "CALCULO_FALLIDO", "No fue posible resolver el ejercicio con los datos proporcionados.");
  }
}

function respuestaError(status: number, codigo: "ENTRADA_INVALIDA" | "CALCULO_FALLIDO", mensaje: string) {
  const cuerpo = ErrorResponseSchema.parse({ error: { codigo, mensaje } });
  return NextResponse.json(cuerpo, { status });
}
