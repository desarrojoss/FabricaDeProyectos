import assert from "node:assert/strict";
import { test } from "node:test";
import { imagenValida } from "./imagenes.ts";

test("solo acepta imágenes de nuestra cuenta y carpeta", () => {
  const buena = "https://res.cloudinary.com/micuenta/image/upload/v1/tienda/foto.jpg";
  assert.ok(imagenValida(buena, "micuenta", "tienda"));
  for (const mala of [
    buena.replace("micuenta", "otra"),
    buena.replace("/tienda/", "/ajena/"),
    buena.replace("res.cloudinary.com", "res.cloudinary.com.malo.com"),
    buena.replace("https:", "http:"),
    "no es una url",
  ])
    assert.equal(imagenValida(mala, "micuenta", "tienda"), false, mala);
  assert.equal(imagenValida(buena, "", "tienda"), false);
});
