"use client";

// Loader de next/image: Cloudinary entrega la imagen ya optimizada (formato y calidad automáticos, ancho pedido).
export default function cloudinaryLoader({ src, width, quality }: { src: string; width: number; quality?: number }) {
  if (!src.includes("/upload/")) return src;
  return src.replace("/upload/", `/upload/f_auto,q_${quality ?? "auto"},w_${width}/`);
}
