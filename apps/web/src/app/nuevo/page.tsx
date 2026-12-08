"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { BotonCamara } from "../../modulos/captura/BotonCamara";
import { CajaTextoEjercicio } from "../../modulos/captura/CajaTextoEjercicio";
import styles from "./nuevo.module.css";

type Pestana = "foto" | "texto";

/**
 * Paso 1 de 3 · Ingresar.
 * /nuevo              -> abre la pestaña Foto
 * /nuevo?modo=texto   -> abre la pestaña Texto
 * La web NO calcula ni llama a la API directamente: la interpretación debe pasar
 * por servicios/clienteApi.ts (regla del README).
 */
function NuevoEjercicio() {
  const parametros = useSearchParams();
  const [pestana, setPestana] = useState<Pestana>(parametros.get("modo") === "texto" ? "texto" : "foto");
  const [texto, setTexto] = useState("");
  const [cargando, setCargando] = useState(false);

  async function interpretar(_entrada: { texto: string } | { imagen: string }) {
    setCargando(true);
    try {
      // TODO: await clienteApi.interpretar(_entrada) → guardar en estado/ejercicioActual → router.push("/revisar")
    } finally {
      setCargando(false);
    }
  }

  return (
    <main className={styles.pantalla}>
      <header className={styles.encabezado}>
        <Link href="/" className={styles.volver} aria-label="Volver al inicio">
          ←
        </Link>
        <div>
          <h1 className={styles.titulo}>Nuevo ejercicio</h1>
          <p className={styles.subtitulo}>Paso 1 de 3 · Ingresar</p>
        </div>
      </header>

      <div className={styles.pestanas} role="tablist">
        <button
          role="tab"
          aria-selected={pestana === "foto"}
          className={pestana === "foto" ? styles.activa : styles.pestana}
          onClick={() => setPestana("foto")}
        >
          Foto
        </button>
        <button
          role="tab"
          aria-selected={pestana === "texto"}
          className={pestana === "texto" ? styles.activa : styles.pestana}
          onClick={() => setPestana("texto")}
        >
          Texto
        </button>
      </div>

      {pestana === "foto" ? (
        <BotonCamara cargando={cargando} onFotoLista={(imagen) => interpretar({ imagen })} />
      ) : (
        <CajaTextoEjercicio
          valor={texto}
          onCambiar={setTexto}
          cargando={cargando}
          onInterpretar={() => interpretar({ texto })}
        />
      )}
    </main>
  );
}

export default function NuevoEjercicioPage() {
  return (
    <Suspense fallback={null}>
      <NuevoEjercicio />
    </Suspense>
  );
}