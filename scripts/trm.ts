// npm run trm → actualiza el dólar (TRM oficial, datos.gov.co) en precios/referencia.json
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const ruta = join(import.meta.dirname, "..", "precios", "referencia.json");
const texto = readFileSync(ruta, "utf8");
const ref = JSON.parse(texto);
const url = `${ref.trm.fuente}?$order=vigenciadesde%20DESC&$limit=1`;

const respuesta = await fetch(url, { signal: AbortSignal.timeout(30_000) });
if (!respuesta.ok) throw new Error(`datos.gov.co respondió ${respuesta.status}`);
const [dato] = (await respuesta.json()) as { valor: string; vigenciadesde: string }[];
const valor = Number(dato?.valor);
// un dato absurdo no debe dañar las cotizaciones en dólares
if (!(valor > 1000 && valor < 20000)) throw new Error(`TRM inesperada: ${dato?.valor}`);

const linea = JSON.stringify({ copPorUsd: valor, vigencia: dato.vigenciadesde.slice(0, 10), fuente: ref.trm.fuente })
  .replace(/^\{/, "{ ").replace(/\}$/, " }").replaceAll(',"', ', "').replaceAll('":', '": ');
writeFileSync(ruta, texto.replace(/"trm": \{[^}]*\}/, `"trm": ${linea}`));
console.log(`TRM: $${valor} COP por USD (vigente desde ${dato.vigenciadesde.slice(0, 10)})`);
