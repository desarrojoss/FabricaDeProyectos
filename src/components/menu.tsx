import Link from "next/link";

/** Solo en pantallas internas: nunca en /presentar ni en la propuesta. */
export function Menu() {
  return (
    <nav aria-label="Secciones" className="menu">
      <Link href="/">Demos</Link>
      <Link href="/tablero">Tablero</Link>
      <Link href="/clientes">Clientes</Link>
      <Link href="/precios">Precios</Link>
      <Link href="/presentar">Modo presentación</Link>
    </nav>
  );
}
