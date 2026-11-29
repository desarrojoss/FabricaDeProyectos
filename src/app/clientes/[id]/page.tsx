import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { FormularioCotizacion } from "@/components/formulario-cotizacion";
import { Menu } from "@/components/menu";
import { ESTADOS, briefEnTexto, leerFicha, leerReferencia, sugerir } from "@/lib/clientes";
import { diasDesde, dinero, hoyBogota } from "@/lib/precios";
import { TIPOS_CLIENTE, TRABAJOS } from "@/lib/trabajos";

export default async function Cliente({ params }: { readonly params: Promise<{ id: string }> }) {
  await connection();
  const raiz = process.cwd();
  const ficha = leerFicha(raiz, (await params).id);
  if (!ficha) notFound();
  const { brief, cotizacion } = ficha;
  const ref = leerReferencia(raiz);
  const s = sugerir(raiz, ficha);
  const colombia = /^colombia$/i.test(brief.pais);
  const filas: [string, string][] = [
    ["Mercado para este tamaño", `${dinero(s.mercadoCOP)} (alcance ${Math.round(s.alcance * 100)} %)`],
    ["Tipo de cliente", `${TIPOS_CLIENTE[brief.tipoCliente]}: × ${s.factorCliente}`],
    ...(s.urgente ? ([["Urgente", `× ${ref.recargoUrgente}`]] as [string, string][]) : []),
    ["Descuento de lanzamiento", `− ${s.descuento} %`],
    ["Resultado de la fórmula", dinero(s.sinAprendizajeCOP)],
    ["Aprendizaje", `× ${s.factorAprendido.toFixed(2)}. ${s.notaAprendizaje}`],
    ...(s.aplicoMinimo ? ([["Precio mínimo", `Se aplicó: ${dinero(s.minimoCOP)}`]] as [string, string][]) : []),
  ];

  return (
    <main className="angosto">
      <Menu />
      <h1>{brief.negocio || brief.cliente}</h1>
      <p className="suave">{TRABAJOS[brief.tipo].nombre} · {brief.cliente} · {brief.pais}{brief.contacto ? ` · ${brief.contacto}` : ""}</p>
      <div className="acciones">
        <Link className="boton" href={`/clientes/${ficha.id}/editar`}>Editar brief</Link>
        <Link className="boton" href={`/clientes/${ficha.id}/seguimiento`}>Seguimiento y pagos</Link>
        {cotizacion && <Link className="boton principal" href={`/clientes/${ficha.id}/propuesta`}>Ver propuesta (PDF)</Link>}
        {(cotizacion?.estado === "aceptada" || cotizacion?.estado === "entregada") && (
          <Link className="boton principal" href={`/clientes/${ficha.id}/proyecto`}>Proyecto</Link>
        )}
      </div>
      <details>
        <summary>Ver el brief completo</summary>
        <pre>{briefEnTexto(brief)}</pre>
      </details>

      <section className="tarjeta" aria-label="Precio sugerido">
        <h2>Precio sugerido: {dinero(s.sugeridoCOP)}</h2>
        <dl>{filas.map(([nombre, valor]) => (<div key={nombre} className="contenido"><dt>{nombre}</dt><dd>{valor}</dd></div>))}</dl>
        <p className="suave">
          Referencia del {ref.fecha}: {ref.trabajos[brief.tipo].base} <Link href="/precios">Ver fuentes</Link>
        </p>
        {diasDesde(ref.fecha, hoyBogota()) > 90 && <p className="etiqueta">La referencia tiene más de 90 días: hay que actualizarla.</p>}
        {!colombia && (
          <p className="etiqueta">Cliente de fuera de Colombia: la referencia es del mercado colombiano. Revisa si en su país se cobra más.</p>
        )}
      </section>

      <h2>Cotización</h2>
      <FormularioCotizacion
        id={ficha.id}
        cotizacion={cotizacion}
        sugerencia={s}
        estados={ESTADOS}
        monedaInicial={colombia ? "COP" : "USD"}
        copPorUsd={ref.trm.copPorUsd}
      />
      <p className="suave">Dólar de referencia: {dinero(Math.round(ref.trm.copPorUsd))} (TRM del {ref.trm.vigencia}; se actualiza con npm run trm).</p>

      {cotizacion && cotizacion.historial.length > 0 && (
        <>
          <h2>Historial</h2>
          <ul>
            {cotizacion.historial.map((h, i) => (
              <li key={`${h.fecha}-${i}`}>{h.fecha}: {ESTADOS[h.estado]} · {dinero(h.precio, h.moneda)}</li>
            ))}
          </ul>
        </>
      )}
    </main>
  );
}
