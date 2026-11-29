# SPEC — Fábrica de Proyectos

Fuente de verdad del alcance. Se construye completa, por fases; Joss da la orden de cada una.

## Qué es
Centro de operaciones privado de DesarroJoss: lo sabe todo de la marca y de sus proyectos, ejecuta y muestra las demos, y crea en `proyectos/` lo que pidan los clientes.

## Decisiones (2026-11-29)
- **Privada**: repo privado `desarrojoss/FabricaDeProyectos`. Nunca es tema en TikTok ni card en el Portafolio.
- **Solo local, sin despliegue**: arranca procesos en el PC (demos solo en `127.0.0.1`).
- **Datos de clientes** (`clientes/`): gitignored, solo en el PC de Joss. No tienen respaldo en git.
- **Precios**: la fábrica aprende de los precios en tendencia y propone. Hasta que DesarroJoss tenga fama, se cobra más barato que el mercado. El precio final depende de lo que pide el cliente y de qué cliente es; decide Joss.
- Credenciales en `.env.local` (con `.env.local.example` versionado). Repos de clientes privados.
- Stack: v1 era Next.js; desde la v2 es TypeScript ejecutado por Node 24 (sin frontend) más agentes de Claude Code.

## Fases
Cada fase termina verificada de punta a punta, con commit y push.

- [x] **0. Base**: carpeta, repo privado, autor de git `desarrojoss`, Next.js, `.gitignore`, SPEC y CLAUDE, regla de privacidad en el CLAUDE.md raíz y en los agentes.
- [x] **1. Cerebro**: `demos.json` guarda solo lo que no se puede deducir (problema y solución en lenguaje de cliente, para quién es, si está lista para clientes, URL, repo, puerto, rutas, cuentas de prueba sin contraseñas). `src/lib/catalogo.ts` lee en vivo de cada proyecto el resto (stack, estado de su `CLAUDE.md`, documentos, último commit, cambios sin commit, variables sin valor), así no hay copias que se desactualicen. `voz.md`, `aprendizajes.md`, historial y reglas se leen de la raíz. Comando `npm run catalogo`.
- [x] **2. Lanzador**: `node demo.mjs <proyecto> [local|prod]`, más `status`, `stop <proyecto|todo>` y `log`. Instala si falta, puerto fijo por proyecto (si otro programa lo ocupa, usa +100), escucha solo en `127.0.0.1`, espera a que la página cargue y abre el navegador. Solo apaga procesos que ella encendió. Lógica en `src/lib/lanzador.ts` (la reutiliza el panel). Solo Windows.
- [x] **3. Panel de demos**: panel en `http://localhost:4000` (tarjeta por proyecto: encender, apagar, abrir local/publicada, estado en vivo cada 4 s, detalles y registro). Modo presentación en `/presentar`: solo demos listas para clientes, problema → solución → para quién y la demo funcionando en vista celular o computador. Seguridad: solo atiende si se entra por `localhost`/`127.0.0.1` (contra DNS rebinding), órdenes de otro origen rechazadas, no se puede meter en un iframe.
- [x] **4. Captación y precios**: brief por tipo de trabajo (web, tienda, reservas, automatización, IA) en `clientes/<id>/` (`brief.json`, `brief.md`, `cotizacion.json`). Referencia de mercado con fecha y fuentes en `precios/referencia.json`; TRM oficial con `npm run trm`. Precio sugerido = mercado según alcance × tipo de cliente × urgencia − descuento de lanzamiento × aprendizaje, nunca por debajo del mínimo. Aprende de lo aceptado (mediana, desde 2 del mismo tipo) y de los rechazos por precio (tope), entre ×0,7 y ×1,3. Propuesta en lenguaje simple, en la moneda del cliente, exportable a PDF desde el navegador.
- [x] **5. Generador**: con la cotización «Aceptada», desde la ficha del cliente o `npm run nuevo -- <cliente> [Nombre]` crea `proyectos/<Nombre>/` a partir de `plantillas/` (base · panel con usuario en Firebase · fotos en Cloudinary): SPEC con las fases y lo vendido como casillas, CLAUDE.md de proyecto de cliente y `.env.local.example`. Solo entrega si instala, prueba, pasa lint y compila; commit como `desarrojoss` y repo **privado** (reintentable si GitHub falla). No crea cuentas ni despliega: eso es la fase 0 de cada proyecto.
- [x] **6. Tablero de clientes**: `/tablero` agrupa por etapa (en desarrollo, esperando respuesta, por cotizar, entregados, no se hicieron) con fase actual, pendientes, próxima entrega, precio, estado de pago, total por cobrar y alertas (anticipo, atrasos, propuesta sin respuesta o vencida, entregado sin cobrar). `/clientes/<id>/seguimiento`: avance leído en vivo del `SPEC.md` del proyecto, entrega, pendientes (míos o del cliente), pagos (se anulan, no se borran), notas e historial completo. Datos propios en `clientes/<id>/seguimiento.json`.
- [x] **7. Cierre**: recorrido completo brief → propuesta → proyecto (repo privado real) → seguimiento → demo encendida → cobro final, clonado desde cero y [DOCUMENTACION.md](DOCUMENTACION.md). **Versión 1 completa (2026-11-29).**

## Versión 2: agentes (2026-11-29)
Joss: "no te pedí un frontend; quería una fábrica de muchos agentes que traigan clientes y analicen lo que quieren, como un project manager, con un orquestador".
- [x] Borrado el panel web (Next.js, páginas, componentes, proxy). Se conserva el motor probado (`src/lib/`), el generador, las demos y los precios.
- [x] `npm run f`: única puerta de los agentes a los datos de clientes, con las mismas validaciones.
- [x] 18 agentes en `.claude/agents/` (comercial, proyecto, producción, negocio) y el orquestador en `CLAUDE.md`.
- [x] Prospectos en `clientes/<id>/prospecto.md`; "inicia día" corre todo el flujo y envía los correos sin preguntar.
- [x] IVA: no se suma; `finanzas` y `cotizador` vigilan el tope de 3.500 UVT.

## Condiciones comerciales (decididas el 2026-11-29)
- COP en Colombia; otro país en USD o su moneda. La referencia de mercado es colombiana.
- Descuento bajo mercado: 30 % al empezar, 20 % tras 3 proyectos entregados, 10 % tras 8. Hay precio mínimo por tipo.
- Cobro 50 % al iniciar y 50 % al entregar; mantenimiento mensual opcional; servicios de terceros los paga el cliente. Propuesta válida 15 días.
