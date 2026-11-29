import { cerrarSesion } from "@/app/admin/actions";
import { requireAdmin } from "@/lib/auth-server";
import { PROYECTO } from "@/lib/proyecto";

export default async function PanelLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  await requireAdmin();
  return (
    <>
      <header className="flex items-center justify-between gap-3 border-b border-neutral-300 px-4 py-2">
        <p className="font-bold">{PROYECTO.negocio}</p>
        <form action={cerrarSesion}>
          <button type="submit" className="min-h-11 px-3 underline">Salir</button>
        </form>
      </header>
      <main className="mx-auto max-w-4xl px-4 py-6">{children}</main>
    </>
  );
}
