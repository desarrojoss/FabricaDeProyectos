import assert from "node:assert/strict";
import { test } from "node:test";
import { festivos, puedeEnviar } from "./horario.ts";

test("festivos de Colombia 2026: los 18 oficiales", () => {
  assert.deepEqual([...festivos(2026)].sort(), [
    "2026-01-01", "2026-01-12", "2026-03-23", "2026-04-02", "2026-04-03", "2026-05-01", "2026-05-18",
    "2026-06-08", "2026-06-15", "2026-06-29", "2026-07-20", "2026-08-07", "2026-08-17", "2026-10-12",
    "2026-11-02", "2026-11-16", "2026-12-08", "2026-12-25",
  ]);
});

test("solo se envía en el horario de la Ley 2300 (hora de Colombia)", () => {
  const en = (t: string) => puedeEnviar(new Date(`${t}-05:00`)).puede;
  assert.equal(en("2026-11-30T07:00:00"), true); // lunes, al abrir
  assert.equal(en("2026-11-30T06:59:00"), false);
  assert.equal(en("2026-11-30T19:00:00"), false);
  assert.equal(en("2026-11-28T14:59:00"), true); // sábado
  assert.equal(en("2026-11-28T15:00:00"), false);
  assert.equal(en("2026-11-29T13:00:00"), false); // domingo
  assert.equal(en("2026-12-08T10:00:00"), false); // festivo
});
