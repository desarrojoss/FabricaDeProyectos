import assert from "node:assert/strict";
import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import {
  DatoInvalido, antecedentes, guardarBrief, guardarCotizacion, idValido, leerFicha, leerFichas, leerReferencia, sugerir,
} from "./clientes.ts";
import { aprender, calcular, convertir, descuentoPara, dinero } from "./precios.ts";
import { propuestaPara } from "./propuesta.ts";
import { TIPOS_CLIENTE, TRABAJOS, type TipoTrabajo, tamanoAlcance } from "./trabajos.ts";

const fabrica = join(import.meta.dirname, "..", "..");
const ref = leerReferencia(fabrica);

/** Fábrica de mentira en una carpeta temporal: las pruebas no tocan los clientes reales. */
function conRaiz(prueba: (raiz: string) => void) {
  const raiz = mkdtempSync(join(tmpdir(), "fabrica-"));
  try {
    cpSync(join(fabrica, "precios"), join(raiz, "precios"), { recursive: true });
    prueba(raiz);
  } finally {
    rmSync(raiz, { recursive: true, force: true });
  }
}

function formulario(campos: Record<string, string | string[]>) {
  const f = new FormData();
  for (const [k, v] of Object.entries(campos)) for (const x of [v].flat()) f.append(k, x);
  return f;
}

const brief = (extra: Record<string, string | string[]> = {}) =>
  formulario({
    tipo: "tienda", tipoCliente: "pequeno", cliente: "Persona De Prueba", negocio: "Café Ñandú & Hijos", pais: "Colombia",
    contacto: "CONTACTO-SECRETO", presupuesto: "PRESUPUESTO-SECRETO", notas: "NOTA-SECRETA",
    problema: "Los pedidos se pierden.", objetivo: "Recibirlos ordenados.",
    "r.productos": "medios", "r.pago": "chat", "r.extras": ["panel", "inventario"],
    ...extra,
  });

const cotizacion = (extra: Record<string, string> = {}) =>
  formulario({
    estado: "borrador", moneda: "COP", copPorUnidad: "", precio: "3000000", mantenimientoMes: "280000",
    semanasDesde: "4", semanasHasta: "6", incluyeAdicional: "Una capacitación extra\n\n", noIncluyeAdicional: "", ...extra,
  });

test("referencia de precios coherente para cada tipo de trabajo y de cliente", () => {
  for (const tipo of Object.keys(TRABAJOS) as TipoTrabajo[]) {
    const t = ref.trabajos[tipo];
    assert.ok(t, tipo);
    assert.ok(t.mercado[0] < t.mercado[1] && t.minimo <= t.mercado[0] && t.semanas[0] < t.semanas[1], tipo);
    assert.ok(t.fuentes.length >= 2 && t.fuentes.every((u) => /^https?:\/\//.test(u)), `${tipo}: fuentes`);
  }
  assert.deepEqual(Object.keys(ref.clientes).sort(), Object.keys(TIPOS_CLIENTE).sort());
});

test("descuento: 30 % al empezar, 20 % tras 3 entregados, 10 % tras 8", () => {
  assert.deepEqual([0, 2, 3, 7, 8, 40].map((n) => descuentoPara(ref, n)), [30, 30, 20, 20, 10, 10]);
});

test("el alcance va de 0 a 1 en todos los formularios", () => {
  for (const [tipo, t] of Object.entries(TRABAJOS)) {
    const extremo = (f: typeof Math.min) =>
      Object.fromEntries(t.preguntas.map((p) => {
        const meta = f(...p.opciones.map((op) => op.puntos));
        if (p.varias) return [p.id, f === Math.max ? p.opciones.map((op) => op.valor) : []];
        return [p.id, [p.opciones.find((op) => op.puntos === meta)!.valor]];
      }));
    assert.equal(tamanoAlcance(tipo as TipoTrabajo, extremo(Math.min)), 0, tipo);
    assert.equal(tamanoAlcance(tipo as TipoTrabajo, extremo(Math.max)), 1, tipo);
  }
});

test("cálculo: mercado, tipo de cliente, urgencia, descuento y precio mínimo", () => {
  const base = { tipo: "web", tipoCliente: "pequeno", urgente: false, alcance: 1, entregados: 0, antecedentes: [] } as const;
  const c = calcular(ref, { ...base, antecedentes: [] });
  assert.equal(c.mercadoCOP, 8_000_000);
  assert.equal(c.sugeridoCOP, 5_600_000);
  assert.equal(calcular(ref, { ...base, antecedentes: [], tipoCliente: "empresa", urgente: true }).sugeridoCOP, 10_100_000);
  const chico = calcular(ref, { ...base, antecedentes: [], tipoCliente: "persona", alcance: 0 });
  assert.equal(chico.aplicoMinimo, false);
  assert.equal(chico.sugeridoCOP, 600_000);
  const conMinimoAlto = { ...ref, trabajos: { ...ref.trabajos, web: { ...ref.trabajos.web, minimo: 900_000 } } };
  const topado = calcular(conMinimoAlto, { ...base, antecedentes: [], alcance: 0 });
  assert.deepEqual([topado.aplicoMinimo, topado.sugeridoCOP], [true, 900_000]);
});

test("aprende de lo aceptado y de los rechazos por precio, sin salirse de los límites", () => {
  const si = (proporcion: number) => ({ tipo: "web", resultado: "aceptada", proporcion }) as const;
  const no = (proporcion: number) => ({ tipo: "web", resultado: "rechazada-precio", proporcion }) as const;
  assert.equal(aprender([si(1.2)], "web").factor, 1, "una sola no basta");
  assert.equal(aprender([si(1.1), si(1.2), si(1.15)], "web").factor, 1.15);
  assert.equal(aprender([si(5), si(5)], "web").factor, 1.3);
  assert.equal(aprender([si(0.1), si(0.1)], "web").factor, 0.7);
  assert.equal(aprender([no(1)], "web").factor, 0.95);
  assert.equal(aprender([si(1.2), si(1.2), no(1.1)], "web").factor, 1.2, "un no por debajo de lo ya aceptado no pesa");
  assert.equal(aprender([si(1.2), si(1.2)], "tienda").factor, 1, "no mezcla tipos de trabajo");
});

test("moneda extranjera: conversión redonda y formato", () => {
  assert.equal(convertir(3_500_000, "COP", 1), 3_500_000);
  assert.equal(convertir(3_500_000, "USD", 3498.46), 1000);
  assert.equal(convertir(100, "USD", 3498.46), 1);
  assert.match(dinero(1500, "USD"), /1\.500 USD$/);
});

test("brief: crea carpeta con id seguro, no pisa a otro cliente y permite editar", () =>
  conRaiz((raiz) => {
    const id = guardarBrief(raiz, brief(), undefined, "2026-11-29");
    assert.equal(id, "cafe-nandu-hijos");
    assert.equal(guardarBrief(raiz, brief()), "cafe-nandu-hijos-2");
    assert.match(readFileSync(join(raiz, "clientes", id, "brief.md"), "utf8"), /Tienda o catálogo[\s\S]*Los pedidos se pierden/);
    guardarBrief(raiz, brief({ problema: "Otro." }), id, "2026-12-01");
    const editado = leerFicha(raiz, id)!.brief;
    assert.deepEqual([editado.problema, editado.creado, editado.actualizado], ["Otro.", "2026-11-29", "2026-12-01"]);
  }));

test("brief: rechaza datos incompletos, respuestas inventadas y rutas fuera de clientes/", () =>
  conRaiz((raiz) => {
    for (const malo of [{ cliente: " " }, { tipo: "constructor" }, { "r.pago": "gratis" }, { "r.productos": [] }, { notas: "x".repeat(3001) }] as Record<string, string | string[]>[])
      assert.throws(() => guardarBrief(raiz, brief(malo)), DatoInvalido, JSON.stringify(malo).slice(0, 60));
    assert.equal(existsSync(join(raiz, "clientes")), false);
    for (const id of ["..", "../precios", "a/b", "A", "", "a..b"]) {
      assert.equal(idValido(id), false, id);
      assert.equal(leerFicha(raiz, id), null);
      assert.throws(() => guardarBrief(raiz, brief(), id), DatoInvalido);
    }
  }));

test("cotización: valida, guarda historial y congela el cálculo cuando ya se envió", () =>
  conRaiz((raiz) => {
    const id = guardarBrief(raiz, brief());
    for (const malo of [{ precio: "" }, { precio: "0" }, { moneda: "PESOS" }, { moneda: "USD" }, { estado: "x" }, { estado: "rechazada" }, { semanasHasta: "1" }] as Record<string, string>[])
      assert.throws(() => guardarCotizacion(raiz, id, cotizacion(malo)), DatoInvalido, JSON.stringify(malo));
    guardarCotizacion(raiz, id, cotizacion(), "2026-11-29");
    const enviada = guardarCotizacion(raiz, id, cotizacion({ estado: "enviada" }), "2026-12-01");
    assert.equal(enviada.historial.length, 2);
    guardarBrief(raiz, brief({ "r.productos": "muchos" }), id);
    const despues = guardarCotizacion(raiz, id, cotizacion({ estado: "aceptada" }), "2026-12-10");
    assert.deepEqual(despues.calculo, enviada.calculo, "el cálculo no cambia tras enviarla");
    assert.equal(despues.fecha, "2026-12-01", "mismo precio: la propuesta conserva su fecha");
    assert.deepEqual(despues.incluyeAdicional, ["Una capacitación extra"]);
  }));

test("de punta a punta: las respuestas guardadas cambian la sugerencia siguiente", () =>
  conRaiz((raiz) => {
    const nuevo = () => leerFicha(raiz, guardarBrief(raiz, brief()))!;
    const antes = sugerir(raiz, nuevo());
    for (let i = 0; i < 3; i++) {
      const id = guardarBrief(raiz, brief());
      guardarCotizacion(raiz, id, cotizacion({ estado: "entregada", precio: String(Math.round(antes.sinAprendizajeCOP * 1.2)) }));
    }
    const despues = sugerir(raiz, nuevo());
    assert.equal(antecedentes(leerFichas(raiz).fichas).length, 3);
    assert.equal(despues.descuento, 20, "con 3 entregados el descuento baja");
    assert.ok(despues.factorAprendido > 1, "aprendió que se puede cobrar más");
    assert.ok(despues.sugeridoCOP > antes.sugeridoCOP);
  }));

test("la propuesta no filtra datos internos y parte el pago en dos que suman el total", () =>
  conRaiz((raiz) => {
    const id = guardarBrief(raiz, brief());
    assert.equal(propuestaPara(leerFicha(raiz, id)!), null, "sin cotización no hay propuesta");
    guardarCotizacion(raiz, id, cotizacion({ moneda: "usd", copPorUnidad: "3498.46", precio: "855", mantenimientoMes: "0" }), "2026-11-29");
    const p = propuestaPara(leerFicha(raiz, id)!)!;
    const texto = JSON.stringify(p);
    for (const interno of ["SECRET", "mercado", "descuento", "calculo", "factor"]) assert.ok(!texto.includes(interno), interno);
    assert.deepEqual([p.total, p.anticipo, p.saldo].map((x) => x.replace(/\D/g, "")), ["855", "428", "427"]);
    assert.equal(p.mantenimiento, null);
    assert.match(p.validaHasta, /14 de diciembre de 2026/);
    assert.ok(p.incluye.includes("Una capacitación extra"));
  }));

test("un archivo dañado no esconde a los demás clientes", () =>
  conRaiz((raiz) => {
    const bueno = guardarBrief(raiz, brief());
    const malo = guardarBrief(raiz, brief());
    writeFileSync(join(raiz, "clientes", malo, "brief.json"), "{roto");
    const { fichas, danadas } = leerFichas(raiz);
    assert.deepEqual([fichas.map((f) => f.id), danadas], [[bueno], [malo]]);
  }));

test("un prospecto recibe su brief en su propia carpeta; un id inventado no", () =>
  conRaiz((raiz) => {
    cpSync(join(fabrica, "precios"), join(raiz, "clientes", "cafe-prospecto"), { recursive: true });
    assert.equal(guardarBrief(raiz, brief(), "cafe-prospecto"), "cafe-prospecto");
    assert.ok(existsSync(join(raiz, "clientes", "cafe-prospecto", "brief.json")));
    assert.throws(() => guardarBrief(raiz, brief(), "no-existe"), DatoInvalido);
    assert.throws(() => guardarBrief(raiz, brief(), "../fuera"), DatoInvalido);
  }));
