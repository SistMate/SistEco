from .formato import formato_monto as m
from .formato import formato_porcentaje as pct
from .modelos import Prestamo


def construir_pasos(p: Prestamo, i: float, financiado: float, k: int, valor: float, total_interes: float) -> list[str]:
    tasa = p.tasa_pct / 100
    formula = {
        "periodica": f"La tasa ya es la del período: i = {pct(i)}",
        "efectiva_anual": f"i = (1 + {tasa})^(1/{p.pagos_anio}) − 1 = {pct(i)}",
        "nominal": f"i = (1 + {tasa}/{p.capitalizaciones_anio})^({p.capitalizaciones_anio}/{p.pagos_anio}) − 1 = {pct(i)}",
        "continua": f"i = e^({tasa}/{p.pagos_anio}) − 1 = {pct(i)}",
    }[p.tipo_tasa]
    pasos = [
        f"Monto financiado: S = {m(p.monto)} × (1 − {p.inicial_pct / 100}) = {m(financiado)}",
        f"Tasa por período de pago: {formula}",
    ]
    if p.gracia > 0:
        pasos.append(f"Gracia: en los primeros {p.gracia} período(s) solo se pagan intereses. Quedan k = {p.cuotas} − {p.gracia} = {k} cuotas para amortizar.")
    if p.sistema == "PRICE":
        pasos.append(f"Cuota fija: R = S · i / [1 − (1 + i)^−k] = {m(valor)}")
        pasos.append("En cada período: interés = saldo anterior × i; amortización = R − interés.")
    else:
        pasos.append(f"Amortización constante: K = S / k = {m(valor)}")
        pasos.append("En cada período: interés = saldo anterior × i; cuota = K + interés.")
    pasos.append(f"Interés total pagado = {m(total_interes)}")
    return pasos
