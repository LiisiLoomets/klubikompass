export async function compressImage(
    blob: Blob,
    maxSide = 1280,
    quality = 0.8,
): Promise<Blob> {
    const bitmap = await createImageBitmap(blob, {
        imageOrientation: 'from-image',
    });

    const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
    const width = Math.round(bitmap.width * scale);
    const height = Math.round(bitmap.height * scale);

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    canvas.getContext('2d')!.drawImage(bitmap, 0, 0, width, height);
    bitmap.close();

    return new Promise((resolve, reject) => {
        canvas.toBlob(
            (out) => (out ? resolve(out) : reject(new Error('Compression failed'))),
            'image/jpeg',
            quality,
        )
    })
}

export async function toSquareAvatar(
  blob: Blob,
  size = 256,
  quality = 0.85,
): Promise<Blob> {
  const bitmap = await createImageBitmap(blob, {
    imageOrientation: 'from-image',
  });

  const side = Math.min(bitmap.width, bitmap.height);
  const sx = (bitmap.width - side) / 2;
  const sy = (bitmap.height - side) / 2;
  const out = Math.min(size, side);

  const canvas = document.createElement('canvas');
  canvas.width = out;
  canvas.height = out;
  canvas.getContext('2d')!.drawImage(bitmap, sx, sy, side, side, 0, 0, out, out);
  bitmap.close();

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (result) =>
        result ? resolve(result) : reject(new Error('Compression failed')),
      'image/jpeg',
      quality,
    );
  });
}