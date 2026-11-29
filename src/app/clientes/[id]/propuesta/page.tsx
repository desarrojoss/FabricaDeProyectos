import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { BotonImprimir } from "@/components/boton-imprimir";
import { leerFicha } from "@/lib/clientes";
import { propuestaPara } from "@/lib/propuesta";

type Props = { readonly params: Promise<{ id: string }> };

const cargar = async (params: Props["params"]) => {
  const ficha = leerFicha(process.cwd(), (await params).id);
  return ficha ? propuestaPara(ficha) : null;
};

// el título es el nombre que el navegador le pone al PDF
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  await connection();
  const p = await cargar(params);
  return { title: p ? `Propuesta DesarroJoss - ${p.para}` : "Propuesta" };
}

export default async function Propuesta({ params }: Props) {
  await connection();
  const p = await cargar(params);
  if (!p) notFound();
  const lista = (puntos: string[]) => <ul>{puntos.map((x, i) => <li key={`${i}-${x}`}>{x}</li>)}</ul>;
  const { id } = await params;

  return (
    <div className="hoja-fondo">
      <div className="acciones no-imprimir">
        <Link className="boton" href={`/clientes/${id}`}>← Volver</Link>
        <BotonImprimir />
      </div>
      <article className="hoja">
        <header>
          <p className="firma"><span>&lt;DJ/&gt;</span> DesarroJoss</p>
          <h1>Propuesta: {p.titulo}</h1>
          <p>Para {p.para}{p.para === p.persona ? "" : ` (${p.persona})`} · {p.fecha}</p>
        </header>

        <section><h2>Lo que pasa hoy</h2><p className="parrafo">{p.problema}</p></section>
        <section><h2>Lo que quieres lograr</h2><p className="parrafo">{p.objetivo}</p></section>
        <section><h2>Cómo lo vamos a resolver</h2><p>{p.solucion}</p></section>
        <section><h2>Qué incluye</h2>{lista(p.incluye)}</section>
        <section><h2>Qué no incluye</h2>{lista(p.noIncluye)}</section>
        <section>
          <h2>Cómo trabajamos</h2>
          <ol>{p.fases.map((f) => <li key={f.nombre}><strong>{f.nombre}.</strong> {f.detalle}</li>)}</ol>
          <p>Tiempo estimado: {p.semanas}, desde que recibo el pago inicial y la información necesaria.</p>
        </section>

        <section className="precio">
          <h2>Inversión</h2>
          <p className="total">{p.total}</p>
          <ul>
            <li>{p.anticipo} para empezar (50 %).</li>
            <li>{p.saldo} al entregar.</li>
          </ul>
          {p.mantenimiento && (
            <p>Opcional: mantenimiento por {p.mantenimiento} al mes. Cubre que todo siga funcionando y cambios pequeños. No es obligatorio.</p>
          )}
          <p>Los servicios de otras empresas que se necesiten (por ejemplo, el nombre de tu página o las suscripciones) los pagas tú directamente, y te digo cuánto cuestan antes de empezar.</p>
        </section>

        <footer>
          <p>Esta propuesta es válida hasta el {p.validaHasta}. Lo que no aparezca aquí se cotiza aparte.</p>
          <p>@desarrojoss · portafolio-xk85.vercel.app</p>
        </footer>
      </article>
    </div>
  );
}
