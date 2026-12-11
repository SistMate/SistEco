import type { EntradaInterpretacion } from "@amortizacion/contratos";

export interface ProveedorIA {
  interpretar(entrada: EntradaInterpretacion): Promise<unknown>;
  generarPractica(): Promise<unknown>;
}

export type CodigoErrorProveedorIA = "IA_NO_DISPONIBLE" | "INTERPRETACION_FALLIDA" | "PRACTICA_FALLIDA";

export class ErrorProveedorIA extends Error {
  constructor(
    readonly codigo: CodigoErrorProveedorIA,
    mensaje: string,
    readonly status: 502 | 503,
  ) {
    super(mensaje);
    this.name = "ErrorProveedorIA";
  }
}