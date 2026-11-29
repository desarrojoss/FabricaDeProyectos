import Link from "next/link";
import { connection } from "next/server";
import { Menu } from "@/components/menu";
import { ESTADOS, leerFichas, resumenPrecio } from "@/lib/clientes";
import { TRABAJOS } from "@/lib/trabajos";

export default async function Clientes() {
  await connection();
  const { fichas, danadas } = leerFichas(process.cwd());
  return (
    <main>
      <Menu />
      <h1>Clientes</h1>
      <p className="suave">Se guardan solo en este PC (carpeta clientes/, fuera de git). No tienen copia en la nube.</p>

      <h2>Cliente nuevo: ¿qué necesita?</h2>
      <div className="acciones">
        {Object.entries(TRABAJOS).map(([tipo, t]) => (
          <Link key={tipo} className="boton" href={`/clientes/nuevo?tipo=${tipo}`}>{t.nombre}</Link>
        ))}
      </div>

      {danadas.length > 0 && <p role="alert" className="error">No pude leer: {danadas.map((d) => `clientes/${d}`).join(", ")}</p>}

      <ul className="rejilla">
        {fichas.map((f) => (
          <li key={f.id} className="tarjeta">
            <div className="titulo">
              <h2><Link href={`/clientes/${f.id}`}>{f.brief.negocio || f.brief.cliente}</Link></h2>
              <span className="estado">{f.cotizacion ? ESTADOS[f.cotizacion.estado] : "Sin cotizar"}</span>
            </div>
            <p>{TRABAJOS[f.brief.tipo].nombre} · {f.brief.cliente}</p>
            {f.cotizacion && <p>{resumenPrecio(f.cotizacion)}</p>}
            <p className="suave">Actualizado el {f.brief.actualizado}</p>
          </li>
        ))}
      </ul>
      {fichas.length === 0 && <p>Todavía no hay clientes. Elige arriba qué necesita el primero.</p>}
    </main>
  );
}
