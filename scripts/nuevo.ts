// npm run nuevo -- <cliente> [Nombre] [--modulos=admin,imagenes] [--sin-github]
// npm run nuevo -- <cliente> --subir   → reintenta solo la subida a GitHub
import { join } from "node:path";
import { fichaAprobada, generar, modulosSugeridos, nombreSugerido, publicar } from "../src/lib/generador.ts";

const raiz = join(import.meta.dirname, "..");
const args = process.argv.slice(2);
const [id, nombrePedido] = args.filter((a) => !a.startsWith("--"));

try {
  if (!id) throw new Error("Uso: npm run nuevo -- <cliente> [Nombre] [--modulos=admin,imagenes] [--sin-github] [--subir]");
  if (args.includes("--subir")) {
    console.log(`Subido: ${(await publicar(raiz, id)).repo}`);
  } else {
    const ficha = fichaAprobada(raiz, id);
    const pedidos = args.find((a) => a.startsWith("--modulos="))?.slice("--modulos=".length);
    const opciones = {
      nombre: nombrePedido ?? nombreSugerido(ficha),
      modulos: pedidos === undefined ? modulosSugeridos(ficha) : pedidos.split(",").filter(Boolean),
      github: !args.includes("--sin-github"),
    };
    console.log(`Creando proyectos/${opciones.nombre} (módulos: ${opciones.modulos.join(", ") || "solo base"})`);
    const { registro, avisoGithub } = await generar(raiz, id, opciones, undefined, (paso) => console.log(`  · ${paso}...`));
    console.log(`Listo: proyectos/${registro.carpeta}${registro.repo ? ` · ${registro.repo} (privado)` : " (solo en tu PC)"}`);
    if (avisoGithub) {
      console.error(avisoGithub);
      process.exitCode = 1;
    }
  }
} catch (error) {
  console.error((error as Error).message);
  process.exitCode = 1;
}
