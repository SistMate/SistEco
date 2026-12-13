"use client";


import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type PointerEvent as ReactPointerEvent,
  type RefObject,
} from "react";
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

type Estado = "abriendo" | "camara" | "procesando" | "recorte" | "sinCamara";

type Rect = { x: number; y: number; w: number; h: number };

const RECUADRO_INICIAL: Rect = { x: 0.06, y: 0.3, w: 0.88, h: 0.32 };
const RECUADRO_SUBIDA: Rect = { x: 0.05, y: 0.05, w: 0.9, h: 0.9 };
const LADO_MAXIMO_ORIGINAL = 2400;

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
  const visorRef = useRef<HTMLDivElement | null>(null);
  const marcoImagenRef = useRef<HTMLDivElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const solicitudRef = useRef(0); 
  const inputArchivoRef = useRef<HTMLInputElement | null>(null);
  const fotoCompletaRef = useRef<HTMLCanvasElement | null>(null); 

  const [estado, setEstado] = useState<Estado>(autoIniciar ? "abriendo" : "sinCamara");
  const [mensaje, setMensaje] = useState<string | null>(autoIniciar ? null : "Toca «Abrir cámara» para empezar.");
  const [recuadroVivo, setRecuadroVivo] = useState<Rect>(RECUADRO_INICIAL);
  const [recuadroFoto, setRecuadroFoto] = useState<Rect>(RECUADRO_SUBIDA);
  const [urlFoto, setUrlFoto] = useState<string | null>(null);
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
      if (urlFoto) URL.revokeObjectURL(urlFoto);
    };
  }, [urlFoto]);

  const mostrarRecorte = useCallback(async (canvas: HTMLCanvasElement, recuadro: Rect) => {
    const blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, "image/jpeg", 0.92));
    if (!blob) throw new Error("No se pudo preparar la foto.");
    fotoCompletaRef.current = canvas;
    setRecuadroFoto(recuadro);
    setUrlFoto(URL.createObjectURL(blob));
    setEstado("recorte");
  }, []);

  const tomarFoto = useCallback(async () => {
    const video = videoRef.current;
    const visor = visorRef.current;
    if (!video || !visor || !video.videoWidth) {
      setMensaje("La cámara todavía no está lista. Espera un segundo.");
      return;
    }
    setEstado("procesando");
    try {
      const canvas = dibujarEnCanvas(video, video.videoWidth, video.videoHeight, LADO_MAXIMO_ORIGINAL);
      const recuadro = recuadroVisorAFoto(recuadroVivo, visor.getBoundingClientRect(), video.videoWidth, video.videoHeight);
      detenerCamara();
      await mostrarRecorte(canvas, recuadro);
    } catch (e) {
      setEstado("camara");
      setMensaje(e instanceof Error ? e.message : "No se pudo tomar la foto.");
    }
  }, [detenerCamara, mostrarRecorte, recuadroVivo]);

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
        const canvas = dibujarEnCanvas(imagen.fuente, imagen.ancho, imagen.alto, LADO_MAXIMO_ORIGINAL);
        imagen.liberar();
        await mostrarRecorte(canvas, RECUADRO_SUBIDA);
      } catch (e) {
        setEstado("sinCamara");
        setMensaje(e instanceof Error ? e.message : "No se pudo leer la imagen.");
      }
    },
    [detenerCamara, mostrarRecorte],
  );

  const usarRecorte = useCallback(async () => {
    const canvas = fotoCompletaRef.current;
    if (!canvas) return;
    try {
      const r = recuadroFoto;
      const foto = await comprimirRegion(
        canvas,
        r.x * canvas.width,
        r.y * canvas.height,
        r.w * canvas.width,
        r.h * canvas.height,
        maxLado,
        maxBytes,
      );
      onFotoLista(foto);
    } catch (e) {
      setMensaje(e instanceof Error ? e.message : "No se pudo recortar la foto.");
    }
  }, [maxBytes, maxLado, onFotoLista, recuadroFoto]);

  const tomarOtra = useCallback(() => {
    fotoCompletaRef.current = null;
    setUrlFoto(null);
    void abrirCamara(camaras[indiceCamara]?.deviceId);
  }, [abrirCamara, camaras, indiceCamara]);

  const cambiarCamara = useCallback(() => {
    if (camaras.length < 2) return;
    const siguiente = (indiceCamara + 1) % camaras.length;
    setIndiceCamara(siguiente);
    void abrirCamara(camaras[siguiente].deviceId);
  }, [abrirCamara, camaras, indiceCamara]);

  const subirFoto = () => inputArchivoRef.current?.click();


  const enVisor = estado !== "recorte";

  return (
    <div className={estilos.contenedor}>
      <input ref={inputArchivoRef} type="file" accept="image/*" hidden onChange={alElegirArchivo} />

      <section className={estilos.columnaCamara} aria-label="Cámara">
        {enVisor && (
          <div ref={visorRef} className={estilos.visor}>
            {estado === "camara" && (
              <>
                <video ref={videoRef} className={estilos.video} autoPlay playsInline muted aria-label="Vista de la cámara" />
                <Recuadro rect={recuadroVivo} onChange={setRecuadroVivo} contenedorRef={visorRef} />
                <span className={estilos.guia}>Encuadra un solo ejercicio</span>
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
        )}

        {estado === "recorte" && urlFoto && (
          <div className={estilos.lienzoRecorte}>
            <div ref={marcoImagenRef} className={estilos.marcoImagen}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={urlFoto} alt="Foto del ejercicio para recortar" className={estilos.imagenRecorte} draggable={false} />
              <Recuadro rect={recuadroFoto} onChange={setRecuadroFoto} contenedorRef={marcoImagenRef} />
            </div>
          </div>
        )}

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

        {estado === "recorte" && (
          <>
            <p className={estilos.nota}>
              <b>Ajusta el recuadro a un solo ejercicio.</b> Arrastra las esquinas para cambiar el tamaño o el
              centro para moverlo.
            </p>
            <div className={estilos.filaBotones}>
              <button type="button" className={estilos.boton} onClick={() => void usarRecorte()} disabled={ocupado}>
                {ocupado ? "Leyendo el ejercicio…" : "Usar este recorte"}
              </button>
              <button type="button" className={estilos.botonSecundario} onClick={tomarOtra} disabled={ocupado}>
                Tomar otra
              </button>
            </div>
          </>
        )}

        {mensaje && (estado === "camara" || estado === "recorte") && (
          <p className={estilos.nota} role="alert">
            {mensaje}
          </p>
        )}
        {estado === "camara" && (
          <p className={estilos.nota}>A.D.D. leerá solo lo que esté dentro del recuadro. La foto no se guarda.</p>
        )}

        {mostrarConsejos && (
          <details className={estilos.consejosMovil}>
            <summary>Consejos para una buena foto</summary>
            <ul>
              <li>Un solo ejercicio dentro del recuadro, con sus incisos</li>
              <li>Buena luz, sin sombras ni reflejos</li>
              <li>Si la cámara no abre, permítela en el candado de la dirección o usa «Subir foto»</li>
            </ul>
          </details>
        )}
      </section>

      {mostrarConsejos && (
        <aside className={estilos.panel}>
          <div className={estilos.tarjeta}>
            <h2>Para una buena foto</h2>
            <ul>
              <li><b aria-hidden="true">✓</b>Un solo ejercicio dentro del recuadro, con sus incisos</li>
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


type Modo = "mover" | "n" | "s" | "e" | "w" | "nw" | "ne" | "sw" | "se";
const MINIMO = 0.12; 

function Recuadro({
  rect,
  onChange,
  contenedorRef,
}: {
  rect: Rect;
  onChange: (r: Rect) => void;
  contenedorRef: RefObject<HTMLDivElement | null>;
}) {
  const arrastre = useRef<{ modo: Modo; x0: number; y0: number; inicio: Rect } | null>(null);

  const empezar = (modo: Modo) => (ev: ReactPointerEvent<HTMLElement>) => {
    ev.preventDefault();
    ev.stopPropagation();
    ev.currentTarget.setPointerCapture(ev.pointerId);
    arrastre.current = { modo, x0: ev.clientX, y0: ev.clientY, inicio: rect };
  };

  const mover = (ev: ReactPointerEvent<HTMLElement>) => {
    const a = arrastre.current;
    const caja = contenedorRef.current?.getBoundingClientRect();
    if (!a || !caja || !caja.width || !caja.height) return;
    const dx = (ev.clientX - a.x0) / caja.width;
    const dy = (ev.clientY - a.y0) / caja.height;
    onChange(ajustar(a.inicio, a.modo, dx, dy));
  };

  const terminar = (ev: ReactPointerEvent<HTMLElement>) => {
    if (ev.currentTarget.hasPointerCapture(ev.pointerId)) ev.currentTarget.releasePointerCapture(ev.pointerId);
    arrastre.current = null;
  };

  const eventos = (modo: Modo) => ({
    onPointerDown: empezar(modo),
    onPointerMove: mover,
    onPointerUp: terminar,
    onPointerCancel: terminar,
  });

  return (
    <div
      className={estilos.recuadro}
      style={{ left: `${rect.x * 100}%`, top: `${rect.y * 100}%`, width: `${rect.w * 100}%`, height: `${rect.h * 100}%` }}
      {...eventos("mover")}
      role="group"
      aria-label="Recuadro de recorte: arrastra las esquinas para ajustarlo"
    >
      <span className={`${estilos.borde} ${estilos.bn}`} {...eventos("n")} />
      <span className={`${estilos.borde} ${estilos.bs}`} {...eventos("s")} />
      <span className={`${estilos.borde} ${estilos.bw}`} {...eventos("w")} />
      <span className={`${estilos.borde} ${estilos.be}`} {...eventos("e")} />
      <span className={`${estilos.asa} ${estilos.nw}`} {...eventos("nw")} />
      <span className={`${estilos.asa} ${estilos.ne}`} {...eventos("ne")} />
      <span className={`${estilos.asa} ${estilos.sw}`} {...eventos("sw")} />
      <span className={`${estilos.asa} ${estilos.se}`} {...eventos("se")} />
    </div>
  );
}

function ajustar(r: Rect, modo: Modo, dx: number, dy: number): Rect {
  const limitar = (v: number, min: number, max: number) => Math.min(Math.max(v, min), max);
  let { x, y, w, h } = r;

  if (modo === "mover") {
    x = limitar(r.x + dx, 0, 1 - r.w);
    y = limitar(r.y + dy, 0, 1 - r.h);
    return { x, y, w, h };
  }
  if (modo.includes("w")) {
    x = limitar(r.x + dx, 0, r.x + r.w - MINIMO);
    w = r.x + r.w - x;
  }
  if (modo.includes("e")) {
    w = limitar(r.w + dx, MINIMO, 1 - r.x);
  }
  if (modo.includes("n")) {
    y = limitar(r.y + dy, 0, r.y + r.h - MINIMO);
    h = r.y + r.h - y;
  }
  if (modo.includes("s")) {
    h = limitar(r.h + dy, MINIMO, 1 - r.y);
  }
  return { x, y, w, h };
}

function recuadroVisorAFoto(r: Rect, visor: DOMRect, anchoVideo: number, altoVideo: number): Rect {
  const escala = Math.max(visor.width / anchoVideo, visor.height / altoVideo);
  const desplX = (visor.width - anchoVideo * escala) / 2;
  const desplY = (visor.height - altoVideo * escala) / 2;
  const aFotoX = (f: number) => (f * visor.width - desplX) / escala / anchoVideo;
  const aFotoY = (f: number) => (f * visor.height - desplY) / escala / altoVideo;
  const x1 = Math.max(0, aFotoX(r.x));
  const y1 = Math.max(0, aFotoY(r.y));
  const x2 = Math.min(1, aFotoX(r.x + r.w));
  const y2 = Math.min(1, aFotoY(r.y + r.h));
  return { x: x1, y: y1, w: Math.max(MINIMO, x2 - x1), h: Math.max(MINIMO, y2 - y1) };
}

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

function dibujarEnCanvas(fuente: CanvasImageSource, ancho: number, alto: number, ladoMaximo: number): HTMLCanvasElement {
  const escala = Math.min(1, ladoMaximo / Math.max(ancho, alto));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(ancho * escala);
  canvas.height = Math.round(alto * escala);
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("El navegador no pudo procesar la imagen.");
  ctx.fillStyle = "#FFFFFF";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(fuente, 0, 0, canvas.width, canvas.height);
  return canvas;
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

async function comprimirRegion(
  fuente: HTMLCanvasElement,
  sx: number,
  sy: number,
  sw: number,
  sh: number,
  maxLado: number,
  maxBytes: number,
): Promise<FotoLista> {
  let lado = maxLado;
  let calidad = 0.88;

  for (let intento = 0; intento < 8; intento++) {
    const escala = Math.min(1, lado / Math.max(sw, sh));
    const w = Math.max(1, Math.round(sw * escala));
    const h = Math.max(1, Math.round(sh * escala));

    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("El navegador no pudo procesar la imagen.");
    ctx.drawImage(fuente, sx, sy, sw, sh, 0, 0, w, h);

    const blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, "image/jpeg", calidad));
    if (!blob) throw new Error("No se pudo comprimir la foto.");

    if (blob.size <= maxBytes) {
      const archivo = new File([blob], `ejercicio-${Date.now()}.jpg`, { type: "image/jpeg" });
      return { archivo, base64: await aBase64(blob), mimeType: "image/jpeg", bytes: blob.size };
    }
    if (calidad > 0.6) calidad -= 0.1;
    else lado = Math.round(lado * 0.8);
  }
  throw new Error("La foto es demasiado pesada. Achica el recuadro o toma otra foto.");
}

function aBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const lector = new FileReader();
    lector.onload = () => resolve(String(lector.result).split(",")[1] ?? "");
    lector.onerror = () => reject(new Error("No se pudo leer la foto."));
    lector.readAsDataURL(blob);
  });
}