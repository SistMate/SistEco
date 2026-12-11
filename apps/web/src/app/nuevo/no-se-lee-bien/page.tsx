import Link from "next/link";
import styles from "./noSeLeeBien.module.css";

/** Pantalla de fallo de lectura (HU-04): la foto no se pudo interpretar. */
export default function NoSeLeeBienPage() {
  return (
    <main className={styles.pantalla}>
      <header className={styles.encabezado}>
        <Link href="/nuevo" className={styles.volver} aria-label="Volver">←</Link>
        <div>
          <h1 className={styles.titulo}>Nuevo ejercicio</h1>
          <p className={styles.subtitulo}>Paso 1 de 3 · Ingresar</p>
        </div>
      </header>

      <section className={styles.aviso} role="alert">
        <span className={styles.icono} aria-hidden="true">!</span>
        <h2>No se lee bien</h2>
        <p>No pudimos leer el enunciado. Saca otra foto con más luz o escribe el ejercicio.</p>
      </section>

      <section className={styles.consejos}>
        <h3>Para una mejor foto</h3>
        <ul>
          <li>Encuadra todo el enunciado</li>
          <li>Evita sombras y reflejos</li>
          <li>Sostén el celular firme</li>
        </ul>
      </section>

      <div className={styles.acciones}>
        <Link href="/nuevo" className={styles.primario}>Sacar otra foto</Link>
        <Link href="/nuevo?modo=texto" className={styles.secundario}>Escribir el ejercicio</Link>
        <Link href="/resolver" className={styles.secundario}>Usar el formulario</Link>
      </div>
    </main>
  );
}
