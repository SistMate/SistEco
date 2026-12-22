# -*- coding: utf-8 -*-
"""Sis.Eco.-Proyecto_2P.ipynb

Original file is located at
    https://colab.research.google.com/drive/1S4QFJTSXIC-7D-ZSVtgZ8uRoIvpyijkb

#**ECONOSOLVE · Sistemas Económicos**
**Unidad 3 · Tasa de interés nominal, efectiva y capitalización continua**

**Grupo:** 14

**Integrantes:**
- Apaza Condori Jhon Alan
- Aguilar Sanabria Sarai Sunny
- Castro Rojas Leonel
- Delgado Caprirolo Danitza
- Bonifaz Villanueva Nicolas Alejandro
---

# 1 · Herramientas, períodos y validación de datos
"""

# ============================================================
# CELDA 1
# LIBRERÍAS, PERÍODOS Y VALIDACIÓN DE DATOS
# ============================================================

import math
import io
import base64
import html
import re
import sys
import subprocess
import os
import tempfile

from dataclasses import dataclass, field
from fractions import Fraction
from pathlib import Path
from functools import lru_cache
from importlib.metadata import version, PackageNotFoundError

os.environ["GRADIO_ANALYTICS_ENABLED"] = "False"

# ------------------------------------------------------------
# 1. Instalación de Gradio
# ------------------------------------------------------------

try:
    version_gradio = version("gradio")
except PackageNotFoundError:
    version_gradio = ""

if not version_gradio.startswith("6."):
    subprocess.check_call([
        sys.executable,
        "-m",
        "pip",
        "install",
        "-q",
        "gradio==6.9.0"
    ])

import gradio as gr
import numpy as np

from matplotlib.figure import Figure
from matplotlib.backends.backend_agg import FigureCanvasAgg
from matplotlib.ticker import FuncFormatter, MaxNLocator

print("ECONOSOLVE / Gradio", gr.__version__)

# ------------------------------------------------------------
# 2. Frecuencias de capitalización
# ------------------------------------------------------------

PERIODOS = {
    "anual": 1,
    "semestral": 2,
    "cuatrimestral": 3,
    "trimestral": 4,
    "bimestral": 6,
    "mensual": 12,
    "quincenal": 24,
    "semanal": 52,
    "diaria": 365
}

UNIDADES = {
    "anual": "años",
    "semestral": "semestres",
    "cuatrimestral": "cuatrimestres",
    "trimestral": "trimestres",
    "bimestral": "bimestres",
    "mensual": "meses",
    "quincenal": "quincenas",
    "semanal": "semanas",
    "diaria": "días"
}

TIPOS = (
    "Nominal",
    "Efectiva",
    "Continua"
)

# ------------------------------------------------------------
# 3. Validaciones generales
# ------------------------------------------------------------

def exigir(condicion, mensaje):

    if not condicion:
        raise ValueError(mensaje)


def numero(x, nombre="Valor"):

    if isinstance(x, (float, int)) and not isinstance(x, bool):

        exigir(
            math.isfinite(x),
            f"El valor de {nombre} debe ser finito."
        )

        return float(x)

    s = (
        str(x)
        .strip()
        .replace(" ", "")
        .replace("−", "-")
        .replace(",", ".")
    )

    exigir(
        re.fullmatch(r"[+-]?(?:\d+(?:\.\d*)?|\.\d+)", s),
        f"{nombre} debe ser un número. "
        "Usa coma o punto decimal, sin separar millares."
    )

    v = float(s)

    exigir(
        math.isfinite(v),
        f"Revisa el valor de {nombre}."
    )

    return v


# ------------------------------------------------------------
# 4. Manejo de períodos
# ------------------------------------------------------------

def frec(periodo, base=365):

    exigir(
        periodo in PERIODOS and base in (360, 365),
        "Revisa el período y la base de días."
    )

    if periodo == "diaria":
        return base

    return PERIODOS[periodo]


def razon(origen, destino, base=365):

    """
    Calcula la duración del período de destino
    dividida entre la duración del período de origen.
    """

    return Fraction(
        frec(origen, base),
        frec(destino, base)
    )


# ------------------------------------------------------------
# 5. Formato de números
# ------------------------------------------------------------

def formato(x, d=6, fijo=False):

    s = (
        f"{float(x):,.{d}f}"
        .replace(",", " ")
        .replace(".", ",")
    )

    if not fijo and d:
        s = s.rstrip("0").rstrip(",")

    return "0" if s == "-0" else s


def duracion(t, unidad):

    singular = {
        "anual": "año",
        "semestral": "semestre",
        "cuatrimestral": "cuatrimestre",
        "trimestral": "trimestre",
        "bimestral": "bimestre",
        "mensual": "mes",
        "quincenal": "quincena",
        "semanal": "semana",
        "diaria": "día"
    }

    nombre = singular[unidad] if t == 1 else UNIDADES[unidad]

    return formato(t) + " " + nombre


def tex(x):

    """
    Convierte números a formato matemático LaTeX.
    """

    if isinstance(x, Fraction) and x.denominator != 1:

        return (
            rf"\frac{{{x.numerator}}}"
            rf"{{{x.denominator}}}"
        )

    s = formato(x, 10)

    if float(x) != 0 and s == "0":

        a, b = f"{float(x):.6e}".split("e")

        return a + r"\times 10^{" + str(int(b)) + "}"

    return (
        s.replace(",", "{,}")
        .replace(" ", r"\,")
    )


def dinero(x):

    return "Bs " + formato(x, 2, True)


def porcentaje(x, d=6):

    return formato(100 * x, d) + " %"


# ------------------------------------------------------------
# 6. Estructura general de una solución
# ------------------------------------------------------------

@dataclass
class Solucion:

    titulo: str
    valor: float
    respuesta: str
    resumen: str

    pasos: list = field(default_factory=list)
    tablas: list = field(default_factory=list)
    graficas: list = field(default_factory=list)


# ------------------------------------------------------------
# 7. Factor de acumulación financiera
# ------------------------------------------------------------

def log_factor(
    tipo,
    tasa,
    origen,
    destino,
    cap="mensual",
    base=365
):

    exigir(
        tipo in TIPOS,
        "Selecciona una modalidad válida."
    )

    q = razon(origen, destino, base)

    # Capitalización continua
    if tipo == "Continua":
        return tasa * float(q)

    # Tasa nominal o efectiva
    if tipo == "Nominal":
        m = razon(cap, origen, base)
    else:
        m = 1

    exigir(
        m >= 1,
        "La capitalización no puede ser más larga "
        "que el período nominal."
    )

    exigir(
        1 + tasa / m > 0,
        "El factor de capitalización debe ser positivo."
    )

    return float(m * q) * math.log1p(tasa / m)


def factor(x):

    exigir(
        -700 < x < 700,
        "La combinación de tasa y tiempo "
        "excede el rango numérico."
    )

    return math.exp(x)


print("✓ Librerías cargadas correctamente.")
print("✓ Períodos financieros configurados.")
print("✓ Validaciones disponibles.")

"""## 2. Conversión de tasas

| Caso | Dato conocido | Incógnita | Ejemplo del capítulo |
|---|---|---|---|
| 1 | Nominal | Efectiva por capitalización | 18 % nominal anual con capitalización mensual → mensual |
| 2 | Nominal | Efectiva del período completo | 18 % nominal anual con capitalización mensual → anual |
| 3 | Nominal | Efectiva de otro período | 18 % nominal anual con capitalización mensual → trimestral |
| 4 | Continua | Efectiva del intervalo elegido | 24 % anual continuo → trimestral |
| 5 | Efectiva | Efectiva de mayor duración | 2 % mensual → anual |
| 6 | Efectiva | Efectiva de menor duración | 14 % anual → mensual |

La letra $m$ cuenta las capitalizaciones dentro del período nominal, $k$ las del período solicitado y $q$ representa la duración del destino dividida entre la del origen.

$$i_d=(1+r/m)^k-1 \qquad i_d=e^{rq}-1 \qquad i_d=(1+i_o)^q-1$$

# 2 · Logica de resolucion de los seis casos de conversión
"""

# ============================================================
# CELDA 2
# SEIS CASOS DE CONVERSIÓN DE TASAS
# ============================================================

CASOS = {
    1: "Nominal a efectiva por capitalización",
    2: "Nominal a efectiva del período completo",
    3: "Nominal a efectiva de otro período",
    4: "Continua a efectiva",
    5: "Efectiva de un período menor a uno mayor",
    6: "Efectiva de un período mayor a uno menor"
}

# ------------------------------------------------------------
# Ejemplos originales del documento
# ------------------------------------------------------------

EJEMPLOS = {
    1: ("18", "anual", "mensual", "mensual"),
    2: ("18", "anual", "mensual", "anual"),
    3: ("18", "anual", "mensual", "trimestral"),
    4: ("24", "anual", "mensual", "trimestral"),
    5: ("2", "mensual", "mensual", "anual"),
    6: ("14", "anual", "mensual", "mensual")
}


# ------------------------------------------------------------
# Conversión matemática general
# ------------------------------------------------------------

def paso_tasa(
    tipo,
    tasa,
    origen,
    destino,
    cap,
    base
):

    q = razon(origen, destino, base)

    # --------------------------------------------------------
    # TASA NOMINAL
    # --------------------------------------------------------

    if tipo == "Nominal":

        m = razon(cap, origen, base)

        k = m * q

        formula = (
            r"i_d=\left(1+\frac{r}{m}\right)^k-1"
        )

        sub = (
            rf"\left(1+\frac{{{tex(tasa)}}}"
            rf"{{{tex(m)}}}\right)^{{{tex(k)}}}-1"
        )

        detalle = (
            f"m = {m} capitalizaciones por período "
            f"de referencia y k = {k} por período de destino."
        )

    # --------------------------------------------------------
    # CAPITALIZACIÓN CONTINUA
    # --------------------------------------------------------

    elif tipo == "Continua":

        formula = r"i_d=e^{rq}-1"

        sub = (
            rf"e^{{({tex(tasa)})"
            rf"\cdot {tex(q)}}}-1"
        )

        detalle = (
            f"El período de destino representa {q} "
            "del período de la tasa continua."
        )

    # --------------------------------------------------------
    # TASA EFECTIVA
    # --------------------------------------------------------

    else:

        formula = r"i_d=(1+i_o)^q-1"

        sub = (
            rf"(1+({tex(tasa)}))"
            rf"^{{{tex(q)}}}-1"
        )

        detalle = (
            f"La relación entre el período {destino} "
            f"y el período {origen} es q = {q}."
        )

    L = log_factor(
        tipo,
        tasa,
        origen,
        destino,
        cap,
        base
    )

    factor(L)

    i = math.expm1(L)

    exigir(
        1 + i > 0 and math.isfinite(i * 100),
        "La tasa equivalente está fuera del rango de precisión."
    )

    sustitucion = (
        rf"i_d={sub}"
        rf"\approx {tex(i * 100)}\,\%"
    )

    return i, (
        detalle,
        formula,
        sustitucion
    )


# ------------------------------------------------------------
# Función principal para resolver los seis casos
# ------------------------------------------------------------

def convertir(
    caso,
    tasa_pct,
    origen,
    cap="mensual",
    destino="anual",
    base=365,
    capital="1",
    plazo="1",
    unidad="anual"
):

    exigir(
        caso in CASOS,
        "Selecciona un caso del 1 al 6."
    )

    # Identificación del tipo de tasa

    if caso <= 3:
        tipo = "Nominal"

    elif caso == 4:
        tipo = "Continua"

    else:
        tipo = "Efectiva"

    # Convertir porcentaje a decimal

    r = numero(tasa_pct, "Tasa") / 100

    # --------------------------------------------------------
    # Validaciones particulares de cada caso
    # --------------------------------------------------------

    if caso == 1:
        destino = cap

    if caso == 2:
        destino = origen

    q = razon(origen, destino, base)

    if caso == 3:

        exigir(
            destino not in (origen, cap),
            "Para ese destino utiliza el caso 1 o el caso 2."
        )

    if caso == 5:

        exigir(
            q > 1,
            "El caso 5 requiere un período de destino más largo."
        )

    if caso == 6:

        exigir(
            q < 1,
            "El caso 6 requiere un período de destino más corto."
        )

    # --------------------------------------------------------
    # Obtener la tasa efectiva equivalente
    # --------------------------------------------------------

    i, paso = paso_tasa(
        tipo,
        r,
        origen,
        destino,
        cap,
        base
    )

    nombre = (
        f"Tasa {tipo.lower()} {origen} "
        f"del {porcentaje(r)}"
    )

    if tipo == "Nominal":
        nombre += f" con capitalización {cap}"

    sol = Solucion(
        titulo=f"Caso {caso} · {CASOS[caso]}",
        valor=i,
        respuesta=f"{porcentaje(i)} efectiva {destino}",
        resumen=nombre + "."
    )

    # --------------------------------------------------------
    # PASO 1. Convertir la tasa a decimal
    # --------------------------------------------------------

    letra = "i_o" if tipo == "Efectiva" else "r"

    sol.pasos.append((

        "Pasa el porcentaje de entrada a decimal.",

        rf"{letra}=\frac{{p}}{{100}}",

        rf"{letra}=\frac{{{tex(100*r)}}}"
        rf"{{100}}={tex(r)}"

    ))

    # --------------------------------------------------------
    # PASO 2. Obtener la tasa periódica
    # --------------------------------------------------------

    if tipo == "Nominal":

        m = razon(cap, origen, base)

        sol.pasos.append((

            f"Calcula la tasa periódica con m = {m} "
            "capitalizaciones por período de referencia.",

            r"i_c=\frac{r}{m}",

            rf"i_c=\frac{{{tex(r)}}}"
            rf"{{{tex(m)}}}\approx {tex(r/m)}"

        ))

    # --------------------------------------------------------
    # PASO 3. Determinar el exponente
    # --------------------------------------------------------

    if caso in (2, 3):

        k = razon(cap, destino, base)

        sol.pasos.append((

            "Divide las capitalizaciones anuales "
            "entre los períodos de destino por año.",

            r"k=\frac{f_c}{f_d}",

            rf"k=\frac{{{frec(cap,base)}}}"
            rf"{{{frec(destino,base)}}}={tex(k)}"

        ))

    # --------------------------------------------------------
    # RESOLUCIÓN PARTICULAR DE CADA CASO
    # --------------------------------------------------------

    if caso == 2:

        sol.pasos.append((

            f"Acumula los intereses de las {m} "
            "capitalizaciones del período completo.",

            r"i_d=\left(1+\frac{r}{m}\right)^m-1",

            paso[2]

        ))

    elif caso == 3:

        sol.pasos.append((

            "Acumula la tasa periódica durante "
            "los intervalos calculados.",

            r"i_d=(1+i_c)^k-1",

            rf"i_d=(1+({tex(r/m)}))"
            rf"^{{{tex(k)}}}-1"
            rf"\approx {tex(100*i)}\,\%"

        ))

    elif caso != 1:

        # Casos 4, 5 y 6

        sol.pasos.append(paso)

    else:

        # Caso 1

        sol.pasos.append((

            "Expresa la tasa periódica en porcentaje.",

            r"p_c=100\,i_c",

            rf"100\cdot({tex(i)})"
            rf"\approx {tex(100*i)}\,\%"

        ))

    # --------------------------------------------------------
    # Aplicación financiera para generar gráficas
    # --------------------------------------------------------

    L = log_factor(
        tipo,
        r,
        origen,
        unidad,
        cap,
        base
    )

    p = numero(capital, "Capital")
    t = numero(plazo, "Plazo de ejemplo")

    exigir(
        p > 0 and t > 0,
        "El capital y el plazo deben ser positivos."
    )

    F = p * factor(L * t)

    exigir(
        math.isfinite(F),
        "El monto de ejemplo es demasiado grande."
    )

    n = float(
        razon(destino, unidad, base)
    ) * t

    sol.pasos.append((

        f"Aplicación ilustrativa con {dinero(p)} "
        f"durante {duracion(t, unidad)}. "
        f"Número de períodos de la tasa obtenida: {formato(n)}.",

        r"F=P(1+i_d)^n",

        rf"F\approx {tex(p)}"
        rf"(1+({tex(i)}))^{{{tex(n)}}}"
        rf"\approx {tex(round(F,2))}"

    ))

    # --------------------------------------------------------
    # Tabla de resultados
    # --------------------------------------------------------

    sol.tablas.append((

        [
            "Capital",
            "Interés acumulado",
            "Saldo final"
        ],

        [[
            dinero(p),
            dinero(F-p),
            dinero(F)
        ]]

    ))

    # --------------------------------------------------------
    # Datos para las gráficas A y B
    # --------------------------------------------------------

    sol.graficas.append((
        "capital",
        p,
        L,
        t,
        unidad
    ))

    return sol


print("✓ Los seis casos de conversión están disponibles.")

"""# 3 · Valor presente, valor futuro, plazo y tasa desconocida

"""

# ============================================================
# CELDA 3
# VALOR PRESENTE, FUTURO, TIEMPO Y TASA
# ============================================================

OBJETIVOS = {
    "F": "Valor futuro",
    "P": "Valor presente",
    "t": "Tiempo necesario",
    "r": "Tasa a partir de dos montos"
}


def resolver_capital(
    objetivo,
    tipo,
    tasa_pct="18",
    origen="anual",
    cap="mensual",
    P="1000",
    F="1500",
    plazo="1",
    unidad="anual",
    base=365
):

    exigir(
        objetivo in OBJETIVOS and tipo in TIPOS,
        "Revisa el tipo de ejercicio."
    )

    p = (
        numero(P, "Capital inicial")
        if objetivo != "P"
        else None
    )

    f = (
        numero(F, "Monto final")
        if objetivo != "F"
        else None
    )

    t = (
        numero(plazo, "Plazo")
        if objetivo != "t"
        else None
    )

    exigir(
        all(v is None or v > 0 for v in [p, f, t]),
        "Los montos y el plazo deben ser positivos."
    )

    m = (
        razon(cap, origen, base)
        if tipo == "Nominal"
        else 1
    )

    exigir(
        m >= 1,
        "La capitalización debe caber en el período nominal."
    )

    periodicidad = tipo.lower() + " " + origen

    if tipo == "Nominal":
        periodicidad += " con capitalización " + cap

    pasos = []

    # ========================================================
    # CALCULAR LA TASA DESCONOCIDA
    # ========================================================

    if objetivo == "r":

        z = t * float(
            razon(origen, unidad, base)
        )

        L = (
            math.log(f) - math.log(p)
        ) / t

        n = z * m

        pasos.append((

            f"Expresa el plazo en períodos de la tasa {origen}.",

            r"z=t\,q",

            rf"z={tex(t)}"
            rf"\cdot {tex(razon(origen,unidad,base))}"
            rf"={tex(z)}"

        ))

        if tipo == "Continua":

            r = L * t / z

            formula = r"r=\frac{\ln(F/P)}{z}"

            sub = (
                rf"r=\frac{{\ln({tex(f)}/{tex(p)})}}"
                rf"{{{tex(z)}}}"
            )

        else:

            factor(L * t / n)

            r = float(m) * math.expm1(L * t / n)

            if tipo == "Nominal":

                formula = (
                    r"r=m\left[(F/P)^{1/(mz)}-1\right]"
                )

                sub = (
                    rf"r={tex(m)}"
                    rf"\left[({tex(f)}/{tex(p)})"
                    rf"^{{1/{tex(n)}}}-1\right]"
                )

            else:

                formula = r"i=(F/P)^{1/z}-1"

                sub = (
                    rf"i=({tex(f)}/{tex(p)})"
                    rf"^{{1/{tex(z)}}}-1"
                )

        pasos.append((

            "Despeja la tasa a partir de la relación "
            "entre el monto final y el inicial.",

            formula,

            sub + rf"\approx {tex(100*r)}\,\%"

        ))

        v = r

        respuesta = porcentaje(r) + " " + periodicidad

    # ========================================================
    # CALCULAR VALOR PRESENTE, FUTURO O TIEMPO
    # ========================================================

    else:

        r = numero(tasa_pct, "Tasa") / 100

        L = log_factor(
            tipo,
            r,
            origen,
            unidad,
            cap,
            base
        )

        i, paso = paso_tasa(
            tipo,
            r,
            origen,
            unidad,
            cap,
            base
        )

        pasos.append((

            f"Convierte {porcentaje(r)} {periodicidad} "
            f"a efectiva {unidad}. " + paso[0],

            paso[1],
            paso[2]

        ))

        # ----------------------------------------------------
        # TIEMPO
        # ----------------------------------------------------

        if objetivo == "t":

            exigir(
                L != 0,
                "Con tasa cero el saldo es constante. "
                "No hay un plazo único."
            )

            t = (
                math.log(f) - math.log(p)
            ) / L

            exigir(
                t >= 0,
                "La tasa indicada no permite alcanzar "
                "ese monto en el futuro."
            )

            formula = (
                r"t=\frac{\ln(F/P)}{\ln(1+i_d)}"
            )

            sub = (
                rf"t=\frac{{\ln({tex(f)}/{tex(p)})}}"
                rf"{{\ln(1+({tex(i)}))}}"
                rf"\approx {tex(t)}"
            )

            instruccion = (
                "Usa logaritmos para despejar el tiempo."
            )

            v = t
            respuesta = duracion(t, unidad)

        # ----------------------------------------------------
        # VALOR FUTURO
        # ----------------------------------------------------

        elif objetivo == "F":

            f = p * factor(t * L)

            formula = r"F=P(1+i_d)^t"

            sub = (
                rf"F\approx {tex(p)}"
                rf"(1+({tex(i)}))^{{{tex(t)}}}"
                rf"\approx {tex(round(f,2))}"
            )

            instruccion = (
                "Capitaliza hasta la fecha final."
            )

            v = f
            respuesta = dinero(f)

        # ----------------------------------------------------
        # VALOR PRESENTE
        # ----------------------------------------------------

        else:

            p = f * factor(-t * L)

            formula = (
                r"P=\frac{F}{(1+i_d)^t}"
            )

            sub = (
                rf"P\approx\frac{{{tex(f)}}}"
                rf"{{(1+({tex(i)}))^{{{tex(t)}}}}}"
                rf"\approx {tex(round(p,2))}"
            )

            instruccion = (
                "Descuenta el monto futuro hasta hoy."
            )

            v = p
            respuesta = dinero(p)

        pasos.append((
            instruccion,
            formula,
            sub
        ))

        # ----------------------------------------------------
        # Comprobación mediante capitalización continua
        # ----------------------------------------------------

        if tipo == "Continua" and objetivo == "t":

            r_unidad = L

            pasos.append((

                "Verifica con la tasa continua "
                "en la unidad del plazo.",

                r"t=\frac{\ln(F/P)}{r_u}",

                rf"t=\frac{{\ln({tex(f)}/{tex(p)})}}"
                rf"{{{tex(r_unidad)}}}"
                rf"\approx {tex(t)}"

            ))

        if tipo == "Continua" and objetivo in ("F", "P"):

            z = t * float(
                razon(origen, unidad, base)
            )

            signo = "" if objetivo == "F" else "-"

            inicial, final = (
                (p, f)
                if objetivo == "F"
                else (f, p)
            )

            pasos.append((

                "Comprueba directamente con la fórmula "
                "de capitalización continua.",

                r"F=Pe^{rz}"
                if objetivo == "F"
                else r"P=Fe^{-rz}",

                rf"{tex(inicial)}"
                rf"e^{{{signo}({tex(r)})\cdot {tex(z)}}}"
                rf"\approx {tex(round(final,2))}"

            ))

    # ========================================================
    # RESULTADOS
    # ========================================================

    detalle = (
        f"Tasa {periodicidad}. "
        f"El plazo se expresa en {UNIDADES[unidad]}."
    )

    if objetivo == "t" and tipo == "Nominal":

        cierres = t * float(
            razon(cap, unidad, base)
        )

        detalle += (
            " Si solo se admiten cierres completos, "
            f"considera {math.ceil(cierres-1e-10)} "
            "capitalizaciones."
        )

    sol = Solucion(
        OBJETIVOS[objetivo],
        v,
        respuesta,
        detalle,
        pasos
    )

    sol.tablas.append((

        [
            "Hoy",
            "Plazo",
            "Interés",
            "Al vencimiento"
        ],

        [[
            dinero(p),
            duracion(t, unidad),
            dinero(f-p),
            dinero(f)
        ]]

    ))

    sol.graficas.append((
        "capital",
        p,
        L,
        t,
        unidad
    ))

    return sol


print("✓ Operaciones de capital y tiempo disponibles.")

"""# 4 · Comparación de ofertas y equivalencia de flujos"""

OFERTAS = [("Opción 1","Nominal","11","anual","mensual"),
           ("Opción 2","Nominal","11","anual","trimestral"),
           ("Opción 3","Efectiva","2","bimestral","mensual"),
           ("Opción 4","Nominal","5","semestral","mensual"),
           ("Opción 5","Continua","11","anual","mensual")]
DEPOSITOS = [(0,50000),(6,100000),(10,200000)]
FLUJOS_B = [(0,-15000),(1,3000),(2,5000),(3,4000),(4,3000),(5,2000)]

def comparar(ofertas, destino="semestral", criterio="Crédito", base=365):
    exigir(2<=len(ofertas)<=10,"Ingresa entre 2 y 10 ofertas.")
    exigir(criterio in ("Crédito","Inversión"),"Selecciona crédito o inversión.")
    pasos, filas, nombres, tasas = [],[],[],[]
    for nombre,tipo,tasa,origen,cap in ofertas:
        nombre = nombre.strip()
        exigir(0<len(nombre)<=24 and nombre not in nombres,"Usa nombres distintos de 1 a 24 caracteres.")
        r = numero(tasa,"Tasa de "+nombre)/100
        i,paso = paso_tasa(tipo,r,origen,destino,cap,base)
        descripcion = f"{tipo} {origen} de {porcentaje(r)}"
        if tipo=="Nominal": descripcion += ", capitalización "+cap
        pasos.append((nombre+" · "+descripcion+". "+paso[0],*paso[1:]))
        nombres.append(nombre)
        tasas.append(i)
        filas.append([nombre,descripcion,porcentaje(i)])
    mejor = (min if criterio=="Crédito" else max)(tasas)
    indices = [j for j,x in enumerate(tasas) if math.isclose(x,mejor,abs_tol=1e-12,rel_tol=1e-12)]
    ganan = " / ".join(nombres[j] for j in indices)
    regla = "menor costo" if criterio=="Crédito" else "mayor rendimiento"
    sol = Solucion(criterio+" · Comparación de tasas",mejor,ganan+" · "+porcentaje(mejor)+" "+destino,
                  f"Se elige el {regla} efectivo por el mismo período, con las demás condiciones iguales. "
                  "Las ofertas empatadas se muestran juntas.",pasos)
    sol.tablas.append((["Oferta","Datos de entrada","Efectiva "+destino],filas))
    sol.graficas.append(("barras",nombres,tasas,indices,destino))
    return sol

def resolver_flujos(movimientos, focal, tasa_pct, tipo="Efectiva", origen="mensual",
                    cap="mensual", unidad="mensual", base=365):
    exigir(1<=len(movimientos)<=30,"Usa entre 1 y 30 movimientos.")
    a = numero(focal,"Fecha focal")
    exigir(a>=0,"La fecha focal debe ser cero o positiva.")
    tasa = numero(tasa_pct,"Tasa")/100
    i,paso = paso_tasa(tipo,tasa,origen,unidad,cap,base)
    L = log_factor(tipo,tasa,origen,unidad,cap,base)
    datos = sorted((numero(t,"Fecha del movimiento"),numero(v,"Importe")) for t,v in movimientos)
    exigir(datos[0][0]>=0,"Las fechas deben ser cero o positivas.")
    filas, importes, pasos = [],[],[paso]
    for j,(t,v) in enumerate(datos,1):
        n = a-t
        monto = v*factor(L*n)
        importes.append(monto)
        filas.append([formato(t),dinero(v),formato(n),dinero(monto)])
        accion = "Capitaliza" if n>0 else "Descuenta" if n<0 else "Conserva"
        pasos.append((f"{accion} el movimiento {j} desde {formato(t)} hasta {formato(a)}.",
                      r"V_j=C_j(1+i_d)^{a-t_j}",
                      rf"V_{{{j}}}\approx ({tex(v)})(1+({tex(i)}))^{{{tex(n)}}}\approx {tex(round(monto,2))}"))
    total = math.fsum(importes)
    suma = "+".join(f"({tex(round(x,2))})" for x in importes) if len(datos)<=4 else r"\sum_j V_j"
    pasos.append(("Suma en la fecha focal. Se conservan los decimales internos.",
                  r"V(a)=\sum_j C_j(1+i_d)^{a-t_j}",suma+rf"\approx {tex(round(total,2))}"))
    sol = Solucion("Valor equivalente de los movimientos",total,dinero(total),
                   f"Fecha focal en {UNIDADES[unidad]}: {formato(a)}. Tasa efectiva {unidad} de {porcentaje(i)}. "
                   "Los exponentes negativos trasladan importes al pasado.",pasos)
    sol.tablas.append(([UNIDADES[unidad].capitalize(),"Movimiento","Exponente","Valor equivalente"],filas))
    # Si la fecha focal es posterior a los depósitos se puede trazar la evolución.
    if a >= datos[-1][0] and a>0 and all(v>=0 for _,v in datos):
        tiempo,aportes,saldo = [0.],[0.],[0.]
        for fecha,v in datos+[(a,0)]:
            inicio=tiempo[-1]
            acumulado=saldo[-1]
            for x in np.linspace(inicio,fecha,30)[1:]:
                tiempo.append(x)
                aportes.append(aportes[-1])
                saldo.append(acumulado*factor(L*(x-inicio)))
            tiempo.append(fecha)
            aportes.append(aportes[-1]+v)
            saldo.append(saldo[-1]+v)
        sol.graficas.append(("aportes",tiempo,np.array(aportes),np.array(saldo),unidad))
    sol.graficas.append(("movimientos",datos,a,unidad,L,total))
    return sol

"""# 5 · Gráficas A, B y C. Todos los valores vienen de la solución

"""

# ============================================================
# CELDA 5
# GRÁFICAS FINANCIERAS
# ============================================================

VERDE = "#137651"
TINTA = "#133F33"
AZUL = "#326F9D"
OCRE = "#B56517"


# ------------------------------------------------------------
# Configuración general de las gráficas
# ------------------------------------------------------------

def lienzo(titulo, alto=3.8):

    fig = Figure(
        figsize=(9.5, alto),
        dpi=145,
        facecolor="white",
        constrained_layout=True
    )

    FigureCanvasAgg(fig)

    ax = fig.subplots()

    ax.set_title(
        titulo,
        loc="left",
        fontsize=13,
        color=TINTA,
        pad=16,
        weight="bold"
    )

    ax.tick_params(
        labelsize=9,
        colors=TINTA,
        length=0,
        pad=8
    )

    for borde in ax.spines.values():
        borde.set_visible(False)

    ax.set_axisbelow(True)

    return fig, ax


# ------------------------------------------------------------
# Convertir una figura a imagen PNG
# ------------------------------------------------------------

def png(fig):

    buf = io.BytesIO()

    fig.savefig(
        buf,
        format="png",
        facecolor="white",
        bbox_inches="tight",
        pad_inches=.14
    )

    fig.clear()

    return buf.getvalue()


def eje(x, pos):

    if 1e-3 <= abs(x) < 1e7 or x == 0:
        return formato(x, 3)

    return f"{x:.2g}"


# ============================================================
# GRÁFICA A
# CRECIMIENTO DEL CAPITAL
# ============================================================

def crecimiento(x, aportes, y, unidad):

    fig, ax = lienzo(
        "A   ·   Crecimiento del capital"
    )

    # Área correspondiente a los intereses

    ax.fill_between(
        x,
        y,
        aportes,
        color=VERDE,
        alpha=.08
    )

    # Saldo total

    ax.plot(
        x,
        y,
        color=VERDE,
        lw=2.8,
        label="Saldo total"
    )

    # Capital aportado

    ax.plot(
        x,
        aportes,
        color=AZUL,
        lw=1.8,
        ls="--",
        label="Aportes acumulados"
    )

    # Interés acumulado

    ax.plot(
        x,
        y-aportes,
        color=OCRE,
        lw=2,
        label="Interés acumulado"
    )

    # Punto final

    ax.scatter(
        [x[-1]],
        [y[-1]],
        s=36,
        color=VERDE,
        zorder=5
    )

    ax.set(
        ylabel="Importe (Bs)",
        xlabel="Tiempo en " + UNIDADES[unidad]
    )

    ax.grid(
        axis="y",
        color="#DEE7E2"
    )

    ax.yaxis.set_major_formatter(
        FuncFormatter(eje)
    )

    ax.xaxis.set_major_formatter(
        FuncFormatter(eje)
    )

    if x[-1] > 0:

        ax.set_xticks(
            np.linspace(0, x[-1], 6)
        )

    ax.legend(
        ncol=3,
        loc="lower center",
        bbox_to_anchor=(.5, 1.00),
        frameon=False,
        fontsize=9
    )

    ax.set_title(
        "A   ·   Crecimiento del capital",
        pad=37,
        loc="left",
        weight="bold",
        color=TINTA,
        fontsize=13
    )

    return png(fig)


# ============================================================
# GRÁFICA B
# LÍNEA DE TIEMPO FINANCIERA
# ============================================================

def linea(datos, a, unidad):

    grupos = {}

    # Agrupar movimientos que ocurren en la misma fecha

    for t, v in datos:
        grupos[t] = grupos.get(t, 0) + v

    fig, ax = lienzo(
        "B   ·   Línea de tiempo financiera",
        2.85
    )

    limite = max(
        [a, *grupos.keys()]
    ) or 1

    ax.set(
        xlim=(-.105*limite, 1.105*limite),
        ylim=(-1.38, 1.46)
    )

    # Línea horizontal

    ax.axhline(
        0,
        lw=1.4,
        color=TINTA
    )

    # Fecha focal

    ax.axvline(
        a,
        ls=":",
        color=AZUL,
        lw=1.4,
        alpha=.55
    )

    ax.text(
        a,
        1.24,
        "Focal · " + formato(a),
        ha="center",
        color=AZUL,
        fontsize=9
    )

    densos = (
        len(grupos) > 7
        or any(
            y-x < .15*limite
            for x, y in zip(
                sorted(grupos),
                sorted(grupos)[1:]
            )
        )
    )

    # Dibujar movimientos financieros

    for t, v in grupos.items():

        signo = 1 if v >= 0 else -1

        col = VERDE if v >= 0 else OCRE

        if v == 0:

            ax.scatter(
                [t],
                [0],
                s=25,
                color=TINTA
            )

            continue

        ax.annotate(
            "",
            xy=(t, .77*signo),
            xytext=(t, 0),
            arrowprops=dict(
                arrowstyle="-|>",
                lw=1.8,
                color=col
            )
        )

        if not densos:

            etiqueta = (
                ("+" if v > 0 else "")
                + formato(v, 2)
            )

            ax.text(
                t,
                .92*signo,
                etiqueta,
                ha="center",
                va="center",
                color=col,
                weight="bold",
                fontsize=9,
                parse_math=False
            )

    if not densos:

        ax.set_xticks(
            sorted(set(grupos) | {0.})
        )

    else:

        ax.xaxis.set_major_locator(
            MaxNLocator(nbins=8)
        )

    ax.xaxis.set_major_formatter(
        FuncFormatter(
            lambda v, pos:
            eje(v, pos)
            if 0 <= v <= limite
            else ""
        )
    )

    ax.set_yticks([])

    ax.set_xlabel(
        "Tiempo en "
        + UNIDADES[unidad]
        + "    ·    Movimientos en Bs"
        + "    ·    ↑ Positivos    ↓ Negativos",
        color=TINTA
    )

    return png(fig)


# ============================================================
# GRÁFICA C
# COMPARACIÓN DE TASAS
# ============================================================

def barras(
    nombres,
    tasas,
    indices,
    destino
):

    fig, ax = lienzo(
        "C   ·   Tasa efectiva "
        + destino
        + " por oferta",
        max(2.7, .5*len(tasas)+1.25)
    )

    valores = np.array(tasas) * 100

    lo = min(0, min(valores))
    hi = max(0, max(valores))

    ancho = hi-lo or 1

    for j, v in enumerate(valores):

        col = (
            VERDE
            if j in indices
            else "#7095B2"
        )

        ax.barh(
            j,
            v,
            color=col,
            height=.52
        )

        ax.text(
            v + (.02 if v >= 0 else -.02)*ancho,
            j,
            formato(v, 5) + " %",
            va="center",
            ha="left" if v >= 0 else "right",
            color=TINTA,
            weight="bold",
            fontsize=9
        )

    ax.set_yticks(
        range(len(nombres)),
        nombres
    )

    for tick in ax.get_yticklabels():
        tick.set_parse_math(False)

    ax.set_xlim(
        lo - (.32 if lo < 0 else .01)*ancho,
        hi + .32*ancho
    )

    ax.axvline(
        0,
        color=TINTA,
        lw=.8
    )

    ax.grid(
        axis="x",
        color="#E3EDE9"
    )

    ax.xaxis.set_major_formatter(
        FuncFormatter(eje)
    )

    ax.invert_yaxis()

    ax.set_xlabel(
        "Porcentaje efectivo · "
        "La oferta elegida aparece en verde",
        color=TINTA
    )

    return png(fig)


# ============================================================
# GENERADOR AUTOMÁTICO DE GRÁFICAS
# ============================================================

def graficar(sol):

    for clase, *datos in sol.graficas:

        # Capital único

        if clase == "capital":

            p, L, t, unidad = datos

            if t == 0:

                yield (
                    linea([(0, 0)], 0, unidad),
                    "El monto ya se alcanza en la fecha "
                    "de inicio. El flujo neto es cero."
                )

            if t > 0:

                x = np.linspace(0, t, 160)

                yield (
                    crecimiento(
                        x,
                        np.full_like(x, p),
                        p*np.exp(L*x),
                        unidad
                    ),
                    "Curva de valores equivalentes. "
                    "Los puntos intermedios utilizan "
                    "capitalización fraccionaria."
                )

                yield (
                    linea(
                        [
                            (0, -p),
                            (t, p*factor(L*t))
                        ],
                        t,
                        unidad
                    ),
                    "Perspectiva de inversión. Se entrega "
                    "el capital y se recibe el saldo final."
                )

        # Depósitos adicionales

        elif clase == "aportes":

            yield (
                crecimiento(*datos),
                "Los saltos corresponden a los depósitos. "
                "El interés es la diferencia entre "
                "el saldo y lo aportado."
            )

        # Movimientos financieros

        elif clase == "movimientos":

            eventos, a, unidad, L, total = datos

            yield (
                linea(eventos, a, unidad),
                "Los movimientos coincidentes se agrupan "
                "por fecha. Consulta la tabla para ver "
                "cada importe."
            )

        # Comparación de alternativas

        elif clase == "barras":

            yield (
                barras(*datos),
                "Todas las ofertas se convierten al mismo "
                "período antes de compararlas."
            )


print("✓ Gráfica A disponible.")
print("✓ Gráfica B disponible.")
print("✓ Gráfica C disponible.")

"""# 6 · Fórmulas matemáticas, tablas e informe para imprimir"""

# ============================================================
# CELDA 6
# PRESENTACIÓN DE FÓRMULAS Y RESULTADOS
# ============================================================

@lru_cache(maxsize=80)
def expresion(latex):

    fig = Figure(
        figsize=(1, 1),
        dpi=165,
        facecolor="white"
    )

    FigureCanvasAgg(fig)

    fig.text(
        0,
        0,
        "$" + latex + "$",
        fontsize=14,
        color=TINTA,
        math_fontfamily="stix"
    )

    salida = io.BytesIO()

    fig.savefig(
        salida,
        format="png",
        bbox_inches="tight",
        pad_inches=.055,
        facecolor="white"
    )

    fig.clear()

    return salida.getvalue()


# ------------------------------------------------------------
# Protección de texto HTML
# ------------------------------------------------------------

def esc(x):

    return html.escape(
        str(x),
        quote=True
    )


# ------------------------------------------------------------
# Convertir imágenes a HTML
# ------------------------------------------------------------

def imagen(datos, alt, grande=False):

    codigo = base64.b64encode(datos).decode("ascii")

    ancho = (
        "100%"
        if grande
        else f"{int.from_bytes(datos[16:20],'big')*.61:.0f}px"
    )

    return (
        f'<img alt="{esc(alt)}" '
        f'src="data:image/png;base64,{codigo}" '
        f'style="width:{ancho};'
        f'max-width:100%;height:auto;'
        f'display:block;margin:5px 0">'
    )


# ============================================================
# ESTILOS DE RESULTADOS
# ============================================================

CSS_SALIDA = """

.ec-res,
.ec-pasos,
.ec-graf,
.ec-tabla,
.ec-nota {
    font: 15px/1.5 'Segoe UI', Arial, sans-serif;
    color: #203f38;
    white-space: normal;
    box-sizing: border-box;
}

.ec-res {
    background: linear-gradient(
        110deg,
        #e2f1e7,
        #edf6ec
    );
    border: 1px solid #c4e1cd;
    border-radius: 16px;
    padding: 21px 23px;
}

.ec-res small,
.ec-nota small {
    font-weight: 750;
    font-size: 11px;
    color: #32604f;
    letter-spacing: 1.5px;
    text-transform: uppercase;
}

.ec-res strong {
    display: block;
    font-size: clamp(22px, 2.4vw, 34px);
    letter-spacing: -0.7px;
    font-weight: 750;
    line-height: 1.17;
    color: #09583f;
    margin: 6px 0 8px;
    overflow-wrap: anywhere;
}

.ec-res .ec-mini {
    display: flex;
    border-top: 1px solid #b7d6c4;
    margin-top: 15px;
    padding-top: 12px;
    gap: 12px;
    flex-wrap: wrap;
}

.ec-mini div {
    flex: 1 1 100px;
    font-size: 12px;
    color: #396356;
}

.ec-mini b {
    display: block;
    font-size: 16px;
    color: #154434;
    overflow-wrap: anywhere;
}

.ec-paso {
    padding: 14px 0 18px;
    border-bottom: 1px solid #e0e9e1;
    break-inside: avoid;
}

.ec-tit {
    display: flex;
    align-items: start;
    gap: 11px;
    font-weight: 600;
    margin-bottom: 12px;
}

.ec-tit span {
    flex: none;
    background: #e2f2e8;
    color: #136445;
    font-size: 13px;
    border-radius: 50%;
    width: 26px;
    height: 26px;
    text-align: center;
    line-height: 26px;
}

.ec-ecu {
    display: grid;
    grid-template-columns:
        minmax(110px, 2fr)
        minmax(150px, 3fr);

    border: 1px solid #e6eae4;
    border-radius: 12px;
    overflow: hidden;
    background: white;
}

.ec-ecu > div {
    padding: 11px 14px;
    overflow: auto;
    min-width: 0;
}

.ec-ecu > div + div {
    border-left: 1px solid #e6eae4;
}

.ec-ecu small {
    font: 700 10px 'Segoe UI', Arial;
    letter-spacing: 1.4px;
    color: #4b685e;
}

.ec-ecu img {
    object-fit: contain;
}

.ec-pie {
    font-size: 13px;
    color: #526960;
    margin: 10px 0 5px;
}

.ec-graf > div {
    break-inside: avoid;
    padding: 10px 0 18px;
    border-bottom: 1px solid #d9e3dd;
}

.ec-graf img {
    border-radius: 12px;
}

.ec-tabla {
    overflow-x: auto;
    padding: 10px 0 14px;
}

.ec-tabla table {
    width: 100%;
    border-collapse: collapse;
    font-size: 14px;
    line-height: 1.4;
    text-align: left;
}

.ec-tabla th,
.ec-tabla td {
    border: 0 !important;
    padding: 11px 12px !important;
    white-space: normal;
}

.ec-tabla th {
    background: #17493b !important;
    color: white !important;
}

.ec-tabla tbody tr:nth-child(odd) td {
    background: #f0f6f1 !important;
    color: #173e30;
}

.ec-tabla tbody tr:nth-child(even) td {
    background: white !important;
    color: #173e30;
}

.ec-nota {
    padding: 17px;
    border-radius: 14px;
    background: #f0f6ef;
    border: 1px solid #d9e5d7;
}

.ec-error {
    background: #fff2e3;
    border-color: #edc592;
    color: #8e3b0a;
}

@media (max-width: 620px) {

    .ec-ecu {
        grid-template-columns: 1fr;
    }

    .ec-ecu > div + div {
        border-left: 0;
        border-top: 1px solid #e6eae4;
    }

    .ec-res {
        padding: 15px;
    }

    .ec-res strong {
        font-size: 22px;
    }

}

"""


# ============================================================
# GENERAR PRESENTACIÓN DE RESULTADOS
# ============================================================

def presentar(sol):

    exigir(
        math.isfinite(sol.valor),
        "El resultado está fuera del rango admitido."
    )

    # --------------------------------------------------------
    # Tarjeta del resultado principal
    # --------------------------------------------------------

    resumen = (
        '<div class="ec-res">'
        f'<small>{esc(sol.titulo)}</small>'
        f'<strong>{esc(sol.respuesta)}</strong>'
        f'<div>{esc(sol.resumen)}</div>'
    )

    # --------------------------------------------------------
    # Tablas
    # --------------------------------------------------------

    tabla = '<div class="ec-tabla">'

    for columnas, filas in sol.tablas:

        if len(filas) == 1 and len(columnas) <= 4:

            resumen += '<div class="ec-mini">'

            for c, v in zip(columnas, filas[0]):

                resumen += (
                    f'<div>{esc(c)}'
                    f'<b>{esc(v)}</b></div>'
                )

            resumen += '</div>'

        tabla += '<table><thead><tr>'

        for c in columnas:

            tabla += f'<th>{esc(c)}</th>'

        tabla += '</tr></thead><tbody>'

        for fila in filas:

            tabla += '<tr>'

            for v in fila:

                tabla += f'<td>{esc(v)}</td>'

            tabla += '</tr>'

        tabla += '</tbody></table>'

    tabla += '</div>'
    resumen += '</div>'

    # --------------------------------------------------------
    # Procedimiento matemático
    # --------------------------------------------------------

    pasos = '<div class="ec-pasos">'

    for j, (detalle, formula, sustitucion) in enumerate(
        sol.pasos, 1
    ):

        pasos += (
            '<div class="ec-paso">'
            '<div class="ec-tit">'
            f'<span>{j}</span>'
            f'<div>{esc(detalle)}</div>'
            '</div>'
            '<div class="ec-ecu">'
        )

        for rotulo, expr in (

            ("FÓRMULA", formula),
            ("SUSTITUCIÓN", sustitucion)

        ):

            pasos += (
                '<div>'
                f'<small>{rotulo}</small>'
                + imagen(expresion(expr), expr)
                + '</div>'
            )

        pasos += '</div></div>'

    pasos += (
        '<div class="ec-pie">'
        'Los resultados se redondean solo para mostrarlos. '
        'Los cálculos conservan la precisión interna.'
        '</div></div>'
    )

    # --------------------------------------------------------
    # Gráficas financieras
    # --------------------------------------------------------

    graficas = '<div class="ec-graf">'

    for datos, leyenda in graficar(sol):

        graficas += (
            '<div>'
            + imagen(datos, leyenda, True)
            + f'<div class="ec-pie">{esc(leyenda)}</div>'
            + '</div>'
        )

    graficas += '</div>'

    return resumen, pasos, graficas, tabla


# ============================================================
# GENERAR INFORME DESCARGABLE
# ============================================================

def guardar_informe(partes):

    resumen, pasos, graficas, tabla = partes

    css = CSS_SALIDA + """

    body {
        max-width: 870px;
        margin: 25px auto;
        padding: 10px 18px;
        font-family: Arial;
        color: #134638;
    }

    header {
        background: #133f33;
        color: #fff7df;
        padding: 18px;
        border-radius: 12px;
        font-size: 18px;
        border-bottom: 4px solid #e4b84e;
        margin-bottom: 18px;
    }

    h2 {
        font-size: 20px;
        break-after: avoid;
    }

    @media print {

        body {
            margin: 0;
            padding: 0;
        }

        * {
            print-color-adjust: exact;
        }

        .ec-tabla {
            overflow: visible;
        }

        .ec-res {
            break-inside: avoid;
        }

    }

    """

    pagina = (
        '<!doctype html>'
        '<html lang="es">'
        '<head>'
        '<meta charset="utf-8">'
        '<meta name="viewport" '
        'content="width=device-width, initial-scale=1">'
        '<title>ECONOSOLVE · Solución</title>'
        '<style>'
        + css
        + '</style></head><body>'
        '<header>'
        '<b>ECONOSOLVE</b> / Sistemas Económicos · Unidad 3'
        '</header>'
        + resumen
        + tabla
        + '<h2>Procedimiento</h2>'
        + pasos
        + '<h2>Gráficas financieras</h2>'
        + graficas
        + '</body></html>'
    )

    ruta = (
        Path(tempfile.mkdtemp(prefix="econosolve_"))
        / "ECONOSOLVE_resultado.html"
    )

    ruta.write_text(
        pagina,
        encoding="utf-8"
    )

    return str(ruta)


print("✓ Motor de fórmulas matemáticas disponible.")
print("✓ Presentación de resultados disponible.")
print("✓ Exportación de informes disponible.")

"""# 7 · Verificación automática de resultados y controles"""

def verificar():
    comprobados = 0
    def igual(a,b):
        nonlocal comprobados
        assert math.isclose(float(a),float(b),rel_tol=1e-10,abs_tol=1e-10), (a,b)
        comprobados += 1
    esperados = [.015, .195618171461534, .045678375, .06183654654536,
                  .26824179456255, .010978851950173]
    for j,v in enumerate(esperados,1):
        igual(convertir(j,*EJEMPLOS[j]).valor,v)
    igual(convertir(3,12,"anual","semestral","trimestral").valor,1.06**.5-1)
    igual(convertir(2,5,"semestral","mensual").valor,(1+.05/6)**6-1)
    igual(convertir(4,24,"anual",destino="anual").valor,math.expm1(.24))
    igual(convertir(2,8,"anual","diaria",base=360).valor,(1+.08/360)**360-1)
    igual(convertir(6,"9,27","semestral",destino="bimestral").valor,1.0927**(1/3)-1)
    igual(convertir(1,0,"anual").valor,0)
    igual(resolver_capital("P","Continua",7,F=24000,plazo=15).valor,8398.505978667728)
    igual(resolver_capital("t","Nominal",8,cap="trimestral",P=600,F=900,unidad="trimestral").valor,20.475318857633887)
    for tipo in TIPOS:
        f = resolver_capital("F",tipo,12,P=2500,plazo=18,unidad="mensual").valor
        igual(resolver_capital("P",tipo,12,F=f,plazo=18,unidad="mensual").valor,2500)
        igual(resolver_capital("r",tipo,P=2500,F=f,plazo=18,unidad="mensual").valor,.12)
        igual(resolver_capital("t",tipo,12,P=2500,F=f,unidad="mensual").valor,18)
    igual(resolver_flujos(DEPOSITOS,19,"1,5").valor,416380.77675066836)
    igual(resolver_flujos(FLUJOS_B,0,10,"Efectiva","anual",unidad="anual").valor,-1844.3536519487648)
    igual(comparar(OFERTAS).valor,.05105331332016494)
    igual(comparar(OFERTAS,criterio="Inversión").valor,.061208)
    for fallo in [lambda:convertir(5,5,"anual",destino="mensual"),
                  lambda:convertir(6,1,"mensual",destino="anual"),
                  lambda:convertir(2,12,"mensual","anual"),
                  lambda:numero("1.234,50"),lambda:resolver_capital("t","Efectiva",0),
                  lambda:resolver_flujos([],0,1)]:
        try: fallo()
        except ValueError: comprobados+=1
        else: raise AssertionError("Se aceptó un dato incompatible.")
    return comprobados

print(f"Listo · {verificar()} comprobaciones superadas. Continúa con la interfaz.")

"""# 8. Lectura de enunciados y Extraccion de datos"""

# ============================================================
# 1. IMPORTACIÓN DE LIBRERÍAS
# ============================================================
import re
import os
import io
import math
import shutil
import subprocess
import unicodedata

from PIL import Image, ImageOps, ImageFilter
from pathlib import Path

# ============================================================
# 2. INSTALACIÓN Y VERIFICACIÓN DE TESSERACT OCR
# ============================================================

def preparar_ocr():

    def listo():
        return (
            shutil.which("tesseract")
            and "spa" in subprocess.run(
                ["tesseract", "--list-langs"],
                capture_output=True,
                text=True
            ).stdout.split()
        )
    if not listo() and hasattr(os, "geteuid") and os.geteuid() == 0:
        try:
            print("Instalando Tesseract OCR en español...")
            subprocess.run(
                ["apt-get", "-qq", "update"],
                timeout=150,
                capture_output=True
            )
            subprocess.run(
                [
                    "apt-get",
                    "install",
                    "-y",
                    "-qq",
                    "tesseract-ocr",
                    "tesseract-ocr-spa"
                ],
                check=True,
                timeout=150,
                capture_output=True
            )
        except (subprocess.SubprocessError, OSError):
            pass
    return bool(listo())

OCR_LISTO = preparar_ocr()

print(
    "✅ OCR en español listo."
    if OCR_LISTO
    else
    "⚠️ Falta Tesseract con idioma español. "
    "Puedes reintentar esta celda o pegar el enunciado."
)

# ============================================================
# 3. PROCESAMIENTO Y LECTURA DE IMÁGENES
# ============================================================
def leer_imagen(im):

    if im is None:
        raise ValueError(
            "Sube una imagen o pega el texto del enunciado."
        )
    if not OCR_LISTO:
        raise ValueError(
            "OCR no disponible. Pega el enunciado "
            "o vuelve a ejecutar la celda 8."
        )
    # Corregir orientación de fotografías.
    im = ImageOps.exif_transpose(im).convert("RGBA")

    if im.width * im.height > 24000000:
        raise ValueError(
            "Recorta la imagen al enunciado antes de subirla."
        )
    # Crear fondo blanco.
    fondo = Image.new("RGB", im.size, "white")

    fondo.paste(
        im,
        mask=im.getchannel("A")
    )
    # Convertir a escala de grises.
    gris = ImageOps.grayscale(fondo)
    # Corregir imágenes con fondo oscuro.
    if gris.resize((1, 1)).getpixel((0, 0)) < 112:
        gris = ImageOps.invert(gris)
    # Ajustar resolución.
    escala = min(
        3,
        max(1, 980 / gris.width),
        2400 / gris.width,
        3000 / gris.height
    )
    gris = gris.resize(
        tuple(
            max(1, round(v * escala))
            for v in gris.size
        ),
        Image.Resampling.LANCZOS
    )
    # Mejorar contraste.
    gris = ImageOps.autocontrast(gris)
    # Preparar imagen para Tesseract.
    buffer = io.BytesIO()
    ImageOps.expand(
        gris,
        22,
        "white"
    ).save(
        buffer,
        format="PNG"
    )
    try:
        proc = subprocess.run(
            [
                "tesseract",
                "stdin",
                "stdout",
                "-l",
                "spa",
                "--psm",
                "6"
            ],
            input=buffer.getvalue(),
            capture_output=True,
            check=True,
            timeout=40,
            env={
                **os.environ,
                "OMP_THREAD_LIMIT": "1"
            }
        )
    except (OSError, subprocess.SubprocessError):

        raise ValueError(
            "No se pudo leer la foto. "
            "Recórtala o escribe el texto."
        )
    texto = proc.stdout.decode(
        "utf-8",
        errors="replace"
    ).strip()

    return texto
# ============================================================
# 4. NORMALIZACIÓN DEL TEXTO
# ============================================================
def normalizar(s):
    s = unicodedata.normalize(
        "NFKD",
        str(s).lower()
    )
    s = "".join(
        c for c in s
        if not unicodedata.combining(c)
    )
    s = re.sub(
        r"\bpor ciento\b|°\s*/\s*o",
        "%",
        s
    )
    s = s.replace("−", "-")
    s = re.sub(
        r"\s+",
        " ",
        s
    ).strip()
    return re.sub(
        r"(?<=\d)\s+([,.])\s*(?=\d)",
        r"\1",
        s
    )
# ============================================================
# 5. PATRONES DE RECONOCIMIENTO FINANCIERO
# ============================================================
PATRONES = [

    r"anual|ano|anos",
    r"semestral|semestres?",
    r"cuatrimestral|cuatrimestres?",
    r"trimestral|trimestres?",
    r"bimestral|bimestres?",
    r"mensual|mes(?:es)?",
    r"quincenal|quincenas?",
    r"semanal|semanas?",
    r"diari[ao]|dias?"
]

PER_OCR = re.compile(

    r"\b(?:"
    + "|".join(
        "(" + p + ")"
        for p in PATRONES
    )
    + r")(?:mente|es)?\b"
)
# Reconocer porcentajes.
PCT = re.compile(
    r"(?<![\d.,])([-+]?\d+(?:[.,]\d+)?)\s*%"
)
# Reconocer importes monetarios.
MON = re.compile(
    r"(?:us\s*\$|\$|\bbs\.?|\busd\b|\beur\b|€)"
    r"\s*(\d+(?:(?:[ .,]\d{3})+)?"
    r"(?:[.,]\d{1,2})?)(?!\d)"
)
# Reconocer números escritos con palabras.
PAL = dict(
    zip(
        (
            "cero uno dos tres cuatro cinco seis siete "
            "ocho nueve diez once doce trece catorce "
            "quince dieciseis diecisiete dieciocho "
            "diecinueve veinte"
        ).split(),
        range(21)
    )
)
PAL.update(
    un=1,
    una=1,
    treinta=30,
    cuarenta=40,
    cincuenta=50,
    sesenta=60
)

# ============================================================
# 6. EXTRACCIÓN DE PERÍODOS, PLAZOS E IMPORTES
# ============================================================
def periodos(s):
    return [
        list(PERIODOS)[m.lastindex - 1]
        for m in PER_OCR.finditer(" " + s)
    ]

def plazos(s):
    out = []
    for m in PER_OCR.finditer(s):
        a = re.search(
            r"(\d+(?:[.,]\d+)?|\b[a-z]+)\s*$",
            s[:m.start()]
        )
        if a and (
            a[1] in PAL
            or a[1][0].isdigit()
        ):
            out.append(
                (
                    str(PAL.get(a[1], a[1])),
                    list(PERIODOS)[m.lastindex - 1],
                    m.end()
                )
            )
    return out

def importe(s):
    s = s.replace(" ", "")
    return re.sub(
        r"[.,](?=\d{3}(?:[.,]|$))",
        "",
        s
    )

def revisar(ok, msg):
    if not ok:
        raise ValueError(msg)

# ============================================================
# 7. IDENTIFICACIÓN DEL TIPO DE TASA
# ============================================================
def modalidad(s):
    if re.search(
        r"continu[oa]",
        s
    ):
        return "Continua"
    if re.search(

        r"nominal|capitaliz|convertib|acumulab|"
        r"compuest[oa]\s+(?:cada\s+)?\w+mente",
        s
    ):
        return "Nominal"
    return "Efectiva"

# ============================================================
# 8. EXTRACCIÓN DE LA TASA DE INTERÉS
# ============================================================
def tasa_ocr(s, avisos):
    m = PCT.search(s)
    revisar(
        m,
        "Falta el porcentaje. Escríbelo con el signo %."
    )
    cola = s[m.end():].strip()
    ini = PER_OCR.match(cola)
    ant = periodos(
        s[:m.start()]
    )
    tipo = modalidad(s)
    ori = (

        periodos(ini[0])[0]
        if ini and not ini[0].endswith("mente")
        else None
    )

    if not ori and ant and re.search(
        r"(?:anual|tral|mensual|semanal|diaria)"
        r"\s*(?:de[l]?|al|del)?\s*$",
        s[:m.start()]
    ):
        ori = ant[-1]
    if not ori:
        ori = "anual"
        avisos.append(
            "Se asumió que la tasa de referencia es anual."
        )
    caps = periodos(
        cola[ini.end():]
        if ini and not ini[0].endswith("mente")
        else cola
    )

    if tipo == "Nominal":
        cap = next(
            (
                list(PERIODOS)[z.lastindex - 1]
                for z in PER_OCR.finditer(cola)
                if z[0].endswith("mente")
            ),
            None
        )

        if not cap and caps:
            cap = caps[0]
        revisar(
            cap,
            "Especifica la capitalización de la tasa nominal."
        )
    else:
        cap = "mensual"
    return [
        m[1],
        tipo,
        ori,
        cap
    ]
# ============================================================
# 9. IDENTIFICACIÓN AUTOMÁTICA DE LOS SEIS CASOS
# ============================================================

def conversion_ocr(s, m, avisos):
    izq = s[:m.start()]
    der = s[m.end():]
    corte = re.search(
        r"\b(?:determin\w*|calcul\w*|hall\w*|"
        r"encuentr\w*|obten\w*|equivale\s+a|"
        r"convertir\s+a|a\s+una\s+tasa|"
        r"tasa\s+efectiva|cual|que\s+tasa)\b|[a-d]\)",
        der
    )
    if corte:
        fuente = s[:m.end() + corte.start()]
        destino = der[corte.start():]
    elif periodos(izq) and re.search(
        r"equivalente|determin|que tasa|hall|calcul",
        izq
    ):
        destino = re.split(
            r"equivalente|equivale",
            izq
        )[0]
        fuente = (
            re.split(
                r"equivalente|equivale",
                izq
            )[-1]
            + s[m.start():]
        )
    else:
        partes = re.split(
            r"\s+(?:a|en)\s+(?=(?:tasa |efectiva )?\w+)",
            der,
            maxsplit=1
        )
        fuente = izq + m[0] + partes[0]
        destino = (
            partes[1]
            if len(partes) > 1
            else ""
        )
    r, tipo, o, c = tasa_ocr(
        fuente,
        avisos
    )
    ds = list(
        dict.fromkeys(
            periodos(destino)
        )
    )
    if (
        not ds
        and tipo == "Nominal"
        and "periodica" in destino
    ):
        ds = [c]
    revisar(
        ds,
        "No reconocí el período solicitado. "
        "Añade, por ejemplo, «Determine la tasa efectiva mensual»."
    )
    caps = [

        list(PERIODOS)[a.lastindex - 1]
        for a in PER_OCR.finditer(fuente)
        if a[0].endswith("mente")
    ]
    if len(caps) > 1:
        revisar(
            len(caps) == len(ds)
            and tipo == "Nominal",
            "Separa los incisos con capitalizaciones diferentes."
        )
        avisos.append(
            "Se emparejaron capitalizaciones y destinos "
            "en el orden en que aparecen. Comprueba los incisos."
        )
    ids = []
    por = {
        j: []
        for j in range(3, 7)
    }
    principal = None
    otra = None
    # Clasificar cada período solicitado.
    for i, d in enumerate(ds):
        cap = (
            caps[i]
            if len(caps) > 1
            else c
        )
        if tipo == "Nominal":
            if d == cap:
                j = 1
            elif d == o:
                j = 2
            else:
                j = 3
            if j == 3:
                revisar(
                    otra in (None, cap),
                    "Carga por separado los dos destinos "
                    "con distinta capitalización del caso 3."
                )
                otra = cap
            else:
                revisar(
                    principal in (None, cap),
                    "Carga estos incisos nominales por separado."
                )
                principal = cap
        elif tipo == "Continua":
            j = 4
        else:
            revisar(
                o != d,
                "La tasa de origen ya tiene el período solicitado."
            )
            if PERIODOS[d] < PERIODOS[o]:

                j = 5
            else:
                j = 6
        if j not in ids:
            ids.append(j)
        if j >= 3:
            por[j].append(d)
    principal = principal or otra or c
    datos = [
        sorted(ids),
        r if tipo == "Nominal" else "",
        o,
        principal,
        por[3],
        otra if otra and otra != principal else "igual"
    ]

    for j in (4, 5, 6):
        datos.extend([
            r if j in ids else "",
            o,
            por[j]
        ])
    return (
        "tasas",
        datos + [
            "",
            "",
            "anual",
            365
        ]
    )

# ============================================================
# 10. RECONOCIMIENTO DE DEPÓSITOS, PAGOS Y DEUDAS
# ============================================================
def flujos_ocr(s, montos, avisos):
    # Deudas con diferentes tasas de interés.
    if "rendimiento" in s and "deuda" in s:
        antes, despues = s.split(
            "rendimiento",
            1
        )
        importes = list(
            MON.finditer(antes)
        )
        revisar(
            len(importes) >= 2,
            "Comprueba los importes y las fechas de las deudas."
        )
        plazo = plazos(despues)
        revisar(
            len(plazo) == 1,
            "Escribe la fecha del pago único."
        )
        a, u, _ = plazo[0]
        if "en meses" in despues:
            a = formato(
                numero(a)
                * float(razon("mensual", u)),
                10
            )
            u = "mensual"
        r, t, o, c = tasa_ocr(
            despues.split("?")[0].split("¿")[0],
            avisos
        )
        filas = []
        for i, im in enumerate(importes):
            frag = antes[
                im.end():
                importes[i+1].start()
                if i+1 < len(importes)
                else len(antes)
            ]
            pl = plazos(frag)
            revisar(

                len(pl) == 1
                and len(PCT.findall(frag)) == 1,
                "Comprueba el vencimiento y el interés "
                "de cada deuda."
            )
            x, uni, _ = pl[0]
            v, mod, ori, cap = tasa_ocr(
                frag,
                avisos
            )
            filas.append([

                formato(
                    numero(x)
                    * float(razon(u, uni)),
                    10
                ),

                importe(im[1]),
                v,
                mod,
                ori,
                cap
            ])
        avisos.append(
            "Se consideran capitales de hoy. "
            "Comprueba cada deuda y el rendimiento por separado."
        )
        return (
            "flujos",
            [
                "deudas",
                filas,
                a,
                r,
                t,
                o,
                c,
                u,
                365
            ]
        )

    # Depósitos y pagos con una tasa común.

    revisar(
        len(PCT.findall(s)) == 1,
        "Hay varias tasas. Recorta un solo ejercicio "
        "o revisa el modelo de flujos."
    )
    r, t, o, c = tasa_ocr(
        s,
        avisos
    )
    gastos = (
        "gasto" in s
        or "valor presente" in s
    )
    tiempos = plazos(s)
    revisar(
        len(tiempos) == len(montos)
        and tiempos,
        "Comprueba las fechas de cada movimiento "
        "y la fecha focal."
    )
    u = tiempos[0][1]
    revisar(
        all(
            y == u
            for _, y, _ in tiempos
        ),
        "Escribe las fechas en una misma unidad."
    )

    if gastos:
        filas = []
        a = "0"
        sec = tiempos
    else:
        revisar(
            "hoy" in s
            and "acumul" in s,
            "No está clara la fecha focal. "
            "Revisa los flujos manualmente."
        )
        filas = [
            ["0", importe(montos[0][1])]
        ]
        a = tiempos[-1][0]
        sec = tiempos[:-1]
    fecha = 0
    for (x, _, fin), im in zip(
        sec,
        montos[len(filas):]
    ):
        relativa = re.match(
            r"\s+(?:despues|mas tarde|luego)",
            s[fin:]
        )
        fecha = numero(x) + (
            fecha
            if relativa
            else 0
        )
        filas.append([
            formato(fecha, 10),
            importe(im[1])
        ])
    avisos.append(
        "Revisa las fechas acumuladas "
        "y los signos de los movimientos."
    )
    return (
        "flujos",
        [
            "vp" if gastos else "dep",
            filas,
            a,
            r,
            t,
            o,
            c,
            u,
            365
        ]
    )

# ============================================================
# 11. RECONOCIMIENTO DE PLANES DE PAGO
# ============================================================
def plan_ocr(s, avisos):
    montos = [
        importe(z[1])
        for z in MON.finditer(s)
    ]
    tasas = list(
        PCT.finditer(s)
    )
    def tramo(hasta, frag):
        v, mod, o, c = tasa_ocr(
            frag,
            avisos
        )
        return [
            str(hasta),
            v,
            mod,
            o,
            c
        ]
    # Precio desconocido con pago proporcional.
    if "mitad de su valor" in s:
        fechas = plazos(s)
        revisar(
            len(fechas) == 2
            and all(
                u == "mensual"
                for _, u, _ in fechas
            )
            and len(tasas) == 2
            and len(montos) == 1
            and "inicial" in s,
            "Revisa el porcentaje inicial, "
            "las dos fechas, el saldo y la tasa."
        )
        a, b = [
            numero(f[0])
            for f in fechas
        ]
        if (
            "mas tarde" in s
            or "despues" in s
        ):
            b += a
        return [
            "precio",
            f"{a:g} {b:g}",
            tasas[0][1],
            "50",
            montos[0],
            [
                tramo(
                    f"{b:g}",
                    s[tasas[-1].start():]
                )
            ],
            365
        ]
    # Cuotas decrecientes.
    revisar(
        "menos" in s and montos,
        "No se reconoce el patrón de las cuotas. "
        "Revisa el texto."
    )
    lista_fechas = re.search(

        r"(?:meses\s+|cancelarse\s+)"
        r"(\d+(?:\s*(?:,|y)\s*\d+)+)",
        s
    )

    revisar(
        lista_fechas,
        "Escribe las fechas como «meses 3, 7 y 12»."
    )
    fs = re.findall(
        r"\d+",
        lista_fechas[1]
    )

    fechas = " ".join(fs)
    if len(tasas) == 1 and len(montos) == 4:
        p, ini, saldo, paso = montos
        if not math.isclose(
            numero(p) - numero(ini),
            numero(saldo)
        ):
            avisos.append(
                "Saldo inconsistente. El precio menos "
                "la inicial da "
                + formato(
                    numero(p) - numero(ini)
                )
                + " y se leyó "
                + saldo
                + ". Corrige los importes antes de resolver."
            )
        return [
            "cuotas",
            fechas,
            p,
            ini,
            saldo,
            [
                tramo(
                    fs[-1],
                    s[tasas[0].start():]
                )
            ],
            365,
            paso
        ]

    # Cuotas con intereses variables.
    revisar(
        len(tasas) == 4
        and len(montos) == 1
        and "financia" in s,
        "Revisa el porcentaje financiado "
        "y las tasas de los tres tramos."
    )
    cortes = re.search(
        r"primeros\s+(\w+)\s+meses.*?"
        r"al mes\s+(\w+)",
        s
    )
    revisar(
        cortes,
        "Faltan las fechas de cambio de tasa."
    )

    limites = [

        str(PAL.get(x, x))

        for x in cortes.groups()

    ] + [fs[-1]]

    filas = [

        tramo(

            limites[i],

            s[
                m.start():

                tasas[i+2].start()
                if i < 2
                else len(s)
            ]
        )

        for i, m in enumerate(tasas[1:])
    ]

    avisos.append(

        "P representa el precio al contado. "
        "Revisa los meses de cambio de tasa."
    )

    return [

        "variable",

        fechas,

        tasas[0][1],

        "",

        "",

        filas,

        365,

        montos[0]
    ]

# ============================================================
# 12. INTERPRETACIÓN GENERAL DEL EJERCICIO
# ============================================================

def interpretar(texto):
    revisar(
        texto and texto.strip(),

        "No encontré texto. "
        "Recorta la foto o pega el enunciado."
    )
    revisar(
        len(texto) < 6000,
        "Recorta únicamente el encabezado de un ejercicio."
    )
    revisar(
        len(
            re.findall(
                r"(?m)^\s*\d{1,2}[.)]\s+(?=[A-Za-z¿])",

                texto
            )
        ) <= 1,
        "Hay varios ejercicios. "
        "Recorta uno solo o deja un solo enunciado."
    )

    s = normalizar(texto)
    avisos = []

    # --------------------------------------------------------
    # PLANES DE PAGO
    # --------------------------------------------------------
    if re.search(
        r"cuota|plan [abc]\b|mitad de su valor|"
        r"precio del articulo",
        s
    ):
        vals = plan_ocr(
            s,
            avisos
        )
        if "$" in s:

            avisos.append(
                "Se mantienen las unidades del enunciado, "
                "sin conversión monetaria."
            )
        return (
            "flujos",
            vals,
            " ".join(avisos)
        )
    tasas = list(
        PCT.finditer(s)
    )
    montos = list(
        MON.finditer(s)
    )

    if "interes simple" in s:
        raise ValueError(
            "Este cuaderno utiliza interés compuesto."
        )

    # --------------------------------------------------------
    # COMPARACIÓN DE ALTERNATIVAS
    # --------------------------------------------------------
    if (
        len(tasas) > 1
        and re.search(
            r"opcion|oferta|compar|alternativa",
            s
        )
        and not montos
    ):
        revisar(
            2 <= len(tasas) <= 10,
            "Se admiten de 2 a 10 ofertas."
        )
        period = periodos(
            re.split(
                r"asesor|indique|mejor|comparar|elegir",
                s
            )[-1]
        )

        revisar(
            period and re.search(

                r"asesor|indique|mejor|comparar|elegir",
                s
            ),
            "Especifica el período común de comparación."
        )

        vals = [
            "Crédito"
            if "credito" in s or "prestamo" in s
            else "Inversión",
            period[-1],
            len(tasas),
            365
        ]

        for i, m in enumerate(tasas):
            frag = s[
                m.start():
                tasas[i+1].start()
                if i+1 < len(tasas)
                else len(s)

            ].split("usted")[0]
            v, t, o, c = tasa_ocr(
                frag,
                avisos
            )
            vals.extend([
                f"Opción {i+1}",
                t,
                v,
                o,
                c
            ])
        tab = "comparar"
    # --------------------------------------------------------
    # FLUJOS FINANCIEROS
    # --------------------------------------------------------
    elif (
        len(montos) > 2
        or (
            "rendimiento" in s
            and "deuda" in s
        )
    ):
        tab, vals = flujos_ocr(
            s,
            montos,
            avisos
        )
    # --------------------------------------------------------
    # DUPLICACIÓN O TRIPLICACIÓN DEL CAPITAL
    # --------------------------------------------------------
    elif not montos and re.search(
        r"\b(?:duplica|triplica|cuadruplica)",
        s
    ):
        mult = next(
            v
            for x, v in [
                ("duplica", "2"),
                ("triplica", "3"),
                ("cuadruplica", "4")
            ]
            if x in s
        )
        avisos.append(
            "Se usa una unidad de capital "
            "para representar el múltiplo solicitado."
        )
        if tasas:
            v, tipo, o, c = tasa_ocr(
                s,
                avisos
            )
            vals = [
                "t",
                tipo,
                v,
                o,
                c,
                "1",
                mult,
                "",
                c if tipo == "Nominal" else o,
                365
            ]
        else:
            tiempos = plazos(s)
            revisar(
                len(tiempos) == 1,
                "Comprueba el plazo para multiplicar el capital."
            )
            tipo = modalidad(s)

            cap = next(

                (
                    list(PERIODOS)[x.lastindex - 1]

                    for x in PER_OCR.finditer(s)

                    if x[0].endswith("mente")
                ),

                "anual"
            )

            if tipo == "Nominal" and cap == "anual":

                avisos.append(

                    "Se asumió capitalización anual. "
                    "Comprueba la frecuencia."
                )

            vals = [

                "r",

                tipo,

                "",

                "anual",

                cap,

                "1",

                mult,

                *tiempos[0][:2],

                365
            ]

        tab = "capital"

    # --------------------------------------------------------
    # VALOR PRESENTE, FUTURO, TIEMPO O TASA
    # --------------------------------------------------------

    elif montos:

        revisar(

            len(tasas) <= 1,

            "Se detectaron varias tasas. "
            "Revisa los porcentajes."
        )

        importes = [

            importe(x[1])

            for x in montos
        ]

        tiempos = plazos(s)

        if len(importes) == 2:

            obj = "t" if tasas else "r"

            p, f = importes

        elif re.search(

            r"deposito inicial|valor presente|"
            r"depositar hoy|debe.*hoy|capital inicial|"
            r"se invirtio|cuanto.*hoy",

            s
        ):

            obj = "P"

            p, f = "", importes[0]

        else:

            obj = "F"

            p, f = importes[0], ""

        if obj == "r":

            tipo = modalidad(s)

            caps = [

                list(PERIODOS)[x.lastindex - 1]

                for x in PER_OCR.finditer(s)

                if x[0].endswith("mente")
            ]

            revisar(

                tipo != "Nominal" or caps,

                "Escribe la frecuencia de capitalización."
            )

            v = ""

            o = "anual"

            c = caps[0] if caps else "mensual"

            avisos.append(
                "Comprueba la referencia anual de la tasa buscada."
            )

        else:

            v, tipo, o, c = tasa_ocr(
                s,
                avisos
            )

        revisar(

            obj == "t" or len(tiempos) == 1,

            "Revisa el plazo y su unidad."
        )

        if obj == "t":

            x = ""

            u = c if tipo == "Nominal" else o

        else:

            x, u = tiempos[0][:2]

        tab = "capital"

        vals = [

            obj,
            tipo,
            v,
            o,
            c,
            p,
            f,
            x,
            u,
            365
        ]
    # --------------------------------------------------------
    # CONVERSIÓN DE TASAS
    # --------------------------------------------------------

    else:
        revisar(
            len(tasas) == 1,
            "Recorta una sola pregunta con "
            "su tasa y el signo %."
        )
        tab, vals = conversion_ocr(
            s,
            tasas[0],
            avisos
        )

    # --------------------------------------------------------
    # ADVERTENCIAS Y CONVENCIONES
    # --------------------------------------------------------
    if "$" in s or "€" in s:
        avisos.append(
            "Se conservan los importes originales. "
            "La etiqueta Bs del cuaderno no implica "
            "conversión de moneda."
        )
    if re.search(
        r"\b360\s+dias",
        s
    ):
        vals[
            3 if tab == "comparar" else -1
        ] = 360
    return (
        tab,
        vals,
        " ".join(
            dict.fromkeys(avisos)
        )
    )
print("✅ Módulo de interpretación financiera cargado.")

"""# 9. Interfaz"""

# ============================================================
# 1. LIBRERÍAS E ICONOS
# ============================================================

from urllib.parse import quote
import inspect

TRAZOS = {

    "tasas":
        '<circle cx="6" cy="6" r="3"/>'
        '<circle cx="18" cy="18" r="3"/>'
        '<path d="M20 4 4 20"/>',

    "capital":
        '<path d="M3 8 12 3 21 8H3ZM5 11v7m5-7v7m4-7v7m5-7v7M2 21h20"/>',

    "flujos":
        '<path d="M3 7h18m-5-5 5 5-5 5M21 17H3m5-5-5 5 5 5"/>',

    "ofertas":
        '<path d="M4 20V12M10 20V4M16 20V8M22 20H2"/>',

    "datos":
        '<rect x="4" y="2" width="16" height="20" rx="3"/>'
        '<path d="M8 7h8M8 12h1m3 0h1m3 0h.1M8 17h1m3 0h1m3 0h.1"/>',

    "resolver":
        '<path d="M4 12h16m-6-6 6 6-6 6"/>',

    "reiniciar":
        '<path d="M3 4v6h6M4 10a8.5 8.5 0 1 1 1 7"/>',

    "bajar":
        '<path d="M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4"/>',

    "auto":
        '<rect x="2" y="3" width="20" height="14" rx="3"/>'
        '<path d="M8 21h8M12 17v4"/>',

    "sol":
        '<circle cx="12" cy="12" r="4"/>'
        '<path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1"/>',

    "luna":
        '<path d="M21 14A9 9 0 0 1 10 3a8 8 0 0 0 11 11Z"/>',

    "todo":
        '<path d="M2 12l5 5L17 6m-6 9 2 2 9-10"/>',

    "quitar":
        '<path d="M6 6l12 12M6 18 18 6"/>'
}


def icono(nombre, color="#164b39"):

    return (

        f'<svg xmlns="http://www.w3.org/2000/svg" '
        f'width="22" height="22" viewBox="0 0 24 24" '
        f'fill="none" stroke="{color}" stroke-width="1.9" '
        f'stroke-linecap="round" stroke-linejoin="round">'

        + TRAZOS[nombre]

        + '</svg>'
    )


# ============================================================
# 2. CONTROL DE APARIENCIA
# ============================================================

TEMA_JS = """
(modo) => {

    const mq = window.matchMedia(
        '(prefers-color-scheme: dark)'
    );

    if (window.ecListener) {
        mq.removeEventListener(
            'change',
            window.ecListener
        );
    }

    const aplicar = () => {

        const urlTema = new URLSearchParams(
            location.search
        ).get('__theme');

        const oscuro =
            modo === 'Oscuro' ||
            (
                modo === 'Auto' &&
                (
                    urlTema
                    ? urlTema === 'dark'
                    : mq.matches
                )
            );

        [
            document.documentElement,
            document.body,
            ...document.querySelectorAll(
                'gradio-app,.gradio-container'
            )
        ].forEach(
            el => el.classList.toggle('dark', oscuro)
        );
    };

    window.ecListener = aplicar;

    mq.addEventListener('change', aplicar);

    aplicar();
}
"""


# ============================================================
# 3. CONFIGURACIÓN DEL TEMA GRADIO
# ============================================================

def tema_economico():

    tema = gr.themes.Soft(

        primary_hue="emerald",

        neutral_hue="slate",

        font=["Arial", "sans-serif"]
    )

    paleta = {

        "body_background_fill":
            ("#f5f3ea", "#0c1918"),

        "body_text_color":
            ("#163b31", "#eef7f2"),

        "body_text_color_subdued":
            ("#456258", "#b8ccc5"),

        "background_fill_primary":
            ("#ffffff", "#182d29"),

        "background_fill_secondary":
            ("#edf4ee", "#223e36"),

        "block_background_fill":
            ("#fffefa", "#152824"),

        "block_label_text_color":
            ("#204538", "#e4f2ea"),

        "block_title_text_color":
            ("#204538", "#e4f2ea"),

        "block_label_background_fill":
            ("transparent", "transparent"),

        "block_info_text_color":
            ("#466355", "#b8ccc5"),

        "border_color_primary":
            ("#d8e4d9", "#3f6057"),

        "border_color_accent":
            ("#1b7959", "#86dcb2"),

        "input_background_fill":
            ("#ffffff", "#11201e"),

        "input_border_color":
            ("#cbd8d0", "#52736a"),

        "input_placeholder_color":
            ("#62766d", "#aac1ba"),

        "color_accent_soft":
            ("#d5eee0", "#274c40"),

        "button_primary_background_fill":
            ("#f4c956", "#f4c956"),

        "button_primary_text_color":
            ("#123e31", "#123e31"),

        "button_secondary_background_fill":
            ("#eef5ed", "#263f38"),

        "button_secondary_text_color":
            ("#143e31", "#e6f4ec")
    }

    configuracion = {

        k: paleta[k.removesuffix("_dark")][
            int(k.endswith("_dark"))
        ]

        for k in inspect.signature(
            tema.set
        ).parameters

        if k.removesuffix("_dark") in paleta
    }

    return tema.set(**configuracion)


# ============================================================
# 4. CABECERA DE ECONOSOLVE
# ============================================================

def cabecera():

    barras = "".join(

        f'<rect x="{i*29+8}" y="{137-v}" '
        f'width="16" height="{v}" rx="3" '
        f'fill="#85c1a2" opacity=".24"/>'

        for i, v in enumerate(

            [
                8, 16, 25, 21, 31, 43, 34,
                52, 48, 67, 79, 73, 97, 117
            ]
        )
    )

    return f"""
    <div class="hero">

        <svg width="64" height="64"
             viewBox="0 0 74 74">

            <rect width="74"
                  height="74"
                  rx="20"
                  fill="#f6ce65"/>

            <g stroke="#114734"
               stroke-width="3"
               stroke-linejoin="round"
               stroke-linecap="round"
               fill="none">

                <path d="M15 32 29 19 39 26 56 11M46 11h10v10"/>

                <ellipse cx="28"
                         cy="42"
                         rx="14"
                         ry="5"/>

                <path d="M14 42v13c0 7 28 7 28 0V42m-28 6c0 7 28 7 28 0"/>

                <circle cx="49"
                        cy="47"
                        r="13"
                        fill="#f6ce65"/>

                <path d="M53 42h-5a2.6 2.6 0 0 0 0 5h2a2.6 2.6 0 0 1 0 5h-5M49 40v2m0 10v2"/>

            </g>

        </svg>

        <div>

            <small>
                SISTEMAS ECONÓMICOS · UNIDAD 3
            </small>

            <h1>
                Econo<span>Solve</span>
            </h1>

            Tasas de interés y capitalización continua

        </div>

        <svg class="mercado"
             viewBox="0 0 430 150">

            {barras}

            <path
                d="M2 122 63 96 110 103 163 78 216 86 256 65 290 71 340 43 365 50 414 12"
                fill="none"
                stroke="#f6ce65"
                stroke-width="3"/>

            <circle cx="414"
                    cy="12"
                    r="6"
                    stroke="#f6ce65"
                    stroke-width="3"
                    fill="#123e31"/>

        </svg>

    </div>
    """


# ============================================================
# 5. ESTILOS PERSONALIZADOS CSS
# ============================================================

CSS_APP = CSS_SALIDA + """

/* =====================================
   MODO CLARO
   ===================================== */

:root,.gradio-container{

    --fondo:#f5f3ea;
    --panel:#fffefa;
    --tinta:#153f32;
    --suave:#476457;
    --borde:#ceded5;
    --campo:#ffffff;
    --tenue:#edf5ed;
    --acento:#096248;
    --aviso:#fcf4dc;
    --error:#8a320e;
    --alerta:#fff2df;

    color-scheme:light;
}


/* =====================================
   MODO OSCURO
   ===================================== */

.dark,
.dark .gradio-container,
.gradio-container.dark{

    --fondo:#0c1918;
    --panel:#152824;
    --tinta:#e6f5ef;
    --suave:#b9d2c9;
    --borde:#426359;
    --campo:#11201e;
    --tenue:#213e35;
    --acento:#92e9bb;
    --aviso:#3a3320;
    --error:#ffcfaa;
    --alerta:#46291e;

    color-scheme:dark;
}


/* =====================================
   CONTENEDOR PRINCIPAL
   ===================================== */

html,
body,
gradio-app,
.gradio-container{

    background:var(--fondo)!important;
    color:var(--tinta)!important;
}

.gradio-container{

    max-width:1340px!important;
    margin:auto!important;

    padding:clamp(8px,2vw,25px)!important;
}


/* =====================================
   CABECERA
   ===================================== */

.hero{

    background:linear-gradient(
        110deg,
        #103a30,
        #165739
    );

    color:#f9fff8;

    display:flex;
    align-items:center;
    gap:20px;

    border-bottom:4px solid #f6ce65;
    border-radius:20px;

    padding:20px 28px;

    position:relative;
}

.hero h1{

    font:500 clamp(30px,4vw,50px)/1.1 Georgia!important;
    color:#fffbed!important;
    margin:3px 0!important;
}

.hero h1 span{

    color:#f6ce65;
}

.hero small{

    font:700 11px Arial;
    letter-spacing:1.5px;
    color:#c4e3d3;
}

.mercado{

    position:absolute;
    right:3%;
    width:38%;
    height:95%;
}


/* =====================================
   PESTAÑAS
   ===================================== */

#ec-main,
.ec-resultado,
#ec-main [role=tabpanel]{

    background:transparent!important;
    border:0!important;
    padding:0!important;
}

#ec-main>.tab-wrapper [role=tablist]{

    display:flex;
    gap:6px;
    padding:0!important;
    border:0!important;
}

#ec-main>.tab-wrapper [role=tab]{

    flex:1;

    display:flex;
    align-items:center;
    justify-content:center;

    gap:8px;

    background:var(--panel)!important;

    border:1px solid var(--borde)!important;

    color:var(--tinta)!important;

    border-radius:11px!important;

    font-weight:bold;

    padding:10px!important;
}

#ec-main>.tab-wrapper [role=tab][aria-selected=true]{

    background:#126446!important;
    color:white!important;
}

#ec-main>.tab-wrapper [role=tab]:after,
#ec-main>.tab-wrapper [role=tablist]:after{

    display:none!important;
}


/* =====================================
   TARJETAS Y PANELES
   ===================================== */

.ec-panel,
.ec-out{

    background:var(--panel)!important;
    border:1px solid var(--borde)!important;

    border-radius:18px;

    padding:clamp(12px,1.6vw,22px)!important;
    gap:13px!important;

    min-width:0;
}

.ec-section{

    display:flex;
    align-items:center;
    gap:10px;

    font:bold 19px Arial;

    color:var(--tinta);
}

.ec-section i{

    display:flex;

    border-radius:10px;
    padding:8px;

    background:var(--tenue);
    color:var(--acento);
}


/* =====================================
   MENSAJES
   ===================================== */

.ec-help,
.ec-nota{

    background:var(--aviso);

    padding:11px 14px;

    border:0;
    border-left:3px solid #daad46;
    border-radius:8px;

    font:14px/1.5 Arial;

    white-space:normal;
}

.ec-error{

    background:var(--alerta)!important;

    color:var(--error)!important;

    border-color:#d47b4c;
}

.ec-hint,
.ec-pie,
.ec-bottom{

    color:var(--suave)!important;

    white-space:normal;

    font-size:13px;
}

.ec-info{

    background:var(--tenue);

    color:var(--tinta);

    border-radius:12px;

    padding:14px;

    line-height:1.5;

    white-space:normal;

    font-size:14px;
}

.ec-info b{

    color:var(--acento);
}


/* =====================================
   CAMPOS DE ENTRADA
   ===================================== */

.ec-panel .form,
.ec-panel .block,
.ec-html,
#modo{

    background:transparent!important;
    box-shadow:none!important;
    border:0!important;
    padding:0!important;
}

.ec-panel .form{

    gap:10px!important;
}

.ec-panel label>span,
.ec-panel .block-label,
.ec-panel .label-wrap,
.ec-resultado [role=tab],
#modo label{

    color:var(--tinta)!important;
}

.ec-panel input,
.ec-panel textarea,
.ec-panel .wrap-inner{

    color:var(--tinta)!important;
}

.ec-panel input[data-testid=textbox],
.ec-panel textarea,
.ec-panel .wrap:has(>.wrap-inner){

    background:var(--campo)!important;
    border:1px solid var(--borde)!important;

    border-radius:10px!important;
}


/* =====================================
   SELECTORES
   ===================================== */

.ec-panel .label-wrap,
.ec-panel .token,
.ec-panel .token span{

    background:var(--tenue)!important;
    color:var(--tinta)!important;

    border-radius:9px;
}

.ec-panel .label-wrap{

    padding:11px!important;
}

.ec-panel ul[role=listbox],
.ec-panel .options{

    background:var(--campo)!important;
    color:var(--tinta)!important;
}

.ec-panel [role=option]{

    color:var(--tinta)!important;
}

.ec-panel [role=option]:hover,
.ec-panel [role=option][aria-selected=true],
.ec-panel .selected{

    background:var(--tenue)!important;
}

#casos .token{

    max-width:100%;
    white-space:normal;
}


/* =====================================
   BOTONES PRINCIPALES
   ===================================== */

.ec-primary,
.ec-secondary,
.ec-dl{

    font-weight:650!important;

    min-height:43px!important;

    border-radius:11px!important;

    display:flex;

    align-items:center;

    justify-content:center;

    gap:7px;
}

.ec-primary{

    background:#f4c956!important;
    color:#143b2e!important;

    border:1px solid #d9b343!important;
}

.ec-secondary,
.ec-dl{

    background:var(--tenue)!important;
    color:var(--tinta)!important;

    border:1px solid var(--borde)!important;
}

.ec-primary:hover,
.ec-secondary:hover,
.ec-dl:hover{

    filter:brightness(1.08);
}


/* =====================================
   BOTONES TODOS Y VACIAR
   ===================================== */

#todos,
#vaciar{

    border-radius:10px!important;

    box-shadow:none!important;

    min-height:37px;

    font-weight:600;

    gap:7px;
}

#todos{

    background:#ddf1e5!important;

    border:1px solid #b2dcc7!important;

    color:#12553e!important;
}

#vaciar{

    background:#fff2e6!important;

    border:1px solid #efd1b7!important;

    color:#83421c!important;
}

.dark #todos{

    background:#204a3e!important;

    border-color:#387560!important;

    color:#bcf6db!important;
}

.dark #vaciar{

    background:#432f26!important;

    border-color:#765039!important;

    color:#ffd5b5!important;
}

#todos:hover,
#vaciar:hover{

    filter:brightness(.94);
}


/* =====================================
   RESULTADOS
   ===================================== */

.ec-res,
.ec-pasos,
.ec-tabla,
.ec-graf,
.ec-nota:not(.ec-error),
.ec-help{

    color:var(--tinta)!important;
}

.ec-res{

    background:var(--tenue);

    border-color:var(--borde);

    padding:16px 18px;
}

.ec-res strong,
.ec-res small,
.ec-mini b,
.ec-resultado [role=tab][aria-selected=true]{

    color:var(--acento)!important;
}

.ec-mini div{

    color:var(--suave);
}

.ec-tit span{

    background:var(--tenue);

    color:var(--acento);
}

.ec-res .ec-mini,
.ec-paso,
.ec-graf>div,
.ec-oferta{

    border-color:var(--borde)!important;
}

.ec-oferta{

    border-bottom:1px solid;

    padding:10px 0!important;
}


/* =====================================
   TABLAS
   ===================================== */

.ec-tabla table tbody tr td{

    background:var(--campo)!important;

    color:var(--tinta)!important;
}

.gradio-container .ec-tabla tbody tr:nth-child(odd) td{

    background:var(--tenue)!important;

    color:var(--tinta)!important;
}

.gradio-container .ec-tabla tbody tr:nth-child(even) td{

    background:var(--campo)!important;

    color:var(--tinta)!important;
}

.ec-tabla th{

    background:#16513f!important;

    color:white!important;
}


/* =====================================
   FÓRMULAS Y GRÁFICAS
   ===================================== */

.ec-ecu,
.ec-graf img{

    background:#ffffff;

    color-scheme:light;

    border:1px solid var(--borde);

    border-radius:12px;
}

.ec-ecu small{

    color:#31584e!important;
}

.dark .ec-ecu{

    background:var(--campo);

    color-scheme:dark;
}

.dark .ec-ecu small{

    color:var(--suave)!important;
}

.dark .ec-ecu>div+div{

    border-color:var(--borde);
}

.dark .ec-ecu img{

    filter:invert(1) hue-rotate(180deg);

    mix-blend-mode:screen;
}


/* =====================================
   RESULTADOS DE MÚLTIPLES CASOS
   ===================================== */

.ec-lista{

    display:grid;

    gap:8px;
}

.ec-fila{

    display:flex;
    flex-wrap:wrap;

    justify-content:space-between;
    align-items:center;

    gap:5px;

    padding:12px;

    background:var(--tenue);

    border:1px solid var(--borde);

    border-radius:10px;

    color:var(--tinta);
}

.ec-fila b{

    font-size:17px;

    color:var(--acento);
}

.ec-det{

    margin:9px 0;

    border:1px solid var(--borde);

    border-radius:11px;

    overflow:hidden;

    color:var(--tinta);
}

.ec-det summary{

    padding:13px;

    background:var(--tenue);

    cursor:pointer;

    font-weight:650;

    color:var(--acento);
}

.ec-det>div{

    padding:10px;
}

.ec-bottom{

    text-align:center;
}


/* =====================================
   LECTOR DE IMÁGENES OCR
   ===================================== */

#herramientas{

    gap:12px!important;

    align-items:center!important;
}

#lector{

    border:1px solid var(--borde)!important;

    border-radius:15px!important;

    background:var(--panel)!important;

    overflow:hidden;
}

#lector .label-wrap{

    color:var(--tinta)!important;

    font-weight:600!important;

    padding:13px 16px!important;
}

#lector .form,
#herramientas>.form{

    background:transparent!important;

    border:0!important;

    box-shadow:none!important;
}

#lector textarea{

    background:var(--campo)!important;

    color:var(--tinta)!important;
}

#herramientas:has(#lector textarea){

    align-items:flex-start!important;
}


/* =====================================
   SELECTOR MINIMALISTA DE APARIENCIA
   ===================================== */

#herramientas>.form{

    flex:0 1 312px!important;

    min-width:285px!important;
}

#modo{

    width:100%!important;

    max-width:320px!important;

    overflow:visible!important;
}

#modo .wrap{

    display:flex!important;

    flex-wrap:nowrap!important;

    gap:3px!important;

    padding:4px!important;

    border-radius:24px!important;

    border:1px solid var(--borde);

    background:var(--panel);
}

#modo label{

    display:flex!important;

    flex:1 1 0!important;

    align-items:center;

    justify-content:center;

    min-width:0!important;

    padding:8px 5px!important;

    gap:5px!important;

    background:transparent!important;

    border:none!important;

    box-shadow:none!important;

    border-radius:20px!important;

    cursor:pointer;
}

#modo label span{

    font:600 13px Arial!important;

    color:inherit!important;
}

#modo label input{

    position:absolute!important;

    width:1px!important;

    height:1px!important;

    opacity:0;
}

#modo label:hover{

    background:var(--tenue)!important;
}

#modo label:has(input:checked){

    background:#126446!important;

    color:white!important;
}

#modo label:focus-within{

    outline:2px solid var(--acento);

    outline-offset:1px;
}

#modo label:before{

    content:"";

    width:16px;

    height:16px;

    background:currentColor;

    flex:none;
}


/* =====================================
   CAMPOS DINÁMICOS DE FLUJOS
   ===================================== */

.ec-panel:has(.op-deudas) #flu-tabla,
.ec-panel:not(:has(.op-deudas)) #flu-deudas,
.ec-panel:has(.op-plan) #flu-normal,
.ec-panel:has(.op-normal) #flu-plan,
.ec-panel:has(.op-variable) #flu-pb,
.ec-panel:has(.op-variable) #flu-pc,
.ec-panel:has(.op-precio) #flu-paso{

    display:none!important;
}

#flu-deudas,
#flu-tabla,
#flu-plan{

    min-width:0!important;

    max-width:100%;
}


/* =====================================
   DISEÑO RESPONSIVO
   ===================================== */

@media(max-width:820px){

    .mercado{
        display:none;
    }

    .hero{
        padding:16px;
        gap:12px;
    }

    .hero svg:first-child{
        width:48px;
        flex:none;
    }
}

@media(max-width:800px){

    #herramientas>.form,
    #modo{

        margin:auto!important;

        max-width:100%!important;
    }

    #herramientas{

        flex-direction:column-reverse!important;

        align-items:stretch!important;
    }

    #herramientas>.form,
    #herramientas>.block{

        flex-basis:auto!important;

        min-width:0!important;
    }
}

@media(max-width:700px){

    html,
    body,
    gradio-app,
    .gradio-container,
    .gradio-container>.main,
    #ec-main,
    #ec-main>[role=tabpanel]{

        min-width:0!important;

        max-width:100vw!important;

        width:100%!important;

        box-sizing:border-box!important;
    }

    .gradio-container>.main{

        padding:0!important;
    }

    #ec-main>.tab-wrapper .visually-hidden button{

        min-width:0!important;

        width:40px!important;

        font-size:9px!important;

        padding:0!important;
    }

    #ec-main>.tab-wrapper,
    #ec-main>.tab-wrapper [role=tablist]{

        height:auto!important;

        max-height:none!important;

        min-width:0!important;
    }

    #ec-main>.tab-wrapper [role=tablist]{

        display:grid!important;

        grid-template-columns:repeat(
            2,
            minmax(0,1fr)
        );

        overflow:visible!important;
    }

    #ec-main>.tab-wrapper [role=tab]{

        font-size:13px!important;

        min-width:0!important;

        min-height:38px!important;

        padding:6px!important;
    }

    .ec-panel,
    .ec-out{

        width:100%!important;

        max-width:100%!important;

        min-width:0!important;

        flex-basis:100%!important;

        padding:12px!important;
    }

    .ec-panel .form,
    .ec-out .ec-html,
    .ec-out .ec-resultado{

        min-width:0!important;

        max-width:100%!important;
    }

    .ec-panel .form{
        flex-wrap:wrap!important;
    }

    .hero{
        font-size:12px;
    }

    .hero small{
        font-size:9px;
    }

    .ec-resultado [role=tab]{

        font-size:13px!important;

        padding:7px!important;
    }
}

"""


# ============================================================
# 6. INCORPORACIÓN DE ICONOS
# ============================================================

for selector, nombre in [

    (
        f"#ec-main>.tab-wrapper [role=tab]:nth-child({j})",
        nombre
    )

    for j, nombre in enumerate(
        ["tasas", "capital", "flujos", "ofertas"],
        1
    )

] + [

    (".ec-primary", "resolver"),
    (".ec-secondary", "reiniciar"),
    (".ec-dl", "bajar")
]:

    url = "data:image/svg+xml," + quote(icono(nombre))

    CSS_APP += (

        selector

        + "::before{content:'';"

        + "display:inline-block;"

        + "width:19px;height:19px;"

        + "background:currentColor;"

        + "mask:url('" + url + "') center/contain no-repeat;"

        + "flex:none}"
    )


for selector, nombre in [

    (
        f"#modo label:nth-of-type({i})",
        nombre
    )

    for i, nombre in enumerate(
        ["auto", "sol", "luna"],
        1
    )

] + [

    ("#todos", "todo"),
    ("#vaciar", "quitar")
]:

    url = "data:image/svg+xml," + quote(icono(nombre))

    CSS_APP += (

        selector

        + "::before{content:'';"

        + "display:inline-block;"

        + "vertical-align:middle;"

        + "width:16px;height:16px;"

        + "background:currentColor;"

        + "mask:url('" + url + "') center/contain no-repeat;"

        + "margin-right:3px}"
    )


# ============================================================
# 7. COMPONENTES REUTILIZABLES
# ============================================================

PER = list(PERIODOS)

UNI = [
    (v.capitalize(), k)
    for k, v in UNIDADES.items()
]

BASE = [

    ("365 días", 365),

    ("360 días", 360)
]


def bloque(valor):

    return gr.HTML(

        valor,

        elem_classes="ec-html",

        container=False,

        padding=False,

        apply_default_css=False
    )


def seccion(icon, titulo):

    bloque(

        f'<div class="ec-section">'

        f'<i>{icono(icon, "currentColor")}</i>'

        f'{titulo}</div>'
    )


def lista(label, choices, value, **kw):

    return gr.Dropdown(

        label=label,

        choices=choices,

        value=value,

        interactive=True,

        filterable=False,

        min_width=135,

        **kw
    )


def caja(label, value, **kw):

    return gr.Textbox(

        label=label,

        value=str(value),

        lines=1,

        max_lines=1,

        interactive=True,

        min_width=120,

        **kw
    )


def notas(mensaje):

    return (
        '<div class="ec-nota">'
        + mensaje
        + '</div>'
    )


def vacio():

    return notas(

        "Completa los datos y pulsa "
        "<b>Resolver</b> para ver la respuesta, "
        "las fórmulas y las gráficas."
    )


# ============================================================
# 8. CONTROL DE RESULTADOS
# ============================================================

def calcular_vista(funcion, *valores):

    try:

        if funcion is lote:

            partes, ruta = lote(*valores)

        else:

            sol = funcion(*valores)

            partes = presentar(sol)

            if hasattr(sol, "figura_plan"):

                g = imagen(

                    sol.figura_plan,

                    "Descuento por mes de pago",

                    True
                )

                partes = (

                    *partes[:2],

                    '<div class="ec-graf">'
                    + g
                    + '</div>',

                    partes[3]
                )

            ruta = guardar_informe(partes)

        return (

            *partes,

            gr.update(
                visible=True,
                value=ruta
            ),

            gr.update(
                visible=True
            )
        )

    except (
        ValueError,
        ArithmeticError,
        TypeError
    ) as e:

        mensaje = (

            '<div class="ec-nota ec-error">'

            '<b>Revisa los datos.</b> '

            f'{esc(e)}</div>'
        )

        return (

            mensaje,

            "",

            "",

            "",

            gr.update(
                visible=False,
                value=None
            ),

            gr.update(
                visible=False
            )
        )


# ============================================================
# 9. BOTONES PRINCIPALES
# ============================================================

def botones():

    with gr.Row():

        ejecutar = gr.Button(

            "Resolver",

            variant="primary",

            elem_classes="ec-primary",

            min_width=125,

            scale=3
        )

        ejemplo = gr.Button(

            "Cargar ejemplo",

            elem_classes="ec-secondary",

            min_width=154,

            scale=3
        )

    return ejecutar, ejemplo


# ============================================================
# 10. PANEL DE RESULTADOS SIN EJEMPLO INICIAL
# ============================================================

def resultados(funcion, campos, ejecutar, ejemplo):

    with gr.Column(

        scale=12,

        min_width=390,

        elem_classes="ec-out"

    ):

        res = bloque(vacio())

        with gr.Column(
            visible=False
        ) as desglose:

            with gr.Tabs(
                elem_classes="ec-resultado"
            ):

                with gr.Tab("Procedimiento"):

                    pasos = bloque("")

                with gr.Tab("Gráficas"):

                    grafs = bloque("")

                with gr.Tab("Tabla"):

                    tabla = bloque("")

            descarga = gr.DownloadButton(

                "Descargar solución · HTML",

                value=None,

                visible=False,

                elem_classes="ec-dl"
            )

    salidas = [

        res,

        pasos,

        grafs,

        tabla,

        descarga,

        desglose
    ]

    def ejecutar_calculo(*args):

        return calcular_vista(
            funcion,
            *args
        )

    def limpiar():

        return (

            vacio(),

            gr.update(
                visible=False
            ),

            gr.update(
                visible=False,
                value=None
            )
        )

    ejecutar.click(

        fn=ejecutar_calculo,

        inputs=campos,

        outputs=salidas,

        show_progress="minimal",

        concurrency_id="calculos",

        concurrency_limit=1,

        api_name=False
    )

    eventos = [

        c.input

        for c in campos

        if hasattr(c, "input")

    ] + [ejemplo.click]

    gr.on(

        triggers=eventos,

        fn=limpiar,

        inputs=[],

        outputs=[
            res,
            desglose,
            descarga
        ],

        show_progress="hidden",

        queue=False,

        trigger_mode="always_last",

        api_name=False
    )

    return limpiar, [
        res,
        desglose,
        descarga
    ]


# ============================================================
# 11. DEFINICIÓN DE LOS SEIS CASOS
# ============================================================

OPCIONES = [

    ("1 · Nominal a periódica", 1),

    ("2 · Nominal a efectiva del período", 2),

    ("3 · Nominal a otro período", 3),

    ("4 · Continua a efectiva", 4),

    ("5 · Efectiva a plazo mayor", 5),

    ("6 · Efectiva a plazo menor", 6)
]


# ============================================================
# 12. RESOLUCIÓN SIMULTÁNEA DE CASOS
# ============================================================

def lote(
    ids,
    r,
    o,
    c,
    d3,
    c3,
    r4,
    o4,
    d4,
    r5,
    o5,
    d5,
    r6,
    o6,
    d6,
    p,
    t,
    u,
    base
):

    ids = sorted(
        set(map(int, ids or []))
    )

    exigir(

        ids and all(j in CASOS for j in ids),

        "Selecciona al menos un caso."
    )

    datos = {

        1: (r, o, c, [c]),

        2: (r, o, c, [o]),

        3: (
            r,
            o,
            c if c3 == "igual" else c3,
            d3
        ),

        4: (r4, o4, "mensual", d4),

        5: (r5, o5, "mensual", d5),

        6: (r6, o6, "mensual", d6)
    }

    validos = []

    errores = []

    for j in ids:

        tasa, ori, cap, ds = datos[j]

        if not ds:

            errores.append(
                f"Caso {j} · Indica el período buscado."
            )

        for d in ds or []:

            try:

                sol = convertir(

                    j,

                    tasa,

                    ori,

                    cap,

                    d,

                    base,

                    p.strip() or "1000",

                    t.strip() or "1",

                    u
                )

                if len(ds) > 1:

                    sol.titulo += " · " + d

                if "diaria" in (ori, cap, d, u):

                    sol.resumen += (
                        f" Base anual de {base} días."
                    )

                validos.append(

                    (
                        j,
                        sol,
                        presentar(sol)
                    )
                )

            except (
                ValueError,
                ArithmeticError,
                TypeError
            ) as e:

                errores.append(
                    f"Caso {j} · {d} · {e}"
                )

    exigir(
        validos,
        " | ".join(errores)
    )

    if len(validos) == 1 and not errores:

        partes = validos[0][2]

        return (
            partes,
            guardar_informe(partes)
        )

    avisos = "".join(

        f'<div class="ec-nota ec-error">'
        f'{esc(e)}</div>'

        for e in errores
    )

    resumen = (
        '<div class="ec-lista">'
        + avisos
    )

    for j, sol, partes in validos:

        resumen += (

            f'<div class="ec-fila">'

            f'<span>Caso {j}</span>'

            f'<b>{esc(sol.respuesta)}</b>'

            f'</div>'
        )

    resumen += '</div>'

    def secciones(indice):

        return "".join(

            f'<details class="ec-det"'
            f'{" open" if pos == 0 else ""}>'

            f'<summary>{esc(sol.titulo)}</summary>'

            f'<div>'

            f'<div class="ec-hint">'
            f'{esc(sol.resumen)}</div>'

            f'{partes[indice]}'

            f'</div></details>'

            for pos, (j, sol, partes)
            in enumerate(validos)
        )

    def imprimir(indice):

        return "".join(

            f'<h3>{esc(sol.titulo)}</h3>'

            + partes[indice]

            for j, sol, partes in validos
        )

    portada = avisos + "".join(

        partes[0]

        for j, sol, partes in validos
    )

    informe = guardar_informe(

        (
            portada,

            imprimir(1),

            imprimir(2),

            imprimir(3)
        )
    )

    return (

        (
            resumen,

            secciones(1),

            secciones(2),

            secciones(3)
        ),

        informe
    )


# ============================================================
# 13. DATOS DE EJEMPLO PARA CAPITAL Y PLAZO
# ============================================================

DATOS_CAP = {

    "F": (
        "Nominal", "8", "anual", "trimestral",
        "200", "", "1", "anual"
    ),

    "P": (
        "Continua", "7", "anual", "mensual",
        "", "24000", "15", "anual"
    ),

    "t": (
        "Nominal", "8", "anual", "trimestral",
        "600", "900", "", "trimestral"
    ),

    "r": (
        "Nominal", "", "anual", "semestral",
        "4800", "6888", "3", "anual"
    )
}


def resolver_monto(*args):

    sol = resolver_capital(*args)

    if "diaria" in args:

        sol.resumen += (
            f" Base anual de {args[-1]} días."
        )

    return sol


# ============================================================
# 14. CONEXIÓN ENTRE FORMULARIOS, EJEMPLOS Y OCR
# ============================================================

def conectar(
    fn,
    campos,
    botones_ui,
    ejemplos,
    cargar,
    extras=()
):

    ejecutar, ejemplo = botones_ui

    limpiar, salidas = resultados(

        fn,

        campos,

        ejecutar,

        ejemplo
    )

    destinos = (

        campos

        + list(extras)

        + salidas
    )

    def aplicar(datos):

        valores = cargar(
            list(datos)
        )

        exigir(

            len(valores) == len(campos) + len(extras),

            "Revisa la estructura de los datos."
        )

        return [

            *valores,

            *limpiar()
        ]

    ejemplo.click(

        fn=lambda k: aplicar(ejemplos(k)),

        inputs=campos[0],

        outputs=destinos,

        queue=False,

        api_name=False
    )

    return destinos, aplicar


def dias():

    with gr.Accordion(

        "Convención para tasas diarias",

        open=False
    ):

        return lista(
            "Días del año",
            BASE,
            365
        )


def multiples(label, opciones=None, **kw):

    return gr.Dropdown(

        choices=opciones or PER,

        value=[],

        multiselect=True,

        interactive=True,

        filterable=False,

        label=label,

        min_width=135,

        **kw
    )


# ============================================================
# 15. VISIBILIDAD DINÁMICA DE LOS CAMPOS
# ============================================================

def marca(clases):

    return (
        '<span aria-hidden="true" class="'
        + clases
        + '"></span>'
    )


def ver_tasas(ids):

    ids = set(map(int, ids or []))

    return marca(

        " ".join(

            "ver-" + str(j)

            for j in (0, 3, 4, 5, 6)

            if (

                ids & {1, 2, 3}

                if j == 0

                else j in ids
            )
        )
    )


for j in (0, 3, 4, 5, 6):

    CSS_APP += (

        f".ec-panel:not(:has(.ver-{j})) #grupo-{j}"

        + "{display:none!important}"
    )


for letra in ("r", "P", "F", "t", "cap"):

    CSS_APP += (

        f".ec-panel:has(.quita-{letra}) #monto-{letra}"

        + "{display:none!important}"
    )


for j in range(10):

    CSS_APP += (

        f".ec-panel:not(:has(.of-{j})) #oferta-{j}"

        + "{display:none!important}"
    )


CSS_APP += """

.ec-panel .ec-html:has(span[aria-hidden=true]){

    display:none!important;
}

"""


# ============================================================
# 16. PESTAÑA DE TASAS DE INTERÉS
# ============================================================

def vista_tasas():

    with gr.Row(equal_height=False):

        with gr.Column(

            scale=8,

            min_width=340,

            elem_classes="ec-panel"
        ):

            seccion(

                "tasas",

                "Conversión de tasas"
            )

            k = multiples(

                "Casos de la unidad 3 · elige uno o varios",

                OPCIONES,

                elem_id="casos"
            )

            # Botones de selección rápida.

            with gr.Row():

                todos = gr.Button(

                    "Todos",

                    elem_id="todos",

                    min_width=90
                )

                ninguno = gr.Button(

                    "Vaciar",

                    elem_id="vaciar",

                    min_width=90
                )

            indicador = bloque(
                ver_tasas([])
            )

            # Casos nominales.

            with gr.Column(elem_id="grupo-0"):

                bloque(

                    '<div class="ec-hint">'

                    'Los casos 1, 2 y 3 comparten '
                    'la tasa nominal.'

                    '</div>'
                )

                with gr.Row():

                    r = caja(
                        "Tasa nominal (%)",
                        ""
                    )

                    o = lista(
                        "Período nominal",
                        PER,
                        "anual"
                    )

                c = lista(
                    "Capitalización",
                    PER,
                    "mensual"
                )

                with gr.Column(elem_id="grupo-3"):

                    d3 = multiples(
                        "Caso 3 · períodos buscados"
                    )

                    c3 = lista(

                        "Capitalización del caso 3",

                        [
                            ("Usar la misma", "igual")
                        ]

                        + [
                            (x, x)
                            for x in PER
                        ],

                        "igual"
                    )

            campos = [
                k,
                r,
                o,
                c,
                d3,
                c3
            ]

            grupos = [
                indicador
            ]

            # Casos 4, 5 y 6.

            for j in (4, 5, 6):

                with gr.Column(
                    elem_id=f"grupo-{j}"
                ):

                    bloque(

                        f'<div class="ec-info">'

                        f'<b>Caso {j}</b> · '

                        f'{esc(CASOS[j])}'

                        f'</div>'
                    )

                    with gr.Row():

                        a = caja(

                            "Tasa continua (%)"

                            if j == 4

                            else "Tasa efectiva (%)",

                            ""
                        )

                        b = lista(

                            "Período de origen",

                            PER,

                            "mensual"

                            if j == 5

                            else "anual"
                        )

                    d = multiples(
                        "Períodos buscados"
                    )

                campos.extend([
                    a,
                    b,
                    d
                ])

            # Parámetros para las gráficas.

            with gr.Accordion(

                "Capital y plazo para las gráficas",

                open=False
            ):

                bloque(

                    '<div class="ec-hint">'

                    'Si dejas los importes vacíos, '
                    'la ilustración usa Bs 1 000 '
                    'y una unidad de plazo. '

                    'La conversión de tasas es independiente.'

                    '</div>'
                )

                with gr.Row():

                    p = caja(
                        "Capital (Bs)",
                        ""
                    )

                    t = caja(
                        "Plazo",
                        ""
                    )

                u = lista(
                    "Unidad",
                    UNI,
                    "anual"
                )

            campos.extend([
                p,
                t,
                u,
                dias()
            ])

            bloque(

                '<div class="ec-hint">'

                'Usa 18 para 18 % y 1,5 para 1,5 %. '
                'Escribe los importes sin separadores de miles.'

                '</div>'
            )

            btn = botones()

        # Datos que se cargan únicamente al pulsar el botón.

        def ejemplo(ids):

            return [

                ids or [3],

                "18",

                "anual",

                "mensual",

                ["trimestral"],

                "igual",

                "24",

                "anual",

                ["trimestral"],

                "2",

                "mensual",

                ["anual"],

                "14",

                "anual",

                ["mensual"],

                "1000",

                "1",

                "anual",

                365
            ]

        destinos, aplicar = conectar(

            lote,

            campos,

            btn,

            ejemplo,

            lambda v: v + [
                ver_tasas(v[0])
            ],

            grupos
        )

        k.input(

            fn=ver_tasas,

            inputs=k,

            outputs=indicador,

            queue=False,

            api_name=False
        )

        def atajo(boton, ids):

            boton.click(

                fn=lambda: [

                    ids,

                    ver_tasas(ids),

                    vacio(),

                    gr.update(
                        visible=False
                    ),

                    gr.update(
                        visible=False,
                        value=None
                    )
                ],

                outputs=[

                    k,

                    *grupos,

                    *destinos[-3:]
                ],

                queue=False,

                api_name=False
            )

        atajo(
            todos,
            list(range(1, 7))
        )

        atajo(
            ninguno,
            []
        )

        return destinos, aplicar


# ============================================================
# 17. PESTAÑA CAPITAL Y PLAZO
# ============================================================

def vista_capital():

    with gr.Row(equal_height=False):

        with gr.Column(

            scale=8,

            min_width=340,

            elem_classes="ec-panel"
        ):

            seccion(
                "capital",
                "Capital y plazo"
            )

            k = lista(

                "¿Qué quieres calcular?",

                [
                    (s, i)
                    for i, s in OBJETIVOS.items()
                ],

                "F"
            )

            estado = bloque(
                marca("quita-F")
            )

            with gr.Row():

                tipo = lista(
                    "Tipo de tasa",
                    list(TIPOS),
                    "Nominal"
                )

                with gr.Column(
                    min_width=120,
                    elem_id="monto-r"
                ):

                    r = caja(
                        "Tasa (%)",
                        ""
                    )

            with gr.Row():

                origen = lista(
                    "Período de la tasa",
                    PER,
                    "anual"
                )

                with gr.Column(
                    min_width=120,
                    elem_id="monto-cap"
                ):

                    cap = lista(
                        "Capitalización",
                        PER,
                        "mensual"
                    )

            with gr.Row():

                with gr.Column(
                    min_width=120,
                    elem_id="monto-P"
                ):

                    p = caja(
                        "Valor presente (Bs)",
                        ""
                    )

                with gr.Column(
                    min_width=120,
                    elem_id="monto-F"
                ):

                    f = caja(
                        "Valor futuro (Bs)",
                        ""
                    )

            with gr.Row():

                with gr.Column(
                    min_width=120,
                    elem_id="monto-t"
                ):

                    t = caja(
                        "Plazo",
                        ""
                    )

                u = lista(
                    "Unidad del tiempo",
                    UNI,
                    "anual"
                )

            campos = [

                k,
                tipo,
                r,
                origen,
                cap,
                p,
                f,
                t,
                u,
                dias()
            ]

            btn = botones()

        def forma(obj, mod):

            return marca(

                "quita-" + obj

                + (
                    " quita-cap"

                    if mod != "Nominal"

                    else ""
                )
            )

        gr.on(

            triggers=[
                k.input,
                tipo.input
            ],

            fn=forma,

            inputs=[
                k,
                tipo
            ],

            outputs=estado,

            queue=False,

            api_name=False
        )

        return conectar(

            resolver_monto,

            campos,

            btn,

            lambda j: [
                j,
                *DATOS_CAP[j],
                365
            ],

            lambda v: v + [
                forma(v[0], v[1])
            ],

            [estado]
        )


# ============================================================
# 18. DATOS DE EJEMPLO PARA FLUJOS FINANCIEROS
# ============================================================

DATOS_FLUJO = {

    "dep": (

        DEPOSITOS,

        "19",

        "1,5",

        "Efectiva",

        "mensual",

        "mensual",

        "mensual"
    ),

    "vp": (

        [
            (2, 850),
            (4, 5500),
            (6, 7800)
        ],

        "0",

        "5",

        "Nominal",

        "anual",

        "trimestral",

        "anual"
    ),

    "van": (

        FLUJOS_B,

        "0",

        "10",

        "Efectiva",

        "anual",

        "mensual",

        "anual"
    ),

    "deudas": (

        [
            [
                "24",
                "38000",
                "15",
                "Continua",
                "anual",
                "mensual"
            ],

            [
                "84",
                "24500",
                "2",
                "Efectiva",
                "mensual",
                "mensual"
            ]
        ],

        "60",

        "10",

        "Efectiva",

        "anual",

        "mensual",

        "mensual"
    )
}


CAB_DEUDA = [

    "Fecha",

    "Capital",

    "Tasa %",

    "Tipo",

    "Período",

    "Capitalización"
]


# ============================================================
# 19. RESOLUCIÓN DE FLUJOS CON TASA COMÚN
# ============================================================

def resolver_tabla(
    k,
    filas,
    a,
    r,
    tipo,
    origen,
    cap,
    u,
    base
):

    exigir(

        all(
            len(fila) == 2
            for fila in filas
        ),

        "La tabla necesita dos columnas, "
        "fecha e importe."
    )

    datos = [

        fila

        for fila in filas

        if any(

            x is not None
            and str(x).strip()

            for x in fila
        )
    ]

    sol = resolver_flujos(

        datos,

        a,

        r,

        tipo,

        origen,

        cap,

        u,

        base
    )

    sol.resumen += (

        f" Tasa de origen {tipo.lower()} "
        f"{origen} del "
        f"{porcentaje(numero(r)/100)}"

        + (

            f", capitalización {cap}."

            if tipo == "Nominal"

            else "."
        )
    )

    if "diaria" in (origen, cap, u):

        sol.resumen += (
            f" Base anual de {base} días."
        )

    return sol


# ============================================================
# 20. EJEMPLOS PARA PLANES DE PAGO
# ============================================================

PLANES = {

    "cuotas": [

        "3 7 12",

        "250000",

        "120000",

        "130000",

        [
            [
                "12",
                "3,5",
                "Efectiva",
                "bimestral",
                "mensual"
            ]
        ],

        365,

        "2500"
    ],

    "precio": [

        "4 9",

        "20",

        "50",

        "7000",

        [
            [
                "9",
                "5",
                "Efectiva",
                "semestral",
                "mensual"
            ]
        ],

        365,

        ""
    ],

    "variable": [

        "4 8 12",

        "80",

        "",

        "",

        [
            [
                "5",
                "12",
                "Continua",
                "anual",
                "mensual"
            ],

            [
                "8",
                "11",
                "Efectiva",
                "semestral",
                "mensual"
            ],

            [
                "12",
                "4",
                "Efectiva",
                "trimestral",
                "mensual"
            ]
        ],

        365,

        "1000"
    ]
}


# ============================================================
# 21. RESOLUCIÓN DE PLANES DE PAGO
# ============================================================

def resolver_plan(
    k,
    fechas,
    a,
    b,
    c,
    tramos,
    base,
    paso
):

    meses = [

        numero(z, "Mes")

        for z in re.split(
            r"[,;\s]+",
            fechas.strip()
        )

        if z
    ]

    exigir(

        2 <= len(meses) <= 30

        and meses[0] > 0

        and meses == sorted(set(meses)),

        "Usa entre 2 y 30 meses positivos, "
        "distintos y en orden creciente."
    )

    a = numero(
        a,
        "Precio o porcentaje"
    )

    exigir(
        a > 0,
        "Revisa el precio o porcentaje."
    )

    if k == "cuotas":

        inicial = numero(
            b,
            "Inicial"
        )

        saldo = numero(
            c,
            "Saldo"
        )

        exigir(

            0 <= inicial < a

            and saldo > 0

            and math.isclose(
                a - inicial,
                saldo,
                abs_tol=1e-7
            ),

            f"El saldo debe coincidir con el precio "
            f"menos la inicial ({formato(a-inicial)}). "
            f"Verifica el enunciado."
        )

    pasos = []

    limites = []

    desde = 0

    # Convertir todas las tasas a tasas mensuales.

    for fila in tramos:

        if not any(
            str(x or "").strip()
            for x in fila
        ):
            continue

        exigir(

            len(fila) == 5,

            "La tabla de tramos necesita cinco columnas."
        )

        hasta, v, tipo, o, cap = [

            str(z).strip()

            for z in fila
        ]

        hasta = numero(
            hasta,
            "Fin de tramo"
        )

        v = numero(
            v,
            "Interés de tramo"
        ) / 100

        tipo = tipo.capitalize()

        o = o.lower()

        cap = cap.lower()

        exigir(

            hasta > desde

            and tipo in TIPOS

            and o in PER

            and (
                tipo != "Nominal"
                or cap in PER
            ),

            "Revisa el orden de los meses, el tipo "
            "y el período de cada tasa."
        )

        _, paso_t = paso_tasa(

            tipo,

            v,

            o,

            "mensual",

            cap,

            base
        )

        pasos.append(

            (
                f"Mes {formato(desde)} a "
                f"{formato(hasta)}. "

                + paso_t[0],

                *paso_t[1:]
            )
        )

        limites.append(

            (
                desde,

                hasta,

                log_factor(
                    tipo,
                    v,
                    o,
                    "mensual",
                    cap,
                    base
                )
            )
        )

        desde = hasta

    exigir(

        desde >= meses[-1],

        "La última tasa debe cubrir el último vencimiento."
    )

    # Calcular los factores de descuento.

    D = []

    for t in meses:

        dur = [

            max(
                0,
                min(t, h) - d
            )

            for d, h, L in limites
        ]

        desc = factor(

            -sum(

                z * tr[2]

                for z, tr in zip(
                    dur,
                    limites
                )
            )
        )

        D.append(desc)

        pasos.append(

            (
                f"Descuenta el pago del mes {formato(t)}. "
                f"Meses por tramo: "

                + ", ".join(
                    formato(z)
                    for z in dur
                ),

                r"D(t)=\prod_h(1+i_h)^{-n_h}",

                rf"D({tex(t)})\approx {tex(desc)}"
            )
        )

    sol = Solucion(

        "Plan de pagos",

        0,

        "",

        "La fecha focal es hoy. "
        "Los vencimientos se expresan en meses.",

        pasos
    )

    pagos = []

    filas = []

    # --------------------------------------------------------
    # PRECIO AL CONTADO DESCONOCIDO
    # --------------------------------------------------------

    if k == "precio":

        exigir(

            len(meses) == 2,

            "Se requieren las fechas del pago "
            "proporcional y del saldo final."
        )

        h = numero(
            b,
            "Segundo porcentaje"
        ) / 100

        final = numero(
            c,
            "Último pago"
        )

        f = 1 - a/100 - h*D[0]

        exigir(

            0 < a < 100

            and 0 < h < 1

            and f > 0

            and final > 0,

            "Revisa porcentajes e importe final."
        )

        precio = final * D[1] / f

        sol.valor = precio

        sol.titulo = "Precio al contado"

        sol.respuesta = dinero(precio)

        pasos.append(

            (
                "Despeja el precio con las fracciones "
                "inicial y diferida.",

                r"P=\frac{F D_2}{1-a-h D_1}",

                rf"P=\frac{{{tex(final)}\cdot {tex(D[1])}}}"
                rf"{{{tex(f)}}}"
                rf"\approx {tex(round(precio,2))}"
            )
        )

        pagos = [

            precio * h,

            final
        ]

        filas.append([

            "0",

            dinero(precio*a/100),

            "1",

            dinero(precio*a/100)
        ])

        saldo = precio * (
            1 - a/100
        )

    # --------------------------------------------------------
    # CUOTAS DECRECIENTES
    # --------------------------------------------------------

    else:

        g = numero(
            paso,
            "Disminución"
        )

        exigir(

            g >= 0,

            "La disminución debe ser positiva o cero."
        )

        A = sum(D)

        B = g * sum(

            j * d

            for j, d in enumerate(D)
        )

        pasos.append(

            (
                "Cada cuota disminuye en "

                + dinero(g)

                + ". S es el saldo financiado.",

                r"S=\sum_{j=0}^{n-1}(X-jg)D_{j+1}",

                rf"S={tex(A)}X-{tex(B)}"
            )
        )

        # Cuotas expresadas en función de P.

        if k == "variable":

            exigir(

                a <= 100,

                "El porcentaje financiado debe estar "
                "entre 0 y 100."
            )

            m = a / 100 / A

            sol.titulo = (
                "Cuotas en función del precio P"
            )

            sol.valor = m

            sol.respuesta = (

                f"Primera cuota = {formato(m,8)} P "
                f"+ {formato(B/A,2)}"
            )

            sol.resumen += (

                " P es el precio de contado. "
                "La gráfica muestra el descuento "
                "de cada vencimiento."
            )

            pasos.append(

                (
                    "Sustituye el porcentaje financiado "
                    "del precio.",

                    r"X=\frac{aP+B}{A}",

                    rf"X\approx {tex(m)}P+{tex(B/A)}"
                )
            )

            sol.tablas.append(

                (
                    [
                        "Mes",
                        "Cuota en función de P",
                        "Descuento"
                    ],

                    [

                        [

                            formato(t),

                            f"{formato(m,8)} P "
                            f"{'+' if B/A-j*g>=0 else '−'} "
                            f"{formato(abs(B/A-j*g),2)}",

                            formato(D[j], 8)
                        ]

                        for j, t in enumerate(meses)
                    ]
                )
            )

            fig, ax = lienzo(

                "Descuento acumulado por vencimiento"
            )

            ax.plot(

                [0] + meses,

                [1] + D,

                color=VERDE,

                marker="o",

                linewidth=2
            )

            ax.set(

                xlabel="Mes del pago",

                ylabel="Factor de descuento",

                xticks=[0] + meses
            )

            ax.grid(alpha=.2)

            sol.figura_plan = png(fig)

            return sol

        # Cuotas con saldo conocido.

        x = (saldo + B) / A

        pagos = [

            x - j*g

            for j in range(len(meses))
        ]

        exigir(

            min(pagos) > 0,

            "La disminución produce una cuota no positiva."
        )

        sol.valor = x

        sol.respuesta = (
            "Primera cuota · "
            + dinero(x)
        )

        pasos.append(

            (
                "Despeja la primera cuota.",

                r"X=\frac{S+B}{A}",

                rf"X=\frac{{{tex(saldo)}+{tex(B)}}}"
                rf"{{{tex(A)}}}"
                rf"\approx {tex(round(x,2))}"
            )
        )

    # Verificar equivalencia financiera.

    exigir(

        math.isclose(

            sum(

                v*d

                for v, d in zip(
                    pagos,
                    D
                )
            ),

            saldo,

            rel_tol=1e-8
        ),

        "Revisa la equivalencia de los pagos."
    )

    filas.extend(

        [
            [
                formato(t),
                dinero(v),
                formato(d, 8),
                dinero(v*d)
            ]

            for t, v, d in zip(
                meses,
                pagos,
                D
            )
        ]
    )

    sol.tablas.append(

        (
            [
                "Mes",
                "Pago",
                "Descuento",
                "Valor presente"
            ],

            filas
        )
    )

    sol.graficas.append(

        (
            "movimientos",

            [(0, saldo)]

            + [
                (t, -v)
                for t, v in zip(
                    meses,
                    pagos
                )
            ],

            0,

            "mensual",

            0,

            0
        )
    )

    return sol


# ============================================================
# 22. RESOLUCIÓN DE DEUDAS CON TASAS DIFERENTES
# ============================================================

def resolver_mov(
    k,
    tabla,
    deudas,
    a,
    r,
    tipo,
    ori,
    cap,
    u,
    base,
    fechas,
    pa,
    pb,
    pc,
    tramos,
    paso
):

    if k in PLANES:

        return resolver_plan(

            k,

            fechas,

            pa,

            pb,

            pc,

            tramos,

            base,

            paso
        )

    if k != "deudas":

        return resolver_tabla(

            k,

            tabla,

            a,

            r,

            tipo,

            ori,

            cap,

            u,

            base
        )

    movimientos = []

    pasos = []

    filas = []

    for fila in deudas:

        if not any(

            str(x or "").strip()

            for x in fila
        ):
            continue

        exigir(

            len(fila) == 6,

            "Cada deuda necesita seis columnas."
        )

        t, p, v, mod, o, c = [

            str(x).strip()

            for x in fila
        ]

        mod = mod.capitalize()

        o = o.lower()

        c = c.lower()

        exigir(

            mod in TIPOS

            and o in PER

            and (
                mod != "Nominal"
                or c in PER
            ),

            "Revisa tipo, período y capitalización "
            "de cada deuda."
        )

        t = numero(
            t,
            "Vencimiento"
        )

        p = numero(
            p,
            "Capital"
        )

        v = numero(
            v,
            "Tasa de deuda"
        ) / 100

        exigir(

            t >= 0 and p > 0,

            "Revisa los vencimientos y capitales."
        )

        i, paso_t = paso_tasa(

            mod,

            v,

            o,

            u,

            c,

            base
        )

        f = p * factor(

            log_factor(
                mod,
                v,
                o,
                u,
                c,
                base
            ) * t
        )

        movimientos.append([
            t,
            f
        ])

        detalle = (

            f"Deuda {len(movimientos)} · "

            f"{porcentaje(v)} {mod.lower()} {o}"
        )

        if mod == "Nominal":

            detalle += (
                f" con capitalización {c}"
            )

        pasos.extend([

            (
                detalle + ". " + paso_t[0],

                *paso_t[1:]
            ),

            (
                "Acumula el capital hasta su vencimiento.",

                r"F=P(1+i)^t",

                rf"{tex(p)}(1+({tex(i)}))^{{{tex(t)}}}"
                rf"\approx {tex(round(f,2))}"
            )
        ])

        filas.append([

            formato(t),

            dinero(p),

            porcentaje(i),

            dinero(f)
        ])

    sol = resolver_flujos(

        movimientos,

        a,

        r,

        tipo,

        ori,

        cap,

        u,

        base
    )

    sol.titulo = "Pago único equivalente"

    sol.resumen += (

        f" Capitales contratados hoy. "

        f"Rendimiento {tipo.lower()} "
        f"{ori} de {r} %."
    )

    sol.pasos = pasos + sol.pasos

    sol.tablas.insert(

        0,

        (
            [
                "Vencimiento",
                "Capital",
                "Tasa " + u,
                "Importe al vencer"
            ],

            filas
        )
    )

    return sol


# ============================================================
# 23. PESTAÑA DE FLUJOS FINANCIEROS
# ============================================================

def vista_flujos():

    with gr.Row(equal_height=False):

        with gr.Column(

            scale=9,

            min_width=360,

            elem_classes="ec-panel"
        ):

            seccion(
                "flujos",
                "Depósitos y pagos"
            )

            k = lista(

                "Operación",

                [
                    (
                        "Depósitos acumulados",
                        "dep"
                    ),

                    (
                        "Valor presente de pagos",
                        "vp"
                    ),

                    (
                        "Inversión y cobros",
                        "van"
                    ),

                    (
                        "Deudas con tasas propias",
                        "deudas"
                    ),

                    (
                        "Cuotas decrecientes",
                        "cuotas"
                    ),

                    (
                        "Precio con pago proporcional",
                        "precio"
                    ),

                    (
                        "Cuotas en función del precio",
                        "variable"
                    )
                ],

                "dep"
            )

            marca_flujo = bloque(
                '<span class="op-dep op-normal"></span>'
            )

            # ----------------------------------------
            # FORMULARIO DE MOVIMIENTOS
            # ----------------------------------------

            with gr.Column(elem_id="flu-normal"):

                with gr.Row():

                    tipo = lista(
                        "Tipo de tasa",
                        list(TIPOS),
                        "Efectiva"
                    )

                    r = caja(
                        "Tasa de traslado (%)",
                        ""
                    )

                with gr.Row():

                    ori = lista(
                        "Período de la tasa",
                        PER,
                        "mensual"
                    )

                    cap = lista(
                        "Capitalización (nominal)",
                        PER,
                        "mensual"
                    )

                with gr.Row():

                    u = lista(
                        "Unidad del tiempo",
                        UNI,
                        "mensual"
                    )

                    a = caja(
                        "Fecha focal",
                        ""
                    )

                bloque(

                    '<div class="ec-hint">'

                    'Cuenta desde hoy (0). '
                    'Edita con doble clic. '
                    'Los retiros llevan signo negativo.'

                    '</div>'
                )

                tabla = gr.Dataframe(

                    elem_id="flu-tabla",

                    value=[["", ""]],

                    headers=[
                        "Fecha",
                        "Importe (Bs)"
                    ],

                    datatype="str",

                    type="array",

                    column_count=2,

                    interactive=True,

                    show_label=False,

                    max_height=260
                )

                with gr.Column(elem_id="flu-deudas"):

                    bloque(

                        '<div class="ec-info">'

                        'Cada fila parte del capital de hoy. '
                        'Indica la fecha de vencimiento en '
                        'la unidad elegida. '

                        'Solo las tasas nominales usan '
                        'la última columna. '

                        'La tasa superior traslada los '
                        'importes al pago único.'

                        '</div>'
                    )

                    deudas = gr.Dataframe(

                        value=[[""] * 6],

                        headers=CAB_DEUDA,

                        datatype="str",

                        type="array",

                        column_count=6,

                        interactive=True,

                        show_label=False,

                        max_height=260
                    )

                with gr.Row():

                    mas = gr.Button(

                        "+ Movimiento",

                        size="sm",

                        min_width=100
                    )

                    menos = gr.Button(

                        "− Última fila",

                        size="sm",

                        min_width=100
                    )

            # ----------------------------------------
            # FORMULARIO DE PLANES DE PAGO
            # ----------------------------------------

            with gr.Column(elem_id="flu-plan"):

                fechas = caja(

                    "Meses de pago, separados por espacios",

                    ""
                )

                with gr.Row():

                    pa = caja(
                        "Precio al contado",
                        ""
                    )

                    with gr.Column(

                        min_width=120,

                        elem_id="flu-pb"
                    ):

                        pb = caja(
                            "Cuota inicial",
                            ""
                        )

                with gr.Row():

                    with gr.Column(

                        min_width=120,

                        elem_id="flu-pc"
                    ):

                        pc = caja(
                            "Saldo financiado",
                            ""
                        )

                    with gr.Column(

                        min_width=120,

                        elem_id="flu-paso"
                    ):

                        paso = caja(
                            "Disminución por cuota",
                            ""
                        )

                bloque(

                    '<div class="ec-hint">'

                    'Cada fila contiene la tasa desde el '
                    'fin del tramo anterior. '

                    'La primera empieza en el mes 0. '
                    'Solo el tipo Nominal necesita capitalización.'

                    '</div>'
                )

                tramos = gr.Dataframe(

                    value=[[""] * 5],

                    headers=[

                        "Hasta mes",

                        "Tasa %",

                        "Tipo",

                        "Período",

                        "Capitalización"
                    ],

                    datatype="str",

                    type="array",

                    column_count=5,

                    interactive=True,

                    show_label=False,

                    max_height=235
                )

            plan = [

                fechas,

                pa,

                pb,

                pc,

                tramos,

                paso
            ]

            campos = [

                k,

                tabla,

                deudas,

                a,

                r,

                tipo,

                ori,

                cap,

                u,

                dias(),

                *plan
            ]

            btn = botones()

        # Actualizar los campos según la operación.

        def forma(j):

            es = j in PLANES

            labels = {

                "cuotas": [

                    "Precio al contado",

                    "Inicial",

                    "Saldo financiado"
                ],

                "precio": [

                    "Inicial (%)",

                    "Pago diferido (%)",

                    "Pago final"
                ],

                "variable": [

                    "Porcentaje financiado",

                    None,

                    None
                ]

            }.get(

                j,

                [
                    "Precio",
                    "Inicial",
                    "Saldo"
                ]
            )

            clase = (
                "op-plan"
                if es
                else "op-normal"
            )

            return [

                f'<span class="op-{j} {clase}"></span>',

                *[

                    gr.update(
                        label=x or "Importe"
                    )

                    for x in labels
                ]
            ]

        # Preparar datos procedentes del OCR o ejemplos.

        def cargar(v):

            j = v[0]

            esp = j == "deudas"

            es = j in PLANES

            if es:

                fechas1, x, y, z, tr, b = v[1:7]

                inc = (
                    v[7]
                    if len(v) > 7
                    else ""
                )

                filas = [["", ""]]

                a1 = ""

                r1 = ""

                t1 = "Efectiva"

                o1 = "mensual"

                c1 = "mensual"

                u1 = "mensual"

            else:

                (
                    _,
                    filas,
                    a1,
                    r1,
                    t1,
                    o1,
                    c1,
                    u1,
                    b
                ) = v

                fechas1 = x = y = z = inc = ""

                tr = [[""] * 5]

            filas = [

                list(map(str, f))

                for f in filas
            ]

            vis = forma(j)

            extras = [

                gr.update(

                    value=val,

                    label=upd["label"]
                )

                for val, upd in zip(

                    [x, y, z],

                    vis[1:]
                )
            ]

            return [

                j,

                [["", ""]] if esp else filas,

                filas if esp else [[""] * 6],

                a1,

                r1,

                t1,

                o1,

                c1,

                u1,

                b,

                fechas1,

                *extras,

                tr,

                inc,

                vis[0]
            ]

        k.input(

            fn=forma,

            inputs=k,

            outputs=[
                marca_flujo,
                pa,
                pb,
                pc
            ],

            queue=False,

            api_name=False
        )

        def ejemplo(j):

            return [

                j,

                *(

                    PLANES[j]

                    if j in PLANES

                    else [
                        *DATOS_FLUJO[j],
                        365
                    ]
                )
            ]

        destinos, aplicar = conectar(

            resolver_mov,

            campos,

            btn,

            ejemplo,

            cargar,

            [marca_flujo]
        )

        # Agregar y eliminar movimientos.

        def editar(boton, agregar):

            def cambiar(j, datos, deu):

                esp = j == "deudas"

                filas = (
                    deu
                    if esp
                    else datos
                )

                vac = [""] * (
                    6 if esp else 2
                )

                resultado = (

                    (filas + [vac])[:30]

                    if agregar

                    else filas[:-1] or [vac]
                )

                return [

                    gr.skip()
                    if esp
                    else resultado,

                    resultado
                    if esp
                    else gr.skip(),

                    vacio(),

                    gr.update(
                        visible=False
                    ),

                    gr.update(
                        visible=False,
                        value=None
                    )
                ]

            boton.click(

                fn=cambiar,

                inputs=[
                    k,
                    tabla,
                    deudas
                ],

                outputs=[

                    tabla,

                    deudas,

                    *destinos[-3:]
                ],

                queue=False,

                api_name=False
            )

        editar(
            mas,
            True
        )

        editar(
            menos,
            False
        )

        return destinos, aplicar


# ============================================================
# 24. RESOLUCIÓN DE COMPARACIÓN DE ALTERNATIVAS
# ============================================================

def resolver_ofertas(
    criterio,
    destino,
    n,
    base,
    *celdas
):

    ofertas = [

        tuple(
            celdas[j:j+5]
        )

        for j in range(
            0,
            int(n) * 5,
            5
        )
    ]

    sol = comparar(

        ofertas,

        destino,

        criterio,

        base
    )

    if (

        destino == "diaria"

        or any(

            "diaria" in fila

            for fila in ofertas
        )
    ):

        sol.resumen += (
            f" Base anual de {base} días."
        )

    return sol


# ============================================================
# 25. PESTAÑA DE COMPARACIÓN DE ALTERNATIVAS
# ============================================================

def vista_ofertas():

    with gr.Row(equal_height=False):

        with gr.Column(

            scale=9,

            min_width=340,

            elem_classes="ec-panel"
        ):

            seccion(

                "ofertas",

                "Comparar alternativas"
            )

            criterio = gr.Radio(

                [
                    "Crédito",
                    "Inversión"
                ],

                value="Crédito",

                label="Criterio de elección",

                interactive=True
            )

            with gr.Row():

                destino = lista(

                    "Período común",

                    PER,

                    "semestral"
                )

                n = lista(

                    "Cantidad de ofertas",

                    list(range(2, 11)),

                    2
                )

            bloque(

                '<div class="ec-hint">'

                'Con las demás condiciones iguales, '
                'se busca el menor costo del crédito '
                'o el mayor rendimiento de la inversión.'

                '</div>'
            )

            def mostrar(num):

                return marca(

                    " ".join(

                        f"of-{j}"

                        for j in range(
                            int(num)
                        )
                    )
                )

            cantidad = bloque(
                mostrar(2)
            )

            grupos = [
                cantidad
            ]

            campos = [

                criterio,

                destino,

                n,

                dias()
            ]

            for j in range(10):

                with gr.Column(

                    elem_id=f"oferta-{j}",

                    elem_classes="ec-oferta"
                ):

                    with gr.Row():

                        nombre = caja(

                            "Oferta " + str(j+1),

                            f"Opción {j+1}"
                        )

                        tipo = lista(

                            "Tipo de tasa",

                            list(TIPOS),

                            "Efectiva"
                        )

                    with gr.Row():

                        r = caja(
                            "Tasa (%)",
                            ""
                        )

                        origen = lista(
                            "Período",
                            PER,
                            "anual"
                        )

                        cap = lista(

                            "Capitalización (nominal)",

                            PER,

                            "mensual"
                        )

                    campos.extend([

                        nombre,

                        tipo,

                        r,

                        origen,

                        cap
                    ])

            btn = botones()

        def cargar(v):

            for j in range(10):

                if j >= v[2]:

                    v.extend([

                        f"Opción {j+1}",

                        "Efectiva",

                        "",

                        "anual",

                        "mensual"
                    ])

            return v + [
                mostrar(v[2])
            ]

        n.input(

            fn=mostrar,

            inputs=n,

            outputs=cantidad,

            queue=False,

            api_name=False
        )

        return conectar(

            resolver_ofertas,

            campos,

            btn,

            lambda _: [

                "Crédito",

                "semestral",

                len(OFERTAS),

                365,

                *[

                    x

                    for fila in OFERTAS

                    for x in fila
                ]
            ],

            cargar,

            grupos
        )


# ============================================================
# 26. CONSTRUCCIÓN DE LA INTERFAZ PRINCIPAL
# ============================================================

def construir_app():

    with gr.Blocks(

        title="EconoSolve · Sistemas Económicos",

        analytics_enabled=False,

        delete_cache=(3600, 86400)

    ) as interfaz:

        # ----------------------------------------
        # CABECERA
        # ----------------------------------------

        bloque(
            cabecera()
        )

        # ----------------------------------------
        # HERRAMIENTAS PRINCIPALES
        # ----------------------------------------

        with gr.Row(

            elem_id="herramientas",

            equal_height=False
        ):

            # ------------------------------------
            # LECTOR DE IMÁGENES
            # ------------------------------------

            with gr.Accordion(

                "Leer ejercicio desde una imagen",

                open=False,

                elem_id="lector"
            ):

                bloque(

                    '<div class="ec-hint">'

                    'Recorta un solo enunciado impreso, '
                    'sin solución ni gráficos. '

                    'La imagen se procesa en el entorno '
                    'de Python. '

                    'También puedes pegar texto.'

                    '</div>'
                )

                with gr.Row():

                    foto = gr.Image(

                        type="pil",

                        sources=[
                            "upload",
                            "clipboard"
                        ],

                        label="Enunciado",

                        height=182,

                        format="png",

                        min_width=190
                    )

                    with gr.Column(
                        min_width=200
                    ):

                        texto = gr.Textbox(

                            label="Texto detectado · puedes corregirlo",

                            lines=5,

                            max_lines=10,

                            placeholder=(
                                "Sube una foto o escribe "
                                "aquí el ejercicio."
                            ),

                            interactive=True
                        )

                        aplicar_texto = gr.Button(

                            "Aplicar texto",

                            size="sm",

                            elem_classes="ec-secondary"
                        )

                estado = bloque("")

            # ------------------------------------
            # SELECTOR DE MODO CLARO Y OSCURO
            # ------------------------------------

            modo = gr.Radio(

                [
                    "Auto",
                    "Claro",
                    "Oscuro"
                ],

                value="Auto",

                label="Apariencia",

                show_label=False,

                interactive=True,

                elem_id="modo",

                min_width=275,

                scale=0
            )

        # Aplicar tema al iniciar.

        interfaz.load(

            fn=None,

            inputs=modo,

            outputs=None,

            js=TEMA_JS
        )

        # Cambiar tema sin reiniciar la aplicación.

        modo.input(

            fn=None,

            inputs=modo,

            outputs=None,

            js=TEMA_JS
        )

        # ----------------------------------------
        # PESTAÑAS PRINCIPALES
        # ----------------------------------------

        nombres = {

            "tasas": "Tasas",

            "capital": "Capital y plazo",

            "flujos": "Flujos",

            "comparar": "Comparar"
        }

        vistas = {}

        with gr.Tabs(

            elem_id="ec-main",

            selected="tasas"

        ) as tabs:

            for clave, fn in zip(

                nombres,

                [
                    vista_tasas,

                    vista_capital,

                    vista_flujos,

                    vista_ofertas
                ]
            ):

                with gr.Tab(

                    nombres[clave],

                    id=clave
                ):

                    vistas[clave] = fn()

        # ----------------------------------------
        # PIE DE PÁGINA
        # ----------------------------------------

        bloque(

            '<div class="ec-bottom">'

            'ECONOSOLVE &nbsp; · &nbsp; '

            'Sistemas Económicos &nbsp; · &nbsp; '

            'Importes en bolivianos (Bs)'

            '</div>'
        )

        # ----------------------------------------
        # SALIDAS PARA AUTOCOMPLETADO
        # ----------------------------------------

        salidas = [

            texto,

            estado,

            tabs

        ] + [

            comp

            for campos, _ in vistas.values()

            for comp in campos
        ]

        # ----------------------------------------
        # RECONOCIMIENTO Y AUTOCOMPLETADO
        # ----------------------------------------

        def completar(im, txt):

            try:

                # 1. Leer imagen.

                if im is not None:

                    txt = leer_imagen(im)

                # 2. Interpretar el enunciado.

                clave, datos, notas_ocr = interpretar(
                    txt
                )

                # 3. Identificar el formulario.

                campos, llenar = vistas[clave]

                # 4. Preparar mensaje informativo.

                aviso = (

                    f'<div class="ec-info">'

                    f'<b>{nombres[clave]} · '
                    f'Datos cargados.</b> '

                    'Verifica cifras, períodos y tipo '
                    'de tasa antes de pulsar Resolver. '

                    + esc(notas_ocr)

                    + '</div>'
                )

                # 5. Actualizar automáticamente los campos.

                return {

                    texto: txt,

                    estado: aviso,

                    tabs: gr.update(
                        selected=clave
                    ),

                    **dict(

                        zip(

                            campos,

                            llenar(datos)
                        )
                    )
                }

            except (

                ValueError,

                ArithmeticError,

                TypeError,

                IndexError,

                KeyError

            ) as e:

                return {

                    texto: txt or "",

                    estado: (

                        '<div class="ec-nota ec-error">'

                        '<b>Sin cambios en los formularios.</b> '

                        + esc(e)

                        + '</div>'
                    )
                }

        # ----------------------------------------
        # EVENTO AUTOMÁTICO AL SUBIR UNA IMAGEN
        # ----------------------------------------

        foto.input(

            fn=lambda im: (

                completar(im, "")

                if im is not None

                else {

                    texto: "",

                    estado: ""
                }
            ),

            inputs=foto,

            outputs=salidas,

            api_name=False,

            show_progress="minimal",

            trigger_mode="always_last"
        )

        # ----------------------------------------
        # EVENTO PARA CORREGIR EL TEXTO DETECTADO
        # ----------------------------------------

        aplicar_texto.click(

            fn=lambda txt: completar(
                None,
                txt
            ),

            inputs=texto,

            outputs=salidas,

            show_progress="minimal",

            api_name=False
        )

    return interfaz


# ============================================================
# 27. CERRAR INSTANCIAS ANTERIORES
# ============================================================

if "app_econosolve" in globals():

    app_econosolve.close()


# ============================================================
# 28. EJECUTAR ECONOSOLVE EN GOOGLE COLAB
# ============================================================

app_econosolve = construir_app()

app_econosolve.queue().launch(

    inline=True,

    share=False,

    height=1050,

    theme=tema_economico(),

    css=CSS_APP,

    footer_links=[],

    show_error=True
)