"use client";

import { useRouter } from "next/navigation";
import { FormEvent, useEffect, useState } from "react";
import {
  EjercicioSchema,
  Ejercicio,
  Frecuencia,
  SistemaAmortizacion,
  TipoTasa,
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
  const [ejercicioBase, setEjercicioBase] = useState<Ejercicio | null>(null);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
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
    } catch (excepcion) {
      setError(excepcion instanceof Error ? `No se pudieron cargar los datos editables: ${excepcion.message}` : "No se pudieron cargar los datos editables.");
    }
  }, []);

  async function resolver(evento: FormEvent) {
    evento.preventDefault();
    setError("");
    setCargando(true);
    try {
      const ejercicio = EjercicioSchema.parse({
        monto,
        tasa: { valor: valorTasa, tipo: tipoTasa, periodo: periodoTasa },
        pagos: { cuotas, frecuencia: frecuenciaPago },
        sistema,
        gracia,
        supuestos: ejercicioBase?.supuestos ?? [],
        ...(ejercicioBase?.precio !== undefined ? { precio: ejercicioBase.precio } : {}),
        ...(ejercicioBase?.cuotaInicial !== undefined ? { cuotaInicial: ejercicioBase.cuotaInicial } : {}),
        ...(ejercicioBase?.bono !== undefined ? { bono: ejercicioBase.bono } : {}),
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
          <button type="button" className={styles.volver} aria-label="Volver">←</button>
          <div>
            <h1>Formulario</h1>
            <p>Ingresa los datos del ejercicio</p>
          </div>
        </header>

        <section className={styles.seccion}>
          <h2>Préstamo</h2>
          <label htmlFor="monto">Monto del préstamo (P)</label>
          <div className={styles.prefijo}>
            <span>$</span>
            <input id="monto" type="number" min="0" step="0.01" value={monto} onChange={(e) => setMonto(Number(e.target.value))} />
          </div>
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
