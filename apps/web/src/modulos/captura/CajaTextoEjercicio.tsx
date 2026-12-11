"use client";

import styles from "./captura.module.css";

type Props = {
  valor: string;
  onCambiar: (texto: string) => void;
  onInterpretar: () => void;
  cargando?: boolean;
};

export function CajaTextoEjercicio({ valor, onCambiar, onInterpretar, cargando = false }: Props) {
  const vacio = valor.trim().length === 0;

  return (
    <section className={styles.panel} aria-label="Escribir el enunciado">
      <label htmlFor="enunciado" className={styles.etiqueta}>
        Escribe o pega el enunciado
      </label>
      <textarea
        id="enunciado"
        className={styles.areaTexto}
        value={valor}
        onChange={(e) => onCambiar(e.target.value)}
        rows={9}
        placeholder="Una persona consigue un préstamo de $15 000 a pagar en 10 cuotas semestrales iguales..."
      />
      <div className={styles.pie}>
        <span>Incluye los datos y todos los incisos</span>
        <span className={styles.contador} aria-live="polite">
          {valor.length} caracteres
        </span>
      </div>

      <div className={styles.consejo}>
        <strong>Consejo</strong>
        <p>
          Copia el enunciado tal como está en el libro. Antes de resolver podrás revisar y corregir lo
          que entendimos.
        </p>
      </div>

      <button
        type="button"
        className={styles.botonPrimario}
        disabled={vacio || cargando}
        onClick={onInterpretar}
      >
        {cargando ? "AmortiCore está interpretando..." : "Interpretar con nuestro agente de IA AmortiCore →"}
      </button>
      <button
        type="button"
        className={styles.botonSecundario}
        disabled={vacio || cargando}
        onClick={() => onCambiar("")}
      >
        Borrar texto
      </button>
    </section>
  );
}
