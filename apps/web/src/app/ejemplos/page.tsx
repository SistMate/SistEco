"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { EjercicioPractica } from "@amortizacion/contratos";
import { generarEjerciciosPractica } from "../../servicios/clienteApi";
import styles from "./ejemplos.module.css";

const ejemplos = [
  { titulo: "Ej. 1 · PRICE", texto: "P = 15 000 en 10 cuotas semestrales", datos: { monto: 15000, tasa: { valor: 15, tipo: "Efectiva", periodo: "Anual" }, pagos: { cuotas: 10, frecuencia: "Semestral" }, sistema: "PRICE", gracia: 0, supuestos: [] } },
  { titulo: "Ej. 3 · SAC", texto: "P = 15 000 a 6 meses con 19 % nominal capitalizable mensualmente", datos: { monto: 15000, tasa: { valor: 19, tipo: "Nominal", periodo: "Anual" }, pagos: { cuotas: 6, frecuencia: "Mensual" }, sistema: "SAC", gracia: 0, supuestos: [] } },
  { titulo: "Ej. 6 · GRACIA", texto: "P = 900 a 7 meses, 1,5 % mensual, con 1 período de gracia", datos: { monto: 900, tasa: { valor: 1.5, tipo: "Efectiva", periodo: "Mensual" }, pagos: { cuotas: 7, frecuencia: "Mensual" }, sistema: "PRICE", gracia: 1, supuestos: ["Se pagan intereses durante el período de gracia."] } },
  { titulo: "Ej. 8 · AMBOS", texto: "Comparar PRICE y SAC para un préstamo de 12 000", datos: { monto: 12000, tasa: { valor: 18, tipo: "Nominal", periodo: "Anual" }, pagos: { cuotas: 12, frecuencia: "Mensual" }, sistema: "Ambos", gracia: 0, supuestos: [] } },
];

export default function EjemplosPage() {
  const router = useRouter();
  const [generando, setGenerando] = useState(false);
  const [generados, setGenerados] = useState<EjercicioPractica[]>([]);
  const [error, setError] = useState("");

  function cargar(datos: (typeof ejemplos)[number]["datos"]) {
    sessionStorage.setItem("ejercicio-inicial", JSON.stringify(datos));
    router.push("/resolver");
  }

  function cargarGenerado(ejercicio: EjercicioPractica["ejercicio"]) {
    sessionStorage.setItem("ejercicio-inicial", JSON.stringify(ejercicio));
    router.push("/resolver");
  }

  async function generarPractica() {
    setGenerando(true);
    setError("");
    try {
      const respuesta = await generarEjerciciosPractica();
      setGenerados(respuesta.ejercicios);
    } catch (excepcion) {
      setError(excepcion instanceof Error ? excepcion.message : "No se pudieron generar los ejercicios.");
    } finally {
      setGenerando(false);
    }
  }

  return (
    <main className={styles.pagina}>
      <article className={styles.panel}>
        <header className={styles.encabezado}>
          <button type="button" aria-label="Volver al inicio" onClick={() => router.push("/")}>←</button>
          <div><h1>Ejemplos</h1><p>Resuelve casos o genera práctica</p></div>
        </header>
        <section className={styles.generador} aria-labelledby="titulo-practica">
          <h2 id="titulo-practica">Practica con A.D.D.</h2>
          <p>Genera 3 ejercicios nuevos de PRICE y SAC, sin mostrarte la solución.</p>
          <button type="button" disabled={generando} onClick={generarPractica}>
            {generando ? "Creando ejercicios..." : generados.length ? "Crear otros ejercicios" : "Generar ejercicios"}
          </button>
        </section>
        {error && <p className={styles.error} role="alert">{error}</p>}
        {generados.length > 0 && (
          <section className={styles.generados} aria-labelledby="titulo-generados">
            <h2 id="titulo-generados">Tus ejercicios</h2>
            {generados.map((generado, indice) => (
              <article className={styles.generado} key={`${generado.ejercicio.sistema}-${indice}`}>
                <span>Ejercicio {indice + 1} · {generado.ejercicio.sistema}</span>
                <p>{generado.enunciado}</p>
                <button type="button" onClick={() => cargarGenerado(generado.ejercicio)}>Resolver este ejercicio →</button>
              </article>
            ))}
          </section>
        )}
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
