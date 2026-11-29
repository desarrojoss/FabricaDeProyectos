// Briefs y cotizaciones en clientes/<id>/ (gitignored: datos de clientes, solo en este PC).
import { existsSync, mkdirSync, readFileSync, readdirSync, renameSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { type Antecedente, type Calculo, type Referencia, calcular, dinero, hoyBogota } from "./precios.ts";
import {
  TIPOS_CLIENTE, TRABAJOS, type Respuestas, type TipoCliente, type TipoTrabajo,
  esTipoCliente, esTrabajo, loQueIncluye, tamanoAlcance,
} from "./trabajos.ts";

export type Brief = {
  tipo: TipoTrabajo;
  cliente: string;
  negocio: string;
  contacto: string;
  pais: string;
  tipoCliente: TipoCliente;
  urgente: boolean;
  problema: string;
  objetivo: string;
  presupuesto: string;
  notas: string;
  respuestas: Respuestas;
  creado: string;
  actualizado: string;
};

export const ESTADOS = {
  borrador: "Borrador",
  enviada: "Enviada",
  aceptada: "Aceptada",
  rechazada: "Rechazada",
  entregada: "Entregada",
} as const;
export type Estado = keyof typeof ESTADOS;

export type Cotizacion = {
  estado: Estado;
  motivoRechazo: "" | "precio" | "otro";
  moneda: string;
  copPorUnidad: number;
  precio: number;
  mantenimientoMes: number;
  semanas: [number, number];
  incluyeAdicional: string[];
  noIncluyeAdicional: string[];
  fecha: string;
  calculo: Calculo;
  historial: { fecha: string; estado: Estado; precio: number; moneda: string }[];
};

export type Ficha = { id: string; brief: Brief; cotizacion: Cotizacion | null };

/** Errores que se le muestran a Joss tal cual. */
export class DatoInvalido extends Error {}

const carpetaClientes = (raiz: string) => join(raiz, "clientes");
// el id llega por la URL: este formato impide salir de clientes/
export const idValido = (id: unknown): id is string => typeof id === "string" && /^[a-z0-9]+(-[a-z0-9]+)*$/.test(id) && id.length <= 70;

export const aId = (texto: string) =>
  texto.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60).replace(/-+$/, "");

export const leerReferencia = (raiz: string): Referencia => JSON.parse(readFileSync(join(raiz, "precios", "referencia.json"), "utf8"));

/** Escribe a un temporal y renombra: un corte a medias no deja el archivo roto. */
export function guardar(ruta: string, contenido: string) {
  writeFileSync(`${ruta}.tmp`, contenido);
  renameSync(`${ruta}.tmp`, ruta);
}

const leerJson = <T,>(ruta: string): T | null => (existsSync(ruta) ? (JSON.parse(readFileSync(ruta, "utf8")) as T) : null);

export function leerFicha(raiz: string, id: string): Ficha | null {
  if (!idValido(id)) return null;
  const carpeta = join(carpetaClientes(raiz), id);
  const brief = leerJson<Brief>(join(carpeta, "brief.json"));
  return brief ? { id, brief, cotizacion: leerJson<Cotizacion>(join(carpeta, "cotizacion.json")) } : null;
}

/** Un archivo dañado no esconde a los demás: se informa aparte. */
export function leerFichas(raiz: string): { fichas: Ficha[]; danadas: string[] } {
  const base = carpetaClientes(raiz);
  const fichas: Ficha[] = [];
  const danadas: string[] = [];
  if (existsSync(base))
    for (const e of readdirSync(base, { withFileTypes: true })) {
      if (!e.isDirectory()) continue;
      try {
        const ficha = leerFicha(raiz, e.name);
        if (ficha) fichas.push(ficha);
      } catch {
        danadas.push(e.name);
      }
    }
  fichas.sort((a, b) => b.brief.actualizado.localeCompare(a.brief.actualizado) || a.id.localeCompare(b.id));
  return { fichas, danadas };
}

export function validarBrief(datos: FormData): Omit<Brief, "creado" | "actualizado"> {
  const texto = (campo: string, nombre: string, max: number, obligatorio = false) => {
    const v = String(datos.get(campo) ?? "").replace(/\r\n/g, "\n").trim();
    if (obligatorio && !v) throw new DatoInvalido(`Falta: ${nombre}.`);
    if (v.length > max) throw new DatoInvalido(`${nombre}: máximo ${max} caracteres.`);
    return v;
  };
  const tipo = datos.get("tipo");
  const tipoCliente = datos.get("tipoCliente");
  if (!esTrabajo(tipo)) throw new DatoInvalido("Elige el tipo de trabajo.");
  if (!esTipoCliente(tipoCliente)) throw new DatoInvalido("Elige el tipo de cliente.");

  const respuestas: Respuestas = {};
  for (const p of TRABAJOS[tipo].preguntas) {
    const validas = new Set<string>(p.opciones.map((op) => op.valor));
    const elegidas = [...new Set(datos.getAll(`r.${p.id}`).map(String))];
    if (elegidas.some((v) => !validas.has(v))) throw new DatoInvalido(`Respuesta no válida en "${p.texto}".`);
    if (!p.varias && elegidas.length !== 1) throw new DatoInvalido(`Responde: ${p.texto}`);
    respuestas[p.id] = elegidas;
  }
  return {
    tipo,
    tipoCliente,
    respuestas,
    cliente: texto("cliente", "Nombre del cliente", 80, true),
    negocio: texto("negocio", "Nombre del negocio", 80),
    contacto: texto("contacto", "Contacto", 120),
    pais: texto("pais", "País", 60, true),
    urgente: datos.get("urgente") === "si",
    problema: texto("problema", "El problema", 700, true),
    objetivo: texto("objetivo", "Lo que quiere lograr", 700, true),
    presupuesto: texto("presupuesto", "Presupuesto", 120),
    notas: texto("notas", "Notas internas", 3000),
  };
}

export function briefEnTexto(b: Brief): string {
  const trabajo = TRABAJOS[b.tipo];
  const preguntas = trabajo.preguntas.map((p) => {
    const textos = p.opciones.filter((op) => b.respuestas[p.id]?.includes(op.valor)).map((op) => op.texto);
    return `- ${p.texto} ${textos.join("; ") || "Nada de esto"}`;
  });
  return [
    `# Brief: ${b.negocio || b.cliente}`,
    "",
    `- Trabajo: ${trabajo.nombre}`,
    `- Cliente: ${b.cliente} (${TIPOS_CLIENTE[b.tipoCliente]})`,
    `- Negocio: ${b.negocio || "sin dato"}`,
    `- Contacto: ${b.contacto || "sin dato"}`,
    `- País: ${b.pais}`,
    `- Urgente: ${b.urgente ? "sí" : "no"}`,
    `- Presupuesto que mencionó: ${b.presupuesto || "sin dato"}`,
    `- Creado: ${b.creado} · Actualizado: ${b.actualizado}`,
    "",
    "## Problema",
    b.problema,
    "",
    "## Lo que quiere lograr",
    b.objetivo,
    "",
    "## Alcance",
    ...preguntas,
    "",
    "## Notas internas",
    b.notas || "(ninguna)",
    "",
  ].join("\n");
}

/** Crea o actualiza un brief. Con id nuevo nunca pisa la carpeta de otro cliente. */
export function guardarBrief(raiz: string, datos: FormData, id?: string, hoy = hoyBogota()): string {
  const campos = validarBrief(datos);
  let anterior: Brief | undefined;
  if (id !== undefined) {
    anterior = leerFicha(raiz, id)?.brief;
    // un prospecto (carpeta sin brief) recibe su brief en su misma carpeta
    if (!anterior && !(idValido(id) && existsSync(join(carpetaClientes(raiz), id)))) throw new DatoInvalido("Ese cliente no existe.");
  } else {
    const base = aId(campos.negocio || campos.cliente) || "cliente";
    id = base;
    for (let n = 2; existsSync(join(carpetaClientes(raiz), id)); n++) id = `${base}-${n}`;
  }
  const brief: Brief = { ...campos, creado: anterior?.creado ?? hoy, actualizado: hoy };
  const carpeta = join(carpetaClientes(raiz), id);
  mkdirSync(carpeta, { recursive: true });
  guardar(join(carpeta, "brief.json"), JSON.stringify(brief, null, 2));
  guardar(join(carpeta, "brief.md"), briefEnTexto(brief));
  return id;
}

export const entregados = (fichas: Ficha[]) => fichas.filter((f) => f.cotizacion?.estado === "entregada").length;

export function antecedentes(fichas: Ficha[]): Antecedente[] {
  return fichas.flatMap(({ brief, cotizacion: c }) => {
    if (!c) return [];
    const resultado =
      c.estado === "aceptada" || c.estado === "entregada" ? "aceptada"
      : c.estado === "rechazada" && c.motivoRechazo === "precio" ? "rechazada-precio"
      : null;
    if (!resultado) return [];
    return [{ tipo: brief.tipo, resultado, proporcion: (c.precio * c.copPorUnidad) / c.calculo.sinAprendizajeCOP }];
  });
}

/** Sugerencia de hoy para un cliente; su propia cotización no cuenta como historial. */
export function sugerir(raiz: string, ficha: Ficha): Calculo {
  const otras = leerFichas(raiz).fichas.filter((f) => f.id !== ficha.id);
  const { tipo, tipoCliente, urgente, respuestas } = ficha.brief;
  return calcular(leerReferencia(raiz), {
    tipo, tipoCliente, urgente,
    alcance: tamanoAlcance(tipo, respuestas),
    entregados: entregados(otras),
    antecedentes: antecedentes(otras),
  });
}

export function guardarCotizacion(raiz: string, id: string, datos: FormData, hoy = hoyBogota()): Cotizacion {
  const ficha = leerFicha(raiz, id);
  if (!ficha) throw new DatoInvalido("Ese cliente no existe.");
  const numero = (campo: string, nombre: string, min: number) => {
    const crudo = String(datos.get(campo) ?? "").trim();
    const n = Number(crudo);
    if (!crudo || !Number.isFinite(n) || n < min || n > 1e11) throw new DatoInvalido(`${nombre}: escribe un número válido.`);
    return n;
  };
  const lineas = (campo: string) => {
    const v = String(datos.get(campo) ?? "").split("\n").map((l) => l.trim()).filter(Boolean);
    if (v.length > 20 || v.some((l) => l.length > 200)) throw new DatoInvalido("Máximo 20 líneas de 200 caracteres.");
    return v;
  };
  const estado = String(datos.get("estado"));
  if (!Object.hasOwn(ESTADOS, estado)) throw new DatoInvalido("Estado no válido.");
  const motivo = String(datos.get("motivoRechazo") ?? "");
  if (estado === "rechazada" && motivo !== "precio" && motivo !== "otro")
    throw new DatoInvalido("Indica si la rechazó por precio u otro motivo: así aprende la fábrica.");
  const moneda = String(datos.get("moneda") ?? "").trim().toUpperCase();
  if (!/^[A-Z]{3}$/.test(moneda)) throw new DatoInvalido("La moneda son 3 letras, por ejemplo COP, USD o MXN.");
  const copPorUnidad = moneda === "COP" ? 1 : numero("copPorUnidad", `Cuántos pesos vale 1 ${moneda}`, 0.0001);
  const desde = Math.round(numero("semanasDesde", "Semanas (desde)", 1));
  const hasta = Math.round(numero("semanasHasta", "Semanas (hasta)", 1));
  if (hasta < desde) throw new DatoInvalido("Las semanas \"hasta\" no pueden ser menos que \"desde\".");

  // los pagos quedan en la moneda acordada: cambiarla descuadraría las cuentas
  const seguimiento = leerJson<{ pagos?: { moneda: string; anulado: string | null }[] }>(join(carpetaClientes(raiz), id, "seguimiento.json"));
  const otra = seguimiento?.pagos?.find((p) => !p.anulado && p.moneda !== moneda);
  if (otra) throw new DatoInvalido(`No puedes pasar a ${moneda}: ya hay pagos en ${otra.moneda}. Anula esos pagos primero.`);

  const anterior = ficha.cotizacion;
  const precio = Math.round(numero("precio", "Precio", 1));
  // Ya respondida, el cálculo queda congelado: es la base de lo que aprende la fábrica.
  const congelada = anterior && anterior.estado !== "borrador" && estado !== "borrador";
  const cambio = !anterior || anterior.estado !== estado || anterior.precio !== precio || anterior.moneda !== moneda;
  const cotizacion: Cotizacion = {
    estado: estado as Estado,
    motivoRechazo: estado === "rechazada" ? (motivo as "precio" | "otro") : "",
    moneda,
    copPorUnidad,
    precio,
    mantenimientoMes: Math.round(numero("mantenimientoMes", "Mantenimiento mensual (0 si no se ofrece)", 0)),
    semanas: [desde, hasta],
    incluyeAdicional: lineas("incluyeAdicional"),
    noIncluyeAdicional: lineas("noIncluyeAdicional"),
    // la fecha de la propuesta se mueve mientras es borrador o si cambia el precio
    fecha: anterior && anterior.estado !== "borrador" && anterior.precio === precio ? anterior.fecha : hoy,
    calculo: congelada ? anterior.calculo : sugerir(raiz, ficha),
    historial: [...(anterior?.historial ?? []), ...(cambio ? [{ fecha: hoy, estado: estado as Estado, precio, moneda }] : [])],
  };
  guardar(join(carpetaClientes(raiz), id, "cotizacion.json"), JSON.stringify(cotizacion, null, 2));
  return cotizacion;
}

export const incluidoEn = (f: Ficha) => [...loQueIncluye(f.brief.tipo, f.brief.respuestas), ...(f.cotizacion?.incluyeAdicional ?? [])];

export const resumenPrecio = (c: Cotizacion) => dinero(c.precio, c.moneda);
