# Fábrica de Proyectos: documentación completa

**El único documento necesario para entender la fábrica de punta a punta.** Para una persona o un agente que llega sin contexto. Si algo se contradice con otro `.md`, manda este (y por encima, el código).

- **Versión:** 1, completa (fases 0 a 7) · **Fecha:** 2026-11-29
- **Dueño:** Joss, marca DesarroJoss. Todo se responde y documenta en español.
- **Repo:** `desarrojoss/FabricaDeProyectos`, **privado**, rama `main`.
- Otros archivos: [CLAUDE.md](CLAUDE.md) (reglas para agentes) · [SPEC.md](SPEC.md) (alcance y fases) · [README.md](README.md) (arranque rápido).

---

## 1. Qué es

El centro de operaciones privado de DesarroJoss. Sirve para:

1. **Saber** en qué va cada proyecto propio, leyendo sus documentos en vivo.
2. **Ejecutar y mostrar** las demos, también delante de un cliente.
3. **Atender clientes:** brief → precio → propuesta en PDF → proyecto nuevo con su repo → seguimiento y cobros.

Es una app local en Next.js. **No se despliega**: enciende procesos en el PC y guarda datos de clientes.

### Reglas que no se rompen
- **Privada:** nunca en TikTok, ni en el Portafolio, ni como repo público.
- **`clientes/` nunca entra en git.**
- **Los proyectos de clientes** no salen en contenido ni en el Portafolio sin permiso del cliente.
- El servidor escucha solo en `127.0.0.1`.
- La fábrica **sugiere**; el precio y las decisiones son de Joss.

## 2. Arranque

```bash
npm run panel      # compila y arranca; abrir http://localhost:4000  (usar este)
npm run dev        # modo desarrollo, mismo puerto
```

El panel se cierra cerrando su terminal (Ctrl+C). **Las demos encendidas siguen vivas:** apagarlas con `node demo.mjs stop todo`.

| Comando | Qué hace |
|---|---|
| `npm run catalogo [-- <id>]` | Foto en vivo de los proyectos propios; con id: rutas, cuentas y estado. `--json` |
| `node demo.mjs <id> [local\|prod]` | Enciende una demo o abre la publicada. `--no-abrir` |
| `node demo.mjs status` · `stop <id\|todo>` · `log <id>` | Estado, apagar, ver mensajes del servidor |
| `npm run nuevo -- <cliente> [Nombre]` | Crea el proyecto de un cliente aceptado. `--modulos=admin,imagenes` · `--sin-github` · `--subir` |
| `npm run trm` | Actualiza el dólar (TRM oficial, datos.gov.co) |
| `npm test` · `npm run lint` · `npm run build` | Verificación |

## 3. Pantallas

| Ruta | Para quién | Qué hay |
|---|---|---|
| `/` | Joss | Demos: encender, apagar, abrir, estado cada 4 s, detalles y avisos |
| `/registro/<id>` | Joss | Mensajes del servidor de una demo |
| `/tablero` | Joss | Clientes por etapa, alertas y total por cobrar |
| `/clientes` | Joss | Lista y alta (elige el tipo de trabajo) |
| `/clientes/<id>` | Joss | Brief, precio sugerido explicado, cotización e historial de precios |
| `/clientes/<id>/editar` | Joss | Editar el brief |
| `/clientes/<id>/propuesta` | **Cliente** | Propuesta imprimible → «Guardar como PDF» |
| `/clientes/<id>/proyecto` | Joss | Crear el proyecto o subirlo a GitHub |
| `/clientes/<id>/seguimiento` | Joss | Avance, entrega, pendientes, pagos, notas e historial |
| `/precios` | Joss | Referencia de mercado, fuentes, descuento y aprendizaje |
| `/presentar`, `/presentar/<id>` | **Cliente** | Problema → solución → demo en celular o computador |

**Delante de un cliente se abre `/presentar` directamente.** Las demás (salvo la propuesta, y esa mejor como PDF) tienen información interna.

## 4. El recorrido con un cliente

1. **Brief** (`/clientes` → tipo de trabajo: web, tienda, reservas, automatización, IA). «El problema» y «lo que quiere lograr» salen tal cual en la propuesta y en el repo del proyecto: en palabras del cliente y sin datos personales.
2. **Precio:** revisar el sugerido, poner el real, guardar. Fuera de Colombia propone USD; otra moneda pide cuántos pesos vale.
3. **Propuesta:** «Ver propuesta (PDF)» → «Guardar como PDF». Marcar **Enviada**.
4. **Respuesta:** **Aceptada**, o **Rechazada** indicando si fue por precio (así aprende).
5. **Anticipo del 50 %:** registrarlo en Seguimiento antes de empezar.
6. **Proyecto:** botón «Proyecto» → revisar nombre y bloques → Crear.
7. **Construcción:** trabajar en `proyectos/<Nombre>/`, fase por fase. Al cerrar cada una, marcar `[x]` en su `SPEC.md`, también en «Lo que se vendió».
8. **Entrega:** marcar **Entregada** y registrar el saldo.

## 5. Cómo está hecha

```
demos.json            catálogo de proyectos propios (solo lo que no se puede deducir)
precios/referencia.json  mercado, fuentes, descuentos, mínimos, multiplicadores, TRM
plantillas/           base · admin · imagenes  (lo que copia el generador)
demo.mjs              lanzador por terminal
scripts/              catalogo.ts · nuevo.ts · trm.ts
src/proxy.ts          seguridad de todo el panel
src/app/              pantallas y acciones del servidor
src/components/       formularios y vista de demo
src/lib/
  catalogo.ts         lee en vivo cada proyecto y la marca
  lanzador.ts         encender, apagar y estado de demos
  seguridad.ts        qué direcciones se atienden
  presentacion.ts     lista blanca de lo que ve un cliente
  trabajos.ts         preguntas del brief, textos y fases de la propuesta
  precios.ts          cálculo, aprendizaje, monedas
  clientes.ts         briefs y cotizaciones
  propuesta.ts        lista blanca de la propuesta
  generador.ts        crea proyectos de clientes
  seguimiento.ts      tablero, pagos, entregas, historial
  *.test.ts           pruebas (carpetas temporales; no tocan datos reales)
clientes/             DATOS REALES, fuera de git
.demos/               procesos encendidos y sus logs, fuera de git
```

Stack: Next.js 16.4 (App Router, Server Actions) + TypeScript, CSS propio, sin base de datos. Node 24 ejecuta los `.ts` directamente. Dependencias de ejecución: solo Next y React.

**Idea central: no copiar lo que se puede leer.** Estado, tecnologías y avance salen de los archivos de cada proyecto en el momento. La marca (`marca/voz.md`, `marca/aprendizajes.md`, `contenido/historial.md`, `CLAUDE.md` raíz) se lee de la raíz de DesarroJoss.

## 6. Datos

| Archivo | Contenido | En git |
|---|---|---|
| `demos.json` | `id, nombre, carpeta, tipo, listaParaCliente, nota, problema, solucion, paraQuien, urlProduccion, repo, repoPublico, puerto, rutas, cuentas` (sin contraseñas) | Sí |
| `precios/referencia.json` | Referencia y reglas comerciales | Sí |
| `clientes/<id>/brief.json` + `brief.md` | Brief | **No** |
| `clientes/<id>/cotizacion.json` | Precio, moneda, tasa, estado, cálculo e historial | **No** |
| `clientes/<id>/proyecto.json` | Carpeta, bloques, repo, error de GitHub | **No** |
| `clientes/<id>/seguimiento.json` | Entrega, pendientes, pagos, notas | **No** |

Se escribe con archivo temporal y renombrado (briefs, cotizaciones y seguimiento). Un archivo dañado se informa y no se sobrescribe. Borrar un cliente = borrar a mano su carpeta (no hay botón). Eso también quita sus datos del aprendizaje y del conteo de entregados.

**Agregar un proyecto propio al catálogo:** nueva entrada en `demos.json` (puerto único, distinto de 4000) y `npm test`. Si `listaParaCliente` es `false`, explicar por qué en `nota`. Los textos `problema`, `solucion` y `paraQuien` los lee el cliente: sin jerga. En `/presentar` solo salen los de `tipo: "demo"` y `listaParaCliente: true`.

## 7. Precios

```
mercado   = mínimo del rango + (máximo − mínimo) × tamaño del alcance (0 a 1, según respuestas)
fórmula   = mercado × tipo de cliente × urgencia × (1 − descuento)       → redondeo a 50.000
sugerido  = máximo( precio mínimo , fórmula × aprendizaje )
```

- **Descuento:** 30 % al empezar · 20 % desde 3 entregados · 10 % desde 8.
- **Tipo de cliente:** persona ×0,85 · negocio pequeño ×1 · pyme ×1,2 · empresa ×1,5. **Urgente:** ×1,2.
- **Aprendizaje** (por tipo de trabajo): con 2 o más aceptadas, mediana de «cobrado ÷ fórmula»; un rechazo **por precio** por encima de todo lo aceptado pone un tope 5 % por debajo. Siempre entre ×0,7 y ×1,3.
- Al responderse una cotización, su cálculo queda congelado.
- **Cobro:** 50 % + 50 %; mantenimiento mensual opcional; servicios de terceros los paga el cliente; propuesta válida 15 días.
- **Decidido por Joss:** moneda, escala de descuento, existencia de un mínimo y forma de cobro. **Propuesto por la fábrica y pendiente de su revisión:** valores de los mínimos, multiplicadores, urgencia, validez y plazos.

**Actualizar la referencia** (manual): pedir en el chat «actualiza los precios de la fábrica». El procedimiento está en CLAUDE.md. El panel avisa pasados 90 días. Las fuentes son sobre todo empresas que venden el servicio: es orientación, no una medición del mercado.

## 8. Generador

Requisito: cotización **Aceptada** o **Entregada**.

| Bloque | Trae |
|---|---|
| base (siempre) | Next.js + Tailwind, página inicial sin indexar, prueba, lint, `.gitignore`, `AGENTS.md` |
| `admin` | Login con Firebase (REST + cookie de sesión verificada en servidor), lista de correos permitidos (`ADMIN_EMAIL`), `proxy.ts`, panel vacío |
| `imagenes` (requiere `admin`) | Subida firmada a Cloudinary, `imagenValida()`, componente `SubirFoto` (aún sin colocar en ninguna página) |

Orden: valida → escribe → `npm install` → pruebas → lint → build → git (comprueba el autor) → commit → repo **privado** → push.

- Nunca escribe sobre una carpeta existente ni sube a un repo que no haya creado.
- Si falla antes del commit, borra solo su carpeta. Si falla GitHub, conserva el proyecto y se reintenta («Subir a GitHub» o `--subir`).
- Al repo van: nombre del negocio, problema, objetivo, alcance y plazo. **No van:** persona, contacto, presupuesto, precio ni notas.
- No crea cuentas ni despliega: es la **fase 0** de cada proyecto.
- Versiones fijas en `generador.ts`. `plantillas/` no pasa por el lint ni el tsc de la fábrica: **si se cambia, generar un proyecto real y compilarlo.**

**Formato que lee el tablero** en el `SPEC.md` del proyecto (no cambiarlo): bajo `## Fases`, líneas `- [ ] **N. Título**: …`; bajo `## Lo que se vendió`, líneas `- [ ] …`.

## 9. Tablero y seguimiento

- **Etapas:** por cotizar (sin cotización o borrador) · esperando respuesta · en desarrollo · entregados · no se hicieron.
- **Pagos:** solo con cotización aceptada o entregada; sin fecha futura; los «del proyecto» no pueden superar lo que falta; mantenimiento y otros no descuentan saldo. **Se anulan, no se borran.** Con pagos vigentes no se cambia la moneda.
- **Alertas:** falta anticipo · avance sin anticipo · sin proyecto · sin próxima entrega · entrega en ≤ 3 días o atrasada · enviada hace ≥ 5 días o vencida · todas las fases cerradas sin marcar «Entregada» · entregada con fases o ventas sin marcar · entregada sin cobrar · pagado mayor que el precio · carpeta o fases ilegibles.
- Es un registro de lo que Joss anota: **no cobra, no factura, no es contabilidad.**

## 10. Seguridad

| Riesgo | Defensa |
|---|---|
| Alguien de la red abre el panel | Escucha solo en `127.0.0.1` |
| Una web maliciosa apunta su dominio al PC (DNS rebinding) | `proxy.ts` solo atiende `localhost:4000` y `127.0.0.1:4000` |
| Otra web envía órdenes (CSRF) | Next compara origen y dirección en las Server Actions |
| Meter el panel en un iframe | `X-Frame-Options: DENY` y `frame-ancestors 'none'` |
| Salir de las carpetas con la URL | Ids validados; las demos solo se aceptan si están en el catálogo |
| Filtrar datos internos al cliente | `vistaCliente()` y `propuestaPara()` copian campo por campo (listas blancas) |
| Secretos | `.env*` ignorado; del `.env` solo se leen nombres de variables, nunca se muestran valores |
| Matar un programa ajeno | Antes de apagar se comprueba que el proceso es de ese proyecto |

El panel **no tiene usuario ni contraseña**: quien use la sesión de Windows de este PC lo ve todo. No publicarlo, no abrir túneles hacia él.

## 11. Respaldo y recuperación

**Lo que git NO guarda y hay que copiar aparte:**
- `clientes/` (briefs, precios, **pagos**). Copiarla con frecuencia a un lugar privado.
- El `.env.local` de cada proyecto (se pueden volver a generar desde cada servicio, pero cuesta).

**PC nuevo:**
1. Windows, Node 24, Git, Google Chrome y GitHub CLI (`gh auth login` como `desarrojoss`).
2. Recrear la carpeta `DesarroJoss/` (marca, contenido y `CLAUDE.md` raíz **no están en esta repo**: hay que copiarlos) y clonar en `DesarroJoss/proyectos/` la fábrica y cada proyecto.
3. Autor de git: en `~/.gitconfig-desarrojoss`, `user.name = desarrojoss` y `user.email = 322189278+desarrojoss@users.noreply.github.com`; en el git global, `includeIf "gitdir/i:<ruta>/DesarroJoss/proyectos/"` apuntando a ese archivo. Sin esto el generador se detiene y Vercel bloquea los despliegues.
4. En la fábrica: `npm ci`, `npm test`, `npm run panel`. Restaurar `clientes/` y los `.env.local`.

## 12. Trampas conocidas

- **Local = datos de producción:** las demos usan el mismo Firebase que la versión publicada.
- **Ordenia en local** muestra un aviso de desarrollo («1 Issue», `Date.now()` en `auth-server.ts`). No se ha corregido: es un cambio en Ordenia.
- **Iniciar sesión dentro del recuadro** de la presentación puede fallar con sitios publicados (cookies de otro sitio): usar «Abrir en ventana aparte».
- Las demos locales **comparten cookies** de `localhost`.
- **Turbopack se cae** si hay una ruta fija a un `.exe` en el código: la de `gh` se arma al ejecutar.
- `<form action={…}>` de React **vacía el formulario** aunque haya error: usar `useFormulario`.
- El dinero en formato `es-CO` lleva un **espacio especial** tras el `$` (afecta a búsquedas de texto en pruebas).
- No compilar un proyecto con su servidor de desarrollo encendido (comparten `.next`).
- Si `git push` se queda colgado, usar las credenciales de `gh` (comando en el `CLAUDE.md` raíz).
- El lanzador es **solo para Windows** (PowerShell, `taskkill`, `rundll32`).

## 13. Qué se probó y qué no

**Probado:** pruebas automáticas (`npm test`, 44 al cerrar la v1); en cada fase, recorridos en navegador real con guiones de Playwright desechables (no versionados). En el cierre: recorrido completo de brief a cobro final con **repo privado real en GitHub** (29/29), y clonado desde cero de la fábrica y del proyecto generado (instalan, prueban, pasan lint y compilan). El aviso de «entregada con fases sin marcar» se añadió después del recorrido y se comprobó con su prueba y en el panel.

**No probado:** entrar con un usuario válido y subir una foto en un proyecto generado (necesita cuentas reales: fase 0); iniciar sesión dentro del recuadro de presentación; recuperar todo en un PC realmente distinto (el clonado se hizo en este).

## 14. Lo que no hace

- Encender proyectos de clientes desde el panel o `demo.mjs` (se corren con `npm run dev` en su carpeta).
- Respaldar `clientes/`.
- Investigar precios sola, calcular IVA o impuestos, facturar o cobrar.
- Enviar propuestas o mensajes a clientes.
- Crear cuentas o desplegar.

## 15. Historia

| Fase | Entregó |
|---|---|
| 0 Base | Carpeta, repo privado, app local, reglas de privacidad |
| 1 Cerebro | Catálogo con lectura en vivo |
| 2 Lanzador | `demo.mjs` |
| 3 Panel | Panel de demos y modo presentación |
| 4 Captación y precios | Briefs, referencia de mercado, calculadora que aprende, propuesta PDF |
| 5 Generador | Proyectos de clientes desde plantillas |
| 6 Tablero | Seguimiento, entregas y pagos |
| 7 Cierre | Recorrido completo, GitHub real, esta documentación |
