import { EjercicioSchema } from "@amortizacion/contratos";

export function validarEjercicio(entrada: unknown) {
  return EjercicioSchema.safeParse(entrada);
}