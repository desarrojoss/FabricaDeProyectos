import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { leerCatalogo } from "@/lib/catalogo";
import { presentable, vistaCliente } from "@/lib/presentacion";

export const metadata: Metadata = { title: "DesarroJoss · Soluciones" };

export default async function Soluciones() {
  await connection();
  const demos = leerCatalogo(process.cwd()).proyectos.filter(presentable).map(vistaCliente);
  return (
    <main>
      <h1>¿Cuál de estos problemas te suena?</h1>
      <ul className="rejilla">
        {demos.map((d) => (
          <li key={d.id} className="tarjeta">
            <p className="grande">{d.problema}</p>
            <p className="suave">{d.paraQuien}</p>
            <Link className="boton principal" href={`/presentar/${d.id}`}>Ver cómo lo resuelve {d.nombre}</Link>
          </li>
        ))}
      </ul>
    </main>
  );
}
