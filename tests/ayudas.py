from amortizacion import Prestamo, calcular


def resolver(**datos):
    """Calcula un préstamo escribiendo solo los datos del enunciado."""
    return calcular(Prestamo(**datos))


def interes_sac(S: float, i: float, gracia: int, k: int) -> float:
    """Fórmula cerrada independiente del código: S · i · (gracia + (k + 1) / 2)."""
    return S * i * (gracia + (k + 1) / 2)
