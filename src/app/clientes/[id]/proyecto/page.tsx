import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { CrearProyecto, SubirAGithub } from "@/components/crear-proyecto";
import { Menu } from "@/components/menu";
import { leerFicha } from "@/lib/clientes";
import { MODULOS, documentos, leerProyectoCliente, modulosSugeridos, nombreSugerido } from "@/lib/generador";

export default async function Proyecto({ params }: { readonly params: Promise<{ id: string }> }) {
  await connection();
  const raiz = process.cwd();
  const ficha = leerFicha(raiz, (await params).id);
  if (!ficha) notFound();
  const registro = leerProyectoCliente(raiz, ficha.id);
  const existe = !!registro && existsSync(/* turbopackIgnore: true */ join(raiz, "..", registro.carpeta));
  const estado = ficha.cotizacion?.estado;
  const aprobada = estado === "aceptada" || estado === "entregada";
  const nombre = nombreSugerido(ficha);
  const sugeridos = modulosSugeridos(ficha);

  return (
    <main className="angosto">
      <Menu />
      <h1>Proyecto de {ficha.brief.negocio || ficha.brief.cliente}</h1>
      <p><Link href={`/clientes/${ficha.id}`}>← Volver a la ficha</Link></p>

      {registro && existe && (
        <section className="tarjeta">
          <h2>Ya está creado: {registro.carpeta}</h2>
          <p>Carpeta: <code>proyectos/{registro.carpeta}</code> · creado el {registro.creado}</p>
          {registro.repo ? (
            <p>Repositorio privado: <a href={registro.repo} target="_blank" rel="noreferrer">{registro.repo}</a></p>
          ) : (
            <>
              <p className="etiqueta">Todavía no está en GitHub: solo existe en este PC.</p>
              {registro.errorGithub && <pre>{registro.errorGithub}</pre>}
              <SubirAGithub id={ficha.id} />
            </>
          )}
          <p className="suave">Para construirlo, abre el chat en esa carpeta o pide «inicia la fase 0 de {registro.carpeta}».</p>
        </section>
      )}

      {!existe && !aprobada && <p>El proyecto se puede crear cuando la cotización esté en «Aceptada».</p>}

      {!existe && aprobada && ficha.cotizacion && (
        <>
          <p className="aviso">
            Al repositorio privado van el nombre del negocio, el problema, el objetivo y el alcance. No van el precio, el contacto,
            el presupuesto ni tus notas. Revisa que el problema y el objetivo no tengan datos personales.
          </p>
          <CrearProyecto id={ficha.id} nombre={nombre} modulos={MODULOS} sugeridos={sugeridos} />
          <details>
            <summary>Ver el plan que llevará (SPEC.md)</summary>
            <pre>{documentos(ficha, nombre || "Proyecto", sugeridos)["SPEC.md"]}</pre>
          </details>
        </>
      )}
    </main>
  );
}
