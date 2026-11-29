// Levanta, detiene y consulta las demos en local. Lo usan demo.mjs y (fase 3) el panel.
// ponytail: solo Windows (PowerShell, taskkill, rundll32); es el único PC donde corre la fábrica.
import { execFile, execFileSync, spawn } from "node:child_process";
import { closeSync, existsSync, mkdirSync, openSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { connect, createServer } from "node:net";
import { join } from "node:path";
import { promisify } from "node:util";
import type { Proyecto } from "./catalogo.ts";

export type Registro = { pid: number; puerto: number; inicio: string };
export type Situacion =
  | { estado: "apagada" }
  | ({ estado: "arrancando" | "encendida"; url: string } & Registro);

const ejecutar = promisify(execFile);
const carpeta = (raiz: string) => join(raiz, ".demos");
const archivo = (raiz: string, id: string) => join(carpeta(raiz), `${id}.json`);
export const rutaLog = (raiz: string, id: string) => join(carpeta(raiz), `${id}.log`);
export const urlLocal = (puerto: number) => `http://localhost:${puerto}`;

function conecta(puerto: number, host: string): Promise<boolean> {
  return new Promise((resolver) => {
    const socket = connect({ port: puerto, host });
    const fin = (ok: boolean) => {
      socket.destroy();
      resolver(ok);
    };
    socket.setTimeout(700, () => fin(false));
    socket.once("connect", () => fin(true));
    socket.once("error", () => fin(false));
  });
}

/** Libre = nadie contesta (IPv4 ni IPv6) y además se puede abrir. */
export async function puertoLibre(puerto: number): Promise<boolean> {
  if ((await conecta(puerto, "127.0.0.1")) || (await conecta(puerto, "::1"))) return false;
  return new Promise((resolver) => {
    const servidor = createServer();
    servidor.once("error", () => resolver(false));
    servidor.listen(puerto, "127.0.0.1", () => servidor.close(() => resolver(true)));
  });
}

/** El puerto del catálogo; si otro programa lo ocupa, prueba +100, +200... */
export async function elegirPuerto(preferido: number): Promise<number> {
  for (let puerto = preferido; puerto < preferido + 1000; puerto += 100)
    if (await puertoLibre(puerto)) return puerto;
  throw new Error(`No hay puerto libre a partir del ${preferido}`);
}

/**
 * ¿El PID guardado sigue siendo NUESTRA demo? Tras reiniciar el PC, Windows puede dar
 * ese número a otro programa, así que se compara la línea de comandos.
 */
async function esNuestro(pid: number, rutaProyecto: string): Promise<boolean> {
  if (!Number.isInteger(pid) || pid <= 0) return false;
  try {
    const { stdout } = await ejecutar(
      "powershell.exe",
      ["-NoProfile", "-Command", `(Get-CimInstance Win32_Process -Filter 'ProcessId=${pid}').CommandLine`],
      { windowsHide: true },
    );
    return stdout.toLowerCase().includes(join(rutaProyecto, "node_modules").toLowerCase());
  } catch {
    return false;
  }
}

export async function situacion(raiz: string, p: Proyecto): Promise<Situacion> {
  const ruta = archivo(raiz, p.id);
  if (!existsSync(ruta)) return { estado: "apagada" };
  let registro: Registro;
  try {
    registro = JSON.parse(readFileSync(ruta, "utf8"));
  } catch {
    rmSync(ruta, { force: true });
    return { estado: "apagada" };
  }
  if (!(await esNuestro(registro.pid, p.ruta))) {
    rmSync(ruta, { force: true });
    return { estado: "apagada" };
  }
  const responde = await conecta(registro.puerto, "127.0.0.1");
  return { ...registro, estado: responde ? "encendida" : "arrancando", url: urlLocal(registro.puerto) };
}

export const finDelLog = (raiz: string, id: string, lineas = 25) =>
  existsSync(rutaLog(raiz, id))
    ? readFileSync(rutaLog(raiz, id), "utf8").trimEnd().split(/\r?\n/).slice(-lineas).join("\n")
    : "";

/** Sin las variables del proceso padre: si el panel (otro Next) lanza una demo, no debe heredarle su config. */
export function entornoLimpio(env: NodeJS.ProcessEnv): NodeJS.ProcessEnv {
  return Object.fromEntries(
    Object.entries(env).filter(([k]) => !/^(NODE_ENV$|PORT$|__NEXT|NEXT_|TURBOPACK)/.test(k)),
  ) as NodeJS.ProcessEnv;
}

/** Sin bloquear (el panel sigue respondiendo). La salida de npm queda en el log de la demo. */
async function instalar(raiz: string, p: Proyecto) {
  const orden = existsSync(join(p.ruta, "package-lock.json")) ? "npm ci" : "npm install";
  const log = openSync(rutaLog(raiz, p.id), "w");
  // shell: en Windows npm es un .cmd; la orden es fija, no lleva datos de fuera
  const hijo = spawn(orden, { cwd: p.ruta, shell: true, windowsHide: true, stdio: ["ignore", log, log], env: entornoLimpio(process.env) });
  closeSync(log);
  const codigo = await new Promise((fin) => hijo.once("close", fin));
  if (codigo !== 0) throw new Error(`Falló "${orden}" en ${p.nombre}.
${finDelLog(raiz, p.id)}`);
}

const enCurso = new Map<string, Promise<Registro>>();

/** Arranca `next dev` suelto (sigue vivo al cerrar la terminal) y no espera a que cargue. */
export function arrancar(raiz: string, p: Proyecto): Promise<Registro> {
  // doble clic en el panel: la segunda petición espera a la primera en vez de abrir otro servidor
  let pendiente = enCurso.get(p.id);
  if (!pendiente) {
    pendiente = lanzarServidor(raiz, p).finally(() => enCurso.delete(p.id));
    enCurso.set(p.id, pendiente);
  }
  return pendiente;
}

async function lanzarServidor(raiz: string, p: Proyecto): Promise<Registro> {
  if (!p.existe) throw new Error(`No encuentro proyectos/${p.carpeta}`);
  const actual = await situacion(raiz, p);
  if (actual.estado !== "apagada") return { pid: actual.pid, puerto: actual.puerto, inicio: actual.inicio };

  const next = join(p.ruta, "node_modules", "next", "dist", "bin", "next");
  mkdirSync(carpeta(raiz), { recursive: true });
  if (!existsSync(next)) await instalar(raiz, p);

  const puerto = await elegirPuerto(p.puerto);
  const log = openSync(rutaLog(raiz, p.id), "w");
  const hijo = spawn(process.execPath, [next, "dev", "-H", "127.0.0.1", "-p", String(puerto)], {
    cwd: p.ruta,
    detached: true,
    windowsHide: true,
    stdio: ["ignore", log, log],
    env: entornoLimpio(process.env),
  });
  closeSync(log);
  hijo.unref();
  if (!hijo.pid) throw new Error(`No pude arrancar ${p.nombre}`);

  const registro = { pid: hijo.pid, puerto, inicio: new Date().toISOString() };
  writeFileSync(archivo(raiz, p.id), JSON.stringify(registro));
  return registro;
}

const vivo = (pid: number) => {
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
};

/** Espera a que la página de inicio cargue de verdad (la primera compilación tarda). */
export async function esperarCarga(raiz: string, id: string, { pid, puerto }: Registro, segundos = 180) {
  const limite = Date.now() + segundos * 1000;
  const falla = (motivo: string) => new Error(`${motivo}\n--- final del log (${rutaLog(raiz, id)}) ---\n${finDelLog(raiz, id)}`);
  while (Date.now() < limite) {
    if (!vivo(pid)) throw falla("El servidor se cerró al arrancar.");
    try {
      const respuesta = await fetch(`http://127.0.0.1:${puerto}/`, { signal: AbortSignal.timeout(60_000) });
      if (respuesta.status >= 500) throw falla(`El servidor arrancó pero la página falla (error ${respuesta.status}).`);
      return;
    } catch (error) {
      if (error instanceof Error && error.message.includes("--- final del log")) throw error;
      await new Promise((r) => setTimeout(r, 800));
    }
  }
  throw falla(`No cargó en ${segundos} s.`);
}

/** Detiene el proceso y sus hijos. Devuelve false si ya estaba apagada. */
export async function detener(raiz: string, p: Proyecto): Promise<boolean> {
  const actual = await situacion(raiz, p);
  if (actual.estado === "apagada") return false;
  execFileSync("taskkill", ["/PID", String(actual.pid), "/T", "/F"], { stdio: "ignore", windowsHide: true });
  rmSync(archivo(raiz, p.id), { force: true });
  return true;
}

/** rundll32 recibe la URL como argumento: no pasa por ningún intérprete de comandos. */
export function abrirNavegador(url: string) {
  if (!/^https?:\/\//.test(url)) throw new Error(`URL no válida: ${url}`);
  spawn("rundll32", ["url.dll,FileProtocolHandler", url], { detached: true, stdio: "ignore" }).unref();
}
