"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Resultado,
  ResultadoSchema,
  ResultadoSistema,
} from "@amortizacion/contratos";
import { GraficoSaldo } from "../../modulos/resultado/GraficoSaldo";
import { TablaAmortizacion } from "../../modulos/resultado/TablaAmortizacion";
import { pasosDocx } from "../../modulos/resultado/pasosDocx";
import { formatoDinero } from "../../utilidades/formatoNumeros";
import styles from "./resultado.module.css";

function exportarCsv(resultado: ResultadoSistema) {
  const filas = [
    ["Periodo", "Saldo inicial", "Interes", "Amortizacion", "Cuota", "Saldo final"],
    ...resultado.tabla.map((fila) => [
      fila.periodo,
      fila.saldoInicial,
      fila.interes,
      fila.amortizacion,
      fila.cuota,
      fila.saldoFinal,
    ]),
  ];
  const csv = filas.map((fila) => fila.map((celda) => `"${String(celda).replace(/"/g, '""')}"`).join(",")).join("\n");
  const blob = new Blob(["\ufeff" + csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const enlace = document.createElement("a");
  enlace.href = url;
  enlace.download = `tabla-amortizacion-${resultado.sistema.toLowerCase()}.csv`;
  enlace.click();
  URL.revokeObjectURL(url);
}

export default function ResultadoPage() {
  const router = useRouter();
  const [resultado, setResultado] = useState<Resultado | null>(null);
  const [resultadoInvalido, setResultadoInvalido] = useState(false);
  const [sistemaSeleccionado, setSistemaSeleccionado] = useState<"PRICE" | "SAC">("PRICE");

  useEffect(() => {
    const guardado = sessionStorage.getItem("resultado-amortizacion");
    if (!guardado) return;

    try {
      const validacion = ResultadoSchema.safeParse(JSON.parse(guardado));
      if (validacion.success) setResultado(validacion.data);
      else setResultadoInvalido(true);
    } catch {
      setResultadoInvalido(true);
    }
  }, []);

  if (!resultado) {
    return (
      <main className={styles.pagina}>
        <div className={styles.panel}>
          <p>{resultadoInvalido ? "Los datos guardados no tienen un formato válido." : "No hay un ejercicio resuelto."}</p>
          <a href="/resolver">Volver al formulario</a>
        </div>
      </main>
    );
  }

  const resultadoActual: ResultadoSistema = resultado.sistema === "Ambos"
    ? resultado.resultados.find((opcion) => opcion.sistema === sistemaSeleccionado) ?? resultado.resultados[0]
    : resultado;

  return (
    <main className={styles.pagina}>
      <article className={styles.panel}>
        <header className={styles.encabezado}>
          <a href="/resolver" aria-label="Volver">←</a>
          <div><h1>Solución</h1><p>{resultado.sistema === "Ambos" ? "Comparación de sistemas" : resultadoActual.sistema}</p></div>
        </header>

        {resultado.sistema === "Ambos" && (
          <nav className={styles.selectorSistema} aria-label="Sistema de amortización">
            {(["PRICE", "SAC"] as const).map((sistema) => (
              <button
                type="button"
                key={sistema}
                aria-pressed={sistemaSeleccionado === sistema}
                className={sistemaSeleccionado === sistema ? styles.sistemaActivo : ""}
                onClick={() => setSistemaSeleccionado(sistema)}
              >
                {sistema}
              </button>
            ))}
          </nav>
        )}

        <section className={styles.cuota}>
          <p>Cuota del sistema {resultadoActual.sistema}</p>
          <strong>{formatoDinero(resultadoActual.metricas.cuota)}</strong>
          <div>
            <span><b>Tasa periódica</b>{resultadoActual.metricas.tasaPeriodica}%</span>
            <span><b>Interés total</b>{formatoDinero(resultadoActual.metricas.interesTotal)}</span>
            <span><b>Total pagado</b>{formatoDinero(resultadoActual.metricas.totalPagado)}</span>
          </div>
        </section>

        {resultado.ejercicio.supuestos.length > 0 && (
          <aside className={styles.supuestos}>
            <h2>Supuestos</h2>
            <ul>{resultado.ejercicio.supuestos.map((supuesto, indice) => <li key={`${indice}-${supuesto}`}>{supuesto}</li>)}</ul>
          </aside>
        )}

        <section className={styles.pasos}>
          {pasosDocx(resultadoActual, resultado.ejercicio).map((paso) => (
            <article className={styles.paso} key={paso.id}>
              <h2>{paso.titulo}</h2>
              <p>{paso.formula}</p>
              {paso.datos.map((dato) => <p className={styles.dato} key={dato}>{dato}</p>)}
              <div className={styles.formula}>{paso.reemplazo}</div>
              <span className={styles.resultadoLabel}>Resultado</span>
              <b className={styles.resultado}>{paso.resultado}</b>
            </article>
          ))}
        </section>

        <section className={styles.tablaSeccion}>
          <h2>Tabla de amortización</h2>
          <TablaAmortizacion filas={resultadoActual.tabla} metricas={resultadoActual.metricas} sistema={resultadoActual.sistema} frecuencia={resultado.ejercicio.pagos.frecuencia} gracia={resultado.ejercicio.gracia} />
          <p className={styles.notaRedondeo}>Los totales pueden diferir en ±0,01 por redondeo.</p>
        </section>

        <section className={styles.graficoSeccion}>
          <h2>Gráfico</h2>
          <GraficoSaldo puntos={resultadoActual.grafico} sistema={resultadoActual.sistema} monto={resultadoActual.metricas.monto} gracia={resultado.ejercicio.gracia} />
        </section>

        <footer className={styles.acciones}>
          <button onClick={() => exportarCsv(resultadoActual)}>Excel (CSV)</button>
          <button onClick={() => {
            sessionStorage.setItem("editar-ejercicio", "true");
            router.push("/resolver");
          }}>Editar datos</button>
          <button onClick={() => {
            sessionStorage.removeItem("ejercicio-amortizacion");
            sessionStorage.removeItem("resultado-amortizacion");
            router.push("/resolver");
          }}>Nuevo</button>
        </footer>
      </article>
    </main>
  );
}
