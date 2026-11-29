import { NextResponse, type NextRequest } from "next/server";
import { hostPermitido } from "@/lib/seguridad";

export function proxy(peticion: NextRequest) {
  if (!hostPermitido(peticion.headers.get("host"))) return new NextResponse("Prohibido", { status: 403 });
  const respuesta = NextResponse.next();
  // nadie puede meter el panel en un iframe para robar clics
  respuesta.headers.set("Content-Security-Policy", "frame-ancestors 'none'");
  respuesta.headers.set("X-Frame-Options", "DENY");
  return respuesta;
}
