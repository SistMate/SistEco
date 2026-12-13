"use client";


import { useCallback, useEffect, useRef, useState, type ChangeEvent } from "react";
import estilos from "./CamaraEjercicio.module.css";

export type FotoLista = {
  archivo: File; 
  base64: string;
  mimeType: "image/jpeg";
  bytes: number;
};

type Props = {
  onFotoLista: (foto: FotoLista) => void;
  autoIniciar?: boolean;
  mostrarConsejos?: boolean;
  ocupado?: boolean;
  disabled?: boolean;
  maxBytes?: number;
  maxLado?: number;
};

type Estado = "abriendo" | "camara" | "procesando" | "vista" | "sinCamara";

export function CamaraEjercicio({
  onFotoLista,
  autoIniciar = true,
  mostrarConsejos = true,
  ocupado: ocupadoProp = false,
  disabled = false,
  maxBytes = 1_000_000,
  maxLado = 1600,
}: Props) {
  const ocupado = ocupadoProp || disabled;
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const solicitudRef = useRef(0); 
  const inputArchivoRef = useRef<HTMLInputElement | null>(null);

  const [estado, setEstado] = useState<Estado>(autoIniciar ? "abriendo" : "sinCamara");
  const [mensaje, setMensaje] = useState<string | null>(autoIniciar ? null : "Toca «Abrir cámara» para empezar.");
  const [vistaPrevia, setVistaPrevia] = useState<{ url: string; foto: FotoLista } | null>(null);
  const [camaras, setCamaras] = useState<MediaDeviceInfo[]>([]);
  const [indiceCamara, setIndiceCamara] = useState(0);

  const detenerCamara = useCallback(() => {
    solicitudRef.current++; 
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
  }, []);

  const abrirCamara = useCallback(
    async (deviceId?: string) => {
      detenerCamara();
      const id = ++solicitudRef.current;
      setMensaje(null);

      if (!window.isSecureContext) {
        setEstado("sinCamara");
        setMensaje("La cámara solo funciona con HTTPS o en localhost. Usa «Subir foto».");
        return;
      }
      if (!navigator.mediaDevices?.getUserMedia) {
        setEstado("sinCamara");
        setMensaje("Este navegador no permite usar la cámara. Usa «Subir foto».");
        return;
      }

      setEstado("abriendo");
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: false,
          video: deviceId
            ? { deviceId: { exact: deviceId }, width: { ideal: 1920 }, height: { ideal: 1080 } }
            : { facingMode: { ideal: "environment" }, width: { ideal: 1920 }, height: { ideal: 1080 } },
        });
        if (id !== solicitudRef.current) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        setEstado("camara");
        const dispositivos = await navigator.mediaDevices.enumerateDevices();
        if (id === solicitudRef.current) setCamaras(dispositivos.filter((d) => d.kind === "videoinput"));
      } catch (e) {
        if (id !== solicitudRef.current) return;
        setEstado("sinCamara");
        setMensaje(mensajeDeError(e));
      }
    },
    [detenerCamara],
  );

  useEffect(() => {
    if (autoIniciar) void abrirCamara();
    return detenerCamara;
  }, [autoIniciar, abrirCamara, detenerCamara]);

  useEffect(() => {
    const video = videoRef.current;
    if (estado !== "camara" || !video || !streamRef.current) return;
    if (video.srcObject !== streamRef.current) video.srcObject = streamRef.current;
    video.play().catch(() => {
    });
  }, [estado]);

  useEffect(() => {
    return () => {
      if (vistaPrevia) URL.revokeObjectURL(vistaPrevia.url);
    };
  }, [vistaPrevia]);

  const mostrarVistaPrevia = useCallback((foto: FotoLista) => {
    setVistaPrevia({ url: URL.createObjectURL(foto.archivo), foto });
    setEstado("vista");
  }, []);

  const tomarFoto = useCallback(async () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth) {
      setMensaje("La cámara todavía no está lista. Espera un segundo.");
      return;
    }
    setEstado("procesando");
    try {
      const foto = await comprimirFuente(video, video.videoWidth, video.videoHeight, maxLado, maxBytes);
      detenerCamara();
      mostrarVistaPrevia(foto);
    } catch (e) {
      setEstado("camara");
      setMensaje(e instanceof Error ? e.message : "No se pudo tomar la foto.");
    }
  }, [detenerCamara, maxBytes, maxLado, mostrarVistaPrevia]);

  const alElegirArchivo = useCallback(
    async (ev: ChangeEvent<HTMLInputElement>) => {
      const archivo = ev.target.files?.[0];
      ev.target.value = ""; 
      if (!archivo) return;
      if (!archivo.type.startsWith("image/") && !/\.(heic|heif)$/i.test(archivo.name)) {
        setMensaje("Ese archivo no es una imagen. Elige una foto JPG o PNG.");
        return;
      }
      detenerCamara();
      setEstado("procesando");
      setMensaje(null);
      try {
        const imagen = await decodificarImagen(archivo);
        const foto = await comprimirFuente(imagen.fuente, imagen.ancho, imagen.alto, maxLado, maxBytes);
        imagen.liberar();
        mostrarVistaPrevia(foto);
      } catch (e) {
        setEstado("sinCamara");
        setMensaje(e instanceof Error ? e.message : "No se pudo leer la imagen.");
      }
    },
    [detenerCamara, maxBytes, maxLado, mostrarVistaPrevia],
  );

  const tomarOtra = useCallback(() => {
    setVistaPrevia(null);
    void abrirCamara(camaras[indiceCamara]?.deviceId);
  }, [abrirCamara, camaras, indiceCamara]);

  const cambiarCamara = useCallback(() => {
    if (camaras.length < 2) return;
    const siguiente = (indiceCamara + 1) % camaras.length;
    setIndiceCamara(siguiente);
    void abrirCamara(camaras[siguiente].deviceId);
  }, [abrirCamara, camaras, indiceCamara]);

  const usarFoto = useCallback(() => {
    if (vistaPrevia) onFotoLista(vistaPrevia.foto);
  }, [onFotoLista, vistaPrevia]);

  const subirFoto = () => inputArchivoRef.current?.click();

  return (
    <div className={estilos.contenedor}>
      <input ref={inputArchivoRef} type="file" accept="image/*" hidden onChange={alElegirArchivo} />

      <section className={estilos.columnaCamara} aria-label="Cámara">
        <div className={estilos.visor}>
          {estado === "camara" && (
            <video ref={videoRef} className={estilos.video} autoPlay playsInline muted aria-label="Vista de la cámara" />
          )}
          {estado === "vista" && vistaPrevia && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={vistaPrevia.url} alt="Foto del ejercicio" className={estilos.foto} />
          )}

          {estado !== "vista" && (
            <>
              <div className={estilos.esquinas} aria-hidden="true">
                <span />
                <span />
                <span />
                <span />
              </div>
              <span className={estilos.guia}>Encuadra todo el enunciado</span>
            </>
          )}

          {estado === "abriendo" && (
            <div className={estilos.mensajeVisor} role="status">
              <p>Abriendo la cámara… Si el navegador pregunta, toca «Permitir».</p>
            </div>
          )}
          {estado === "procesando" && (
            <div className={estilos.mensajeVisor} role="status">
              <p>Preparando la foto…</p>
            </div>
          )}
          {estado === "sinCamara" && (
            <div className={estilos.mensajeVisor} role="alert">
              {mensaje && <p>{mensaje}</p>}
              <div className={estilos.filaBotones} style={{ justifyContent: "center", width: "100%", maxWidth: 420 }}>
                <button type="button" className={estilos.boton} onClick={() => void abrirCamara()}>
                  {autoIniciar ? "Reintentar" : "Abrir cámara"}
                </button>
                <button type="button" className={estilos.botonSecundario} onClick={subirFoto}>
                  Subir foto
                </button>
              </div>
            </div>
          )}
        </div>

        {estado === "camara" && (
          <div className={estilos.controles}>
            <button type="button" className={estilos.botonIcono} onClick={subirFoto} disabled={ocupado}>
              <IconoGaleria /> Subir foto
            </button>
            <button
              type="button"
              className={estilos.disparador}
              onClick={() => void tomarFoto()}
              disabled={ocupado}
              aria-label="Tomar foto"
            />
            {camaras.length > 1 ? (
              <button type="button" className={estilos.botonIcono} onClick={cambiarCamara} disabled={ocupado}>
                <IconoCambiar /> Cambiar
              </button>
            ) : (
              <span />
            )}
          </div>
        )}

        {estado === "vista" && (
          <div className={estilos.filaBotones}>
            <button type="button" className={estilos.boton} onClick={usarFoto} disabled={ocupado}>
              {ocupado ? "Leyendo el ejercicio…" : "Usar esta foto"}
            </button>
            <button type="button" className={estilos.botonSecundario} onClick={tomarOtra} disabled={ocupado}>
              Tomar otra
            </button>
          </div>
        )}

        {mensaje && estado === "camara" && (
          <p className={estilos.nota} role="alert">
            {mensaje}
          </p>
        )}
        <p className={estilos.nota}>
          A.D.D. leerá la foto para extraer los datos. La foto no se guarda.
        </p>
      </section>

      {mostrarConsejos && (
        <aside className={estilos.panel}>
          <div className={estilos.tarjeta}>
            <h2>Para una buena foto</h2>
            <ul>
              <li><b aria-hidden="true">✓</b>Todo el enunciado dentro del marco, con los incisos</li>
              <li><b aria-hidden="true">✓</b>Buena luz, sin sombras ni reflejos</li>
              <li><b aria-hidden="true">✓</b>La hoja derecha y la cámara quieta</li>
            </ul>
          </div>
          <div className={estilos.tarjetaAviso}>
            <h2>¿La cámara no abre?</h2>
            <p>
              Permite la cámara en el candado junto a la dirección de la página y cierra otras apps que la usen
              (Meet, Zoom, WhatsApp). También puedes usar «Subir foto».
            </p>
          </div>
        </aside>
      )}
    </div>
  );
}

export default CamaraEjercicio;


function IconoGaleria() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <circle cx="9" cy="10" r="1.5" />
      <path d="M21 16l-5-5-9 8" />
    </svg>
  );
}

function IconoCambiar() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4 7h11l-3-3" />
      <path d="M20 17H9l3 3" />
    </svg>
  );
}

function mensajeDeError(e: unknown): string {
  const nombre = e instanceof DOMException ? e.name : "";
  switch (nombre) {
    case "NotAllowedError":
    case "SecurityError":
      return "No diste permiso para usar la cámara. Toca el candado junto a la dirección de la página, permite la cámara y toca «Reintentar». También puedes subir una foto.";
    case "NotFoundError":
    case "OverconstrainedError":
      return "No se encontró una cámara en este dispositivo. Sube una foto del ejercicio.";
    case "NotReadableError":
    case "AbortError":
      return "La cámara está ocupada por otra aplicación (Zoom, Meet, WhatsApp u otra pestaña). Ciérrala y toca «Reintentar».";
    default:
      return "No se pudo abrir la cámara. Toca «Reintentar» o sube una foto.";
  }
}

type ImagenDecodificada = {
  fuente: CanvasImageSource;
  ancho: number;
  alto: number;
  liberar: () => void;
};

async function decodificarImagen(archivo: File): Promise<ImagenDecodificada> {
  if ("createImageBitmap" in window) {
    try {
      const bmp = await createImageBitmap(archivo, { imageOrientation: "from-image" });
      return { fuente: bmp, ancho: bmp.width, alto: bmp.height, liberar: () => bmp.close() };
    } catch {
      /* sigue con <img> */
    }
  }
  const url = URL.createObjectURL(archivo);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("formato"));
      el.src = url;
    });
    return { fuente: img, ancho: img.naturalWidth, alto: img.naturalHeight, liberar: () => URL.revokeObjectURL(url) };
  } catch {
    URL.revokeObjectURL(url);
    throw new Error(
      /\.(heic|heif)$/i.test(archivo.name) || archivo.type.includes("heic")
        ? "Este navegador no puede abrir fotos HEIC del iPhone. Toma la foto con la cámara de la página o cambia el formato a JPG en Ajustes › Cámara › Formatos › Más compatible."
        : "No se pudo leer la imagen. Prueba con otra foto JPG o PNG.",
    );
  }
}

async function comprimirFuente(
  fuente: CanvasImageSource,
  ancho: number,
  alto: number,
  maxLado: number,
  maxBytes: number,
): Promise<FotoLista> {
  let lado = maxLado;
  let calidad = 0.85;

  for (let intento = 0; intento < 8; intento++) {
    const escala = Math.min(1, lado / Math.max(ancho, alto));
    const w = Math.round(ancho * escala);
    const h = Math.round(alto * escala);

    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("El navegador no pudo procesar la imagen.");
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(0, 0, w, h);
    ctx.drawImage(fuente, 0, 0, w, h);

    const blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, "image/jpeg", calidad));
    if (!blob) throw new Error("No se pudo comprimir la foto.");

    if (blob.size <= maxBytes) {
      const archivo = new File([blob], `ejercicio-${Date.now()}.jpg`, { type: "image/jpeg" });
      return { archivo, base64: await aBase64(blob), mimeType: "image/jpeg", bytes: blob.size };
    }
    if (calidad > 0.6) calidad -= 0.1;
    else lado = Math.round(lado * 0.8);
  }
  throw new Error("La foto es demasiado pesada. Acércate un poco más al ejercicio e inténtalo de nuevo.");
}

function aBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const lector = new FileReader();
    lector.onload = () => resolve(String(lector.result).split(",")[1] ?? "");
    lector.onerror = () => reject(new Error("No se pudo leer la foto."));
    lector.readAsDataURL(blob);
  });
}