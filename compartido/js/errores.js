// Error de dominio: lleva el campo del formulario al que se refiere,
// para que la interfaz pueda marcarlo en rojo.
export class ErrorEconomico extends Error {
  constructor(mensaje, campo = null) {
    super(mensaje);
    this.name = 'ErrorEconomico';
    this.campo = campo;
  }
}
