import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { FormularioSimple } from "@/components/formulario-simple";
import { Menu } from "@/components/menu";
import { leerFicha } from "@/lib/clientes";
import { leerProyectoCliente } from "@/lib/generador";
import { dinero, hoyBogota } from "@/lib/precios";
import { type Casilla, CONCEPTOS, historia, leerAvance, leerSeguimiento, resumir } from "@/lib/seguimiento";

const Casillas = ({ lista }: { readonly lista: Casilla[] }) => (
  <ul className="casillas">
    {lista.map((c, i) => (
      <li key={`${i}-${c.texto}`} className={c.hecha ? "hecha" : ""}>
        <span aria-hidden="true">{c.hecha ? "✓" : "○"}</span> {c.texto}<span className="oculto">{c.hecha ? " (hecha)" : " (pendiente)"}</span>
      </li>
    ))}
  </ul>
);

export default async function SeguimientoCliente({ params }: { readonly params: Promise<{ id: string }> }) {
  await connection();
  const raiz = process.cwd();
  const ficha = leerFicha(raiz, (await params).id);
  if (!ficha) notFound();
  const { id } = ficha;
  const s = leerSeguimiento(raiz, id);
  const avance = leerAvance(raiz, leerProyectoCliente(raiz, id));
  const r = resumir(ficha, s, avance);
  const hoy = hoyBogota();
  const abiertos = s.pendientes.filter((p) => !p.hecho);
  const resueltos = s.pendientes.filter((p) => p.hecho);
  const deQuien = { yo: "Me toca a mí", cliente: "Espero al cliente" };

  return (
    <main className="angosto">
      <Menu />
      <h1>Seguimiento: {ficha.brief.negocio || ficha.brief.cliente}</h1>
      <div className="acciones">
        <Link className="boton" href={`/clientes/${id}`}>Ficha y cotización</Link>
        {r.estadoPago && <Link className="boton" href={`/clientes/${id}/proyecto`}>Proyecto</Link>}
      </div>
      {r.alertas.length > 0 && (
        <ul className="alertas">{r.alertas.map((a) => <li key={a.texto} className={a.grave ? "grave" : ""}>{a.texto}</li>)}</ul>
      )}

      <h2>Avance</h2>
      {!avance && <p className="suave">Todavía no tiene proyecto. El avance aparecerá aquí cuando se cree.</p>}
      {avance && (
        <div className="tarjeta">
          <p><code>proyectos/{avance.carpeta}</code>{avance.repo ? <> · <a href={avance.repo} target="_blank" rel="noreferrer">repositorio privado</a></> : " · sin GitHub"}</p>
          <h3>Fases ({r.fasesHechas} de {r.fasesTotal})</h3>
          <Casillas lista={avance.fases} />
          {avance.vendido.length > 0 && (
            <>
              <h3>Lo que se vendió ({avance.vendido.filter((v) => v.hecha).length} de {avance.vendido.length})</h3>
              <Casillas lista={avance.vendido} />
            </>
          )}
          {avance.estado && (<details><summary>Estado según su CLAUDE.md</summary><pre>{avance.estado}</pre></details>)}
          <p className="suave">Se lee del SPEC.md del proyecto: las casillas se marcan allí al cerrar cada fase.</p>
        </div>
      )}

      <h2>Próxima entrega</h2>
      {s.entrega && (
        <div className="tarjeta">
          <p><strong>{s.entrega.fecha}</strong>: {s.entrega.texto}</p>
          <FormularioSimple id={id} op="entrega-cumplida" boton="Marcar como cumplida" principal />
        </div>
      )}
      <details open={!s.entrega}>
        <summary>{s.entrega ? "Cambiar la fecha o lo que se entrega" : "Definir la próxima entrega"}</summary>
        <FormularioSimple key={s.entrega ? `${s.entrega.fecha}-${s.entrega.texto}` : "nueva"} id={id} op="entrega" boton="Guardar entrega">
          <div className="dos">
            <label className="campo"><span>Fecha</span><input type="date" name="fecha" required defaultValue={s.entrega?.fecha} /></label>
            <label className="campo"><span>Qué se entrega</span><input name="texto" required maxLength={200} defaultValue={s.entrega?.texto} /></label>
          </div>
        </FormularioSimple>
      </details>

      <h2>Pendientes</h2>
      {abiertos.length === 0 && <p className="suave">No hay pendientes abiertos.</p>}
      <ul className="lista">
        {abiertos.map((p) => (
          <li key={p.id}>
            <span><strong>{deQuien[p.de]}:</strong> {p.texto} <span className="suave">(desde {p.creado})</span></span>
            <FormularioSimple id={id} op="pendiente-listo" elemento={p.id} boton="Listo" />
          </li>
        ))}
      </ul>
      <FormularioSimple id={id} op="pendiente" boton="Añadir pendiente">
        <div className="dos">
          <label className="campo"><span>Pendiente nuevo</span><input name="texto" required maxLength={300} /></label>
          <label className="campo">
            <span>De quién depende</span>
            <select name="de"><option value="yo">{deQuien.yo}</option><option value="cliente">{deQuien.cliente}</option></select>
          </label>
        </div>
      </FormularioSimple>
      {resueltos.length > 0 && (
        <details>
          <summary>Resueltos ({resueltos.length})</summary>
          <ul className="lista">
            {resueltos.map((p) => (
              <li key={p.id}>
                <span className="suave">{p.hecho}: {p.texto}</span>
                <FormularioSimple id={id} op="pendiente-listo" elemento={p.id} boton="Reabrir" />
              </li>
            ))}
          </ul>
        </details>
      )}

      <h2>Pagos</h2>
      {r.estadoPago ? (
        <>
          <dl className="cifras">
            <div><dt>Precio</dt><dd>{dinero(r.precio, r.moneda)}</dd></div>
            <div><dt>Pagado</dt><dd>{dinero(r.pagado, r.moneda)}</dd></div>
            <div><dt>Falta</dt><dd>{dinero(r.saldo, r.moneda)}</dd><dd className="suave">{r.estadoPago}</dd></div>
          </dl>
          <FormularioSimple id={id} op="pago" boton="Registrar pago recibido" principal>
            <div className="dos">
              <label className="campo"><span>Valor ({r.moneda})</span><input type="number" name="valor" required min="0.01" step="any" /></label>
              <label className="campo"><span>Fecha en que lo recibiste</span><input type="date" name="fecha" required max={hoy} defaultValue={hoy} /></label>
              <label className="campo">
                <span>Concepto</span>
                <select name="concepto">{Object.entries(CONCEPTOS).map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select>
              </label>
              <label className="campo"><span>Nota (opcional)</span><input name="texto" maxLength={200} placeholder="Medio de pago, referencia…" /></label>
            </div>
          </FormularioSimple>
        </>
      ) : (
        <p className="suave">Los pagos se registran cuando la cotización está «Aceptada».</p>
      )}
      {s.pagos.length > 0 && (
        <ul className="lista">
          {s.pagos.map((p) => (
            <li key={p.id} className={p.anulado ? "anulado" : ""}>
              <span>
                {p.fecha}: <strong>{dinero(p.valor, p.moneda)}</strong> · {CONCEPTOS[p.concepto]}{p.nota ? ` · ${p.nota}` : ""}
                {p.anulado ? ` · anulado el ${p.anulado}` : ""}
              </span>
              {!p.anulado && (
                <details>
                  <summary>Anular</summary>
                  <FormularioSimple id={id} op="pago-anular" elemento={p.id} boton="Sí, anular este pago" />
                </details>
              )}
            </li>
          ))}
        </ul>
      )}

      <h2>Historial</h2>
      <FormularioSimple id={id} op="nota" boton="Añadir nota">
        <label className="campo"><span>Nota de lo que pasó (llamada, acuerdo, cambio…)</span><textarea name="texto" rows={2} required maxLength={1000} /></label>
      </FormularioSimple>
      <ol className="historia">
        {historia(ficha, s, avance).map((m, i) => (
          <li key={`${i}-${m.fecha}`}><time dateTime={m.fecha}>{m.fecha}</time> <span>{m.texto}</span></li>
        ))}
      </ol>
    </main>
  );
}
