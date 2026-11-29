/** Solo se aceptan URLs de imágenes subidas a la carpeta de este proyecto en NUESTRA cuenta de Cloudinary. */
export function imagenValida(url: string, cloudName: string, carpeta: string): boolean {
  if (!cloudName || !carpeta) return false;
  try {
    const u = new URL(url);
    return (
      u.protocol === "https:" &&
      u.hostname === "res.cloudinary.com" &&
      u.pathname.startsWith(`/${cloudName}/image/upload/`) &&
      u.pathname.includes(`/${carpeta}/`)
    );
  } catch {
    return false;
  }
}
