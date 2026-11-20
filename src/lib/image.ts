/** Longest edge for completion photos: plenty for evidence, small enough to queue offline and upload on 4G. */
export const PHOTO_MAX_EDGE = 1600;

/**
 * Re-encodes a camera photo as a JPEG no larger than PHOTO_MAX_EDGE on its longest edge. This also turns
 * formats the backend refuses (HEIC) into JPEG where the browser can decode them. Returns the original
 * file if the browser can't decode or encode it.
 */
export async function shrinkPhoto(file: Blob, maxEdge = PHOTO_MAX_EDGE): Promise<Blob> {
  if (typeof createImageBitmap !== 'function' || typeof document === 'undefined') return file;
  try {
    const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
    const scale = Math.min(1, maxEdge / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext('2d')?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    const out = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.82));
    return out ?? file;
  } catch {
    return file;
  }
}

/** File name with an extension the backend's upload check accepts for this blob's type. */
export function photoFileName(base: string, blob: Blob): string {
  const ext = blob.type === 'image/png' ? 'png' : blob.type === 'image/webp' ? 'webp' : 'jpg';
  return `${base}.${ext}`;
}
