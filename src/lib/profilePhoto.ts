/** Reads an uploaded photo, checks it, and returns a square 256px WebP data URL. */
export async function profilePhoto(file: File, minSide = 0) {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) throw new Error('Choose a JPG, PNG, or WebP image.');
  if (file.size > 10 * 1024 * 1024) throw new Error('Choose an image under 10 MB.');
  const bitmap = await createImageBitmap(file);
  if (Math.min(bitmap.width, bitmap.height) < minSide) {
    bitmap.close();
    throw new Error(`Choose an image at least ${minSide}×${minSide} pixels.`);
  }
  try {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 256;
    const side = Math.min(bitmap.width, bitmap.height);
    canvas.getContext('2d')?.drawImage(bitmap, (bitmap.width - side) / 2, (bitmap.height - side) / 2, side, side, 0, 0, 256, 256);
    return canvas.toDataURL('image/webp', 0.85);
  } finally {
    bitmap.close();
  }
}
