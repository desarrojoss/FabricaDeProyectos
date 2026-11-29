// Lo ÚNICO que sale hacia las pantallas que ve un cliente. Se copia campo por campo
// (lista blanca): un dato nuevo del catálogo nunca se cuela solo.
import type { Proyecto } from "./catalogo.ts";

export type VistaCliente = {
  id: string;
  nombre: string;
  problema: string;
  solucion: string;
  paraQuien: string;
  publicada: string;
  pantallas: { nombre: string; ruta: string }[];
};

export const presentable = (p: Proyecto) => p.tipo === "demo" && p.listaParaCliente;

export const vistaCliente = (p: Proyecto): VistaCliente => ({
  id: p.id,
  nombre: p.nombre,
  problema: p.problema,
  solucion: p.solucion,
  paraQuien: p.paraQuien,
  publicada: p.urlProduccion,
  pantallas: p.rutas.map(({ nombre, ruta }) => ({ nombre, ruta })),
});
