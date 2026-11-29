import Link from "next/link";
import { connection } from "next/server";
import { BotonDemo } from "@/components/boton-demo";
import { Refrescar } from "@/components/refrescar";
import { leerCatalogo } from "@/lib/catalogo";
import { situacion } from "@/lib/lanzador";

export default async function Panel() {
  await connection();
  const raiz = process.cwd();
  // ponytail: relee git y archivos en cada refresco; con 4 proyectos va sobrado, con decenas habría que cachear
  const { proyectos, errores, avisos } = leerCatalogo(raiz);
  const tarjetas = await Promise.all(proyectos.map(async (p) => ({ p, s: await situacion(raiz, p) })));

  return (
    <main>
      <Refrescar />
      <header className="cabecera">
        <div>
          <h1>Fábrica de Proyectos</h1>
          <p className="suave">Panel privado. No lo muestres a clientes: para eso está el modo presentación.</p>
        </div>
        <Link className="boton principal" href="/presentar">Modo presentación</Link>
      </header>

      {errores.length > 0 && (
        <section className="aviso grave" role="alert">
          <h2>Errores en demos.json</h2>
          <ul>{errores.map((e) => <li key={e}>{e}</li>)}</ul>
        </section>
      )}

      <ul className="rejilla">
        {tarjetas.map(({ p, s }) => (
          <li key={p.id} className="tarjeta" data-proyecto={p.id}>
            <div className="titulo">
              <h2>{p.nombre}</h2>
              <output className={`estado ${s.estado}`}>{s.estado}</output>
            </div>
            {!p.listaParaCliente && <p className="etiqueta">No lista para clientes</p>}
            <p>{p.problema}</p>
            {p.nota && <p className="suave">{p.nota}</p>}

            <div className="acciones">
              <BotonDemo key={s.estado === "apagada" ? "off" : "on"} id={p.id} encendida={s.estado !== "apagada"} />
              {s.estado === "encendida" && <a className="boton" href={s.url} target="_blank" rel="noreferrer">Abrir local</a>}
              <a className="boton" href={p.urlProduccion} target="_blank" rel="noreferrer">Abrir publicada</a>
            </div>

            <details>
              <summary>Detalles</summary>
              <dl>
                <dt>Puerto</dt><dd>{s.estado === "apagada" ? p.puerto : s.puerto}</dd>
                <dt>Tecnologías</dt><dd>{p.stack.join(", ")}</dd>
                {p.ultimoCommit && (<><dt>Último cambio</dt><dd>{p.ultimoCommit.fecha}: {p.ultimoCommit.mensaje}</dd></>)}
                <dt>Repositorio</dt><dd><a href={p.repo} target="_blank" rel="noreferrer">{p.repoPublico ? "público" : "privado"}</a></dd>
                {p.cuentas.map((c) => (<div key={c.usuario} className="contenido"><dt>{c.rol}</dt><dd>{c.usuario}. {c.como}</dd></div>))}
              </dl>
              {p.estado && (<><h3>Estado según su CLAUDE.md</h3><pre>{p.estado}</pre></>)}
            </details>
            <Link href={`/registro/${p.id}`}>Ver registro del servidor</Link>
          </li>
        ))}
      </ul>

      {avisos.length > 0 && (
        <section className="aviso">
          <h2>Avisos</h2>
          <ul>{avisos.map((a) => <li key={a}>{a}</li>)}</ul>
        </section>
      )}
    </main>
  );
}
