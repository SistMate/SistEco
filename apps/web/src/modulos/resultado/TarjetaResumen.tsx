import type { MetricasResultado } from "@amortizacion/contratos";
import { formatoDinero, formatoPorcentaje } from "../../utilidades/formatoNumeros";
import styles from "./resultado.module.css";

export function TarjetaResumen({ metricas }: { metricas: MetricasResultado }) {
  return (
    <section className={styles.resumen} aria-label="Resumen del resultado">
      <div className={`${styles.metrica} ${styles.metricaPrincipal}`}>
        <span className={styles.metricaEtiqueta}>Cuota</span>
        <strong className={styles.cifraGrande}>{formatoDinero(metricas.cuota)}</strong>
      </div>
      <div className={styles.metrica}>
        <span className={styles.metricaEtiqueta}>Tasa periódica</span>
        <strong className={styles.cifra}>{formatoPorcentaje(metricas.tasaPeriodica)}</strong>
      </div>
      <div className={styles.metrica}>
        <span className={styles.metricaEtiqueta}>Interés total</span>
        <strong className={styles.cifra}>{formatoDinero(metricas.interesTotal)}</strong>
      </div>
      <div className={styles.metrica}>
        <span className={styles.metricaEtiqueta}>Total pagado</span>
        <strong className={styles.cifra}>{formatoDinero(metricas.totalPagado)}</strong>
      </div>
    </section>
  );
}