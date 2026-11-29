"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { DURACION_MS } from "@/lib/auth-server";
import { permitido } from "@/lib/correos";
import { getAuthAdmin } from "@/lib/firebase-admin";
import { COOKIE } from "@/lib/sesion";

type Resultado = { error: string } | { ok: true };

export async function iniciarSesion(email: string, password: string): Promise<Resultado> {
  const correo = String(email ?? "").trim().toLowerCase();
  if (!correo || !password) return { error: "Escribe tu correo y contraseña." };
  // mismo mensaje para "no permitido" y "contraseña mala": no revela quién existe
  const invalido = { error: "Correo o contraseña incorrectos." };
  if (!permitido(correo)) return invalido;

  let idToken: string;
  try {
    const r = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${process.env.NEXT_PUBLIC_FIREBASE_API_KEY}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: correo, password: String(password), returnSecureToken: true }),
      },
    );
    const datos = await r.json();
    if (!r.ok) return /TOO_MANY/.test(datos.error?.message ?? "") ? { error: "Demasiados intentos. Espera unos minutos." } : invalido;
    idToken = datos.idToken;
  } catch {
    return { error: "No pudimos conectar. Intenta de nuevo." };
  }

  try {
    const sesion = await getAuthAdmin().createSessionCookie(idToken, { expiresIn: DURACION_MS });
    (await cookies()).set(COOKIE, sesion, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: DURACION_MS / 1000,
    });
  } catch (error) {
    console.error("createSessionCookie", error);
    return { error: "No pudimos iniciar la sesión." };
  }
  return { ok: true };
}

export async function cerrarSesion() {
  (await cookies()).delete(COOKIE);
  redirect("/admin/login");
}
