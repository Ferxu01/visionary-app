/** Tamaño máximo de la foto de perfil (2 MB). */
export const MAX_PROFILE_PHOTO_BYTES = 2 * 1024 * 1024;

export type ProfilePhotoError = 'not-an-image' | 'too-large';

/** Comprueba que el archivo elegido sea una imagen y no supere el tamaño máximo. */
export function validateProfilePhoto(file: Pick<File, 'type' | 'size'>): ProfilePhotoError | null {
  if (!file.type.startsWith('image/')) return 'not-an-image';
  if (file.size > MAX_PROFILE_PHOTO_BYTES) return 'too-large';
  return null;
}

/** Lee el archivo como `data:` URL para previsualizarlo y guardarlo sin backend. */
export function readFileAsDataUrl(file: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () =>
      typeof reader.result === 'string'
        ? resolve(reader.result)
        : reject(new Error('Unexpected file reader result'));
    reader.onerror = () => reject(reader.error ?? new Error('File could not be read'));
    reader.readAsDataURL(file);
  });
}
