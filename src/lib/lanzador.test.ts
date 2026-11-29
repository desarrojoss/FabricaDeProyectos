import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import type { Proyecto } from "./catalogo.ts";
import { abrirNavegador, detener, elegirPuerto, entornoLimpio, esperarCarga, puertoLibre, situacion } from "./lanzador.ts";

const ocupar = (puerto: number, host: string) =>
  new Promise<ReturnType<typeof createServer>>((ok) => {
    const s = createServer();
    s.listen(puerto, host, () => ok(s));
  });

test("elegirPuerto salta un puerto ocupado, también si solo escucha en todas las interfaces", async () => {
  for (const host of ["127.0.0.1", "0.0.0.0"]) {
    const s = await ocupar(0, host);
    const { port } = s.address() as { port: number };
    assert.equal(await puertoLibre(port), false);
    assert.notEqual(await elegirPuerto(port), port);
    s.close();
  }
});

test("un registro con un PID ajeno no se considera nuestro y detener no mata nada", async () => {
  const raiz = mkdtempSync(join(tmpdir(), "fabrica-"));
  try {
    mkdirSync(join(raiz, ".demos"));
    const registro = join(raiz, ".demos", "x.json");
    const p = { id: "x", ruta: join(raiz, "NoEs") } as Proyecto;
    // el PID de esta misma prueba: está vivo, pero no es la demo
    writeFileSync(registro, JSON.stringify({ pid: process.pid, puerto: 4999, inicio: "" }));
    assert.equal(await detener(raiz, p), false);
    assert.equal(existsSync(registro), false);
    writeFileSync(registro, "basura");
    assert.deepEqual(await situacion(raiz, p), { estado: "apagada" });
  } finally {
    rmSync(raiz, { recursive: true, force: true });
  }
});

test("las demos no heredan la configuración del proceso padre", () => {
  const limpio = entornoLimpio({ PATH: "p", NODE_ENV: "production", PORT: "4000", __NEXT_X: "1", NEXT_RUNTIME: "n", TURBOPACK: "1" });
  assert.deepEqual(Object.keys(limpio), ["PATH"]);
});

test("abrirNavegador rechaza lo que no sea http", () => {
  assert.throws(() => abrirNavegador("file:///c:/x"), /no válida/);
});

test("si el servidor muere al arrancar, avisa enseguida", async () => {
  const registro = { pid: 2 ** 30, puerto: 4999, inicio: "" };
  await assert.rejects(esperarCarga(tmpdir(), "no-hay-log", registro, 5), /se cerró al arrancar/);
});
