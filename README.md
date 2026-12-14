# Cuota Clara · Calculadora de amortización de deudas

Calculadora del tema **Amortización de deudas** (Unidad 5, Sistemas Económicos): sistema francés **PRICE** (cuota fija) y **SAC** (amortización constante), con cuota inicial, períodos de gracia y conversión de tasas (efectiva, nominal capitalizable y convertible continuamente). Hecha con Python y Flask.

## Cómo ejecutarlo
Este proyecto funciona únicamente de forma local, no está desplegado en un servidor.
Requisito: Python 3.10 o superior.

```bash
pip install -r requirements.txt
python app.py             # abre http://127.0.0.1:5000
python -m pytest          # pruebas automáticas
```

## Organización

```
app.py                  rutas de Flask (una sola página)
web/formulario.py       lee el formulario y lo convierte en un Prestamo
templates/              base.html e inicio.html (formulario, resultado y tabla)
static/                 estilo.css y formulario.js
amortizacion/           lógica 
  modelos · validacion · tasas · calculo · procedimiento · formato
tests/                  test_ejercicios_libro.py usamos los enunciados del libro
```


## Criterios del cálculo

- El **número de cuotas incluye los períodos de gracia** (7 meses con 1 de gracia = 6 cuotas que amortizan).
- En la gracia solo se pagan intereses; el saldo no baja.
- Con **cuota inicial**, solo se financia el saldo.
- Las tasas se convierten a la tasa efectiva del período de pago antes de calcular.
- Se acepta coma o punto como separador decimal.

## Tecnologías

- **Python 3.10+**: lenguaje de la lógica de cálculo.
- **Flask 3**: crea el servidor web y las rutas (calculadora y teoría).
- **Jinja2**: plantillas HTML (viene incluido con Flask).
- **HTML y CSS propios**: diseño en negro y rojo con menú lateral, sin Tailwind ni librerías de estilos.
- **JavaScript mínimo**: un solo archivo, `formulario.js`, que muestra u oculta los campos de tasa según el tipo elegido.
- **SVG**: la gráfica del saldo (la dibuja el servidor, sin librerías de gráficos) y la ilustración principal.
- **pytest**: 53 pruebas automáticas, entre ellas los ejercicios del libro.
- **pip y `requirements.txt`**: gestión de dependencias.

## Integrantes

- Lopez Mamani Israel Mark
- Mamani Quispe Guimer Delfin
- Huarachi Garcia Wilmar
- Vargas Vallejos Derick Lisander
- Zelaya Mauro Sebastian
- Huanca Colque Edwin