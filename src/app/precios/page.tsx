import { connection } from "next/server";
import { Menu } from "@/components/menu";
import { antecedentes, entregados, leerFichas, leerReferencia } from "@/lib/clientes";
import { aprender, descuentoPara, diasDesde, dinero, hoyBogota } from "@/lib/precios";
import { TRABAJOS, type TipoTrabajo } from "@/lib/trabajos";

export default async function Precios() {
  await connection();
  const raiz = process.cwd();
  const ref = leerReferencia(raiz);
  const { fichas } = leerFichas(raiz);
  const historial = antecedentes(fichas);
  const hechos = entregados(fichas);
  const dias = diasDesde(ref.fecha, hoyBogota());
  return (
    <main>
      <Menu />
      <h1>Precios de referencia</h1>
      <p>Actualizada el {ref.fecha} (hace {dias} días). Para renovarla, pide en el chat: «actualiza los precios de la fábrica».</p>
      {dias > 90 && <p className="etiqueta">Tiene más de 90 días: conviene actualizarla.</p>}
      <p className="aviso">{ref.advertencia}</p>
      <p>
        Descuento de lanzamiento vigente: <strong>{descuentoPara(ref, hechos)} %</strong> ({hechos + ref.proyectosEntregadosAntes} proyecto(s) entregados).
        Escala: {ref.descuentos.map((d) => `${d.porcentaje} % desde ${d.desdeEntregados}`).join(" · ")}.
      </p>
      <ul className="rejilla">
        {(Object.keys(TRABAJOS) as TipoTrabajo[]).map((tipo) => {
          const t = ref.trabajos[tipo];
          const aprendido = aprender(historial, tipo);
          return (
            <li key={tipo} className="tarjeta">
              <h2>{TRABAJOS[tipo].nombre}</h2>
              <dl>
                <dt>Mercado</dt><dd>{dinero(t.mercado[0])} a {dinero(t.mercado[1])}</dd>
                <dt>Tu precio mínimo</dt><dd>{dinero(t.minimo)}</dd>
                <dt>Mantenimiento de mercado al mes</dt><dd>{dinero(t.mantenimientoMes)}</dd>
                <dt>Aprendido de tus cotizaciones</dt><dd>× {aprendido.factor.toFixed(2)}. {aprendido.nota}</dd>
              </dl>
              <p className="suave">{t.base}</p>
              <details>
                <summary>Fuentes</summary>
                <ul>{t.fuentes.map((u) => <li key={u}><a href={u} target="_blank" rel="noreferrer">{new URL(u).hostname}</a></li>)}</ul>
              </details>
            </li>
          );
        })}
      </ul>
      <p className="suave">Ajustes por tipo de cliente, mínimos y descuentos se cambian en precios/referencia.json.</p>
    </main>
  );
}
