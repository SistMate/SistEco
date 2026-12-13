"use client";

import { InputHTMLAttributes, useEffect, useState } from "react";

type Props = Omit<InputHTMLAttributes<HTMLInputElement>, "value" | "onChange" | "type"> & {
  value: number;
  onChange: (valor: number) => void;
};

/**
 * Campo numérico que deja borrar el contenido mientras se escribe:
 * no obliga a mostrar "0" y quita los ceros a la izquierda (0111 → 111).
 */
export function CampoNumero({ value, onChange, onBlur, ...resto }: Props) {
  const [texto, setTexto] = useState(String(value));

  // Si el valor cambia desde afuera (p. ej. al cargar un ejemplo), se refleja aquí.
  useEffect(() => {
    setTexto((actual) => (Number(actual) === value && actual !== "" ? actual : String(value)));
  }, [value]);

  return (
    <input
      {...resto}
      type="number"
      value={texto}
      onChange={(e) => {
        let nuevo = e.target.value;
        if (/^0\d/.test(nuevo)) nuevo = nuevo.replace(/^0+(?=\d)/, "");
        setTexto(nuevo);
        onChange(nuevo === "" ? 0 : Number(nuevo));
      }}
      onBlur={(e) => {
        if (texto === "") setTexto("0");
        onBlur?.(e);
      }}
    />
  );
}
