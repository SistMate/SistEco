// Muestra u oculta los campos de capitalización y frecuencia según el tipo de tasa.
const tipo = document.getElementById("tipo_tasa");
function ajustar() {
  document.getElementById("campo-cap").hidden = tipo.value !== "nominal";
  document.getElementById("campo-pagos").hidden = tipo.value === "periodica";
}
tipo.addEventListener("change", ajustar);
ajustar();
