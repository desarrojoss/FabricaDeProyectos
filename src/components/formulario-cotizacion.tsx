"use client";
import { useState } from "react";
import { enviarCotizacion } from "@/app/clientes/acciones";
import { useFormulario } from "@/components/usar-formulario";
import type { Cotizacion } from "@/lib/clientes";
import { type Calculo, convertir, dinero } from "@/lib/precios";

type Props = {
  readonly id: string;
  readonly cotizacion: Cotizacion | null;
  readonly sugerencia: Calculo;
  readonly estados: Record<string, string>;
  readonly monedaInicial: string;
  readonly copPorUsd: number;
};

export function FormularioCotizacion({ id, cotizacion: c, sugerencia, estados, monedaInicial, copPorUsd }: Props) {
  const { resultado, ocupado, alEnviar } = useFormulario(enviarCotizacion);
  const [moneda, setMoneda] = useState(c?.moneda ?? monedaInicial);
  const [tasa, setTasa] = useState(String(c?.copPorUnidad ?? (monedaInicial === "USD" ? copPorUsd : "")));
  const [estado, setEstado] = useState<string>(c?.estado ?? "borrador");
  const enMoneda = (cop: number, m = moneda, t = Number(tasa)) => (m === "COP" || t > 0 ? convertir(cop, m, t) : 0);
  const [precio, setPrecio] = useState(String(c?.precio ?? enMoneda(sugerencia.sugeridoCOP)));
  const [mensual, setMensual] = useState(String(c?.mantenimientoMes ?? enMoneda(sugerencia.mantenimientoMesCOP)));

  const valida = /^[A-Z]{3}$/.test(moneda) && (moneda === "COP" || Number(tasa) > 0);
  const usarSugerido = (m = moneda, t = Number(tasa)) => {
    if (!/^[A-Z]{3}$/.test(m) || (m !== "COP" && !(t > 0))) return;
    setPrecio(String(enMoneda(sugerencia.sugeridoCOP, m, t)));
    setMensual(String(enMoneda(sugerencia.mantenimientoMesCOP, m, t)));
  };
  // al cambiar de moneda las cifras anteriores dejan de tener sentido
  const cambiarMoneda = (valor: string) => {
    const m = valor.toUpperCase();
    const t = m === "USD" ? copPorUsd : 0;
    setMoneda(m);
    setTasa(t ? String(t) : "");
    usarSugerido(m, t);
  };
  const bajoMinimo = valida && Number(precio) > 0 && Number(precio) * (moneda === "COP" ? 1 : Number(tasa)) < sugerencia.minimoCOP * 0.99;

  return (
    <form onSubmit={alEnviar} className="formulario">
      <input type="hidden" name="id" value={id} />
      <div className="dos">
        <label className="campo">
          <span>Moneda</span>
          <input name="moneda" list="monedas" value={moneda} maxLength={3} required onChange={(e) => cambiarMoneda(e.target.value)} />
          <datalist id="monedas">{["COP", "USD", "EUR", "MXN", "PEN", "CLP"].map((m) => <option key={m} value={m} />)}</datalist>
        </label>
        {moneda !== "COP" && (
          <label className="campo">
            <span>Cuántos pesos vale 1 {moneda}</span>
            <input name="copPorUnidad" type="number" step="any" min="0.0001" required value={tasa}
              onChange={(e) => { setTasa(e.target.value); usarSugerido(moneda, Number(e.target.value)); }} />
          </label>
        )}
        <label className="campo">
          <span>Precio total que vas a cobrar ({moneda})</span>
          <input name="precio" type="number" min="1" step="any" required value={precio} onChange={(e) => setPrecio(e.target.value)} />
        </label>
        <label className="campo">
          <span>Mantenimiento mensual ({moneda}, 0 si no se ofrece)</span>
          <input name="mantenimientoMes" type="number" min="0" step="any" required value={mensual} onChange={(e) => setMensual(e.target.value)} />
        </label>
        <label className="campo">
          <span>Semanas: desde</span>
          <input name="semanasDesde" type="number" min="1" required defaultValue={c?.semanas[0] ?? sugerencia.semanas[0]} />
        </label>
        <label className="campo">
          <span>Semanas: hasta</span>
          <input name="semanasHasta" type="number" min="1" required defaultValue={c?.semanas[1] ?? sugerencia.semanas[1]} />
        </label>
      </div>
      <div className="acciones">
        <button type="button" className="boton" disabled={!valida} onClick={() => usarSugerido()}>
          Usar lo sugerido{valida ? `: ${dinero(enMoneda(sugerencia.sugeridoCOP), moneda)}` : ""}
        </button>
      </div>
      {bajoMinimo && <p className="etiqueta">Ojo: está por debajo de tu precio mínimo ({dinero(sugerencia.minimoCOP)}).</p>}

      <label className="campo">
        <span>Añadir a «Qué incluye» (una línea por punto)</span>
        <textarea name="incluyeAdicional" rows={3} defaultValue={c?.incluyeAdicional.join("\n")} />
      </label>
      <label className="campo">
        <span>Añadir a «Qué no incluye» (una línea por punto)</span>
        <textarea name="noIncluyeAdicional" rows={2} defaultValue={c?.noIncluyeAdicional.join("\n")} />
      </label>

      <div className="dos">
        <label className="campo">
          <span>Estado</span>
          <select name="estado" value={estado} onChange={(e) => setEstado(e.target.value)}>
            {Object.entries(estados).map(([v, t]) => <option key={v} value={v}>{t}</option>)}
          </select>
        </label>
        {estado === "rechazada" && (
          <label className="campo">
            <span>¿Por qué la rechazó?</span>
            <select name="motivoRechazo" required defaultValue={c?.motivoRechazo ?? ""}>
              <option value="">Elige…</option>
              <option value="precio">Por el precio</option>
              <option value="otro">Otro motivo</option>
            </select>
          </label>
        )}
      </div>

      {resultado.error && !ocupado && <p role="alert" className="error">{resultado.error}</p>}
      <div className="acciones">
        <button type="submit" className="boton principal" disabled={ocupado}>{ocupado ? "Guardando…" : "Guardar cotización"}</button>
        {resultado.guardado && !ocupado && !resultado.error && <output className="suave">Cotización guardada.</output>}
      </div>
    </form>
  );
}
