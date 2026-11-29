import { notFound } from "next/navigation";
import { connection } from "next/server";
import { FormularioBrief } from "@/components/formulario-brief";
import { Menu } from "@/components/menu";
import { leerFicha } from "@/lib/clientes";

export default async function Editar({ params }: { readonly params: Promise<{ id: string }> }) {
  await connection();
  const ficha = leerFicha(process.cwd(), (await params).id);
  if (!ficha) notFound();
  return (
    <main className="angosto">
      <Menu />
      <h1>Editar brief de {ficha.brief.negocio || ficha.brief.cliente}</h1>
      <FormularioBrief tipo={ficha.brief.tipo} id={ficha.id} brief={ficha.brief} />
    </main>
  );
}
