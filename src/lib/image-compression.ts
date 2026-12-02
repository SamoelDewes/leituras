/**
 * Comprime e redimensiona imagens no navegador antes de enviar ao Supabase Storage.
 * Mantém o app leve no celular e economiza espaço no bucket.
 */
export async function compressImageFile(
  file: File,
  options: { maxWidth?: number; maxHeight?: number; quality?: number } = {}
): Promise<Blob> {
  const { maxWidth = 800, maxHeight = 1200, quality = 0.84 } = options;

  const imageBitmap = await createImageBitmap(file);
  let { width, height } = imageBitmap;

  const ratio = Math.min(maxWidth / width, maxHeight / height, 1);
  width = Math.round(width * ratio);
  height = Math.round(height * ratio);

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext("2d");
  if (!ctx) {
    imageBitmap.close();
    return file;
  }

  ctx.drawImage(imageBitmap, 0, 0, width, height);
  imageBitmap.close();

  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, "image/webp", quality)
  );

  if (!blob) {
    const fallback = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/jpeg", quality)
    );
    return fallback ?? file;
  }

  return blob;
}
