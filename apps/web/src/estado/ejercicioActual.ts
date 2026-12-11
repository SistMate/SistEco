import {
  Ejercicio,
  EjercicioSchema,
  Resultado,
  ResultadoSchema,
} from "@amortizacion/contratos";

/**
 * Guarda el ejercicio entre pantallas (Ingresar → Esto entendí → Solución).
 * Usa sessionStorage: se borra al cerrar la pestaña y la foto nunca se guarda.
 * Las claves "ejercicio-amortizacion" y "resultado-amortizacion" son las mismas
 * que ya usa /resolver, así que "Editar datos" sigue funcionando.
 */

export type Confianza = "alta" | "media" | "baja";

export type EjercicioInterpretado = {
  ejercicio: Ejercicio;
  confianza: Confianza;
  /** Texto del enunciado (si vino de texto o la IA lo transcribió). */
  enunciado: string | null;
};

const CLAVE_INTERPRETACION = "ejercicio-interpretado";
const CLAVE_EJERCICIO = "ejercicio-amortizacion";
const CLAVE_RESULTADO = "resultado-amortizacion";
const CLAVE_ENUNCIADO = "enunciado-ejercicio";

function leer(clave: string): unknown {
  try {
    const texto = sessionStorage.getItem(clave);
    return texto ? JSON.parse(texto) : null;
  } catch {
    return null;
  }
}

export function guardarInterpretacion(interpretacion: EjercicioInterpretado): void {
  sessionStorage.setItem(CLAVE_INTERPRETACION, JSON.stringify(interpretacion));
  if (interpretacion.enunciado) sessionStorage.setItem(CLAVE_ENUNCIADO, interpretacion.enunciado);
  else sessionStorage.removeItem(CLAVE_ENUNCIADO);
  // Un ejercicio nuevo invalida la solución anterior.
  sessionStorage.removeItem(CLAVE_RESULTADO);
}

export function leerInterpretacion(): EjercicioInterpretado | null {
  const crudo = leer(CLAVE_INTERPRETACION) as Partial<EjercicioInterpretado> | null;
  if (!crudo) return null;
  const ejercicio = EjercicioSchema.safeParse(crudo.ejercicio);
  if (!ejercicio.success) return null;
  const confianza: Confianza =
    crudo.confianza === "alta" || crudo.confianza === "baja" ? crudo.confianza : "media";
  return {
    ejercicio: ejercicio.data,
    confianza,
    enunciado: typeof crudo.enunciado === "string" ? crudo.enunciado : null,
  };
}

export function guardarResolucion(ejercicio: Ejercicio, resultado: Resultado): void {
  sessionStorage.setItem(CLAVE_EJERCICIO, JSON.stringify(ejercicio));
  sessionStorage.setItem(CLAVE_RESULTADO, JSON.stringify(resultado));
}

export type Resolucion = {
  ejercicio: Ejercicio;
  resultado: Resultado;
  enunciado: string | null;
};

export function leerResolucion(): Resolucion | null {
  const resultado = ResultadoSchema.safeParse(leer(CLAVE_RESULTADO));
  if (!resultado.success) return null;
  const enunciado = sessionStorage.getItem(CLAVE_ENUNCIADO);
  return { ejercicio: resultado.data.ejercicio, resultado: resultado.data, enunciado };
}

/** "Nuevo": limpia todo el ejercicio actual. */
export function limpiarEjercicio(): void {
  [CLAVE_INTERPRETACION, CLAVE_EJERCICIO, CLAVE_RESULTADO, CLAVE_ENUNCIADO].forEach((clave) =>
    sessionStorage.removeItem(clave),
  );
}

/** "Editar datos": conserva el ejercicio y avisa a /resolver que lo cargue. */
export function marcarEdicion(): void {
  sessionStorage.setItem("editar-ejercicio", "true");
}
