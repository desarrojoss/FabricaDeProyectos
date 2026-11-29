// Lanzador de demos. Ver AYUDA.
import { leerCatalogo } from "./src/lib/catalogo.ts";
import { abrirNavegador, arrancar, detener, esperarCarga, finDelLog, situacion, urlLocal } from "./src/lib/lanzador.ts";

const AYUDA = `Uso:
  node demo.mjs <proyecto> [local|prod]   levanta en el PC (por defecto) o abre la versión publicada
  node demo.mjs status                    qué está encendido
  node demo.mjs stop <proyecto|todo>      apaga
  node demo.mjs log <proyecto>            últimas líneas del servidor
Opción: --no-abrir (no abre el navegador)`;

const raiz = import.meta.dirname;
const args = process.argv.slice(2);
const abrir = !args.includes("--no-abrir");
const [primero, segundo] = args.filter((a) => !a.startsWith("--")).map((a) => a.toLowerCase());
const { proyectos, errores } = leerCatalogo(raiz);

function buscar(id) {
  const p = proyectos.find((x) => x.id === id);
  if (!p) throw new Error(`No existe el proyecto "${id ?? ""}". Hay: ${proyectos.map((x) => x.id).join(", ")}`);
  return p;
}

async function status() {
  const filas = await Promise.all(proyectos.map(async (p) => [p, await situacion(raiz, p)]));
  for (const [p, s] of filas) console.log(`${p.id.padEnd(12)} ${s.estado.padEnd(11)} ${s.url ?? ""}`.trimEnd());
}

async function parar(id) {
  for (const p of id === "todo" ? proyectos : [buscar(id)]) {
    if (await detener(raiz, p)) console.log(`${p.nombre}: apagada.`);
    else if (id !== "todo") console.log(`${p.nombre}: ya estaba apagada (la fábrica solo apaga lo que ella enciende).`);
  }
}

async function lanzar(p, modo) {
  if (!p.listaParaCliente) console.log(`⚠ ${p.nombre} NO está lista para mostrar a un cliente. ${p.nota}`);
  else if (p.nota) console.log(`Nota: ${p.nota}`);

  let url = p.urlProduccion;
  if (modo === "prod") {
    const respuesta = await fetch(url, { signal: AbortSignal.timeout(30_000) });
    if (!respuesta.ok) throw new Error(`${url} respondió ${respuesta.status}`);
  } else {
    if (p.variablesFaltantes.length) console.log(`⚠ Sin valor en .env.local: ${p.variablesFaltantes.join(", ")}`);
    if (!p.instalado) console.log("Instalando dependencias (solo la primera vez)...");
    const registro = await arrancar(raiz, p);
    url = urlLocal(registro.puerto);
    if (registro.puerto !== p.puerto) console.log(`⚠ El puerto ${p.puerto} está ocupado por otro programa; uso el ${registro.puerto}.`);
    console.log(`${p.nombre}: cargando en ${url} ...`);
    try {
      await esperarCarga(raiz, p.id, registro);
    } catch (error) {
      await detener(raiz, p);
      throw error;
    }
  }

  console.log(`${p.nombre} lista (${modo}): ${url}`);
  for (const r of p.rutas) console.log(`  ${r.nombre}: ${new URL(r.ruta, url)}`);
  for (const c of p.cuentas) console.log(`  ${c.rol}: ${c.usuario}. ${c.como}`);
  if (modo === "local") console.log("  Ojo: en local usa los mismos datos que la versión publicada.");
  if (abrir) abrirNavegador(url);
}

try {
  if (errores.length) throw new Error(`demos.json tiene errores:\n- ${errores.join("\n- ")}`);
  if (!primero || primero === "ayuda") console.log(AYUDA);
  else if (primero === "status") await status();
  else if (primero === "stop") await parar(segundo);
  else if (primero === "log") console.log(finDelLog(raiz, buscar(segundo).id, 60) || "(sin log)");
  else {
    const modo = segundo ?? "local";
    if (modo !== "local" && modo !== "prod") throw new Error(`Modo "${modo}" no válido: usa local o prod.`);
    await lanzar(buscar(primero), modo);
  }
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
