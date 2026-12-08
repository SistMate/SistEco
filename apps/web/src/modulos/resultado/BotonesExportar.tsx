"use client";

import Link from "next/link";
import type { FilaAmortizacion } from "@amortizacion/contratos";
import { aNumero } from "../../utilidades/formatoNumeros";
import styles from "./resultado.module.css";

/** Descarga la tabla como .csv (Excel lo abre directo; ";" y coma decimal para Excel en español). */
function descargarTabla(filas: FilaAmortizacion[]) {
  const dinero = (t: string) => aNumero(t).toFixed(2).replace(".", ",");
  const lineas = [
    "Período;Saldo inicial;Interés;Amortización;Cuota;Saldo final",
    ...filas.map((f) =>
      [f.periodo, dinero(f.saldoInicial), dinero(f.interes), dinero(f.amortizacion), dinero(f.cuota), dinero(f.saldoFinal)].join(";"),
    ),
  ];
  const blob = new Blob(["﻿" + lineas.join("\r\n")], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const enlace = document.createElement("a");
  enlace.href = url;
  enlace.download = "tabla-amortizacion.csv";
  enlace.click();
  URL.revokeObjectURL(url);
}

type Props = {
  filas: FilaAmortizacion[];
  rutaEditar: string;
  rutaNuevo: string;
  /** Se ejecuta antes de ir a editar (p. ej. marcar que se conservan los datos). */
  alEditar?: () => void;
  /** Se ejecuta antes de empezar uno nuevo (p. ej. limpiar el ejercicio actual). */
  alNuevo?: () => void;
};

export function BotonesExportar({ filas, rutaEditar, rutaNuevo, alEditar, alNuevo }: Props) {
  return (
    <div className={styles.acciones}>
      <button type="button" className={styles.botonClaro} onClick={() => descargarTabla(filas)}>
        Excel
      </button>
      <button type="button" className={styles.botonClaro} onClick={() => window.print()}>
        Imprimir
      </button>
      <Link href={rutaEditar} className={styles.botonClaro} onClick={alEditar}>
        Editar datos
      </Link>
      <Link href={rutaNuevo} className={styles.botonOscuro} onClick={alNuevo}>
        Nuevo
      </Link>
    </div>
  );
}