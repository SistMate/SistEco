import type { PuntoGrafico } from "@amortizacion/contratos";
import { aNumero, formatoNumero } from "../../utilidades/formatoNumeros";
import styles from "./resultado.module.css";

type Props = {
  puntos: PuntoGrafico[];
  sistema: "PRICE" | "SAC";
  /** Monto financiado tal como lo entrega el motor (p. ej. "$ 19700.00"). */
  monto: string;
  gracia: number;
};

const SUB = "₀₁₂₃₄₅₆₇₈₉";
const subindice = (n: number) => String(n).replace(/\d/g, (d) => SUB[Number(d)]);

/**
 * Diagrama de flujo como en el documento de ejercicios: línea de tiempo 0, 1, 2 … n con
 * una flecha por pago. Solo dibuja los datos del motor; no calcula nada.
 */
function DiagramaFlujo({ n, sistema, monto, gracia }: { n: number; sistema: "PRICE" | "SAC"; monto: string; gracia: number }) {
  // Si son pocos períodos se dibujan todos; si no, 0, 1, 2, …, n-1, n.
  const marcas: Array<number | "…"> = n <= 6 ? Array.from({ length: n + 1 }, (_, i) => i) : [0, 1, 2, "…", n - 1, n];

  const etiqueta = (k: number): string => {
    if (k <= gracia) return `I${subindice(k)}`;
    return sistema === "PRICE" ? "A" : `C${subindice(k)}`;
  };

  const x0 = 100;
  const x1 = 900;
  const paso = (x1 - x0) / (marcas.length - 1);
  const id = `flecha-${sistema}`;

  return (
    <figure className={styles.figura}>
      <svg viewBox="0 -26 1000 246" role="img" aria-label="Diagrama de flujo de la deuda" className={styles.diagrama}>
        <defs>
          <marker id={id} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" orient="auto">
            <path d="M0 0 L10 5 L0 10 Z" fill="currentColor" />
          </marker>
        </defs>
        <line x1={x0 - 50} y1="48" x2={x1 + 50} y2="48" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
        {marcas.map((k, i) => {
          const x = x0 + i * paso;
          if (k === "…") {
            return <text key="puntos" x={x} y="60" textAnchor="middle" className={styles.svgTexto}>…</text>;
          }
          return (
            <g key={k}>
              <text x={x} y="28" textAnchor="middle" className={styles.svgTexto}>{k}</text>
              <line x1={x} y1="48" x2={x} y2="104" stroke="currentColor" strokeWidth="3" markerEnd={`url(#${id})`} />
              {k === 0 ? (
                <text x={x} y="152" textAnchor="middle" className={`${styles.svgTexto} ${styles.svgPrestamo}`}>
                  <tspan x={x}>P =</tspan>
                  <tspan x={x} dy="54">{formatoNumero(aNumero(monto), 0)}</tspan>
                </text>
              ) : (
                <text x={x} y="152" textAnchor="middle" className={styles.svgTexto}>{etiqueta(k)}</text>
              )}
            </g>
          );
        })}
      </svg>
      <figcaption>El préstamo entra en 0 y se paga en cada período.</figcaption>
    </figure>
  );
}

/** Máximo "redondo" del eje vertical y paso entre marcas (4 intervalos). */
function escalaEje(maximo: number) {
  const bruto = maximo / 4;
  const potencia = 10 ** Math.floor(Math.log10(bruto));
  const f = bruto / potencia;
  const paso = (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * potencia;
  return { paso, tope: paso * 4 };
}

/**
 * Diagrama de flujo + composición de cada cuota: barra apilada por período (interés + capital)
 * con eje vertical de valores y líneas guía horizontales.
 */
export function GraficoSaldo({ puntos, sistema, monto, gracia }: Props) {
  const maximo = Math.max(...puntos.map((p) => p.interes + p.capital), 1);
  const { paso, tope } = escalaEje(maximo);
  const marcas = [0, 1, 2, 3, 4].map((k) => k * paso);
  // Con muchos períodos solo se rotulan algunos para que quepan en pantalla.
  const salto = puntos.length <= 16 ? 1 : Math.ceil(puntos.length / 12);

  return (
    <section className={styles.grafico} aria-label="Diagrama de flujo y composición de las cuotas">
      <h3 className={styles.graficoTitulo}>Diagrama de flujo</h3>
      <DiagramaFlujo n={puntos.length} sistema={sistema} monto={monto} gracia={gracia} />

      <h3 className={styles.graficoTitulo}>Composición de cada cuota</h3>
      <div className={styles.leyenda}>
        <span><i className={styles.puntoCapital} /> Capital</span>
        <span><i className={styles.puntoInteres} /> Interés</span>
      </div>

      <div className={styles.ejeGrafico}>
        <div className={styles.ejeY} aria-hidden="true">
          {marcas.map((m) => (
            <span key={m} style={{ bottom: `${(m / tope) * 100}%` }}>{formatoNumero(m, 0)}</span>
          ))}
        </div>
        <div className={styles.plano}>
          {marcas.map((m) => (
            <div key={m} className={styles.guia} style={{ bottom: `${(m / tope) * 100}%` }} />
          ))}
          <div className={styles.barras} style={{ gap: puntos.length > 24 ? 1 : undefined }} role="img" aria-label="Interés y capital por período">
            {puntos.map((p) => (
              <div key={p.periodo} className={styles.columna}>
                <div
                  className={styles.barra}
                  style={{ height: `${((p.interes + p.capital) / tope) * 100}%` }}
                  title={`Período ${p.periodo}: interés ${formatoNumero(p.interes)} · capital ${formatoNumero(p.capital)}`}
                >
                  <div className={styles.segmentoInteres} style={{ flexGrow: p.interes }} />
                  <div className={styles.segmentoCapital} style={{ flexGrow: p.capital }} />
                </div>
                <span className={styles.periodo}>{salto === 1 || p.periodo === 1 || p.periodo % salto === 0 ? p.periodo : ""}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
