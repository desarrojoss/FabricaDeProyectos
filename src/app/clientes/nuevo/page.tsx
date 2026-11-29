import { redirect } from "next/navigation";
import { FormularioBrief } from "@/components/formulario-brief";
import { Menu } from "@/components/menu";
import { TRABAJOS, esTrabajo } from "@/lib/trabajos";

export default async function Nuevo({ searchParams }: { readonly searchParams: Promise<{ tipo?: string | string[] }> }) {
  const { tipo } = await searchParams;
  if (!esTrabajo(tipo)) redirect("/clientes");
  return (
    <main className="angosto">
      <Menu />
      <h1>Cliente nuevo: {TRABAJOS[tipo].nombre}</h1>
      <FormularioBrief tipo={tipo} />
    </main>
  );
}
