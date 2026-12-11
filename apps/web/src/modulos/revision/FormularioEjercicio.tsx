"use client";

import type { Ejercicio, Frecuencia, SistemaAmortizacion, TipoTasa } from "@amortizacion/contratos";
import styles from "./revision.module.css";

const FRECUENCIAS: Frecuencia[] = ["Mensual", "Bimensual", "Trimestral", "Cuatrimestral", "Semestral", "Anual"];
const SISTEMAS: SistemaAmortizacion[] = ["PRICE", "SAC", "Ambos"];

/** Datos editables del ejercicio. `precio`, `cuotaInicial` y `bono` se editan aparte (0 = no aplica). */
export type DatosEditables = {
  monto: number;
  valorTasa: number;
  tipoTasa: TipoTasa;
  periodoTasa: Frecuencia;
  cuotas: number;
  frecuencia: Frecuencia;
  sistema: SistemaAmortizacion;
  gracia: number;
  precio: number;
  cuotaInicial: number;
  bono: number;
};

export function datosDesdeEjercicio(e: Ejercicio): DatosEditables {
  return {
    monto: e.monto,
    valorTasa: e.tasa.valor,
    tipoTasa: e.tasa.tipo,
    periodoTasa: e.tasa.periodo,
    cuotas: e.pagos.cuotas,
    frecuencia: e.pagos.frecuencia,
    sistema: e.sistema,
    gracia: e.gracia,
    precio: e.precio ?? 0,
    cuotaInicial: e.cuotaInicial ?? 0,
    bono: e.bono ?? 0,
  };
}

type Props = { datos: DatosEditables; onCambiar: (datos: DatosEditables) => void };

export function FormularioEjercicio({ datos, onCambiar }: Props) {
  const cambiar = <K extends keyof DatosEditables>(campo: K, valor: DatosEditables[K]) =>
    onCambiar({ ...datos, [campo]: valor });
  const numero = (texto: string) => (texto === "" ? 0 : Number(texto));

  return (
    <>
      <section className={styles.seccion}>
        <h2>Préstamo</h2>
        <label htmlFor="rev-monto">Monto del préstamo (P)</label>
        <div className={styles.prefijo}>
          <span>$</span>
          <input id="rev-monto" type="number" min="0" step="0.01" value={datos.monto}
            onChange={(e) => cambiar("monto", numero(e.target.value))} />
        </div>
        <details className={styles.opcionales} open={datos.precio > 0}>
          <summary>+ Agregar precio, cuota inicial o bono</summary>
          <div className={styles.tresColumnas}>
            <label>Precio<input type="number" min="0" step="0.01" value={datos.precio} onChange={(e) => cambiar("precio", numero(e.target.value))} /></label>
            <label>Cuota inicial<input type="number" min="0" step="0.01" value={datos.cuotaInicial} onChange={(e) => cambiar("cuotaInicial", numero(e.target.value))} /></label>
            <label>Bono<input type="number" min="0" step="0.01" value={datos.bono} onChange={(e) => cambiar("bono", numero(e.target.value))} /></label>
          </div>
        </details>
      </section>

      <section className={styles.seccion}>
        <h2>Tasa de interés</h2>
        <div className={styles.tresColumnas}>
          <label>Valor
            <div className={styles.sufijo}>
              <input type="number" min="0" step="0.01" value={datos.valorTasa} onChange={(e) => cambiar("valorTasa", numero(e.target.value))} />
              <span>%</span>
            </div>
          </label>
          <label>Tipo
            <select value={datos.tipoTasa} onChange={(e) => cambiar("tipoTasa", e.target.value as TipoTasa)}>
              <option>Efectiva</option>
              <option>Nominal</option>
            </select>
          </label>
          <label>Período
            <select value={datos.periodoTasa} onChange={(e) => cambiar("periodoTasa", e.target.value as Frecuencia)}>
              {FRECUENCIAS.map((f) => <option key={f}>{f}</option>)}
            </select>
          </label>
        </div>
      </section>

      <section className={styles.seccion}>
        <h2>Pagos</h2>
        <div className={styles.dosColumnas}>
          <label>N.º de cuotas (n)
            <input type="number" min="1" step="1" value={datos.cuotas} onChange={(e) => cambiar("cuotas", numero(e.target.value))} />
          </label>
          <label>Frecuencia
            <select value={datos.frecuencia} onChange={(e) => cambiar("frecuencia", e.target.value as Frecuencia)}>
              {FRECUENCIAS.map((f) => <option key={f}>{f}</option>)}
            </select>
          </label>
        </div>
        <span className={styles.etiquetaSuelta}>Sistema de amortización</span>
        <div className={styles.segmentado} role="group" aria-label="Sistema de amortización">
          {SISTEMAS.map((opcion) => (
            <button key={opcion} type="button" aria-pressed={datos.sistema === opcion}
              className={datos.sistema === opcion ? styles.activo : ""}
              onClick={() => cambiar("sistema", opcion)}>
              {opcion}
            </button>
          ))}
        </div>
        <div className={styles.gracia}>
          <div>
            <strong>Períodos de gracia</strong>
            <span>Solo se pagan intereses</span>
          </div>
          <input aria-label="Períodos de gracia" type="number" min="0" step="1" value={datos.gracia}
            onChange={(e) => cambiar("gracia", numero(e.target.value))} />
        </div>
      </section>
    </>
  );
}
