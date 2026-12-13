import math

import pytest

from amortizacion import ErrorValidacion, tasa_por_periodo


def test_periodica_no_cambia():
    assert tasa_por_periodo("periodica", 0.015) == 0.015


def test_efectiva_anual_a_semestral():
    i = tasa_por_periodo("efectiva_anual", 0.15, pagos_anio=2)
    assert (1 + i) ** 2 == pytest.approx(1.15, abs=1e-12)


def test_nominal_con_misma_frecuencia_es_j_sobre_m():
    assert tasa_por_periodo("nominal", 0.16) == pytest.approx(0.16 / 12, abs=1e-12)


def test_nominal_trimestral_pagada_por_mes_mantiene_la_efectiva_anual():
    i = tasa_por_periodo("nominal", 0.12, capitalizaciones_anio=4, pagos_anio=12)
    assert (1 + i) ** 12 == pytest.approx(1.03**4, abs=1e-12)


def test_continua():
    i = tasa_por_periodo("continua", 0.10, pagos_anio=4)
    assert (1 + i) ** 4 == pytest.approx(math.exp(0.10), abs=1e-12)


def test_tipo_invalido():
    with pytest.raises(ErrorValidacion):
        tasa_por_periodo("rara", 0.1)
