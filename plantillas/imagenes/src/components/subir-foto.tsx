"use client";

import { useState } from "react";
import { firmarSubida } from "@/app/admin/imagenes-actions";

const MAX_MB = 8;

/** Sube una foto y entrega su URL. Al guardarla, el servidor debe revisarla con imagenValida(). */
export function SubirFoto({ alSubir }: Readonly<{ alSubir: (url: string) => void }>) {
  const [estado, setEstado] = useState<"lista" | "subiendo">("lista");
  const [error, setError] = useState("");

  async function subir(archivo: File) {
    setError("");
    if (!archivo.type.startsWith("image/") || archivo.size > MAX_MB * 1024 * 1024) {
      setError(`Elige una imagen de máximo ${MAX_MB} MB.`);
      return;
    }
    setEstado("subiendo");
    try {
      const firma = await firmarSubida();
      const datos = new FormData();
      datos.set("file", archivo);
      datos.set("api_key", firma.apiKey);
      datos.set("timestamp", String(firma.timestamp));
      datos.set("folder", firma.folder);
      datos.set("signature", firma.signature);
      const r = await fetch(`https://api.cloudinary.com/v1_1/${firma.cloudName}/image/upload`, { method: "POST", body: datos });
      if (!r.ok) throw new Error(String(r.status));
      alSubir((await r.json()).secure_url);
    } catch {
      setError("No pudimos subir la foto. Intenta de nuevo.");
    } finally {
      setEstado("lista");
    }
  }

  return (
    <div className="space-y-2">
      <label className="block font-medium">
        {estado === "subiendo" ? "Subiendo…" : "Foto"}
        <input
          type="file"
          accept="image/*"
          disabled={estado === "subiendo"}
          onChange={(e) => e.target.files?.[0] && subir(e.target.files[0])}
          className="mt-1 block w-full"
        />
      </label>
      {error && <p role="alert" className="text-sm font-medium text-red-800">{error}</p>}
    </div>
  );
}
