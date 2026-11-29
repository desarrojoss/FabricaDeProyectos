import Link from "next/link";
import { connection } from "next/server";
import { Menu } from "@/components/menu";
import { Refrescar } from "@/components/refrescar";
import { dinero } from "@/lib/precios";
import { ETAPAS, type Etapa, type Fila, leerTablero } from "@/lib/seguimiento";
import { TRABAJOS } from "@/lib/trabajos";

function Tarjeta({ fila: { ficha, seguimiento, avance, resumen: r } }: { readonly fila: Fila }) {
  const pendientes = seguimiento.pendientes.filter((p) => !p.hecho);
  const delCliente = pendientes.filter((p) => p.de === "cliente").length;
  const nombre = ficha.brief.negocio || ficha.brief.cliente;
  return (
    <li className="tarjeta" data-cliente={ficha.id}>
      <h3><Link href={`/clientes/${ficha.id}/seguimiento`}>{nombre}</Link></h3>
      <p className="suave">{TRABAJOS[ficha.brief.tipo].nombre}{avance ? ` · proyectos/${avance.carpeta}` : ""}</p>

      {r.alertas.length > 0 && (
        <ul className="alertas">
          {r.alertas.map((a) => <li key={a.texto} className={a.grave ? "grave" : ""}>{a.texto}</li>)}
        </ul>
      )}

      <dl>
        {r.fasesTotal > 0 && (
          <>
            <dt>Fase</dt>
            <dd>
              {r.faseActual ?? "Todas cerradas"} ({r.fasesHechas} de {r.fasesTotal})
              <progress max={r.fasesTotal} value={r.fasesHechas} aria-label={`Avance de ${nombre}`} />
            </dd>
          </>
        )}
        {seguimiento.entrega && (<><dt>Próxima entrega</dt><dd>{seguimiento.entrega.fecha}: {seguimiento.entrega.texto}</dd></>)}
        {pendientes.length > 0 && (
          <><dt>Pendientes</dt><dd>{pendientes.length}{delCliente ? ` (${delCliente} esperando al cliente)` : ""}</dd></>
        )}
        {r.precio > 0 && (<><dt>Precio</dt><dd>{dinero(r.precio, r.moneda)}</dd></>)}
        {r.estadoPago && (<><dt>Pago</dt><dd>{r.estadoPago}{r.saldo ? ` · falta ${dinero(r.saldo, r.moneda)}` : ""}</dd></>)}
      </dl>
    </li>
  );
}

export default async function Tablero() {
  await connection();
  const { filas, danadas, porCobrar, porCobrarCOP } = leerTablero(process.cwd());
  const monedas = Object.entries(porCobrar);
  const graves = filas.filter((f) => f.resumen.alertas.some((a) => a.grave)).length;
  const enDesarrollo = filas.filter((f) => f.resumen.etapa === "desarrollo").length;

  return (
    <main>
      <Refrescar cada={15000} />
      <Menu />
      <h1>Tablero de clientes</h1>

      <dl className="cifras">
        <div><dt>En desarrollo</dt><dd>{enDesarrollo}</dd></div>
        <div><dt>Necesitan atención</dt><dd>{graves}</dd></div>
        <div>
          <dt>Por cobrar</dt>
          <dd>{monedas.length ? monedas.map(([m, v]) => dinero(v, m)).join(" + ") : dinero(0)}</dd>
          {monedas.some(([m]) => m !== "COP") && <dd className="suave">≈ {dinero(porCobrarCOP)} al cambio de cada cotización</dd>}
        </div>
      </dl>

      {danadas.length > 0 && (
        <p role="alert" className="error">No pude leer (revisa sus archivos, no se han modificado): {danadas.map((d) => `clientes/${d}`).join(", ")}</p>
      )}
      {filas.length === 0 && <p>Todavía no hay clientes. <Link href="/clientes">Crea el primero</Link>.</p>}

      {(Object.keys(ETAPAS) as Etapa[]).map((etapa) => {
        const grupo = filas.filter((f) => f.resumen.etapa === etapa);
        if (!grupo.length) return null;
        return (
          <section key={etapa} aria-label={ETAPAS[etapa]}>
            <h2 className="grupo">{ETAPAS[etapa]} ({grupo.length})</h2>
            <ul className="rejilla">{grupo.map((f) => <Tarjeta key={f.ficha.id} fila={f} />)}</ul>
          </section>
        );
      })}
    </main>
  );
}
