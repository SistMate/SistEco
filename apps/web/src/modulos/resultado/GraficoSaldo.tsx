import type { PuntoGrafico } from "@amortizacion/contratos";
import { formatoNumero } from "../../utilidades/formatoNumeros";
import styles from "./resultado.module.css";

/**
 * Barras apiladas interés / capital por período, dibujadas con CSS (sin librerías).
 * Cada barra mide lo mismo que su cuota; la parte clara es interés y la oscura capital.
 */
export function GraficoSaldo({ puntos }: { puntos: PuntoGrafico[] }) {
  const maximo = Math.max(...puntos.map((p) => p.interes + p.capital), 1);

  return (
    <section className={styles.grafico} aria-label="Evolución de interés y capital por período">
      <h3 className={styles.graficoTitulo}>Cada cuota paga más capital y menos interés</h3>
      <div className={styles.leyenda}>
        <span><i className={styles.puntoInteres} /> Interés</span>
        <span><i className={styles.puntoCapital} /> Capital</span>
      </div>

      <div className={styles.barras}>
        {puntos.map((p) => (
          <div key={p.periodo} className={styles.columna}>
            <div
              className={styles.barra}
              style={{ height: `${((p.interes + p.capital) / maximo) * 100}%` }}
              title={`Período ${p.periodo}: interés ${formatoNumero(p.interes)} · capital ${formatoNumero(p.capital)}`}
            >
              <div className={styles.segmentoInteres} style={{ flexGrow: p.interes }} />
              <div className={styles.segmentoCapital} style={{ flexGrow: p.capital }} />
            </div>
            <span className={styles.periodo}>{p.periodo}</span>
          </div>
        ))}
      </div>
    </section>
  );
}