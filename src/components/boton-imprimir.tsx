"use client";

/** El PDF lo hace el navegador: en el diálogo de imprimir, "Guardar como PDF". */
export function BotonImprimir() {
  return (
    <button type="button" className="boton principal" onClick={() => window.print()}>
      Guardar como PDF
    </button>
  );
}
