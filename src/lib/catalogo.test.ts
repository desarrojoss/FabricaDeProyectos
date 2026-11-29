import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { type Demo, seccionEstado, validar, variablesFaltantes } from "./catalogo.ts";

const demos: Demo[] = JSON.parse(readFileSync(new URL("../../demos.json", import.meta.url), "utf8"));

test("demos.json es válido", () => assert.deepEqual(validar(demos), []));

test("validar detecta puerto repetido, puerto de la fábrica y contraseñas", () => {
  const [a] = demos;
  assert.match(validar([a, { ...a, id: "b", carpeta: "B" }]).join(), /puerto repetido/);
  assert.match(validar([{ ...a, puerto: 4000 }]).join(), /puerto no válido/);
  const conClave = { ...a, cuentas: [{ ...a.cuentas[0], password: "x" }] };
  assert.match(validar([conClave]).join(), /contraseñas/);
});

test("seccionEstado corta en el siguiente título de nivel 2", () => {
  assert.equal(seccionEstado("# X\r\n## Estado\r\n- listo\r\n### detalle\r\n## Reglas\r\n- no"), "- listo\n### detalle");
  assert.equal(seccionEstado("# X\n## Reglas"), null);
});

test("variablesFaltantes: ausentes y vacías, sin confundir líneas", () => {
  const ejemplo = "# nota\nA=\nB=ejemplo\nC=\nD=";
  assert.deepEqual(variablesFaltantes(ejemplo, 'A=1\nB=\nC=""\nOTRA=2'), ["B", "C", "D"]);
});
