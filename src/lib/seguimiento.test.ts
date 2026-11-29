import assert from "node:assert/strict";
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { DatoInvalido, guardarBrief, guardarCotizacion, leerFicha } from "./clientes.ts";
import { documentos } from "./generador.ts";
import { cambiar, fasesDelSpec, historia, leerAvance, leerSeguimiento, leerTablero, resumir, vendidoDelSpec } from "./seguimiento.ts";

const fabrica = join(import.meta.dirname, "..", "..");
const HOY = "2026-12-10";

function conRaiz(prueba: (raiz: string, proyectos: string) => void) {
  const proyectos = mkdtempSync(join(tmpdir(), "tablero-"));
  const raiz = join(proyectos, "FabricaDeProyectos");
  try {
    cpSync(join(fabrica, "precios"), join(raiz, "precios"), { recursive: true });
    prueba(raiz, proyectos);
  } finally {
    rmSync(proyectos, { recursive: true, force: true });
  }
}

const formulario = (campos: Record<string, string>) => {
  const f = new FormData();
  for (const [k, v] of Object.entries(campos)) f.append(k, v);
  return f;
};

const cotizar = (raiz: string, id: string, estado: string, extra: Record<string, string> = {}, hoy = "2026-12-01") =>
  guardarCotizacion(raiz, id, formulario({
    estado, motivoRechazo: "otro", moneda: "COP", precio: "1000001", mantenimientoMes: "0", semanasDesde: "2", semanasHasta: "3", ...extra,
  }), hoy);

function cliente(raiz: string, estado = "aceptada", extra: Record<string, string> = {}) {
  const id = guardarBrief(raiz, formulario({
    tipo: "web", tipoCliente: "pequeno", cliente: "Ficticia", negocio: "Negocio de prueba", pais: "Colombia",
    problema: "p", objetivo: "o", "r.tamano": "una", "r.contenido": "yo",
  }), undefined, "2026-12-01");
  cotizar(raiz, id, estado, extra);
  return id;
}

const pago = (raiz: string, id: string, valor: string, extra: Record<string, string> = {}) =>
  cambiar(raiz, id, formulario({ op: "pago", concepto: "proyecto", valor, fecha: "2026-12-05", ...extra }), HOY);

const ver = (raiz: string, id: string, hoy = HOY) => resumir(leerFicha(raiz, id)!, leerSeguimiento(raiz, id), null, hoy);
const alertas = (raiz: string, id: string, hoy = HOY) => ver(raiz, id, hoy).alertas.map((a) => a.texto).join(" | ");

test("lee las fases y lo vendido del SPEC que genera la fábrica, marcadas o no", () =>
  conRaiz((raiz) => {
    const spec = documentos(leerFicha(raiz, cliente(raiz))!, "Prueba", [])["SPEC.md"];
    const fases = fasesDelSpec(spec);
    assert.equal(fases[0].texto, "0. Base y cuentas");
    assert.ok(fases.length >= 4 && fases.every((f) => !f.hecha));
    assert.ok(vendidoDelSpec(spec).length >= 1);
    const marcado = spec.replace("- [ ] **0.", "- [x] **0.").replace(/\n/g, "\r\n");
    assert.deepEqual(fasesDelSpec(marcado).map((f) => f.hecha).slice(0, 2), [true, false]);
    assert.equal(fasesDelSpec(marcado).length, fases.length);
  }));

test("pagos: anticipo, saldo y estado; no deja pasarse del precio", () =>
  conRaiz((raiz) => {
    const id = cliente(raiz);
    assert.equal(ver(raiz, id).estadoPago, "Sin pagos");
    assert.match(alertas(raiz, id), /no empieces sin él/);
    pago(raiz, id, "200000");
    assert.equal(ver(raiz, id).estadoPago, "Anticipo incompleto");
    pago(raiz, id, "300001");
    assert.deepEqual([ver(raiz, id).estadoPago, ver(raiz, id).saldo], ["Anticipo recibido", 500000]);
    assert.doesNotMatch(alertas(raiz, id), /anticipo/);
    assert.throws(() => pago(raiz, id, "500001"), /Supera lo que falta/);
    pago(raiz, id, "90000", { concepto: "mantenimiento" });
    assert.equal(ver(raiz, id).saldo, 500000, "el mantenimiento no descuenta del proyecto");
    pago(raiz, id, "500000");
    assert.deepEqual([ver(raiz, id).estadoPago, ver(raiz, id).porCobrar], ["Pagado", 0]);
  }));

test("anular un pago no lo borra: queda en la historia y vuelve el saldo", () =>
  conRaiz((raiz) => {
    const id = cliente(raiz);
    pago(raiz, id, "500001");
    const elemento = leerSeguimiento(raiz, id).pagos[0].id;
    cambiar(raiz, id, formulario({ op: "pago-anular", elemento }), HOY);
    assert.equal(ver(raiz, id).pagado, 0);
    assert.equal(leerSeguimiento(raiz, id).pagos.length, 1);
    assert.throws(() => cambiar(raiz, id, formulario({ op: "pago-anular", elemento }), HOY), /ya estaba anulado/);
    const textos = historia(leerFicha(raiz, id)!, leerSeguimiento(raiz, id), null).map((m) => m.texto).join(" ");
    assert.match(textos, /Anulado\./);
    assert.match(textos, /Se anuló el pago/);
  }));

test("rechaza datos malos sin guardar nada", () =>
  conRaiz((raiz) => {
    const id = cliente(raiz);
    const malos: Record<string, string>[] = [
      { op: "pago", concepto: "proyecto", valor: "-5", fecha: "2026-12-05" },
      { op: "pago", concepto: "proyecto", valor: "abc", fecha: "2026-12-05" },
      { op: "pago", concepto: "x", valor: "5", fecha: "2026-12-05" },
      { op: "pago", concepto: "proyecto", valor: "5", fecha: "2026-12-11" },
      { op: "pago", concepto: "proyecto", valor: "5", fecha: "2026-02-30" },
      { op: "entrega", fecha: "mañana", texto: "algo" },
      { op: "entrega", fecha: "2026-12-20", texto: "" },
      { op: "entrega-cumplida" },
      { op: "pendiente", texto: "x", de: "otro" },
      { op: "pendiente-listo", elemento: "no" },
      { op: "nota", texto: "x".repeat(1001) },
      { op: "borrar-todo" },
    ];
    for (const m of malos) assert.throws(() => cambiar(raiz, id, formulario(m), HOY), DatoInvalido, JSON.stringify(m).slice(0, 70));
    assert.deepEqual(leerSeguimiento(raiz, id).pagos, []);
    assert.throws(() => cambiar(raiz, "../x", formulario({ op: "nota", texto: "a" })), DatoInvalido);
    assert.throws(() => pago(raiz, cliente(raiz, "enviada"), "5"), /Aceptada/);
  }));

test("con pagos registrados no se puede cambiar la moneda de la cotización", () =>
  conRaiz((raiz) => {
    const id = cliente(raiz);
    cotizar(raiz, id, "aceptada", { moneda: "USD", copPorUnidad: "3500", precio: "300" });
    cotizar(raiz, id, "aceptada");
    pago(raiz, id, "100000");
    assert.throws(() => cotizar(raiz, id, "aceptada", { moneda: "USD", copPorUnidad: "3500", precio: "300" }), /ya hay pagos/);
    cambiar(raiz, id, formulario({ op: "pago-anular", elemento: leerSeguimiento(raiz, id).pagos[0].id }), HOY);
    cotizar(raiz, id, "aceptada", { moneda: "USD", copPorUnidad: "3500", precio: "300" });
  }));

test("alertas de entrega, propuesta enviada y saldo de lo entregado", () =>
  conRaiz((raiz) => {
    const id = cliente(raiz);
    cambiar(raiz, id, formulario({ op: "entrega", fecha: "2026-12-12", texto: "Diseño" }), HOY);
    assert.match(alertas(raiz, id), /Entrega en 2 día/);
    assert.match(alertas(raiz, id, "2026-12-12"), /Entrega HOY/);
    assert.match(alertas(raiz, id, "2026-12-15"), /atrasada 3 día/);
    cambiar(raiz, id, formulario({ op: "entrega-cumplida" }), HOY);
    assert.match(alertas(raiz, id), /No tiene próxima entrega/);

    const enviada = cliente(raiz, "enviada");
    assert.equal(alertas(raiz, enviada, "2026-12-03"), "");
    assert.match(alertas(raiz, enviada, "2026-12-08"), /7 días sin respuesta/);
    assert.match(alertas(raiz, enviada, "2026-12-20"), /venció/);

    assert.match(alertas(raiz, cliente(raiz, "entregada")), /saldo pendiente/);
    assert.equal(alertas(raiz, cliente(raiz, "rechazada")), "");
  }));

test("el avance se lee en vivo del proyecto", () =>
  conRaiz((raiz, proyectos) => {
    const id = cliente(raiz);
    pago(raiz, id, "500001");
    const registro = { carpeta: "Demo", modulos: [], creado: "2026-12-02", repo: null, repoCreado: false };
    assert.equal(leerAvance(raiz, registro)!.existe, false);
    mkdirSync(join(proyectos, "Demo"));
    writeFileSync(join(proyectos, "Demo", "SPEC.md"), "## Fases\n- [x] **0. Base**: a\n- [ ] **1. Páginas**: b\n");
    writeFileSync(join(proyectos, "Demo", "CLAUDE.md"), "## Estado\n- va bien\n");
    const resumen = () => resumir(leerFicha(raiz, id)!, leerSeguimiento(raiz, id), leerAvance(raiz, registro), HOY);
    assert.deepEqual([resumen().faseActual, resumen().fasesHechas, resumen().fasesTotal], ["1. Páginas", 1, 2]);
    assert.equal(leerAvance(raiz, registro)!.estado, "- va bien");
    writeFileSync(join(proyectos, "Demo", "SPEC.md"), "## Fases\n- [x] **0. Base**: a\n- [x] **1. Páginas**: b\n");
    assert.match(resumen().alertas.map((a) => a.texto).join(), /marca la cotización como «Entregada»/);
  }));

test("avisa si se marca como entregado con fases o cosas vendidas sin cerrar", () =>
  conRaiz((raiz) => {
    const ficha = leerFicha(raiz, cliente(raiz, "entregada"))!;
    const avance = (hechas: boolean[], vendido: boolean[]) => ({
      carpeta: "Demo", existe: true, repo: null, creado: HOY, estado: null,
      fases: hechas.map((hecha) => ({ hecha, texto: "f" })),
      vendido: vendido.map((hecha) => ({ hecha, texto: "v" })),
    });
    const textos = (a: ReturnType<typeof avance>) => resumir(ficha, leerSeguimiento(raiz, ficha.id), a, HOY).alertas.map((x) => x.texto).join(" | ");
    assert.match(textos(avance([true, false], [false, false])), /1 fase\(s\) y 2 punto\(s\)/);
    assert.match(textos(avance([true], [false])), /0 fase\(s\) y 1 punto/);
    assert.doesNotMatch(textos(avance([true, true], [true])), /sin marcar/);
  }));

test("tablero: suma lo que falta por cobrar por moneda y pone primero lo grave", () =>
  conRaiz((raiz) => {
    const alDia = cliente(raiz);
    pago(raiz, alDia, "500001");
    cambiar(raiz, alDia, formulario({ op: "entrega", fecha: "2026-12-30", texto: "x" }), HOY);
    const enDolares = cliente(raiz, "aceptada", { moneda: "USD", copPorUnidad: "3500", precio: "300" });
    cliente(raiz, "enviada");
    const { filas, porCobrar, porCobrarCOP, danadas } = leerTablero(raiz, HOY);
    assert.deepEqual(porCobrar, { COP: 500000, USD: 300 });
    assert.equal(porCobrarCOP, 500000 + 300 * 3500);
    assert.equal(filas[0].ficha.id, enDolares);
    assert.deepEqual(danadas, []);
  }));

test("un seguimiento dañado no se sobrescribe y no esconde a los demás", () =>
  conRaiz((raiz) => {
    const bueno = cliente(raiz);
    const malo = cliente(raiz);
    const archivo = join(raiz, "clientes", malo, "seguimiento.json");
    writeFileSync(archivo, "{pagos rotos");
    assert.throws(() => cambiar(raiz, malo, formulario({ op: "nota", texto: "a" }), HOY));
    assert.equal(readFileSync(archivo, "utf8"), "{pagos rotos");
    const { filas, danadas } = leerTablero(raiz, HOY);
    assert.deepEqual([filas.map((f) => f.ficha.id), danadas], [[bueno], [malo]]);
  }));
