"use client";
import { useState } from "react";
import { crearProyecto, subirAGithub } from "@/app/clientes/acciones";
import { useFormulario } from "@/components/usar-formulario";

type Props = {
  readonly id: string;
  readonly nombre: string;
  readonly modulos: Record<string, string>;
  readonly sugeridos: string[];
};

export function CrearProyecto({ id, nombre, modulos, sugeridos }: Props) {
  const { resultado, ocupado, alEnviar } = useFormulario(crearProyecto);
  const [elegidos, setElegidos] = useState(sugeridos);
  // las fotos se suben desde el panel: sin panel no hay fotos
  const marcar = (modulo: string, activo: boolean) => {
    let nuevos = activo ? [...elegidos, modulo] : elegidos.filter((m) => m !== modulo);
    if (modulo === "imagenes" && activo && !nuevos.includes("admin")) nuevos = [...nuevos, "admin"];
    if (modulo === "admin" && !activo) nuevos = nuevos.filter((m) => m !== "imagenes");
    setElegidos(nuevos);
  };

  return (
    <form onSubmit={alEnviar} className="formulario">
      <input type="hidden" name="id" value={id} />
      <label className="campo">
        <span>Nombre del proyecto</span>
        <small>Será la carpeta y el repositorio. Sin espacios ni tildes.</small>
        <input name="nombre" defaultValue={nombre} required minLength={3} maxLength={40} autoComplete="off" />
      </label>
      <fieldset className="pregunta">
        <legend>Bloques que trae (ya vienen marcados según el brief)</legend>
        {Object.entries(modulos).map(([valor, texto]) => (
          <label key={valor}>
            <input type="checkbox" name="modulos" value={valor} checked={elegidos.includes(valor)} onChange={(e) => marcar(valor, e.target.checked)} />
            {texto}
          </label>
        ))}
      </fieldset>
      <fieldset className="pregunta">
        <legend>GitHub</legend>
        <label>
          <input type="checkbox" name="github" value="si" defaultChecked /> Crear el repositorio privado y subirlo
        </label>
      </fieldset>
      {resultado.error && !ocupado && <pre role="alert">{resultado.error}</pre>}
      <button type="submit" className="boton principal" disabled={ocupado}>{ocupado ? "Creando…" : "Crear proyecto"}</button>
      {ocupado && <output className="suave">Instala, prueba y compila antes de entregarlo: puede tardar unos minutos. No cierres el panel.</output>}
    </form>
  );
}

export function SubirAGithub({ id }: { readonly id: string }) {
  const { resultado, ocupado, alEnviar } = useFormulario(subirAGithub);
  return (
    <form onSubmit={alEnviar} className="formulario">
      <input type="hidden" name="id" value={id} />
      {resultado.error && !ocupado && <pre role="alert">{resultado.error}</pre>}
      <button type="submit" className="boton principal" disabled={ocupado}>{ocupado ? "Subiendo…" : "Subir a GitHub (privado)"}</button>
    </form>
  );
}
