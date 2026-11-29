"use server";

import { v2 as cloudinary } from "cloudinary";
import { requireAdmin } from "@/lib/auth-server";
import { PROYECTO } from "@/lib/proyecto";

/** Firma para subir una imagen directo del navegador a Cloudinary: el secreto nunca sale del servidor. */
export async function firmarSubida() {
  await requireAdmin();
  const secreto = process.env.CLOUDINARY_API_SECRET;
  if (!secreto) throw new Error("Falta configurar Cloudinary");
  const folder = PROYECTO.carpetaImagenes;
  const timestamp = Math.round(Date.now() / 1000);
  const signature = cloudinary.utils.api_sign_request({ folder, timestamp }, secreto);
  return {
    cloudName: process.env.CLOUDINARY_CLOUD_NAME!,
    apiKey: process.env.CLOUDINARY_API_KEY!,
    timestamp,
    folder,
    signature,
  };
}
