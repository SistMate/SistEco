"""Lee los datos del formulario (texto) y los convierte en un Prestamo."""
from amortizacion import ErrorValidacion, Prestamo

FRECUENCIAS = [(12, "Mensual"), (6, "Bimestral"), (4, "Trimestral"), (3, "Cuatrimestral"), (2, "Semestral"), (1, "Anual")]
TIPOS_TASA = [
    ("periodica", "Efectiva del período de pago"),
    ("efectiva_anual", "Efectiva anual"),
    ("nominal", "Nominal anual capitalizable"),
    ("continua", "Nominal anual convertible continuamente"),
]


def valores_por_defecto() -> dict[str, str]:
    return {"sistema": "PRICE", "monto": "", "inicial_pct": "0", "tasa_pct": "", "tipo_tasa": "periodica",
            "capitalizaciones_anio": "12", "pagos_anio": "12", "cuotas": "", "gracia": "0"}


def _numero(datos, campo: str, obligatorio: bool = True, defecto: float = 0):
    """Acepta coma o punto decimal. Devuelve int si el número es entero."""
    texto = (datos.get(campo) or "").strip().replace(",", ".")
    if texto == "":
        if obligatorio:
            raise ErrorValidacion(campo, "Completa este dato")
        return defecto
    try:
        valor = float(texto)
    except ValueError:
        raise ErrorValidacion(campo, "Escribe un número válido") from None
    return int(valor) if valor.is_integer() else valor


def leer_prestamo(datos) -> Prestamo:
    monto = _numero(datos, "monto")
    inicial = _numero(datos, "inicial_pct", obligatorio=False)
    tasa = _numero(datos, "tasa_pct")
    cuotas = _numero(datos, "cuotas")
    gracia = _numero(datos, "gracia", obligatorio=False)
    return Prestamo(
        sistema=datos.get("sistema", "PRICE"), monto=monto, tasa_pct=tasa, cuotas=cuotas, inicial_pct=inicial,
        tipo_tasa=datos.get("tipo_tasa", "periodica"),
        capitalizaciones_anio=_numero(datos, "capitalizaciones_anio", obligatorio=False, defecto=12),
        pagos_anio=_numero(datos, "pagos_anio", obligatorio=False, defecto=12), gracia=gracia,
    )
