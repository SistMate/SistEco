"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import styles from "./BarraEscritorio.module.css";

const ENLACES = [
  { href: "/", texto: "Inicio", rutas: ["/"] },
  { href: "/resolver", texto: "Resolver", rutas: ["/resolver", "/nuevo", "/revisar", "/solucion", "/resultado"] },
  { href: "/ejemplos", texto: "Ejemplos", rutas: ["/ejemplos"] },
  { href: "/teoria", texto: "Teoría", rutas: ["/teoria"] },
];

function esActivo(ruta: string, rutas: string[]) {
  return rutas.some((r) => (r === "/" ? ruta === "/" : ruta === r || ruta.startsWith(`${r}/`)));
}

/**
 * Barra superior solo para laptop y pantallas grandes (≥ 1024 px). En celular y tablet no se muestra:
 * allí se usa la navegación inferior de la portada y los botones de volver de cada pantalla.
 * En "/" la dibuja la propia portada (`forzar`) para no verse encima de la pantalla de bienvenida.
 */
export default function BarraEscritorio({ forzar = false }: { forzar?: boolean }) {
  const ruta = usePathname() ?? "/";
  if (ruta === "/" && !forzar) return null;

  return (
    <header className={styles.barra}>
      <div className={styles.interior}>
        <Link href="/" className={styles.marca} aria-label="AmortiCalc, ir al inicio">
          <span className={styles.logo} aria-hidden="true">♧</span>
          <span>
            <strong>AmortiCalc</strong>
            <small>Sistemas Económicos · UMSS</small>
          </span>
        </Link>
        <nav className={styles.menu} aria-label="Navegación principal">
          {ENLACES.map((e) => (
            <Link
              key={e.href}
              href={e.href}
              className={esActivo(ruta, e.rutas) ? styles.activo : undefined}
              aria-current={esActivo(ruta, e.rutas) ? "page" : undefined}
            >
              {e.texto}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}
