import assert from "node:assert/strict";
import { join } from "node:path";
import { test } from "node:test";
import { leerCatalogo } from "./catalogo.ts";
import { presentable, vistaCliente } from "./presentacion.ts";
import { hostPermitido } from "./seguridad.ts";

test("solo se atiende con dirección local", () => {
  assert.ok(hostPermitido("localhost:4000"));
  assert.ok(hostPermitido("127.0.0.1:4000"));
  for (const malo of [null, "", "malo.com", "malo.com:4000", "localhost.malo.com:4000", "localhost:4001", "192.168.1.5:4000"])
    assert.equal(hostPermitido(malo), false, String(malo));
});

test("el modo presentación no filtra datos internos y oculta lo que no está listo", () => {
  const { proyectos } = leerCatalogo(join(import.meta.dirname, "..", ".."));
  const visibles = proyectos.filter(presentable);
  assert.ok(visibles.length > 0);
  assert.ok(visibles.every((p) => p.listaParaCliente && p.tipo === "demo"));
  for (const p of visibles) {
    assert.deepEqual(Object.keys(vistaCliente(p)).sort(), ["id", "nombre", "pantallas", "paraQuien", "problema", "publicada", "solucion"]);
    const texto = JSON.stringify(vistaCliente(p));
    for (const interno of [p.repo, p.ruta, p.nota, ...p.cuentas.map((c) => c.usuario)].filter(Boolean))
      assert.ok(!texto.includes(interno), `${p.id} filtra: ${interno}`);
  }
});
