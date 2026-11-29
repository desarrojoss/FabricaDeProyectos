"use server";
import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { DatoInvalido, guardarBrief, guardarCotizacion } from "@/lib/clientes";
import { generar, publicar } from "@/lib/generador";
import { cambiar } from "@/lib/seguimiento";

export type Resultado = { error?: string; guardado?: number };

const mensaje = (error: unknown) => {
  if (error instanceof DatoInvalido) return error.message;
  console.error(error);
  return "No se pudo guardar. Revisa el registro del panel.";
};

export async function enviarBrief(_previo: Resultado, datos: FormData): Promise<Resultado> {
  const actual = datos.get("id");
  let id: string;
  try {
    id = guardarBrief(process.cwd(), datos, typeof actual === "string" ? actual : undefined);
  } catch (error) {
    return { error: mensaje(error) };
  }
  redirect(`/clientes/${id}`);
}

export async function enviarCotizacion(_previo: Resultado, datos: FormData): Promise<Resultado> {
  try {
    guardarCotizacion(process.cwd(), String(datos.get("id")), datos);
  } catch (error) {
    return { error: mensaje(error) };
  }
  refresh();
  return { guardado: Date.now() };
}

export async function crearProyecto(_previo: Resultado, datos: FormData): Promise<Resultado> {
  const id = String(datos.get("id"));
  try {
    await generar(
      process.cwd(),
      id,
      { nombre: String(datos.get("nombre") ?? "").trim(), modulos: datos.getAll("modulos").map(String), github: datos.get("github") === "si" },
      undefined,
      (paso) => console.log(`[generador ${id}] ${paso}`),
    );
  } catch (error) {
    console.error(error);
    // aquí el detalle sí sirve: dice qué paso falló
    return { error: error instanceof Error ? error.message.slice(0, 1500) : "No se pudo crear." };
  }
  refresh();
  return { guardado: Date.now() };
}

export async function subirAGithub(_previo: Resultado, datos: FormData): Promise<Resultado> {
  try {
    await publicar(process.cwd(), String(datos.get("id")));
  } catch (error) {
    console.error(error);
    return { error: error instanceof Error ? error.message.slice(0, 1500) : "No se pudo subir." };
  }
  refresh();
  return { guardado: Date.now() };
}

export async function enviarSeguimiento(_previo: Resultado, datos: FormData): Promise<Resultado> {
  try {
    cambiar(process.cwd(), String(datos.get("id")), datos);
  } catch (error) {
    return { error: mensaje(error) };
  }
  refresh();
  return { guardado: Date.now() };
}
