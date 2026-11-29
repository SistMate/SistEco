import type { FilaAmortizacion } from "@amortizacion/contratos";
import { formatoDinero } from "../../utilidades/formatoNumeros";
import styles from "./resultado.module.css";

export function TablaAmortizacion({ filas }: { filas: FilaAmortizacion[] }) {
  return (
    <div className={styles.tablaContenedor}>
      <table className={styles.tabla}>
        <thead>
          <tr>
            <th>Período</th>
            <th>Saldo inicial</th>
            <th>Interés</th>
            <th>Amortización</th>
            <th>Cuota</th>
            <th>Saldo final</th>
          </tr>
        </thead>
        <tbody>
          {filas.map((fila) => (
            <tr key={fila.periodo}>
              <td>{fila.periodo}</td>
              <td>{formatoDinero(fila.saldoInicial)}</td>
              <td>{formatoDinero(fila.interes)}</td>
              <td>{formatoDinero(fila.amortizacion)}</td>
              <td>{formatoDinero(fila.cuota)}</td>
              <td>{formatoDinero(fila.saldoFinal)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}