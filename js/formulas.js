/* ==========================================================================
   formulas.js  |  Grupo 8  |  Factores financieros base (Persona 1)
   --------------------------------------------------------------------------
   Todo vive dentro del objeto global G8. No usa import/export.
   La tasa i entra SIEMPRE como decimal (10 % = 0.10) y n como entero >= 1.
   Estas funciones no tocan la página: solo calculan.
   ========================================================================== */
(function (global) {
  const G8 = global.G8 || {};

  // Valida tasa y periodos. Lanza un Error con mensaje claro si algo está mal.
  function validarTasaYPeriodos(i, n) {
    if (typeof i !== 'number' || !Number.isFinite(i) || i <= 0) {
      throw new Error('La tasa i debe ser un número decimal mayor que 0 (ej. 0.08 para 8 %).');
    }
    if (typeof n !== 'number' || !Number.isInteger(n) || n < 1) {
      throw new Error('El número de periodos n debe ser un entero mayor o igual a 1.');
    }
  }

  // A/P: factor de recuperación de capital.  A = P * [ i / (1 - (1+i)^-n) ]
  function factorAP(i, n) {
    validarTasaYPeriodos(i, n);
    return i / (1 - Math.pow(1 + i, -n));
  }

  // A/F: factor de fondo de amortización.  A = F * [ i / ((1+i)^n - 1) ]
  function factorAF(i, n) {
    validarTasaYPeriodos(i, n);
    return i / (Math.pow(1 + i, n) - 1);
  }

  // P/F: valor presente de un pago futuro.  P = F * (1+i)^-n
  function factorPF(i, n) {
    validarTasaYPeriodos(i, n);
    return Math.pow(1 + i, -n);
  }

  G8.validarTasaYPeriodos = validarTasaYPeriodos; // extra: la pueden reusar caue.js y vaue.js
  G8.factorAP = factorAP;
  G8.factorAF = factorAF;
  G8.factorPF = factorPF;

  global.G8 = G8;
})(globalThis);
