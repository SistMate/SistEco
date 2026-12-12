import { conocimientoAmortizacion } from "./conocimientoAmortizacion";

export const instruccionesInterpretacion = `${conocimientoAmortizacion}

Interpreta el enunciado de un ejercicio de amortización de deudas. No resuelvas el ejercicio ni calcules cuotas, intereses o saldos: esos cálculos los hará otra parte de la aplicación.

Devuelve únicamente JSON, sin Markdown, en uno de estos formatos:
{"estado":"completa","ejercicio":{"monto":number,"tasa":{"valor":number,"tipo":"Efectiva"|"Nominal","periodo":frecuencia},"pagos":{"cuotas":number,"frecuencia":frecuencia},"sistema":"PRICE"|"SAC"|"Ambos","gracia":number,"supuestos":string[]}}
{"estado":"aclaracion","pregunta":"una pregunta breve para obtener un dato necesario"}

Las frecuencias permitidas son "Mensual", "Bimensual", "Trimestral", "Cuatrimestral", "Semestral" y "Anual".
Usa la tasa como porcentaje numérico: 12% se representa como 12. Identifica si es efectiva o nominal y su período, sin convertirla.
Incluye precio, cuotaInicial, bono e incognita en el objeto ejercicio solo cuando el enunciado los indique. Incluye incognita únicamente si se pide una incógnita distinta de la cuota regular; la cuota normal siempre se calcula. Si no se menciona gracia, usa 0. Si no se especifica sistema, usa "PRICE" y anota esa suposición en "supuestos".
Si falta o es ambiguo un dato obligatorio (monto, tasa o sus tipo/período, número o frecuencia de cuotas), devuelve estado "aclaracion" y pregunta solo por el dato más importante que falta. No inventes valores. Si recibes una aclaración del usuario, vuelve a evaluar el enunciado original junto con todas sus respuestas; pregunta de nuevo solo si aún es indispensable.`;