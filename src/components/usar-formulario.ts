"use client";
import { startTransition, useActionState, type FormEvent } from "react";
import type { Resultado } from "@/app/clientes/acciones";

/**
 * Con <form action={...}> React vacía el formulario al terminar, también si hubo un error:
 * se perdería todo lo escrito. Por eso se envía a mano.
 */
export function useFormulario(accion: (previo: Resultado, datos: FormData) => Promise<Resultado>) {
  const [resultado, despachar, ocupado] = useActionState(accion, {});
  const alEnviar = (evento: FormEvent<HTMLFormElement>) => {
    evento.preventDefault();
    const datos = new FormData(evento.currentTarget);
    startTransition(() => despachar(datos));
  };
  return { resultado, ocupado, alEnviar };
}
