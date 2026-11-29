import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { stripVTControlCharacters } from "node:util";
import { Refrescar } from "@/components/refrescar";
import { leerCatalogo } from "@/lib/catalogo";
import { finDelLog } from "@/lib/lanzador";

export default async function Registro({ params }: { readonly params: Promise<{ id: string }> }) {
  await connection();
  const { id } = await params;
  const raiz = process.cwd();
  // el id solo llega al disco si es uno del catálogo
  const proyecto = leerCatalogo(raiz).proyectos.find((p) => p.id === id);
  if (!proyecto) notFound();
  const texto = stripVTControlCharacters(finDelLog(raiz, proyecto.id, 200));
  return (
    <main>
      <Refrescar cada={3000} />
      <Link href="/">← Panel</Link>
      <h1>Registro de {proyecto.nombre}</h1>
      <pre className="registro">{texto || "Todavía no hay registro: enciende la demo."}</pre>
    </main>
  );
}
