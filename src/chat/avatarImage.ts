const MAX_AVATAR_SIZE = 128;
const JPEG_QUALITY = 0.85;

export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;

const readFileAsDataUrl = (file: File): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error ?? new Error('Datei konnte nicht gelesen werden.'));
    reader.readAsDataURL(file);
  });

const loadImage = (src: string): Promise<HTMLImageElement> =>
  new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Bild konnte nicht geladen werden.'));
    img.src = src;
  });

/**
 * Reads an image file, center-crops it to a square, scales it down to
 * MAX_AVATAR_SIZE and returns a JPEG data URL small enough for localStorage.
 */
export const fileToAvatarDataUrl = async (file: File): Promise<string> => {
  if (!file.type.startsWith('image/')) {
    throw new Error('Bitte wähle eine Bilddatei aus.');
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    throw new Error('Das Bild ist zu groß (max. 5 MB).');
  }

  const dataUrl = await readFileAsDataUrl(file);
  const img = await loadImage(dataUrl);

  const side = Math.min(img.width, img.height);
  const sx = (img.width - side) / 2;
  const sy = (img.height - side) / 2;

  const canvas = document.createElement('canvas');
  canvas.width = MAX_AVATAR_SIZE;
  canvas.height = MAX_AVATAR_SIZE;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas wird nicht unterstützt.');
  ctx.drawImage(img, sx, sy, side, side, 0, 0, MAX_AVATAR_SIZE, MAX_AVATAR_SIZE);

  return canvas.toDataURL('image/jpeg', JPEG_QUALITY);
};
