// Preguntas del brief por tipo de trabajo. "puntos" mide el tamaño del alcance (ubica el
// precio dentro del rango de mercado) e "incluye" es la frase que lee el cliente en la
// propuesta: lenguaje simple, sin jerga.

export type Opcion = { valor: string; texto: string; puntos: number; incluye?: string };
export type Pregunta = { id: string; texto: string; varias?: boolean; opciones: Opcion[] };
export type Trabajo = { nombre: string; solucion: string; preguntas: Pregunta[]; fases: [string, string][]; noIncluye: string[] };

const o = (valor: string, texto: string, puntos: number, incluye?: string): Opcion => ({ valor, texto, puntos, incluye });
const uno = (id: string, texto: string, ...opciones: Opcion[]): Pregunta => ({ id, texto, opciones });
const varias = (id: string, texto: string, ...opciones: Opcion[]): Pregunta => ({ id, texto, varias: true, opciones });

const FASES: [string, string][] = [
  ["Entender", "Definimos juntos qué necesitas y qué queda dentro del trabajo."],
  ["Diseñar", "Te muestro cómo se va a ver y funcionar antes de construirlo."],
  ["Construir", "Lo armo por partes y vas viendo avances que puedes probar."],
  ["Probar y entregar", "Lo revisamos juntos, lo publico y te enseño a usarlo."],
];

export const TIPOS_CLIENTE = {
  persona: "Persona o emprendimiento que empieza",
  pequeno: "Negocio pequeño",
  pyme: "Pyme con varias personas",
  empresa: "Empresa",
} as const;

export const TRABAJOS = {
  web: {
    nombre: "Página web",
    solucion: "Una página propia donde tus clientes entienden qué ofreces y te contactan fácil, desde el celular o el computador.",
    preguntas: [
      uno("tamano", "¿Qué tan grande es?",
        o("una", "Una sola pantalla que resume todo", 0, "Una página de una sola pantalla con tu oferta y cómo contactarte"),
        o("varias", "Varias secciones (inicio, servicios, nosotros, contacto)", 3, "Un sitio con varias secciones: inicio, servicios, quiénes son y contacto"),
        o("grande", "Muchas páginas o varias líneas de negocio", 6, "Un sitio amplio con una página para cada servicio o línea de negocio")),
      uno("contenido", "¿Quién actualizará textos y fotos?",
        o("yo", "No hace falta cambiarlos seguido", 0),
        o("cliente", "El cliente quiere cambiarlos solo", 3, "Un acceso privado para que cambies textos y fotos cuando quieras")),
      varias("extras", "¿Qué más necesita?",
        o("contacto", "Formulario de contacto y botón de WhatsApp", 1, "Formulario de contacto y botón directo a tu WhatsApp"),
        o("google", "Aparecer mejor en Google y en el mapa", 2, "Preparación para que te encuentren en Google y en el mapa"),
        o("idiomas", "Más de un idioma", 2, "El contenido en dos idiomas"),
        o("medidas", "Saber cuánta gente entra y qué mira", 1, "Un reporte para saber cuántas personas entran y qué miran")),
    ],
    fases: FASES,
    noIncluye: ["Escribir todos los textos desde cero ni la sesión de fotos"],
  },
  tienda: {
    nombre: "Tienda o catálogo en línea",
    solucion: "Un catálogo propio donde tus clientes miran, eligen y te hacen el pedido completo, y tú lo ves ordenado.",
    preguntas: [
      uno("productos", "¿Cuántos productos?",
        o("pocos", "Hasta 30", 0, "Catálogo de hasta 30 productos"),
        o("medios", "Entre 30 y 200", 2, "Catálogo de hasta 200 productos"),
        o("muchos", "Más de 200", 5, "Catálogo de más de 200 productos, con buscador y filtros")),
      uno("pago", "¿Cómo pagan?",
        o("chat", "El pedido llega por WhatsApp y se paga aparte", 0, "El pedido llega armado a tu WhatsApp, con productos, cantidades y total"),
        o("linea", "Pago en línea en la misma tienda", 4, "Pago en línea dentro de la tienda")),
      varias("extras", "¿Qué más necesita?",
        o("panel", "Panel para manejar productos y pedidos", 3, "Un panel privado para manejar productos y pedidos"),
        o("inventario", "Control de inventario", 2, "Control de existencias que se descuenta con cada venta"),
        o("envios", "Costos de envío por zona", 2, "Costo de envío calculado según la zona"),
        o("cupones", "Cupones y descuentos", 1, "Cupones y descuentos")),
    ],
    fases: FASES,
    noIncluye: ["Cargar más productos de los acordados ni tomarles fotos"],
  },
  reservas: {
    nombre: "Reservas o citas en línea",
    solucion: "Tus clientes reservan solos a cualquier hora y solo ven las horas que de verdad están libres.",
    preguntas: [
      uno("equipo", "¿Cuántas personas atienden?",
        o("una", "Una", 0, "Agenda en línea para una persona"),
        o("varias", "Entre 2 y 10", 2, "Agenda en línea para tu equipo, cada persona con su horario"),
        o("muchas", "Más de 10 o varias sedes", 5, "Agenda en línea para varios equipos o sedes")),
      varias("extras", "¿Qué más necesita?",
        o("recordatorios", "Recordatorios automáticos", 3, "Recordatorios automáticos para que falte menos gente"),
        o("anticipo", "Cobrar un anticipo al reservar", 3, "Cobro de un anticipo al reservar"),
        o("cambios", "Que el cliente cancele o cambie su cita", 2, "Tu cliente puede cancelar o cambiar su cita sin escribirte"),
        o("panel", "Panel con reportes de citas", 2, "Un panel para ver la agenda y cómo va el negocio")),
    ],
    fases: FASES,
    noIncluye: ["El costo por mensaje o por cobro que cobren los servicios externos"],
  },
  automatizacion: {
    nombre: "Automatizar tareas repetitivas",
    solucion: "Lo que hoy haces a mano una y otra vez pasa a hacerse solo, con menos errores y más tiempo para tu negocio.",
    preguntas: [
      uno("tareas", "¿Cuántas tareas se van a automatizar?",
        o("una", "Una tarea clara", 0, "Una tarea repetitiva resuelta de principio a fin"),
        o("varias", "Entre 2 y 4 relacionadas", 3, "Hasta 4 tareas relacionadas trabajando juntas"),
        o("proceso", "Un proceso completo del negocio", 6, "Un proceso completo del negocio, de principio a fin")),
      uno("conexiones", "¿Cuántos programas hay que conectar?",
        o("pocos", "Uno o dos (por ejemplo, correo y hoja de cálculo)", 0, "Conexión entre los programas que ya usas"),
        o("varios", "Tres o más, o un programa propio del cliente", 4, "Conexión entre varios de tus programas para que compartan la información")),
      varias("extras", "¿Qué más necesita?",
        o("reportes", "Reportes que se arman solos", 2, "Reportes que se arman solos"),
        o("avisos", "Avisos por correo o WhatsApp", 1, "Avisos automáticos cuando pase algo importante"),
        o("panel", "Pantalla para revisar lo que pasó", 3, "Una pantalla para revisar qué se hizo y qué falló")),
    ],
    fases: [
      ["Entender", "Me muestras cómo lo haces hoy y definimos qué se automatiza."],
      ["Construir", "Armo la automatización y la pruebo con ejemplos tuyos."],
      ["Acompañar", "La usamos con casos reales y ajusto lo que haga falta."],
      ["Entregar", "Queda funcionando y te explico qué hacer si algo cambia."],
    ],
    noIncluye: ["Las suscripciones de los programas que se conecten"],
  },
  ia: {
    nombre: "Asistente con inteligencia artificial",
    solucion: "Un asistente que responde lo que más te preguntan, a cualquier hora, y te pasa la conversación cuando hace falta una persona.",
    preguntas: [
      uno("canal", "¿Dónde va a atender?",
        o("uno", "En un solo canal (WhatsApp o la página)", 0, "Asistente atendiendo en un canal: WhatsApp o tu página"),
        o("varios", "En varios canales", 3, "Asistente atendiendo en varios canales")),
      uno("tarea", "¿Qué debe hacer?",
        o("responder", "Responder preguntas frecuentes", 0, "Responde las preguntas frecuentes con la información de tu negocio"),
        o("tomar", "Además tomar datos, pedidos o citas", 3, "Responde y además toma datos, pedidos o citas"),
        o("sistemas", "Además consultar o cambiar datos en los programas del negocio", 6, "Responde y consulta la información de tus programas")),
      varias("extras", "¿Qué más necesita?",
        o("persona", "Pasar la conversación a una persona", 1, "Pasa la conversación a una persona cuando hace falta"),
        o("historial", "Ver las conversaciones y qué preguntan", 2, "Un lugar para ver las conversaciones y qué te preguntan más")),
    ],
    fases: [
      ["Entender", "Reunimos las preguntas y respuestas reales de tu negocio."],
      ["Preparar", "Configuro el asistente con tu información y tu forma de hablar."],
      ["Probar", "Lo probamos con casos reales antes de que hable con tus clientes."],
      ["Encender y ajustar", "Queda atendiendo y corrijo sus respuestas las primeras semanas."],
    ],
    noIncluye: ["El costo por mensaje de WhatsApp ni el uso del servicio de inteligencia artificial"],
  },
} satisfies Record<string, Trabajo>;

export type TipoTrabajo = keyof typeof TRABAJOS;
export type TipoCliente = keyof typeof TIPOS_CLIENTE;
export type Respuestas = Record<string, string[]>;

export const esTrabajo = (v: unknown): v is TipoTrabajo => typeof v === "string" && Object.hasOwn(TRABAJOS, v);
export const esTipoCliente = (v: unknown): v is TipoCliente => typeof v === "string" && Object.hasOwn(TIPOS_CLIENTE, v);

const elegidas = (pregunta: Pregunta, respuestas: Respuestas) =>
  pregunta.opciones.filter((op) => respuestas[pregunta.id]?.includes(op.valor));

/** 0 = lo más pequeño, 1 = lo más grande que permite el formulario. */
export function tamanoAlcance(tipo: TipoTrabajo, respuestas: Respuestas): number {
  let puntos = 0;
  let tope = 0;
  for (const p of TRABAJOS[tipo].preguntas) {
    const valores = p.opciones.map((op) => op.puntos);
    tope += p.varias ? valores.reduce((a, b) => a + b, 0) : Math.max(...valores);
    puntos += elegidas(p, respuestas).reduce((a, op) => a + op.puntos, 0);
  }
  return tope ? puntos / tope : 0;
}

export const loQueIncluye = (tipo: TipoTrabajo, respuestas: Respuestas): string[] =>
  TRABAJOS[tipo].preguntas.flatMap((p) => elegidas(p, respuestas).flatMap((op) => op.incluye ?? []));
