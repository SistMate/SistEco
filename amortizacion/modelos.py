from dataclasses import dataclass, field


@dataclass(frozen=True)
class Prestamo:
    sistema: str  # "PRICE" o "SAC"
    monto: float
    tasa_pct: float
    cuotas: int  # total, incluye los períodos de gracia
    inicial_pct: float = 0.0
    tipo_tasa: str = "periodica"  # periodica | efectiva_anual | nominal | continua
    capitalizaciones_anio: int = 12  # solo para tasa nominal
    pagos_anio: int = 12
    gracia: int = 0


@dataclass(frozen=True)
class Fila:
    periodo: int
    cuota: float
    interes: float
    amortizacion: float
    saldo: float
    en_gracia: bool


@dataclass(frozen=True)
class Resultado:
    financiado: float
    tasa_periodo: float  # decimal
    cuota_fija: float | None  # solo en PRICE
    filas: list[Fila]
    total_interes: float
    total_pagado: float
    pasos: list[str] = field(default_factory=list)
