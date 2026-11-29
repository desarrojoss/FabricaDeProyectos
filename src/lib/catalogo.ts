// El "cerebro" de la fábrica. demos.json guarda solo lo que no se puede deducir;
// el resto se lee de cada proyecto en el momento, así nunca queda desactualizado.
// Nunca devuelve valores de .env: solo nombres de variables.
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

export type Demo = {
  id: string;
  nombre: string;
  carpeta: string;
  tipo: "demo" | "portafolio";
  listaParaCliente: boolean;
  nota: string;
  problema: string;
  solucion: string;
  paraQuien: string;
  urlProduccion: string;
  repo: string;
  repoPublico: boolean;
  puerto: number;
  rutas: { nombre: string; ruta: string }[];
  cuentas: { rol: string; usuario: string; como: string }[];
};

export type Proyecto = Demo & {
  ruta: string;
  existe: boolean;
  stack: string[];
  scripts: string[];
  instalado: boolean;
  variablesFaltantes: string[];
  estado: string | null;
  documentos: string[];
  ultimoCommit: { fecha: string; mensaje: string } | null;
  cambiosSinGuardar: number;
  remoto: string | null;
};

export const PUERTO_FABRICA = 4000;
const PROPIA = "FabricaDeProyectos";

const TECNOLOGIAS: Record<string, string> = {
  next: "Next.js",
  typescript: "TypeScript",
  tailwindcss: "Tailwind CSS",
  "firebase-admin": "Firebase",
  cloudinary: "Cloudinary",
  stripe: "Stripe",
  "@react-pdf/renderer": "PDF",
  "framer-motion": "Framer Motion",
};

const leer = (ruta: string) => (existsSync(ruta) ? readFileSync(ruta, "utf8") : null);

export const seccionEstado = (markdown: string) => seccion(markdown, "Estado");

/** Contenido de una sección "## Título" de un .md, tal cual está escrito. */
export function seccion(markdown: string, titulo: string): string | null {
  const lineas = markdown.split(/\r?\n/);
  const inicio = lineas.findIndex((l) => l === `## ${titulo}` || l.startsWith(`## ${titulo} `));
  if (inicio < 0) return null;
  const resto = lineas.slice(inicio + 1);
  const fin = resto.findIndex((l) => l.startsWith("## "));
  return resto.slice(0, fin < 0 ? undefined : fin).join("\n").trim() || null;
}

/** Variables de un .env: nombre → tiene valor. */
function variables(contenido: string): Map<string, boolean> {
  const pares = [...contenido.matchAll(/^[ \t]*([A-Z0-9_]+)[ \t]*=(.*)$/gm)];
  return new Map(pares.map((m) => [m[1], !/^\s*(""|'')?\s*$/.test(m[2])]));
}

export function variablesFaltantes(ejemplo: string, local: string): string[] {
  const puestas = variables(local);
  return [...variables(ejemplo).keys()].filter((nombre) => !puestas.get(nombre));
}

function git(ruta: string, ...args: string[]): string | null {
  // Sin .git propio, git subiría a buscar el de una carpeta padre.
  if (!existsSync(join(ruta, ".git"))) return null;
  try {
    return execFileSync("git", ["-C", ruta, ...args], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trimEnd();
  } catch {
    return null;
  }
}

function inspeccionar(demo: Demo, carpetaProyectos: string): Proyecto {
  const ruta = join(carpetaProyectos, demo.carpeta);
  const paquete = JSON.parse(leer(join(ruta, "package.json")) ?? "{}");
  const deps: Record<string, string> = { ...paquete.dependencies, ...paquete.devDependencies };
  const claude = leer(join(ruta, "CLAUDE.md"));
  const commit = git(ruta, "log", "-1", "--format=%as%x09%s")?.split("\t");
  return {
    ...demo,
    ruta,
    existe: existsSync(join(ruta, "package.json")),
    stack: Object.entries(TECNOLOGIAS).filter(([dep]) => dep in deps).map(([, nombre]) => nombre),
    scripts: Object.keys(paquete.scripts ?? {}),
    instalado: existsSync(join(ruta, "node_modules")),
    variablesFaltantes: variablesFaltantes(leer(join(ruta, ".env.local.example")) ?? "", leer(join(ruta, ".env.local")) ?? ""),
    estado: claude ? seccionEstado(claude) : null,
    documentos: existsSync(ruta) ? readdirSync(ruta).filter((f) => f.endsWith(".md") && f !== "AGENTS.md") : [],
    ultimoCommit: commit ? { fecha: commit[0], mensaje: commit[1] } : null,
    cambiosSinGuardar: git(ruta, "status", "--porcelain")?.split("\n").filter(Boolean).length ?? 0,
    // sin "usuario@" por si el remoto lo trae en la URL
    remoto: git(ruta, "remote", "get-url", "origin")?.replace(/\/\/[^/@]+@/, "//").replace(/\.git$/, "") ?? null,
  };
}

/** Errores de demos.json: con cualquiera de estos el catálogo no es de fiar. */
export function validar(demos: Demo[]): string[] {
  const errores: string[] = [];
  for (const campo of ["id", "carpeta", "puerto"] as const) {
    const vistos = new Set<unknown>();
    for (const d of demos) {
      if (vistos.has(d[campo])) errores.push(`${d.id}: ${campo} repetido (${d[campo]})`);
      vistos.add(d[campo]);
    }
  }
  const textos = ["id", "nombre", "carpeta", "problema", "solucion", "paraQuien", "urlProduccion", "repo"] as const;
  for (const d of demos) {
    for (const campo of textos) if (!d[campo]?.trim()) errores.push(`${d.id}: falta ${campo}`);
    if (!Number.isInteger(d.puerto) || d.puerto <= 1024 || d.puerto === PUERTO_FABRICA)
      errores.push(`${d.id}: puerto no válido (${d.puerto})`);
    if (!d.listaParaCliente && !d.nota) errores.push(`${d.id}: explica en "nota" por qué no está lista para clientes`);
    if (/"(password|contrasen[aã]|contraseña|clave|secret|token)"\s*:/i.test(JSON.stringify(d)))
      errores.push(`${d.id}: demos.json no guarda contraseñas ni secretos`);
  }
  return errores;
}

function carpetasDeClientes(raizFabrica: string): string[] {
  const base = join(raizFabrica, "clientes");
  if (!existsSync(base)) return [];
  return readdirSync(base).flatMap((id) => {
    try {
      return JSON.parse(leer(join(base, id, "proyecto.json")) ?? "null")?.carpeta ?? [];
    } catch {
      return [];
    }
  });
}

export function leerCatalogo(raizFabrica = process.cwd()) {
  const carpetaProyectos = join(raizFabrica, "..");
  const demos: Demo[] = JSON.parse(readFileSync(join(raizFabrica, "demos.json"), "utf8"));
  const errores = validar(demos);
  const proyectos = demos.map((d) => inspeccionar(d, carpetaProyectos));

  const avisos: string[] = [];
  // los proyectos de clientes no son demos: no van en demos.json
  const registradas = new Set([...demos.map((d) => d.carpeta), ...carpetasDeClientes(raizFabrica)]);
  for (const e of readdirSync(carpetaProyectos, { withFileTypes: true }))
    if (e.isDirectory() && e.name !== PROPIA && !registradas.has(e.name))
      avisos.push(`La carpeta proyectos/${e.name} no está en demos.json`);
  for (const p of proyectos) {
    if (!p.existe) {
      avisos.push(`${p.nombre}: no encuentro proyectos/${p.carpeta}`);
      continue;
    }
    if (p.remoto && p.remoto.toLowerCase() !== p.repo.toLowerCase())
      avisos.push(`${p.nombre}: el remoto de git (${p.remoto}) no coincide con demos.json`);
    if (p.variablesFaltantes.length)
      avisos.push(`${p.nombre}: sin valor en .env.local: ${p.variablesFaltantes.join(", ")}`);
    if (p.cambiosSinGuardar) avisos.push(`${p.nombre}: ${p.cambiosSinGuardar} cambio(s) sin commit`);
  }
  return { proyectos, errores, avisos };
}

/** Marca y memoria: se leen de la raíz de DesarroJoss, nunca se copian aquí. */
export function leerMarca(raizFabrica = process.cwd()) {
  const raiz = join(raizFabrica, "..", "..");
  return {
    voz: leer(join(raiz, "marca", "voz.md")),
    aprendizajes: leer(join(raiz, "marca", "aprendizajes.md")),
    historial: leer(join(raiz, "contenido", "historial.md")),
    reglas: leer(join(raiz, "CLAUDE.md")),
  };
}
