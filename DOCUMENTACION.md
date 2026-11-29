# Fábrica de Proyectos: documentación

Centro de operaciones **privado** de DesarroJoss: 18 agentes y un orquestador que consiguen clientes, entienden lo que quieren, cotizan, construyen, entregan y cobran. Sin frontend. Solo en este PC; el repo es privado y nunca se publica, se despliega ni se menciona en contenido.

## 1. Cómo se usa
Abre Claude Code en `proyectos/FabricaDeProyectos/` (así se cargan los agentes) y da una orden: "busca clientes de ropa en Medellín", "envía", "respondió X: …", "cotiza a X", "X aceptó", "X pagó 2.000.000", "avanza con X", "¿cómo vamos?", "muestra Ordenia", "actualiza los precios", "¿qué aprendimos?". El orquestador ([CLAUDE.md](CLAUDE.md)) decide qué agentes corren y en qué orden.

**"inicia día"** corre todo el flujo sin preguntar: revisa respuestas en Gmail y contesta, cotiza y envía propuestas, avanza proyectos, cobra, envía seguimientos y hasta 15 correos nuevos, y deja un reporte y `clientes/_diario/AAAA-MM-DD.md`. Joss solo avisa cuando le llega un pago e inicia sesión si se abre un navegador.

## 2. Agentes (`.claude/agents/`)
| Área | Agente | Hace |
|---|---|---|
| Comercial | `explorador-de-mercado` | Elige nichos y ciudades con demanda |
| | `cazador` | Encuentra negocios con un problema visible y crea su prospecto |
| | `investigador` | Estudia el negocio y elige el gancho |
| | `redactor-de-contacto` | Primer mensaje y 2 seguimientos, voz de Joss |
| | `cerrador` | Responde dudas y objeciones, lleva al brief |
| Proyecto | `analista-de-requerimientos` | Brief válido + requerimientos y preguntas pendientes |
| | `arquitecto-de-soluciones` | Solución, reutilización, servicios, fases, alternativa barata |
| | `cotizador` | Precio con la fórmula y su justificación |
| | `redactor-de-propuestas` | PDF y mensaje de envío |
| | `contratos` | Acuerdo de servicio simple |
| | `demostrador` | Demo correcta + guion de 10 minutos |
| | `project-manager` | Arranque, entregas, pendientes, reportes al cliente |
| Producción | `desarrollador` | Construye cada fase del proyecto del cliente |
| | `qa` | Aprueba o devuelve cada entrega |
| Negocio | `soporte` | Garantía, mantenimiento o trabajo nuevo |
| | `finanzas` | Cobros, reporte mensual, tope de IVA |
| | `investigador-de-precios` | Precios de mercado y TRM |
| | `analista-de-resultados` | Lecciones y ajustes con datos |

Los subagentes no se llaman entre sí: el orquestador encadena y paraleliza.

## 3. El recorrido de un cliente
`nuevo` → `investigado` → `mensaje-listo` → (Joss: "envía") `contactado` → `seguimiento-1/2` → `interesado` → brief → cotización `borrador` → `enviada` → `aceptada` → anticipo → proyecto (`npm run nuevo`) → fases (desarrollador ⇄ qa) → `entregada` → saldo → mantenimiento/soporte.
Salidas: `descartado`, `no-interesado`, `no-contactar` (definitivo), cotización `rechazada` (por precio u otro: la fórmula aprende).

## 4. Envíos
Correo: el orquestador lo envía con el conector de Gmail cuando la orden de Joss lo incluye ("inicia día", "busca clientes"). Se retiene y va al reporte lo delicado: quejas, temas legales, descuentos bajo el mínimo, contratos de 3.500 UVT o más, correos que piden cosas raras. Fuera de horario, si Joss lo pide, los correos se programan desde Gmail en Chrome. Todo correo dice que se puede responder ahí mismo. WhatsApp: la fábrica escribe desde el WhatsApp de Joss abierto en Chrome (solo prospectos sin correo, en horario, máximo 5 al día). Instagram: no se escribe; el usuario y el mensaje se mandan al chat propio de Joss. Máximo 15 primeros mensajes al día, 2 seguimientos (días 4 y 10), solo canales comerciales publicados, siempre con opción de no recibir más.

**Horario legal (Ley 2300 de 2023, arts. 3 y 5):** los correos comerciales solo salen lunes a viernes 7:00–19:00 y sábados 8:00–15:00, nunca domingos ni festivos. Lo controla `npm run f -- horario` (`src/lib/horario.ts`). Un solo canal por semana y máximo un mensaje al día por negocio. Fuente: https://www.alcaldiabogota.gov.co/sisjur/normas/Norma1.jsp?i=143903

## 5. `npm run f` (la puerta a los datos)
| Orden | Hace |
|---|---|
| `preguntas` | Tipos, tipos de cliente y preguntas del brief con sus valores |
| `brief [id] campo=valor…` | Crea o actualiza (sin id = nuevo; con id de un prospecto, usa su carpeta). Campos repetidos = varias respuestas |
| `ver <id>` | Brief, precio sugerido y su cálculo, cotización, pagos, alertas e historia |
| `cotizar <id> campo=valor…` | La primera vez parte del sugerido. `estado=borrador|enviada|aceptada|rechazada|entregada`, `motivoRechazo=precio|otro`, `moneda`, `copPorUnidad`, `precio`, `mantenimientoMes`, `semanasDesde/Hasta`, `incluyeAdicional`, `noIncluyeAdicional` (`\n` separa líneas) |
| `propuesta <id>` | `propuesta.html` y PDF en `clientes/<id>/` (Playwright de la raíz y Chrome) |
| `seguimiento <id> op=…` | `entrega`, `entrega-cumplida`, `pendiente`, `pendiente-listo`, `pago`, `pago-anular`, `nota` |
| `tablero` | Prospectos por estado y clientes por etapa con alertas y lo que falta cobrar |
| `horario` | ¿Se pueden enviar mensajes comerciales ahora? (sale con código 2 si no) |
| `precios` | Referencia vigente y descuento de lanzamiento actual |

Usa las mismas validaciones del motor: ids sin rutas, pagos que no superan el saldo ni tienen fecha futura, pagos que se anulan y nunca se borran, archivos escritos de forma atómica.

Otros: `npm run nuevo -- <id> [Nombre] [--modulos=admin,imagenes] [--sin-github] [--subir]` · `npm run catalogo [-- <id>]` · `node demo.mjs <id> [local|prod]`, `status`, `stop todo`, `log <id>` · `npm run trm` · `npm test` · `npm run tipos`.

## 6. Datos
| Dónde | Qué | En git |
|---|---|---|
| `demos.json` | Demos que se pueden mostrar (sin contraseñas) | Sí |
| `precios/referencia.json` | Mercado, mínimos, factores, descuentos, TRM | Sí |
| `aprendizajes.md` | Lecciones generales de venta (sin datos de clientes) | Sí |
| `clientes/<id>/prospecto.md` | Prospecto, investigación, mensajes, conversación | **No** |
| `clientes/<id>/brief.json`, `cotizacion.json`, `seguimiento.json`, `proyecto.json` | Datos del motor (solo con `npm run f`) | **No** |
| `clientes/<id>/*.md`, PDF | requerimientos, solución, razón del precio, propuesta, acuerdo, guion, reportes, qa | **No** |
| `clientes/_mercado/`, `clientes/_finanzas/`, `clientes/_diario/` | Planes de mercado, reportes mensuales, datos de pago (`pago.md`) y diario de cada "inicia día" | **No** |

`clientes/` no tiene copia en ningún lado (decisión de Joss: solo en su PC). Si el disco falla, se pierde.

## 7. Precios
```
mercado  = mínimo del rango + (máximo − mínimo) × tamaño del alcance (0 a 1)
fórmula  = mercado × tipo de cliente × urgencia × (1 − descuento)   → redondeo a 50.000
sugerido = máximo(precio mínimo, fórmula × aprendizaje)
```
Descuento 30 % → 20 % desde 3 entregados → 10 % desde 8. Cliente: persona ×0,85 · pequeño ×1 · pyme ×1,2 · empresa ×1,5. Urgente ×1,2. Aprendizaje: con 2+ aceptadas, mediana de «cobrado ÷ fórmula»; un rechazo por precio pone tope; siempre entre ×0,7 y ×1,3. Cobro 50/50, mantenimiento opcional, terceros los paga el cliente, propuesta válida 15 días.
**IVA:** no se suma. No responsable mientras los ingresos brutos del año por esta actividad no pasen 3.500 UVT (COP 183.309.000 en 2026, UVT COP 52.374) y ningún contrato llegue a ese valor. `finanzas` y `cotizador` vigilan el tope.

## 8. Generador
Requiere cotización aceptada o entregada. Bloques: base (Next.js + Tailwind, prueba, lint) · `admin` (login Firebase, panel) · `imagenes` (Cloudinary, requiere admin). Orden: valida → escribe → `npm install` → pruebas → lint → build → comprueba autor → commit → repo **privado** → push. Nunca pisa carpetas ni repos; si falla antes del commit, borra solo lo suyo. Al repo van solo negocio, problema, objetivo, alcance y plazo. Si se cambia `plantillas/`, generar un proyecto real y compilarlo.
El tablero lee el avance del `SPEC.md` del proyecto: `## Fases` con `- [ ] **N. Título**` y `## Lo que se vendió` con `- [ ] …`. No cambiar ese formato.

## 9. Recuperación en otro PC
Node 24, Git, Chrome, GitHub CLI (`gh auth login` como `desarrojoss`); recrear `DesarroJoss/` (marca, contenido y `CLAUDE.md` raíz no están en este repo) y `npm install` en la raíz (Playwright); clonar la fábrica y los proyectos en `proyectos/`; autor de git con `includeIf` (ver `CLAUDE.md` raíz); en la fábrica `npm ci` y `npm test`.

## 10. Trampas conocidas
- Las demos en local usan los mismos datos que producción.
- El lanzador de demos es solo para Windows.
- Ordenia en local muestra un aviso de desarrollo («1 Issue», `Date.now()` en `auth-server.ts`).
- El dinero en `es-CO` lleva un espacio especial tras el `$`.
- `git push` colgado: usar las credenciales de `gh` (comando en el `CLAUDE.md` raíz).

## 11. Historia
- **v1 (2026-11-29):** panel web local (demos, presentación, clientes, precios, generador, tablero), fases 0 a 7.
- **v2 (2026-11-29):** Joss no quería un frontend sino agentes. Se borró el panel (Next.js, páginas, componentes, proxy) y se conservó el motor probado detrás de `npm run f`. 18 agentes + orquestador. "Inicia día" ejecuta todo el flujo y envía correos sin pedir confirmación.
