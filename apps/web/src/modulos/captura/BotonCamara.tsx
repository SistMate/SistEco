"use client";

import { useRef, useState } from "react";
import { comprimirFoto } from "./comprimirFoto";
import { VistaPreviaFoto } from "./VistaPreviaFoto";
import styles from "./captura.module.css";

type Props = {
  /** Recibe la foto comprimida (data URL) para interpretarla. */
  onFotoLista: (imagen: string) => void;
  cargando?: boolean;
};

export function BotonCamara({ onFotoLista, cargando = false }: Props) {
  const camara = useRef<HTMLInputElement>(null);
  const galeria = useRef<HTMLInputElement>(null);
  const [imagen, setImagen] = useState<string | null>(null);
  const [errorLocal, setErrorLocal] = useState<string | null>(null);

  async function procesar(archivo: File | undefined) {
    if (!archivo) return;
    setErrorLocal(null);
    try {
      const comprimida = await comprimirFoto(archivo);
      setImagen(comprimida);
      onFotoLista(comprimida);
    } catch {
      setErrorLocal("No pudimos abrir la imagen. Prueba con otra foto.");
    }
  }

  return (
    <section className={styles.panel} aria-label="Sacar foto al enunciado">
      <VistaPreviaFoto imagen={imagen} />

      <div className={styles.controles}>
        <button
          type="button"
          className={styles.botonIcono}
          aria-label="Elegir de la galería"
          onClick={() => galeria.current?.click()}
          disabled={cargando}
        >
          🖼
        </button>
        <button
          type="button"
          className={styles.botonCaptura}
          aria-label="Capturar foto"
          onClick={() => camara.current?.click()}
          disabled={cargando}
        />
        {/* El flash lo maneja el sistema al abrir la cámara nativa; se deja el botón por el mockup. */}
        <button type="button" className={styles.botonIcono} aria-label="Flash" disabled>
          ⚡
        </button>
      </div>

      <input
        ref={camara}
        type="file"
        accept="image/*"
        capture="environment"
        hidden
        onChange={(e) => procesar(e.target.files?.[0])}
      />
      <input
        ref={galeria}
        type="file"
        accept="image/*"
        hidden
        onChange={(e) => procesar(e.target.files?.[0])}
      />

      {errorLocal && <p className={styles.errorLocal}>{errorLocal}</p>}
      <p className={styles.nota}>
        AmortiCore leerá la foto para extraer los datos. Usa buena luz y revisa lo entendido antes de resolver.
      </p>
    </section>
  );
}
