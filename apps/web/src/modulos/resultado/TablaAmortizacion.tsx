import type { FilaAmortizacion, Frecuencia, MetricasResultado } from "@amortizacion/contratos";
import { aNumero, formatoDinero, formatoNumero } from "../../utilidades/formatoNumeros";
import styles from "./resultado.module.css";

/** Encabezado de la primera columna según la frecuencia de pago. */
const NOMBRE_PERIODO: Record<string, string> = {
  Mensual: "Mes",
  Bimensual: "Bim.",
  Trimestral: "Trim.",
  Cuatrimestral: "Cuatr.",
  Semestral: "Sem.",
  Anual: "Año",
};

type Props = {
  filas: FilaAmortizacion[];
  metricas: MetricasResultado;
  sistema: "PRICE" | "SAC";
  frecuencia: Frecuencia | string;
  gracia: number;
};

const n = (texto: string) => formatoNumero(aNumero(texto));

/**
 * Tabla con las columnas del documento de ejercicios:
 * Mes · Saldo Deudor · Amortización · Interés · Cuota (+ fila 0 y fila de totales).
 * Los totales vienen del motor (monto, interés total y total pagado).
 */
export function TablaAmortizacion({ filas, metricas, sistema, frecuencia, gracia }: Props) {
  const esPrice = sistema === "PRICE";
  return (
    <div className={styles.tablaContenedor}>
      <table className={styles.tabla}>
        <thead>
          <tr>
            <th>{NOMBRE_PERIODO[frecuencia] ?? "n"}</th>
            <th>Saldo deudor<small>Sₖ = Sₖ₋₁ − Aₘ</small></th>
            <th>Amortización<small>{esPrice ? "Aₘ = A − I" : "Aₘ = P/n"}</small></th>
            <th>Interés<small>I = i · Sₖ₋₁</small></th>
            <th>Cuota<small>{esPrice ? "A" : "C = Aₘ + I"}</small></th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>0</td>
            <td>{formatoDinero(metricas.monto)}</td>
            <td /><td /><td />
          </tr>
          {filas.map((fila) => (
            <tr key={fila.periodo} className={fila.periodo <= gracia ? styles.filaGracia : undefined}>
              <td>{fila.periodo}</td>
              <td>{n(fila.saldoFinal)}</td>
              <td>{n(fila.amortizacion)}</td>
              <td>{n(fila.interes)}</td>
              <td>{n(fila.cuota)}</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <td /><td />
            <td>{n(metricas.monto)}</td>
            <td>{n(metricas.interesTotal)}</td>
            <td>{n(metricas.totalPagado)}</td>
          </tr>
        </tfoot>
      </table>
      {gracia > 0 && <p className={styles.notaGracia}>Las filas resaltadas son períodos de gracia (solo intereses).</p>}
    </div>
  );
}
