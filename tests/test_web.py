"""Prueba la página con el cliente de pruebas de Flask (sin abrir navegador)."""
import pytest

from app import crear_app


@pytest.fixture()
def cliente():
    return crear_app().test_client()


def pagina(cliente, **datos) -> str:
    base = dict(sistema="PRICE", monto="", inicial_pct="0", tasa_pct="", tipo_tasa="periodica",
                capitalizaciones_anio="12", pagos_anio="12", cuotas="", gracia="0")
    return cliente.get("/", query_string={**base, **datos}).get_data(as_text=True)


def test_inicio_sin_datos_muestra_formulario_y_vista_previa(cliente):
    html = cliente.get("/").get_data(as_text=True)
    assert "Conoce tu cuota" in html and "ilustracion.svg" in html
    assert "Tabla de amortización" not in html


def test_ejercicio_1_en_pantalla(cliente):
    html = pagina(cliente, monto="15000", tasa_pct="15", tipo_tasa="efectiva_anual", pagos_anio="2", cuotas="10")
    assert "2.159,22" in html and "6.592,24" in html and "21.592,24" in html
    assert "ilustracion.svg" in html  # la ilustración no desaparece al calcular
    assert "Tabla de amortización" in html


def test_acepta_coma_decimal(cliente):
    html = pagina(cliente, monto="900", tasa_pct="1,5", cuotas="7", gracia="1")
    assert "157,97" in html and "(gracia)" in html and 'class="gracia"' in html


def test_sac_muestra_primera_cuota(cliente):
    html = pagina(cliente, sistema="SAC", monto="15000", tasa_pct="19", tipo_tasa="nominal", cuotas="6")
    assert "primera cuota" in html and 'value="SAC" checked' in html


def test_dato_faltante_marca_el_campo(cliente):
    html = pagina(cliente, monto="1000", cuotas="6")  # falta la tasa
    assert "Completa este dato" in html
    assert 'id="tasa_pct" name="tasa_pct" type="text" inputmode="decimal" value="" aria-invalid="true"' in html


def test_error_de_validacion_se_muestra(cliente):
    html = pagina(cliente, monto="1000", tasa_pct="5", cuotas="3", gracia="3")
    assert "gracia" in html and "role=\"alert\"" in html and "Tabla de amortización" not in html


def test_texto_no_numerico(cliente):
    assert "Escribe un número válido" in pagina(cliente, monto="abc", tasa_pct="5", cuotas="3")


def test_no_inyecta_html(cliente):
    html = pagina(cliente, monto='"><script>alert(1)</script>', tasa_pct="5", cuotas="3")
    assert "<script>alert(1)" not in html
