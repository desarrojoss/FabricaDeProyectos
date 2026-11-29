// npm run catalogo            → foto actual de todos los proyectos
// npm run catalogo -- ordenia → detalle de uno (rutas, cuentas, estado)
// npm run catalogo -- --json
import { join } from "node:path";
import { leerCatalogo, leerMarca } from "../src/lib/catalogo.ts";

const raiz = join(import.meta.dirname, "..");
const args = process.argv.slice(2);
const id = args.find((a) => !a.startsWith("--"))?.toLowerCase();
const { proyectos, errores, avisos } = leerCatalogo(raiz);
const sinLeer = Object.entries(leerMarca(raiz)).filter(([, v]) => v === null).map(([k]) => k);
if (sinLeer.length) avisos.push(`No pude leer de la raíz de DesarroJoss: ${sinLeer.join(", ")}`);

const elegidos = id ? proyectos.filter((p) => p.id === id) : proyectos;
if (!elegidos.length) errores.push(`No existe el proyecto "${id}". Hay: ${proyectos.map((p) => p.id).join(", ")}`);

if (args.includes("--json")) {
  console.log(JSON.stringify({ proyectos: elegidos, errores, avisos }, null, 2));
} else {
  for (const p of elegidos) {
    console.log(`\n${p.nombre} [${p.id}] · ${p.listaParaCliente ? "lista para mostrar" : "NO lista para clientes"}`);
    console.log(`  Problema:   ${p.problema}`);
    console.log(`  Para quién: ${p.paraQuien}`);
    console.log(`  Producción: ${p.urlProduccion}`);
    console.log(`  Local:      puerto ${p.puerto} · ${p.instalado ? "instalado" : "sin instalar"} · ${p.stack.join(", ")}`);
    if (p.ultimoCommit) console.log(`  Último:     ${p.ultimoCommit.fecha} ${p.ultimoCommit.mensaje}`);
    if (p.nota) console.log(`  Nota:       ${p.nota}`);
    if (id) {
      console.log(`  Solución:   ${p.solucion}`);
      for (const r of p.rutas) console.log(`  Ruta:       ${r.nombre}: ${r.ruta}`);
      for (const c of p.cuentas) console.log(`  Cuenta:     ${c.rol}: ${c.usuario}. ${c.como}`);
      console.log(`  Documentos: ${p.documentos.join(", ")}`);
      console.log(`\n--- Estado según su CLAUDE.md ---\n${p.estado ?? "(sin sección Estado)"}`);
    }
  }
  if (!id && avisos.length) console.log(`\nAvisos:\n- ${avisos.join("\n- ")}`);
}
if (errores.length) {
  console.error(`\nErrores:\n- ${errores.join("\n- ")}`);
  process.exitCode = 1;
}
