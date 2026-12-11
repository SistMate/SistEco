import { resolverEjercicio } from "@amortizacion/motor-amortizacion";
import {
  EjercicioSchema,
  RespuestaPracticaSchema,
  ResultadoSchema,
} from "@amortizacion/contratos";
import { ErrorProveedorIA } from "../ia/ProveedorIA";
import { proveedorGemini } from "../ia/proveedorGemini";

export async function generarEjerciciosPractica() {
  const salidaIA = await proveedorGemini.generarPractica();
  const validacion = RespuestaPracticaSchema.safeParse(salidaIA);
  if (!validacion.success) {
    console.error("AmortiCore devolvió ejercicios de práctica con formato inválido.", validacion.error.issues);
    throw new ErrorProveedorIA(
      "PRACTICA_FALLIDA",
      "AmortiCore no pudo generar tres ejercicios válidos. Inténtalo otra vez.",
      502,
    );
  }

  const respuesta = RespuestaPracticaSchema.parse({
    ejercicios: validacion.data.ejercicios.map((generado) => {
      const ejercicio = EjercicioSchema.parse(generado.ejercicio);
      try {
        ResultadoSchema.parse(resolverEjercicio(ejercicio));
      } catch (error) {
        console.error("El motor rechazó un ejercicio generado para práctica.", error);
        throw new ErrorProveedorIA(
          "PRACTICA_FALLIDA",
          "AmortiCore generó un ejercicio que el motor no puede resolver. Inténtalo otra vez.",
          502,
        );
      }
      return { enunciado: generado.enunciado, ejercicio };
    }),
  });

  return respuesta;
}
