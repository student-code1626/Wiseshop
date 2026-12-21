export const profilePhotoLimit = 750_000;
export const profilePhotoMaxPixels = 16_000_000;
export const profilePhotoSize = 320;
export const profilePhotoRoute = "/akun/foto/";
const pattern = /^[a-f0-9-]{36}\.webp$/;

export function profilePhotoFilename(path: string | null | undefined) {
  if (!path?.startsWith(profilePhotoRoute)) return null;
  const filename = path.slice(profilePhotoRoute.length);
  return pattern.test(filename) ? filename : null;
}
