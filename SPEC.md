# SPEC — Fábrica de Proyectos

Fuente de verdad del alcance. Se construye completa, por fases; Joss da la orden de cada una.

## Qué es
Centro de operaciones privado de DesarroJoss: lo sabe todo de la marca y de sus proyectos, ejecuta y muestra las demos, y crea en `proyectos/` lo que pidan los clientes.

## Decisiones (2026-11-29)
- **Privada**: repo privado `desarrojoss/FabricaDeProyectos`. Nunca es tema en TikTok ni card en el Portafolio.
- **Solo local, sin despliegue**: arranca procesos en el PC. El servidor escucha solo en `127.0.0.1` (puerto 4000) para que nadie en la red pueda usarlo.
- **Datos de clientes** (`clientes/`): gitignored, solo en el PC de Joss. No tienen respaldo en git.
- **Precios**: la fábrica aprende de los precios en tendencia y propone. Hasta que DesarroJoss tenga fama, se cobra más barato que el mercado. El precio final depende de lo que pide el cliente y de qué cliente es; decide Joss.
- Credenciales en `.env.local` (con `.env.local.example` versionado). Repos de clientes privados.
- Stack: Next.js (App Router) + TypeScript, CSS sin framework. Sin Cache Components: es una app local y todo se lee en vivo.

## Fases
Cada fase termina verificada de punta a punta, con commit y push.

- [x] **0. Base**: carpeta, repo privado, autor de git `desarrojoss`, Next.js, `.gitignore`, SPEC y CLAUDE, regla de privacidad en el CLAUDE.md raíz y en los agentes.
- [x] **1. Cerebro**: `demos.json` guarda solo lo que no se puede deducir (problema y solución en lenguaje de cliente, para quién es, si está lista para clientes, URL, repo, puerto, rutas, cuentas de prueba sin contraseñas). `src/lib/catalogo.ts` lee en vivo de cada proyecto el resto (stack, estado de su `CLAUDE.md`, documentos, último commit, cambios sin commit, variables sin valor), así no hay copias que se desactualicen. `voz.md`, `aprendizajes.md`, historial y reglas se leen de la raíz. Comando `npm run catalogo`.
- [x] **2. Lanzador**: `node demo.mjs <proyecto> [local|prod]`, más `status`, `stop <proyecto|todo>` y `log`. Instala si falta, puerto fijo por proyecto (si otro programa lo ocupa, usa +100), escucha solo en `127.0.0.1`, espera a que la página cargue y abre el navegador. Solo apaga procesos que ella encendió. Lógica en `src/lib/lanzador.ts` (la reutiliza el panel). Solo Windows.
- [x] **3. Panel de demos**: panel en `http://localhost:4000` (tarjeta por proyecto: encender, apagar, abrir local/publicada, estado en vivo cada 4 s, detalles y registro). Modo presentación en `/presentar`: solo demos listas para clientes, problema → solución → para quién y la demo funcionando en vista celular o computador. Seguridad: solo atiende si se entra por `localhost`/`127.0.0.1` (contra DNS rebinding), órdenes de otro origen rechazadas, no se puede meter en un iframe.
- [ ] **4. Captación y precios**: brief por tipo de trabajo (web, tienda, reservas, automatización, IA) en `clientes/<cliente>/brief.md`. Referencia de precios en tendencia con fecha y fuentes, actualizada por investigación web. Calculadora: referencia de mercado → descuento de lanzamiento (configurable) → ajuste por alcance y tipo de cliente → precio sugerido que Joss edita. Aprende de lo que Joss cobra y de si el cliente aceptó. Propuesta en lenguaje no técnico (problema, solución, alcance, fases, tiempos, precio) exportable a PDF.
- [ ] **5. Generador**: de un brief aprobado crea `proyectos/<Nombre>/` (Next.js full-stack, SPEC, CLAUDE, `.env.local.example`, repo privado con `gh`), con plantillas basadas en Ordenia y Agendia (admin, Firebase, Cloudinary).
- [ ] **6. Tablero de clientes**: por cliente/proyecto: fase actual, pendientes, próxima entrega, historial, precio y estado de pago.
- [ ] **7. Cierre**: recorrido completo (brief → propuesta → proyecto creado → demo levantada) y un `DOCUMENTACION.md` único.

## Por definir (se pregunta antes de la fase que lo necesite)
- Fase 4: moneda y mercado de referencia de los precios, y porcentaje inicial de descuento.
