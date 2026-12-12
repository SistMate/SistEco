from .modelos import Fila, Prestamo, Resultado
from .procedimiento import construir_pasos
from .tasas import tasa_por_periodo
from .validacion import validar


def calcular(p: Prestamo) -> Resultado:
    validar(p)
    n, gracia = int(p.cuotas), int(p.gracia)
    i = tasa_por_periodo(p.tipo_tasa, p.tasa_pct / 100, p.capitalizaciones_anio, p.pagos_anio)
    financiado = p.monto * (1 - p.inicial_pct / 100)
    k = n - gracia  # cuotas que sí amortizan
    cuota_price = financiado / k if i == 0 else financiado * i / (1 - (1 + i) ** -k)
    amort_sac = financiado / k

    filas: list[Fila] = []
    saldo = financiado
    for t in range(1, n + 1):
        interes = saldo * i
        en_gracia = t <= gracia
        if en_gracia:
            amortizacion = 0.0
        else:
            amortizacion = cuota_price - interes if p.sistema == "PRICE" else amort_sac
        if t == n:
            amortizacion = saldo  # absorbe el error de redondeo
        saldo = 0.0 if t == n else saldo - amortizacion
        filas.append(Fila(t, interes + amortizacion, interes, amortizacion, saldo, en_gracia))

    total_interes = sum(f.interes for f in filas)
    total_pagado = sum(f.cuota for f in filas)
    es_price = p.sistema == "PRICE"
    return Resultado(
        financiado=financiado,
        tasa_periodo=i,
        cuota_fija=cuota_price if es_price else None,
        filas=filas,
        total_interes=total_interes,
        total_pagado=total_pagado,
        pasos=construir_pasos(p, i, financiado, k, cuota_price if es_price else amort_sac, total_interes),
    )
