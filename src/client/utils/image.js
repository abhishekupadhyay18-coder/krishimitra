const fail = (code, message) => Object.assign(new Error(message), { code });

/**
 * Shrinks a phone photo (often 5-12 MB) to a JPEG of at most `maxSide` pixels before upload.
 * Errors carry a `code` (IMAGE_INVALID, IMAGE_UNSUPPORTED, IMAGE_PROCESS) so the UI can translate them.
 * @param {File} file
 * @returns {Promise<Blob>}
 */
export async function prepareImage(file, maxSide = 1280) {
  if (!file || !file.type.startsWith('image/')) throw fail('IMAGE_INVALID', 'Please choose an image file.');
  let bitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw fail('IMAGE_UNSUPPORTED', 'This image format is not supported. Please use a JPG or PNG photo.');
  }
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  if (typeof bitmap.close === 'function') bitmap.close();
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.85));
  if (!blob) throw fail('IMAGE_PROCESS', 'Could not process this image.');
  return blob;
}
