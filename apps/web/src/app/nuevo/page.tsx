"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { ErrorApi, interpretar as interpretarEnApi } from "../../servicios/clienteApi";
import { guardarInterpretacion } from "../../estado/ejercicioActual";
import { CamaraEjercicio } from "../../modulos/captura/CamaraEjercicio";
import { CajaTextoEjercicio } from "../../modulos/captura/CajaTextoEjercicio";
import { comprimirFoto } from "../../modulos/captura/comprimirFoto";
import styles from "./nuevo.module.css";

type Pestana = "foto" | "texto";
type FuenteInterpretacion = { texto: string } | { imagen: string };

const MAX_ACLARACIONES = 3;


function NuevoEjercicio() {
  const parametros = useSearchParams();
  const [pestana, setPestana] = useState<Pestana>(parametros.get("modo") === "texto" ? "texto" : "foto");
  const [texto, setTexto] = useState("");
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState("");
  const [fuenteInterpretacion, setFuenteInterpretacion] = useState<FuenteInterpretacion | null>(null);
  const [preguntaAclaracion, setPreguntaAclaracion] = useState("");
  const [respuestaAclaracion, setRespuestaAclaracion] = useState("");
  const [respuestasAclaracion, setRespuestasAclaracion] = useState<string[]>([]);
  const [rondasAclaracion, setRondasAclaracion] = useState(0);
  const router = useRouter();

  async function procesar(archivo: File) {
    setError("");
    setCargando(true);
    try {
      const imagen = await comprimirFoto(archivo);
      await interpretar({ imagen });
    } catch {
      setError("No pudimos abrir la imagen. Prueba con otra foto.");
    } finally {
      setCargando(false);
    }
  }

  async function interpretar(entrada: FuenteInterpretacion) {
    setFuenteInterpretacion(entrada);
    setRespuestasAclaracion([]);
    setRondasAclaracion(0);
    await solicitarInterpretacion(entrada, [], 0);
  }

  async function responderAclaracion() {
    if (!fuenteInterpretacion || !respuestaAclaracion.trim()) return;
    await solicitarInterpretacion(
      fuenteInterpretacion,
      [...respuestasAclaracion, respuestaAclaracion.trim()],
      rondasAclaracion,
    );
  }

  async function solicitarInterpretacion(
    fuente: FuenteInterpretacion,
    respuestas: string[],
    rondasActuales: number,
  ) {
    setError("");
    setCargando(true);
    try {
      const entrada = respuestas.length
        ? { ...fuente, aclaracion: respuestas.join("\n") }
        : fuente;
      const interpretacion = await interpretarEnApi(entrada);
      if (interpretacion.estado === "aclaracion") {
        if (rondasActuales >= MAX_ACLARACIONES) {
          setPreguntaAclaracion("");
          setError("Aún faltan datos para completar el ejercicio. Puedes ingresarlos en el formulario manual.");
          return;
        }
        setPreguntaAclaracion(interpretacion.pregunta);
        setRespuestaAclaracion("");
        setRespuestasAclaracion(respuestas);
        setRondasAclaracion(rondasActuales + 1);
        return;
      }

      guardarInterpretacion({
        ejercicio: interpretacion.ejercicio,
        confianza: "media",
        enunciado: "texto" in fuente ? fuente.texto : null,
      });
      setPreguntaAclaracion("");
      setFuenteInterpretacion(null);
      router.push("/revisar");
    } catch (excepcion) {
      if (excepcion instanceof ErrorApi && excepcion.codigo === "FOTO_ILEGIBLE") {
        router.push("/nuevo/no-se-lee-bien");
        return;
      }
      if (
        excepcion instanceof ErrorApi
        && excepcion.codigo === "EJERCICIO_INVALIDO"
        && "imagen" in fuente
      ) {
        setError("No pudimos interpretar la imagen. Prueba otra foto o escribe el enunciado.");
        setPestana("texto");
        return;
      }
      if (excepcion instanceof ErrorApi && excepcion.codigo === "IA_NO_DISPONIBLE") setPestana("texto");
      setError(excepcion instanceof Error ? excepcion.message : "Ocurrió un error inesperado.");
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

      {error && <p className={styles.error} role="alert">{error}</p>}

      {preguntaAclaracion && (
        <section className={styles.aclaracion} aria-labelledby="titulo-aclaracion">
          <h2 id="titulo-aclaracion">Falta aclarar un dato</h2>
          <p>{preguntaAclaracion}</p>
          <label htmlFor="respuesta-aclaracion">Tu respuesta</label>
          <input
            id="respuesta-aclaracion"
            value={respuestaAclaracion}
            maxLength={1000}
            onChange={(evento) => setRespuestaAclaracion(evento.target.value)}
            placeholder="Escribe la aclaración"
          />
          <button type="button" disabled={!respuestaAclaracion.trim() || cargando} onClick={responderAclaracion}>
            {cargando ? "Revisando..." : "Enviar aclaración"}
          </button>
          <small>Aclaración {rondasAclaracion} de {MAX_ACLARACIONES}</small>
        </section>
      )}

      {pestana === "foto" ? (
        <CamaraEjercicio
          onFotoLista={({ archivo }) => void procesar(archivo)}
          disabled={cargando}
        />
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