"""Propiedades que cumple cualquier plan de amortización."""
import pytest

from amortizacion import ErrorValidacion

from .ayudas import resolver

CASOS = [
    dict(sistema="PRICE", monto=15000, tasa_pct=15, tipo_tasa="efectiva_anual", pagos_anio=2, cuotas=10),
    dict(sistema="SAC", monto=15000, tasa_pct=19, tipo_tasa="nominal", cuotas=6),
    dict(sistema="PRICE", monto=900, tasa_pct=1.5, cuotas=7, gracia=1),
    dict(sistema="SAC", monto=1500000, tasa_pct=14, tipo_tasa="efectiva_anual", pagos_anio=1, cuotas=12, gracia=4),
    dict(sistema="PRICE", monto=35000, inicial_pct=20, tasa_pct=10, tipo_tasa="continua", pagos_anio=4, cuotas=8),
    dict(sistema="PRICE", monto=1000, tasa_pct=0, cuotas=4, gracia=1),
]


@pytest.mark.parametrize("datos", CASOS)
def test_propiedades(datos):
    r = resolver(**datos)
    assert r.filas[-1].saldo == 0
    assert sum(f.amortizacion for f in r.filas) == pytest.approx(r.financiado)
    assert r.total_pagado == pytest.approx(r.financiado + r.total_interes)
    for f in r.filas:
        assert f.cuota == pytest.approx(f.interes + f.amortizacion)
        if f.en_gracia:
            assert f.amortizacion == 0 and f.saldo == pytest.approx(r.financiado)
    activas = [f for f in r.filas if not f.en_gracia]
    campo = "cuota" if datos["sistema"] == "PRICE" else "amortizacion"
    for f in activas:
        assert getattr(f, campo) == pytest.approx(getattr(activas[0], campo))


def test_price_devuelve_cuota_fija_y_sac_no():
    assert resolver(sistema="PRICE", monto=1000, tasa_pct=2, cuotas=4).cuota_fija is not None
    assert resolver(sistema="SAC", monto=1000, tasa_pct=2, cuotas=4).cuota_fija is None


def test_tasa_cero():
    assert resolver(sistema="PRICE", monto=1200, tasa_pct=0, cuotas=6).cuota_fija == 200


def test_incluye_procedimiento():
    assert len(resolver(sistema="SAC", monto=1000, tasa_pct=2, cuotas=4).pasos) > 3


BASE = dict(sistema="PRICE", monto=1000, tasa_pct=5, cuotas=6)


@pytest.mark.parametrize("campo,cambio", [
    ("monto", dict(monto=0)), ("monto", dict(monto=float("nan"))),
    ("tasa_pct", dict(tasa_pct=-1)), ("tasa_pct", dict(tasa_pct=float("nan"))),
    ("cuotas", dict(cuotas=2.5)), ("cuotas", dict(cuotas=0)),
    ("gracia", dict(gracia=6)), ("inicial_pct", dict(inicial_pct=100)),
    ("sistema", dict(sistema="XYZ")),
])
def test_validacion(campo, cambio):
    with pytest.raises(ErrorValidacion) as error:
        resolver(**{**BASE, **cambio})
    assert error.value.campo == campo
