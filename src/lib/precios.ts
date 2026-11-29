// Cálculo del precio sugerido. Todo puro: la referencia y el historial entran como datos.
// Orden: mercado según alcance → tipo de cliente y urgencia → descuento de lanzamiento →
// lo aprendido de cotizaciones anteriores → precio mínimo. Decide Joss: esto solo sugiere.
import type { TipoCliente, TipoTrabajo } from "./trabajos.ts";

export type Referencia = {
  fecha: string;
  advertencia: string;
  trm: { copPorUsd: number; vigencia: string; fuente: string };
  descuentos: { desdeEntregados: number; porcentaje: number }[];
  proyectosEntregadosAntes: number;
  recargoUrgente: number;
  clientes: Record<TipoCliente, number>;
  trabajos: Record<
    TipoTrabajo,
    { mercado: [number, number]; minimo: number; mantenimientoMes: number; semanas: [number, number]; base: string; fuentes: string[] }
  >;
};

/** Lo que se aprende de una cotización ya respondida. */
export type Antecedente = {
  tipo: TipoTrabajo;
  resultado: "aceptada" | "rechazada-precio";
  /** precio cobrado (o propuesto) ÷ lo que daba la fórmula sin aprendizaje */
  proporcion: number;
};

export type Calculo = {
  alcance: number;
  mercadoCOP: number;
  factorCliente: number;
  urgente: boolean;
  descuento: number;
  sinAprendizajeCOP: number;
  factorAprendido: number;
  notaAprendizaje: string;
  minimoCOP: number;
  aplicoMinimo: boolean;
  sugeridoCOP: number;
  mantenimientoMesCOP: number;
  semanas: [number, number];
};

const LIMITES = { piso: 0.7, techo: 1.3 };
const acotar = (n: number) => Math.min(LIMITES.techo, Math.max(LIMITES.piso, n));
export const redondear = (n: number, paso = 50_000) => Math.round(n / paso) * paso;

export function descuentoPara(ref: Referencia, entregados: number): number {
  const total = entregados + ref.proyectosEntregadosAntes;
  return [...ref.descuentos].sort((a, b) => b.desdeEntregados - a.desdeEntregados).find((d) => total >= d.desdeEntregados)?.porcentaje ?? 0;
}

const mediana = (n: number[]) => {
  const s = [...n].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};

/**
 * Con 2 o más aceptadas del mismo tipo, se usa la mediana de lo que Joss cobró. Un "no"
 * por precio por encima de todo lo aceptado pone un tope un 5 % por debajo de ese precio.
 */
export function aprender(antecedentes: Antecedente[], tipo: TipoTrabajo): { factor: number; nota: string } {
  const delTipo = antecedentes.filter((a) => a.tipo === tipo && Number.isFinite(a.proporcion) && a.proporcion > 0);
  const aceptadas = delTipo.filter((a) => a.resultado === "aceptada").map((a) => a.proporcion);
  const mayorAceptada = Math.max(0, ...aceptadas);
  const rechazos = delTipo.filter((a) => a.resultado === "rechazada-precio" && a.proporcion > mayorAceptada).map((a) => a.proporcion);

  let factor = 1;
  const notas: string[] = [];
  if (aceptadas.length >= 2) {
    factor = acotar(mediana(aceptadas));
    notas.push(`${aceptadas.length} cotizaciones aceptadas de este tipo`);
  }
  if (rechazos.length) {
    const tope = acotar(Math.min(...rechazos) * 0.95);
    if (tope < factor) {
      factor = tope;
      notas.push(`${rechazos.length} rechazada(s) por precio`);
    }
  }
  return { factor, nota: notas.length ? `Ajustado por ${notas.join(" y ")}.` : "Sin historial suficiente: no se ajusta." };
}

export function calcular(
  ref: Referencia,
  datos: { tipo: TipoTrabajo; tipoCliente: TipoCliente; urgente: boolean; alcance: number; entregados: number; antecedentes: Antecedente[] },
): Calculo {
  const t = ref.trabajos[datos.tipo];
  const entre = ([a, b]: [number, number], p: number) => a + (b - a) * p;
  const mercadoCOP = redondear(entre(t.mercado, datos.alcance));
  const factorCliente = ref.clientes[datos.tipoCliente];
  const descuento = descuentoPara(ref, datos.entregados);
  const sinAprendizajeCOP = redondear(mercadoCOP * factorCliente * (datos.urgente ? ref.recargoUrgente : 1) * (1 - descuento / 100));
  const { factor, nota } = aprender(datos.antecedentes, datos.tipo);
  const antesDelMinimo = redondear(sinAprendizajeCOP * factor);
  const centro = entre(t.semanas, datos.alcance);
  return {
    alcance: datos.alcance,
    mercadoCOP,
    factorCliente,
    urgente: datos.urgente,
    descuento,
    sinAprendizajeCOP,
    factorAprendido: factor,
    notaAprendizaje: nota,
    minimoCOP: t.minimo,
    aplicoMinimo: antesDelMinimo < t.minimo,
    sugeridoCOP: Math.max(t.minimo, antesDelMinimo),
    mantenimientoMesCOP: redondear(t.mantenimientoMes * (1 - descuento / 100), 10_000),
    semanas: [Math.max(1, Math.floor(centro)), Math.max(2, Math.ceil(centro) + 1)],
  };
}

/** Pesos → moneda de la propuesta, con cifras fáciles de leer. */
export function convertir(cop: number, moneda: string, copPorUnidad: number): number {
  if (moneda === "COP") return cop;
  const valor = cop / copPorUnidad;
  const paso = 10 ** Math.max(0, Math.floor(Math.log10(Math.max(valor, 1))) - 2);
  return Math.max(1, Math.round(valor / paso) * paso);
}

export const dinero = (valor: number, moneda = "COP") =>
  `${new Intl.NumberFormat("es-CO", { style: "currency", currency: moneda, currencyDisplay: "narrowSymbol", maximumFractionDigits: 0 }).format(valor)} ${moneda}`;

export const diasDesde = (fecha: string, hoy: string) => Math.floor((Date.parse(hoy) - Date.parse(fecha)) / 86_400_000);

/** Fecha AAAA-MM-DD en Colombia. */
export const hoyBogota = (ahora = new Date()) => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Bogota" }).format(ahora);
