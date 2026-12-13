import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";
import BarraEscritorio from "../componentes/comunes/BarraEscritorio";

/** Plus Jakarta Sans alojada en el proyecto: no depende de internet ni de Google Fonts (licencia OFL en ./fonts). */
const fuente = localFont({
  src: "./fonts/PlusJakartaSans-latin-wght-normal.woff2",
  weight: "200 800",
  style: "normal",
  display: "swap",
  variable: "--fuente-app",
});

export const metadata: Metadata = {
  title: "AmortiCalc",
  description: "Calculadora de amortización de deudas",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#F6F0EA",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="es" className={fuente.variable}>
      <body>
        <BarraEscritorio />
        {children}
      </body>
    </html>
  );
}
