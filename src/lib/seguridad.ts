import { PUERTO_FABRICA } from "./catalogo.ts";

/**
 * El panel enciende y apaga procesos. Escuchar en 127.0.0.1 no basta: una web ajena puede
 * apuntar su dominio a este PC (DNS rebinding) y entonces la comprobación Origin = Host de
 * Next pasa. Por eso solo se atiende si la dirección usada es local.
 */
export const hostPermitido = (host: string | null) =>
  host === `localhost:${PUERTO_FABRICA}` || host === `127.0.0.1:${PUERTO_FABRICA}`;
