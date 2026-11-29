@AGENTS.md

# Fábrica de Proyectos — contexto

Responde en español. Lee primero [SPEC.md](SPEC.md) (alcance y fases).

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

## Demos
`node demo.mjs <id> [local|prod] [--no-abrir]` · `status` · `stop <id|todo>` · `log <id>`
- Estado y logs en `.demos/` (gitignored). Las demos siguen encendidas al cerrar la terminal: apagarlas con `stop todo`.
- **Local usa los mismos datos que producción** (mismo Firebase): no crear datos de prueba que no se vayan a borrar.
- Para un cliente conviene `prod`: en local se ven los avisos de desarrollo de Next.

## Estado
- 2026-11-29: **Fases 0, 1 y 2 cerradas.** Siguiente: fase 3 (Panel de demos), a la orden de Joss.
