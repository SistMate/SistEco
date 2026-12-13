from amortizacion import formato_monto, formato_porcentaje


def test_monto_con_separadores_espanoles():
    assert formato_monto(1234567.8) == "1.234.567,80"
    assert formato_monto(0) == "0,00"


def test_porcentaje():
    assert formato_porcentaje(0.015) == "1,5 %"
