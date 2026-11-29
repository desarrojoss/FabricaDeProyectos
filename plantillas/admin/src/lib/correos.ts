// Cualquiera puede crear usuarios en Firebase Auth con la API key pública (el registro abierto
// no se apaga sin facturación), así que al panel solo entran los correos de ADMIN_EMAIL.
export const correosPermitidos = (lista = process.env.ADMIN_EMAIL ?? "") =>
  lista.split(",").map((c) => c.trim().toLowerCase()).filter(Boolean);

export const permitido = (correo: string | undefined, lista?: string) =>
  !!correo && correosPermitidos(lista).includes(correo.trim().toLowerCase());
