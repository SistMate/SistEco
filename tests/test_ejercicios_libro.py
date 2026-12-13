"""Ejercicios de la Unidad 5 (Amortización de deudas), con los datos de cada enunciado."""
import pytest

from .ayudas import interes_sac, resolver

CENT = dict(abs=0.006)  # coincidencia a 2 decimales


def test_ej1_price_15000_semestral():
    r = resolver(sistema="PRICE", monto=15000, tasa_pct=15, tipo_tasa="efectiva_anual", pagos_anio=2, cuotas=10)
    assert r.tasa_periodo == pytest.approx(0.0723805, abs=1e-7)  # a) tasa semestral
    assert r.cuota_fija == pytest.approx(2159.22, **CENT)  # b) cuota
    assert r.filas[0].interes == pytest.approx(1085.71, **CENT)  # c) interés 1.ª cuota
    assert r.filas[0].amortizacion == pytest.approx(1073.52, **CENT)  # c) capital 1.ª cuota
    assert r.total_interes == pytest.approx(6592.24, **CENT)  # d) interés total


def test_ej2_price_100000():
    r = resolver(sistema="PRICE", monto=100000, tasa_pct=16, tipo_tasa="nominal", cuotas=6)
    assert r.cuota_fija == pytest.approx(17453.03, **CENT)
    assert r.filas[-1].saldo == 0
    assert r.total_interes == pytest.approx(4718.17, **CENT)


def test_ej3_sac_15000():
    r = resolver(sistema="SAC", monto=15000, tasa_pct=19, tipo_tasa="nominal", cuotas=6)
    assert [f.amortizacion for f in r.filas] == [2500] * 6
    assert r.total_interes == pytest.approx(interes_sac(15000, 0.19 / 12, 0, 6))


def test_ej4_sac_7500():
    r = resolver(sistema="SAC", monto=7500, tasa_pct=15, tipo_tasa="nominal", cuotas=7)
    assert r.total_interes == pytest.approx(interes_sac(7500, 0.15 / 12, 0, 7))


def test_ej5_price_29000_semestral():
    r = resolver(sistema="PRICE", monto=29000, tasa_pct=15, tipo_tasa="efectiva_anual", pagos_anio=2, cuotas=12)
    assert r.total_interes == pytest.approx(15371.41, **CENT)


def test_ej6_gracia_900():
    price = resolver(sistema="PRICE", monto=900, tasa_pct=1.5, cuotas=7, gracia=1)
    assert price.filas[0].cuota == pytest.approx(13.5)  # en gracia solo se paga interés
    assert price.cuota_fija == pytest.approx(157.97, **CENT)
    assert price.total_interes == pytest.approx(61.34, **CENT)
    sac = resolver(sistema="SAC", monto=900, tasa_pct=1.5, cuotas=7, gracia=1)
    assert sac.filas[1].amortizacion == pytest.approx(150)
    assert sac.total_interes == pytest.approx(interes_sac(900, 0.015, 1, 6))


def test_ej7_gracia_4_anios():
    datos = dict(monto=1500000, tasa_pct=14, tipo_tasa="efectiva_anual", pagos_anio=1, cuotas=12, gracia=4)
    sac = resolver(sistema="SAC", **datos)
    assert sac.total_interes == pytest.approx(1785000)
    price = resolver(sistema="PRICE", **datos)
    assert all(f.cuota == pytest.approx(210000) for f in price.filas[:4])
    assert price.cuota_fija == pytest.approx(323355.04, **CENT)
    assert price.total_interes == pytest.approx(1926840.29, **CENT)


def test_practica6_1_sac_8_anios():
    r = resolver(sistema="SAC", monto=19700, tasa_pct=16, tipo_tasa="nominal", cuotas=96)
    assert r.total_interes == pytest.approx(interes_sac(19700, 0.16 / 12, 0, 96))


def test_practica6_3_suzuki_sac():
    datos = dict(sistema="SAC", monto=18200, inicial_pct=20, tasa_pct=8, tipo_tasa="efectiva_anual", pagos_anio=1, cuotas=7)
    assert resolver(**datos).total_interes == pytest.approx(interes_sac(14560, 0.08, 0, 7))
    assert resolver(**datos, gracia=1).total_interes == pytest.approx(interes_sac(14560, 0.08, 1, 6))


def test_examen_35000_dos_creditos():
    a = resolver(sistema="PRICE", monto=35000, inicial_pct=20, tasa_pct=10, tipo_tasa="continua", pagos_anio=4, cuotas=8)
    assert a.cuota_fija == pytest.approx(3910.33, **CENT)
    assert a.total_interes == pytest.approx(3282.68, **CENT)
    b = resolver(sistema="PRICE", monto=28000, tasa_pct=7, tipo_tasa="nominal", pagos_anio=2, cuotas=8, gracia=4)
    assert b.cuota_fija == pytest.approx(7632.34, **CENT)
    assert b.total_interes == pytest.approx(6506.99, **CENT)
