"use server";
import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { DatoInvalido, guardarBrief, guardarCotizacion } from "@/lib/clientes";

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
