import type { DecodedIdToken } from "firebase-admin/auth";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { permitido } from "./correos";
import { getAuthAdmin } from "./firebase-admin";
import { COOKIE } from "./sesion";

export const DURACION_MS = 5 * 24 * 60 * 60 * 1000; // 5 días

/** Verifica la cookie de sesión de verdad (firma, expiración, revocación) y que el correo esté permitido. */
export async function getAdmin(): Promise<DecodedIdToken | null> {
  const cookie = (await cookies()).get(COOKIE)?.value;
  if (!cookie) return null;
  try {
    const datos = await getAuthAdmin().verifySessionCookie(cookie, true);
    return permitido(datos.email) ? datos : null;
  } catch {
    return null;
  }
}

/** Toda página y acción protegida empieza con esto: sin sesión válida, al login. */
export async function requireAdmin() {
  const admin = await getAdmin();
  if (!admin) redirect("/admin/login");
  return admin;
}
