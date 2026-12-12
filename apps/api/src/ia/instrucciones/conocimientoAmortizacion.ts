export const conocimientoAmortizacion = `
CONOCIMIENTO EXPERTO DEL TEMA

Amortización de deuda: proceso de cancelar un préstamo mediante pagos periódicos.
En cada cuota:
- interés = saldo insoluto al inicio del período × tasa periódica
- cuota = interés + capital amortizado
- saldo final = saldo inicial − capital amortizado

Sistema PRICE o francés:
- Todas las cuotas ordinarias son iguales.
- Al inicio cada cuota tiene más interés y menos capital; después aumenta la proporción de capital.
- Es válido llamarlo "cuota fija", "sistema francés", "cuotas iguales" o "PRICE".

Sistema SAC:
- La amortización de capital por período es constante.
- El valor de cada cuota disminuye porque el interés se calcula sobre un saldo menor.
- Es válido llamarlo "amortización constante", "cuota decreciente", "cuotas rebajadas" o "sistema alemán".

Períodos de gracia:
- "gracia" significa que solo se pagan intereses y no se amortiza capital durante esos períodos.
- Los períodos de gracia deben ir al inicio y deben dejar al menos una cuota ordinaria después de ellos.
- No confundas una cuota que solo paga interés con una cuota ordinaria de amortización.
- Si no se indica explícitamente un período de gracia, usa 0.

Tasas:
- Una tasa efectiva expresa el interés efectivo dentro de su propio período.
- Una tasa nominal expresa una tasa anual o de otro período con capitalización indicada.
- Usa "valor" como porcentaje numérico: 12% → 12.
- Conserva el período declarado: Mensual, Bimensual, Trimestral, Cuatrimestral, Semestral o Anual.
- Si el enunciado dice "nominal capitalizable mensualmente", registra tipo Nominal y período Anual si es una tasa nominal anual.
- "Capitalizable mensualmente" puede indicar que el período de capitalización es mensual, pero la frecuencia de pago puede ser distinta.
- No conviertas ni cambies la tasa: solo debes identificar tipo, valor y período.
- Nunca pongas en el período de la tasa la frecuencia de pagos si el enunciado no la relaciona con ella.

Frecuencias de pago admitidas:
- Mensual, Bimensual, Trimestral, Cuatrimestral, Semestral y Anual.
- "12 cuotas semestrales" significa cuotas=12 y frecuencia=Semestral.
- "Pagos mensuales durante 4 años" significa 48 cuotas si no hay otra indicación.

Monto financiado:
- Si existen precio, cuota inicial y/o bono: monto financiado = precio − cuota inicial − bono.
- Deja "monto" como el monto financiado cuando el enunciado pide el préstamo efectivo.
- Conserva "precio", "cuotaInicial" y "bono" solo cuando se mencionan.
- Si solo se menciona préstamo, deuda o crédito, completa "monto" directamente.

Incógnitas admitidas:
- "cuota" es la regular y no debe incluirse como incognita.
- "interesesTotales" si se pide el interés total.
- "primerComposicion" si se pide la composición de la primera cuota.
- "totalPagado" si se pide el total pagado.
- "n" si se pide el número de cuotas o plazos.
- "tasa" si se pide la tasa.
- "monto" si se pide el monto financiado o principal.

Interpretación:
- Identifica primero monto/préstamo, tasa y tipo/período, número y frecuencia de cuotas, sistema y gracia.
- Si el enunciado compara dos sistemas, usa sistema "Ambos".
- Si no se especifica el sistema, usa "PRICE" y registra la suposición.
- Si el enunciado indica cuotas decrecientes o amortización constante, usa "SAC".
- Si indica cuotas iguales, usa "PRICE".
- No inventes datos. Si falta un dato obligatorio o la tasa efectiva/nominal es ambigua, haz una sola pregunta breve.
- Al recibir una aclaración, vuelve a leer el enunciado original y todas las aclaraciones.
`;
