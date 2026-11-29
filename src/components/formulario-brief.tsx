"use client";
import { enviarBrief } from "@/app/clientes/acciones";
import { useFormulario } from "@/components/usar-formulario";
import type { Brief } from "@/lib/clientes";
import { TIPOS_CLIENTE, TRABAJOS, type TipoTrabajo } from "@/lib/trabajos";

type Props = { readonly tipo: TipoTrabajo; readonly id?: string; readonly brief?: Brief };

export function FormularioBrief({ tipo, id, brief }: Props) {
  const { resultado, ocupado, alEnviar } = useFormulario(enviarBrief);
  const texto = (name: "cliente" | "negocio" | "contacto" | "presupuesto", etiqueta: string, max: number, obligatorio = false) => (
    <label className="campo">
      <span>{etiqueta}</span>
      <input name={name} maxLength={max} required={obligatorio} defaultValue={brief?.[name]} autoComplete="off" />
    </label>
  );
  const parrafo = (name: "problema" | "objetivo" | "notas", etiqueta: string, ayuda: string, max: number, obligatorio = false) => (
    <label className="campo">
      <span>{etiqueta}</span>
      <small>{ayuda}</small>
      <textarea name={name} rows={4} maxLength={max} required={obligatorio} defaultValue={brief?.[name]} />
    </label>
  );

  return (
    <form onSubmit={alEnviar} className="formulario">
      <input type="hidden" name="tipo" value={tipo} />
      {id && <input type="hidden" name="id" value={id} />}

      <h2>El cliente</h2>
      <div className="dos">
        {texto("cliente", "Nombre del cliente", 80, true)}
        {texto("negocio", "Nombre del negocio (si tiene)", 80)}
        {texto("contacto", "Contacto (WhatsApp o correo)", 120)}
        <label className="campo">
          <span>País</span>
          <input name="pais" maxLength={60} required defaultValue={brief?.pais ?? "Colombia"} />
        </label>
        <label className="campo">
          <span>Tipo de cliente</span>
          <select name="tipoCliente" defaultValue={brief?.tipoCliente ?? "pequeno"}>
            {Object.entries(TIPOS_CLIENTE).map(([valor, etiqueta]) => <option key={valor} value={valor}>{etiqueta}</option>)}
          </select>
        </label>
        {texto("presupuesto", "Presupuesto que mencionó (interno)", 120)}
      </div>

      <h2>Lo que necesita</h2>
      {parrafo("problema", "¿Qué problema tiene hoy?", "Sale tal cual en la propuesta: escríbelo en palabras del cliente.", 700, true)}
      {parrafo("objetivo", "¿Qué quiere lograr?", "También sale en la propuesta.", 700, true)}

      {TRABAJOS[tipo].preguntas.map((p) => (
        <fieldset key={p.id} className="pregunta">
          <legend>{p.texto}{p.varias ? " (puedes marcar varias o ninguna)" : ""}</legend>
          {p.opciones.map((op) => (
            <label key={op.valor}>
              <input
                type={p.varias ? "checkbox" : "radio"}
                name={`r.${p.id}`}
                value={op.valor}
                required={!p.varias}
                defaultChecked={brief?.respuestas[p.id]?.includes(op.valor)}
              />
              {op.texto}
            </label>
          ))}
        </fieldset>
      ))}

      <fieldset className="pregunta">
        <legend>Plazo</legend>
        <label>
          <input type="checkbox" name="urgente" value="si" defaultChecked={brief?.urgente} /> Es urgente (sube el precio)
        </label>
      </fieldset>
      {parrafo("notas", "Notas internas", "Nunca salen en la propuesta.", 3000)}

      {resultado.error && !ocupado && <p role="alert" className="error">{resultado.error}</p>}
      <button type="submit" className="boton principal" disabled={ocupado}>{ocupado ? "Guardando…" : "Guardar brief"}</button>
    </form>
  );
}
