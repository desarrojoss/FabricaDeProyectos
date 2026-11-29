// Única puerta de los agentes a los datos de clientes. Valida con las mismas reglas de siempre.
// npm run f -- <orden> [id] campo=valor ...   (un campo repetido = varias respuestas: r.extras=a r.extras=b)
import { existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import {
  DatoInvalido, ESTADOS, entregados, guardarBrief, guardarCotizacion, leerFicha, leerFichas, leerReferencia, sugerir,
} from "../src/lib/clientes.ts";
import { leerProyectoCliente } from "../src/lib/generador.ts";
import { puedeEnviar } from "../src/lib/horario.ts";
import { descuentoPara, dinero } from "../src/lib/precios.ts";
import { propuestaPara } from "../src/lib/propuesta.ts";
import { CONCEPTOS, cambiar, historia, leerAvance, leerSeguimiento, leerTablero, resumir, ETAPAS } from "../src/lib/seguimiento.ts";
import { TIPOS_CLIENTE, TRABAJOS } from "../src/lib/trabajos.ts";

const raiz = join(import.meta.dirname, "..");
const [orden, ...resto] = process.argv.slice(2);
const pares = resto.filter((a) => a.includes("="));
const id = resto.find((a) => !a.includes("="));

/** Lo que ya está guardado + lo que llega por la línea de órdenes (lo nuevo reemplaza el campo entero). */
function datos(previos: Record<string, string | string[]>) {
  const fd = new FormData();
  const nuevos = new Set(pares.map((p) => p.slice(0, p.indexOf("="))));
  for (const [k, v] of Object.entries(previos)) if (!nuevos.has(k)) for (const x of [v].flat()) fd.append(k, x);
  for (const p of pares) fd.append(p.slice(0, p.indexOf("=")), p.slice(p.indexOf("=") + 1).replaceAll("\\n", "\n"));
  return fd;
}

const necesitaId = () => {
  if (!id) throw new DatoInvalido(`Falta el id del cliente. Uso: npm run f -- ${orden} <id> campo=valor ...`);
  const ficha = leerFicha(raiz, id);
  if (!ficha) throw new DatoInvalido(`No existe el cliente "${id}" (o todavía no tiene brief).`);
  return ficha;
};

function ver(clienteId: string) {
  const ficha = leerFicha(raiz, clienteId)!;
  console.log(readFileSync(join(raiz, "clientes", clienteId, "brief.md"), "utf8"));
  const c = ficha.cotizacion;
  const s = sugerir(raiz, ficha);
  console.log(`## Precio sugerido hoy: ${dinero(s.sugeridoCOP)} (mercado ${dinero(s.mercadoCOP)}, cliente ×${s.factorCliente}, descuento ${s.descuento} %, ${s.notaAprendizaje}${s.aplicoMinimo ? " Aplicó el mínimo." : ""}) · ${s.semanas.join("–")} semanas · mantenimiento ${dinero(s.mantenimientoMesCOP)}/mes`);
  if (!c) return console.log("Sin cotización todavía.");
  console.log(`## Cotización: ${ESTADOS[c.estado]} · ${dinero(c.precio, c.moneda)} · ${c.semanas.join("–")} semanas · mantenimiento ${c.mantenimientoMes ? dinero(c.mantenimientoMes, c.moneda) : "no"}`);
  const seg = leerSeguimiento(raiz, clienteId);
  const avance = leerAvance(raiz, leerProyectoCliente(raiz, clienteId));
  const r = resumir(ficha, seg, avance);
  console.log(`## Seguimiento: ${ETAPAS[r.etapa]} · fases ${r.fasesHechas}/${r.fasesTotal}${r.faseActual ? ` (ahora: ${r.faseActual})` : ""} · pagado ${dinero(r.pagado, r.moneda)} · saldo ${dinero(r.saldo, r.moneda)}${r.estadoPago ? ` · ${r.estadoPago}` : ""}`);
  if (seg.entrega) console.log(`Próxima entrega: ${seg.entrega.fecha} · ${seg.entrega.texto}`);
  for (const p of seg.pendientes.filter((p) => !p.hecho)) console.log(`Pendiente (${p.de}) [${p.id}]: ${p.texto}`);
  for (const p of seg.pagos) console.log(`Pago [${p.id}] ${p.fecha} ${dinero(p.valor, p.moneda)} ${p.concepto}${p.anulado ? " ANULADO" : ""}`);
  for (const a of r.alertas) console.log(`${a.grave ? "⚠ GRAVE" : "· Aviso"}: ${a.texto}`);
  console.log("## Historia");
  for (const m of historia(ficha, seg, avance)) console.log(`${m.fecha} ${m.texto}`);
}

const escapar = (t: string) => t.replace(/[&<>"]/g, (x) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[x]!);

function propuestaHtml(p: NonNullable<ReturnType<typeof propuestaPara>>) {
  const e = escapar;
  const lista = (xs: string[]) => `<ul>${xs.map((x) => `<li>${e(x)}</li>`).join("")}</ul>`;
  return `<!doctype html><html lang="es"><head><meta charset="utf-8"><title>Propuesta DesarroJoss - ${e(p.para)}</title><style>
@page{size:letter;margin:16mm}body{font:11pt/1.5 system-ui,sans-serif;color:#111827;margin:0}
.firma{font-weight:700;color:#0e7490}h1{font-size:1.5rem;margin:.5rem 0}h2{font-size:1rem;color:#0e7490;margin:1.4rem 0 .4rem;break-after:avoid}
li{break-inside:avoid}.parrafo{white-space:pre-line}.precio{break-inside:avoid}.total{font:700 1.8rem ui-monospace,monospace;margin:.3rem 0}
footer{margin-top:2rem;border-top:1px solid #d1d5db;padding-top:.75rem;font-size:.85rem;color:#4b5563;break-inside:avoid}
</style></head><body>
<p class="firma">&lt;DJ/&gt; DesarroJoss</p><h1>Propuesta: ${e(p.titulo)}</h1>
<p>Para ${e(p.para)}${p.para === p.persona ? "" : ` (${e(p.persona)})`} · ${e(p.fecha)}</p>
<h2>Lo que pasa hoy</h2><p class="parrafo">${e(p.problema)}</p>
<h2>Lo que quieres lograr</h2><p class="parrafo">${e(p.objetivo)}</p>
<h2>Cómo lo vamos a resolver</h2><p>${e(p.solucion)}</p>
<h2>Qué incluye</h2>${lista(p.incluye)}
<h2>Qué no incluye</h2>${lista(p.noIncluye)}
<h2>Cómo trabajamos</h2><ol>${p.fases.map((f) => `<li><strong>${e(f.nombre)}.</strong> ${e(f.detalle)}</li>`).join("")}</ol>
<p>Tiempo estimado: ${e(p.semanas)}, desde que recibo el pago inicial y la información necesaria.</p>
<section class="precio"><h2>Inversión</h2><p class="total">${e(p.total)}</p>
<ul><li>${e(p.anticipo)} para empezar (50 %).</li><li>${e(p.saldo)} al entregar.</li></ul>
${p.mantenimiento ? `<p>Opcional: mantenimiento por ${e(p.mantenimiento)} al mes. Cubre que todo siga funcionando y cambios pequeños. No es obligatorio.</p>` : ""}
<p>Los servicios de otras empresas que se necesiten (por ejemplo, el nombre de tu página o las suscripciones) los pagas tú directamente, y te digo cuánto cuestan antes de empezar.</p></section>
<footer><p>Esta propuesta es válida hasta el ${e(p.validaHasta)}. Lo que no aparezca aquí se cotiza aparte.</p><p>@desarrojoss · portafolio-xk85.vercel.app</p></footer>
</body></html>`;
}

try {
  switch (orden) {
    case "preguntas": {
      console.log(`Tipos de cliente (tipoCliente=): ${Object.entries(TIPOS_CLIENTE).map(([k, v]) => `${k} (${v})`).join(" · ")}`);
      for (const [k, t] of Object.entries(TRABAJOS)) {
        console.log(`\ntipo=${k} · ${t.nombre}`);
        for (const p of t.preguntas)
          console.log(`  r.${p.id}= ${p.varias ? "(varias, repetir el campo)" : "(una)"} ${p.texto}\n${p.opciones.map((o) => `      ${o.valor}: ${o.texto}`).join("\n")}`);
      }
      console.log("\nCampos: cliente* negocio contacto pais* urgente=si problema* objetivo* presupuesto notas   (* obligatorio)");
      break;
    }
    case "brief": {
      const previo = id ? leerFicha(raiz, id)?.brief : undefined;

      const respuestas = Object.fromEntries(Object.entries(previo?.respuestas ?? {}).map(([k, v]) => [`r.${k}`, v]));
      const base = previo ? { ...previo, urgente: previo.urgente ? "si" : "", respuestas: [] } : {};
      const { respuestas: _, creado: __, actualizado: ___, ...planos } = base as Record<string, unknown>;
      const nuevo = guardarBrief(raiz, datos({ ...(planos as Record<string, string>), ...respuestas }), id);
      console.log(`Brief guardado: clientes/${nuevo}/brief.md`);
      ver(nuevo);
      break;
    }
    case "ver":
      necesitaId();
      ver(id!);
      break;
    case "cotizar": {
      const ficha = necesitaId();
      const c = ficha.cotizacion;
      const s = sugerir(raiz, ficha);
      const previos: Record<string, string> = c
        ? { estado: c.estado, motivoRechazo: c.motivoRechazo, moneda: c.moneda, copPorUnidad: String(c.copPorUnidad), precio: String(c.precio),
            mantenimientoMes: String(c.mantenimientoMes), semanasDesde: String(c.semanas[0]), semanasHasta: String(c.semanas[1]),
            incluyeAdicional: c.incluyeAdicional.join("\n"), noIncluyeAdicional: c.noIncluyeAdicional.join("\n") }
        : { estado: "borrador", moneda: "COP", copPorUnidad: "1", precio: String(s.sugeridoCOP), mantenimientoMes: String(s.mantenimientoMesCOP),
            semanasDesde: String(s.semanas[0]), semanasHasta: String(s.semanas[1]) };
      const nueva = guardarCotizacion(raiz, id!, datos(previos));
      console.log(`Cotización guardada: ${ESTADOS[nueva.estado]} · ${dinero(nueva.precio, nueva.moneda)}`);
      break;
    }
    case "propuesta": {
      const p = propuestaPara(necesitaId());
      if (!p) throw new DatoInvalido("Primero cotiza: npm run f -- cotizar <id>");
      const html = join(raiz, "clientes", id!, "propuesta.html");
      const pdf = join(raiz, "clientes", id!, `Propuesta DesarroJoss - ${p.para.replace(/[\\/:*?"<>|]/g, "")}.pdf`);
      writeFileSync(html, propuestaHtml(p));
      // ponytail: usa el Playwright de la raíz de DesarroJoss (ya instalado para las slides)
      const { chromium } = createRequire(join(raiz, "..", "..", "package.json"))("playwright");
      const b = await chromium.launch({ channel: "chrome" });
      const pagina = await b.newPage();
      await pagina.goto(`file:///${html.replaceAll("\\", "/")}`);
      await pagina.pdf({ path: pdf, preferCSSPageSize: true });
      await b.close();
      console.log(`Propuesta lista: ${pdf}`);
      break;
    }
    case "seguimiento": {
      necesitaId();
      cambiar(raiz, id!, datos({}));
      console.log("Seguimiento guardado.");
      ver(id!);
      break;
    }
    case "tablero": {
      const t = leerTablero(raiz);
      const base = join(raiz, "clientes");
      const prospectos = existsSync(base)
        ? readdirSync(base).filter((d) => existsSync(join(base, d, "prospecto.md")) && !existsSync(join(base, d, "brief.json")))
        : [];
      console.log(`## Prospectos (${prospectos.length})`);
      for (const d of prospectos) {
        const estado = /^Estado:\s*(.+)$/m.exec(readFileSync(join(base, d, "prospecto.md"), "utf8"))?.[1] ?? "sin estado";
        console.log(`- ${d}: ${estado}`);
      }
      for (const [etapa, nombre] of Object.entries(ETAPAS)) {
        const filas = t.filas.filter((f) => f.resumen.etapa === etapa);
        console.log(`\n## ${nombre} (${filas.length})`);
        for (const { ficha, resumen: r, seguimiento } of filas) {
          console.log(`- ${ficha.id} · ${ficha.brief.negocio || ficha.brief.cliente} · ${dinero(r.precio, r.moneda)}${r.estadoPago ? ` · ${r.estadoPago}` : ""}${r.fasesTotal ? ` · fases ${r.fasesHechas}/${r.fasesTotal}` : ""}${seguimiento.entrega ? ` · entrega ${seguimiento.entrega.fecha}` : ""}`);
          for (const a of r.alertas) console.log(`    ${a.grave ? "⚠" : "·"} ${a.texto}`);
        }
      }
      console.log(`\nPor cobrar: ${Object.entries(t.porCobrar).map(([m, v]) => dinero(v, m)).join(" + ") || "nada"} (≈ ${dinero(t.porCobrarCOP)})`);
      if (t.danadas.length) console.log(`⚠ Archivos dañados en: ${t.danadas.join(", ")}`);
      break;
    }
    case "horario": {
      const h = puedeEnviar();
      console.log(`${h.puede ? "SÍ" : "NO"} se pueden enviar mensajes comerciales ahora: ${h.motivo}.`);
      if (!h.puede) process.exitCode = 2;
      break;
    }
    case "precios": {
      const ref = leerReferencia(raiz);
      const n = entregados(leerFichas(raiz).fichas);
      console.log(`Referencia del ${ref.fecha} · TRM ${ref.trm.copPorUsd} (${ref.trm.vigencia}) · ${n} entregado(s) → descuento de lanzamiento ${descuentoPara(ref, n)} %`);
      for (const [k, t] of Object.entries(ref.trabajos)) console.log(`- ${k}: mercado ${dinero(t.mercado[0])}–${dinero(t.mercado[1])} · mínimo ${dinero(t.minimo)} · mantenimiento ${dinero(t.mantenimientoMes)}/mes`);
      console.log(`Clientes: ${JSON.stringify(ref.clientes)} · urgente ×${ref.recargoUrgente}`);
      break;
    }
    default:
      console.log(`Órdenes: preguntas · brief [id] campo=valor… · ver <id> · cotizar <id> campo=valor… · propuesta <id> · seguimiento <id> op=… · tablero · precios · horario
Estados de cotización (estado=): ${Object.keys(ESTADOS).join(", ")} · motivoRechazo=precio|otro · moneda=COP|USD… copPorUnidad=
Seguimiento op=: entrega fecha= texto= · entrega-cumplida · pendiente de=yo|cliente texto= · pendiente-listo elemento=<id> · pago valor= fecha= concepto=${Object.keys(CONCEPTOS).join("|")} [texto=] · pago-anular elemento=<id> · nota texto=`);
  }
} catch (error) {
  console.error(error instanceof DatoInvalido ? error.message : error);
  process.exitCode = 1;
}
