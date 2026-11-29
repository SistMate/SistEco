"use client";

import { useRouter } from "next/navigation";
import styles from "./ejemplos.module.css";

const ejemplos = [
  { titulo: "Ej. 1 · PRICE", texto: "P = 15 000 en 10 cuotas semestrales", datos: { monto: 15000, tasa: { valor: 15, tipo: "Efectiva", periodo: "Anual" }, pagos: { cuotas: 10, frecuencia: "Semestral" }, sistema: "PRICE", gracia: 0, supuestos: [] } },
  { titulo: "Ej. 3 · SAC", texto: "P = 15 000 a 6 meses", datos: { monto: 15000, tasa: { valor: 15, tipo: "Efectiva", periodo: "Mensual" }, pagos: { cuotas: 6, frecuencia: "Mensual" }, sistema: "SAC", gracia: 0, supuestos: [] } },
  { titulo: "Ej. 6 · GRACIA", texto: "P = 900 a 7 meses con 1 período de gracia", datos: { monto: 900, tasa: { valor: 15, tipo: "Efectiva", periodo: "Mensual" }, pagos: { cuotas: 7, frecuencia: "Mensual" }, sistema: "PRICE", gracia: 1, supuestos: ["Se pagan intereses durante el período de gracia."] } },
  { titulo: "Ej. 8 · AMBOS", texto: "Comparar PRICE y SAC para un préstamo de 12 000", datos: { monto: 12000, tasa: { valor: 18, tipo: "Nominal", periodo: "Anual" }, pagos: { cuotas: 12, frecuencia: "Mensual" }, sistema: "Ambos", gracia: 0, supuestos: [] } },
];

export default function EjemplosPage() {
  const router = useRouter();

  function cargar(datos: (typeof ejemplos)[number]["datos"]) {
    sessionStorage.setItem("ejercicio-inicial", JSON.stringify(datos));
    router.push("/resolver");
  }

  return (
    <main className={styles.pagina}>
      <article className={styles.panel}>
        <header className={styles.encabezado}>
          <button type="button" aria-label="Volver al inicio" onClick={() => router.push("/")}>←</button>
          <div><h1>Ejemplos</h1><p>Casos listos para cargar</p></div>
        </header>
        <section className={styles.lista}>
          {ejemplos.map((ejemplo) => (
            <button type="button" key={ejemplo.titulo} onClick={() => cargar(ejemplo.datos)}>
              <h2>{ejemplo.titulo}</h2><p>{ejemplo.texto}</p><b>Cargar ejercicio →</b>
            </button>
          ))}
        </section>
      </article>
    </main>
  );
}
