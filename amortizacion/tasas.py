from math import exp

from .validacion import ErrorValidacion


def tasa_por_periodo(tipo: str, valor: float, capitalizaciones_anio: int = 12, pagos_anio: int = 12) -> float:
    """Convierte cualquier tasa (decimal) a la tasa efectiva del período de pago."""
    m, p = capitalizaciones_anio, pagos_anio
    if tipo == "periodica":
        return valor
    if tipo == "efectiva_anual":
        return (1 + valor) ** (1 / p) - 1
    if tipo == "nominal":
        return (1 + valor / m) ** (m / p) - 1
    if tipo == "continua":
        return exp(valor / p) - 1
    raise ErrorValidacion("tipo_tasa", "Tipo de tasa no válido")
