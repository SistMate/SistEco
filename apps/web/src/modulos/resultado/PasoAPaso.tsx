import type { PasoResultado } from "@amortizacion/contratos";
import styles from "./resultado.module.css";

/**
 * Cada paso: fórmula, datos, reemplazo numérico y resultado.
 * Las fórmulas se muestran como texto. Cuando se instale KaTeX, solo hay que
 * cambiar <Formula> por el componente comunes/Formula.tsx.
 */
function Formula({ texto }: { texto: string }) {
  return <p className={styles.formula}>{texto}</p>;
}

export function PasoAPaso({ pasos }: { pasos: PasoResultado[] }) {
  return (
    <div className={styles.pasos}>
      {pasos.map((paso) => (
        <article key={paso.id} className={styles.paso}>
          <h3 className={styles.pasoTitulo}>{paso.titulo}</h3>

          <span className={styles.etiqueta}>Fórmula</span>
          <Formula texto={paso.formula} />

          {paso.datos.length > 0 && (
            <>
              <span className={styles.etiqueta}>Datos</span>
              <p className={styles.datos}>{paso.datos.join(" · ")}</p>
            </>
          )}

          <span className={styles.etiqueta}>Reemplazo</span>
          <Formula texto={paso.reemplazo} />

          <div className={styles.resultadoPaso}>
            <span className={styles.etiqueta}>Resultado</span>
            <strong>{paso.resultado}</strong>
          </div>
        </article>
      ))}
    </div>
  );
}