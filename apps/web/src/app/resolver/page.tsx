"use client";

import { useRouter } from "next/navigation";
import { FormEvent, useEffect, useState } from "react";
import {
  EjercicioSchema,
  Ejercicio,
  Frecuencia,
  SistemaAmortizacion,
  TipoTasa,
  Incognita,
} from "@amortizacion/contratos";
import { resolverEjercicio } from "../../servicios/clienteApi";
import styles from "./resolver.module.css";

const FRECUENCIAS: Frecuencia[] = [
  "Mensual",
  "Bimensual",
  "Trimestral",
  "Cuatrimestral",
  "Semestral",
  "Anual",
];

export default function ResolverPage() {
  const router = useRouter();
  const [monto, setMonto] = useState(15000);
  const [valorTasa, setValorTasa] = useState(19);
  const [tipoTasa, setTipoTasa] = useState<TipoTasa>("Efectiva");
  const [periodoTasa, setPeriodoTasa] = useState<Frecuencia>("Anual");
  const [cuotas, setCuotas] = useState(12);
  const [frecuenciaPago, setFrecuenciaPago] = useState<Frecuencia>("Mensual");
  const [sistema, setSistema] = useState<SistemaAmortizacion>("PRICE");
  const [gracia, setGracia] = useState(0);
  const [precio, setPrecio] = useState(0);
  const [cuotaInicial, setCuotaInicial] = useState(0);
  const [bono, setBono] = useState(0);
  const [incognita, setIncognita] = useState<Incognita | undefined>(undefined);
  const [ejercicioBase, setEjercicioBase] = useState<Ejercicio | null>(null);
  const [supuestos, setSupuestos] = useState<string[]>([]);
  const [textoEjercicio, setTextoEjercicio] = useState("");
  const [fotoEjercicio, setFotoEjercicio] = useState("");
  const [modoCaptura, setModoCaptura] = useState<"texto" | "foto" | null>(null);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const modo = sessionStorage.getItem("modo-captura") as "texto" | "foto" | null;
    if (modo) {
      setModoCaptura(modo);
      sessionStorage.removeItem("modo-captura");
    }

    const foto = sessionStorage.getItem("captura-ejercicio");
    if (foto) {
      setFotoEjercicio(foto);
      sessionStorage.removeItem("captura-ejercicio");
    }

    const inicial = sessionStorage.getItem("ejercicio-inicial");
    if (inicial) {
      try {
        const ejercicio = EjercicioSchema.parse(JSON.parse(inicial));
        sessionStorage.removeItem("ejercicio-inicial");
        setEjercicioBase(ejercicio);
        setMonto(ejercicio.monto);
        setValorTasa(ejercicio.tasa.valor);
        setTipoTasa(ejercicio.tasa.tipo);
        setPeriodoTasa(ejercicio.tasa.periodo);
        setCuotas(ejercicio.pagos.cuotas);
        setFrecuenciaPago(ejercicio.pagos.frecuencia);
        setSistema(ejercicio.sistema);
        setGracia(ejercicio.gracia);
        setSupuestos(ejercicio.supuestos);
      } catch {
        // El ejemplo inválido se ignora y se conserva el formulario vacío.
      }
    }

    if (sessionStorage.getItem("editar-ejercicio") !== "true") return;
    sessionStorage.removeItem("editar-ejercicio");

    try {
      const guardado = sessionStorage.getItem("ejercicio-amortizacion");
      if (!guardado) return;
      const ejercicio = EjercicioSchema.parse(JSON.parse(guardado));
      setEjercicioBase(ejercicio);
      setMonto(ejercicio.monto);
      setValorTasa(ejercicio.tasa.valor);
      setTipoTasa(ejercicio.tasa.tipo);
      setPeriodoTasa(ejercicio.tasa.periodo);
      setCuotas(ejercicio.pagos.cuotas);
      setFrecuenciaPago(ejercicio.pagos.frecuencia);
      setSistema(ejercicio.sistema);
      setGracia(ejercicio.gracia);
      setSupuestos(ejercicio.supuestos);
      setPrecio(ejercicio.precio ?? 0);
      setCuotaInicial(ejercicio.cuotaInicial ?? 0);
      setBono(ejercicio.bono ?? 0);
      setIncognita(ejercicio.incognita);
    } catch (excepcion) {
      setError(excepcion instanceof Error ? `No se pudieron cargar los datos editables: ${excepcion.message}` : "No se pudieron cargar los datos editables.");
    }
  }, []);

  async function resolver(evento: FormEvent) {
    evento.preventDefault();
    setError("");
    setCargando(true);
    try {
      const montoFinanciado = precio > 0
        ? Math.max(0, precio - cuotaInicial - bono)
        : monto;
      const ejercicio = EjercicioSchema.parse({
        monto: montoFinanciado,
        tasa: { valor: valorTasa, tipo: tipoTasa, periodo: periodoTasa },
        pagos: { cuotas, frecuencia: frecuenciaPago },
        sistema,
        gracia,
        supuestos,
        ...(precio > 0 ? { precio, cuotaInicial, bono } : {}),
        ...(incognita ? { incognita } : {}),
      });
      const resultado = await resolverEjercicio(ejercicio);
      sessionStorage.setItem("ejercicio-amortizacion", JSON.stringify(ejercicio));
      sessionStorage.setItem("resultado-amortizacion", JSON.stringify(resultado));
      router.push("/resultado");
    } catch (excepcion) {
      setError(excepcion instanceof Error ? excepcion.message : "Ocurrió un error inesperado.");
    } finally {
      setCargando(false);
    }
  }

  return (
    <main className={styles.pagina}>
      <form className={styles.formulario} onSubmit={resolver}>
        <header className={styles.encabezado}>
          <button type="button" className={styles.volver} aria-label="Volver al inicio" onClick={() => router.push("/")}>←</button>
          <div>
            <h1>Formulario</h1>
            <p>Ingresa los datos del ejercicio</p>
          </div>
        </header>

        {modoCaptura === "texto" && (
          <section className={styles.capturaTexto}>
            <label htmlFor="textoEjercicio">Escribe o pega el enunciado</label>
            <textarea
              id="textoEjercicio"
              value={textoEjercicio}
              onChange={(evento) => setTextoEjercicio(evento.target.value)}
              placeholder="Ejemplo: Una deuda de $15 000 se paga en 10 cuotas semestrales..."
              rows={5}
            />
            {textoEjercicio.trim() && <button type="button" onClick={() => setTextoEjercicio(textoEjercicio.trim())}>Texto listo</button>}
          </section>
        )}

        {modoCaptura === "foto" && fotoEjercicio && (
          <section className={styles.capturaFoto}>
            <img src={fotoEjercicio} alt="Vista previa del ejercicio" />
            <p>Foto cargada. Completa los datos visibles antes de resolver.</p>
          </section>
        )}

        <section className={styles.seccion}>
          <h2>Préstamo</h2>
          <label htmlFor="monto">Monto del préstamo (P)</label>
          <div className={styles.prefijo}>
            <span>$</span>
            <input id="monto" type="number" min="0" step="0.01" value={monto} onChange={(e) => setMonto(Number(e.target.value))} />
          </div>
          <details className={styles.opcionales}>
            <summary>Agregar precio, cuota inicial o bono</summary>
            <div className={styles.datosOpcionales}>
              <label>Precio<input type="number" min="0" step="0.01" value={precio} onChange={(e) => setPrecio(Number(e.target.value))} /></label>
              <label>Cuota inicial<input type="number" min="0" step="0.01" value={cuotaInicial} onChange={(e) => setCuotaInicial(Number(e.target.value))} /></label>
              <label>Bono<input type="number" min="0" step="0.01" value={bono} onChange={(e) => setBono(Number(e.target.value))} /></label>
            </div>
          </details>
        </section>

        <section className={styles.seccion}>
          <h2>Tasa de interés</h2>
          <div className={styles.grupoTasa}>
            <label>Valor</label>
            <label>Tipo</label>
            <label>Período</label>
            <div className={styles.sufijo}>
              <input type="number" min="0" step="0.01" value={valorTasa} onChange={(e) => setValorTasa(Number(e.target.value))} />
              <span>%</span>
            </div>
            <select value={tipoTasa} onChange={(e) => setTipoTasa(e.target.value as TipoTasa)}>
              <option>Efectiva</option>
              <option>Nominal</option>
            </select>
            <select value={periodoTasa} onChange={(e) => setPeriodoTasa(e.target.value as Frecuencia)}>
              {FRECUENCIAS.map((frecuencia) => <option key={frecuencia}>{frecuencia}</option>)}
            </select>
          </div>
        </section>

        <section className={styles.seccion}>
          <h2>Pagos</h2>
          <div className={styles.dosColumnas}>
            <div>
              <label htmlFor="cuotas">N.º de cuotas</label>
              <input id="cuotas" type="number" min="1" step="1" value={cuotas} onChange={(e) => setCuotas(Number(e.target.value))} />
            </div>
            <div>
              <label htmlFor="frecuencia">Frecuencia</label>
              <select id="frecuencia" value={frecuenciaPago} onChange={(e) => setFrecuenciaPago(e.target.value as Frecuencia)}>
                {FRECUENCIAS.map((frecuencia) => <option key={frecuencia}>{frecuencia}</option>)}
              </select>
            </div>
          </div>
          <label>Sistema de amortización</label>
          <div className={styles.segmentado}>
            {(["PRICE", "SAC", "Ambos"] as const).map((opcion) => (
              <button type="button" key={opcion} className={sistema === opcion ? styles.activo : ""} onClick={() => setSistema(opcion)}>{opcion}</button>
            ))}
          </div>
          <label htmlFor="incognita">Incógnita distinta de la cuota regular</label>
          <select id="incognita" value={incognita ?? ""} onChange={(e) => setIncognita(e.target.value ? e.target.value as Incognita : undefined)}>
            <option value="">Ninguna</option>
            <option value="interesesTotales">Interés total</option>
            <option value="primerComposicion">Composición de la primera cuota</option>
            <option value="totalPagado">Total pagado</option>
            <option value="n">Número de cuotas</option>
            <option value="tasa">Tasa periódica</option>
            <option value="monto">Monto financiado</option>
          </select>
          <div className={styles.gracia}>
            <div>
              <h3>Períodos de gracia</h3>
              <p>Solo se pagan intereses</p>
            </div>
            <input aria-label="Períodos de gracia" type="number" min="0" step="1" value={gracia} onChange={(e) => setGracia(Number(e.target.value))} />
          </div>
        </section>

        {error && <p className={styles.error} role="alert">{error}</p>}
        <button className={styles.resolver} type="submit" disabled={cargando}>{cargando ? "Resolviendo..." : "Resolver paso a paso →"}</button>
        <p className={styles.ayuda}>Completa monto, tasa y número de cuotas</p>
      </form>
    </main>
  );
}
