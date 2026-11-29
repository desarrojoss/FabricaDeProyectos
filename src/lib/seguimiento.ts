// Tablero de clientes. Aquí solo se guarda lo que no está en otro lado (pagos, próxima
// entrega, pendientes y notas) en clientes/<id>/seguimiento.json. El avance se lee en vivo
// del SPEC.md del proyecto, y el precio de la cotización.
import { randomUUID } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { seccion, seccionEstado } from "./catalogo.ts";
import { DatoInvalido, ESTADOS, type Ficha, guardar, leerFicha, leerFichas } from "./clientes.ts";
import { type ProyectoCliente, leerProyectoCliente } from "./generador.ts";
import { dinero, diasDesde, hoyBogota } from "./precios.ts";
import { DIAS_VALIDEZ } from "./propuesta.ts";

export const CONCEPTOS = { proyecto: "Del proyecto (anticipo o saldo)", mantenimiento: "Mantenimiento mensual", otro: "Otro" } as const;
export type Concepto = keyof typeof CONCEPTOS;

export type Pago = { id: string; fecha: string; valor: number; moneda: string; concepto: Concepto; nota: string; anulado: string | null };
export type Pendiente = { id: string; texto: string; de: "yo" | "cliente"; creado: string; hecho: string | null };
export type Seguimiento = {
  entrega: { fecha: string; texto: string } | null;
  entregas: { fecha: string; texto: string; cumplida: string }[];
  pendientes: Pendiente[];
  pagos: Pago[];
  notas: { id: string; fecha: string; texto: string }[];
};

const VACIO = (): Seguimiento => ({ entrega: null, entregas: [], pendientes: [], pagos: [], notas: [] });
const ruta = (raiz: string, id: string) => join(raiz, "clientes", id, "seguimiento.json");

/** Si el archivo está dañado falla a propósito: seguir "en blanco" borraría los pagos al guardar. */
export function leerSeguimiento(raiz: string, id: string): Seguimiento {
  const archivo = ruta(raiz, id);
  return existsSync(archivo) ? { ...VACIO(), ...JSON.parse(readFileSync(archivo, "utf8")) } : VACIO();
}

export type Casilla = { texto: string; hecha: boolean };
export type Avance = {
  carpeta: string;
  existe: boolean;
  repo: string | null;
  creado: string;
  fases: Casilla[];
  vendido: Casilla[];
  estado: string | null;
};

const casillas = (texto: string | null, patron: RegExp): Casilla[] =>
  [...(texto ?? "").matchAll(patron)].map((m) => ({ hecha: m[1] !== " ", texto: m[2].trim() }));

export const fasesDelSpec = (spec: string) => casillas(seccion(spec, "Fases"), /^- \[([ xX])\] \*\*(.+?)\*\*/gm);
export const vendidoDelSpec = (spec: string) => casillas(seccion(spec, "Lo que se vendió"), /^- \[([ xX])\] (.+)$/gm);

export function leerAvance(raiz: string, registro: ProyectoCliente | null): Avance | null {
  if (!registro) return null;
  const carpeta = join(raiz, "..", registro.carpeta);
  const leer = (nombre: string) => {
    const archivo = join(/* turbopackIgnore: true */ carpeta, nombre);
    return existsSync(archivo) ? readFileSync(archivo, "utf8") : "";
  };
  const spec = leer("SPEC.md");
  return {
    carpeta: registro.carpeta,
    existe: existsSync(/* turbopackIgnore: true */ carpeta),
    repo: registro.repo,
    creado: registro.creado,
    fases: fasesDelSpec(spec),
    vendido: vendidoDelSpec(spec),
    estado: seccionEstado(leer("CLAUDE.md")),
  };
}

export const ETAPAS = {
  desarrollo: "En desarrollo",
  respuesta: "Esperando respuesta",
  cotizando: "Por cotizar",
  entregado: "Entregados",
  cerrado: "No se hicieron",
} as const;
export type Etapa = keyof typeof ETAPAS;

const centavos = (n: number) => Math.round(n * 100) / 100;

export function pagadoDelProyecto(s: Seguimiento): number {
  return centavos(s.pagos.filter((p) => !p.anulado && p.concepto === "proyecto").reduce((a, p) => a + p.valor, 0));
}

export type Resumen = {
  etapa: Etapa;
  faseActual: string | null;
  fasesHechas: number;
  fasesTotal: number;
  moneda: string;
  precio: number;
  pagado: number;
  saldo: number;
  estadoPago: string | null;
  porCobrar: number;
  alertas: { texto: string; grave: boolean }[];
};

export function resumir(ficha: Ficha, s: Seguimiento, avance: Avance | null, hoy = hoyBogota()): Resumen {
  const c = ficha.cotizacion;
  const etapa: Etapa =
    !c || c.estado === "borrador" ? "cotizando"
    : c.estado === "enviada" ? "respuesta"
    : c.estado === "aceptada" ? "desarrollo"
    : c.estado === "entregada" ? "entregado"
    : "cerrado";
  const aprobado = etapa === "desarrollo" || etapa === "entregado";
  const precio = c?.precio ?? 0;
  const moneda = c?.moneda ?? "COP";
  const pagado = pagadoDelProyecto(s);
  const saldo = Math.max(0, centavos(precio - pagado));
  const anticipo = Math.round(precio / 2);
  const hechas = avance?.fases.filter((f) => f.hecha).length ?? 0;
  const total = avance?.fases.length ?? 0;
  const alertas: Resumen["alertas"] = [];
  const alerta = (texto: string, grave = false) => alertas.push({ texto, grave });

  if (etapa === "respuesta" && c) {
    // la fecha de la última vez que quedó «enviada»
    const enviada = [...c.historial].reverse().find((h) => h.estado === "enviada")?.fecha ?? c.fecha;
    if (diasDesde(c.fecha, hoy) > DIAS_VALIDEZ) alerta("La propuesta ya venció: actualízala antes de insistir.", true);
    else if (diasDesde(enviada, hoy) >= 5) alerta(`Lleva ${diasDesde(enviada, hoy)} días sin respuesta: haz seguimiento.`);
  }
  if (etapa === "desarrollo") {
    if (pagado < anticipo)
      alerta(hechas > 0 ? `Ya hay avance y falta anticipo: ${dinero(anticipo - pagado, moneda)}.` : `Falta el anticipo (${dinero(anticipo - pagado, moneda)}): no empieces sin él.`, true);
    if (!avance) alerta("Todavía no tiene proyecto creado.");
    if (total > 0 && hechas === total) alerta("Todas las fases están cerradas: marca la cotización como «Entregada».");
    if (!s.entrega) alerta("No tiene próxima entrega definida.");
  }
  if (etapa === "entregado" && saldo > 0) alerta(`Entregado con saldo pendiente: ${dinero(saldo, moneda)}.`, true);
  if (etapa === "entregado") {
    const sinMarcar = avance?.vendido.filter((v) => !v.hecha).length ?? 0;
    if (hechas < total || sinMarcar > 0)
      alerta(`Marcado como entregado, pero su SPEC.md tiene ${total - hechas} fase(s) y ${sinMarcar} punto(s) vendido(s) sin marcar.`);
  }
  if (aprobado && pagado > precio) alerta("Lo pagado supera el precio de la cotización: revisa.", true);
  if (aprobado && avance && !avance.existe) alerta(`No encuentro la carpeta proyectos/${avance.carpeta}.`, true);
  else if (etapa === "desarrollo" && avance && total === 0) alerta("No pude leer las fases en su SPEC.md.", true);
  if (s.entrega && etapa !== "cerrado") {
    const faltan = -diasDesde(s.entrega.fecha, hoy);
    if (faltan < 0) alerta(`Entrega atrasada ${-faltan} día(s): ${s.entrega.texto}`, true);
    else if (faltan <= 3) alerta(faltan === 0 ? `Entrega HOY: ${s.entrega.texto}` : `Entrega en ${faltan} día(s): ${s.entrega.texto}`);
  }

  return {
    etapa,
    faseActual: avance?.fases.find((f) => !f.hecha)?.texto ?? null,
    fasesHechas: hechas,
    fasesTotal: total,
    moneda,
    precio,
    pagado,
    saldo,
    estadoPago: !aprobado ? null : saldo === 0 ? "Pagado" : pagado >= anticipo ? "Anticipo recibido" : pagado > 0 ? "Anticipo incompleto" : "Sin pagos",
    porCobrar: aprobado ? saldo : 0,
    alertas: alertas.sort((a, b) => Number(b.grave) - Number(a.grave)),
  };
}

export type Fila = { ficha: Ficha; seguimiento: Seguimiento; avance: Avance | null; resumen: Resumen };

export function leerTablero(raiz: string, hoy = hoyBogota()) {
  const { fichas, danadas } = leerFichas(raiz);
  const filas: Fila[] = [];
  for (const ficha of fichas) {
    try {
      const seguimiento = leerSeguimiento(raiz, ficha.id);
      const avance = leerAvance(raiz, leerProyectoCliente(raiz, ficha.id));
      filas.push({ ficha, seguimiento, avance, resumen: resumir(ficha, seguimiento, avance, hoy) });
    } catch {
      danadas.push(ficha.id);
    }
  }
  // primero lo grave y, dentro de eso, lo que se entrega antes
  const urgencia = (f: Fila) => (f.resumen.alertas.some((a) => a.grave) ? 0 : 1);
  filas.sort((a, b) => urgencia(a) - urgencia(b) || (a.seguimiento.entrega?.fecha ?? "9999").localeCompare(b.seguimiento.entrega?.fecha ?? "9999"));

  const porCobrar: Record<string, number> = {};
  let porCobrarCOP = 0;
  for (const { ficha, resumen } of filas) {
    if (!resumen.porCobrar) continue;
    porCobrar[resumen.moneda] = centavos((porCobrar[resumen.moneda] ?? 0) + resumen.porCobrar);
    porCobrarCOP += Math.round(resumen.porCobrar * ficha.cotizacion!.copPorUnidad);
  }
  return { filas, danadas, porCobrar, porCobrarCOP };
}

export type Movimiento = { fecha: string; texto: string };

/** Todo lo que ha pasado con un cliente, de lo más reciente a lo más viejo. */
export function historia(ficha: Ficha, s: Seguimiento, avance: Avance | null): Movimiento[] {
  const m: Movimiento[] = [{ fecha: ficha.brief.creado, texto: "Se creó el brief." }];
  for (const h of ficha.cotizacion?.historial ?? []) m.push({ fecha: h.fecha, texto: `Cotización «${ESTADOS[h.estado]}»: ${dinero(h.precio, h.moneda)}.` });
  if (avance) m.push({ fecha: avance.creado, texto: `Se creó el proyecto ${avance.carpeta}.` });
  for (const p of s.pagos) {
    m.push({ fecha: p.fecha, texto: `Pago recibido: ${dinero(p.valor, p.moneda)} (${CONCEPTOS[p.concepto]}).${p.anulado ? " Anulado." : ""}` });
    if (p.anulado) m.push({ fecha: p.anulado, texto: `Se anuló el pago de ${dinero(p.valor, p.moneda)} del ${p.fecha}.` });
  }
  for (const e of s.entregas) m.push({ fecha: e.cumplida, texto: `Entrega cumplida: ${e.texto} (prevista ${e.fecha}).` });
  for (const p of s.pendientes) if (p.hecho) m.push({ fecha: p.hecho, texto: `Pendiente resuelto: ${p.texto}` });
  for (const n of s.notas) m.push({ fecha: n.fecha, texto: `Nota: ${n.texto}` });
  // orden estable: en el mismo día, lo último registrado queda arriba
  return m.reverse().sort((a, b) => b.fecha.localeCompare(a.fecha));
}

const fechaReal = (v: string) => /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v)) && new Date(v).toISOString().startsWith(v);

/** Única puerta de escritura. `op` dice qué se está haciendo. */
export function cambiar(raiz: string, id: string, datos: FormData, hoy = hoyBogota()): void {
  const ficha = leerFicha(raiz, id);
  if (!ficha) throw new DatoInvalido("Ese cliente no existe.");
  const s = leerSeguimiento(raiz, id);
  const campo = (nombre: string) => String(datos.get(nombre) ?? "").trim();
  const texto = (nombre: string, etiqueta: string, max: number, obligatorio = true) => {
    const v = campo(nombre);
    if (obligatorio && !v) throw new DatoInvalido(`Falta: ${etiqueta}.`);
    if (v.length > max) throw new DatoInvalido(`${etiqueta}: máximo ${max} caracteres.`);
    return v;
  };
  const fecha = () => {
    const v = campo("fecha");
    if (!fechaReal(v)) throw new DatoInvalido("Escribe una fecha válida.");
    return v;
  };
  const buscar = <T extends { id: string }>(lista: T[]) => {
    const x = lista.find((e) => e.id === campo("elemento"));
    if (!x) throw new DatoInvalido("Ya no existe. Recarga la página.");
    return x;
  };

  switch (campo("op")) {
    case "entrega":
      s.entrega = { fecha: fecha(), texto: texto("texto", "Qué se entrega", 200) };
      break;
    case "entrega-cumplida":
      if (!s.entrega) throw new DatoInvalido("No hay una entrega pendiente.");
      s.entregas.push({ ...s.entrega, cumplida: hoy });
      s.entrega = null;
      break;
    case "pendiente": {
      const de = campo("de");
      if (de !== "yo" && de !== "cliente") throw new DatoInvalido("Elige de quién depende.");
      s.pendientes.push({ id: randomUUID(), texto: texto("texto", "El pendiente", 300), de, creado: hoy, hecho: null });
      break;
    }
    case "pendiente-listo": {
      const p = buscar(s.pendientes);
      p.hecho = p.hecho ? null : hoy;
      break;
    }
    case "pago": {
      const c = ficha.cotizacion;
      if (!c || (c.estado !== "aceptada" && c.estado !== "entregada"))
        throw new DatoInvalido("Los pagos se registran cuando la cotización está «Aceptada» o «Entregada».");
      const concepto = campo("concepto");
      if (!Object.hasOwn(CONCEPTOS, concepto)) throw new DatoInvalido("Elige el concepto.");
      const valor = centavos(Number(campo("valor")));
      if (!(valor > 0 && valor <= 1e11)) throw new DatoInvalido("Valor: escribe un número mayor que cero.");
      const dia = fecha();
      if (dia > hoy) throw new DatoInvalido("Un pago recibido no puede tener fecha futura.");
      const falta = centavos(c.precio - pagadoDelProyecto(s));
      if (concepto === "proyecto" && valor > falta)
        throw new DatoInvalido(`Supera lo que falta (${dinero(Math.max(0, falta), c.moneda)}). Si es algo aparte, usa «Otro».`);
      s.pagos.push({ id: randomUUID(), fecha: dia, valor, moneda: c.moneda, concepto: concepto as Concepto, nota: texto("texto", "Nota", 200, false), anulado: null });
      break;
    }
    case "pago-anular": {
      const p = buscar(s.pagos);
      if (p.anulado) throw new DatoInvalido("Ese pago ya estaba anulado.");
      p.anulado = hoy;
      break;
    }
    case "nota":
      s.notas.push({ id: randomUUID(), fecha: hoy, texto: texto("texto", "La nota", 1000) });
      break;
    default:
      throw new DatoInvalido("Acción no reconocida.");
  }
  guardar(ruta(raiz, id), JSON.stringify(s, null, 2));
}
