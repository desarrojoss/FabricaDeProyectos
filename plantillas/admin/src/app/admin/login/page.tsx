import type { Metadata } from "next";
import Link from "next/link";
import { LoginForm } from "@/components/login-form";
import { PROYECTO } from "@/lib/proyecto";

export const metadata: Metadata = { title: "Entrar", robots: { index: false } };

export default function Login() {
  return (
    <main className="mx-auto grid min-h-dvh max-w-md content-center gap-6 px-4 py-12">
      <div>
        <p className="text-2xl font-bold">{PROYECTO.negocio}</p>
        <h1 className="text-neutral-600">Panel de administración</h1>
      </div>
      <LoginForm />
      <Link href="/" className="underline">← Volver al sitio</Link>
    </main>
  );
}
