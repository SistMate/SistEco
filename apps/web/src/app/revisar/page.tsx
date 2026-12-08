"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { EjercicioSchema } from "@amortizacion/contratos";
import { DatosEditables, FormularioEjercicio, datosDesdeEjercicio } from "../../modulos/revision/FormularioEjercicio";
import { ListaSupuestos } from "../../modulos/revision/ListaSupuestos";
import { Confianza, guardarResolucion, leerInterpretacion } from "../../estado/ejercicioActual";
import { resolverEjercicio } from "../../servicios/clienteApi";
import styles from "./revisar.module.css";

/**
 * Paso 2 de 3 · "Esto entendí".
 * Muestra lo que la IA leyó, deja corregirlo y recién entonces manda a resolver.
 * La web no calcula: solo valida con el contrato y llama a la API.
 */
export default function RevisarPage() {
  const router = useRouter();
  const [cargado, setCargado] = useState(false);
  const [datos, setDatos] = useState<DatosEditables | null>(null);
  const [supuestos, setSupuestos] = useState<string[]>([]);
  const [confianza, setConfianza] = useState<Confianza>("media");
  const [errores, setErrores] = useState<string[]>([]);
  const [resolviendo, setResolviendo] = useState(false);

  useEffect(() => {
    const interpretacion = leerInterpretacion();
    if (interpretacion) {
      setDatos(datosDesdeEjercicio(interpretacion.ejercicio));
      setSupuestos(interpretacion.ejercicio.supuestos);
      setConfianza(interpretacion.confianza);
    }
    setCargado(true);
  }, []);

  async function resolver() {
    if (!datos) return;
    setErrores([]);
    const usaPrecio = datos.precio > 0;
    const montoFinanciado = usaPrecio ? Math.max(0, datos.precio - datos.cuotaInicial - datos.bono) : datos.monto;
    const validacion = EjercicioSchema.safeParse({
      monto: montoFinanciado,
      tasa: { valor: datos.valorTasa, tipo: datos.tipoTasa, periodo: datos.periodoTasa },
      pagos: { cuotas: datos.cuotas, frecuencia: datos.frecuencia },
      sistema: datos.sistema,
      gracia: datos.gracia,
      supuestos,
      ...(usaPrecio ? { precio: datos.precio, cuotaInicial: datos.cuotaInicial, bono: datos.bono } : {}),
    });
    if (!validacion.success) {
      setErrores(validacion.error.issues.map((i) => i.message));
      return;
    }

    setResolviendo(true);
    try {
      const resultado = await resolverEjercicio(validacion.data);
      guardarResolucion(validacion.data, resultado);
      router.push("/solucion");
    } catch (excepcion) {
      setErrores([excepcion instanceof Error ? excepcion.message : "Ocurrió un error inesperado."]);
    } finally {
      setResolviendo(false);
    }
  }

  if (!cargado) return <main className={styles.pantalla} />;

  if (!datos) {
    return (
      <main className={styles.pantalla}>
        <header className={styles.encabezado}>
          <Link href="/" className={styles.volver} aria-label="Volver al inicio">←</Link>
          <div><h1 className={styles.titulo}>Esto entendí</h1></div>
        </header>
        <section className={styles.vacio}>
          <p>Todavía no hay un ejercicio para revisar.</p>
          <Link href="/nuevo" className={styles.enlacePrimario}>Ingresar un ejercicio</Link>
          <Link href="/resolver" className={styles.enlaceSecundario}>Usar el formulario</Link>
        </section>
      </main>
    );
  }

  return (
    <main className={styles.pantalla}>
      <header className={styles.encabezado}>
        <Link href="/nuevo" className={styles.volver} aria-label="Volver a ingresar">←</Link>
        <div className={styles.titulos}>
          <h1 className={styles.titulo}>Esto entendí</h1>
          <p className={styles.subtitulo}>Paso 2 de 3 · Revisa y corrige si hace falta</p>
        </div>
        <span className={`${styles.confianza} ${styles[`confianza_${confianza}`]}`}>Confianza {confianza}</span>
      </header>

      <ListaSupuestos supuestos={supuestos} />
      <FormularioEjercicio datos={datos} onCambiar={setDatos} />

      {errores.length > 0 && (
        <div className={styles.errores} role="alert">
          {errores.map((mensaje) => <p key={mensaje}>{mensaje}</p>)}
        </div>
      )}

      <div className={styles.barraAccion}>
        <button type="button" className={styles.resolver} onClick={resolver} disabled={resolviendo}>
          {resolviendo ? "Resolviendo..." : "Resolver paso a paso →"}
        </button>
      </div>
    </main>
  );
}
