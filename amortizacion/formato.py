def formato_monto(valor: float) -> str:
    """1234567.8 -> '1.234.567,80' (solo para mostrar)."""
    return f"{valor:,.2f}".replace(",", "X").replace(".", ",").replace("X", ".")


def formato_porcentaje(decimal: float) -> str:
    return f"{decimal * 100:.6f}".rstrip("0").rstrip(".").replace(".", ",") + " %"
