/**
 * Reduce la foto antes de enviarla a la IA. La foto no se guarda:
 * solo se usa para leer el enunciado. Devuelve un data URL JPEG.
 */
export async function comprimirFoto(
  archivo: File,
  ladoMaximo = 1600,
  calidad = 0.8,
): Promise<string> {
  const bitmap = await createImageBitmap(archivo);
  const escala = Math.min(1, ladoMaximo / Math.max(bitmap.width, bitmap.height));
  const ancho = Math.round(bitmap.width * escala);
  const alto = Math.round(bitmap.height * escala);

  const canvas = document.createElement("canvas");
  canvas.width = ancho;
  canvas.height = alto;
  const contexto = canvas.getContext("2d");
  if (!contexto) throw new Error("No se pudo preparar la imagen.");

  contexto.drawImage(bitmap, 0, 0, ancho, alto);
  bitmap.close();
  return canvas.toDataURL("image/jpeg", calidad);
}