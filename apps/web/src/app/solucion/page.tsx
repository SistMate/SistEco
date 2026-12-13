"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { ResultadoSistema } from "@amortizacion/contratos";
import { BotonesExportar } from "../../modulos/resultado/BotonesExportar";
import { GraficoSaldo } from "../../modulos/resultado/GraficoSaldo";
import { PasoAPaso } from "../../modulos/resultado/PasoAPaso";
import { TablaAmortizacion } from "../../modulos/resultado/TablaAmortizacion";
import { pasosDocx } from "../../modulos/resultado/pasosDocx";
import { TarjetaResumen } from "../../modulos/resultado/TarjetaResumen";
import { Resolucion, leerResolucion, limpiarEjercicio, marcarEdicion } from "../../estado/ejercicioActual";
import { formatoDinero } from "../../utilidades/formatoNumeros";
import styles from "../../modulos/resultado/resultado.module.css";

type Pestana = "pasos" | "tabla" | "grafico";

const FRECUENCIA: Record<string, string> = {
  Mensual: "mensuales",
  Bimensual: "bimensuales",
  Trimestral: "trimestrales",
  Cuatrimestral: "cuatrimestrales",
  Semestral: "semestrales",
  Anual: "anuales",
};

/**
 * Paso 3 de 3 · Solución.
 * Lee el resultado que guardó "Esto entendí" (o el formulario) desde estado/ejercicioActual.
 * La web no calcula: solo muestra lo que devolvió el motor.
 */
export default function SolucionPage() {
  const [resolucion, setResolucion] = useState<Resolucion | null>(null);
  const [cargado, setCargado] = useState(false);
  const [indice, setIndice] = useState(0);
  const [pestana, setPestana] = useState<Pestana>("pasos");

  useEffect(() => {
    setResolucion(leerResolucion());
    setCargado(true);
  }, []);

  if (!cargado) return <main className={styles.pantalla} />;

  if (!resolucion) {
    return (
      <main className={styles.pantalla}>
        <header className={styles.encabezado}>
          <Link href="/" className={styles.volver} aria-label="Volver al inicio">←</Link>
          <div><h1 className={styles.titulo}>Solución</h1></div>
        </header>
        <section className={styles.tarjeta}>
          <p>Todavía no hay un ejercicio resuelto.</p>
          <p><Link href="/nuevo">Ingresar un ejercicio</Link> · <Link href="/resolver">Usar el formulario</Link></p>
        </section>
      </main>
    );
  }

  const { resultado, enunciado } = resolucion;
  const sistemas: ResultadoSistema[] =
    resultado.sistema === "Ambos" ? [...resultado.resultados] : [resultado];
  const actual = sistemas[Math.min(indice, sistemas.length - 1)];
  const { ejercicio } = resultado;

  return (
    <main className={styles.pantalla}>
      <header className={styles.encabezado}>
        <Link href="/" className={styles.volver} aria-label="Volver">←</Link>
        <div>
          <h1 className={styles.titulo}>Solución</h1>
          <p className={styles.subtitulo}>
            Paso 3 de 3 · Sistema {actual.sistema === "PRICE" ? "PRICE (cuota fija)" : "SAC (amortización constante)"}
          </p>
        </div>
      </header>

      {sistemas.length > 1 && (
        <div className={styles.pestanas} role="tablist" aria-label="Sistema">
          {sistemas.map((s, i) => (
            <button
              key={s.sistema}
              role="tab"
              aria-selected={i === indice}
              className={i === indice ? styles.activa : styles.pestana}
              onClick={() => setIndice(i)}
            >
              {s.sistema}
            </button>
          ))}
        </div>
      )}

      <TarjetaResumen metricas={actual.metricas} />

      <div className={styles.cuerpo}>
        <aside className={styles.lateral}>
          {enunciado && (
            <section className={styles.tarjeta}>
              <span className={styles.etiqueta}>Enunciado</span>
              <p className={styles.enunciado}>{enunciado}</p>
            </section>
          )}

          <section className={styles.tarjeta}>
            <span className={styles.etiqueta}>Datos usados</span>
            <dl className={styles.datosUsados}>
              <dt>Préstamo (P)</dt><dd>{formatoDinero(actual.metricas.monto)}</dd>
              <dt>Tasa</dt><dd>{ejercicio.tasa.valor} % {ejercicio.tasa.tipo.toLowerCase()} {ejercicio.tasa.periodo.toLowerCase()}</dd>
              <dt>Cuotas (n)</dt><dd>{ejercicio.pagos.cuotas} {FRECUENCIA[ejercicio.pagos.frecuencia]}</dd>
              <dt>Sistema</dt><dd>{resultado.sistema}</dd>
              <dt>Gracia</dt><dd>{ejercicio.gracia > 0 ? `${ejercicio.gracia} período(s)` : "Ninguna"}</dd>
            </dl>
          </section>

          {ejercicio.supuestos.map((supuesto) => (
            <p key={supuesto} className={styles.supuesto}>
              <strong>Supuesto:</strong> {supuesto}
            </p>
          ))}
        </aside>

        <section className={styles.principal}>
          <div className={styles.pestanas} role="tablist" aria-label="Vista de la solución">
            {(["pasos", "tabla", "grafico"] as const).map((p) => (
              <button
                key={p}
                role="tab"
                aria-selected={pestana === p}
                className={pestana === p ? styles.activa : styles.pestana}
                onClick={() => setPestana(p)}
              >
                {p === "pasos" ? "Pasos" : p === "tabla" ? "Tabla" : "Gráfico"}
              </button>
            ))}
          </div>

          {pestana === "pasos" && <PasoAPaso pasos={pasosDocx(actual, ejercicio)} />}
          {pestana === "tabla" && (
            <>
              <TablaAmortizacion filas={actual.tabla} metricas={actual.metricas} sistema={actual.sistema} frecuencia={ejercicio.pagos.frecuencia} gracia={ejercicio.gracia} />
              <p className={styles.notaRedondeo}>Los totales pueden diferir en ±0,01 por redondeo.</p>
            </>
          )}
          {pestana === "grafico" && <GraficoSaldo puntos={actual.grafico} sistema={actual.sistema} monto={actual.metricas.monto} gracia={ejercicio.gracia} />}
        </section>
      </div>

      <BotonesExportar filas={actual.tabla} rutaEditar="/resolver" rutaNuevo="/nuevo" alEditar={marcarEdicion} alNuevo={limpiarEjercicio} />
    </main>
  );
}