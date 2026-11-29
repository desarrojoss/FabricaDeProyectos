import { NextResponse, type NextRequest } from "next/server";
import { COOKIE } from "@/lib/sesion";

// Revisión rápida: solo mira que exista la cookie. La defensa real es requireAdmin() en cada
// página y acción del panel.
export const config = { matcher: ["/admin", "/admin/((?!login).*)"] };

export function proxy(peticion: NextRequest) {
  if (!peticion.cookies.has(COOKIE)) return NextResponse.redirect(new URL("/admin/login", peticion.url));
  return NextResponse.next();
}
