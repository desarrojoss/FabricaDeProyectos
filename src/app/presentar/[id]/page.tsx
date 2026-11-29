import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Vista } from "@/components/vista";
import { leerCatalogo } from "@/lib/catalogo";
import { situacion } from "@/lib/lanzador";
import { presentable, vistaCliente } from "@/lib/presentacion";

export const metadata: Metadata = { title: "DesarroJoss · Soluciones" };

export default async function Solucion({ params }: { readonly params: Promise<{ id: string }> }) {
  await connection();
  const { id } = await params;
  const raiz = process.cwd();
  const proyecto = leerCatalogo(raiz).proyectos.find((p) => p.id === id && presentable(p));
  if (!proyecto) notFound();
  const s = await situacion(raiz, proyecto);
  const demo = vistaCliente(proyecto);
  return (
    <main className="ancho">
      <Link href="/presentar">← Todas las soluciones</Link>
      <h1>{demo.nombre}</h1>
      <div className="relato">
        <section><h2>El problema</h2><p>{demo.problema}</p></section>
        <section><h2>La solución</h2><p>{demo.solucion}</p></section>
        <section><h2>Es para ti si</h2><p>{demo.paraQuien}</p></section>
      </div>
      <Vista nombre={demo.nombre} pantallas={demo.pantallas} publicada={demo.publicada} local={s.estado === "encendida" ? s.url : null} />
    </main>
  );
}
