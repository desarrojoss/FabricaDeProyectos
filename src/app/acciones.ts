"use server";
// Son direcciones públicas del servidor: proxy.ts limita quién llega, Next comprueba el
// origen y aquí el id solo sirve si existe en el catálogo.
import { refresh } from "next/cache";
import { leerCatalogo } from "@/lib/catalogo";
import { arrancar, detener } from "@/lib/lanzador";

export type Resultado = { error?: string };

async function ejecutar(id: unknown, orden: "encender" | "apagar"): Promise<Resultado> {
  const raiz = process.cwd();
  try {
    const proyecto = leerCatalogo(raiz).proyectos.find((p) => p.id === id);
    if (!proyecto) return { error: "Ese proyecto no existe." };
    if (orden === "encender") await arrancar(raiz, proyecto);
    else await detener(raiz, proyecto);
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Algo falló." };
  }
  refresh();
  return {};
}

export async function encender(_previo: Resultado, datos: FormData) {
  return ejecutar(datos.get("id"), "encender");
}

export async function apagar(_previo: Resultado, datos: FormData) {
  return ejecutar(datos.get("id"), "apagar");
}
