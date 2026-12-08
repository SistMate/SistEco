import styles from "./revision.module.css";

type Props = { supuestos: string[] };

/** Aviso "Supuesto de la IA": lo que la IA tuvo que asumir al leer el enunciado. */
export function ListaSupuestos({ supuestos }: Props) {
  if (supuestos.length === 0) return null;
  return (
    <aside className={styles.supuestos} aria-label="Supuestos de la IA">
      <strong>Supuesto de la IA</strong>
      {supuestos.map((supuesto, indice) => (
        <p key={`${indice}-${supuesto}`}>{supuesto}</p>
      ))}
      <p className={styles.supuestoAyuda}>Cámbialo abajo si no es así.</p>
    </aside>
  );
}
