"use client";
import { useActionState } from "react";
import { apagar, encender } from "@/app/acciones";

export function BotonDemo({ id, encendida }: { readonly id: string; readonly encendida: boolean }) {
  const [resultado, accion, ocupado] = useActionState(encendida ? apagar : encender, {});
  const texto = encendida ? ["Apagar", "Apagando…"] : ["Encender", "Encendiendo…"];
  return (
    <form action={accion} className="control">
      <input type="hidden" name="id" value={id} />
      <button type="submit" className={encendida ? "boton" : "boton principal"} disabled={ocupado}>
        {texto[ocupado ? 1 : 0]}
      </button>
      {resultado.error && !ocupado && <pre role="alert">{resultado.error}</pre>}
    </form>
  );
}
