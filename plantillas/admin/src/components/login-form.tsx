"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { iniciarSesion } from "@/app/admin/actions";

const campo = "mt-1 block w-full rounded-lg border border-neutral-400 px-3 py-3 text-base";

export function LoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [cargando, setCargando] = useState(false);

  async function enviar(evento: FormEvent) {
    evento.preventDefault();
    setCargando(true);
    setError("");
    const r = await iniciarSesion(email, password).catch(() => ({ error: "No pudimos conectar. Intenta de nuevo." }));
    setCargando(false);
    if ("error" in r) {
      setError(r.error);
      return;
    }
    setPassword("");
    router.replace("/admin");
    router.refresh();
  }

  return (
    <form onSubmit={enviar} className="space-y-4">
      <label className="block font-medium">
        Correo
        <input type="email" required autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} className={campo} />
      </label>
      <label className="block font-medium">
        Contraseña
        <input type="password" required autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} className={campo} />
      </label>
      {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm font-medium text-red-800">{error}</p>}
      <button type="submit" disabled={cargando} className="min-h-11 w-full rounded-lg bg-neutral-900 px-4 font-medium text-white disabled:opacity-60">
        {cargando ? "Entrando…" : "Entrar"}
      </button>
    </form>
  );
}
