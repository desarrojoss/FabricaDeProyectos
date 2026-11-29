@AGENTS.md

# Fábrica de Proyectos — contexto

Responde en español. **Lee primero [DOCUMENTACION.md](DOCUMENTACION.md)** (referencia completa; manda sobre los demás `.md`). Aquí van las reglas.

## Siempre leer de la raíz de DesarroJoss (no copiar aquí)
- `../../CLAUDE.md`: reglas generales y estado de proyectos.
- `../../marca/voz.md` y `../../marca/aprendizajes.md`: marca y preferencias de Joss.
- `../../contenido/historial.md`: lo ya publicado.
- `../<Proyecto>/CLAUDE.md` y `SPEC.md`: antes de hablar de un proyecto o tocarlo.

## Reglas
- **Privada**: nunca en TikTok ni en el Portafolio, repo nunca público, no se despliega.
- `clientes/` jamás entra en git. Nunca datos de clientes en código, commits, ejemplos ni capturas.
- El servidor escucha solo en `127.0.0.1`; no cambiarlo (arrancará procesos).
- Joss da la orden de cada fase. Nada en versión mínima: cada fase se entrega completa y verificada.
- Commits como `desarrojoss` (noreply); comprobar `git config user.email`.
- Next.js 16: leer `node_modules/next/dist/docs/` antes de usar APIs (ver AGENTS.md).

## Cómo saber el estado de todo
No te fíes de resúmenes escritos: corre `npm run catalogo` (todos) o `npm run catalogo -- <id>` (rutas, cuentas y estado en vivo de uno). `--json` para procesarlo.
- Proyecto nuevo o cambio de URL, puerto, rutas o cuentas → editar `demos.json` y correr `npm test`.
- Los textos `problema`, `solucion` y `paraQuien` los lee el cliente: lenguaje simple, sin jerga.
- `listaParaCliente: false` exige explicar el motivo en `nota`.
- La marca se lee con `leerMarca()` (`src/lib/catalogo.ts`).

## Comandos
`npm run dev` → http://127.0.0.1:4000 · `npm run catalogo` · `npm test`

## Panel
`npm run panel` (compila y arranca; usar este para mostrar) o `npm run dev` → http://localhost:4000
- `/` es interno. `/presentar` es lo único que ve un cliente: sus datos salen SOLO por `vistaCliente()` (`src/lib/presentacion.ts`, lista blanca). No pasar un `Proyecto` entero a esas páginas ni a sus componentes cliente (viajaría en el HTML).
- No quitar `src/proxy.ts`: las órdenes encienden procesos en el PC.
- Dentro del recuadro, iniciar sesión en un sitio publicado puede fallar (cookies de otro sitio): usar "Abrir en ventana aparte".
- En local, las demos comparten las cookies de `localhost`: entrar a una puede cerrar la sesión de otra.

## Clientes y precios
- `clientes/` es de datos reales: no leerlos si la tarea no lo pide, nunca copiarlos a código, pruebas, commits ni chats externos. Las pruebas usan carpetas temporales.
- La propuesta sale SOLO por `propuestaPara()` (`src/lib/propuesta.ts`, lista blanca).
- Cambiar preguntas, textos de la propuesta o fases: `src/lib/trabajos.ts` (lenguaje simple; lo lee el cliente).
- **"Actualiza los precios de la fábrica"**: buscar en la web precios vigentes en Colombia para los 5 tipos, actualizar `mercado`, `mantenimientoMes`, `base`, `fuentes` y `fecha` en `precios/referencia.json`, correr `npm run trm` y `npm test`, y decirle a Joss qué cambió. No inventar cifras. Mínimos, descuentos y ajustes por cliente solo cambian si Joss lo pide.

## Generador
`src/lib/generador.ts` + `plantillas/`. Nunca escribe sobre una carpeta o repo existente; si algo falla antes del commit, borra solo la carpeta que él creó.
- Al repo del cliente pasan SOLO nombre del negocio, problema, objetivo y alcance (`documentos()`); no añadir contacto, precio, presupuesto ni notas.
- Texto del cliente nunca dentro del código: va como JSON en `src/lib/proyecto.ts`.
- `plantillas/` queda fuera del lint y del tsc de la fábrica: si la cambias, genera un proyecto de verdad y compílalo (las pruebas usan npm/git/gh de mentira). Versiones fijas en `generador.ts`.
- Los proyectos de clientes quedan en `clientes/<id>/proyecto.json`; no van en `demos.json`.

## Tablero y seguimiento
- `src/lib/seguimiento.ts`. El avance NO se guarda en la fábrica: sale de las casillas `- [ ] **N. Título**` de «## Fases» y `- [ ] …` de «## Lo que se vendió» en el `SPEC.md` del proyecto. **Al cerrar una fase de un cliente, marcar `[x]` allí** (y las casillas vendidas que queden funcionando), sin cambiar el formato.
- `seguimiento.json` solo se escribe con `cambiar()`. Los pagos no se borran. No editarlo a mano ni registrar pagos sin que Joss lo diga.
- "¿Cómo van mis clientes?" → `leerTablero(raiz)`; es información privada.

## Demos
`node demo.mjs <id> [local|prod] [--no-abrir]` · `status` · `stop <id|todo>` · `log <id>`
- Estado y logs en `.demos/` (gitignored). Las demos siguen encendidas al cerrar la terminal: apagarlas con `stop todo`.
- **Local usa los mismos datos que producción** (mismo Firebase): no crear datos de prueba que no se vayan a borrar.
- Para un cliente conviene `prod`: en local se ven los avisos de desarrollo de Next.

## Estado
- 2026-11-29: **Versión 1 completa (fases 0 a 7).** Cambios nuevos solo cuando Joss los pida; al hacerlos, actualizar DOCUMENTACION.md.
