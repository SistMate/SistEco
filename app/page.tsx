"use client";

import { useEffect } from "react";
import { preloadTesseractWorker } from "@/lib/problem-parser";

export default function Home() {
  useEffect(() => {
    void preloadTesseractWorker().catch((error: unknown) => {
      console.error("No se pudo precargar el motor OCR en español", error);
    });
  }, []);

  return (
    <main className="mx-auto w-full max-w-5xl px-6 py-12">
      <header className="space-y-4">
        <p className="text-sm font-medium text-blue-600 dark:text-blue-400">
          Sistemas Económicos · Grupo 5
        </p>

        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
          Calculadora de gradiente geométrico
        </h1>

        <p className="max-w-2xl text-lg text-zinc-600 dark:text-zinc-400">
          Calcula el valor presente, el valor futuro y el primer pago de
          series geométricas crecientes y decrecientes.
        </p>
      </header>
    </main>
  );
}
