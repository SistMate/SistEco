import styles from "./teoria.module.css";

export default function TeoriaPage() {
  return (
    <main className={styles.pagina}>
      <article className={styles.panel}>
        <header className={styles.encabezado}>
          <a href="/" aria-label="Volver al inicio">←</a>
          <div><h1>Teoría</h1><p>Unidad 5 · Amortización de deudas</p></div>
        </header>

        <section className={styles.tarjeta}>
          <div className={styles.titulo}><h2>PRICE · cuota fija</h2><span>PRICE</span></div>
          <p>En todos los períodos activos la cuota es la misma.</p>
          <div className={styles.formula}>A = P · i / [1 − (1 + i)<sup>−n</sup>]</div>
          <div className={styles.repetida}>Iₜ = Sₜ₋₁ · i · &nbsp; Kₜ = A − Iₜ</div>
          <p className={styles.ejemplo}>Ejemplo: P = 15 000, i = 7,2381 %, n = 10 → A = $ 2 159,22</p>
        </section>

        <section className={styles.tarjeta}>
          <div className={styles.titulo}><h2>SAC · amortización constante</h2><span>SAC</span></div>
          <p>La parte de capital es igual en cada período activo.</p>
          <div className={styles.formula}>K = P / n</div>
          <div className={styles.repetida}>Cₜ = K + Iₜ &nbsp; Iₜ = Sₜ₋₁ · i</div>
          <p className={styles.ejemplo}>Ejemplo: P = 15 000, 6 meses → K = $ 2 500; el interés disminuye con el saldo.</p>
        </section>

        <section className={styles.tarjeta}>
          <div className={styles.titulo}><h2>Gracia · solo intereses</h2><span>GRACIA</span></div>
          <p>Durante la gracia no se amortiza capital y se pagan únicamente los intereses.</p>
          <div className={styles.formula}>I = P · i (si el saldo no cambia)</div>
          <p className={styles.ejemplo}>Al terminar la gracia, el mismo monto se distribuye entre los períodos activos restantes.</p>
        </section>

        <section className={styles.tarjeta}>
          <div className={styles.titulo}><h2>Monto efectivo financiado</h2><span>CAPITAL</span></div>
          <p>Cuando el ejercicio entrega precio, cuota inicial y bono:</p>
          <div className={styles.formula}>P efectivo = precio − cuota inicial − bono</div>
        </section>
      </article>
    </main>
  );
}
