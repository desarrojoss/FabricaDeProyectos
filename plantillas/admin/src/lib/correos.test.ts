import assert from "node:assert/strict";
import { test } from "node:test";
import { permitido } from "./correos.ts";

test("solo entran los correos de la lista", () => {
  const lista = " Dueno@ejemplo.com, socio@ejemplo.com ";
  assert.ok(permitido("dueno@ejemplo.com", lista));
  assert.ok(permitido("SOCIO@ejemplo.com", lista));
  assert.equal(permitido("otro@ejemplo.com", lista), false);
  assert.equal(permitido(undefined, lista), false);
  assert.equal(permitido("", ""), false);
});
