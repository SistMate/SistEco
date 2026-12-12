from math import isfinite

from .modelos import Prestamo


class ErrorValidacion(ValueError):
    """Dato inválido. `campo` dice cuál para que la interfaz pueda señalarlo."""

    def __init__(self, campo: str, mensaje: str):
        super().__init__(mensaje)
        self.campo = campo


def _entero(v: float) -> bool:
    return isfinite(v) and float(v).is_integer()


def _exige(campo: str, condicion: bool, mensaje: str) -> None:
    if not condicion:
        raise ErrorValidacion(campo, mensaje)


def validar(p: Prestamo) -> None:
    _exige("sistema", p.sistema in ("PRICE", "SAC"), "El sistema debe ser PRICE o SAC")
    _exige("monto", isfinite(p.monto) and p.monto > 0, "El monto debe ser mayor que 0")
    _exige("inicial_pct", isfinite(p.inicial_pct) and 0 <= p.inicial_pct < 100, "La cuota inicial debe estar entre 0 y 100 %")
    _exige("tasa_pct", isfinite(p.tasa_pct) and p.tasa_pct >= 0, "La tasa debe ser 0 o mayor")
    _exige("cuotas", _entero(p.cuotas) and p.cuotas > 0, "El número de cuotas debe ser un entero mayor que 0")
    _exige("gracia", _entero(p.gracia) and 0 <= p.gracia < p.cuotas, "Los períodos de gracia deben ser un entero menor que el total de cuotas")
    _exige("pagos_anio", _entero(p.pagos_anio) and p.pagos_anio > 0, "La frecuencia de pago no es válida")
    _exige("capitalizaciones_anio", _entero(p.capitalizaciones_anio) and p.capitalizaciones_anio > 0, "Las capitalizaciones por año no son válidas")
