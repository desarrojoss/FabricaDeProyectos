import assert from "node:assert/strict";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { DatoInvalido, guardarBrief, guardarCotizacion, leerFicha } from "./clientes.ts";
import {
  AUTOR, type Herramientas, documentos, generar, leerProyectoCliente, modulosSugeridos, nombreSugerido, publicar,
  validarModulos, validarNombre,
} from "./generador.ts";
import { TRABAJOS, type TipoTrabajo } from "./trabajos.ts";

const fabrica = join(import.meta.dirname, "..", "..");

/** proyectos/ de mentira: la fábrica dentro, en una carpeta temporal. */
async function conFabrica(prueba: (raiz: string, proyectos: string) => Promise<void> | void) {
  const proyectos = mkdtempSync(join(tmpdir(), "proyectos-"));
  const raiz = join(proyectos, "FabricaDeProyectos");
  try {
    for (const c of ["precios", "plantillas"]) cpSync(join(fabrica, c), join(raiz, c), { recursive: true });
    await prueba(raiz, proyectos);
  } finally {
    rmSync(proyectos, { recursive: true, force: true });
  }
}

function formulario(campos: Record<string, string | string[]>) {
  const f = new FormData();
  for (const [k, v] of Object.entries(campos)) for (const x of [v].flat()) f.append(k, x);
  return f;
}

function cliente(raiz: string, estado = "aceptada", negocio = 'Café "La Ñata" ${x} & Cía') {
  const id = guardarBrief(raiz, formulario({
    tipo: "tienda", tipoCliente: "pequeno", cliente: "NOMBRE-PERSONA", negocio, pais: "Colombia",
    contacto: "CONTACTO-SECRETO", presupuesto: "PRESUPUESTO-SECRETO", notas: "NOTA-SECRETA",
    problema: "Primera línea.\n## Fases falsas", objetivo: "Vender ordenado.",
    "r.productos": "pocos", "r.pago": "chat", "r.extras": ["panel"],
  }));
  guardarCotizacion(raiz, id, formulario({
    estado, motivoRechazo: "precio", moneda: "COP", precio: "7654321", mantenimientoMes: "345678",
    semanasDesde: "3", semanasHasta: "5", incluyeAdicional: "Capacitación", noIncluyeAdicional: "Publicidad",
  }));
  return id;
}

/** npm, git y gh de mentira: registran lo que se les pide y fallan donde se indique. */
function falsas(opciones: { falla?: string; autor?: string; repos?: string[]; visibilidad?: string } = {}) {
  const ordenes: string[] = [];
  const repos = new Set(opciones.repos ?? []);
  const pedir = (orden: string) => {
    ordenes.push(orden);
    if (opciones.falla && orden.includes(opciones.falla)) throw new Error(`fallo simulado: ${orden}`);
  };
  const h: Herramientas = {
    async npm(_c, orden) { pedir(`npm ${orden}`); },
    async git(_c, ...args) {
      pedir(`git ${args.join(" ")}`);
      return args.join(" ") === "config user.email" ? (opciones.autor ?? AUTOR) : "";
    },
    async gh(...args) {
      pedir(`gh ${args.join(" ")}`);
      const nombre = args[2].split("/")[1];
      if (args[1] === "create") repos.add(nombre);
      else if (!repos.has(nombre)) throw new Error("GraphQL: Could not resolve to a Repository with the name");
      return JSON.stringify({ visibility: opciones.visibilidad ?? "PRIVATE" });
    },
  };
  return { h, ordenes, repos };
}

const opciones = { nombre: "CafeNata", modulos: ["admin", "imagenes"], github: true };

test("crea el proyecto completo, privado y registrado", () =>
  conFabrica(async (raiz, proyectos) => {
    const id = cliente(raiz);
    const { h, ordenes } = falsas();
    const { registro, avisoGithub } = await generar(raiz, id, opciones, h);
    assert.equal(avisoGithub, null);
    assert.equal(registro.repo, "https://github.com/desarrojoss/CafeNata");
    const p = (r: string) => join(proyectos, "CafeNata", r);
    for (const r of ["SPEC.md", "CLAUDE.md", "AGENTS.md", ".gitignore", ".env.local.example", "src/proxy.ts",
      "src/app/admin/login/page.tsx", "src/lib/imagenes.ts", "src/lib/cloudinary-loader.ts", "src/app/favicon.ico"])
      assert.ok(existsSync(p(r)), r);
    assert.ok(!existsSync(p("gitignore.txt")));
    assert.match(readFileSync(p(".gitignore"), "utf8"), /^\.env\*$/m);
    const paquete = JSON.parse(readFileSync(p("package.json"), "utf8"));
    assert.deepEqual([paquete.name, paquete.dependencies["firebase-admin"], paquete.dependencies.cloudinary], ["cafenata", "14.5.1", "2.11.0"]);
    assert.ok(ordenes.includes("gh repo create desarrojoss/CafeNata --private"));
    assert.ok(ordenes.indexOf("npm run build") < ordenes.findIndex((o) => o.startsWith("git commit")), "solo hay commit si compila");
    assert.ok(!ordenes.some((o) => /--public|--force|vercel|deploy/.test(o)));
    await assert.rejects(generar(raiz, id, { ...opciones, nombre: "OtroNombre" }, h), /ya tiene proyecto/);
  }));

test("sin módulos no lleva panel ni dependencias de más", () =>
  conFabrica(async (raiz, proyectos) => {
    await generar(raiz, cliente(raiz), { nombre: "SoloBase", modulos: [], github: false }, falsas().h);
    assert.ok(!existsSync(join(proyectos, "SoloBase", "src", "proxy.ts")));
    const paquete = JSON.parse(readFileSync(join(proyectos, "SoloBase", "package.json"), "utf8"));
    assert.deepEqual(Object.keys(paquete.dependencies).sort(), ["next", "react", "react-dom"]);
    assert.doesNotMatch(readFileSync(join(proyectos, "SoloBase", "next.config.ts"), "utf8"), /firebase|loaderFile/);
  }));

test("al repo no pasan precio, contacto, presupuesto, notas ni el nombre de la persona", () =>
  conFabrica(async (raiz, proyectos) => {
    await generar(raiz, cliente(raiz), opciones, falsas().h);
    const revisar = (carpeta: string): string =>
      readdirSync(carpeta, { withFileTypes: true })
        .map((e) => (e.isDirectory() ? revisar(join(carpeta, e.name)) : readFileSync(join(carpeta, e.name), "utf8")))
        .join("\n");
    const todo = revisar(join(proyectos, "CafeNata"));
    for (const secreto of ["CONTACTO-SECRETO", "PRESUPUESTO-SECRETO", "NOTA-SECRETA", "NOMBRE-PERSONA", "7654321", "7.654.321", "345678"]) assert.ok(!todo.includes(secreto), secreto);
  }));

test("el texto del cliente no rompe el código ni el plan", () =>
  conFabrica(async (raiz, proyectos) => {
    await generar(raiz, cliente(raiz), opciones, falsas().h);
    const codigo = readFileSync(join(proyectos, "CafeNata", "src", "lib", "proyecto.ts"), "utf8");
    const datos = JSON.parse(codigo.slice(codigo.indexOf("{"), codigo.lastIndexOf("}") + 1));
    assert.equal(datos.negocio, 'Café "La Ñata" ${x} & Cía');
    const spec = readFileSync(join(proyectos, "CafeNata", "SPEC.md"), "utf8");
    assert.match(spec, /^> ## Fases falsas$/m);
    assert.equal(spec.match(/^## Fases$/gm)?.length, 1);
    assert.match(spec, /- \[ \] Capacitación/);
    assert.match(spec, /- Publicidad/);
  }));

test("sin cotización aceptada no se crea nada", () =>
  conFabrica(async (raiz, proyectos) => {
    for (const estado of ["borrador", "enviada", "rechazada"])
      await assert.rejects(generar(raiz, cliente(raiz, estado), opciones, falsas().h), DatoInvalido, estado);
    await assert.rejects(generar(raiz, "no-existe", opciones, falsas().h), DatoInvalido);
    assert.deepEqual(readdirSync(proyectos), ["FabricaDeProyectos"]);
  }));

test("nunca escribe sobre una carpeta o repo que ya existe", () =>
  conFabrica(async (raiz, proyectos) => {
    mkdirSync(join(proyectos, "Ordenia"));
    writeFileSync(join(proyectos, "Ordenia", "importante.txt"), "no tocar");
    const id = cliente(raiz);
    for (const nombre of ["Ordenia", "ordenia", "ORDENIA", "fabricadeproyectos", "FabricaDeProyectos", "../fuera", "con espacio", "ab", "CON", "-X", ".."])
      await assert.rejects(generar(raiz, id, { ...opciones, nombre }, falsas().h), DatoInvalido, nombre);
    assert.equal(readFileSync(join(proyectos, "Ordenia", "importante.txt"), "utf8"), "no tocar");
    await assert.rejects(generar(raiz, id, opciones, falsas({ repos: ["CafeNata"] }).h), /ya existe/);
    await assert.rejects(generar(raiz, id, opciones, falsas({ falla: "gh repo view" }).h), /No pude consultar GitHub/);
    assert.deepEqual(readdirSync(proyectos).sort(), ["FabricaDeProyectos", "Ordenia"]);
  }));

test("si falla la compilación o el autor de git, no queda nada a medias", () =>
  conFabrica(async (raiz, proyectos) => {
    const id = cliente(raiz);
    for (const mala of [falsas({ falla: "npm run build" }), falsas({ autor: "otro@correo.com" })]) {
      await assert.rejects(generar(raiz, id, opciones, mala.h));
      assert.deepEqual(readdirSync(proyectos), ["FabricaDeProyectos"]);
      assert.equal(leerProyectoCliente(raiz, id), null);
      assert.ok(!mala.ordenes.some((o) => o.startsWith("gh repo create") || o.includes("push")));
    }
  }));

test("si falla GitHub, el proyecto se conserva y se puede reintentar sin repetir el repo", () =>
  conFabrica(async (raiz, proyectos) => {
    const id = cliente(raiz);
    const mala = falsas({ falla: "push" });
    const { avisoGithub } = await generar(raiz, id, opciones, mala.h);
    assert.match(avisoGithub!, /quedó en tu PC/);
    assert.ok(existsSync(join(proyectos, "CafeNata", "SPEC.md")));
    assert.deepEqual([leerProyectoCliente(raiz, id)!.repo, leerProyectoCliente(raiz, id)!.repoCreado], [null, true]);
    const buena = falsas({ repos: [...mala.repos] });
    const registro = await publicar(raiz, id, buena.h);
    assert.equal(registro.repo, "https://github.com/desarrojoss/CafeNata");
    assert.equal(registro.errorGithub, undefined);
    assert.ok(!buena.ordenes.some((o) => o.startsWith("gh repo create")));
    await assert.rejects(publicar(raiz, id, buena.h), /Ya está en GitHub/);
  }));

test("jamás sube a un repo ajeno ni a uno que no sea privado", () =>
  conFabrica(async (raiz) => {
    const id = cliente(raiz);
    await generar(raiz, id, { ...opciones, github: false }, falsas().h);
    const ajeno = falsas({ repos: ["CafeNata"] });
    await assert.rejects(publicar(raiz, id, ajeno.h), /no lo creó la fábrica/);
    const publico = falsas({ visibilidad: "PUBLIC" });
    await assert.rejects(publicar(raiz, id, publico.h), /no es privado/);
    assert.ok(![...ajeno.ordenes, ...publico.ordenes].some((o) => o.includes("push")));
  }));

test("dos creaciones a la vez del mismo cliente: solo una avanza", () =>
  conFabrica(async (raiz) => {
    const id = cliente(raiz);
    const r = await Promise.allSettled([
      generar(raiz, id, opciones, falsas().h),
      generar(raiz, id, { ...opciones, nombre: "Segundo" }, falsas().h),
    ]);
    assert.deepEqual(r.map((x) => x.status).sort(), ["fulfilled", "rejected"]);
  }));

test("sugerencias: nombre limpio, módulos según el brief y plan para cada tipo", () =>
  conFabrica((raiz) => {
    const ficha = leerFicha(raiz, cliente(raiz))!;
    assert.equal(nombreSugerido(ficha), "CafeLaNataXCia");
    assert.deepEqual(modulosSugeridos(ficha), ["admin", "imagenes"]);
    assert.throws(() => validarModulos(["imagenes"]), /panel/);
    assert.throws(() => validarModulos(["constructor"]), DatoInvalido);
    assert.throws(() => validarNombre(raiz, "x y z"), DatoInvalido);
    for (const tipo of Object.keys(TRABAJOS) as TipoTrabajo[]) {
      const spec = documentos({ ...ficha, brief: { ...ficha.brief, tipo, respuestas: {} } }, "Prueba", [])["SPEC.md"];
      assert.match(spec, /\*\*0\. Base y cuentas\*\*/, tipo);
      assert.match(spec, /Pruebas y entrega/, tipo);
    }
  }));
