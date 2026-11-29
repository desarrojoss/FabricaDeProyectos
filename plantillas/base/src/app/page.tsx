import { PROYECTO } from "@/lib/proyecto";

export default function Inicio() {
  return (
    <main className="mx-auto grid min-h-dvh max-w-2xl content-center gap-3 px-4 py-12">
      <h1 className="text-3xl font-bold">{PROYECTO.negocio}</h1>
      <p className="text-neutral-600">Estamos construyendo este sitio.</p>
    </main>
  );
}
