// De un brief con cotización aceptada crea proyectos/<Nombre>/: base de la app, SPEC con las
// fases, CLAUDE.md y repo privado. Nunca escribe sobre una carpeta que ya exista.
import { execFile, spawn } from "node:child_process";
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { promisify } from "node:util";
import { DatoInvalido, type Ficha, incluidoEn, leerFicha } from "./clientes.ts";
import { entornoLimpio } from "./lanzador.ts";
import { hoyBogota } from "./precios.ts";
import { TRABAJOS, type TipoTrabajo } from "./trabajos.ts";

export const MODULOS = {
  admin: "Panel con usuario y contraseña (Firebase)",
  imagenes: "Subida de fotos (Cloudinary)",
} as const;
export type Modulo = keyof typeof MODULOS;

export type ProyectoCliente = { carpeta: string; modulos: Modulo[]; creado: string; repo: string | null; repoCreado: boolean; errorGithub?: string };

export const AUTOR = "322189278+desarrojoss@users.noreply.github.com";
const DUENO = "desarrojoss";

// versiones exactas: las que ya funcionan en Ordenia y Agendia
const BASE = { next: "16.4.5", react: "19.3.0", "react-dom": "19.3.0" };
const POR_MODULO: Record<Modulo, Record<string, string>> = {
  admin: { "firebase-admin": "14.5.1" },
  imagenes: { cloudinary: "2.11.0" },
};
const DESARROLLO = {
  "@tailwindcss/turbopack": "4.3.5", "@types/node": "20.19.43", "@types/react": "19.3.0", "@types/react-dom": "19.3.0",
  eslint: "9.39.5", "eslint-config-next": "16.4.5", tailwindcss: "4.3.5", typescript: "5.9.3",
};

export function modulosSugeridos({ brief }: Ficha): Modulo[] {
  const tiene = (pregunta: string, ...valores: string[]) => !!brief.respuestas[pregunta]?.some((v) => valores.includes(v));
  const admin: Record<TipoTrabajo, boolean> = {
    web: tiene("contenido", "cliente"),
    tienda: tiene("extras", "panel", "inventario") || tiene("pago", "linea"),
    reservas: true,
    automatizacion: tiene("extras", "panel"),
    ia: tiene("extras", "historial") || tiene("tarea", "tomar", "sistemas"),
  };
  const conAdmin = admin[brief.tipo];
  const fotos = conAdmin && (brief.tipo === "web" || brief.tipo === "tienda");
  return [...(conAdmin ? (["admin"] as const) : []), ...(fotos ? (["imagenes"] as const) : [])];
}

export function validarModulos(valores: string[]): Modulo[] {
  const modulos = (Object.keys(MODULOS) as Modulo[]).filter((m) => valores.includes(m));
  if (valores.some((v) => !Object.hasOwn(MODULOS, v))) throw new DatoInvalido("Módulo no reconocido.");
  if (modulos.includes("imagenes") && !modulos.includes("admin"))
    throw new DatoInvalido("Para subir fotos se necesita el panel con usuario.");
  return modulos;
}

export const nombreSugerido = ({ brief }: Ficha) =>
  (brief.negocio || brief.cliente)
    .normalize("NFD").replace(/\p{M}/gu, "")
    .split(/[^A-Za-z0-9]+/).filter(Boolean)
    .map((p) => p[0].toUpperCase() + p.slice(1))
    .join("").replace(/^[0-9]+/, "").slice(0, 40);

/** El nombre es carpeta y repo: sin espacios ni tildes y sin chocar con nada existente. */
export function validarNombre(carpetaProyectos: string, nombre: string): string {
  if (!/^[A-Z][A-Za-z0-9]*(-[A-Za-z0-9]+)*$/.test(nombre) || nombre.length < 3 || nombre.length > 40)
    throw new DatoInvalido("Nombre: de 3 a 40 letras o números, empieza en mayúscula, sin espacios ni tildes (se permite guion en medio).");
  if (/^(con|prn|aux|nul|com\d|lpt\d)$/i.test(nombre)) throw new DatoInvalido("Windows no permite ese nombre.");
  if (readdirSync(carpetaProyectos).some((e) => e.toLowerCase() === nombre.toLowerCase()))
    throw new DatoInvalido(`Ya existe proyectos/${nombre}. Elige otro nombre.`);
  return nombre;
}

const cita = (texto: string) => texto.split("\n").map((l) => `> ${l}`).join("\n");
const casillas = (lineas: string[]) => lineas.map((l) => `- [ ] ${l}`).join("\n");

/** Fases de construcción por tipo de trabajo; la 0 y la última son iguales para todos. */
const CONSTRUCCION: Record<TipoTrabajo, [string, string][]> = {
  web: [
    ["Diseño y contenido", "Estructura y textos reales, primero en celular; Joss aprueba antes de seguir."],
    ["Páginas", "Todas las páginas acordadas, con formulario o botón de contacto funcionando."],
  ],
  tienda: [
    ["Datos y catálogo", "Modelo de productos y la tienda pública con buscador, primero en celular."],
    ["Pedido", "Carrito y envío del pedido; precios, existencias y totales se calculan en el servidor."],
    ["Manejo del negocio", "Lo que el dueño necesita para administrar productos y pedidos."],
  ],
  reservas: [
    ["Configuración", "Servicios, personas, horarios y reglas de reserva."],
    ["Disponibilidad", "Cálculo de horas libres como lógica pura con pruebas (zona horaria, cruces, pausas)."],
    ["Reserva pública", "Reservar sin cuenta; en el servidor y con candado para que no haya doble reserva."],
    ["Agenda del dueño", "Ver y manejar las citas."],
  ],
  automatizacion: [
    ["Proceso actual", "Escribir paso a paso cómo se hace hoy, con ejemplos reales sin datos sensibles."],
    ["Automatización", "El flujo completo con pruebas; repetirlo no duplica nada (idempotente)."],
    ["Fallos y avisos", "Qué pasa si algo falla: registro, reintento y aviso."],
  ],
  ia: [
    ["Conocimiento", "Preguntas y respuestas reales del negocio y lo que el asistente NO debe responder."],
    ["Asistente", "Respuestas con esa información; si no sabe, no inventa y pasa a una persona."],
    ["Canal y pruebas", "Conectar el canal y probar con casos reales, incluidos intentos de sacarlo de su tema."],
  ],
};

export function fasesDe(ficha: Ficha): [string, string][] {
  return [
    ["Base y cuentas", "Confirmar con Joss el alcance y en qué cuentas quedan los servicios; crearlas, llenar `.env.local` y verificar conexión."],
    ...CONSTRUCCION[ficha.brief.tipo],
    ["Alcance acordado", "Revisar una por una las casillas de «Lo que se vendió» y completar lo que falte."],
    ["Pruebas y entrega", "Recorrido completo en celular y PC, seguridad, publicación cuando Joss la ordene, `DOCUMENTACION.md` y guía de uso para el cliente."],
  ];
}

const VARIABLES: Record<Modulo, string> = {
  admin: [
    "# Firebase Admin: service account completo en base64, en una sola línea",
    "FIREBASE_SERVICE_ACCOUNT_BASE64=",
    "# API key pública de la app web de Firebase (solo para el login desde el servidor)",
    "NEXT_PUBLIC_FIREBASE_API_KEY=",
    "# Correos que pueden entrar al panel, separados por coma",
    "ADMIN_EMAIL=",
  ].join("\n"),
  imagenes: ["# Cloudinary (subida firmada desde el servidor)", "CLOUDINARY_CLOUD_NAME=", "CLOUDINARY_API_KEY=", "CLOUDINARY_API_SECRET="].join("\n"),
};

/**
 * Documentos del proyecto. Del cliente solo pasan el nombre del negocio, el problema, el
 * objetivo y el alcance. Precio, contacto, presupuesto y notas se quedan en la fábrica.
 */
export function documentos(ficha: Ficha, nombre: string, modulos: Modulo[], hoy = hoyBogota()): Record<string, string> {
  const { brief, cotizacion } = ficha;
  if (!cotizacion) throw new DatoInvalido("Falta la cotización.");
  const trabajo = TRABAJOS[brief.tipo];
  const negocio = brief.negocio || nombre;
  const fases = fasesDe(ficha);
  const noIncluye = [...trabajo.noIncluye, ...cotizacion.noIncluyeAdicional];
  const bloques = modulos.length ? modulos.map((m) => MODULOS[m]).join(" · ") : "solo la base";
  const variables = modulos.map((m) => VARIABLES[m]).join("\n\n") || "# Este proyecto todavía no necesita variables";

  const spec = `# ${nombre}: especificación

Fuente de verdad del alcance. Generada por la fábrica el ${hoy}. Se construye completa, por fases; Joss da la orden de cada una.

## Para quién
${negocio} · ${trabajo.nombre}

## El problema (en palabras del cliente)
${cita(brief.problema)}

## Lo que quiere lograr
${cita(brief.objetivo)}

## Lo que se vendió
Cada casilla tiene que quedar funcionando antes de entregar.

${casillas(incluidoEn(ficha))}

## Fuera de alcance
${noIncluye.map((l) => `- ${l}`).join("\n")}

Lo que no esté aquí se consulta con Joss antes de construirlo: se cotiza aparte.

## Stack
Next.js (App Router) + TypeScript + Tailwind. Base generada: ${bloques}.

## Plazo estimado
Entre ${cotizacion.semanas[0]} y ${cotizacion.semanas[1]} semanas.

## Fases
Cada fase termina verificada de punta a punta (probando el flujo real, no solo compilando), con commit y push.

${fases.map(([t, d], i) => `- [ ] **${i}. ${t}**: ${d}`).join("\n")}
`;

  const claude = `@AGENTS.md

# ${nombre}

**PROYECTO DE CLIENTE.** Responde en español. Proyecto de DesarroJoss en \`DesarroJoss/proyectos/${nombre}\`, con repo propio e independiente.

## Lee primero
[SPEC.md](SPEC.md): alcance vendido, fuera de alcance y fases.

## Confidencialidad
- Es de un cliente: **nunca** se publica en redes ni en el Portafolio, ni se muestra como ejemplo, sin que Joss confirme que el cliente dio permiso.
- El repo es **privado** y no se hace público.
- Sin datos personales reales en código, pruebas, commits ni capturas.

## Estado
- ${hoy}: base generada por la fábrica. Siguiente: fase 0, cuando Joss dé la orden.

## Cómo trabajar
- Una fase a la vez; Joss da la orden de cada una. Al cerrarla: marcarla en SPEC.md, actualizar este Estado, commit y push a \`origin main\`.
- Antes de escribir código, lee \`AGENTS.md\` y la guía correspondiente en \`node_modules/next/dist/docs/\`.
- Las cuentas (base de datos, fotos, hosting) las crea el orquestador; Joss solo hace los logins. Preguntar antes en qué cuenta deben quedar.
- No desplegar sin orden de Joss.
- Credenciales solo en \`.env.local\` (gitignored); las variables se documentan en \`.env.local.example\`. Nunca por el chat.
- Commits como \`desarrojoss <${AUTOR}>\`; comprobar \`git config user.email\`.
- Primero celular; objetivos táctiles de 44 px o más. Textos para el usuario sin jerga.
${modulos.includes("admin") ? "- Toda página y acción del panel empieza con `requireAdmin()`. La base de datos solo se usa desde el servidor.\n" : ""}${modulos.includes("imagenes") ? "- Antes de guardar la URL de una foto, validarla en el servidor con `imagenValida()` (`src/lib/imagenes.ts`).\n" : ""}
## Comandos
\`npm run dev\` · \`npm test\` · \`npm run lint\` · \`npm run build\`
`;

  const readme = `# ${nombre}

Proyecto privado. Alcance en [SPEC.md](SPEC.md) y reglas en [CLAUDE.md](CLAUDE.md).

\`\`\`bash
npm install
cp .env.local.example .env.local   # completar
npm run dev
\`\`\`
`;

  return { "SPEC.md": spec, "CLAUDE.md": claude, "README.md": readme, ".env.local.example": `${variables}\n` };
}

function configuracionNext(modulos: Modulo[]) {
  const lineas = [
    ...(modulos.includes("admin")
      ? [
          "  // firebase-admin/auth depende de jose (solo ESM en algunas versiones): se carga desde node_modules",
          '  serverExternalPackages: ["firebase-admin"],',
        ]
      : []),
    ...(modulos.includes("imagenes") ? ['  images: { loader: "custom", loaderFile: "./src/lib/cloudinary-loader.ts" },'] : []),
    "  turbopack: {",
    "    root: import.meta.dirname,",
    '    rules: { "*.css": { loaders: ["@tailwindcss/turbopack"], as: "*.css" } },',
    "  },",
  ];
  return `import type { NextConfig } from "next";\n\nconst nextConfig: NextConfig = {\n${lineas.join("\n")}\n};\n\nexport default nextConfig;\n`;
}

/** Escribe todos los archivos en una carpeta vacía ya creada. No ejecuta nada. */
export function escribirProyecto(raiz: string, destino: string, ficha: Ficha, nombre: string, modulos: Modulo[]) {
  const plantillas = join(raiz, "plantillas");
  for (const bloque of ["base", ...modulos]) cpSync(join(plantillas, bloque), destino, { recursive: true });
  renameSync(join(destino, "gitignore.txt"), join(destino, ".gitignore"));

  const paquete = {
    name: nombre.toLowerCase(),
    version: "0.1.0",
    private: true,
    type: "module",
    scripts: { dev: "next dev", build: "next build", start: "next start", lint: "eslint", test: 'node --test "src/lib/*.test.ts"' },
    dependencies: Object.assign({}, BASE, ...modulos.map((m) => POR_MODULO[m])),
    devDependencies: DESARROLLO,
    engines: { node: "24.x" },
    ...(modulos.includes("admin") ? { overrides: { "jwks-rsa": { jose: "4.15.9" } } } : {}),
  };
  // los datos van como JSON, nunca pegados dentro del código: un nombre con comillas no lo rompe
  const datos = { nombre, negocio: ficha.brief.negocio || nombre, carpetaImagenes: nombre.toLowerCase() };
  const archivos: Record<string, string> = {
    ...documentos(ficha, nombre, modulos),
    "package.json": `${JSON.stringify(paquete, null, 2)}\n`,
    "next.config.ts": configuracionNext(modulos),
    "src/lib/proyecto.ts": `export const PROYECTO = ${JSON.stringify(datos, null, 2)} as const;\n`,
  };
  for (const [ruta, contenido] of Object.entries(archivos)) writeFileSync(join(destino, ruta), contenido);
}

/** Lo que toca el mundo de fuera (npm, git, GitHub). Las pruebas lo reemplazan. */
export type Herramientas = {
  npm(carpeta: string, orden: "install" | "test" | "run lint" | "run build"): Promise<void>;
  git(carpeta: string, ...args: string[]): Promise<string>;
  gh(...args: string[]): Promise<string>;
};

const ejecutar = promisify(execFile);
// la ruta se arma al ejecutar: escrita fija, Turbopack intenta empaquetar el .exe y se cae
const rutaGh = () => {
  const instalada = [process.env.ProgramFiles, "GitHub CLI", "gh.exe"].join("\\");
  return existsSync(/* turbopackIgnore: true */ instalada) ? instalada : "gh";
};

async function correr(programa: string, args: string[], cwd?: string): Promise<string> {
  const env = { ...entornoLimpio(process.env), GIT_TERMINAL_PROMPT: "0" };
  const { stdout } = await ejecutar(programa, args, { cwd, env, windowsHide: true, timeout: 180_000, maxBuffer: 10_000_000 });
  return stdout.trim();
}

export const herramientas: Herramientas = {
  async npm(carpeta, orden) {
    // shell: en Windows npm es un .cmd; la orden sale de una lista fija
    const hijo = spawn(`npm ${orden}`, { cwd: carpeta, shell: true, windowsHide: true, env: entornoLimpio(process.env) });
    let salida = "";
    for (const flujo of [hijo.stdout, hijo.stderr]) flujo.on("data", (d) => (salida = (salida + d).slice(-4000)));
    const codigo = await new Promise((fin) => hijo.once("close", fin));
    if (codigo !== 0) throw new Error(`Falló "npm ${orden}":\n${salida}`);
  },
  git: (carpeta, ...args) => correr("git", ["-C", carpeta, ...args]),
  gh: (...args) => correr(rutaGh(), args),
};

const rutaRegistro = (raiz: string, id: string) => join(raiz, "clientes", id, "proyecto.json");

export function leerProyectoCliente(raiz: string, id: string): ProyectoCliente | null {
  const ruta = rutaRegistro(raiz, id);
  return existsSync(ruta) ? JSON.parse(readFileSync(ruta, "utf8")) : null;
}

const registrar = (raiz: string, id: string, datos: ProyectoCliente) =>
  writeFileSync(rutaRegistro(raiz, id), JSON.stringify(datos, null, 2));

/** Aceptada o entregada: antes de eso no se crea nada. */
export function fichaAprobada(raiz: string, id: string): Ficha {
  const ficha = leerFicha(raiz, id);
  if (!ficha) throw new DatoInvalido("Ese cliente no existe.");
  const estado = ficha.cotizacion?.estado;
  if (estado !== "aceptada" && estado !== "entregada")
    throw new DatoInvalido("El proyecto se crea cuando la cotización está «Aceptada».");
  return ficha;
}

const ocupados = new Set<string>();

async function conCandado<T>(clave: string, tarea: () => Promise<T>): Promise<T> {
  if (ocupados.has(clave)) throw new DatoInvalido("Ya se está creando. Espera a que termine.");
  ocupados.add(clave);
  try {
    return await tarea();
  } finally {
    ocupados.delete(clave);
  }
}

const repoExiste = async (h: Herramientas, nombre: string) => {
  try {
    await h.gh("repo", "view", `${DUENO}/${nombre}`, "--json", "name");
    return true;
  } catch (error) {
    const texto = String((error as { stderr?: string }).stderr ?? error);
    if (/Could not resolve to a Repository/i.test(texto)) return false;
    // sin sesión o sin internet: mejor parar que suponer que el nombre está libre
    throw new DatoInvalido(`No pude consultar GitHub (${texto.split("\n")[0]}). Revisa la sesión o crea el proyecto sin GitHub.`);
  }
};

type Opciones = { nombre: string; modulos: string[]; github: boolean };
type Avance = (paso: string) => void;

export function generar(raiz: string, id: string, opciones: Opciones, h = herramientas, avance: Avance = () => {}) {
  return conCandado(id, async () => {
    const ficha = fichaAprobada(raiz, id);
    const anterior = leerProyectoCliente(raiz, id);
    const proyectos = join(raiz, "..");
    if (anterior && existsSync(/* turbopackIgnore: true */ join(proyectos, anterior.carpeta)))
      throw new DatoInvalido(`Este cliente ya tiene proyecto: proyectos/${anterior.carpeta}.`);
    const nombre = validarNombre(proyectos, opciones.nombre);
    const modulos = validarModulos(opciones.modulos);
    if (opciones.github && (await repoExiste(h, nombre)))
      throw new DatoInvalido(`En GitHub ya existe ${DUENO}/${nombre}. Elige otro nombre.`);

    const destino = join(proyectos, nombre);
    mkdirSync(destino); // sin "recursive": si apareció entretanto, falla y no se toca
    try {
      avance("Escribiendo los archivos");
      escribirProyecto(raiz, destino, ficha, nombre, modulos);
      avance("Instalando dependencias (puede tardar unos minutos)");
      await h.npm(destino, "install");
      avance("Corriendo pruebas, revisión y compilación");
      await h.npm(destino, "test");
      await h.npm(destino, "run lint");
      await h.npm(destino, "run build");
      avance("Guardando la primera versión en git");
      await h.git(destino, "init", "-b", "main");
      const autor = await h.git(destino, "config", "user.email");
      if (autor !== AUTOR) throw new Error(`El autor de git sería ${autor || "(vacío)"} y debe ser ${AUTOR}.`);
      await h.git(destino, "add", "-A");
      await h.git(destino, "commit", "-m", "Base generada por la fábrica");
    } catch (error) {
      // solo se borra la carpeta que esta misma ejecución acaba de crear
      rmSync(destino, { recursive: true, force: true, maxRetries: 5, retryDelay: 400 });
      throw error;
    }

    const registro: ProyectoCliente = { carpeta: nombre, modulos, creado: hoyBogota(), repo: null, repoCreado: false };
    registrar(raiz, id, registro);
    if (!opciones.github) return { registro, avisoGithub: null as string | null };
    try {
      avance("Creando el repositorio privado");
      return { registro: await subir(raiz, id, registro, h), avisoGithub: null };
    } catch (error) {
      // el proyecto local ya está bien: se conserva y se puede reintentar solo la subida
      const fallido = { ...leerProyectoCliente(raiz, id)!, errorGithub: (error as Error).message };
      registrar(raiz, id, fallido);
      return { registro: fallido, avisoGithub: `El proyecto quedó en tu PC, pero no se subió a GitHub: ${fallido.errorGithub}` };
    }
  });
}

async function subir(raiz: string, id: string, registro: ProyectoCliente, h: Herramientas): Promise<ProyectoCliente> {
  const nombre = registro.carpeta;
  const destino = join(raiz, "..", nombre);
  const url = `https://github.com/${DUENO}/${nombre}`;
  let actual = registro;
  if (!actual.repoCreado) {
    // un repo que no creó la fábrica jamás recibe el código
    if (await repoExiste(h, nombre)) throw new DatoInvalido(`En GitHub ya existe ${DUENO}/${nombre} y no lo creó la fábrica.`);
    await h.gh("repo", "create", `${DUENO}/${nombre}`, "--private");
    actual = { ...actual, repoCreado: true };
    registrar(raiz, id, actual);
  }
  const info = JSON.parse(await h.gh("repo", "view", `${DUENO}/${nombre}`, "--json", "visibility"));
  if (info.visibility !== "PRIVATE") throw new Error(`El repo ${nombre} no es privado: no subo nada.`);
  const remotos = await h.git(destino, "remote");
  await h.git(destino, "remote", remotos.split("\n").includes("origin") ? "set-url" : "add", "origin", `${url}.git`);
  // credenciales de gh: sin esto, el gestor de credenciales puede quedarse esperando una ventana
  await h.git(
    destino,
    "-c", "credential.helper=",
    "-c", `credential.helper=!"${rutaGh().replaceAll("\\", "/")}" auth git-credential`,
    "push", "-u", "origin", "main",
  );
  actual = { ...actual, repo: url, errorGithub: undefined };
  registrar(raiz, id, actual);
  return actual;
}

/** Reintenta solo la parte de GitHub de un proyecto que ya está en el PC. */
export function publicar(raiz: string, id: string, h = herramientas) {
  return conCandado(id, async () => {
    fichaAprobada(raiz, id);
    const registro = leerProyectoCliente(raiz, id);
    if (!registro || !existsSync(/* turbopackIgnore: true */ join(raiz, "..", registro.carpeta))) throw new DatoInvalido("No encuentro el proyecto de este cliente.");
    if (registro.repo) throw new DatoInvalido("Ya está en GitHub.");
    return subir(raiz, id, registro, h);
  });
}
