import { conocimientoAmortizacion } from "./conocimientoAmortizacion";

export const instruccionesPractica = `${conocimientoAmortizacion}

Crea exactamente 3 ejercicios breves de práctica sobre amortización de deudas, en español.

Devuelve únicamente este JSON, sin Markdown:
{
  "ejercicios": [
    {
      "enunciado": "Texto del problema para el estudiante, sin solución",
      "ejercicio": {
        "monto": 10000,
        "tasa": { "valor": 12, "tipo": "Efectiva", "periodo": "Anual" },
        "pagos": { "cuotas": 12, "frecuencia": "Mensual" },
        "sistema": "PRICE",
        "gracia": 0,
        "supuestos": []
      }
    }
  ]
}

Genera situaciones distintas y datos completos: monto positivo, porcentaje de tasa, si es efectiva o nominal y su período, número y frecuencia de cuotas, sistema y gracia. Varía entre PRICE y SAC; puedes usar "Ambos" en uno. Mantén números realistas y deja al menos una cuota después de la gracia. No incluyas respuestas, cuotas calculadas, tablas ni campos de incógnita. Cada enunciado debe corresponder exactamente a los datos del ejercicio.`;
