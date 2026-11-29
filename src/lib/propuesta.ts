// Lo ÚNICO que lee el cliente en la propuesta. Lista blanca: ni mercado, ni descuento, ni
// notas internas, ni presupuesto, ni contacto.
import { type Ficha, incluidoEn } from "./clientes.ts";
import { dinero } from "./precios.ts";
import { TRABAJOS } from "./trabajos.ts";

export const DIAS_VALIDEZ = 15;

const fechaLarga = (iso: string, masDias = 0) =>
  new Intl.DateTimeFormat("es-CO", { dateStyle: "long", timeZone: "UTC" }).format(Date.parse(iso) + masDias * 86_400_000);

export function propuestaPara(ficha: Ficha) {
  const { brief, cotizacion: c } = ficha;
  if (!c) return null;
  const trabajo = TRABAJOS[brief.tipo];
  const anticipo = Math.round(c.precio / 2);
  return {
    para: brief.negocio || brief.cliente,
    persona: brief.cliente,
    titulo: trabajo.nombre,
    fecha: fechaLarga(c.fecha),
    validaHasta: fechaLarga(c.fecha, DIAS_VALIDEZ),
    problema: brief.problema,
    objetivo: brief.objetivo,
    solucion: trabajo.solucion,
    incluye: incluidoEn(ficha),
    noIncluye: [...trabajo.noIncluye, ...c.noIncluyeAdicional],
    fases: trabajo.fases.map(([nombre, detalle]) => ({ nombre, detalle })),
    semanas: c.semanas[0] === c.semanas[1] ? `${c.semanas[0]} semana(s)` : `entre ${c.semanas[0]} y ${c.semanas[1]} semanas`,
    total: dinero(c.precio, c.moneda),
    anticipo: dinero(anticipo, c.moneda),
    saldo: dinero(c.precio - anticipo, c.moneda),
    mantenimiento: c.mantenimientoMes > 0 ? dinero(c.mantenimientoMes, c.moneda) : null,
  };
}
