"use client";
import { useEffect, useRef, useState } from "react";
import type { VistaCliente } from "@/lib/presentacion";

const MEDIDAS = { celular: { ancho: 390, alto: 844 }, computador: { ancho: 1440, alto: 900 } } as const;
type Dispositivo = keyof typeof MEDIDAS;

type Props = {
  readonly nombre: string;
  readonly pantallas: VistaCliente["pantallas"];
  readonly publicada: string;
  readonly local: string | null;
};

/** La demo funcionando, en tamaño real de celular o computador y reducida para que quepa. */
export function Vista({ nombre, pantallas, publicada, local }: Props) {
  const [dispositivo, setDispositivo] = useState<Dispositivo>("celular");
  const [pantalla, setPantalla] = useState(0);
  const [copiaLocal, setCopiaLocal] = useState(false);
  const [escala, setEscala] = useState(0);
  const hueco = useRef<HTMLDivElement>(null);
  const { ancho, alto } = MEDIDAS[dispositivo];

  useEffect(() => {
    const ajustar = () => {
      const disponible = (hueco.current?.clientWidth ?? 0) - 24; // el borde del marco
      setEscala(Math.min(1, disponible / ancho, Math.max(480, window.innerHeight - 60) / alto));
    };
    const observador = new ResizeObserver(ajustar);
    if (hueco.current) observador.observe(hueco.current);
    window.addEventListener("resize", ajustar);
    return () => {
      observador.disconnect();
      window.removeEventListener("resize", ajustar);
    };
  }, [ancho, alto]);

  const url = new URL(pantallas[pantalla].ruta, copiaLocal && local ? local : publicada).href;
  const opcion = (activa: boolean) => (activa ? "boton principal" : "boton");

  return (
    <section>
      <fieldset className="acciones">
        <legend className="oculto">Tamaño de pantalla</legend>
        {(Object.keys(MEDIDAS) as Dispositivo[]).map((d) => (
          <button key={d} type="button" className={opcion(d === dispositivo)} aria-pressed={d === dispositivo} onClick={() => setDispositivo(d)}>
            En {d}
          </button>
        ))}
      </fieldset>
      {pantallas.length > 1 && (
        <fieldset className="acciones">
          <legend className="oculto">Qué ver</legend>
          {pantallas.map((p, i) => (
            <button key={p.ruta} type="button" className={opcion(i === pantalla)} aria-pressed={i === pantalla} onClick={() => setPantalla(i)}>
              {p.nombre}
            </button>
          ))}
        </fieldset>
      )}
      <div className="acciones">
        {/* en ventana aparte se puede iniciar sesión; dentro del recuadro el navegador puede bloquearlo */}
        <button type="button" className="boton" onClick={() => window.open(url, "_blank", `noopener,noreferrer,popup,width=${ancho},height=${alto}`)}>
          Abrir en ventana aparte (para iniciar sesión)
        </button>
        {local && (
          <label className="suave">
            <input type="checkbox" checked={copiaLocal} onChange={(e) => setCopiaLocal(e.target.checked)} /> Usar la copia de este equipo
          </label>
        )}
      </div>
      <div ref={hueco} className="hueco">
        <div className={`marco ${dispositivo}`} style={{ width: ancho * escala, height: alto * escala, visibility: escala > 0 ? "visible" : "hidden" }}>
          <iframe key={url} src={url} title={`${nombre}: ${pantallas[pantalla].nombre}`} width={ancho} height={alto} style={{ transform: `scale(${escala})` }} />
        </div>
      </div>
    </section>
  );
}
