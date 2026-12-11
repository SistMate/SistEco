"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import styles from "./inicio.module.css";

const ejemplos = [
  { etiqueta: "Ej. 1", descripcion: "15 000 en 10 cuotas", datos: { monto: 15000, tasa: { valor: 15, tipo: "Efectiva", periodo: "Anual" }, pagos: { cuotas: 10, frecuencia: "Semestral" }, sistema: "PRICE", gracia: 0, supuestos: [] } },
  { etiqueta: "Ej. 3", descripcion: "$1. 15 000 a 6 meses", datos: { monto: 15000, tasa: { valor: 15, tipo: "Efectiva", periodo: "Mensual" }, pagos: { cuotas: 6, frecuencia: "Mensual" }, sistema: "SAC", gracia: 0, supuestos: [] } },
  { etiqueta: "Ej. 6", descripcion: "$900 a 7 meses", datos: { monto: 900, tasa: { valor: 15, tipo: "Efectiva", periodo: "Mensual" }, pagos: { cuotas: 7, frecuencia: "Mensual" }, sistema: "PRICE", gracia: 1, supuestos: ["Se paga interés durante el período de gracia."] } },
];

export default function HomePage() {
  const router = useRouter();
  const camaraRef = useRef<HTMLInputElement>(null);
  const [mostrarPortada, setMostrarPortada] = useState(true);

  useEffect(() => {
    if (sessionStorage.getItem("portada-amorticalc") === "vista") {
      setMostrarPortada(false);
    }
  }, []);

  function entrarAlProyecto() {
    sessionStorage.setItem("portada-amorticalc", "vista");
    setMostrarPortada(false);
  }

  function abrirEjemplo(datos: (typeof ejemplos)[number]["datos"]) {
    sessionStorage.setItem("ejercicio-inicial", JSON.stringify(datos));
    router.push("/resolver");
  }

  function seleccionarFoto() {
    camaraRef.current?.click();
  }

  function procesarFoto(archivo: File | undefined) {
    if (!archivo) return;
    if (!archivo.type.startsWith("image/")) return;
    const lector = new FileReader();
    lector.onload = () => {
      sessionStorage.setItem("captura-ejercicio", String(lector.result));
      sessionStorage.setItem("modo-captura", "foto");
      router.push("/resolver");
    };
    lector.readAsDataURL(archivo);
  }

  if (mostrarPortada) {
    return (
      <main className={styles.portada}>
        <section className={styles.portadaContenido} aria-labelledby="titulo-portada">
          <div className={styles.portadaDecoracion} aria-hidden="true">
            <span>PV</span>
            <span>Cuota</span>
            <span>Saldo</span>
          </div>

          <div className={styles.portadaMarca}>
            <div className={styles.logoPortada} aria-hidden="true">♧</div>
            <div>
              <strong>AmortiCalc</strong>
              <p>Sistemas Económicos · UMSS</p>
            </div>
          </div>

          <div className={styles.portadaTitulo}>
            <h1 id="titulo-portada">
              Amortización
              <strong>de deudas</strong>
            </h1>
            <p>Calculadora interactiva para analizar y resolver ejercicios financieros paso a paso.</p>
          </div>

          <div className={styles.portadaSistemas} aria-label="Sistemas disponibles">
            <span>PRICE</span>
            <span>SAC</span>
            <span>AMERICANO</span>
          </div>

          <button type="button" className={styles.entrar} onClick={entrarAlProyecto}>
            Explorar la calculadora
            <span aria-hidden="true">→</span>
          </button>

          <p className={styles.portadaPie}>Sistemas Económicos</p>
        </section>
      </main>
    );
  }

  return (
    <main className={styles.pagina}>
      <article className={styles.panel}>
        <header className={styles.logoRow}>
          <div className={styles.logoMark}>♧</div>
          <div><strong>AmortiCalc</strong><p>Sistemas Económicos · UMSS</p></div>
        </header>

        <section className={styles.hero}>
          <div className={styles.heroTeoria}>Amortización de deudas</div>
          <h1>Resuelve tu<br />ejercicio paso a paso</h1>
          <p>Elige cómo quieres ingresar el enunciado.</p>
          <button type="button" className={styles.escaneo} onClick={seleccionarFoto}>▣ &nbsp; Escanear foto del ejercicio</button>
          <input
            ref={camaraRef}
            className={styles.archivo}
            type="file"
            accept="image/*"
            capture="environment"
            onChange={(evento) => procesarFoto(evento.target.files?.[0])}
          />
        </section>

        <section className={styles.accionesEntrada}>
          <button type="button" onClick={() => { sessionStorage.setItem("modo-captura", "texto"); router.push("/resolver"); }}>
            <span>≡</span><b>Escribir texto</b><small>Pega el enunciado</small>
          </button>
          <button type="button" onClick={() => router.push("/resolver") }>
            <span>▦</span><b>Formulario</b><small>Ingresa los datos</small>
          </button>
        </section>

        <section className={styles.ejemplos}>
          <header><h2>Ejemplos</h2><button type="button" onClick={() => router.push("/ejemplos")}>Ver todos</button></header>
          <div className={styles.listaEjemplos}>
            {ejemplos.map((ejemplo) => (
              <button type="button" key={ejemplo.etiqueta} onClick={() => abrirEjemplo(ejemplo.datos)}>
                <span>{ejemplo.etiqueta}</span><b>{ejemplo.descripcion}</b><small>{String(ejemplo.datos.sistema)} · {ejemplo.datos.tasa.valor}% {ejemplo.datos.tasa.tipo.toLowerCase()}</small>
              </button>
            ))}
          </div>
        </section>

        <nav className={styles.navegacion} aria-label="Navegación principal">
          <button type="button" className={styles.activo} onClick={() => router.push("/")}>Inicio</button>
          <button type="button" onClick={() => router.push("/resolver")}>Resolver</button>
          <button type="button" onClick={() => router.push("/ejemplos")}>Ejemplos</button>
          <button type="button" onClick={() => router.push("/teoria")}>Teoría</button>
        </nav>
      </article>
    </main>
  );
}
