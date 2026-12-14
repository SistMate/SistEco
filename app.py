from flask import Flask, render_template, request

from amortizacion import ErrorValidacion, Resultado, calcular, formato_monto, formato_porcentaje
from web.formulario import FRECUENCIAS, TIPOS_TASA, leer_prestamo, valores_por_defecto


def resumir(r: Resultado) -> dict:
    """Datos ya listos para mostrar en la tarjeta principal."""
    primera = next((f for f in r.filas if not f.en_gracia), r.filas[0])
    interes = 100 * r.total_interes / r.total_pagado if r.total_pagado else 0.0
    return {
        "titulo": "Tu cuota fija PRICE" if r.cuota_fija is not None else "Tu primera cuota con amortización (SAC)",
        "cuota": r.cuota_fija if r.cuota_fija is not None else primera.cuota,
        "pct_capital": f"{100 - interes:.1f}", "pct_interes": f"{interes:.1f}",
        "pct_capital_txt": f"{100 - interes:.1f}".replace(".", ","), "pct_interes_txt": f"{interes:.1f}".replace(".", ","),
    }


def crear_app() -> Flask:
    app = Flask(__name__)
    app.jinja_env.filters["monto"] = formato_monto
    app.jinja_env.filters["pct"] = formato_porcentaje

    @app.get("/")
    def inicio():
        valores, resultado, error = valores_por_defecto(), None, None
        if request.args:  # el formulario usa GET: el resultado se puede copiar como enlace
            valores.update(request.args.to_dict())
            try:
                resultado = calcular(leer_prestamo(request.args))
            except ErrorValidacion as falla:
                error = falla
        return render_template("inicio.html", valores=valores, resultado=resultado, error=error,
                               resumen=resumir(resultado) if resultado else None,
                               frecuencias=FRECUENCIAS, tipos=TIPOS_TASA)

    return app


app = crear_app()

if __name__ == "__main__":
    app.run(debug=True)
