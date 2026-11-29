import assert from "node:assert/strict";
import { test } from "node:test";
import { PROYECTO } from "./proyecto.ts";

test("el proyecto tiene nombre", () => {
  assert.ok(PROYECTO.nombre);
  assert.ok(PROYECTO.negocio);
});
