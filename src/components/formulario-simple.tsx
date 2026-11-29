"use client";
import { useEffect, useRef } from "react";
import { enviarSeguimiento } from "@/app/clientes/acciones";
import { useFormulario } from "@/components/usar-formulario";

type Props = {
  readonly id: string;
  readonly op: string;
  readonly elemento?: string;
  readonly boton: string;
  readonly principal?: boolean;
  readonly children?: React.ReactNode;
};

/** Un cambio del seguimiento: se vacía si se guardó y conserva lo escrito si hubo error. */
export function FormularioSimple({ id, op, elemento, boton, principal, children }: Props) {
  const { resultado, ocupado, alEnviar } = useFormulario(enviarSeguimiento);
  const formulario = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (resultado.guardado) formulario.current?.reset();
  }, [resultado.guardado]);

  return (
    <form ref={formulario} onSubmit={alEnviar} className={children ? "formulario" : "control"}>
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="op" value={op} />
      {elemento && <input type="hidden" name="elemento" value={elemento} />}
      {children}
      {resultado.error && !ocupado && <p role="alert" className="error">{resultado.error}</p>}
      {/* deshabilitado mientras guarda: un doble clic no registra el pago dos veces */}
      <button type="submit" className={principal ? "boton principal" : "boton"} disabled={ocupado}>
        {ocupado ? "Guardando…" : boton}
      </button>
    </form>
  );
}
